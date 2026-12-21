import { isRecord } from '../../shared/guards.js'

/**
 * Drop builtin task rows whose template no longer ships.
 *
 * A builtin row is a pointer at a template definition: the row carries
 * `origin: 'builtin'` plus a `sourceBuiltinId`, and every readable field comes
 * from that definition. When a template is retired (or a combined template is
 * split into separate ones), the row can outlive its definition and keep
 * pointing at nothing. Such a row cannot be deleted through the task service,
 * because `remove` refuses every builtin by design — hibernating it just parks
 * the dangling pointer back in the template catalog, where it shows as a blank
 * card that fails when added.
 *
 * So the rule this pass enforces is narrower than "delete builtins": a row is
 * removed only when it is builtin *and* its definition is missing. Builtins
 * that still have a template are never touched. The pass is idempotent — after
 * it runs no row matches, so a restart does nothing — and it only touches the
 * domain, never a workspace file.
 */

/** The slice of a stored row this pass reads. */
interface StoredRowLike {
  origin?: unknown
  sourceBuiltinId?: unknown
}

/** The table surface the cleanup uses. */
export interface TaskTableLike {
  delete(key: string): Promise<void>
  entries(): IterableIterator<[string, unknown]>
}

/** Where the cleanup reads and writes. */
export interface OrphanBuiltinCleanupOptions {
  /** Opens the tasks table; undefined when the host has no storage domain. */
  tableOrUndefined: () => TaskTableLike | undefined
  /** The template ids that still ship, so a row can be judged against them. */
  templateIds: () => Iterable<string>
  log: (level: string, message: string, detail?: unknown) => void
}

/** The ids this pass removed, so the caller can log or assert on them. */
export interface OrphanBuiltinCleanupResult {
  removed: string[]
}

/**
 * Remove builtin task rows whose `sourceBuiltinId` has no definition.
 *
 * @param options - Table access, the live template id set, and a logger.
 * @returns the ids that were deleted, in table order.
 */
export async function removeOrphanBuiltinTasks(options: OrphanBuiltinCleanupOptions): Promise<OrphanBuiltinCleanupResult> {
  const table = options.tableOrUndefined()
  if (!table) return { removed: [] }
  const known = new Set<string>()
  for (const id of options.templateIds()) known.add(String(id))
  const removed: string[] = []
  for (const [key, value] of table.entries()) {
    const row: StoredRowLike = isRecord(value) ? value as StoredRowLike : {}
    if (row.origin !== 'builtin') continue
    const sourceId = String(row.sourceBuiltinId ?? '').trim()
    // An empty or unknown source id is exactly the dangling pointer this pass
    // exists for; a row naming a live template is left alone.
    if (sourceId.length > 0 && known.has(sourceId)) continue
    await table.delete(key)
    removed.push(key)
  }
  if (removed.length > 0) {
    options.log('info', 'orphan_builtin_tasks_removed', { removed })
  }
  return { removed }
}
