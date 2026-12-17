const CACHE = new WeakMap();
/**
 * Canonicalize any JSON-like value with sorted object keys. A run row carries
 * IDs, messages, errors, waves, role metrics and future fields that
 * `normalizeRun` reads; hashing only a fixed subset let every other change hide
 * behind the cache. Values that JSON would collapse (undefined, NaN, Infinity)
 * get distinct markers so adding or changing them still moves the fingerprint.
 */
function canonical(value, seen = new WeakSet()) {
    if (value === undefined)
        return 'undefined';
    if (value === null)
        return 'null';
    if (typeof value === 'string')
        return JSON.stringify(value);
    if (typeof value === 'number') {
        if (Number.isNaN(value))
            return 'number:NaN';
        if (value === Infinity)
            return 'number:Infinity';
        if (value === -Infinity)
            return 'number:-Infinity';
        if (Object.is(value, -0))
            return 'number:-0';
        return 'number:' + String(value);
    }
    if (typeof value === 'boolean')
        return value ? 'true' : 'false';
    if (typeof value === 'bigint')
        return 'bigint:' + value.toString();
    if (typeof value !== 'object')
        return typeof value + ':' + String(value);
    if (value instanceof Date)
        return 'date:' + value.toISOString();
    if (seen.has(value))
        return 'circular';
    seen.add(value);
    try {
        if (Array.isArray(value))
            return '[' + value.map(item => canonical(item, seen)).join(',') + ']';
        const record = value;
        return '{' + Object.keys(record).sort()
            .map(key => JSON.stringify(key) + ':' + canonical(record[key], seen)).join(',') + '}';
    }
    finally {
        seen.delete(value);
    }
}
/**
 * A string that changes whenever a row is added, removed, or any field in its
 * content changes.
 *
 * The whole row is serialized rather than a hand-picked field list so the key
 * cannot drift behind `normalizeRun` (taskId, title, sessionId, message, errors,
 * waves, roleMetrics, runtime/delivery and any future field all participate).
 */
export function fingerprintOf(table) {
    if (table === undefined || typeof table.entries !== 'function')
        return '';
    const parts = [];
    for (const [, value] of table.entries()) {
        parts.push(canonical(value));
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
