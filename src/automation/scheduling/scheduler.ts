/**
 * DTI scheduler core (own mode only).
 *
 * `tick()` is one pass over the injected DTI task table. The host-carrier
 * comparison seam was retired after real-install audits found no dependency:
 * a due task is always handed to `runTask`. Two guards keep the
 * "自建调度漏跑/重复跑" promise:
 *   1. `state.ticking` — an overlapping tick is skipped.
 *   2. `state.leases` — a task with a live run lease is not fired again until
 *      the run settles or the lease goes stale after `leaseMs`.
 *
 * Everything is injected, so the module stays free of DSH imports and testable
 * with plain functions: listTasks, previousFireAt, isDue, log, now, runTask,
 * onStateChange, intervalMs, leaseMs, optional ownership/onSkipped/onDispatchFailed.
 */
import { dispatchPhaseOf, invalidInput } from '../errors.js'
import { occurrenceKeyOf, scheduleVersionOf } from './occurrence.js'
import { isObjectLike } from '../../shared/guards.js'

export const MODE_OWN = 'own'

export type SchedulerMode = typeof MODE_OWN

const DEFAULT_INTERVAL_MS = 60_000
const DEFAULT_LEASE_MS = 30 * 60 * 1000
const MAX_DISPATCH_ATTEMPTS = 3

export interface SchedulerCounters {
  ticks: number
  skipped: number
  fired: number
  due: number
  errors: number
  /** Dispatch attempts that exhausted the retry budget. */
  dispatchFailed: number
}

/** A prepare failure retained across ticks for the same occurrence. */
export interface DispatchFailure {
  occurrenceKey: string
  attempts: number
  lastError: string
}

export interface DispatchFailedInfo extends DispatchFailure {
  scheduledFor: string
  runId: string
}

export interface SchedulerLease {
  [key: string]: unknown
  runId?: unknown
  startedAt?: unknown
}

/** Mutable scheduler state, reused across ticks and optionally persisted. */
/** What a skipped occurrence reports back to the caller. */
export interface SkippedOccurrence {
  reason: 'skipped_overlap' | 'already_handled'
  occurrenceKey: string
  scheduledFor: string
  runId?: string
}

export interface SchedulerState {
  lastFiredAt: Record<string, unknown>
  leases: Record<string, SchedulerLease>
  /** Last occurrence key handled per task; survives a restart. */
  lastHandled: Record<string, string>
  /** Prepare failures that have not yet reached the retry limit. */
  dispatchFailures: Record<string, DispatchFailure>
  ticking: boolean
  counters: SchedulerCounters
}

/** Dynamic state input; missing sections are repaired in place. */
export interface SchedulerStateInput {
  [key: string]: unknown
  lastFiredAt?: Record<string, unknown>
  leases?: Record<string, SchedulerLease>
  lastHandled?: Record<string, string>
  dispatchFailures?: Record<string, DispatchFailure>
  ticking?: boolean
  counters?: SchedulerCounters
}

/** One tick's summary; the skipped early-return carries only the first fields. */
export interface TickSummary {
  tickId: string | null
  mode?: SchedulerMode
  skipped: boolean
  reason?: string
  scanned?: number
  due?: number
  fired?: number
  dispatchFailed?: number
  skippedRunning?: number
  errors?: number
  startedAt?: string
  finishedAt?: string
  durationMs?: number
}

/** Fully-populated summary inside tick(); the public type also covers the early return. */
interface TickSummaryInternal {
  tickId: string
  mode: SchedulerMode
  skipped: boolean
  scanned: number
  due: number
  fired: number
  dispatchFailed: number
  skippedRunning: number
  errors: number
  startedAt?: string
  finishedAt?: string
  durationMs?: number
}

/** One due occurrence the scan phase hands to the dispatch phase. */
interface DueTask {
  readonly task: Record<string, unknown>
  readonly key: string
  readonly occurrenceKey: string
  readonly scheduledFor: string
}

/** Cross-process ownership seam; the scheduler only needs the lease verbs. */
export interface SchedulerOwnership {
  readonly ownerId: string
  acquire(): Promise<boolean>
  renew(): Promise<boolean>
  release?(): Promise<void>
}

export interface SchedulerStatus {
  mode: SchedulerMode
  ticking: boolean
  intervalMs: number
  leaseMs: number
  runningTaskIds: string[]
  counters: SchedulerCounters
  lastTick: TickSummary | null
  /** Owner id when a cross-process lease is in use, otherwise null. */
  ownerId: string | null
  /** Whether this process currently holds the lease. */
  ownerActive: boolean
}

export interface StartOptions {
  intervalMs?: unknown
}

export interface RunTaskContext {
  tickId: string
  runId: string
  now: Date
}

/** Everything the scheduler consumes from its caller; all services are injected. */
export interface SchedulerOptions {
  listTasks: () => unknown
  /** Latest trigger instant not after `now`; null when there is none. */
  previousFireAt: (trigger: unknown, now: Date) => unknown
  isDue: (trigger: unknown, lastFiredAt: Date | null, now: Date) => unknown
  log?: (level: string, message: string, detail?: unknown) => void
  now?: () => Date
  runTask?: (task: unknown, context: RunTaskContext) => unknown
  isTaskBlocked?: (task: unknown) => unknown
  state?: SchedulerStateInput
  onStateChange?: (state: SchedulerState) => unknown
  intervalMs?: unknown
  leaseMs?: unknown
  /** Optional cross-process lease; without it this process always ticks. */
  ownership?: SchedulerOwnership
  /** Prefix for occurrence keys, so two plugins cannot collide. */
  keyPrefix?: string
  /** Called when a due occurrence is not run, so the caller can record it. */
  onSkipped?: (task: Record<string, unknown>, info: SkippedOccurrence) => unknown
  /** Called once when prepare failures exhaust the retry budget. */
  onDispatchFailed?: (task: Record<string, unknown>, info: DispatchFailedInfo) => unknown
  /**
   * Whether the host is ready to start a run. Checked before an occurrence is
   * claimed: claiming first and failing afterwards would consume the instant
   * permanently, because a claimed occurrence is never retried.
   */
  isReady?: () => unknown
  /**
   * Whether this scheduler should stand down for good (for example, because
   * the plugin was disabled in the profile).
   *
   * Contract: `true` means STOP (caller negates an "is enabled" probe).
   * `false` and `undefined` both keep running, so an unknown host never stops
   * scheduling on a guess.
   */
  shouldStop?: () => unknown
}

export interface Scheduler {
  tick(): Promise<TickSummary>
  status(): SchedulerStatus
  start(startOptions?: StartOptions): SchedulerStatus
  stop(): SchedulerStatus
  readonly mode: SchedulerMode
}

const asMs = (value: unknown): number | null => {
  if (value == null) return null
  if (value instanceof Date) return value.getTime()
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const parsed = Date.parse(String(value))
  return Number.isNaN(parsed) ? null : parsed
}

const isoOf = (value: unknown): string | null => {
  const ms = asMs(value)
  return ms == null ? null : new Date(ms).toISOString()
}

function firstDefined(...values: unknown[]): unknown {
  for (const value of values) {
    if (value !== undefined && value !== null) return value
  }
  return undefined
}

/** Repair the caller-owned state object in place, as the JS module always did. */
function normalizeState(input: SchedulerStateInput): SchedulerState {
  const state = input
  if (!state.lastFiredAt || typeof state.lastFiredAt !== 'object') state.lastFiredAt = {}
  if (!state.leases || typeof state.leases !== 'object') state.leases = {}
  if (!state.lastHandled || typeof state.lastHandled !== 'object') state.lastHandled = {}
  if (!state.dispatchFailures || typeof state.dispatchFailures !== 'object') state.dispatchFailures = {}
  if (typeof state.ticking !== 'boolean') state.ticking = false
  if (!state.counters || typeof state.counters !== 'object') {
    state.counters = { ticks: 0, skipped: 0, fired: 0, due: 0, errors: 0, dispatchFailed: 0 }
  } else {
    const counters = state.counters as unknown as Record<string, unknown>
    for (const key of ['ticks', 'skipped', 'fired', 'due', 'errors', 'dispatchFailed']) {
      if (typeof counters[key] !== 'number') counters[key] = 0
    }
    delete counters.mismatches
  }
  return state as unknown as SchedulerState
}

/**
 * Build a scheduler bound to the injected task/clock surface.
 * Returns { tick, status, start, stop, mode }.
 */
export function createScheduler(options: SchedulerOptions = {} as SchedulerOptions): Scheduler {
  const {
    listTasks,
    previousFireAt,
    isDue,
    log = () => {},
    now = () => new Date(),
    runTask,
    isTaskBlocked,
    state: stateInput = { lastFiredAt: {}, leases: {} },
    onStateChange,
    intervalMs = DEFAULT_INTERVAL_MS,
    leaseMs = DEFAULT_LEASE_MS,
    ownership,
    keyPrefix = 'dti',
    onSkipped,
    onDispatchFailed,
    isReady,
    shouldStop,
  } = options

  if (typeof listTasks !== 'function') throw invalidInput('scheduler: listTasks() is required')
  if (typeof previousFireAt !== 'function') throw invalidInput('scheduler: previousFireAt() is required')
  if (typeof isDue !== 'function') throw invalidInput('scheduler: isDue() is required')

  const normalizedMode: SchedulerMode = MODE_OWN
  const state = normalizeState(stateInput)
  const leaseTtl = Number(leaseMs) > 0 ? Number(leaseMs) : DEFAULT_LEASE_MS
  const tickInterval = Number(intervalMs) > 0 ? Number(intervalMs) : DEFAULT_INTERVAL_MS

  let lastTick: TickSummary | null = null
  let ownerActive = false
  let timer: ReturnType<typeof setInterval> | null = null
  let activeIntervalMs: number | null = null

  const referenceOf = (task: Record<string, unknown>): number | null =>
    asMs(firstDefined(state.lastFiredAt[String(task.id)], task.lastFiredAt, task.createdAt))

  /** A tick's summary skeleton, before any task is scanned. */
  function makeTickSummary(startedAt: Date): TickSummaryInternal {
    return {
      tickId: 'tick-' + startedAt.getTime(),
      mode: normalizedMode,
      skipped: false,
      scanned: 0,
      due: 0,
      fired: 0,
      dispatchFailed: 0,
      skippedRunning: 0,
      errors: 0,
    }
  }

  /**
   * Stamp the summary and publish it as `lastTick`. Called on both the normal
   * and the throwing path; the two differ only in whether the caller already
   * bumped `counters.ticks`, because a tick that threw did not complete a pass.
   */
  function finishTick(summary: TickSummaryInternal, startedAt: Date): TickSummary {
    const finishedAt = now()
    summary.startedAt = startedAt.toISOString()
    summary.finishedAt = finishedAt.toISOString()
    summary.durationMs = finishedAt.getTime() - startedAt.getTime()
    lastTick = summary
    return summary
  }

  /**
   * Gate — cross-process ownership. One process per profile may fire runs, so
   * renew on every tick; a lost lease puts this process on standby instead of
   * racing the real owner. Returns the summary to return verbatim when this
   * process must stand down, or undefined to proceed.
   *
   * This owns gate 2 only. Gate 1 (re-entrancy) stays inline at the top of
   * `tick()` so it is read in the same breath as `state.ticking` is set.
   *
   * The caller must not call this when no ownership seam was injected: the
   * `await` below yields a microtask, and an unconditional await before
   * `state.ticking` is claimed would let two overlapping ticks both pass gate 1.
   */
  async function enterOwnership(owner: SchedulerOwnership): Promise<TickSummary | undefined> {
    const held = ownerActive ? await owner.renew() : await owner.acquire()
    ownerActive = held
    if (held) return undefined
    state.counters.skipped += 1
    log('warn', 'tick_skipped', { reason: 'not_owner', ownerId: owner.ownerId })
    return { tickId: null, skipped: true, reason: 'not_owner' }
  }

  /**
   * Gate — the plugin may have been disabled in its profile.
   *
   * A preset-scope fiber outlives the plugin manager's enable switch, so the
   * timer started inside it would otherwise tick forever and keep renewing the
   * owner lease behind a removed UI row. The caller's probe decides; `undefined`
   * means "cannot tell" and keeps this scheduler running, because stopping on a
   * guess would silently disable scheduling on an unfamiliar host.
   *
   * Returns the summary to return verbatim when this scheduler must stand down,
   * or undefined to proceed.
   */
  function enterDisabledGate(): TickSummary | undefined {
    if (typeof shouldStop !== 'function') return undefined
    let disabled = false
    try { disabled = shouldStop() === true } catch { disabled = false }
    if (!disabled) return undefined
    stop()
    log('info', 'scheduler_stopped_disabled', { mode: normalizedMode })
    return { tickId: null, skipped: true, reason: 'disabled' }
  }

  /**
   * Evaluate one task row and decide whether its occurrence is due. Returns the
   * occurrence to fire, or undefined when this row is skipped or not due.
   *
   * Deliberately per-task rather than one "scan everything, then dispatch
   * everything" pass: the `due` counter is written here, and `onStateChange`
   * snapshots the state mid-loop, so hoisting increments ahead of the whole
   * batch would change what a persisted snapshot contains.
   */
  async function evaluateTask(
    taskValue: unknown,
    summary: TickSummaryInternal,
    nowDate: Date,
  ): Promise<DueTask | undefined> {
    const task: Record<string, unknown> = isObjectLike(taskValue) ? taskValue : {}
    if (!isObjectLike(taskValue) || task.id == null) return undefined
    summary.scanned += 1
    if (task.state === 'paused' || task.state === 'dormant') return undefined
    if (!task.trigger || typeof task.trigger !== 'object') return undefined
    const reference = referenceOf(task)
    if (reference == null) return undefined

    // Name the occurrence that is actually due: the latest trigger instant not
    // after now. `nextFireAt(reference)` would name the NEXT future instant,
    // which for a never-fired catch-up lies after `now`: the skipped accounting
    // row then carried a future startedAt, and the claimed occurrenceKey
    // suppressed the real fire when that future instant finally arrived.
    let occurrenceInstant: unknown
    try {
      occurrenceInstant = previousFireAt(task.trigger, nowDate)
    } catch (error) {
      summary.errors += 1
      log('warn', 'trigger_calc_failed', { taskId: String(task.id), message: String((isObjectLike(error) && error.message) || error) })
      return undefined
    }
    /* ── due evaluation; firing itself belongs to `fireDueTask` ── */
    const lastFiredRaw = firstDefined(state.lastFiredAt[String(task.id)], task.lastFiredAt, null)
    let due = false
    try {
      const lastFiredDate = lastFiredRaw == null ? null : new Date(asMs(lastFiredRaw) ?? NaN)
      due = Boolean(isDue(task.trigger, lastFiredDate, nowDate))
    } catch (error) {
      summary.errors += 1
      log('warn', 'due_calc_failed', { taskId: String(task.id), message: String((isObjectLike(error) && error.message) || error) })
      due = false
    }

    if (!due) return undefined
    const scheduledFor = isoOf(asMs(occurrenceInstant))
    if (scheduledFor == null) {
      // A due occurrence always has an instant; an injected isDue that
      // disagrees must not mint an empty occurrenceKey.
      summary.errors += 1
      log('warn', 'trigger_calc_failed', { taskId: String(task.id), message: 'occurrence instant missing' })
      return undefined
    }
    summary.due += 1
    state.counters.due += 1

    // Occurrence identity: one scheduled instant of one task. With the instant
    // taken from `previousFireAt`, it is never in the future: a skipped row's
    // startedAt (scheduledFor) can no longer be later than its finishedAt, and
    // the next real fire gets a different key instead of looking handled.
    const occurrenceKey = occurrenceKeyOf(keyPrefix, String(task.id), scheduleVersionOf(task.trigger), scheduledFor);

    return { task, key: String(task.id), occurrenceKey, scheduledFor }
  }

  /**
   * Fire one due occurrence. The step order is load-bearing and must not be
   * reshuffled: external overlap → lease → runner availability → readiness →
   * already handled → claim → lease → dispatch. In particular the readiness
   * gate precedes the claim, because a claimed occurrence is never retried.
   *
   * Returns without throwing: every failure path is either a skip it records
   * itself or a `settle` on the dispatched run.
   */
  async function fireDueTask(
    summary: TickSummaryInternal,
    dueTask: DueTask,
    nowDate: Date,
  ): Promise<void> {
    const { task, key, occurrenceKey, scheduledFor } = dueTask

    // Another execution surface may own a live run for this task. The
    // page's manual run is outside this scheduler's lease map, so consult
    // the shared run registry before claiming a fire.
    if (typeof isTaskBlocked === 'function') {
      let blockedExternal = false
      try { blockedExternal = Boolean(isTaskBlocked(task)) } catch { blockedExternal = false }
      if (blockedExternal) {
        summary.skippedRunning += 1
        log('info', 'task_skipped_external', { taskId: String(task.id) })
        if (typeof onSkipped === 'function') {
          try { await onSkipped(task, { reason: 'skipped_overlap', occurrenceKey, scheduledFor }) } catch { /* best-effort */ }
        }
        return
      }
    }

    const lease = state.leases[key]
    if (lease) {
      const leaseStarted = asMs(lease.startedAt)
      if (leaseStarted != null && nowDate.getTime() - leaseStarted < leaseTtl) {
        summary.skippedRunning += 1
        log('info', 'task_skipped_lease', { taskId: key, runId: lease.runId == null ? null : String(lease.runId) })
        if (typeof onSkipped === 'function') {
          try {
            await onSkipped(task, {
              reason: 'skipped_overlap',
              occurrenceKey,
              scheduledFor,
              ...(lease.runId == null ? {} : { runId: String(lease.runId) }),
            })
          } catch { /* best-effort */ }
        }
        return
      }
      delete state.leases[key]
      log('info', 'stale_lease_reclaimed', { taskId: key })
    }

    if (typeof runTask !== 'function') {
      summary.errors += 1
      log('warn', 'run_task_missing', { taskId: key })
      return
    }

    // Readiness first: a run started before the host is up would fail and,
    // because the occurrence was already claimed, never be retried.
    if (typeof isReady === 'function') {
      let ready = false
      try { ready = Boolean(await isReady()) } catch { ready = false }
      if (!ready) {
        state.counters.skipped += 1
        log('info', 'task_skipped_not_ready', { taskId: key, occurrenceKey })
        return
      }
    }

    // Already handled: the same instant was claimed before a crash, so it
    // must not fire twice. Never retried silently, same as CapGen.
    if (state.lastHandled[key] === occurrenceKey) {
      state.counters.skipped += 1
      log('info', 'task_skipped_handled', { taskId: key, occurrenceKey })
      return
    }
    const previousFailure = state.dispatchFailures[key]
    if (previousFailure !== undefined && previousFailure.occurrenceKey !== occurrenceKey) {
      delete state.dispatchFailures[key]
    }
    // Claim before firing so the record exists even if this process dies
    // mid-run; the recovery path then settles it instead of re-firing.
    state.lastHandled[key] = occurrenceKey
    if (typeof onStateChange === 'function') {
      try { await onStateChange(state) } catch { /* persistence is best-effort */ }
    }

    const runId = 'lease-' + key + '-' + nowDate.getTime()
    state.leases[key] = { runId, startedAt: nowDate.toISOString() }
    if (typeof onStateChange === 'function') {
      try { await onStateChange(state) } catch { /* persistence is best-effort */ }
    }
    // Dispatch, do not await: a run is a whole agent turn, so awaiting it
    // held `state.ticking` for the entire run and every later tick was
    // skipped — the other tasks in this batch missed their fire instant.
    // The lease stays until the run settles, keeping single-flight intact.
    summary.fired += 1; state.counters.fired += 1
    const settle = (error?: unknown): void => {
      delete state.leases[key]
      if (error === undefined) {
        state.lastFiredAt[key] = now().toISOString()
        delete state.dispatchFailures[key]
        log('info', 'task_fired', { taskId: key, runId })
      } else {
        state.counters.errors += 1
        const lastError = String((isObjectLike(error) && error.message) || error)
        log('warn', 'task_fire_failed', { taskId: key, message: lastError })
        // Only a prepare failure happened before any Session existed. Releasing
        // the claim for anything else could replay a Session that already ran.
        if (dispatchPhaseOf(error) === 'prepare' && state.lastHandled[key] === occurrenceKey) {
          const previous = state.dispatchFailures[key]
          const attempts = previous !== undefined && previous.occurrenceKey === occurrenceKey
            ? previous.attempts + 1
            : 1
          state.dispatchFailures[key] = { occurrenceKey, attempts, lastError }
          if (attempts < MAX_DISPATCH_ATTEMPTS) {
            // Release the claimed occurrence and lease so the next due tick can
            // retry the same scheduled instant.
            delete state.lastHandled[key]
            log('warn', 'task_dispatch_retry', {
              taskId: key,
              occurrenceKey,
              attempts,
              maxAttempts: MAX_DISPATCH_ATTEMPTS,
              message: lastError,
            })
          } else {
            // The claim stays in place, so later ticks skip this occurrence
            // without calling the runner again.
            state.counters.dispatchFailed += 1
            summary.dispatchFailed += 1
            log('warn', 'task_dispatch_exhausted', {
              taskId: key,
              occurrenceKey,
              attempts,
              maxAttempts: MAX_DISPATCH_ATTEMPTS,
              runId,
              message: lastError,
            })
            if (typeof onDispatchFailed === 'function') {
              try {
                const pending = onDispatchFailed(task, {
                  occurrenceKey,
                  scheduledFor,
                  attempts,
                  lastError,
                  runId,
                })
                if (pending && typeof (pending as Promise<unknown>).then === 'function') {
                  void (pending as Promise<unknown>).catch(recordError => {
                    log('warn', 'dispatch_failure_record_failed', {
                      taskId: key,
                      runId,
                      message: String((isObjectLike(recordError) && recordError.message) || recordError),
                    })
                  })
                }
              } catch (recordError) {
                log('warn', 'dispatch_failure_record_failed', {
                  taskId: key,
                  runId,
                  message: String((isObjectLike(recordError) && recordError.message) || recordError),
                })
              }
            }
          }
        } else {
          // A Session already exists (or the occurrence changed underneath us):
          // keep its claim and drop only the pending prepare-failure state.
          delete state.dispatchFailures[key]
        }
      }
      if (typeof onStateChange === 'function') {
        void Promise.resolve().then(() => onStateChange(state)).catch(() => {})
      }
    }
    try {
      const pending = runTask(task, { tickId: summary.tickId, runId, now: nowDate })
      if (pending && typeof (pending as Promise<unknown>).then === 'function') {
        void (pending as Promise<unknown>).then(
          record => {
            settle()
            log('info', 'task_settled', { taskId: key, runId: isObjectLike(record) && record.runId ? String(record.runId) : runId })
          },
          error => settle(error),
        )
      } else settle()   // a synchronous runner already finished
    } catch (error) {
      settle(error)
    }
  }

  /**
   * One pass over the task table: gate, then per task evaluate-and-fire, then
   * stamp. `tick()` itself owns only the two guards and this ordering; what a
   * task is judged by lives in `evaluateTask`, what a due task does in
   * `fireDueTask`.
   */
  async function tick(): Promise<TickSummary> {
    // Gate 0 — the plugin may have been disabled since the timer was armed.
    const disabled = enterDisabledGate()
    if (disabled !== undefined) return disabled
    // Gate 1 — re-entrancy. A second tick while one is mid-flight is skipped
    // outright, so overlapping timer ticks can never double-scan or double-fire.
    if (state.ticking) {
      state.counters.skipped += 1
      log('warn', 'tick_skipped', { reason: 'tick_in_progress' })
      return { tickId: null, skipped: true, reason: 'tick_in_progress' }
    }
    // Gate 2 — cross-process owner lease. Kept behind the same `ownership`
    // check as before: with no seam injected there is no await at all between
    // gate 1 and `state.ticking = true`, which the re-entrancy guard depends on.
    if (ownership !== undefined) {
      const gated = await enterOwnership(ownership)
      if (gated !== undefined) return gated
    }
    state.ticking = true
    const startedAt = now()
    const summary = makeTickSummary(startedAt)
    try {
      const tasks = await listTasks()
      const nowDate = now()
      for (const taskValue of Array.isArray(tasks) ? tasks : []) {
        const dueTask = await evaluateTask(taskValue, summary, nowDate)
        if (dueTask !== undefined) await fireDueTask(summary, dueTask, nowDate)
      }
      state.counters.ticks += 1
      return finishTick(summary, startedAt)
    } catch (error) {
      summary.errors += 1
      state.counters.errors += 1
      log('warn', 'tick_failed', { message: String((isObjectLike(error) && error.message) || error) })
      return finishTick(summary, startedAt)
    } finally {
      state.ticking = false
    }
  }

  function status(): SchedulerStatus {
    return {
      mode: normalizedMode,
      ticking: Boolean(state.ticking),
      intervalMs: activeIntervalMs ?? tickInterval,
      leaseMs: leaseTtl,
      runningTaskIds: Object.keys(state.leases),
      counters: { ...state.counters },
      lastTick: lastTick ? { ...lastTick } : null,
      ownerId: ownership === undefined ? null : ownership.ownerId,
      ownerActive,
    }
  }

  function start(startOptions: StartOptions = {}): SchedulerStatus {
    if (timer) return status()
    const ms = Number(startOptions.intervalMs) > 0 ? Number(startOptions.intervalMs) : tickInterval
    timer = setInterval(() => {
      tick().catch((error: unknown) => log('warn', 'tick_crashed', { message: String((isObjectLike(error) && error.message) || error) }))
    }, ms)
    if (typeof timer.unref === 'function') timer.unref()
    activeIntervalMs = ms
    log('info', 'scheduler_started', { mode: normalizedMode, intervalMs: ms })
    return status()
  }

  function stop(): SchedulerStatus {
    // Give the lease up so another process can take over immediately.
    if (ownership !== undefined && ownerActive) {
      ownerActive = false
      try { void ownership.release?.() } catch { /* best-effort */ }
    }
    if (timer) {
      clearInterval(timer)
      timer = null
      activeIntervalMs = null
      log('info', 'scheduler_stopped', { mode: normalizedMode })
    }
    return status()
  }

  return {
    tick,
    status,
    start,
    stop,
    get mode() { return normalizedMode },
  }
}
