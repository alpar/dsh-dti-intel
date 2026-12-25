/**
 * Internal run-row model shared by the runs and insights modules. This module
 * is deliberately not re-exported by the barrel, so `canonRuns` stays private
 * to the data kernel while both consumers share one normalization rule.
 */
import { normalizeRunStatus, type RunStatus } from '../../automation/runs/run-status.js'

/** One run row as written by the runner. Fields stay unknown until normalized. */
export interface RunLike {
  [key: string]: unknown
  runId?: unknown
  taskId?: unknown
  title?: unknown
  status?: unknown
  startedAt?: unknown
  finishedAt?: unknown
  durationMs?: unknown
  steps?: unknown
  toolCalls?: unknown
  errorCount?: unknown
  trigger?: unknown
  sessionId?: unknown
  sessionIdOriginal?: unknown
  message?: unknown
  errors?: unknown
  waves?: unknown
  roles?: unknown
  roleMetrics?: unknown
  runtime?: unknown
  delivery?: unknown
}

export type CanonRun = RunLike & { status: RunStatus }

/** Canonicalize status on incoming run rows so aliases never split a bucket. */
export function canonRuns(runs: unknown): CanonRun[] {
  const rows = (Array.isArray(runs) ? runs : []) as unknown[]
  return rows.map(run => ({
    ...(run as RunLike),
    status: normalizeRunStatus((run as RunLike | null | undefined)?.status),
  }))
}

/**
 * Calendar day of a run in the reader's own zone.
 *
 * Run records store `startedAt` as `toISOString()` (UTC). Slicing the first ten
 * characters therefore buckets a 06:00 Beijing run under the previous day, so
 * every early-morning run fell out of "today" and the calendar looked empty
 * while the records were there. Parse first, then read the local day.
 */
export function localDateKey(value: unknown): string {
  const at = Date.parse(String(value ?? ''))
  if (!Number.isFinite(at)) return ''
  const day = new Date(at)
  const pad2 = (n: number): string => (n < 10 ? '0' : '') + n
  return day.getFullYear() + '-' + pad2(day.getMonth() + 1) + '-' + pad2(day.getDate())
}
