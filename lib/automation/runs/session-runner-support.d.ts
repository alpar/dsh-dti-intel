import { type SessionsLike } from './run-role-backfill.js';
export { isObjectLike, messageOf } from '../../shared/guards.js';
/** Minimal shape of the scheduler's persisted state, shared by both surfaces. */
export { bindReportIndex, publishedReports } from './run-published.js';
export interface SchedulerStateLike {
    [key: string]: unknown;
    lastFiredAt?: Record<string, unknown>;
}
/** Process-wide run state shared by every execution surface. */
export interface TaskRunState {
    active: Map<string, string>;
    lastFinishedAt: Map<string, string>;
    schedulerState: SchedulerStateLike | undefined;
    /** Terminal records that could not be written in this process. */
    terminalWriteFailures: number;
}
/** A stored task row; every field is normalized at the point of use. */
export interface TaskRecord {
    [key: string]: unknown;
    id?: unknown;
    title?: unknown;
    instruction?: unknown;
    description?: unknown;
    category?: unknown;
    mode?: unknown;
    workspace?: unknown;
    workspaceTitle?: unknown;
    context?: unknown;
    templateVersion?: unknown;
    trigger?: unknown;
    timeZone?: unknown;
    limits?: unknown;
    effectiveLimits?: unknown;
    notifications?: unknown;
}
/**
 * The flat task view the scheduler hands to the runner.
 *
 * One function so the field list has a single home and a single test: dropping
 * `notifications` here once made every scheduled run read the task switch as
 * "on" (the runner's absent-field fallback), so a task with Feishu delivery
 * switched off still pushed — while the manual run path, which resolves the
 * full row, was never affected.
 */
export declare function schedulerTaskView(task: Record<string, unknown>, lastFiredAt?: unknown): Record<string, unknown>;
export interface WorkspaceInfo {
    id: string;
    title: string;
    path: string;
}
export interface SessionLike {
    [key: string]: unknown;
    snapshotEvents?: (from: number) => unknown;
}
export interface AgentLike {
    [key: string]: unknown;
    id?: unknown;
    session?: SessionLike;
    /**
     * The host's own lifecycle state for this Agent: `running` while a turn is
     * live (waiting on a tool call or an approval included). `cancel` is a no-op
     * on an Agent that is not running, which is why a cancel request has to read
     * this before promising the caller anything.
     */
    status?: string;
    whenIdle?: () => Promise<unknown>;
    cancel?: (request: {
        kind: string;
    }) => unknown;
}
/** Minimal session-controller contract used by this module. */
export interface SessionControllerLike {
    create: (request: Record<string, unknown>) => Promise<unknown>;
    prompt: (request: Record<string, unknown>, signal: AbortSignal) => Promise<unknown>;
    rename: (request: Record<string, unknown>) => Promise<unknown>;
    resolveAgent: (sessionId: string) => Promise<unknown>;
    /** Optional: list visible Session summaries (id + parentSessionId + origin). */
    list?: (request: Record<string, unknown>) => Promise<unknown>;
}
/** Minimal host context: service lookup plus the one event subscription we need. */
export interface DshContext {
    [key: string]: unknown;
    get?: (name: string) => unknown;
    /**
     * Subscribe to a host event. `options.global` must be honoured: a scheduled
     * run executes in a different context than a page-triggered one, and without
     * it the `session/event` hook never sees the task session's own events.
     */
    on?: (event: string, handler: (...args: unknown[]) => void, options?: Record<string, unknown>) => unknown;
}
export interface RunTaskOptions {
    [key: string]: unknown;
    /** The run-record store: the host's `runs` table. */
    runRoot?: unknown;
    /** The host's `scheduler` table, where occurrence watermarks live. */
    schedulerRoot?: unknown;
    fallbackCwd?: string;
    runtime?: RuntimeLike;
    trigger?: unknown;
    agentPreset?: string;
    profileName?: string;
    signal?: AbortSignal;
}
/** Runtime config snapshot recorded with a run; Feishu delivery is prompt-driven. */
export interface RuntimeLike {
    pushEnabled?: boolean;
    feishuHomeChatId?: string;
    /** Digest set of the packaged canonical scripts the run executed. */
    scripts?: {
        scripts: Array<{
            script: string;
            sha256: string;
            bytes: number;
        }>;
        digest: string;
    };
    /** Optional Python version recorded alongside the script digests. */
    python?: string;
    /** True when the probed Python is older than the pipeline's minimum (3.8). */
    pythonTooOld?: boolean;
}
export interface RunErrorEntry {
    /** ISO time the failure was observed. */
    at: string;
    /** Where the failure happened: turn / tool / timeout / storage / session. */
    phase: string;
    severity: 'error' | 'warn';
    code: string;
    message: string;
    /** Tool name for tool-phase failures. */
    tool?: string;
    /** Tool call id for correlating a result with its call. */
    callId?: string;
    /** What the failing call was asked to do, so the reader can judge the failure. */
    call?: string;
}
export interface RunErrorInput {
    message: unknown;
    code?: unknown;
    phase?: string;
    severity?: 'error' | 'warn';
    tool?: string;
    callId?: string;
    /** Short summary of the call arguments (never the full payload). */
    call?: string;
}
/** CapGen parity: keep the newest 20 distinct failures per run. */
export declare const MAX_ERRORS_PER_RUN = 20;
/** The record shape persisted for a session run (same keys the page reads). */
export interface RoleMetric {
    role: string;
    sessionId: string;
    startedAt: string;
    finishedAt: string;
    wallMs: number;
    activeMs: number;
    events: number;
    steps: number;
    toolCalls: number;
    turns: number;
    /** Per-turn spans inside the wall-clock window; older rows lack it. */
    segments?: Array<{
        startedAt: string;
        finishedAt: string;
    }>;
}
export interface SessionRunRecord {
    [key: string]: unknown;
    runId: string;
    taskId: string;
    title: string;
    status: string;
    trigger: string;
    startedAt: string;
    finishedAt: string;
    durationMs: number;
    errorCount: number;
    sessionId: string;
    workspace: string;
    workspaceTitle: string;
    workspacePath: string;
    roles: Array<Record<string, unknown>>;
    waves: Array<Record<string, unknown>>;
    roleMetrics?: RoleMetric[];
    runtime: RuntimeLike;
    errors?: RunErrorEntry[];
    delivery?: unknown;
    message?: string;
}
interface TurnEndReason {
    kind?: unknown;
    timeout?: unknown;
    reason?: {
        kind?: unknown;
    };
    error?: {
        message?: unknown;
        code?: unknown;
    };
}
export interface TurnEndEventLike {
    type?: unknown;
    data?: {
        reason?: TurnEndReason;
    };
}
/** Parse one tool call's arguments. The host sends a JSON string on `tool/call`,
 * but some adapters hand over an object; accept either so a summary never dies
 * on the wire format. */
export declare function toolArgumentsOf(raw: unknown): Record<string, unknown> | undefined;
/**
 * One-line summary of what a tool call targeted: which query, url, path, command.
 * The reader must be able to judge a failure ("search timed out") without opening
 * the session, so the context lives on the error record itself.
 */
export declare function summarizeToolCall(rawArguments: unknown): string;
export declare function codeOf(error: unknown): string;
/** Service lookup that also tolerates hosts where `ctx.get` is absent. */
export declare function serviceOf(ctx: DshContext, name: string): unknown;
/** Last durable turn outcome, used to settle the run from reality. */
export declare function lastTurnEnd(session: SessionLike | undefined): TurnEndEventLike | undefined;
/**
 * Record the fire in the scheduler's persisted state. A manual run is a real
 * occurrence: without this, the next scheduler tick still sees the task as due
 * and starts a duplicate independent Session after a restart.
 */
export declare function markSchedulerFired(schedulerTable: unknown, taskId: unknown, finishedAt: string): Promise<void>;
export declare function makeRunId(taskId: unknown): string;
export declare function runWorkspaceFor(ctx: DshContext, task: TaskRecord, fallbackPath: string): Promise<WorkspaceInfo>;
export declare function sessionControllerOf(ctx: DshContext): SessionControllerLike;
/** MM-DD + task name + a stable 8-hex run hash. */
export declare function sessionTitle(task: TaskRecord | undefined, startedAt: Date, runId: string): string;
export { MAX_ERROR_MESSAGE_CHARS, sanitizeRunMessage } from '../../shared/errors.js';
/** Push one CapGen-shaped failure entry, deduplicated by phase + code + message. */
export declare function pushRunError(errors: RunErrorEntry[], input: RunErrorInput): void;
/** Back-compat helper used by turn-level error paths. */
export declare function appendError(errors: RunErrorEntry[], message: unknown, code: unknown, severity?: 'error' | 'warn'): void;
/** Flatten a tool result's model-facing content blocks into one readable line. */
/**
 * Infer a failure from a tool result that the host reported as successful.
 * Bash and HTTP probes return `isError: false` even for a non-zero exit or a
 * 4xx/5xx page, so relying on `isError` alone hides most real breakage.
 * Returns a code + severity, or undefined when the text looks clean.
 */
export declare function inferToolFailure(text: string): {
    code: string;
    severity: 'error' | 'warn';
} | undefined;
export declare function toolResultText(content: unknown): string;
/** Deduplicate by phase + code + message, keep insertion order, cap the panel length. */
export declare function dedupeErrors(errors: readonly RunErrorEntry[]): RunErrorEntry[];
/** Write the live (running) row plus its wave/agent placeholders. */
export declare function writeLiveRun(runRoot: unknown, record: Record<string, unknown>): Promise<void>;
/** Write the terminal run row plus its final wave/agent rows. */
export declare function writeTerminalRun(runRoot: unknown, record: SessionRunRecord): Promise<{
    ok: boolean;
    error?: unknown;
}>;
/** What the main session is told once the wall-clock budget is spent. */
export declare function overrunNudgeText(minutes: number): string;
/**
 * Steer the running main session with the overrun nudge. `mode: 'steer'`
 * delivers the text at the agent's next step without ending the turn.
 * Best-effort: a failed nudge must never fail the run.
 */
export declare function sendOverrunNudge(sessionController: SessionControllerLike, request: {
    requestId: string;
    sessionId: string;
    minutes: number;
    signal: AbortSignal;
    timeZone?: unknown;
}): void;
/** How the idle recheck judged the run's session tree. */
export type IdleRecheckVerdict = 'progress' | 'silent' | 'unreadable';
export declare function startProgressWatch(options: {
    sessions: SessionsLike | undefined;
    sessionId: string;
    idleMinutes: number;
    armIdle: () => void;
}): () => void;
/**
 * Re-check whether the run's session tree actually went quiet, used before
 * the idle watchdog ends a run. Both re-arm paths (the event subscription and
 * the tree poll) are best-effort, so a healthy delegated run can lose them
 * all while its subagents keep appending events; the tree itself is the
 * ground truth. Returns 'progress' when the newest tree event falls inside
 * the idle window, 'silent' when the tree has been quiet for the whole
 * window, and 'unreadable' when the tree could not be read in time.
 */
export declare function createIdleRecheck(options: {
    sessions: SessionsLike | undefined;
    idleMinutes: number;
    /** Newest live model-stream chunk seen for the run tree, when available. */
    streamActivityAt?: () => number;
    /** Test hook: shrink the probe timeout instead of waiting the full bound. */
    probeTimeoutMs?: number;
}): (mainSessionId: string) => Promise<IdleRecheckVerdict>;
