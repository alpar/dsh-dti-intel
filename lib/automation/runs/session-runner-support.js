/**
 * Pure support layer for `session-runner`.
 *
 * Types, durable turn-boundary parsing, workspace resolution, artifact sync,
 * session naming and run-record adapters live here so the runner module only
 * keeps the orchestration state machine. Feishu delivery is NOT here: pushes go
 * through the legacy dsh_feishu_send.mjs script invoked by the task prompt.
 */
import { createHash, randomBytes } from 'node:crypto';
import { writeAgent, writeRun, writeWave } from './run-record.js';
import { notConfigured } from '../errors.js';
import { sanitizeRunMessage } from '../../shared/errors.js';
import { isObjectLike } from '../../shared/guards.js';
import { latestRunTreeEventAt } from './run-role-backfill.js';
import { getRuntimeConfig } from '../../config/index.js';
export { isObjectLike, messageOf } from '../../shared/guards.js';
const pad = (value) => String(value).padStart(2, '0');
/** Minimal shape of the scheduler's persisted state, shared by both surfaces. */
export { bindReportIndex, publishedReports } from './run-published.js';
/**
 * The flat task view the scheduler hands to the runner.
 *
 * One function so the field list has a single home and a single test: dropping
 * `notifications` here once made every scheduled run read the task switch as
 * "on" (the runner's absent-field fallback), so a task with Feishu delivery
 * switched off still pushed — while the manual run path, which resolves the
 * full row, was never affected.
 */
export function schedulerTaskView(task, lastFiredAt) {
    return {
        id: task.id,
        state: task.state,
        createdAt: task.createdAt,
        trigger: task.trigger,
        lastFiredAt,
        title: task.title,
        description: task.description,
        instruction: task.instruction,
        category: task.category,
        workspace: task.workspace,
        workspaceTitle: task.workspaceTitle,
        mode: task.mode,
        context: task.context,
        templateVersion: task.templateVersion,
        effectiveLimits: task.effectiveLimits,
        limits: task.limits,
        notifications: task.notifications,
    };
}
/** CapGen parity: keep the newest 20 distinct failures per run. */
export const MAX_ERRORS_PER_RUN = 20;
/** Parse one tool call's arguments. The host sends a JSON string on `tool/call`,
 * but some adapters hand over an object; accept either so a summary never dies
 * on the wire format. */
export function toolArgumentsOf(raw) {
    if (isObjectLike(raw))
        return raw;
    if (typeof raw !== 'string' || raw.trim().length === 0)
        return undefined;
    try {
        const parsed = JSON.parse(raw);
        return isObjectLike(parsed) ? parsed : undefined;
    }
    catch {
        return undefined;
    }
}
/** Argument fields that are large prose payloads, never worth showing as context. */
const CALL_BULK_KEYS = new Set(['prompt', 'instruction', 'content', 'body', 'html', 'text', 'markdown', 'messages', 'stack']);
/**
 * One-line summary of what a tool call targeted: which query, url, path, command.
 * The reader must be able to judge a failure ("search timed out") without opening
 * the session, so the context lives on the error record itself.
 */
export function summarizeToolCall(rawArguments) {
    const args = toolArgumentsOf(rawArguments);
    if (args === undefined)
        return '';
    const pick = (key) => {
        const value = args[key];
        if (typeof value === 'string')
            return value.trim();
        if (Array.isArray(value))
            return value.map(item => String(item)).join(', ');
        return '';
    };
    const parts = [];
    for (const key of ['queries', 'query', 'q', 'url', 'path', 'file_path', 'command', 'repo', 'subreddit', 'platform', 'name', 'description']) {
        const value = pick(key);
        if (!value)
            continue;
        parts.push(value.length > 120 ? value.slice(0, 117) + '...' : value);
        if (parts.length >= 2)
            break;
    }
    if (parts.length === 0) {
        // Unknown tool shape: keep a bounded, redacted excerpt so there is still some
        // context instead of a bare error message.
        const small = {};
        for (const [key, value] of Object.entries(args)) {
            if (!CALL_BULK_KEYS.has(key))
                small[key] = value;
        }
        let json = '';
        try {
            json = JSON.stringify(small);
        }
        catch {
            json = '';
        }
        if (json && json !== '{}')
            parts.push(json.length > 120 ? json.slice(0, 117) + '...' : json);
    }
    return parts.join(' · ');
}
export function codeOf(error) {
    if (isObjectLike(error)) {
        const code = error.code;
        if (code)
            return String(code);
    }
    return '';
}
/** Service lookup that also tolerates hosts where `ctx.get` is absent. */
export function serviceOf(ctx, name) {
    try {
        return typeof ctx.get === 'function' ? ctx.get(name) : undefined;
    }
    catch {
        return undefined;
    }
}
/** Last durable turn outcome, used to settle the run from reality. */
export function lastTurnEnd(session) {
    try {
        if (typeof session?.snapshotEvents !== 'function')
            return undefined;
        const events = session.snapshotEvents(0);
        if (!Array.isArray(events))
            return undefined;
        for (let index = events.length - 1; index >= 0; index -= 1) {
            const event = events[index];
            if (isObjectLike(event) && event.type === 'turn/end')
                return event;
        }
    }
    catch { /* a missing session log cannot rewrite the run result */ }
    return undefined;
}
/**
 * Record the fire in the scheduler's persisted state. A manual run is a real
 * occurrence: without this, the next scheduler tick still sees the task as due
 * and starts a duplicate independent Session after a restart.
 */
export async function markSchedulerFired(schedulerTable, taskId, finishedAt) {
    // Watermarks live in the domain's `scheduler` table as one `state` document.
    // This used to accept only a directory path and silently return for anything
    // else — with the table it was passed, so every manual run skipped the write
    // and the next tick saw the task as still due.
    const table = schedulerTable;
    if (!table || typeof table.get !== 'function' || typeof table.put !== 'function')
        return;
    try {
        const current = table.get('state');
        const state = isObjectLike(current) ? { ...current } : {};
        if (!isObjectLike(state.lastFiredAt))
            state.lastFiredAt = {};
        if (!isObjectLike(state.leases))
            state.leases = {};
        state.lastFiredAt[String(taskId)] = finishedAt;
        delete state.leases[String(taskId)];
        await table.put('state', state);
    }
    catch { /* persistence is best-effort; the in-memory merge still holds */ }
}
export function makeRunId(taskId) {
    const now = new Date();
    const stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate())
        + '-' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + pad(now.getUTCSeconds());
    const safe = String(taskId || 'task').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 48);
    return 'run-' + safe + '-' + stamp + '-' + randomBytes(2).toString('hex');
}
function workspaceFor(ctx, task, fallbackPath) {
    let registry;
    try {
        registry = ctx.get?.('workspaceRegistry');
    }
    catch {
        registry = undefined;
    }
    const registryLike = isObjectLike(registry) ? registry : undefined;
    const entities = registryLike && typeof registryLike.list === 'function'
        ? registryLike.list()
        : [];
    const declared = String(task.workspace || '').trim();
    // A custom task that leaves its workspace empty follows the default workspace
    // set on the plugin config page (defaultWorkspace id), the same setting
    // templates use when they are added. Falling through to the first registered
    // workspace — and with none registered to the process cwd — wrote reports
    // into the repository root instead.
    const configuredDefault = declared === ''
        ? String(getRuntimeConfig().defaultWorkspace || '').trim()
        : '';
    const wanted = declared || configuredDefault;
    let entity = wanted && registryLike && typeof registryLike.get === 'function'
        ? registryLike.get(wanted)
        : undefined;
    if (!entity && wanted) {
        entity = entities.find(item => String(item.id || '') === wanted || String(item.path || '') === wanted);
    }
    // Older task rows may store a display title instead of an id. Resolve that
    // title against the live registry; a renamed workspace keeps its id, so the
    // id lookup above remains the normal path.
    if (!entity && task.workspaceTitle) {
        entity = entities.find(item => String(item.title || '') === String(task.workspaceTitle));
    }
    // Only a task that names no workspace may fall back to the first registered
    // one — a stale configured default must not widen that to every task.
    if (!entity && entities.length > 0 && !declared)
        entity = entities[0];
    if (!entity)
        return { id: '', title: String(task.workspaceTitle || ''), path: fallbackPath };
    return { id: String(entity.id || ''), title: String(entity.title || ''), path: String(entity.path || fallbackPath) };
}
export async function runWorkspaceFor(ctx, task, fallbackPath) {
    // Keep the task's own workspace. The runner syncs artifacts to the canonical
    // pipeline root after the turn instead of moving the session there.
    return workspaceFor(ctx, task, fallbackPath);
}
export function sessionControllerOf(ctx) {
    const controller = serviceOf(ctx, 'sessionController');
    if (!isObjectLike(controller) || typeof controller.create !== 'function' || typeof controller.prompt !== 'function') {
        throw notConfigured('sessionController.create/prompt is required for task runs');
    }
    return controller;
}
/** MM-DD + task name + a stable 8-hex run hash. */
export function sessionTitle(task, startedAt, runId) {
    const trigger = task && isObjectLike(task.trigger) ? task.trigger : undefined;
    const timeZone = String(trigger?.timeZone || task?.timeZone || 'Asia/Shanghai');
    let stamp = '';
    try {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone, month: '2-digit', day: '2-digit',
        }).formatToParts(startedAt instanceof Date ? startedAt : new Date(startedAt));
        const value = (type) => parts.find(part => part.type === type)?.value || '';
        stamp = value('month') + '-' + value('day');
    }
    catch {
        const date = startedAt instanceof Date ? startedAt : new Date(startedAt);
        stamp = String(date.getUTCMonth() + 1).padStart(2, '0') + '-' + String(date.getUTCDate()).padStart(2, '0');
    }
    const name = String(task?.title || task?.id || '任务').replace(/^\[DTI\]\s*/, '').replace(/\s+/g, ' ').trim() || '任务';
    const hash = createHash('sha256').update(String(runId || '')).digest('hex').slice(0, 8);
    return (stamp + ' ' + name + ' ' + hash).slice(0, 120);
}
// The single-flight cap, redaction and digest live in `src/shared/errors.ts`.
// They are re-exported here because this module was their home and callers (and
// the tests) import them from this path; a second copy would be the very drift
// the move exists to prevent.
export { MAX_ERROR_MESSAGE_CHARS, sanitizeRunMessage } from '../../shared/errors.js';
/** Push one CapGen-shaped failure entry, deduplicated by phase + code + message. */
export function pushRunError(errors, input) {
    const message = sanitizeRunMessage(input.message);
    if (message.length === 0)
        return;
    const phase = String(input.phase || 'turn');
    const code = String(input.code || 'automation_error');
    if (errors.some(item => item.phase === phase && item.code === code && item.message === message))
        return;
    errors.push({
        at: new Date().toISOString(),
        phase,
        severity: input.severity || 'error',
        code,
        message,
        ...(input.tool === undefined ? {} : { tool: input.tool }),
        ...(input.callId === undefined ? {} : { callId: input.callId }),
        ...(input.call === undefined ? {} : { call: input.call }),
    });
    if (errors.length > MAX_ERRORS_PER_RUN)
        errors.splice(0, errors.length - MAX_ERRORS_PER_RUN);
}
/** Back-compat helper used by turn-level error paths. */
export function appendError(errors, message, code, severity = 'error') {
    pushRunError(errors, { message, code, severity, phase: 'turn' });
}
/** Flatten a tool result's model-facing content blocks into one readable line. */
/**
 * Infer a failure from a tool result that the host reported as successful.
 * Bash and HTTP probes return `isError: false` even for a non-zero exit or a
 * 4xx/5xx page, so relying on `isError` alone hides most real breakage.
 * Returns a code + severity, or undefined when the text looks clean.
 */
export function inferToolFailure(text) {
    const body = String(text || '');
    if (body.trim().length === 0)
        return undefined;
    if (/\[exit code: [1-9]\d*\]/.test(body))
        return { code: 'COMMAND_FAILED', severity: 'error' };
    if (/SSRF blocked/i.test(body))
        return { code: 'SSRF_BLOCKED', severity: 'error' };
    if (/tool call timed out|timed out after \d+/i.test(body))
        return { code: 'TOOL_TIMEOUT', severity: 'error' };
    if (/fetch failed|ECONNREFUSED|ENOTFOUND|EAI_AGAIN/i.test(body))
        return { code: 'NETWORK_ERROR', severity: 'error' };
    if (/(^|\n)\s*(Error|Traceback|Exception):/.test(body))
        return { code: 'tool_error', severity: 'error' };
    if (/No such file or directory|command not found/i.test(body))
        return { code: 'PATH_NOT_FOUND', severity: 'warn' };
    if (/Permission denied|not permitted/i.test(body))
        return { code: 'PERMISSION_DENIED', severity: 'error' };
    if (/HTTP:?\s*[45]\d\d/.test(body))
        return { code: 'HTTP_ERROR', severity: 'warn' };
    return undefined;
}
export function toolResultText(content) {
    if (typeof content === 'string')
        return content;
    if (!Array.isArray(content))
        return '';
    const parts = [];
    for (const block of content) {
        if (typeof block === 'string') {
            parts.push(block);
            continue;
        }
        if (!isObjectLike(block))
            continue;
        const text = block.text ?? block.content;
        if (typeof text === 'string' && text.trim().length > 0)
            parts.push(text);
    }
    return parts.join('\n').trim();
}
/** Deduplicate by phase + code + message, keep insertion order, cap the panel length. */
export function dedupeErrors(errors) {
    const seen = new Set();
    return errors
        .filter(item => {
        const key = item.phase + '\u0000' + item.code + '\u0000' + item.message;
        if (seen.has(key))
            return false;
        seen.add(key);
        return true;
    })
        .slice(-MAX_ERRORS_PER_RUN);
}
/** Write the live (running) row plus its wave/agent placeholders. */
export async function writeLiveRun(runRoot, record) {
    const runId = String(record.runId || '');
    try {
        await writeRun(runRoot, record);
        await writeWave(runRoot, runId, { wave: 1, status: 'running', roles: ['main'] });
        await writeAgent(runRoot, runId, { wave: 1, role: 'main', status: 'running' });
    }
    catch { /* live progress is best-effort; the terminal record still writes */ }
}
/** Write the terminal run row plus its final wave/agent rows. */
export async function writeTerminalRun(runRoot, record) {
    const runId = String(record.runId || '');
    const status = String(record.status || '');
    try {
        await writeRun(runRoot, record);
        await writeWave(runRoot, runId, { wave: 1, status, roles: ['main'] });
        await writeAgent(runRoot, runId, { wave: 1, role: 'main', status });
        return { ok: true };
    }
    catch (error) {
        // A recording failure must not erase the task result; the caller reports it.
        return { ok: false, error };
    }
}
/** What the main session is told once the wall-clock budget is spent. */
export function overrunNudgeText(minutes) {
    return '【运行时效催办】本轮已超过最长运行时间（' + minutes + ' 分钟）。请立即提速收口：'
        + '① 用 send_message 逐一催办仍在工作的子智能体，要求它们马上回传已有结果或阶段性结论，不再扩大检索或开新方向；'
        + '② 对尚未回传的子任务，按已拿到的结果收口，缺口就标注缺口，不再等待补齐；'
        + '③ 主会话优先完成主报告并写到指定落盘路径，再补可选项；不要启动新的子代理或新任务。';
}
/**
 * Steer the running main session with the overrun nudge. `mode: 'steer'`
 * delivers the text at the agent's next step without ending the turn.
 * Best-effort: a failed nudge must never fail the run.
 */
export function sendOverrunNudge(sessionController, request) {
    const sessionId = String(request.sessionId || '');
    if (sessionId.length === 0)
        return;
    try {
        void Promise.resolve(sessionController.prompt({
            requestId: request.requestId,
            sessionId,
            mode: 'steer',
            content: [{ type: 'text', text: overrunNudgeText(request.minutes) }],
            clientTimeZone: String(request.timeZone || 'Asia/Shanghai'),
        }, request.signal)).catch(() => { });
    }
    catch { /* best-effort */ }
}
/**
 * Poll the run's session tree for the newest persisted event and re-arm the
 * idle deadline on progress. Returns a stop function; polling never throws.
 */
/** Upper bound for one tree probe; a wedged host call must not stop re-arms. */
const TREE_PROBE_TIMEOUT_MS = 12_000;
const TREE_PROBE_DONE = Symbol('tree-probe-done');
/**
 * Race one async probe against a bounded guard so a hung `sessions` call
 * cannot wedge the caller. Resolves to the probe value, or `fallback` when
 * the probe did not settle in time.
 */
async function probeWithTimeout(probe, fallback, timeoutMs = TREE_PROBE_TIMEOUT_MS) {
    let timer;
    try {
        const guard = new Promise(resolve => {
            timer = setTimeout(() => resolve(TREE_PROBE_DONE), timeoutMs);
        });
        const settled = await Promise.race([probe.then(value => ({ value }), () => ({ value: fallback })), guard]);
        return settled === TREE_PROBE_DONE ? fallback : settled.value;
    }
    finally {
        if (timer !== undefined)
            clearTimeout(timer);
    }
}
export function startProgressWatch(options) {
    if (options.idleMinutes <= 0)
        return () => { };
    let seen = 0;
    let busy = false;
    const poll = async () => {
        if (busy)
            return;
        busy = true;
        try {
            // A hung `sessions` call used to wedge this loop for good (`busy` stayed
            // true), which stopped every later re-arm and sealed a healthy delegated
            // run as idle_timeout while its subagents kept producing events. The
            // probe is therefore bounded: a stalled call counts as "no new event"
            // and the next tick tries again.
            const latest = await probeWithTimeout(latestRunTreeEventAt(options.sessions, options.sessionId), 0);
            if (latest > seen) {
                seen = latest;
                options.armIdle();
            }
        }
        catch { /* progress polling is best-effort */ }
        finally {
            busy = false;
        }
    };
    const period = Math.max(25, Math.min(30_000, Math.floor(options.idleMinutes * 60_000 / 3)));
    const timer = setInterval(() => { void poll(); }, period);
    if (typeof timer.unref === 'function')
        timer.unref();
    void poll();
    return () => { clearInterval(timer); };
}
/**
 * Re-check whether the run's session tree actually went quiet, used before
 * the idle watchdog ends a run. Both re-arm paths (the event subscription and
 * the tree poll) are best-effort, so a healthy delegated run can lose them
 * all while its subagents keep appending events; the tree itself is the
 * ground truth. Returns 'progress' when the newest tree event falls inside
 * the idle window, 'silent' when the tree has been quiet for the whole
 * window, and 'unreadable' when the tree could not be read in time.
 */
export function createIdleRecheck(options) {
    // The window is the idle deadline itself; callers only arm the recheck when
    // an idle deadline is configured, so no lower-bound guard is wanted here.
    const windowMs = options.idleMinutes * 60_000;
    return async (mainSessionId) => {
        if (options.sessions === undefined || String(mainSessionId || '').length === 0)
            return 'unreadable';
        const at = await probeWithTimeout(latestRunTreeEventAt(options.sessions, mainSessionId), 0, options.probeTimeoutMs);
        if (!(Number.isFinite(at) && at > 0))
            return 'unreadable';
        const streamAt = Number(options.streamActivityAt?.() || 0);
        const latest = Number.isFinite(streamAt) && streamAt > at ? streamAt : at;
        return Date.now() - latest < windowMs ? 'progress' : 'silent';
    };
}
