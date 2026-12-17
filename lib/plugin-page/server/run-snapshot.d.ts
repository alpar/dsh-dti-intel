/**
 * A string that changes whenever a row is added, removed, or any field in its
 * content changes.
 *
 * The whole row is serialized rather than a hand-picked field list so the key
 * cannot drift behind `normalizeRun` (taskId, title, sessionId, message, errors,
 * waves, roleMetrics, runtime/delivery and any future field all participate).
 */
export declare function fingerprintOf(table: {
    entries(): IterableIterator<[string, unknown]>;
} | undefined): string;
/**
 * The normalized rows for this table, reused when the content is unchanged.
 *
 * `normalize` is the caller's own reader (`readRunHistory`), passed in rather
 * than imported so this module stays independent of the run-row shape and cannot
 * become a second source of truth for it.
 */
export declare function runsSnapshot<T>(table: {
    entries(): IterableIterator<[string, unknown]>;
} | undefined, limit: number, normalize: () => T[]): T[];
/**
 * Drop the memo for one table. Tests use it to prove the cache would have hidden
 * a change; production never needs it, because the fingerprint already re-reads
 * whenever the content moves. A WeakMap cannot be cleared wholesale, so there is
 * deliberately no "reset everything" variant — one would be a lie.
 */
export declare function resetRunSnapshot(table: object): void;
