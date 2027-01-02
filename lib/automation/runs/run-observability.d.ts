import type { DshContext, RunErrorEntry } from './session-runner-support.js';
import type { RunWatchdog } from './run-watchdog.js';
import type { RoleMetricRow } from './run-role-backfill.js';
/** Per-session accumulator kept while the run is live. */
export interface RoleSessionAccumulator {
    role: string;
    sessionId: string;
    firstAt: number;
    lastAt: number;
    events: number;
    steps: number;
    toolCalls: number;
    turns: number;
    activeMs: number;
    activeSince: number;
    /** One span per turn: [turn/start, turn/end], open while the turn runs. */
    turnSpans: Array<{
        startAt: number;
        endAt: number;
    }>;
}
/** The slice of RunContext this module observes. */
export interface RunObservabilityContext {
    readonly ctx: DshContext;
    readonly watchdog: RunWatchdog;
    readonly errors: RunErrorEntry[];
    readonly toolNames: Map<string, string>;
    readonly toolCalls: Map<string, string>;
    sessionId: string;
    readonly trackedSessionIds: Set<string>;
    readonly roleSessions: Map<string, RoleSessionAccumulator>;
    /**
     * Usage callback. `steps` counts only the main session (a per-tree cap on
     * lead steps, so a verifier/analyst that burns dozens of its own steps cannot
     * starve the lead of its budget); `toolCalls` stays tree-wide.
     */
    onUsage?: (usage: {
        steps: number;
        toolCalls: number;
    }) => void;
    /** Last time a live model stream chunk was seen for this run's tree. */
    noteStreamActivity?: (at: number) => void;
}
/** Normalize the optional `session-` prefix shared by main and subagent ids. */
export declare function normalizeSessionId(value: unknown): string;
/** Surface a terminal-write failure without letting the logger erase the run. */
export declare function warnTerminalWriteFailed(ctx: DshContext, runId: string, error: unknown): void;
/**
 * Subscribe the run to every `session/event` in its own session tree: tool
 * failures feed the run record and events accumulate per-role telemetry.
 * The subscription is global because scheduled runs live in another context.
 */
export declare function subscribeRunEvents(context: RunObservabilityContext): unknown;
/** Convert live accumulators into the persisted RoleMetricRow shape. */
export declare function roleMetricsOf(roleSessions: ReadonlyMap<string, RoleSessionAccumulator>): RoleMetricRow[];
/** Close a still-open turn at the session's last event; drop empty spans. */
export declare function turnSegmentsOf(spans: ReadonlyArray<{
    startAt: number;
    endAt: number;
}>, lastAt: number): Array<{
    startedAt: string;
    finishedAt: string;
}>;
