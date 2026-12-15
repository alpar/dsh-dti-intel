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
