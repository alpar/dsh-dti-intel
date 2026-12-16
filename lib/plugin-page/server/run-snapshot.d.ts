/**
 * A string that changes whenever a row is added, removed, or updated.
 *
 * `status` and `finishedAt` are the fields the live→terminal overwrite changes,
 * so they are what makes an overwrite visible. `runId` identifies the row; the
 * iteration key is not used because the domain's key is the caller's, not ours.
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
