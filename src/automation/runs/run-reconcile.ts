/**
 * Startup recovery for run records left non-terminal by a restart.
 *
 * Mirrors CapGen's `recoverNonTerminalRuns`: a restart is not proof that the run
 * failed. The question is whether the turn can be *proven* to have ended —
 * CapGen reads a persisted `turnState` checkpoint; DTI re-reads the durable
 * session log, which is the same `turn/end` event a live run reads (that run
 * just never got to write its final row). Only when nothing proves the outcome
 * is the run closed as `unknown_after_restart`, and it is never retried
 * silently.
 *
 * There is no artifact copy to redo: a run writes its report into its own
 * workspace, and the board reads that same workspace. A restart therefore only
 * has to settle the record, not move files.
 */
import { inspectArtifact, invalidImagesMessage } from './run-artifact.js'
import { isRecord } from '../../shared/guards.js'

/** Statuses that mean "not finished yet"; everything else is terminal. */
const NON_TERMINAL: ReadonlySet<string> = new Set(['running', 'starting', 'queued', 'pending'])

/** Status written when a run could not prove it finished (turn boundary lost). */
export const STALE_RUN_STATUS = 'unknown_after_restart'

/**
 * The domain's `runs` table.
 *
 * Run records live only in the storage domain; there is no JSONL file to scan.
 * The table is the same source the page reads, so a reconcile settles exactly
 * the rows the user can see.
 */
export interface ReconcileRunTable {
  entries(): IterableIterator<[string, unknown]>
  put(key: string, value: unknown): Promise<void>
}

export interface StaleRunReconcileOptions {
  runTable: ReconcileRunTable
  now?: () => number
  /**
   * Prove a run's outcome from something durable. Returning undefined means the
   * outcome cannot be proven, which is not the same as "it failed".
   */
  outcomeFor?: (row: Record<string, unknown>) => Promise<{ status: string } | undefined>
}

export interface StaleRunReconcileResult {
  /** Rows closed because they were left behind by an earlier process. */
  reconciled: number
  /** Rows whose artifacts were re-synced. */
  synced: number
  /** Rows closed as unknown because nothing proved how they ended. */
  unknown: number
}

/** Mark one row's role and wave slices with the settled status. */
function closePhases(row: Record<string, unknown>, status: string): Record<string, unknown> {
  const out: Record<string, unknown> = { ...row }
  if (Array.isArray(row.roles)) {
    out.roles = row.roles.map(entry => {
      if (!isRecord(entry)) return entry
      return NON_TERMINAL.has(String(entry.status || '').toLowerCase()) ? { ...entry, status } : entry
    })
  }
  if (Array.isArray(row.waves)) {
    out.waves = row.waves.map(entry => {
      if (!isRecord(entry)) return entry
      return NON_TERMINAL.has(String(entry.status || '').toLowerCase()) ? { ...entry, status } : entry
    })
  }
  return out
}

/**
 * Close out runs from an earlier process and re-sync their artifacts.
 *
 * Best-effort by design: a reconcile failure must never stop the plugin from
 * loading, because the plugin is what the user needs to see anything at all.
 */
export async function reconcileStaleRuns(options: StaleRunReconcileOptions): Promise<StaleRunReconcileResult> {
  const result: StaleRunReconcileResult = { reconciled: 0, synced: 0, unknown: 0 }
  const table = options.runTable
  if (table === undefined || typeof table.entries !== 'function') return result

  // One row per runId: the table already keys by it, so there is no
  // append-only log to collapse.
  const rows: Record<string, unknown>[] = []
  for (const [key, value] of table.entries()) {
    if (!isRecord(value)) continue
    const id = String(value.runId || key || '')
    if (!id) continue
    rows.push({ ...value, runId: id })
  }

  const now = typeof options.now === 'function' ? options.now() : Date.now()
  const closed: Record<string, unknown>[] = []

  for (const row of rows) {
    if (!NON_TERMINAL.has(String(row.status || '').toLowerCase())) continue
    const startedMs = Date.parse(String(row.startedAt || ''))

    // Ask for proof first. Anything that cannot prove its end is closed as
    // unknown rather than guessed at, and never retried on its own.
    let settled: string | undefined
    if (typeof options.outcomeFor === 'function') {
      try {
        const proof = await options.outcomeFor(row)
        const proven = String((proof && proof.status) || '')
        if (proven && !NON_TERMINAL.has(proven) && proven !== STALE_RUN_STATUS) settled = proven
      } catch { /* no proof available */ }
    }

    let finalStatus = settled || STALE_RUN_STATUS
    if (settled === undefined) result.unknown += 1
    const finishedAt = new Date(now).toISOString()
    const startedAtMs = Number.isFinite(startedMs) ? startedMs : now

    const errors = Array.isArray(row.errors) ? row.errors.slice() : []
    if (settled === undefined) {
      errors.push({
        phase: 'session',
        severity: 'warning',
        code: STALE_RUN_STATUS,
        message: '进程重启时无法证明本轮运行已经结束，结果未知；为避免重复执行，未自动重试。',
        at: finishedAt,
      })
    } else if (settled !== 'succeeded') {
      errors.push({
        phase: 'session',
        severity: 'warning',
        code: 'recovered_after_restart',
        // `status` is data, so the page can say the sentence in its own words.
        status: settled,
        message: `进程重启前回合已结束（${settled}）；按该终态收口。`,
        at: finishedAt,
      })
    }

    // A recovered "succeeded" is still only a claim about the turn. For a
    // report-producing category the report has to be there too.
    if (finalStatus === 'succeeded') {
      // Same checker the live path uses: a recovery pass that judged only mtime
      // called an empty file a success while the live path called it a failure.
      const workspacePath = String(row.workspacePath || '').trim()
      const verdict = inspectArtifact(workspacePath, startedAtMs, String(row.category || ''))
      // A recovery pass that cannot see the workspace is not proof of a report:
      // the live path warns too when it cannot confirm the deliverable.
      const missing = verdict.kind === 'missing' || verdict.kind === 'empty'
        || (verdict.kind === 'skipped' && verdict.reason === 'no-report-root')
      if (missing) {
        errors.push({
          phase: 'storage',
          severity: 'warning',
          code: 'NO_ARTIFACT',
          message: '本轮标记成功，但未产生任何报告文件。',
          at: finishedAt,
        })
      } else if (verdict.kind === 'invalid_images') {
        errors.push({
          phase: 'storage',
          severity: 'warning',
          code: 'REPORT_IMAGE_INVALID',
          message: invalidImagesMessage(verdict),
          at: finishedAt,
        })
        finalStatus = 'failed'
      }
    }

    const settledRow = closePhases({
      ...row,
      status: finalStatus,
      finishedAt,
      durationMs: Math.max(0, now - startedAtMs),
      // Same rule as the live path: a failed run always counts at least one.
      errorCount: finalStatus === 'failed' ? Math.max(1, errors.length) : errors.length,
      ...(finalStatus === 'blocked_requires_user' ? { blockedRequiresUser: true } : {}),
      ...(errors.length > 0 ? { errors } : {}),
    }, finalStatus)
    closed.push(settledRow)
    result.reconciled += 1
  }

  for (const settledRow of closed) {
    try {
      await table.put(String(settledRow.runId), settledRow)
    } catch {
      // Nothing was written, so nothing was closed; report it honestly.
      return { reconciled: 0, synced: 0, unknown: result.unknown }
    }
  }
  return result
}
