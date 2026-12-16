const CACHE = new WeakMap();
/**
 * A string that changes whenever a row is added, removed, or updated.
 *
 * `status` and `finishedAt` are the fields the live→terminal overwrite changes,
 * so they are what makes an overwrite visible. `runId` identifies the row; the
 * iteration key is not used because the domain's key is the caller's, not ours.
 */
export function fingerprintOf(table) {
    if (table === undefined || typeof table.entries !== 'function')
        return '';
    const parts = [];
    for (const [, value] of table.entries()) {
        const row = value;
        if (row === null || typeof row !== 'object') {
            parts.push('?');
            continue;
        }
        parts.push([String(row.runId ?? ''), String(row.status ?? ''), String(row.finishedAt ?? ''), String(row.startedAt ?? '')].join('|'));
    }
    // Sorted so an equivalent table in a different iteration order is recognised
    // as unchanged; the domain makes no ordering promise.
    parts.sort();
    return parts.join('\n');
}
/**
 * The normalized rows for this table, reused when the content is unchanged.
 *
 * `normalize` is the caller's own reader (`readRunHistory`), passed in rather
 * than imported so this module stays independent of the run-row shape and cannot
 * become a second source of truth for it.
 */
export function runsSnapshot(table, limit, normalize) {
    if (table === undefined || typeof table.entries !== 'function')
        return normalize();
    const fingerprint = fingerprintOf(table);
    // A different `limit` must recompute — the slice depends on it, and returning
    // the longer array would ignore the caller's bound. Keeping one entry per
    // limit means two limits coexist instead of evicting each other.
    const cached = CACHE.get(table);
    const reusable = cached !== undefined && cached.fingerprint === fingerprint;
    const hit = reusable ? cached.byLimit.get(limit) : undefined;
    if (hit !== undefined)
        return hit;
    const rows = normalize();
    // A changed fingerprint invalidates every limit at once: the rows underneath
    // them changed, so each cached slice is stale.
    const byLimit = reusable ? cached.byLimit : new Map();
    byLimit.set(limit, rows);
    CACHE.set(table, { fingerprint, byLimit });
    return rows;
}
/**
 * Drop the memo for one table. Tests use it to prove the cache would have hidden
 * a change; production never needs it, because the fingerprint already re-reads
 * whenever the content moves. A WeakMap cannot be cleared wholesale, so there is
 * deliberately no "reset everything" variant — one would be a lie.
 */
export function resetRunSnapshot(table) {
    CACHE.delete(table);
}
