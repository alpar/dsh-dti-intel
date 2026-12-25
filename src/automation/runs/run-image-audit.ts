/**
 * Audit finished picture-card runs for broken inline images.
 *
 * The publisher now refuses a report whose base64 was truncated, and the run
 * finalizer records REPORT_IMAGE_INVALID. Runs that settled before that guard
 * existed still read "succeeded" while their page showed broken pictures.
 * This pass is the idempotent repair: for every succeeded pictorial run whose
 * report carries a damaged inline image, append the error the run should have
 * recorded and settle it as failed. Records are written through the runs table
 * (storageDomain) — never by editing a storage file.
 *
 * It is deliberately narrow: only `pictorial` (the picture card is the
 * deliverable), only a report whose mtime falls inside the run's window, and
 * only runs that do not already carry the error. Anything it cannot prove is
 * left untouched.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { auditReportImages, describeImageProblems } from '../reports/report-images.js'
import { readPublishedReportCalls, sessionsRootFor } from './session-log.js'

export const RUN_IMAGE_AUDIT_VERSION = 1

export interface RunImageAuditTable {
  entries(): IterableIterator<[string, unknown]>
  get?(key: string): unknown
  put(key: string, value: unknown): Promise<void>
}

export interface RunImageAuditOptions {
  /** The `runs` table (storageDomain). */
  runTable: RunImageAuditTable | undefined
  /** The `tasks` table, used for a run row that carries no category of its own. */
  taskTable?: RunImageAuditTable
  /** Injected for tests. */
  now?: () => number
  /** Session-log root (defaults to the host's sessions directory). */
  sessionsRoot?: string
}

export interface RunImageAuditResult {
  /** Rows that were rewritten because a broken image was proven. */
  flagged: number
  /** Rows already carrying the audit verdict. */
  skipped: number
}

/** The report a run wrote, found by the run's own time window. */
function reportInWindow(workspacePath: string, startedMs: number, finishedMs: number): string | undefined {
  if (!workspacePath) return undefined
  const root = join(workspacePath, 'reports')
  if (!existsSync(root)) return undefined
  let best: { file: string; mtimeMs: number } | undefined
  try {
    for (const name of readdirSync(root)) {
      if (!name.endsWith('.md')) continue
      const full = join(root, name)
      let info
      try { info = statSync(full) } catch { continue }
      if (info.mtimeMs < startedMs - 1000 || info.mtimeMs > finishedMs + 60_000) continue
      if (best === undefined || info.mtimeMs > best.mtimeMs) best = { file: full, mtimeMs: info.mtimeMs }
    }
  } catch { return undefined }
  return best?.file
}

function categoryOf(row: Record<string, unknown>, taskTable: RunImageAuditTable | undefined): string {
  const own = String(row.category || '').trim()
  if (own) return own
  if (taskTable !== undefined) {
    try {
      const task = taskTable.get?.(String(row.taskId || '')) as Record<string, unknown> | undefined
      const fromTask = String(task?.category || '').trim()
      if (fromTask) return fromTask
    } catch { /* fall through */ }
  }
  return ''
}

function isAlreadyAudited(row: Record<string, unknown>): boolean {
  const audit = row.artifactAudit as Record<string, unknown> | undefined
  return audit !== undefined && audit !== null && typeof audit === 'object'
    && Number(audit.version) === RUN_IMAGE_AUDIT_VERSION
}

/**
 * Flag succeeded pictorial runs whose report has damaged inline images.
 *
 * Idempotent: a row already carrying the audit verdict is skipped, and a row
 * with the error already present is not duplicated.
 */
export async function auditSucceededRunImages(options: RunImageAuditOptions): Promise<RunImageAuditResult> {
  const result: RunImageAuditResult = { flagged: 0, skipped: 0 }
  const table = options.runTable
  if (table === undefined || typeof table.entries !== 'function' || typeof table.put !== 'function') return result
  const now = typeof options.now === 'function' ? options.now() : Date.now()
  const updates: Array<{ key: string; row: Record<string, unknown> }> = []
  for (const [key, value] of table.entries()) {
    if (value === null || typeof value !== 'object') continue
    const row = value as Record<string, unknown>
    if (String(row.status || '') !== 'succeeded') continue
    if (categoryOf(row, options.taskTable) !== 'pictorial') continue
    if (isAlreadyAudited(row)) { result.skipped += 1; continue }
    const startedMs = Date.parse(String(row.startedAt || ''))
    const finishedMs = Date.parse(String(row.finishedAt || ''))
    if (!Number.isFinite(startedMs) || !Number.isFinite(finishedMs)) continue
    // Evidence 1: the report the run left on disk (its mtime must be inside the
    // run's window). Evidence 2: what the session actually submitted to
    // dti_report_publish — once the bad file has been replaced the on-disk
    // report is sound, and only the session log still proves the broken publish.
    let evidence: { where: string; markdown: string } | undefined
    const file = reportInWindow(String(row.workspacePath || ''), startedMs, finishedMs)
    if (file !== undefined) {
      try { evidence = { where: file, markdown: readFileSync(file, 'utf8') } } catch { /* fall through */ }
    }
    if (evidence === undefined) {
      const sessionId = String(row.sessionId || '')
      const root = options.sessionsRoot ?? sessionsRootFor()
      // The LAST publish of the run is the final state it left: a later call
      // that fixed the pictures means the run did finish with a sound report.
      let last: { where: string; markdown: string } | undefined
      for (const call of readPublishedReportCalls(root, sessionId)) {
        const at = Date.parse(call.at)
        if (Number.isFinite(at) && (at < startedMs - 1000 || at > finishedMs + 60_000)) continue
        last = { where: 'reports/' + call.name, markdown: call.content }
      }
      evidence = last
    }
    if (evidence === undefined) continue
    const audit = auditReportImages(evidence.markdown)
    // A sound report needs no write: the scan is cheap and re-running it on
    // the next boot is harmless. Only a proven problem changes a row.
    if (audit.problems.length === 0) { result.skipped += 1; continue }
    const errors = Array.isArray(row.errors) ? row.errors.slice() : []
    if (!errors.some(item => item !== null && typeof item === 'object' && (item as { code?: unknown }).code === 'REPORT_IMAGE_INVALID')) {
      errors.push({
        at: new Date(now).toISOString(),
        phase: 'storage',
        severity: 'error',
        code: 'REPORT_IMAGE_INVALID',
        message: '报告内嵌图片损坏：' + evidence.where + ' — ' + describeImageProblems(audit.problems),
      })
    }
    const status = 'failed'
    const next: Record<string, unknown> = {
      ...row,
      status,
      errorCount: Math.max(1, errors.length),
      errors,
      artifactAudit: { version: RUN_IMAGE_AUDIT_VERSION, at: new Date(now).toISOString(), ok: false, problems: audit.problems.length },
    }
    if (Array.isArray(row.roles)) {
      next.roles = row.roles.map(entry => (entry !== null && typeof entry === 'object' && String((entry as { id?: unknown }).id) === 'main'
        ? { ...(entry as Record<string, unknown>), status } : entry))
    }
    if (Array.isArray(row.waves)) {
      next.waves = row.waves.map(entry => (entry !== null && typeof entry === 'object' && String((entry as { wave?: unknown }).wave) === '1'
        ? { ...(entry as Record<string, unknown>), status } : entry))
    }
    updates.push({ key: String(row.runId || key), row: next })
    result.flagged += 1
  }
  for (const update of updates) {
    try { await table.put(update.key, update.row) } catch { /* leave the row untouched; the next pass retries */ }
  }
  return result
}

/** Exposed for tests: find the report a run wrote inside its window. */
export { reportInWindow }
