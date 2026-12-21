import { isRecord } from '../../shared/guards.js';
/**
 * Remove builtin task rows whose `sourceBuiltinId` has no definition.
 *
 * @param options - Table access, the live template id set, and a logger.
 * @returns the ids that were deleted, in table order.
 */
export async function removeOrphanBuiltinTasks(options) {
    const table = options.tableOrUndefined();
    if (!table)
        return { removed: [] };
    const known = new Set();
    for (const id of options.templateIds())
        known.add(String(id));
    const removed = [];
    for (const [key, value] of table.entries()) {
        const row = isRecord(value) ? value : {};
        if (row.origin !== 'builtin')
            continue;
        const sourceId = String(row.sourceBuiltinId ?? '').trim();
        // An empty or unknown source id is exactly the dangling pointer this pass
        // exists for; a row naming a live template is left alone.
        if (sourceId.length > 0 && known.has(sourceId))
            continue;
        await table.delete(key);
        removed.push(key);
    }
    if (removed.length > 0) {
        options.log('info', 'orphan_builtin_tasks_removed', { removed });
    }
    return { removed };
}
