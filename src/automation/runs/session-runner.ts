/**
 * Run one DTI task in a fresh Session owned by the task's Workspace.
 *
 * This is the CapGen-style execution seam: the task does not become a child
 * subagent of the page session. It creates a normal Session through the host
 * session controller, submits the layered run prompt, waits for the Agent to
 * become idle, and records the result in the same runs.jsonl shape the page
 * already reads.
 *
 * The run is three phases over one `RunContext`: `prepareRun` claims the
 * single-flight slot and arms the watchdog, `superviseRun` drives the session
 * and never throws for a run-level failure, `finalizeRun` derives the terminal
 * status and writes the record. Only the last phase writes anything durable.
 *
 * Pure support (types, workspace/artifact adapters, delivery and record
 * writers) lives in `session-runner-support.ts`; this module owns the run
 * state machine and its four public exports.
 */
import { randomUUID } from 'node:crypto'
import { buildRunPrompt } from '../roles/prompt-builder.js'
import { createRunWatchdog, minutesFromLimits, type RunWatchdog } from './run-watchdog.js'
import { inspectArtifact } from './run-artifact.js'
import { reconcileRecordedErrors } from './run-error-reconcile.js'
import { mergeRoleMetrics, readRunTree, type SessionsLike } from './run-role-backfill.js'
import { normalizePipelinePaths } from '../../paths.js'
import { TASK_PREFIX } from '../tasks/task-model.js'
import { outcomeOf } from './run-status.js'
import { markAutomationSession, unmarkAutomationSession } from './automation-sessions.js'
import { markDispatchPhase, notConfigured, upstream } from '../errors.js'
import {
  appendError,
  sendOverrunNudge,
  startProgressWatch,
  codeOf,
  dedupeErrors,
  inferToolFailure,
  isObjectLike,
  lastTurnEnd,
  makeRunId,
  markSchedulerFired,
  messageOf,
  pushRunError,
  publishedReports,
  runWorkspaceFor,
  serviceOf,
  sessionControllerOf,
  sessionTitle,
  summarizeToolCall,
  toolResultText,
  writeLiveRun,
  writeTerminalRun,
} from './session-runner-support.js'
import type {
  AgentLike,
  DshContext,
  RunErrorEntry,
  RunTaskOptions,
  RuntimeLike,
  SessionControllerLike,
  SessionRunRecord,
  TaskRecord,
  TaskRunState,
  WorkspaceInfo,
} from './session-runner-support.js'

export type {
  AgentLike,
  DshContext,
  RunErrorEntry,
  RunTaskOptions,
  RuntimeLike,
  SchedulerStateLike,
  SessionControllerLike,
  SessionLike,
  SessionRunRecord,
  TaskRecord,
  TaskRunState,
  WorkspaceInfo,
} from './session-runner-support.js'

/**
 * Process-wide run state shared by every execution surface (the page's manual
 * run and the task scheduler) because both import this module once per host.
 * `active` is the single-flight guard: one task can never be started twice in
 * the same process, even if a scheduled catch-up fires while a manual run is
 * still alive. `lastFinishedAt` lets the scheduler treat a manual run as the
 * day's fire so it does not catch up behind it.
 */
export const taskRunState: TaskRunState = {
  active: new Map(),
  lastFinishedAt: new Map(),
  schedulerState: undefined,
  terminalWriteFailures: 0,
}

/** Share the scheduler's in-memory state so a manual run advances it too. */
export function bindSchedulerState(state: unknown): void {
  if (state && typeof state === 'object') taskRunState.schedulerState = state as typeof taskRunState.schedulerState
}

/** Whether a task currently owns a live run in this process. */
export function isTaskRunning(taskId: unknown): boolean {
  return taskRunState.active.has(String(taskId ?? ''))
}

/** Surface a terminal-write failure without letting the logger erase the run. */
function warnTerminalWriteFailed(ctx: DshContext, runId: string, error: unknown): void {
  try {
    const logger = isObjectLike(ctx.logger) ? ctx.logger : undefined
    const warn = logger && typeof logger.warn === 'function' ? logger.warn : undefined
    if (warn === undefined) return
    warn.call(logger, 'run_record_write_failed ' + JSON.stringify({ runId, message: messageOf(error) }))
  } catch { /* diagnostics must never fail the run */ }
}

/**
 * A one-line summary of what a tool call was asked to do. The point is to let a
 * reader judge a failure without opening the session: which URL, which query,
 * which file. Never the whole payload.
 */
function callSummaryOf(data: Record<string, unknown>): string {
  // The host serialises `arguments` as a JSON string on `tool/call`; the shared
  // summariser parses it so the failure records what the call targeted.
  return summarizeToolCall(data.arguments ?? data.args)
}

/**
 * Session ids appear both with and without a leading `session-` prefix: the main
 * session keeps it, subagent ids may not, and a header's `parentSession` always
 * keeps it. Compare one normalized form so a subagent's lineage is never missed.
 */
function normalizeSessionId(value: unknown): string {
  return String(value ?? '').replace(/^session-/, '')
}

/** Record one failure on the run's context; the shape is `appendError`'s. */
function addError(context: RunContext, message: unknown, code: unknown, severity?: 'error' | 'warn'): void {
  appendError(context.errors, message, code, severity)
}

/**
 * Per-session accumulator kept while the run is live.
 *
 * Not `RoleMetricRow` from run-role-backfill: that is the *output* shape (ISO
 * strings plus `wallMs`), while this tracks raw milliseconds and an in-flight
 * `activeSince`. The two are converted once, in `finalizeRun`.
 */
interface RoleSessionAccumulator {
  role: string
  sessionId: string
  firstAt: number
  lastAt: number
  events: number
  steps: number
  toolCalls: number
  turns: number
  activeMs: number
  activeSince: number
}

/**
 * The state one run carries from preparation through its terminal record.
 *
 * The mutable half is written by whichever phase owns it; the readonly half is
 * decided once in `prepareRun`. Carrying it explicitly (rather than as closure
 * variables of one long function) is what lets the watchdog, the abort race and
 * the terminal derivation all read the same values.
 */
interface RunContext {
  // ── immutable inputs ──
  readonly ctx: DshContext
  readonly task: TaskRecord
  readonly options: RunTaskOptions
  readonly sessionController: SessionControllerLike
  readonly runId: string
  readonly taskKey: string
  readonly startedAt: Date
  readonly workspace: WorkspaceInfo
  readonly runRoot: unknown
  readonly runtime: RuntimeLike
  readonly triggerLabel: 'manual' | 'scheduled'
  readonly taskTrigger: Record<string, unknown> | undefined
  readonly lifetime: AbortController
  /** Resolves when the watchdog fires, so the idle wait can be raced. */
  readonly aborted: Promise<void>
  readonly limitBlocks: readonly unknown[]
  readonly runTimeoutMinutes: number
  readonly watchdog: RunWatchdog
  // ── mutable, written by whichever phase owns it ──
  sessionId: string
  failure: string
  /** Set when the watchdog ended the run: it overrides the turn-derived status. */
  forcedStatus: string
  stopSessionEvents: unknown
  stopProgressPoll: () => void
  agent: AgentLike | undefined
  overranWallClock: boolean
  /** Id the overrun nudge is sent to; only known once the session exists. */
  nudgeSessionId: string
  readonly errors: RunErrorEntry[]
  /** Tool call names by call id, so a failure can name its tool. */
  readonly toolNames: Map<string, string>
  /** What each call targeted, so a failure is actionable. */
  readonly toolCalls: Map<string, string>
  readonly trackedSessionIds: Set<string>
  readonly roleSessions: Map<string, RoleSessionAccumulator>
}

/**
 * Create and drive one run. Returns the same record shape as the wave runner.
 * `trigger` is `scheduled` for scheduler runs and `manual` for page actions.
 */
export async function runTaskInNewSession(
  ctx: DshContext,
  task: TaskRecord,
  options: RunTaskOptions = {},
): Promise<SessionRunRecord> {
  // `prepareRun` sits INSIDE the try, and `context` starts undefined, so the
  // finally can only touch a claim that was actually made.
  //
  // It used to sit outside, which leaked the single-flight claim: `prepareRun`
  // writes `active` early (deliberately — see its own comment) and can then
  // throw, on a missing `runRoot` or a bad ctx. That throw skipped the finally,
  // so `active` kept the task key forever and every later run of that task
  // failed with "task is already running". Reproduced before the fix:
  // `runTaskInNewSession(ctx, task, {})` with no runRoot threw, and
  // `isTaskRunning(task.id)` still answered true.
  let context: RunContext | undefined
  try {
    // Only a failure here, before a Session exists, is safe for the scheduler
    // to retry; failures after prepare must never replay an existing Session.
    try { context = await prepareRun(ctx, task, options) } catch (error) { throw markDispatchPhase(error, 'prepare') }
    await superviseRun(context)
    return await finalizeRun(context)
  } finally {
    // Only the claim holder may release it: `prepareRun` throwing before setting
    // `context` means it either never claimed, or claimed and failed before
    // returning — in both cases this delete is the correct cleanup, and
    // `prepareRun` no longer leaves anything behind on its failure paths.
    if (context !== undefined) taskRunState.active.delete(context.taskKey)
  }
}

/**
 * Phase 1 — build the run context and arm the watchdog.
 * Owns: single-flight claim, workspace resolution, lifetime wiring, limits.
 *
 * Order is load-bearing: the claim is written *before* the workspace and
 * `runRoot` are resolved, so a second concurrent call is rejected immediately
 * rather than after both have resolved. Do not "fix" this into validate-then-set.
 */
async function prepareRun(
  ctx: DshContext,
  task: TaskRecord,
  options: RunTaskOptions,
): Promise<RunContext> {
  const sessionController = sessionControllerOf(ctx)
  const runId = makeRunId(task.id)
  const taskKey = String(task.id || '')
  // Single-flight: the scheduler's own lease cannot see a manual run, so the
  // shared guard lives here, on the one seam every execution path uses.
  if (taskRunState.active.has(taskKey)) throw upstream('task is already running: ' + taskKey)
  taskRunState.active.set(taskKey, runId)
  // Everything past the claim is wrapped: this function deliberately claims
  // BEFORE it resolves the workspace and runRoot, so a failure in between would
  // otherwise leave the claim set forever and every later run of this task would
  // be rejected with "task is already running". Releasing here keeps the claim
  // and its release in one place, so the caller cannot get it wrong.
  try {
    const startedAt = new Date()
    // The run's own workspace is the only writable root there is. A separate
    // pipeline root outside it could only be written after an escalation, which
    // an unattended run may never request — so there is no second root to keep
    // in sync, and no artifact copy afterwards.
    const workspace = await runWorkspaceFor(ctx, task, options.fallbackCwd || process.cwd())
    // The record store is the domain's `runs` table, never a directory: a run
    // written to a file is a run no page can see. Falling back to one here is what
    // made manually triggered runs invisible.
    const runRoot = options.runRoot
    if (runRoot === undefined) throw notConfigured('runTaskInNewSession: runRoot (the runs table) is required')
  const runtime: RuntimeLike = options.runtime || {}
  const triggerLabel: 'manual' | 'scheduled' = options.trigger === 'manual' ? 'manual' : 'scheduled'
  const taskTrigger = isObjectLike(task.trigger) ? task.trigger : undefined
  // The host `sessionController.prompt(request, signal)` is a Remote method:
  // its second argument is a required AbortSignal, and the implementation
  // calls `signal.throwIfAborted()` before admitting the prompt. Own a
  // run-level controller so a cancelled/aborted run also stops admission.
  const lifetime = new AbortController()
  const abortSignal = options.signal
  if (abortSignal) {
    if (abortSignal.aborted) lifetime.abort(abortSignal.reason)
    else abortSignal.addEventListener('abort', () => lifetime.abort(abortSignal.reason), { once: true })
  }
  // A hung tool would leave `whenIdle()` pending forever; the scheduler would
  // then re-fire on a stale lease and two sessions would share reports/. See
  // run-watchdog.ts.
  const limitBlocks = [task.effectiveLimits, task.limits]
  // Resolves when the watchdog fires. `whenIdle()` never rejects on its own, so
  // without this race a hung tool kept the run alive forever: the lease stayed
  // in `taskRunState.active` and that task could never fire again.
  let wakeOnAbort: () => void = () => {}
  const aborted = new Promise<void>(resolve => { wakeOnAbort = resolve })
  const runTimeoutMinutes = minutesFromLimits(limitBlocks, 'runTimeoutMinutes', 60)
  // Assigned a few lines below; the watchdog's callback runs only after the run
  // is under way, so reading it lazily through the closure is safe and keeps one
  // source of truth for the nudge target instead of a shadowed local.
  let context!: RunContext
  const nudgeOverrun = (): void => {
    sendOverrunNudge(sessionController, {
      requestId: 'dti-nudge-' + randomUUID(),
      sessionId: context.nudgeSessionId,
      minutes: runTimeoutMinutes,
      signal: lifetime.signal,
      timeZone: task.timeZone,
    })
  }
  const watchdog = createRunWatchdog({
    runTimeoutMinutes,
    idleTimeoutMinutes: minutesFromLimits(limitBlocks, 'idleTimeoutMinutes', 5),
    onTimeout: reason => {
      // The wall-clock limit is a budget, not a verdict. On overrun steer the
      // main session to chase its subagents and close out, then keep waiting
      // for the real turn end and the artifact check; only the idle watchdog
      // (genuine lack of progress) ends the run early.
      if (reason === 'run_timeout') { context.overranWallClock = true; nudgeOverrun(); return }
      try { lifetime.abort(new Error(reason)) } catch { /* already aborted */ }
      try { wakeOnAbort() } catch { /* already resolved */ }
    },
  })
  context = {
    ctx,
    task,
    options,
    sessionController,
    runId,
    taskKey,
    startedAt,
    workspace,
    runRoot,
    runtime,
    triggerLabel,
    taskTrigger,
    lifetime,
    aborted,
    limitBlocks,
    runTimeoutMinutes,
    watchdog,
    sessionId: '',
    failure: '',
    forcedStatus: '',
    stopSessionEvents: undefined,
    stopProgressPoll: () => {},
    agent: undefined,
    overranWallClock: false,
    nudgeSessionId: '',
    errors: [],
    toolNames: new Map(),
    toolCalls: new Map(),
    trackedSessionIds: new Set(),
    roleSessions: new Map(),
    }
    return context
  } catch (error) {
    // The claim was made; this function is not returning a context that the
    // caller's finally could release, so release it here. Without this a failed
    // `prepareRun` pins the task as running for the life of the process.
    taskRunState.active.delete(taskKey)
    throw error
  }
}

/**
 * Subscribe the run to every `session/event` in its own session tree, feeding
 * two collectors: failure entries for the run record, and per-session role
 * telemetry.
 *
 * Returns the unsubscribe handle (opaque: whatever `ctx.on` handed back). The
 * subscription is deliberately global — a scheduled run executes in a different
 * context than a page-triggered one, so without `global: true` the hook never
 * sees the task session's own events.
 */
function subscribeRunEvents(context: RunContext): unknown {
  if (typeof context.ctx.on !== 'function') return undefined
  // CapGen parity: collect failures from every session in this run's tree,
  // not just the main session. A subagent's search/tool failure reaches the
  // run record through `session/event` and the parentSession lineage.
  const trackSession = (session: unknown): boolean => {
    if (!isObjectLike(session)) return false
    const selfId = normalizeSessionId(context.sessionId)
    let cursor: Record<string, unknown> | undefined = session
    const visited = new Set<string>()
    for (let hops = 0; cursor !== undefined && hops < 32; hops += 1) {
      const rawId = String(cursor.id || '')
      if (rawId.length === 0) return false
      const id = normalizeSessionId(rawId)
      if (id === selfId || context.trackedSessionIds.has(id)) {
        context.trackedSessionIds.add(id)
        markAutomationSession(id)
        return true
      }
      if (visited.has(id)) return false
      visited.add(id)
      // The durable header is exposed both flattened on the session and (on
      // some hosts) under `.header`; read either, or a subagent's lineage is
      // invisible and its failures never reach the run record.
      const header: Record<string, unknown> | undefined = isObjectLike(cursor.header)
        ? cursor.header
        : undefined
      const parent: string = String(header?.parentSession || cursor.parentSession || '')
      if (parent.length === 0) return false
      cursor = { id: parent }
    }
    return false
  }
  // One row per session, keyed by normalized id. The role is the preset id
  // the session was created with; the main session stays "main".
  const noteRoleEvent = (session: Record<string, unknown>, event: Record<string, unknown>): void => {
    const rawId = String(session.id || '')
    if (rawId.length === 0) return
    const at = Number(event.time || 0)
    if (!Number.isFinite(at) || at <= 0) return
    const id = normalizeSessionId(rawId)
    const header = isObjectLike(session.header) ? session.header : undefined
    const preset = String(header?.agentPreset || session.agentPreset || '')
    const existing = context.roleSessions.get(id)
    if (existing === undefined) {
      context.roleSessions.set(id, {
        role: id === normalizeSessionId(context.sessionId) ? 'main' : (preset || 'subagent'),
        sessionId: rawId,
        firstAt: at,
        lastAt: at,
        events: 1,
        steps: event.type === 'step/start' ? 1 : 0,
        toolCalls: event.type === 'tool/call' ? 1 : 0,
        turns: event.type === 'turn/start' ? 1 : 0,
        activeMs: 0,
        activeSince: event.type === 'turn/start' ? at : 0,
      })
      return
    }
    existing.lastAt = Math.max(existing.lastAt, at)
    existing.events += 1
    if (event.type === 'step/start') existing.steps += 1
    if (event.type === 'tool/call') existing.toolCalls += 1
    if (event.type === 'turn/start') {
      existing.turns += 1
      existing.activeSince = at
    } else if (event.type === 'turn/end' && existing.activeSince > 0) {
      existing.activeMs += Math.max(0, at - existing.activeSince)
      existing.activeSince = 0
    }
    if (existing.role === 'subagent' && preset.length > 0) existing.role = preset
  }
  return context.ctx.on('session/event', (...args: unknown[]) => {
    const session = args[0]
    const event = isObjectLike(args[1]) ? args[1] : undefined
    if (!trackSession(session) || event === undefined) return
    // Any event from this run's session tree is real progress. The lead is
    // routinely blocked inside `wait_agent()` while its subagents work, so
    // arming the idle deadline only at turn boundaries counted a healthy
    // delegation as a hang: the run was sealed as `idle_timeout` while its
    // children kept running, which truncated the recorded roles and wrote
    // NO_ARTIFACT before the report was actually produced.
    context.watchdog.armIdle()
    if (isObjectLike(session)) noteRoleEvent(session, event)
    const data = isObjectLike(event.data) ? event.data : undefined
    if ((event.type === 'tool/call' || event.type === 'tool/ptc-dispatch') && data !== undefined) {
      const callId = String(data.callId || '')
      const name = String(data.name || 'tool')
      if (callId.length > 0) {
        context.toolNames.set(callId, name)
        const summary = callSummaryOf(data)
        if (summary) context.toolCalls.set(callId, summary)
      }
      return
    }
    if (event.type !== 'tool/result' || data === undefined) return
    const message = isObjectLike(data.message) ? data.message : undefined
    const callId = String(message?.toolCallId || '')
    const failureText = toolResultText(message?.content)
    const errorInfo = isObjectLike(data.error) ? data.error : undefined
    const flagged = message?.isError === true
    // Bash/HTTP probes report success (isError:false) even on a non-zero
    // exit or a 4xx/5xx page; infer those so they are not silently lost.
    const inferred = flagged ? undefined : inferToolFailure(failureText)
    if (!flagged && inferred === undefined) return
    const reason = String(errorInfo?.reason || errorInfo?.message || '').trim()
    pushRunError(context.errors, {
      phase: 'tool',
      ...(inferred === undefined ? {} : { severity: inferred.severity }),
      code: errorInfo?.code || errorInfo?.name || inferred?.code || 'tool_error',
      // Keep the tool's own message and the transport reason: either alone
      // can be uninformative.
      message: [failureText, reason && !failureText.includes(reason) ? reason : '']
        .filter(Boolean).join(' — ') || '工具调用失败。',
      ...(context.toolNames.get(callId) === undefined ? {} : { tool: context.toolNames.get(callId)! }),
      ...(callId.length === 0 ? {} : { callId }),
      ...(context.toolCalls.get(callId) === undefined ? {} : { call: context.toolCalls.get(callId)! }),
    })
  }, { global: true })
}

/**
 * Compose the layered run prompt for this context, with every stored path
 * remapped onto the run's own workspace.
 */
async function composeRunPrompt(context: RunContext): Promise<string> {
  const { task, options, workspace, runtime, runId, triggerLabel, taskTrigger } = context
  const outputRoot = workspace.path
  // Stored text from older builds may still embed the fixed root they were
  // created with; rewrite it onto this run's workspace. There is no second
  // root to reconcile with, so this is the only rewrite that happens.
  const remapToWorkspace = (value: unknown): string => normalizePipelinePaths(value, outputRoot)
  const taskContext = remapToWorkspace(task.context || '')
  const taskLimits = isObjectLike(task.limits) ? task.limits : undefined
  const taskEffectiveLimits = isObjectLike(task.effectiveLimits) ? task.effectiveLimits : undefined
  // `resolveTask` has already merged the defaults, so this object exists for
  // every resolved task. Falling back to `{}` when it looked absent turned
  // "not overridden" into "switch off": `feishu === true` then read false and
  // the run was told not to push, even though the switch was on.
  const resolvedNotifications = task.notifications
  const taskNotifications: Record<string, unknown> = isObjectLike(resolvedNotifications)
    ? resolvedNotifications as Record<string, unknown>
    : { feishu: true }
  const prompt = buildRunPrompt({
    id: task.id,
    title: TASK_PREFIX + String(task.title || task.id || ''),
    description: task.description,
    instruction: task.instruction,
    category: task.category,
    context: taskContext,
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
  })
  // A task may carry an absolute pipeline path outside its order; the
  // session runs in its own workspace, so rewrite those paths too.
  return remapToWorkspace(prompt)
}

/**
 * Phase 2 — create the session, publish the live row, submit the prompt,
 * wait for the turn to settle. Never throws for a run-level failure: the
 * failure is recorded on `context.failure` so the terminal record still lands.
 *
 * Two nested scopes, and the difference matters: the inner finally releases the
 * subscription, the progress poll and the unattended marks, but it is only
 * reached once the session exists. The outer finally clears the watchdog on
 * *every* path, including a failure during `create`/`resolveAgent` that never
 * entered the inner scope. Both are as the pre-split function had them.
 */
async function superviseRun(context: RunContext): Promise<void> {
  const { ctx, task, workspace, sessionController, runRoot, runId, startedAt, taskTrigger } = context
  try {
    const created = await sessionController.create({
      ...(workspace.id ? { workspaceId: workspace.id } : { cwd: workspace.path }),
      agentPreset: String(task.mode || context.options.agentPreset || 'dsh-dti-intel'),
    })
    const createdRecord = created as { sessionId?: unknown }
    context.sessionId = String(createdRecord.sessionId || '')
    if (!context.sessionId) throw upstream('sessionController.create returned no sessionId')
    context.nudgeSessionId = context.sessionId
    // Keep the service handle itself: if the plugin is reloaded mid-run the
    // old ctx (and its event listeners) can go away, but the host's session
    // store stays valid and is still the durable source of progress.
    const progressSessions = serviceOf(ctx, 'sessions') as SessionsLike | undefined
    context.trackedSessionIds.add(normalizeSessionId(context.sessionId))
    // Make the unattended guard treat this session (and its children) as a run.
    markAutomationSession(context.sessionId)
    context.stopSessionEvents = subscribeRunEvents(context)
    // Publish the live phase before the prompt. The page dedupes by runId and
    // keeps the last row, so this enables live polling and the cancel action;
    // the terminal record appended below replaces it in the view.
    const liveRecord = {
      runId,
      taskId: String(task.id || ''),
      title: String(task.title || task.id || ''),
      status: 'running',
      trigger: context.triggerLabel === 'manual' ? '手动运行' : '定时触发',
      startedAt: startedAt.toISOString(),
      finishedAt: '',
      durationMs: 0,
      errorCount: 0,
      sessionId: context.sessionId,
      workspace: workspace.id,
      workspaceTitle: workspace.title,
      workspacePath: workspace.path,
      roles: [{ id: 'main', wave: 1, status: 'running' }],
      waves: [{ wave: 1, status: 'running', roles: ['main'] }],
      runtime: context.runtime,
    }
    await writeLiveRun(runRoot, liveRecord)
    try {
      await sessionController.rename({ sessionId: context.sessionId, title: sessionTitle(task, startedAt, runId) })
    } catch { /* title is cosmetic; a missing rename must not fail the run */ }

    const resolved = await sessionController.resolveAgent(context.sessionId)
    const resolvedRecord = resolved as { agent?: unknown }
    if (!resolved || !resolvedRecord.agent) throw upstream('sessionController.resolveAgent returned no agent')
    const agent = resolvedRecord.agent as AgentLike
    context.agent = agent

    const prompt = await composeRunPrompt(context)

    try {
      await sessionController.prompt({
        requestId: 'dti-' + randomUUID(),
        sessionId: context.sessionId,
        mode: 'queue',
        content: [{ type: 'text', text: prompt }],
        clientTimeZone: taskTrigger?.timeZone || task.timeZone || 'Asia/Shanghai',
      }, context.lifetime.signal)
      context.watchdog.armIdle()
      // `session/event` delivery is best-effort (a live run has been observed
      // losing its events mid-flight while its sessions kept appending to the
      // log). Poll the session tree's newest persisted event so the idle
      // deadline follows real progress rather than only the delivery channel.
      context.stopProgressPoll = startProgressWatch({
        sessions: progressSessions,
        sessionId: context.sessionId,
        idleMinutes: minutesFromLimits(context.limitBlocks, 'idleTimeoutMinutes', 5),
        armIdle: () => context.watchdog.armIdle(),
      })
      await Promise.race([(agent.whenIdle as () => Promise<unknown>)(), context.aborted])
      const subagents = serviceOf(ctx, 'subagents')
      if (isObjectLike(subagents) && typeof subagents.waitForTreeWork === 'function') {
        // Keep the receiver: waitForTreeWork reads `this.manager`; a detached
        // function call throws "Cannot read properties of undefined
        // (reading 'manager')" even though the service is healthy.
        const waitForTreeWork = subagents.waitForTreeWork as (subject: unknown) => Promise<boolean>
        while (await waitForTreeWork.call(subagents, agent)) {
          context.watchdog.armIdle()
          await Promise.race([(agent.whenIdle as () => Promise<unknown>)(), context.aborted])
        }
      }
      const sessions = serviceOf(ctx, 'sessions')
      try { await (sessions as { flush?: (subject: unknown) => unknown } | undefined)?.flush?.(agent.session) } catch { /* optional persistence flush */ }
    } finally {
      // Same order as before the split: clear the watchdog first, then stop the
      // progress poll. Reversing it would let an in-flight poll re-arm the idle
      // deadline after the clear and turn a finished run into an idle_timeout.
      context.watchdog.clear()
      context.stopProgressPoll()
      if (typeof context.stopSessionEvents === 'function') context.stopSessionEvents()
      // The run is over: its sessions are no longer unattended.
      for (const id of context.trackedSessionIds) unmarkAutomationSession(id)
    }
  } catch (error) {
    context.failure = messageOf(error)
    addError(context, context.failure, codeOf(error))
  } finally {
    context.watchdog.clear()
  }
}

/**
 * Phase 3 — derive the terminal status, backfill roles, write the record,
 * advance the scheduler water marks. Reads the workspace and the session tree;
 * writes only the runs table and the water marks.
 */
async function finalizeRun(context: RunContext): Promise<SessionRunRecord> {
  const { ctx, task, options, sessionController, runRoot, runId, taskKey, workspace, startedAt, runTimeoutMinutes } = context
  if (context.overranWallClock) {
    addError(context, '运行超过最长运行时间（' + runTimeoutMinutes + ' 分钟），已向主会话发送催办提醒。', 'RUN_TIMEOUT', 'warn')
  }
  const timedOut = context.watchdog.reason()
  if (timedOut === 'idle_timeout') {
    // The idle watchdog fired, so the abort surfaced as an ordinary error.
    // Only lack of progress ends a run early now; the wall-clock overrun
    // above is merely recorded as a warning.
    context.failure = '运行空闲超时，长时间无进展，已中止'
    addError(context, context.failure, 'IDLE_TIMEOUT')
    context.forcedStatus = 'failed'
  }

  const finishedAt = new Date()
  // The host settles a turn with a durable `turn/end` event. Read it after
  // the Agent goes idle: a user cancel or a turn error must not be recorded
  // as a green "succeeded" run just because the Session stopped cleanly.
  const turnEnd = lastTurnEnd(context.agent?.session)
  const turnReason = turnEnd?.data?.reason
  let status = 'failed'
  let message = context.failure
  if (context.forcedStatus !== '') {
    // The watchdog, not the turn, decided how this run ended.
    status = context.forcedStatus
  } else if (context.failure) {
    status = 'failed'
  } else if (turnEnd) {
    status = outcomeOf({ kind: turnReason?.kind === undefined ? undefined : String(turnReason.kind), hasTurnBoundary: true, timeout: turnReason?.timeout === true })
    if (status === 'canceled') message = '运行已取消（' + String(turnReason?.reason?.kind || 'user') + '）'
    else if (status === 'failed') { message = String(turnReason?.error?.message || 'agent turn failed'); addError(context, message, turnReason?.error?.code) }
  } else {
    status = 'unknown_after_restart'
    message = 'no turn boundary was recorded'
    addError(context, message, 'NO_TURN_BOUNDARY')
  }
  // Reconcile failures recorded by subagent roles: their events may never reach
  // the run-level listener, but the recorder wrote them next to the workspace.
  try {
    await reconcileRecordedErrors(context.errors, workspace.path, context.sessionId, startedAt.getTime(), sessionController)
  } catch { /* diagnostics must never fail the run */ }
  const artifact = inspectArtifact(workspace.path, startedAt.getTime(), String(task.category || ''))
  if (artifact.kind === 'missing') {
    // Not a green run: the deliverable never appeared. A warn let a blank
    // report show as success on the board.
    addError(context, '本轮标记成功，但未产生任何报告文件。', 'NO_ARTIFACT')
    if (status === 'succeeded') status = 'failed'
  } else if (artifact.kind === 'empty') {
    addError(context, '报告文件存在但内容为空：' + artifact.file, 'EMPTY_ARTIFACT')
    if (status === 'succeeded') status = 'failed'
  }
  const errorList = dedupeErrors(context.errors)
  const recordedRoles = [...context.roleSessions.values()]
    .filter(metric => metric.events > 0)
    // Accumulator -> RoleMetricRow: milliseconds become ISO bounds and wall
    // time; the two shapes stay deliberately distinct.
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
    }))
  // The live listener only sees events that arrive before the run settles.
  // A role spawned while the lead was blocked in `wait_agent()` can still be
  // missing here, so re-read the run's own session tree and add what is
  // absent. Roles already counted keep their numbers.
  let roleMetrics = recordedRoles
  try {
    const sessionsService = serviceOf(ctx, 'sessions') as Parameters<typeof readRunTree>[0]
    const tree = await readRunTree(sessionsService, context.sessionId)
    roleMetrics = mergeRoleMetrics(recordedRoles, tree, sessionsService, context.sessionId)
  } catch { /* diagnostics must never fail the run */ }
  const totalSteps = roleMetrics.reduce((sum, metric) => sum + metric.steps, 0)
  const totalToolCalls = roleMetrics.reduce((sum, metric) => sum + metric.toolCalls, 0)
  const record: SessionRunRecord = {
    runId,
    taskId: String(task.id || ''),
    title: String(task.title || task.id || ''),
    status,
    trigger: context.triggerLabel === 'manual' ? '手动运行' : '定时触发',
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    durationMs: finishedAt.getTime() - startedAt.getTime(),
    errorCount: status === 'failed' ? Math.max(1, errorList.length) : errorList.length,
    sessionId: context.sessionId,
    workspace: workspace.id,
    workspaceTitle: workspace.title,
    workspacePath: workspace.path,
    roles: [{ id: 'main', wave: 1, status }],
    waves: [{ wave: 1, status, roles: ['main'] }],
    ...(roleMetrics.length > 0 ? { roleMetrics, steps: totalSteps, toolCalls: totalToolCalls } : {}),
    runtime: context.runtime,
    ...(errorList.length > 0 ? { errors: errorList } : {}),
  }
  if (message) record.message = message
  // Write the record first, then advance the water marks: the reverse order
  // would let a crash drop the run while the task already counted as fired.
  const written = await writeTerminalRun(runRoot, record)
  if (!written.ok) {
    taskRunState.terminalWriteFailures += 1
    warnTerminalWriteFailed(ctx, runId, written.error)
  }
  // A manual run is the day's fire. Advance both the live scheduler state
  // and scheduler.json, otherwise the next tick catches up behind it and
  // creates a duplicate independent Session.
  const finishedIso = finishedAt.toISOString()
  taskRunState.lastFinishedAt.set(taskKey, finishedIso)
  if (taskRunState.schedulerState?.lastFiredAt) taskRunState.schedulerState.lastFiredAt[taskKey] = finishedIso
  await markSchedulerFired(options.schedulerRoot, taskKey, finishedIso)
  return record
}
