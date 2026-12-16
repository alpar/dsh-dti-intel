/**
 * Repair old run rows whose session pointer never resolved.
 *
 * A run row is the page's index into a session; without a usable `sessionId`
 * the row has no "open session" action at all, and a row pointing at a deleted
 * session has one that fails. This pass rebuilds that pointer from the durable
 * session index and never guesses: a candidate must match the run's start time
 * and, when both sides have one, the same workspace.
 *
 * Two rules keep it honest:
 *   - `skipped_overlap` rows never had a session by design; only their
 *     misleading `startedAt` (the scheduled instant, not the attempt) is
 *     normalised to the moment they were actually skipped.
 *   - a row whose session is gone keeps the original id under
 *     `sessionIdOriginal` and gets `sessionMissing: true`; nothing is invented.
 *
 * Idempotent: every patch is a no-op once applied.
 */
export interface SessionIndexEntry {
    readonly id: string;
    readonly createdAt: number;
    readonly cwd: string;
    readonly preset: string;
}
export interface RepairRunTable {
    entries(): IterableIterator<[string, unknown]>;
    put(key: string, value: unknown): Promise<void>;
}
export interface RunSessionRepairResult {
    /** Rows that gained a working session pointer. */
    linked: number;
    /** Rows whose pointer was dead and could not be rebuilt. */
    missing: number;
    /** Skipped rows whose start time was moved to the skip moment. */
    normalized: number;
}
export declare function planRunSessionRepair(rows: readonly Record<string, unknown>[], index: readonly SessionIndexEntry[], liveSessionIds?: ReadonlySet<string>): Map<string, Record<string, unknown>>;
/** Apply the plan. Best-effort: one failed write never blocks the rest. */
export declare function repairRunSessions(table: RepairRunTable | undefined, index: readonly SessionIndexEntry[], liveSessionIds?: ReadonlySet<string>): Promise<RunSessionRepairResult>;
/** Read the cheap session projection cache: id, creation time, cwd, preset. */
export declare function readSessionIndex(cacheDir: string, deps: {
    readFileSync: (path: string) => string;
    readdirSync: (path: string) => string[];
}): SessionIndexEntry[];
