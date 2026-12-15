/**
 * DTI run status model. Pure functions, no DSH imports.
 *
 * CapGen settles a run from the agent's turn-boundary reason via `outcomeOf`.
 * DTI's execution lives in the host schedule service, so the plugin cannot see
 * the raw turn event. What it can own is the *outcome vocabulary* and the rules
 * that map an observed signal to a terminal status, plus the idempotency key
 * that stops a late duplicate delivery from second-settling a run.
 *
 * Pipeline writers and the page read the same module, so "success/failed/unknown"
 * means one thing everywhere.
 */

export const ACTIVE = ['queued', 'starting', 'running'] as const
export const TERMINAL = [
  'succeeded',
  'failed',
  'canceled',
  'timed_out',
  'blocked_requires_user',
  'unknown_after_restart',
  // A due occurrence that was not run because another run held the task. It is
  // terminal and it is not a failure: it keeps the board's gap explainable.
  'skipped_overlap',
] as const

export type ActiveStatus = (typeof ACTIVE)[number]
export type TerminalStatus = (typeof TERMINAL)[number]
export type RunStatus = ActiveStatus | TerminalStatus | 'unknown'

export function isActive(status: unknown): boolean {
  return (ACTIVE as readonly string[]).includes(String(status))
}

export function isTerminal(status: unknown): boolean {
  return (TERMINAL as readonly string[]).includes(String(status))
}

export interface OutcomeSignal {
  kind?: string
  blocked?: boolean
  hasTurnBoundary?: boolean
  timeout?: boolean
}

/**
 * Map an observed turn-end signal to a terminal status (CapGen `outcomeOf`
 * parity, trimmed to signals a DTI pipeline can actually observe).
 */
export function outcomeOf(signal: OutcomeSignal | null | undefined = {}): TerminalStatus {
  const s: OutcomeSignal = signal && typeof signal === 'object' ? signal : {}
  if (s.blocked === true) return 'blocked_requires_user'
  if (s.hasTurnBoundary !== true) return 'unknown_after_restart'
  switch (String(s.kind)) {
    case 'completed':
      return 'succeeded'
    case 'blocked':
      return 'blocked_requires_user'
    case 'error':
    case 'max-tokens':
      return 'failed'
    case 'interrupted':
    case 'forked':
      return 'unknown_after_restart'
    case 'aborted':
      return s.timeout === true ? 'timed_out' : 'canceled'
    default:
      return 'failed'
  }
}


/**
 * Canonicalize the many status spellings written by the pipeline scripts, the
 * host schedule, and older records into the vocabulary above. Page statistics,
 * heatmap, and alerts all read through this so `success`, `passed`, and
 * `succeeded` can never split the same run into different buckets.
 */
const STATUS_ALIASES: Readonly<Record<string, RunStatus>> = {
  success: 'succeeded',
  succeeded: 'succeeded',
  ok: 'succeeded',
  passed: 'succeeded',
  done: 'succeeded',
  failed: 'failed',
  error: 'failed',
  errored: 'failed',
  canceled: 'canceled',
  cancelled: 'canceled',
  timed_out: 'timed_out',
  timeout: 'timed_out',
  blocked_requires_user: 'blocked_requires_user',
  unknown_after_restart: 'unknown_after_restart',
  skipped_overlap: 'skipped_overlap',
  skipped: 'skipped_overlap',
  skipped_running: 'skipped_overlap',
  queued: 'queued',
  starting: 'starting',
  running: 'running',
}

export function normalizeRunStatus(value: unknown): RunStatus {
  const raw = String(value ?? '').trim().toLowerCase()
  return STATUS_ALIASES[raw] ?? ((isTerminal(raw) || isActive(raw) ? (raw as RunStatus) : 'unknown'))
}
