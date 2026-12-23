/**
 * The page's storage seam: the task table, the run records, and the report index.
 *
 * These live in the host's `storageDomain`, not in a workspace directory, so
 * they must be read through a table that may still be opening. Keeping the
 * plumbing here leaves `createPageContext` to compose services rather than to
 * know how records are stored.
 *
 * The JSON fallback and the host domain both end up behind the same table
 * surface, which is what lets a test fixture pass a plain Map-backed table.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

import { readSessionIndex, repairRunSessions } from '../../automation/runs/run-session-repair.js'
import { canonicalWorkspacePath } from '../../shared/paths.js'

import { listReports, type ReportRow } from '../server/index.js'

/** The structural table surface this module needs. */
export interface StorageTable {
  get(key: string): unknown
  put(key: string, value: unknown): Promise<void>
  delete(key: string): Promise<void>
  entries(): IterableIterator<[string, unknown]>
}

/** An isolated table for a caller that injected none (tests, minimal hosts). */
export function memoryTable(): StorageTable {
  const rows = new Map<string, unknown>()
  return {
    get: key => rows.get(key),
    put: async (key, value) => { rows.set(key, value) },
    delete: async key => { rows.delete(key) },
    entries: () => rows.entries(),
  }
}

/** One report-index row as the domain stores it. */
interface ReportIndexRow extends ReportRow {
  workspacePath?: string
}

/** Options the storage seam reads off the page handler options. */
export interface StorageOptions {
  workspaceRoot?: unknown
  taskTable?: unknown
  reportTable?: unknown
  runRoot?: unknown
  schedulerRoot?: unknown
  taskReady?: unknown
  /** Enable the run/session link repair. Only the real host wiring sets this. */
  syncRunSessions?: unknown
  listWorkspaces?: () => unknown
  tasks?: () => Promise<Array<{ workspace?: unknown }>>
}

/** The storage surface the page services use. */
export interface PageStorage {
  readonly taskTable: StorageTable
  readonly reportRoot: string
  readonly logRoot: string
  readonly runRoot: unknown
  readonly schedulerRoot: unknown
  /** Await the domain open before reading records. */
  ready(): Promise<void>
  /** Workspace roots that may own reports or run records. */
  workspaceRoots(): Promise<string[]>
  runRoots(): Promise<string[]>
  reportRoots(): Promise<string[]>
  /** Rebuild the report index from the workspaces. */
  syncReportIndex(): Promise<void>
  /** Repair run rows whose session pointer is missing, once per process. */
  syncRunSessionLinks(): Promise<void>
  /** Report index rows, newest first. */
  reportIndex(): Promise<ReportRow[]>
}

/**
 * Build the storage seam for one page context.
 * @param options - the handler options (tables, workspace, readiness gate).
 */
export function createPageStorage(options: StorageOptions): PageStorage {
  const workspaceRoot = String(options.workspaceRoot || '')
  const reportRoot = join(workspaceRoot, 'reports')
  const logRoot = join(workspaceRoot, 'logs')
  const runRoot = (options.runRoot as never) ?? join(workspaceRoot, 'runs')
  const schedulerRoot = (options.schedulerRoot as never) ?? runRoot
  const fallback = memoryTable()
  const taskTable = (options.taskTable as StorageTable | undefined) ?? fallback
  const reportTable = options.reportTable as StorageTable | undefined

  const ready = async (): Promise<void> => {
    if (typeof options.taskReady === 'function') await (options.taskReady as () => Promise<void>)()
  }

  /** Distinct workspace paths: the default one plus every task's. */
  async function workspaceRoots(): Promise<string[]> {
    const roots = new Set<string>()
    // One workspace must not enter twice under two spellings. macOS exposes
    // the same directory as `/tmp/x` and `/private/tmp/x`; the host normalises
    // the path it records while a task or run may still carry the other form.
    // Without this, the index gets two roots for one workspace and stores every
    // report twice.
    const add = (value: unknown): void => {
      const root = canonicalWorkspacePath(value)
      if (root.length > 0) roots.add(root)
    }
    add(workspaceRoot)
    const known = new Map<string, string>()
    for (const row of (typeof options.listWorkspaces === 'function' ? options.listWorkspaces() : []) as Array<Record<string, unknown>>) {
      if (row && row.id !== undefined) known.set(String(row.id), String(row.path || ''))
    }
    try {
      for (const task of (await options.tasks?.()) ?? []) {
        const wanted = String(task.workspace || '')
        const byId = wanted ? known.get(wanted) : ''
        if (byId) { add(byId); continue }
        if (wanted.startsWith('/')) add(wanted)
      }
    } catch { /* a read failure must not empty the page */ }
    // A run records the workspace it actually wrote into, and that is the only
    // proof of where its report lives: tasks may carry no workspace at all, and
    // a run can be pointed at a different one later. Without this, reports from
    // every workspace except the default never enter the index.
    const table = runRoot as StorageTable | undefined
    if (table !== undefined && typeof table.entries === 'function') {
      try {
        for (const [, value] of table.entries()) {
          if (value === null || typeof value !== 'object') continue
          const path = String((value as Record<string, unknown>).workspacePath || '').trim()
          if (path.startsWith('/')) add(path)
        }
      } catch { /* a read failure must not empty the page */ }
    }
    return [...roots]
  }

  async function runRoots(): Promise<string[]> {
    return (await workspaceRoots()).map(root => join(root, 'runs'))
  }

  /** Workspace roots that own a `reports/` directory. */
  async function reportRoots(): Promise<string[]> {
    return workspaceRoots()
  }

  async function syncReportIndex(): Promise<void> {
    if (reportTable === undefined) return
    await ready()
    const roots = await workspaceRoots()
    // One scan per readable workspace: upsert what is there, and remember the
    // exact (workspace, key) pairs so stale rows can be pruned below.
    const scanned = new Set<string>()
    const readable = new Set<string>()
    for (const root of roots) {
      const dir = join(root, 'reports')
      if (!existsSync(dir)) continue
      readable.add(root)
      for (const row of listReports(dir)) {
        // Keyed by workspace + filename: two workspaces can both hold
        // `2026-12-11-newspaper.md`, and a filename-only key let the later scan
        // overwrite the earlier row — one report vanished and the survivor
        // pointed at the wrong file.
        const indexKey = root + '\u0000' + row.key
        scanned.add(indexKey)
        const existing = reportTable.get(indexKey) as ReportIndexRow | undefined
        // Only rewrite when the file or its derived fields changed; the index
        // is read far more often than it is written. Comparing the derived
        // fields too is what retires rows written under an older taxonomy or a
        // fixed summary rule without a stored-data migration: the next scan
        // after an upgrade re-files them.
        if (existing !== undefined && existing.createdAt === row.createdAt && existing.bytes === row.bytes
          && existing.category === row.category && existing.summary === row.summary
          && existing.title === row.title) continue
        await reportTable.put(indexKey, {
          key: row.key,
          date: row.date,
          title: row.title,
          summary: row.summary,
          category: row.category,
          createdAt: row.createdAt,
          bytes: row.bytes,
          workspacePath: root,
          file: row.file,
        })
      }
    }
    // An index row whose file stopped qualifying (a backup, or a file the run
    // rewrote under a different name) must not linger in the list. Only prune
    // rows of workspaces that were actually readable this pass.
    for (const [key, value] of [...reportTable.entries()]) {
      const row = value as ReportIndexRow
      // Compare the canonical path so a row written under an alias spelling
      // (`/tmp/x` vs `/private/tmp/x`) is pruned once the workspace is scanned
      // under its real path — otherwise it lingers as a duplicate.
      const root = canonicalWorkspacePath(row?.workspacePath)
      if (!readable.has(root)) continue
      // Compare the stored key, not the row's `key` field: rows written before
      // the workspace+filename key change are stored under the bare filename,
      // so they would match `scanned` and linger as duplicates forever.
      if (scanned.has(String(key))) continue
      await reportTable.delete(key)
    }
  }

  async function reportIndex(): Promise<ReportRow[]> {
    if (reportTable === undefined) {
      const rows: ReportRow[] = []
      for (const root of await reportRoots()) {
        for (const row of listReports(join(root, 'reports'))) rows.push({ ...row, workspacePath: root })
      }
      return rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    }
    await syncReportIndex()
    const indexed = [...reportTable.entries()]
      .map(([, value]) => (value && typeof value === 'object' ? value as ReportRow : undefined))
      .filter((row): row is ReportRow => row !== undefined)
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    if (indexed.length > 0) return indexed
    // An index that has never been populated (first boot after upgrade) still
    // has to show the reports the workspaces already hold.
    const scanned: ReportRow[] = []
    for (const root of await reportRoots()) {
      for (const row of listReports(join(root, 'reports'))) scanned.push({ ...row, workspacePath: root })
    }
    return scanned.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
  }

  // Run/session linkage is repaired here, in the host-level page service,
  // because the automation plugin is mounted per agent preset: its apply() only
  // runs when a DTI session starts, which may be long after the page opens.
  // This seam runs on the first runs.list call, when the domain is certainly open.
  let runLinkRepairDone = false
  const allowRunRepair = options.syncRunSessions === true
  async function syncRunSessionLinks(): Promise<void> {
    if (runLinkRepairDone) return
    // A test fixture (or a minimal host) passes a plain table whose sessions are
    // synthetic; repairing against the real session cache would clear them.
    if (!allowRunRepair) { runLinkRepairDone = true; return }
    const table = runRoot as StorageTable | undefined
    if (table === undefined || typeof table.entries !== 'function' || typeof table.put !== 'function') return
    const home = String(process.env.DSH_HOME || '').trim() || join(homedir(), '.dsh')
    const cacheDir = join(home, 'storages', 'session_projcache', 'sessions')
    const index = readSessionIndex(cacheDir, { readFileSync: path => readFileSync(path, 'utf8'), readdirSync })
    if (index.length === 0) return
    const live = new Set<string>()
    const sessionRoot = join(home, 'sessions')
    try {
      for (const workspaceDir of readdirSync(sessionRoot)) {
        try { for (const id of readdirSync(join(sessionRoot, workspaceDir))) live.add(id) } catch { /* skip one */ }
      }
    } catch { return }
    await repairRunSessions(table as never, index, live)
    runLinkRepairDone = true
  }

  return {
    taskTable,
    reportRoot,
    logRoot,
    runRoot,
    schedulerRoot,
    ready,
    workspaceRoots,
    runRoots,
    reportRoots,
    syncReportIndex,
    syncRunSessionLinks,
    reportIndex,
  }
}
