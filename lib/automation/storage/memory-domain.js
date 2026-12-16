/** One table backed by a `Map`. Keys are coerced to strings like the JSON backend. */
export function createMemoryTable() {
    const rows = new Map();
    return {
        get: key => rows.get(String(key)),
        // Mirrors the host and JSON backends: writes settle asynchronously, so a
        // caller that forgets to await cannot pass here and fail in production.
        put: async (key, value) => { rows.set(String(key), value); },
        delete: async (key) => { rows.delete(String(key)); },
        entries: () => rows.entries(),
    };
}
/**
 * A domain handle over in-memory tables.
 *
 * `table()` is provided rather than a `tables` record on purpose: that is the
 * branch `tableOrUndefined` takes for a host domain, so tests built on this
 * exercise the production path instead of the compatibility fallback.
 */
export function openMemoryDomain(name, tables) {
    const handles = {};
    for (const table of tables)
        handles[table] = createMemoryTable();
    return {
        name,
        table: (table) => handles[table],
        // Nothing to release, but the method must exist: `dispose()` awaits it on
        // every live instance, and `undefined` would throw during unmount.
        async close() { },
    };
}
