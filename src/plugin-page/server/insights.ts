/**
 * Board insights: run heatmap, run health and alerts. Every number derives
 * from real run records; days with no record are zero, never interpolated.
 */
import { canonRuns, localDateKey, type CanonRun } from './run-model.js'
import { runStateOf } from './runs.js'

export interface HeatmapOptions {
  today?: unknown
  year?: unknown
  months?: unknown
  days?: unknown
  taskId?: unknown
}

export interface HeatmapCell {
  date: string
  weekday: number
  future: boolean
  total: number
  success: number
  failed: number
}

export interface HeatmapTotals {
  total: number
  success: number
  failed: number
}

export interface HealthTask {
  id?: unknown
  title?: unknown
  status?: unknown
  /** Cadence class of the task's trigger: daily / weekly / monthly. */
  kind?: unknown
  /** Firing weekdays of a weekly (or weekday-restricted daily) trigger. */
  weekdays?: unknown
  nextRunAt?: unknown
  notifications?: unknown
}

export interface RunHealthIssueError {
  /** The concrete failure text recorded for the run (already compacted). */
  message: string
  code: string
  tool?: string
  call?: string
}

export interface RunHealthIssue {
  taskId: string
  title: string
  status: string
  startedAt: string
  errorCount: number
  /** The run's real failures, capped, so the rail can show detail not a count. */
  errors: RunHealthIssueError[]
  /** The failed run's own session, so the rail can offer to open it. */
  sessionId?: string
  /**
   * A later succeeded run of the same task within 24h, so a failure that was
   * already re-run stops reading like an open problem.
   */
  recoveredByRunId?: string
  /**
   * The run's own session continued the failed turn and completed (host
   * auto-resume, retry, or a re-delivered run prompt). Serve-time evidence.
   */
  resumed?: boolean
}

const ISSUE_ERROR_LIMIT = 5
const ISSUE_ERROR_CHARS = 1000

/** Pull the first few concrete failures off a run row for the rail's popover. */
function healthIssueErrors(run: { errors?: unknown; message?: unknown }): RunHealthIssueError[] {
  const raw = Array.isArray(run.errors) ? run.errors : []
  const out: RunHealthIssueError[] = []
  for (const item of raw) {
    const error = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>
    const message = String(error.message || '').trim()
    if (!message) continue
    out.push({
      message: message.length > ISSUE_ERROR_CHARS ? message.slice(0, ISSUE_ERROR_CHARS) + '…' : message,
      code: String(error.code || ''),
      ...(typeof error.tool === 'string' && error.tool ? { tool: error.tool } : {}),
      ...(typeof error.call === 'string' && error.call ? { call: error.call } : {}),
    })
    if (out.length >= ISSUE_ERROR_LIMIT) break
  }
  if (out.length === 0) {
    const fallback = String(run.message || '').trim()
    if (fallback) {
      out.push({
        message: fallback.length > ISSUE_ERROR_CHARS ? fallback.slice(0, ISSUE_ERROR_CHARS) + '…' : fallback,
        code: '',
      })
    }
  }
  return out
}

export interface RunHealthNextRun {
  id: string
  title: string
  nextRunAt: string
}

/** Scheduler state as the page can prove it. Only `active` reads healthy. */
export interface RunHealthScheduler {
  state: 'active' | 'standby' | 'stopped' | 'unavailable'
  /** ISO time of the newest recorded fire, when one exists. */
  lastFiredAt?: string
  /** Hours since that fire. */
  hoursSince?: number
  /** Shortest normal cycle among active tasks, in hours. */
  minCycleHours?: number
}

export interface RunHealth {
  counts: Record<string, number>
  recentIssues: RunHealthIssue[]
  nextRuns: RunHealthNextRun[]
  total: number
  active: number
  /** Days the counts cover; 0 means the whole history. */
  windowDays: number
  /** Failure-state runs in the window that belong to a current task. */
  issueCount: number
  /** Scheduler liveness, derived from a live status or the persisted watermark. */
  scheduler: RunHealthScheduler
}

/**
 * Scheduler health from the evidence the page owns. A live status wins when the
 * host wires one; otherwise the persisted `lastFiredAt` watermark answers it:
 * the scheduler is healthy while the newest fire is within the shortest active
 * cycle plus a two-hour slack. A stopped scheduler therefore shows 异常 instead
 * of an all-green panel.
 */
export function schedulerHealth(
  tasks: unknown,
  persisted: { lastFiredAt?: Record<string, unknown> } = {},
  live: unknown,
  now: Date = new Date(),
): RunHealthScheduler {
  const liveRow = live !== null && typeof live === 'object' ? live as Record<string, unknown> : undefined
  if (liveRow !== undefined) {
    if (liveRow.ownerActive === false) return { state: 'standby' }
    if (liveRow.ticking === false) return { state: 'stopped' }
    return { state: 'active' }
  }
  const fired = Object.values((persisted && persisted.lastFiredAt) || {})
    .map(value => Date.parse(String(value)))
    .filter(Number.isFinite)
  if (fired.length === 0) return { state: 'unavailable' }
  const newest = Math.max(...fired)
  const hoursSince = Math.max(0, (now.getTime() - newest) / 3600000)
  const active = ((Array.isArray(tasks) ? tasks : []) as HealthTask[]).filter(task => task.status === 'active')
  const minCycleHours = active.length > 0 ? Math.min(...active.map(cycleHours)) : 0
  // Nothing active means nothing can miss a fire; only the watermark is worth
  // stating, never a failure.
  const state = minCycleHours > 0 && hoursSince > minCycleHours + 2 ? 'stopped' : 'active'
  return {
    state,
    lastFiredAt: new Date(newest).toISOString(),
    hoursSince: Math.floor(hoursSince),
    ...(minCycleHours > 0 ? { minCycleHours } : {}),
  }
}

export interface Notice {
  level: 'error' | 'warn' | 'info'
  kind: string
  taskId: string
  title: string
  /** Chinese fallback; the page renders its own text from `kind` + the numbers. */
  detail: string
  /** Failure count for `kind: 'failed'`, in the reader's language on the page. */
  errorCount?: number
  /** When the last run of a `kind: 'succeeded'` notice finished, so the page can
      say "10 hours ago" instead of a bare "succeeded". */
  completedAt?: string
  /** The last run moment behind a failed / succeeded / stale notice, so the row
      can show both an exact timestamp and its relative distance. */
  runAt?: string
  /** Hours since the last run for `kind: 'stale'`. */
  hours?: number
}

/**
 * Runs per calendar day for the trailing window. Every cell is counted from a
 * real run record; days with no record are zero, never interpolated.
 */
export function buildHeatmap(runs: unknown, options: HeatmapOptions = {}): HeatmapCell[] {
  const today = options.today ? new Date(options.today as string | number | Date) : new Date()
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  // Three windows, in priority order: a whole calendar year (Jan 1 → Dec 31),
  // a trailing month count, or a trailing day count. Days after today are
  // zero-filled and flagged `future` so the whole year keeps its shape.
  const yearMode = Boolean(options.year)
  const months = Number(options.months)
  let start: Date
  let stop = end
  if (yearMode) {
    start = new Date(end.getFullYear(), 0, 1)
    stop = new Date(end.getFullYear(), 11, 31)
  } else if (months > 0) {
    // The last `months` months, ending on the current month: start on the first
    // of the month `months` back (Dec 2025 → Dec 2026 for a 12-month view, as
    // the reference calendar shows both endpoint months).
    const span = Math.max(1, Math.min(24, months))
    start = new Date(end.getFullYear(), end.getMonth() - span, 1)
  } else {
    const days = Math.max(1, Math.min(400, Number(options.days) || 28))
    start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (days - 1))
  }
  const cells: HeatmapCell[] = []
  const byDate = new Map<string, HeatmapTotals>()
  const taskId = String(options.taskId || '')
  for (const run of canonRuns(runs)) {
    // Filtering here (not in the caller) keeps the zero-fill window identical
    // whether or not a task is selected.
    if (taskId && String(run?.taskId || '') !== taskId) continue
    // A skipped occurrence never ran: it is scheduling accounting (the previous
    // run still held the task), not a run the calendar should count. Same rule
    // as the runs list and its chips, so the two pages cannot disagree.
    if (runStateOf(run).status === 'skipped_overlap') continue
    const date = localDateKey(run?.startedAt)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue
    const bucket = byDate.get(date) || { total: 0, success: 0, failed: 0 }
    bucket.total += 1
    if (run.status === 'succeeded') bucket.success += 1
    // A real failure only. A canceled or skipped run is not an error: painting
    // those red would mark a day the reader stopped on purpose as a failure,
    // and the list chip's wider "failed" bucket is a filter, not a verdict.
    else if (run.status === 'failed') bucket.failed += 1
    byDate.set(date, bucket)
  }
  for (let day = new Date(start); day.getTime() <= stop.getTime(); day.setDate(day.getDate() + 1)) {
    const date = day.getFullYear() + '-' + pad2(day.getMonth() + 1) + '-' + pad2(day.getDate())
    const bucket = byDate.get(date) || { total: 0, success: 0, failed: 0 }
    cells.push({ date, weekday: day.getDay(), future: day.getTime() > end.getTime(), ...bucket })
  }
  return cells
}

/** Totals over a heatmap window: every number derives from the cells. */
export function summarizeHeatmap(cells: unknown): HeatmapTotals {
  const rows = (Array.isArray(cells) ? cells : []) as HeatmapCell[]
  return rows.reduce((acc, cell) => {
    acc.total += Number(cell.total) || 0
    acc.success += Number(cell.success) || 0
    acc.failed += Number(cell.failed) || 0
    return acc
  }, { total: 0, success: 0, failed: 0 })
}

/**
 * Run health aggregate (CapGen healthOf parity): counts per canonical state,
 * the newest failures, and the next scheduled runs. Issues are ordered newest
 * first and carry `recoveredByRunId` when a later run of the same task
 * succeeded within a day, so a fixed incident stops reading like an open one.
 * Every number derives from real records; a state with no rows is absent.
 */
export function buildRunHealth(runs: unknown, tasks: unknown, options: Record<string, unknown> = {}): RunHealth {
  const rows = canonRuns(runs)
  const taskRows = (Array.isArray(tasks) ? tasks : []) as HealthTask[]
  const windowDays = Math.max(0, Math.trunc(Number(options.days) || 0))
  const counts: Record<string, number> = {}
  for (const run of rows) {
    const { status } = runStateOf(run)
    counts[status] = (counts[status] || 0) + 1
  }
  const failedStates = ['failed', 'timed_out', 'blocked_requires_user', 'unknown_after_restart', 'missed']
  // Runs outlive the task table. A stale demo/deleted task must not keep the
  // board banner red forever; only failures belonging to a current task count.
  const taskIds = new Set(taskRows.map(task => String(task.id || '')))
  const at = (run: CanonRun): number => {
    const ms = Date.parse(String(run.finishedAt ?? run.startedAt ?? ''))
    return Number.isFinite(ms) ? ms : 0
  }
  // "Recent" is newest first; storage order is not guaranteed to be sorted.
  const ordered = [...rows].sort((a, b) =>
    at(b) - at(a) || String(b.runId || '').localeCompare(String(a.runId || '')))
  const failed = ordered.filter(run =>
    taskIds.has(String(run.taskId || '')) && failedStates.includes(runStateOf(run).status))
  const recentIssues = failed.slice(0, 5).map(run => {
    const failedAt = at(run)
    // A failure is recovered when the same task succeeded afterwards within a
    // day — the CapGen "已补跑" signal, not a guess.
    const recovered = rows.find(candidate =>
      String(candidate.taskId || '') === String(run.taskId || '')
      && runStateOf(candidate).status === 'succeeded'
      && at(candidate) > failedAt
      && at(candidate) - failedAt <= 86400000)
    const sessionId = String(run.sessionId || '')
    return {
      taskId: String(run.taskId || ''),
      title: String(run.title || run.taskId || ''),
      status: runStateOf(run).status,
      startedAt: String(run.startedAt || ''),
      errorCount: Number(run.errorCount) || 0,
      errors: healthIssueErrors(run),
      ...(sessionId ? { sessionId } : {}),
      ...(recovered ? { recoveredByRunId: String(recovered.runId || '') } : {}),
      ...(run.resumed === true ? { resumed: true } : {}),
    }
  })
  const nextRuns = taskRows
    .filter(task => task.status === 'active' && task.nextRunAt)
    .sort((a, b) => String(a.nextRunAt).localeCompare(String(b.nextRunAt)))
    .slice(0, 3)
    .map(task => ({ id: String(task.id || ''), title: String(task.title || ''), nextRunAt: String(task.nextRunAt) }))
  const scheduler = (options.scheduler && typeof options.scheduler === 'object')
    ? options.scheduler as RunHealthScheduler
    : { state: 'unavailable' } as RunHealthScheduler
  return {
    counts,
    recentIssues,
    nextRuns,
    total: rows.length,
    active: counts.running || 0,
    windowDays,
    issueCount: failed.length,
    scheduler,
  }
}

const DAY_HOURS = 24
/** The widest monthly gap: Jan 1 → Feb 1 crosses 31 days. */
const MONTH_HOURS = 31 * DAY_HOURS

/**
 * The widest interval a task's own trigger can produce, in hours. "Long unrun"
 * must follow the schedule: a weekly report three days after its last run is
 * still inside its normal cycle, and only a task that missed its cycle is
 * stale. Weekday-restricted triggers use the largest gap between two firing
 * days (Mon–Fri leaves a three-day weekend gap; a Sunday-only task waits 7).
 */
function cycleHours(task: HealthTask): number {
  const kind = String(task.kind || '').toLowerCase()
  if (kind === 'monthly') return MONTH_HOURS
  const weekdays = Array.isArray(task.weekdays)
    ? [...new Set(task.weekdays.map(Number).filter(day => Number.isInteger(day) && day >= 0 && day <= 7))].sort((a, b) => a - b)
    : []
  if (weekdays.length > 0) {
    let maxGap = 0
    for (let i = 0; i < weekdays.length; i += 1) {
      const next = i + 1 < weekdays.length ? weekdays[i + 1] : weekdays[0] + 7
      if (next - weekdays[i] > maxGap) maxGap = next - weekdays[i]
    }
    return maxGap * DAY_HOURS
  }
  return kind === 'weekly' ? 7 * DAY_HOURS : DAY_HOURS
}

/**
 * Alerts derived from real run records and task state. Nothing here is
 * invented: an alert only exists when a record proves it. Ordered by severity
 * so the page can show the worst three without re-sorting.
 */
export function buildNotices(runs: unknown, tasks: unknown, options: Record<string, unknown> = {}): Notice[] {
  const list: Notice[] = []
  const runRows = canonRuns(runs)
  const taskRows = (Array.isArray(tasks) ? tasks : []) as HealthTask[]
  // Grace beyond a task's own normal cycle: a report is only "long unrun"
  // once it has missed its cycle by this many hours, never on an absolute
  // cutoff that would flag a weekly/monthly report still inside its period.
  const staleHours = Math.max(1, Number(options.staleHours) || 48)
  const now = options.now ? new Date(options.now as string | number | Date) : new Date()
  const notifOf = (task: unknown): Record<string, unknown> => {
    const n = (task as { notifications?: unknown }).notifications
    return n && typeof n === 'object' ? n as Record<string, unknown> : {}
  }
  const isSuccessStatus = (status: unknown): boolean =>
    ['succeeded', 'success', 'passed', 'ok', 'done'].includes(String(status || '').toLowerCase())

  // Newest run per task, so a single failure does not repeat in the list. The
  // finish time travels with it: "10 hours ago" reads better than "succeeded".
  const latest = new Map<string, { startedAt: string; finishedAt: string; status: string; errorCount: number }>()
  for (const run of runRows) {
    const key = String(run?.taskId || '')
    if (!key) continue
    // Skipped occurrences are accounting rows that explain a gap, not runs.
    // They must not become the "latest run" and mask a real failure beneath
    // them; the heatmap and runs list already exclude them the same way.
    if (runStateOf(run).status === 'skipped_overlap') continue
    const at = String(run?.startedAt || '')
    const prev = latest.get(key)
    if (!prev || at > prev.startedAt) {
      latest.set(key, {
        startedAt: at,
        finishedAt: String(run?.finishedAt || at || ''),
        status: run.status,
        errorCount: Number(run.errorCount) || 0,
      })
    }
  }

  for (const task of taskRows) {
    const title = String(task?.title || task?.id || '')
    const key = String(task?.id || '')
    const last = latest.get(key)
    const notif = notifOf(task)
    if (notif.inApp === false) continue
    if (task.status === 'ended') {
      list.push({ level: 'warn', kind: 'ended', taskId: key, title, detail: '任务已结束，不再调度' })
      continue
    }
    if (last && last.status === 'failed' && notif.onFailure !== false) {
      list.push({
        level: 'error', kind: 'failed', taskId: key, title, detail: '最近一次运行失败，错误 ' + last.errorCount + ' 条',
        errorCount: Number(last.errorCount) || 0,
        runAt: last.finishedAt || last.startedAt,
      })
    }
    // The runs list counts a timeout in the failed bucket, so a silent notice
    // would make the two surfaces disagree: a timed-out run is an error the
    // reader must see, not scheduling accounting.
    if (last && last.status === 'timed_out' && notif.onFailure !== false) {
      list.push({
        level: 'error', kind: 'timed_out', taskId: key, title, detail: '最近一次运行超时',
        errorCount: Number(last.errorCount) || 0,
        runAt: last.finishedAt || last.startedAt,
      })
    }
    // A cancel is not an error, so it is info-level and honours the success
    // switch rather than the failure one; it still must not vanish silently.
    if (last && last.status === 'canceled' && notif.onSuccess !== false) {
      list.push({
        level: 'info', kind: 'canceled', taskId: key, title, detail: '最近一次运行已取消',
        runAt: last.finishedAt || last.startedAt,
      })
    }
    if (last && isSuccessStatus(last.status) && notif.onSuccess === true) {
      list.push({
        level: 'info', kind: 'succeeded', taskId: key, title,
        detail: '最近一次运行成功',
        ...(last.finishedAt ? { completedAt: last.finishedAt } : {}),
        runAt: last.finishedAt || last.startedAt,
      })
    }
    // A paused task is only worth surfacing when it was never paused on purpose
    // — the page cannot know intent, so it states the fact and lets the user judge.
    if (task.status === 'paused') {
      list.push({ level: 'info', kind: 'paused', taskId: key, title, detail: '任务已暂停，不会按计划触发' })
    }
    if (last && last.startedAt) {
      const started = new Date(last.startedAt)
      const hours = (now.getTime() - started.getTime()) / 3600000
      // The task's own cycle decides: a daily report 20h after its last run is
      // on schedule, a weekly one 59h after is still in its normal period.
      const overdue = cycleHours(task) + staleHours
      if (Number.isFinite(hours) && hours >= overdue) {
        list.push({ level: 'warn', kind: 'stale', taskId: key, title, detail: '已 ' + Math.floor(hours) + ' 小时未运行', hours: Math.floor(hours), runAt: last.startedAt })
      }
    }
  }

  // Tasks that have never run are a different signal from "stopped running".
  for (const task of taskRows) {
    const key = String(task?.id || '')
    if (!key || latest.has(key)) continue
    if (task.status !== 'active') continue
    if (notifOf(task).inApp === false) continue
    list.push({ level: 'info', kind: 'never', taskId: key, title: String(task?.title || key), detail: '尚未运行过' })
  }

  const order: Record<string, number> = { error: 0, warn: 1, info: 2 }
  return list.sort((a, b) => (order[a.level] ?? 9) - (order[b.level] ?? 9))
}

function pad2(value: number): string {
  const text = String(Number(value) || 0)
  return text.length >= 2 ? text : '0' + text
}
