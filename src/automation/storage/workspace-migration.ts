import { isRecord } from '../../shared/guards.js'
/**
 * One-time workspace move.
 *
 * Records still pointing at an old workspace directory are repointed to the
 * new one: `workspacePath` on runs and reports, and the registered workspace id
 * on tasks. The move is idempotent — after it nothing matches `from`, so a
 * restart does nothing.
 *
 * Task records hold a workspace *id*, not a path. The id is resolved through
 * the host's workspace registry, so a task never ends up pointing at a
 * registration that does not exist: when the target registration is missing,
 * tasks are left alone and the caller gets a warning.
 */

/** The table surface this move uses. */
export interface WorkspaceTableLike {
  put(key: string, value: unknown): Promise<void>
  entries(): IterableIterator<[string, unknown]>
}

/** The registry slice this move reads. */
export interface WorkspaceRegistryLike {
  list?: () => Array<{ id?: string; path?: string; title?: string }>
}

/** Where the move reads and writes. */
export interface WorkspaceMigrationOptions {
  /** Old workspace path, absolute. */
  from: string
  /** New workspace path, absolute. */
  to: string
  /** Opens one domain table by name; undefined when the table is unavailable. */
  tableOrUndefined: (name: 'reports' | 'runs' | 'tasks') => unknown
  /** Host workspace registry, used to map the task's workspace id. */
  registry?: WorkspaceRegistryLike
  log: (level: string, message: string, detail?: unknown) => void
}

/**
 * Repoint task, run and report records from `from` to `to`.
 *
 * Reports and runs store the workspace path directly. Tasks store the registry
 * id, so the id is looked up on both sides first. Nothing is written for a
 * record that already points at `to`, which is what makes a restart a no-op.
 * @param options - paths, table access, registry and logger.
 * @returns how many records were repointed.
 */
export async function migrateWorkspaceRecords(options: WorkspaceMigrationOptions): Promise<number> {
  const from = String(options.from || '').trim()
  const to = String(options.to || '').trim()
  if (from.length === 0 || to.length === 0 || from === to) return 0
  let changed = 0

  for (const name of ['reports', 'runs'] as const) {
    const table = options.tableOrUndefined(name) as WorkspaceTableLike | undefined
    if (table === undefined) continue
    for (const [key, row] of table.entries()) {
      if (!isRecord(row) || row.workspacePath !== from) continue
      await table.put(key, { ...row, workspacePath: to })
      changed += 1
    }
  }

  const list = options.registry?.list?.() ?? []
  const fromEntry = list.find(entry => String(entry.path || '') === from)
  const toEntry = list.find(entry => String(entry.path || '') === to)
  if (fromEntry?.id !== undefined && toEntry?.id !== undefined && String(fromEntry.id) !== String(toEntry.id)) {
    const taskTable = options.tableOrUndefined('tasks') as WorkspaceTableLike | undefined
    if (taskTable !== undefined) {
      for (const [key, row] of taskTable.entries()) {
        if (!isRecord(row) || !isRecord(row.overrides)) continue
        if (row.overrides.workspace !== fromEntry.id) continue
        const overrides: Record<string, unknown> = { ...row.overrides, workspace: toEntry.id }
        if (typeof toEntry.title === 'string' && toEntry.title.length > 0) {
          overrides.workspaceTitle = toEntry.title
        }
        await taskTable.put(key, { ...row, overrides })
        changed += 1
      }
    }
  } else if (fromEntry?.id !== undefined) {
    options.log('warn', 'workspace_migration_target_missing', { from, to })
  }

  // Run rows keep a workspace *id* as well as the path. The old registration
  // may already be deleted by the time this runs, so the id cannot always be
  // matched through the registry. What is reliable is the pair: the row's
  // `workspacePath` already points at the new directory, yet its `workspace`
  // id is not the new one. Those rows are moved onto the new registration.
  if (toEntry?.id !== undefined) {
    const runTable = options.tableOrUndefined('runs') as WorkspaceTableLike | undefined
    if (runTable !== undefined) {
      for (const [key, row] of runTable.entries()) {
        if (!isRecord(row)) continue
        const currentId = String(row.workspace || '')
        const pointsAtTarget = String(row.workspacePath || '') === to
        if (!pointsAtTarget || currentId === '' || currentId === String(toEntry.id)) continue
        const next: Record<string, unknown> = { ...row, workspace: toEntry.id }
        if (typeof toEntry.title === 'string' && toEntry.title.length > 0) next.workspaceTitle = toEntry.title
        await runTable.put(key, next)
        changed += 1
      }
    }
  }

  if (changed > 0) options.log('info', 'workspace_records_migrated', { changed, from, to })
  return changed
}