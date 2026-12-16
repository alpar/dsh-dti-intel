/**
 * Run one DTI task in a fresh Session owned by the task's Workspace.
 *
 * This is the CapGen-style execution seam: the task does not become a child
 * subagent of the page session. It creates a normal Session through the host
 * session controller, submits the layered run prompt, waits for the Agent to
 * become idle, and records the result in the same runs.jsonl shape the page
 * already reads.
 *
 * Pure support (types, workspace/artifact adapters, delivery and record
 * writers) lives in `session-runner-support.ts`; this module owns the run
 * state machine and its four public exports.
 */
import { randomUUID } from 'node:crypto';
import { buildRunPrompt } from '../roles/prompt-builder.js';
import { createRunWatchdog, minutesFromLimits } from './run-watchdog.js';
import { inspectArtifact } from './run-artifact.js';
import { reconcileRecordedErrors } from './run-error-reconcile.js';
import { mergeRoleMetrics, readRunTree } from './run-role-backfill.js';
import { normalizePipelinePaths } from '../../paths.js';
import { outcomeOf } from './run-status.js';
import { markAutomationSession, unmarkAutomationSession } from './automation-sessions.js';
import { notConfigured, upstream } from '../errors.js';
import { appendError, sendOverrunNudge, startProgressWatch, codeOf, dedupeErrors, inferToolFailure, isObjectLike, lastTurnEnd, makeRunId, markSchedulerFired, messageOf, pushRunError, publishedReports, runWorkspaceFor, serviceOf, sessionControllerOf, sessionTitle, summarizeToolCall, toolResultText, writeLiveRun, writeTerminalRun, } from './session-runner-support.js';
/**
 * Process-wide run state shared by every execution surface (the page's manual
 * run and the task scheduler) because both import this module once per host.
 * `active` is the single-flight guard: one task can never be started twice in
 * the same process, even if a scheduled catch-up fires while a manual run is
 * still alive. `lastFinishedAt` lets the scheduler treat a manual run as the
 * day's fire so it does not catch up behind it.
 */
export const taskRunState = {
    active: new Map(),
    lastFinishedAt: new Map(),
    schedulerState: undefined,
};
/** Share the scheduler's in-memory state so a manual run advances it too. */
export function bindSchedulerState(state) {
    if (state && typeof state === 'object')
        taskRunState.schedulerState = state;
}
/** Whether a task currently owns a live run in this process. */
export function isTaskRunning(taskId) {
    return taskRunState.active.has(String(taskId ?? ''));
}
/**
 * A one-line summary of what a tool call was asked to do. The point is to let a
 * reader judge a failure without opening the session: which URL, which query,
 * which file. Never the whole payload.
 */
function callSummaryOf(data) {
    // The host serialises `arguments` as a JSON string on `tool/call`; the shared
    // summariser parses it so the failure records what the call targeted.
    return summarizeToolCall(data.arguments ?? data.args);
}
/**
 * Session ids appear both with and without a leading `session-` prefix: the main
 * session keeps it, subagent ids may not, and a header's `parentSession` always
 * keeps it. Compare one normalized form so a subagent's lineage is never missed.
 */
function normalizeSessionId(value) {
    return String(value ?? '').replace(/^session-/, '');
}
/**
 * Create and drive one run. Returns the same record shape as the wave runner.
 * `trigger` is `scheduled` for scheduler runs and `manual` for page actions.
 */
export async function runTaskInNewSession(ctx, task, options = {}) {
    const sessionController = sessionControllerOf(ctx);
    const runId = makeRunId(task.id);
    const taskKey = String(task.id || '');
    // Single-flight: the scheduler's own lease cannot see a manual run, so the
    // shared guard lives here, on the one seam every execution path uses.
    if (taskRunState.active.has(taskKey))
        throw upstream('task is already running: ' + taskKey);
    taskRunState.active.set(taskKey, runId);
    const startedAt = new Date();
    // The run's own workspace is the only writable root there is. A separate
    // pipeline root outside it could only be written after an escalation, which
    // an unattended run may never request — so there is no second root to keep
    // in sync, and no artifact copy afterwards.
    const workspace = await runWorkspaceFor(ctx, task, options.fallbackCwd || process.cwd());
    // The record store is the domain's `runs` table, never a directory: a run
    // written to a file is a run no page can see. Falling back to one here is what
    // made manually triggered runs invisible.
    const runRoot = options.runRoot;
    if (runRoot === undefined)
        throw notConfigured('runTaskInNewSession: runRoot (the runs table) is required');
    const runtime = options.runtime || {};
    const triggerLabel = options.trigger === 'manual' ? 'manual' : 'scheduled';
    // The host `sessionController.prompt(request, signal)` is a Remote method:
    // its second argument is a required AbortSignal, and the implementation
    // calls `signal.throwIfAborted()` before admitting the prompt. Own a
    // run-level controller so a cancelled/aborted run also stops admission.
    const lifetime = new AbortController();
    const abortSignal = options.signal;
    if (abortSignal) {
        if (abortSignal.aborted)
            lifetime.abort(abortSignal.reason);
        else
            abortSignal.addEventListener('abort', () => lifetime.abort(abortSignal.reason), { once: true });
    }
    // A hung tool would leave `whenIdle()` pending forever; the scheduler would
    // then re-fire on a stale lease and two sessions would share reports/. See
    // run-watchdog.ts.
    const limitBlocks = [task.effectiveLimits, task.limits];
    // Resolves when the watchdog fires. `whenIdle()` never rejects on its own, so
    // without this race a hung tool kept the run alive forever: the lease stayed
    // in `taskRunState.active` and that task could never fire again.
    let wakeOnAbort = () => { };
    const aborted = new Promise(resolve => { wakeOnAbort = resolve; });
    const runTimeoutMinutes = minutesFromLimits(limitBlocks, 'runTimeoutMinutes', 60);
    let overranWallClock = false;
    let nudgeSessionId = '';
    const nudgeOverrun = () => {
        sendOverrunNudge(sessionController, {
            requestId: 'dti-nudge-' + randomUUID(),
            sessionId: nudgeSessionId,
            minutes: runTimeoutMinutes,
            signal: lifetime.signal,
            timeZone: task.timeZone,
        });
    };
    const watchdog = createRunWatchdog({
        runTimeoutMinutes,
        idleTimeoutMinutes: minutesFromLimits(limitBlocks, 'idleTimeoutMinutes', 5),
        onTimeout: reason => {
            // The wall-clock limit is a budget, not a verdict. On overrun steer the
            // main session to chase its subagents and close out, then keep waiting
            // for the real turn end and the artifact check; only the idle watchdog
            // (genuine lack of progress) ends the run early.
            if (reason === 'run_timeout') {
                overranWallClock = true;
                nudgeOverrun();
                return;
            }
            try {
                lifetime.abort(new Error(reason));
            }
            catch { /* already aborted */ }
            try {
                wakeOnAbort();
            }
            catch { /* already resolved */ }
        },
    });
    try {
        let sessionId = '';
        let failure = '';
        /** Set when the watchdog ended the run: it overrides the turn-derived status. */
        let forcedStatus = '';
        let stopSessionEvents;
        let stopProgressPoll = () => { };
        let agent;
        // Collect each distinct error so the Runs page can expand a run into a
        // detail list (severity + message + code), the way CapGen records errors.
        const errors = [];
        const addError = (message, code, severity) => { appendError(errors, message, code, severity); };
        // Tool call names arrive on `tool/call`; `tool/result` carries only the
        // callId. CapGen keeps the same correlation map so a failure names its tool.
        const toolNames = new Map();
        // What each call was asked to do. A bare error message ("SSRF blocked") is
        // not actionable; knowing the call targeted 36kr.com is.
        const toolCalls = new Map();
        const trackedSessionIds = new Set();
        // Per-session role telemetry: the run record already lists a single main
        // role, so the verifier/analyst/writer cost was invisible. Derive it from
        // the same session events used for failure collection.
        const roleSessions = new Map();
        try {
            const created = await sessionController.create({
                ...(workspace.id ? { workspaceId: workspace.id } : { cwd: workspace.path }),
                agentPreset: String(task.mode || options.agentPreset || 'dsh-dti-intel'),
            });
            const createdRecord = created;
            sessionId = String(createdRecord.sessionId || '');
            if (!sessionId)
                throw upstream('sessionController.create returned no sessionId');
            nudgeSessionId = sessionId;
            // Keep the service handle itself: if the plugin is reloaded mid-run the
            // old ctx (and its event listeners) can go away, but the host's session
            // store stays valid and is still the durable source of progress.
            const progressSessions = serviceOf(ctx, 'sessions');
            trackedSessionIds.add(normalizeSessionId(sessionId));
            // Make the unattended guard treat this session (and its children) as a run.
            markAutomationSession(sessionId);
            // CapGen parity: collect failures from every session in this run's tree,
            // not just the main session. A subagent's search/tool failure reaches the
            // run record through `session/event` and the parentSession lineage.
            const trackSession = (session) => {
                if (!isObjectLike(session))
                    return false;
                const selfId = normalizeSessionId(sessionId);
                let cursor = session;
                const visited = new Set();
                for (let hops = 0; cursor !== undefined && hops < 32; hops += 1) {
                    const rawId = String(cursor.id || '');
                    if (rawId.length === 0)
                        return false;
                    const id = normalizeSessionId(rawId);
                    if (id === selfId || trackedSessionIds.has(id)) {
                        trackedSessionIds.add(id);
                        markAutomationSession(id);
                        return true;
                    }
                    if (visited.has(id))
                        return false;
                    visited.add(id);
                    // The durable header is exposed both flattened on the session and (on
                    // some hosts) under `.header`; read either, or a subagent's lineage is
                    // invisible and its failures never reach the run record.
                    const header = isObjectLike(cursor.header)
                        ? cursor.header
                        : undefined;
                    const parent = String(header?.parentSession || cursor.parentSession || '');
                    if (parent.length === 0)
                        return false;
                    cursor = { id: parent };
                }
                return false;
            };
            // One row per session, keyed by normalized id. The role is the preset id
            // the session was created with; the main session stays "main".
            const noteRoleEvent = (session, event) => {
                const rawId = String(session.id || '');
                if (rawId.length === 0)
                    return;
                const at = Number(event.time || 0);
                if (!Number.isFinite(at) || at <= 0)
                    return;
                const id = normalizeSessionId(rawId);
                const header = isObjectLike(session.header) ? session.header : undefined;
                const preset = String(header?.agentPreset || session.agentPreset || '');
                const existing = roleSessions.get(id);
                if (existing === undefined) {
                    roleSessions.set(id, {
                        role: id === normalizeSessionId(sessionId) ? 'main' : (preset || 'subagent'),
                        sessionId: rawId,
                        firstAt: at,
                        lastAt: at,
                        events: 1,
                        steps: event.type === 'step/start' ? 1 : 0,
                        toolCalls: event.type === 'tool/call' ? 1 : 0,
                        turns: event.type === 'turn/start' ? 1 : 0,
                        activeMs: 0,
                        activeSince: event.type === 'turn/start' ? at : 0,
                    });
                    return;
                }
                existing.lastAt = Math.max(existing.lastAt, at);
                existing.events += 1;
                if (event.type === 'step/start')
                    existing.steps += 1;
                if (event.type === 'tool/call')
                    existing.toolCalls += 1;
                if (event.type === 'turn/start') {
                    existing.turns += 1;
                    existing.activeSince = at;
                }
                else if (event.type === 'turn/end' && existing.activeSince > 0) {
                    existing.activeMs += Math.max(0, at - existing.activeSince);
                    existing.activeSince = 0;
                }
                if (existing.role === 'subagent' && preset.length > 0)
                    existing.role = preset;
            };
            if (typeof ctx.on === 'function') {
                stopSessionEvents = ctx.on('session/event', (...args) => {
                    const session = args[0];
                    const event = isObjectLike(args[1]) ? args[1] : undefined;
                    if (!trackSession(session) || event === undefined)
                        return;
                    // Any event from this run's session tree is real progress. The lead is
                    // routinely blocked inside `wait_agent()` while its subagents work, so
                    // arming the idle deadline only at turn boundaries counted a healthy
                    // delegation as a hang: the run was sealed as `idle_timeout` while its
                    // children kept running, which truncated the recorded roles and wrote
                    // NO_ARTIFACT before the report was actually produced.
                    watchdog.armIdle();
                    if (isObjectLike(session))
                        noteRoleEvent(session, event);
                    const data = isObjectLike(event.data) ? event.data : undefined;
                    if ((event.type === 'tool/call' || event.type === 'tool/ptc-dispatch') && data !== undefined) {
                        const callId = String(data.callId || '');
                        const name = String(data.name || 'tool');
                        if (callId.length > 0) {
                            toolNames.set(callId, name);
                            const summary = callSummaryOf(data);
                            if (summary)
                                toolCalls.set(callId, summary);
                        }
                        return;
                    }
                    if (event.type !== 'tool/result' || data === undefined)
                        return;
                    const message = isObjectLike(data.message) ? data.message : undefined;
                    const callId = String(message?.toolCallId || '');
                    const failureText = toolResultText(message?.content);
                    const errorInfo = isObjectLike(data.error) ? data.error : undefined;
                    const flagged = message?.isError === true;
                    // Bash/HTTP probes report success (isError:false) even on a non-zero
                    // exit or a 4xx/5xx page; infer those so they are not silently lost.
                    const inferred = flagged ? undefined : inferToolFailure(failureText);
                    if (!flagged && inferred === undefined)
                        return;
                    const reason = String(errorInfo?.reason || errorInfo?.message || '').trim();
                    pushRunError(errors, {
                        phase: 'tool',
                        ...(inferred === undefined ? {} : { severity: inferred.severity }),
                        code: errorInfo?.code || errorInfo?.name || inferred?.code || 'tool_error',
                        // Keep the tool's own message and the transport reason: either alone
                        // can be uninformative.
                        message: [failureText, reason && !failureText.includes(reason) ? reason : '']
                            .filter(Boolean).join(' — ') || '工具调用失败。',
                        ...(toolNames.get(callId) === undefined ? {} : { tool: toolNames.get(callId) }),
                        ...(callId.length === 0 ? {} : { callId }),
                        ...(toolCalls.get(callId) === undefined ? {} : { call: toolCalls.get(callId) }),
                    });
                }, { global: true });
            }
            // Publish the live phase before the prompt. The page dedupes by runId and
            // keeps the last row, so this enables live polling and the cancel action;
            // the terminal record appended below replaces it in the view.
            const liveRecord = {
                runId,
                taskId: String(task.id || ''),
                title: String(task.title || task.id || ''),
                status: 'running',
                trigger: triggerLabel === 'manual' ? '手动运行' : '定时触发',
                startedAt: startedAt.toISOString(),
                finishedAt: '',
                durationMs: 0,
                errorCount: 0,
                sessionId,
                workspace: workspace.id,
                workspaceTitle: workspace.title,
                workspacePath: workspace.path,
                roles: [{ id: 'main', wave: 1, status: 'running' }],
                waves: [{ wave: 1, status: 'running', roles: ['main'] }],
                runtime,
            };
            await writeLiveRun(runRoot, liveRecord);
            try {
                await sessionController.rename({ sessionId, title: sessionTitle(task, startedAt, runId) });
            }
            catch { /* title is cosmetic; a missing rename must not fail the run */ }
            const resolved = await sessionController.resolveAgent(sessionId);
            const resolvedRecord = resolved;
            if (!resolved || !resolvedRecord.agent)
                throw upstream('sessionController.resolveAgent returned no agent');
            agent = resolvedRecord.agent;
            const outputRoot = workspace.path;
            // Stored text from older builds may still embed the fixed root they were
            // created with; rewrite it onto this run's workspace. There is no second
            // root to reconcile with, so this is the only rewrite that happens.
            const remapToWorkspace = (value) => normalizePipelinePaths(value, outputRoot);
            const context = remapToWorkspace(task.context || '');
            const taskTrigger = isObjectLike(task.trigger) ? task.trigger : undefined;
            const taskLimits = isObjectLike(task.limits) ? task.limits : undefined;
            const taskEffectiveLimits = isObjectLike(task.effectiveLimits) ? task.effectiveLimits : undefined;
            // `resolveTask` has already merged the defaults, so this object exists for
            // every resolved task. Falling back to `{}` when it looked absent turned
            // "not overridden" into "switch off": `feishu === true` then read false and
            // the run was told not to push, even though the switch was on.
            const resolvedNotifications = task.notifications;
            const taskNotifications = isObjectLike(resolvedNotifications)
                ? resolvedNotifications
                : { feishu: true };
            let prompt = buildRunPrompt({
                id: task.id,
                title: '[DTI] ' + String(task.title || task.id || ''),
                description: task.description,
                instruction: task.instruction,
                category: task.category,
                context,
                output: task.output,
                templateVersion: task.templateVersion,
                runId,
                occurrence: runId,
                trigger: triggerLabel,
                cadence: taskTrigger?.cadence,
                profileName: options.profileName || 'desktop',
                mode: task.mode || 'dsh-dti-intel',
                workspaceTitle: workspace.title,
                workspace: outputRoot,
                workspaceRoot: outputRoot,
                now: Date.now(),
                timeZone: taskTrigger?.timeZone || task.timeZone || 'Asia/Shanghai',
                timeoutMinutes: taskEffectiveLimits?.runTimeoutMinutes || taskLimits?.runTimeoutMinutes || 60,
                idleMinutes: taskEffectiveLimits?.idleTimeoutMinutes || taskLimits?.idleTimeoutMinutes || 5,
                pushEnabled: runtime.pushEnabled,
                feishuEnabled: taskNotifications.feishu === true,
                // The issue number in the edition line is counted from what this task
                // already published, so the prompt carries the real list instead of a
                // placeholder the agent would copy verbatim.
                published: await publishedReports(outputRoot),
                // The delivery command in the prompt names the schedule and its zone;
                // the send script cannot read the task table itself.
                schedule: taskTrigger,
            });
            // A task may carry an absolute pipeline path outside its order; the
            // session runs in its own workspace, so rewrite those paths too.
            prompt = remapToWorkspace(prompt);
            try {
                await sessionController.prompt({
                    requestId: 'dti-' + randomUUID(),
                    sessionId,
                    mode: 'queue',
                    content: [{ type: 'text', text: prompt }],
                    clientTimeZone: taskTrigger?.timeZone || task.timeZone || 'Asia/Shanghai',
                }, lifetime.signal);
                watchdog.armIdle();
                // `session/event` delivery is best-effort (a live run has been observed
                // losing its events mid-flight while its sessions kept appending to the
                // log). Poll the session tree's newest persisted event so the idle
                // deadline follows real progress rather than only the delivery channel.
                stopProgressPoll = startProgressWatch({
                    sessions: progressSessions,
                    sessionId,
                    idleMinutes: minutesFromLimits(limitBlocks, 'idleTimeoutMinutes', 5),
                    armIdle: () => watchdog.armIdle(),
                });
                await Promise.race([agent.whenIdle(), aborted]);
                const subagents = serviceOf(ctx, 'subagents');
                if (isObjectLike(subagents) && typeof subagents.waitForTreeWork === 'function') {
                    // Keep the receiver: waitForTreeWork reads `this.manager`; a detached
                    // function call throws "Cannot read properties of undefined
                    // (reading 'manager')" even though the service is healthy.
                    const waitForTreeWork = subagents.waitForTreeWork;
                    while (await waitForTreeWork.call(subagents, agent)) {
                        watchdog.armIdle();
                        await Promise.race([agent.whenIdle(), aborted]);
                    }
                }
                const sessions = serviceOf(ctx, 'sessions');
                try {
                    await sessions?.flush?.(agent.session);
                }
                catch { /* optional persistence flush */ }
            }
            finally {
                watchdog.clear();
                stopProgressPoll();
                if (typeof stopSessionEvents === 'function')
                    stopSessionEvents();
                // The run is over: its sessions are no longer unattended.
                for (const id of trackedSessionIds)
                    unmarkAutomationSession(id);
            }
        }
        catch (error) {
            failure = messageOf(error);
            addError(failure, codeOf(error));
        }
        watchdog.clear();
        if (overranWallClock) {
            addError('运行超过最长运行时间（' + runTimeoutMinutes + ' 分钟），已向主会话发送催办提醒。', 'RUN_TIMEOUT', 'warn');
        }
        const timedOut = watchdog.reason();
        if (timedOut === 'idle_timeout') {
            // The idle watchdog fired, so the abort surfaced as an ordinary error.
            // Only lack of progress ends a run early now; the wall-clock overrun
            // above is merely recorded as a warning.
            failure = '运行空闲超时，长时间无进展，已中止';
            addError(failure, 'IDLE_TIMEOUT');
            forcedStatus = 'failed';
        }
        const finishedAt = new Date();
        // The host settles a turn with a durable `turn/end` event. Read it after
        // the Agent goes idle: a user cancel or a turn error must not be recorded
        // as a green "succeeded" run just because the Session stopped cleanly.
        const turnEnd = lastTurnEnd(agent?.session);
        const turnReason = turnEnd?.data?.reason;
        let status = 'failed';
        let message = failure;
        if (forcedStatus !== '') {
            // The watchdog, not the turn, decided how this run ended.
            status = forcedStatus;
        }
        else if (failure) {
            status = 'failed';
        }
        else if (turnEnd) {
            status = outcomeOf({ kind: turnReason?.kind === undefined ? undefined : String(turnReason.kind), hasTurnBoundary: true, timeout: turnReason?.timeout === true });
            if (status === 'canceled')
                message = '运行已取消（' + String(turnReason?.reason?.kind || 'user') + '）';
            else if (status === 'failed') {
                message = String(turnReason?.error?.message || 'agent turn failed');
                addError(message, turnReason?.error?.code);
            }
        }
        else {
            status = 'unknown_after_restart';
            message = 'no turn boundary was recorded';
            addError(message, 'NO_TURN_BOUNDARY');
        }
        // Reconcile failures recorded by subagent roles: their events may never reach
        // the run-level listener, but the recorder wrote them next to the workspace.
        try {
            await reconcileRecordedErrors(errors, workspace.path, sessionId, startedAt.getTime(), sessionController);
        }
        catch { /* diagnostics must never fail the run */ }
        const artifact = inspectArtifact(workspace.path, startedAt.getTime(), String(task.category || ''));
        if (artifact.kind === 'missing') {
            // Not a green run: the deliverable never appeared. A warn let a blank
            // report show as success on the board.
            addError('本轮标记成功，但未产生任何报告文件。', 'NO_ARTIFACT');
            if (status === 'succeeded')
                status = 'failed';
        }
        else if (artifact.kind === 'empty') {
            addError('报告文件存在但内容为空：' + artifact.file, 'EMPTY_ARTIFACT');
            if (status === 'succeeded')
                status = 'failed';
        }
        const errorList = dedupeErrors(errors);
        const recordedRoles = [...roleSessions.values()]
            .filter(metric => metric.events > 0)
            .map(metric => ({
            role: metric.role,
            sessionId: metric.sessionId,
            startedAt: new Date(metric.firstAt).toISOString(),
            finishedAt: new Date(metric.lastAt).toISOString(),
            wallMs: metric.lastAt - metric.firstAt,
            // An unfinished turn still counts up to the last observed event.
            activeMs: metric.activeMs + (metric.activeSince > 0 ? Math.max(0, metric.lastAt - metric.activeSince) : 0),
            events: metric.events,
            steps: metric.steps,
            toolCalls: metric.toolCalls,
            turns: metric.turns,
        }));
        // The live listener only sees events that arrive before the run settles.
        // A role spawned while the lead was blocked in `wait_agent()` can still be
        // missing here, so re-read the run's own session tree and add what is
        // absent. Roles already counted keep their numbers.
        let roleMetrics = recordedRoles;
        try {
            const sessionsService = serviceOf(ctx, 'sessions');
            const tree = await readRunTree(sessionsService, sessionId);
            roleMetrics = mergeRoleMetrics(recordedRoles, tree, sessionsService, sessionId);
        }
        catch { /* diagnostics must never fail the run */ }
        const totalSteps = roleMetrics.reduce((sum, metric) => sum + metric.steps, 0);
        const totalToolCalls = roleMetrics.reduce((sum, metric) => sum + metric.toolCalls, 0);
        const record = {
            runId,
            taskId: String(task.id || ''),
            title: String(task.title || task.id || ''),
            status,
            trigger: triggerLabel === 'manual' ? '手动运行' : '定时触发',
            startedAt: startedAt.toISOString(),
            finishedAt: finishedAt.toISOString(),
            durationMs: finishedAt.getTime() - startedAt.getTime(),
            errorCount: status === 'failed' ? Math.max(1, errorList.length) : errorList.length,
            sessionId,
            workspace: workspace.id,
            workspaceTitle: workspace.title,
            workspacePath: workspace.path,
            roles: [{ id: 'main', wave: 1, status }],
            waves: [{ wave: 1, status, roles: ['main'] }],
            ...(roleMetrics.length > 0 ? { roleMetrics, steps: totalSteps, toolCalls: totalToolCalls } : {}),
            runtime,
            ...(errorList.length > 0 ? { errors: errorList } : {}),
        };
        if (message)
            record.message = message;
        await writeTerminalRun(runRoot, record);
        // A manual run is the day's fire. Advance both the live scheduler state
        // and scheduler.json, otherwise the next tick catches up behind it and
        // creates a duplicate independent Session.
        const finishedIso = finishedAt.toISOString();
        taskRunState.lastFinishedAt.set(taskKey, finishedIso);
        if (taskRunState.schedulerState?.lastFiredAt)
            taskRunState.schedulerState.lastFiredAt[taskKey] = finishedIso;
        await markSchedulerFired(options.schedulerRoot, taskKey, finishedIso);
        return record;
    }
    finally {
        taskRunState.active.delete(taskKey);
    }
}
