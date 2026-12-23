/**
 * How many reports a series already published, for the edition line.
 *
 * The `第 N 期` count must come from the persisted report index the board reads.
 * Counting files in the workspace gave one report two different numbers once a
 * task changed workspace, because the page counted the index and the run counted
 * a directory.
 */
import { join } from 'node:path'
import { readdir } from 'node:fs/promises'
import { reportPeriodToken } from '../reports/report-contract.js'
import { canonicalWorkspacePath } from '../../shared/paths.js'

/**
 * The report index reader the host injects once the page storage is open.
 *
 * Returns `undefined` when no reader is wired (a headless caller or a test
 * fixture), so the caller can fall back to scanning the workspace.
 */
type IndexedReportRow = { file?: unknown; date?: unknown; workspacePath?: unknown }
let indexedReportReader: (() => Promise<readonly IndexedReportRow[]>) | undefined

/** Wire the persisted report index; called once from the page assembly. */
export function bindReportIndex(reader: (() => Promise<readonly IndexedReportRow[]>) | undefined): void {
  indexedReportReader = reader
}

async function indexedPublishedReports(): Promise<Array<{ file: string; date: string; workspacePath: string }> | undefined> {
  if (indexedReportReader === undefined) return undefined
  try {
    const rows = await indexedReportReader()
    return rows
      .filter(row => row && typeof row === 'object')
      .map(row => ({
        file: String(row.file || ''),
        date: String(row.date || ''),
        workspacePath: String(row.workspacePath || ''),
      }))
      .filter(row => row.file !== '' && row.date !== '')
  } catch {
    return undefined
  }
}

/**
 * Reports a workspace already holds, in the shape the issue counter reads.
 *
 * Read from the reports directory rather than from the storage-domain index: a
 * run must be able to count before any page has opened, and the index is itself
 * built by scanning these files. Any read failure yields an empty list, which
 * the counter treats as "first issue" instead of failing the run.
 */
export async function publishedReports(workspaceRoot: unknown): Promise<Array<{ file: string; date: string }>> {
  const root = String(workspaceRoot || '').trim()
  if (!root) return []
  // Prefer the persisted index the board reads: counting files here and there
  // gave one report two different issue numbers once a task changed workspace.
  const indexed = await indexedPublishedReports()
  if (indexed !== undefined) {
    // Compare canonical paths: a task may still carry `/tmp/x` while the host
    // recorded `/private/tmp/x` for the same directory. A raw string compare
    // would see no published reports and restart the edition at 1.
    const wanted = canonicalWorkspacePath(root)
    return indexed.filter(row => canonicalWorkspacePath(row.workspacePath) === wanted)
  }
  const dir = join(root, 'reports')
  let names: string[] = []
  try { names = await readdir(dir) } catch { return [] }
  const rows: Array<{ file: string; date: string }> = []
  for (const name of names) {
    if (!name.endsWith('.md')) continue
    const period = reportPeriodToken(name)
    if (period === undefined) continue
    rows.push({ file: name, date: period })
  }
  return rows
}
