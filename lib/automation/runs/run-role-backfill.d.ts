/** One turn's span inside a role's wall-clock window. */
export interface RoleMetricSegment {
    startedAt: string;
    finishedAt: string;
}
/** One role row as the Runs page reads it. */
export interface RoleMetricRow {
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
    segments?: RoleMetricSegment[];
}
/** What this module needs from the host `sessions` service. */
export interface SessionsLike {
    get?: (sessionId: string) => unknown;
    list?: (request?: Record<string, unknown>) => unknown;
}
/**
 * Session ids in this run's tree: the main session plus every descendant.
 * Unknown parents are ignored, so a partial index yields a partial tree.
 */
export declare function collectRunTree(mainSessionId: string, rows: unknown): Set<string>;
/**
 * Add the roles the live window missed, keeping every role it did record.
 * Returns the merged list sorted the way the Runs page expects (start time ascending).
 */
export declare function mergeRoleMetrics(recorded: readonly RoleMetricRow[], tree: ReadonlySet<string>, sessions: SessionsLike | undefined, mainSessionId: string): RoleMetricRow[];
/**
 * Latest persisted event time across the run's session tree.
 *
 * The `session/event` subscription is best-effort: a live run has been seen
 * losing its events mid-flight while its sessions kept appending to their
 * logs. The idle watchdog therefore asks the session store itself what the
 * newest event time is, instead of trusting only delivered events.
 * Returns 0 when the session index or sessions are unreadable.
 */
export declare function latestRunTreeEventAt(sessions: SessionsLike | undefined, mainSessionId: string): Promise<number>;
/**
 * The run's session tree, read from the host's session index.
 * Best-effort: a missing index yields just the main session, which makes the
 * merge a no-op rather than a wrong one.
 */
export declare function readRunTree(sessions: SessionsLike | undefined, mainSessionId: string): Promise<Set<string>>;
