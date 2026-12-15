/**
 * DTI own-scheduler core (refactor S6).
 *
 * `tick()` is one pass over the injected DTI task table. It exists to let DTI
 * own scheduling WITHOUT cutting over from the host in one step: during the
 * dual-write phase (default, `useOwnScheduler:false`) the host schedule service
 * keeps firing runs, and this module only *observes*. For every task it
 * recomputes the next fire instant from the DTI trigger (schedule-calc.js) and
 * compares it against the host carrier's `scheduledAt`. Divergence is logged as
 * `trigger_mismatch`, which is exactly the signal the 7-day dual-write window
 * (refactor-plan §5.1) needs before S7 flips scheduling over to DTI.
 *
 * The E0 probe (docs/dti-probe.md) proved the host entry carries no
 * `nextFireAt`/`carrierNextFireAt`; the only comparable truth is `scheduledAt`
 * (the host's next fire) plus `lastDelivery`. So the comparison here is
 * DTI-computed next-fire vs host `scheduledAt`, never a fiction field.
 *
 * In own mode (`useOwnScheduler:true`) a due task is handed to `runTask`. Two
 * re-entrancy guards keep the risk-register promise ("自建调度漏跑/重复跑"):
 *   1. `state.ticking` — a second `tick()` while one is mid-flight is skipped,
 *      so overlapping timer ticks can never double-scan or double-fire.
 *   2. `state.leases` (a persisted `runningRunId` lease per task) — a task that
 *      already has a live run lease is not fired again until the run settles or
 *      the lease goes stale after `leaseMs` (crash recovery). The lease is
 *      written before `runTask` and cleared after, so a process restart cannot
 *      silently re-run an in-flight task.
 *
 * Everything is injected, so the module stays free of DSH imports and is
 * testable with plain functions:
 *   listTasks()    -> Promise<Task[]>      each { id, trigger?, carrierId?, state?, createdAt?, lastFiredAt? }
 *   listCarriers() -> Promise<Carrier[]>   host schedule list items { id, scheduledAt?, ... }
 *   nextFireAt(trigger, from) -> Date|null (schedule-calc)
 *   isDue(trigger, lastFiredAt, now) -> boolean (schedule-calc)
 *   log(level, message, detail) -> void
 *   now() -> Date
 *   runTask?(task, ctx) -> Promise<record>  only used in own mode
 *   mode         'dual-write' | 'own'
 *   state        { lastFiredAt:{[id]:iso}, leases:{[id]:{runId,startedAt}} } — mutable, reused
 *   onStateChange?(state) -> Promise        persist scheduler.json
 *   intervalMs / leaseMs                    timer cadence / stale-lease TTL
 */
import { invalidInput } from './errors.js'
import { occurrenceKeyOf, scheduleVersionOf } from './occurrence.js'

export const MODE_DUAL_WRITE = 'dual-write'
export const MODE_OWN = 'own'

export type SchedulerMode = typeof MODE_DUAL_WRITE | typeof MODE_OWN

const DEFAULT_INTERVAL_MS = 60_000
const DEFAULT_LEASE_MS = 30 * 60 * 1000

export interface SchedulerCounters {
  ticks: number
  skipped: number
  mismatches: number
  fired: number
  due: number
  errors: number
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
  ticking: boolean
  counters: SchedulerCounters
}

/** Dynamic state input; missing sections are repaired in place. */
export interface SchedulerStateInput {
  [key: string]: unknown
  lastFiredAt?: Record<string, unknown>
  leases?: Record<string, SchedulerLease>
  ticking?: boolean
  counters?: SchedulerCounters
}

export interface SchedulerCarrier {
  [key: string]: unknown
  id?: unknown
  scheduledAt?: unknown
}

/** One tick's summary; the skipped early-return carries only the first fields. */
export interface TickSummary {
  tickId: string | null
  mode?: SchedulerMode
  skipped: boolean
  reason?: string
  scanned?: number
  compared?: number
  matched?: number
  mismatched?: number
  due?: number
  fired?: number
  skippedRunning?: number
  uncomparable?: number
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
  compared: number
  matched: number
  mismatched: number
  due: number
  fired: number
  skippedRunning: number
  uncomparable: number
  errors: number
  startedAt?: string
  finishedAt?: string
  durationMs?: number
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
  listCarriers: () => unknown
  nextFireAt: (trigger: unknown, from: Date) => unknown
  isDue: (trigger: unknown, lastFiredAt: Date | null, now: Date) => unknown
  log?: (level: string, message: string, detail?: unknown) => void
  now?: () => Date
  runTask?: (task: unknown, context: RunTaskContext) => unknown
  isTaskBlocked?: (task: unknown) => unknown
  mode?: unknown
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
  /**
   * Whether the host is ready to start a run. Checked before an occurrence is
   * claimed: claiming first and failing afterwards would consume the instant
   * permanently, because a claimed occurrence is never retried.
   */
  isReady?: () => unknown
}

export interface Scheduler {
  tick(): Promise<TickSummary>
  status(): SchedulerStatus
  start(startOptions?: StartOptions): SchedulerStatus
  stop(): SchedulerStatus
  readonly mode: SchedulerMode
}

function isObjectLike(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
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
  if (typeof state.ticking !== 'boolean') state.ticking = false
  if (!state.counters || typeof state.counters !== 'object') {
    state.counters = { ticks: 0, skipped: 0, mismatches: 0, fired: 0, due: 0, errors: 0 }
  }
  return state as unknown as SchedulerState
}

/**
 * Build a scheduler bound to the injected task/carrier/clock surface.
 * Returns { tick, status, start, stop, mode }.
 */
export function createScheduler(options: SchedulerOptions = {} as SchedulerOptions): Scheduler {
  const {
    listTasks,
    listCarriers,
    nextFireAt,
    isDue,
    log = () => {},
    now = () => new Date(),
    runTask,
    isTaskBlocked,
    mode = MODE_DUAL_WRITE,
    state: stateInput = { lastFiredAt: {}, leases: {} },
    onStateChange,
    intervalMs = DEFAULT_INTERVAL_MS,
    leaseMs = DEFAULT_LEASE_MS,
    ownership,
    keyPrefix = 'dti',
    onSkipped,
    isReady,
  } = options

  if (typeof listTasks !== 'function') throw invalidInput('scheduler: listTasks() is required')
  if (typeof listCarriers !== 'function') throw invalidInput('scheduler: listCarriers() is required')
  if (typeof nextFireAt !== 'function') throw invalidInput('scheduler: nextFireAt() is required')
  if (typeof isDue !== 'function') throw invalidInput('scheduler: isDue() is required')

  const normalizedMode: SchedulerMode = mode === MODE_OWN ? MODE_OWN : MODE_DUAL_WRITE
  const state = normalizeState(stateInput)
  const leaseTtl = Number(leaseMs) > 0 ? Number(leaseMs) : DEFAULT_LEASE_MS
  const tickInterval = Number(intervalMs) > 0 ? Number(intervalMs) : DEFAULT_INTERVAL_MS

  let lastTick: TickSummary | null = null
  let ownerActive = false
  let timer: ReturnType<typeof setInterval> | null = null
  let activeIntervalMs: number | null = null

  const referenceOf = (task: Record<string, unknown>): number | null =>
    asMs(firstDefined(state.lastFiredAt[String(task.id)], task.lastFiredAt, task.createdAt))

  function carrierOf(task: Record<string, unknown>, carrierMap: Map<string, SchedulerCarrier>): SchedulerCarrier | undefined {
    if (task.carrierId != null && carrierMap.has(String(task.carrierId))) return carrierMap.get(String(task.carrierId))
    return undefined
  }

  async function tick(): Promise<TickSummary> {
    if (state.ticking) {
      state.counters.skipped += 1
      log('warn', 'tick_skipped', { reason: 'tick_in_progress' })
      return { tickId: null, skipped: true, reason: 'tick_in_progress' }
    }
    // One process per profile may fire runs. Renew on every tick; a lost lease
    // puts this process on standby instead of racing the real owner.
    if (ownership !== undefined) {
      const held = ownerActive ? await ownership.renew() : await ownership.acquire()
      ownerActive = held
      if (!held) {
        state.counters.skipped += 1
        log('warn', 'tick_skipped', { reason: 'not_owner', ownerId: ownership.ownerId })
        return { tickId: null, skipped: true, reason: 'not_owner' }
      }
    }
    state.ticking = true
    const startedAt = now()
    const summary: TickSummaryInternal = {
      tickId: 'tick-' + startedAt.getTime(),
      mode: normalizedMode,
      skipped: false,
      scanned: 0,
      compared: 0,
      matched: 0,
      mismatched: 0,
      due: 0,
      fired: 0,
      skippedRunning: 0,
      uncomparable: 0,
      errors: 0,
    }
    try {
      const tasks = await listTasks()
      const carriers = await listCarriers()
      const carrierMap = new Map<string, SchedulerCarrier>()
      for (const carrier of Array.isArray(carriers) ? carriers : []) {
        if (isObjectLike(carrier) && carrier.id != null) carrierMap.set(String(carrier.id), carrier)
      }
      const nowDate = now()

      for (const taskValue of Array.isArray(tasks) ? tasks : []) {
        const task: Record<string, unknown> = isObjectLike(taskValue) ? taskValue : {}
        if (!isObjectLike(taskValue) || task.id == null) continue
        summary.scanned += 1
        if (task.state === 'paused' || task.state === 'dormant') continue
        if (!task.trigger || typeof task.trigger !== 'object') {
          summary.uncomparable += 1
          continue
        }
        const reference = referenceOf(task)
        if (reference == null) {
          summary.uncomparable += 1
          continue
        }

        /* ── dual-write comparison: DTI next fire vs host scheduledAt ── */
        let mine: unknown
        try {
          mine = nextFireAt(task.trigger, new Date(reference))
        } catch (error) {
          summary.errors += 1
          log('warn', 'trigger_calc_failed', { taskId: String(task.id), message: String((isObjectLike(error) && error.message) || error) })
          continue
        }
        const carrier = carrierOf(task, carrierMap)
        const theirsRaw = carrier && carrier.scheduledAt != null ? carrier.scheduledAt : null
        if (theirsRaw == null) {
          // No host row to compare against (removed/paused carrier): not a
          // mismatch, just not comparable this pass.
          summary.uncomparable += 1
        } else {
          summary.compared += 1
          const mineMs = asMs(mine)
          const theirsMs = asMs(theirsRaw)
          if (mineMs == null && theirsMs == null) {
            summary.matched += 1
          } else if (mineMs != null && mineMs === theirsMs) {
            summary.matched += 1
          } else {
            summary.mismatched += 1
            state.counters.mismatches += 1
            log('warn', 'trigger_mismatch', {
              taskId: String(task.id),
              carrierId: task.carrierId == null ? null : String(task.carrierId),
              mine: isoOf(mineMs),
              theirs: isoOf(theirsRaw),
              mode: normalizedMode,
            })
          }
        }

        /* ── due evaluation + (own mode only) firing ── */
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

        if (!due) continue
        summary.due += 1
        state.counters.due += 1

        // Occurrence identity: one scheduled instant of one task.
        const scheduledFor = isoOf(asMs(mine)) ?? '';
        const occurrenceKey = occurrenceKeyOf(keyPrefix, String(task.id), scheduleVersionOf(task.trigger), scheduledFor);

        if (normalizedMode !== MODE_OWN) {
          // Dual-write: observe the due edge, but the host still owns the fire.
          log('info', 'trigger_due_observed', { taskId: String(task.id) })
          continue
        }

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
            continue
          }
        }

        const key = String(task.id)
        const lease = state.leases[key]
        let blocked = false
        if (lease) {
          const leaseStarted = asMs(lease.startedAt)
          if (leaseStarted != null && nowDate.getTime() - leaseStarted < leaseTtl) {
            blocked = true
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
          } else {
            delete state.leases[key]
            log('info', 'stale_lease_reclaimed', { taskId: key })
          }
        }
        if (blocked) continue

        if (typeof runTask !== 'function') {
          summary.errors += 1
          log('warn', 'run_task_missing', { taskId: key })
          continue
        }

        // Readiness first: a run started before the host is up would fail and,
        // because the occurrence was already claimed, never be retried.
        if (typeof isReady === 'function') {
          let ready = false
          try { ready = Boolean(await isReady()) } catch { ready = false }
          if (!ready) {
            state.counters.skipped += 1
            log('info', 'task_skipped_not_ready', { taskId: key, occurrenceKey })
            continue
          }
        }

        // Already handled: the same instant was claimed before a crash, so it
        // must not fire twice. Never retried silently, same as CapGen.
        if (state.lastHandled[key] === occurrenceKey) {
          state.counters.skipped += 1
          log('info', 'task_skipped_handled', { taskId: key, occurrenceKey })
          continue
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
            log('info', 'task_fired', { taskId: key, runId })
          } else {
            state.counters.errors += 1
            log('warn', 'task_fire_failed', { taskId: key, message: String((isObjectLike(error) && error.message) || error) })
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

      state.counters.ticks += 1
      const finishedAt = now()
      summary.startedAt = startedAt.toISOString()
      summary.finishedAt = finishedAt.toISOString()
      summary.durationMs = finishedAt.getTime() - startedAt.getTime()
      lastTick = summary
      return summary
    } catch (error) {
      summary.errors += 1
      state.counters.errors += 1
      log('warn', 'tick_failed', { message: String((isObjectLike(error) && error.message) || error) })
      const finishedAt = now()
      summary.startedAt = startedAt.toISOString()
      summary.finishedAt = finishedAt.toISOString()
      summary.durationMs = finishedAt.getTime() - startedAt.getTime()
      lastTick = summary
      return summary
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
