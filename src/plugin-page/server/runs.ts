/**
 * Runs tab data: run state normalization, history/wave/scheduler reads and the
 * dashboard summary. Heatmap/health/notice aggregates live in insights.ts.
 *
 * Everything derives from records on disk; missing or torn files read as an
 * empty result so the status endpoint is always answerable.
 */

import { normalizeRunStatus, type RunStatus } from '../../automation/runs/run-status.js'
import { canonRuns, localDateKey, type CanonRun, type RunLike } from './run-model.js'
import { mergeRoleRows } from './role-merge.js'
import { runsSnapshot } from './run-snapshot.js'

export type { CanonRun, RunLike } from './run-model.js'

/** Human labels for the canonical run states (CapGen seven-state parity). */
export const RUN_STATE_LABELS: Readonly<Record<string, string>> = {
  queued: 'queued', starting: 'starting', running: 'running',
  succeeded: 'succeeded', failed: 'failed', canceled: 'canceled',
  timed_out: 'timed_out', blocked_requires_user: 'needs_user',
  unknown_after_restart: 'unknown', skipped_overlap: 'skipped',
  missed: 'missed', unknown: 'unknown',
}

export interface RunState {
  status: RunStatus
  label: string
}

export interface RunError {
  /** ISO time the failure was observed. */
  at: string
  /** turn / tool / timeout / storage / session / delivery. */
  phase: string
  severity: string
  message: string
  code: string
  tool?: string
  callId?: string
  /** What the failing call targeted (url / query / path). */
  call?: string
}

/** One session's measured cost inside a run. `activeMs` is turn time, not wall clock. */
export interface RoleMetricRow {
  role: string
  sessionId: string
  /** Every session id that contributed to this role row when a role ran more than once. */
  sessionIds?: string[]
  startedAt: string
  finishedAt: string
  wallMs: number
  activeMs: number
  events: number
  steps: number
  toolCalls: number
  turns: number
  /** Per-turn spans inside the wall-clock window; older records lack it. */
  segments?: RoleMetricSegment[]
  /** Attached at read time from dsh-cost-meter, not stored in the run record. */
  cost?: RoleCostRow
}

/** One turn span on the role timeline. */
export interface RoleMetricSegment {
  startedAt: string
  finishedAt: string
}

/** Cost attached at read time from dsh-cost-meter; absent when that plugin is off. */
export interface RoleCostRow {
  cost: number
  costCny?: number
  calls: number
  input: number
  output: number
  cacheRead: number
  /** Amount already converted into dsh-cost-meter's configured display currency. */
  displayCost?: number
  /** Display currency metadata copied from dsh-cost-meter's own config. */
  currency?: string
  symbol?: string
  decimals?: number
}

export interface RunRow {
  runId: string
  taskId: string
  title: string
  status: string
  startedAt: string
  finishedAt: string
  durationMs: number
  steps: number
  toolCalls: number
  errorCount: number
  trigger: string
  sessionId: string
  /** The dead pointer a repair moved out of sessionId; still a cost tree root. */
  sessionIdOriginal?: string
  /**
   * Serve-time fact, never stored: the host auto-resumed this session after a
   * restart (its durable log holds a `session-auto-resume` continuation and a
   * later turn). A stored `canceled` still describes the interrupted turn.
   */
  resumed?: boolean
  message: string
  errors: RunError[]
  waves: unknown[]
  roles: unknown[]
  roleMetrics: RoleMetricRow[]
  /**
   * Whole-tree cost for this run: the lead session plus every subagent
   * descendant, joined from dsh-cost-meter at read time. Older runs have no
   * roleMetrics, so summing role rows alone dropped their cost entirely.
   */
  cost?: RoleCostRow
  runtime: unknown
  delivery?: unknown
}

export interface RunFilterOptions {
  state?: unknown
  days?: unknown
  taskId?: unknown
  now?: unknown
}

export interface RunCounts {
  all: number
  active: number
  succeeded: number
  failed: number
}

export interface WaveRow {
  [key: string]: unknown
  runId: string
  wave: number
  status: string
  roles: unknown[]
}

export interface SchedulerState {
  lastFiredAt: Record<string, unknown>
  leases: Record<string, unknown>
}

export interface SummaryReport {
  date?: string
  items?: number
}

export interface SummaryTask {
  enabled?: boolean
}

export interface RunSummary {
  reportCount: number
  latestReport: string
  latestReportItems: number
  taskCount: number
  enabledTasks: number
  runCount: number
  todayRuns: number
  successCount: number
  failureCount: number
  totalErrors: number
}

/** Map a stored run to its canonical state plus a stable UI label. */
export function runStateOf(run: unknown): RunState {
  const status = normalizeRunStatus((run as RunLike | null | undefined)?.status)
  return { status, label: RUN_STATE_LABELS[status] ?? 'unknown' }
}

/**
 * The state chips on the Runs page are buckets, not literal statuses. Every
 * counter and every aggregate that shows a "failed" number reads these, so the
 * heatmap header and the list chips cannot drift apart: a canceled run is a
 * failure to the reader, and the calendar used to count only `failed`, showing
 * 8 where the list showed 27.
 */
export const RUN_STATE_BUCKETS: Readonly<Record<string, readonly RunStatus[]>> = {
  active: ['queued', 'starting', 'running'],
  failed: ['failed', 'timed_out', 'canceled', 'blocked_requires_user', 'unknown_after_restart'],
}

/** True when a canonical state belongs to the reader's `failed` bucket. */
export function isFailedState(status: unknown): boolean {
  return (RUN_STATE_BUCKETS.failed as readonly string[]).includes(String(status))
}

/** Filter runs by canonical state and trigger window (days back from `now`). */
export function filterRuns(runs: unknown, options: RunFilterOptions = {}): CanonRun[] {
  const state = String(options.state || 'all')
  // days=0 means "all time"; only clamp when a positive window was requested.
  const requestedDays = Number(options.days) || 0
  const days = requestedDays > 0 ? Math.max(1, Math.min(120, requestedDays)) : 0
  const taskId = String(options.taskId || '')
  const now = options.now ? new Date(options.now as string | number | Date) : new Date()
  const cutoff = days > 0 ? now.getTime() - days * 86400000 : -Infinity
  // The counts already use these buckets, so the filter must use the same ones
  // or "进行中 1" would open an empty list.
  const statusBucket = RUN_STATE_BUCKETS
  return canonRuns(runs).filter(run => {
    // A skipped occurrence never ran: it is scheduling accounting (the previous
    // run still held the task), not a run the list should show.
    if (runStateOf(run).status === 'skipped_overlap') return false
    if (taskId && String(run.taskId || '') !== taskId) return false
    const { status } = runStateOf(run)
    if (state !== 'all') {
      const bucket = statusBucket[state]
      if (bucket === undefined ? status !== state : !bucket.includes(status)) return false
    }
    const at = Date.parse(run.startedAt as string)
    if (days > 0 && Number.isFinite(at) && at < cutoff) return false
    return true
  })
}

/**
 * Per-state counts over a task/day window, for the Runs page filter chips.
 * State is the normalized canonical state, so aliases never split a bucket.
 */
export function runCounts(runs: unknown, options: RunFilterOptions = {}): RunCounts {
  const requestedDays = Number(options.days) || 0
  const days = requestedDays > 0 ? Math.max(1, Math.min(120, requestedDays)) : 0
  const taskId = String(options.taskId || '')
  const now = options.now ? new Date(options.now as string | number | Date) : new Date()
  const cutoff = days > 0 ? now.getTime() - days * 86400000 : -Infinity
  const counts: RunCounts = { all: 0, active: 0, succeeded: 0, failed: 0 }
  for (const run of canonRuns(runs)) {
    if (runStateOf(run).status === 'skipped_overlap') continue
    if (taskId && String(run.taskId || '') !== taskId) continue
    const at = Date.parse(run.startedAt as string)
    if (days > 0 && Number.isFinite(at) && at < cutoff) continue
    const { status } = runStateOf(run)
    counts.all += 1
    if ((RUN_STATE_BUCKETS.active as readonly string[]).includes(status)) counts.active += 1
    else if (status === 'succeeded') counts.succeeded += 1
    else if (isFailedState(status)) counts.failed += 1
  }
  return counts
}

/** Detail projection for one run: every stored field, normalized once. */
export function runDetail(runs: unknown, key: unknown): CanonRun | undefined {
  const rows = canonRuns(runs)
  return rows.find(run => String(run.runId || '') === key || String(run.sessionId || '') === key || String(run.taskId || '') === key)
}

/**
 * Run history is append-only JSONL under the pipeline root: one line per
 * finished run. Malformed lines are skipped rather than failing the page.
 */
/**
 * Parsed run history, cached against the file's mtime and size.
 *
 * One board request reads this log more than once (window, task rows, health),
 * and each read used to split and parse the whole file. The log is append-only,
 * so mtime+size is an exact change signal.
 */
/**
 * Read every run record from the storage-domain `runs` table.
 *
 * Run records are persistent data and live only in the domain. This used to
 * accept a directory and parse `runs.jsonl` as well, which meant two sources of
 * truth: a scheduled run wrote the table while a manually triggered one wrote
 * the file, so the page showed only half the history. One source now.
 * @param runTable - the domain's `runs` table.
 * @param limit - maximum rows to return, newest first.
 * @returns normalized rows, newest first.
 */
export function readRunHistory(
  runTable: { entries(): IterableIterator<[string, unknown]> } | undefined,
  limit = 40,
): RunRow[] {
  if (runTable === undefined || typeof runTable.entries !== 'function') return []
  // One board request reads this three times (summary, aggregate, notices), and
  // each pass normalized up to `runScanLimit` rows. The memo reuses the previous
  // result only when the table's *content* is unchanged — a run is written twice
  // under the same key (running, then terminal), so a length check would serve
  // stale rows. See run-snapshot.ts for why this is not a TTL cache.
  return runsSnapshot(runTable, limit, () => {
    const rows: RunRow[] = []
    for (const [, value] of runTable.entries()) {
      if (!value || typeof value !== 'object') continue
      rows.push(normalizeRun(value as RunLike))
    }
    rows.sort((a, b) => (a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : 0))
    return rows.slice(0, Math.max(1, Number(limit) || 40))
  })
}

/** The slice of dsh-cost-meter's service this page needs. */
interface CostMeterLike {
  getSessionListCosts?: (query: { sessionIds: string[]; period: 'today' | 'total' }) => Promise<unknown>
  getLocalState?: () => Promise<unknown> | unknown
  getState?: () => Promise<unknown> | unknown
}

/** One session's place in the run tree, read from the host session directory. */
interface SessionTreeRow {
  id: string
  parent?: string
  origin?: string
}

/** dsh-cost-meter's display currency, copied from its own config. */
interface MoneyMeta {
  currency: string
  symbol: string
  decimals: number
  rate: number
  fxRates: Record<string, number>
}

const DEFAULT_MONEY: MoneyMeta = { currency: 'USD', symbol: '$', decimals: 2, rate: 1, fxRates: {} }
const MONEY_TTL_MS = 60_000
const moneyCache = new WeakMap<object, { at: number; meta: MoneyMeta }>()

function moneyMetaFromState(state: unknown): MoneyMeta | null {
  if (state === null || typeof state !== 'object') return null
  const config = (state as { config?: unknown }).config
  if (config === null || typeof config !== 'object') return null
  const cfg = config as Record<string, unknown>
  const currency = typeof cfg.currency === 'string' && /^[A-Z]{3}$/.test(cfg.currency) ? cfg.currency : 'USD'
  const symbol = typeof cfg.symbol === 'string' && cfg.symbol.length > 0 ? cfg.symbol : (currency === 'CNY' ? '¥' : '$')
  const decimals = Number.isFinite(Number(cfg.decimals)) ? Math.max(0, Math.min(10, Math.floor(Number(cfg.decimals)))) : 2
  const rate = Number(cfg.exchangeRate)
  const fxRates: Record<string, number> = {}
  if (cfg.fxRates !== null && typeof cfg.fxRates === 'object') {
    for (const [key, value] of Object.entries(cfg.fxRates as Record<string, unknown>)) {
      const n = Number(value)
      if (Number.isFinite(n) && n > 0) fxRates[key] = n
    }
  }
  return { currency, symbol, decimals, rate: Number.isFinite(rate) && rate > 0 ? rate : 1, fxRates }
}

/**
 * Resolve dsh-cost-meter's display currency from its own config. The plugin
 * owns pricing, currency and rounding, so ask it rather than assume USD. The
 * result is cached briefly per service instance: the setting rarely changes and
 * getState/getLocalState is far heavier than the cost join itself.
 */
async function resolveMoneyMeta(meter: unknown): Promise<MoneyMeta> {
  if (meter === null || typeof meter !== 'object') return DEFAULT_MONEY
  const cached = moneyCache.get(meter as object)
  if (cached !== undefined && Date.now() - cached.at < MONEY_TTL_MS) return cached.meta
  const service = meter as CostMeterLike
  for (const name of ['getLocalState', 'getState'] as const) {
    const read = service[name]
    if (typeof read !== 'function') continue
    try {
      const meta = moneyMetaFromState(await read.call(service))
      if (meta !== null) {
        moneyCache.set(meter as object, { at: Date.now(), meta })
        return meta
      }
    } catch { /* fall through to the next reader, then USD */ }
  }
  return DEFAULT_MONEY
}

/**
 * Amount in the display currency. Frozen per-call values (costCny/costEur) win
 * when present; otherwise the USD book value is converted with the configured
 * rate. Mirrors dsh-cost-meter's own displayCostOf.
 */
function displayAmountOf(
  row: { cost: number; costCny?: number; costEur?: number },
  money: MoneyMeta,
): number {
  const frozen = money.currency === 'CNY' ? row.costCny : money.currency === 'EUR' ? row.costEur : undefined
  if (frozen !== undefined && Number.isFinite(frozen) && !(frozen === 0 && row.cost > 0)) return frozen
  if (money.currency === 'USD') return row.cost
  const rate = Number(money.fxRates[money.currency] ?? money.rate)
  return row.cost * (Number.isFinite(rate) && rate > 0 ? rate : 1)
}

function costId(value: unknown): string {
  return String(value || '').replace(/^session-/, '')
}

function finiteOrZero(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : 0
}

/** Normalize the host session directory (sessionQuery / sessionController / sessions). */
function sessionTreeRows(rows: unknown): SessionTreeRow[] {
  if (!Array.isArray(rows)) return []
  const out: SessionTreeRow[] = []
  for (const item of rows) {
    if (item === null || typeof item !== 'object') continue
    const row = item as Record<string, unknown>
    const header = row.header !== null && typeof row.header === 'object'
      ? row.header as Record<string, unknown>
      : undefined
    const id = String(header?.id ?? row.sessionId ?? row.id ?? '')
    if (id.length === 0) continue
    const parent = String(header?.parentSession ?? header?.parentSessionId ?? row.parentSessionId ?? row.parentSession ?? '')
    const origin = header?.origin ?? row.origin
    out.push({
      id,
      ...(parent.length > 0 ? { parent } : {}),
      ...(typeof origin === 'string' && origin.length > 0 ? { origin } : {}),
    })
  }
  return out
}

/**
 * Read the host's session directory. `sessionQuery.listSessions()` is the
 * lightest source: it returns cached headers (id, parentSession, origin) for
 * the whole corpus. The session controller's list is the fallback for hosts
 * that mount only one of them. Any failure reads as an empty directory — the
 * cost join then falls back to roleMetrics and must never empty the runs list.
 */
async function readSessionTree(ctx: { getSessionController?: () => unknown; getSessionQuery?: () => unknown }): Promise<SessionTreeRow[]> {
  const query = (() => { try { return ctx.getSessionQuery?.() } catch { return undefined } })() as
    { listSessions?: () => unknown } | undefined
  if (query !== undefined && typeof query.listSessions === 'function') {
    try {
      const rows = sessionTreeRows(await query.listSessions())
      if (rows.length > 0) return rows
    } catch { /* fall back to the controller */ }
  }
  const controller = (() => { try { return ctx.getSessionController?.() } catch { return undefined } })() as
    { list?: (request: Record<string, unknown>) => unknown } | undefined
  if (controller === undefined || typeof controller.list !== 'function') return []
  try {
    const result = await controller.list({})
    const value = result !== null && typeof result === 'object' && 'items' in (result as Record<string, unknown>)
      ? (result as { items?: unknown }).items
      : result
    return sessionTreeRows(value)
  } catch { return [] }
}

/** Child → parent map, keeping only delegated children (forks stay separate). */
function sessionChildrenOf(rows: readonly SessionTreeRow[]): Map<string, string[]> {
  const children = new Map<string, string[]>()
  for (const row of rows) {
    if (row.parent === undefined) continue
    if (row.origin !== undefined && row.origin !== 'subagent') continue
    const list = children.get(row.parent)
    if (list === undefined) children.set(row.parent, [row.id])
    else list.push(row.id)
  }
  return children
}

/** Root session plus every subagent descendant. */
function sessionTreeOf(root: string, children: Map<string, string[]>): Set<string> {
  const tree = new Set<string>([root])
  const queue = [root]
  while (queue.length > 0) {
    const current = queue.pop() as string
    for (const child of children.get(current) ?? []) {
      if (tree.has(child)) continue
      tree.add(child)
      queue.push(child)
    }
  }
  return tree
}

/**
 * Attach per-session cost to each run's role metrics, and the whole-tree cost
 * to the run itself.
 *
 * Cost lives in another plugin and changes as its ledger flushes, so it is
 * joined on read, never frozen into the run record. The service caps a query at
 * 100 ids, so a page is queried in chunks. Missing or absent cost-meter simply
 * leaves the rows without cost; the page hides the column instead of showing 0.
 *
 * The run total is the lead session plus every subagent descendant from the
 * host session directory. Summing roleMetrics alone under-reported every run
 * whose child sessions were not recorded there — and old runs without
 * roleMetrics showed no cost at all.
 */
export async function attachRoleCosts<T extends { roleMetrics: RoleMetricRow[]; sessionId?: string; sessionIdOriginal?: string; cost?: RoleCostRow }>(
  ctx: { getCostMeter(): unknown; getSessionController?: () => unknown; getSessionQuery?: () => unknown; turnSegmentsOf?: (sessionId: string) => RoleMetricSegment[] },
  runs: T[],
): Promise<T[]> {
  runs = attachLogSegments({ turnSegmentsOf: ctx.turnSegmentsOf }, runs)
  let meter: unknown
  try { meter = ctx.getCostMeter() } catch { return mergeRoleRows(runs) }
  const query = (meter as CostMeterLike | undefined)?.getSessionListCosts
  if (typeof query !== 'function') return mergeRoleRows(runs)
  const rows = await readSessionTree(ctx)
  const children = sessionChildrenOf(rows)
  const runIds = new Map<T, Set<string>>()
  const all = new Set<string>()
  for (const run of runs) {
    const ids = new Set<string>()
    // Old rows cleared their dead pointer into sessionIdOriginal; the cost
    // ledger may still hold that session, so use it as the tree root.
    const root = String(run.sessionId || run.sessionIdOriginal || '')
    if (root.length > 0) for (const id of sessionTreeOf(root, children)) ids.add(id)
    for (const metric of run.roleMetrics) {
      const id = String(metric.sessionId || '')
      if (id.length > 0) ids.add(id)
    }
    runIds.set(run, ids)
    for (const id of ids) all.add(id)
  }
  const ids = [...all]
  if (ids.length === 0) return mergeRoleRows(runs)
  const money = await resolveMoneyMeta(meter)
  const byId = new Map<string, RoleCostRow>()
  // The ledger spells a lead session `session-<id>` and most subagents bare,
  // and the cost service matches ids exactly. Query the ids as given first,
  // then retry only the misses with the other spelling, so a prefix mismatch
  // between the session directory and the ledger cannot silently read as
  // `found: false`. Results are keyed by the normalized id either way.
  const ask = async (wanted: string[]): Promise<void> => {
    for (let offset = 0; offset < wanted.length; offset += 100) {
      const chunk = wanted.slice(offset, offset + 100)
      try {
        const rows = await query.call(meter, { sessionIds: chunk, period: 'total' })
        for (const item of Array.isArray(rows) ? rows : []) {
          if (item === null || typeof item !== 'object') continue
          const row = item as Record<string, unknown>
          if (row.found !== true) continue
          const cost = finiteOrZero(row.cost || row.apiCost)
          const cny = Number(row.costCny)
          const eur = Number(row.costEur)
          byId.set(costId(row.id), {
            cost,
            ...(Number.isFinite(cny) && cny >= 0 ? { costCny: cny } : {}),
            calls: finiteOrZero(row.calls),
            input: finiteOrZero(row.input),
            output: finiteOrZero(row.output),
            cacheRead: finiteOrZero(row.cacheRead),
            displayCost: displayAmountOf({
              cost,
              costCny: Number.isFinite(cny) ? cny : undefined,
              costEur: Number.isFinite(eur) ? eur : undefined,
            }, money),
            currency: money.currency,
            symbol: money.symbol,
            decimals: money.decimals,
          })
        }
      } catch { /* cost is an enhancement: a failed join must not empty the list */ }
    }
  }
  await ask(ids)
  const missed = ids.filter(id => !byId.has(costId(id)))
  if (missed.length > 0) await ask(missed.map(id => id.startsWith('session-') ? id.slice('session-'.length) : 'session-' + id))
  if (byId.size === 0) return mergeRoleRows(runs)
  for (const run of runs) {
    for (const metric of run.roleMetrics) {
      const cost = byId.get(costId(metric.sessionId))
      if (cost !== undefined) metric.cost = cost
    }
    let total: RoleCostRow | undefined
    for (const id of runIds.get(run) ?? []) {
      const cost = byId.get(costId(id))
      if (cost === undefined) continue
      if (total === undefined) {
        total = { ...cost }
      } else {
        total.cost += cost.cost
        total.calls += cost.calls
        total.input += cost.input
        total.output += cost.output
        total.cacheRead += cost.cacheRead
        if (total.displayCost !== undefined && cost.displayCost !== undefined) total.displayCost += cost.displayCost
        else delete total.displayCost
      }
    }
    if (total !== undefined) run.cost = total
  }
  return mergeRoleRows(runs)
}

/**
 * Fill `roleMetrics.segments` from each session's durable log for records that
 * predate per-turn spans. The join is read-time only: stored run rows are never
 * rewritten, and a missing or unreadable log leaves the single wall-clock bar.
 */
function attachLogSegments<T extends { roleMetrics: RoleMetricRow[] }>(
  ctx: { turnSegmentsOf?: (sessionId: string) => RoleMetricSegment[] },
  runs: T[],
): T[] {
  const read = ctx.turnSegmentsOf
  if (typeof read !== 'function') return runs
  return runs.map(run => {
    let changed = false
    const metrics = run.roleMetrics.map(metric => {
      if (Array.isArray(metric.segments) && metric.segments.length > 0) return metric
      if (Number(metric.turns) <= 1) return metric
      let segments: RoleMetricSegment[] = []
      try { segments = read.call(ctx, metric.sessionId) } catch { segments = [] }
      if (segments.length === 0) return metric
      const clipped = normalizeRoleSegments(segments, Date.parse(metric.startedAt), metric.wallMs)
      if (clipped.length === 0) return metric
      changed = true
      return { ...metric, segments: clipped }
    })
    return changed ? { ...run, roleMetrics: metrics } : run
  })
}

/** Positive milliseconds or zero: a torn record must not print NaN. */
function positiveMs(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/**
 * Normalize per-session role metrics. Rows without a role/session or a positive
 * wall time are dropped: they cannot be placed on the timeline. Older records
 * have no `activeMs`, so it falls back to the wall time rather than showing 0.
 */
function normalizeRoleMetrics(value: unknown): RoleMetricRow[] {
  if (!Array.isArray(value)) return []
  const rows: RoleMetricRow[] = []
  for (const item of value) {
    if (item === null || typeof item !== 'object') continue
    const row = item as Record<string, unknown>
    const role = String(row.role || '').trim()
    const sessionId = String(row.sessionId || '').trim()
    const wallMs = positiveMs(row.wallMs)
    if (role.length === 0 || sessionId.length === 0 || wallMs === 0) continue
    const activeMs = positiveMs(row.activeMs) || wallMs
    const segments = normalizeRoleSegments(row.segments, parseStartedAt(row), wallMs)
    rows.push({
      role,
      sessionId,
      startedAt: String(row.startedAt || ''),
      finishedAt: String(row.finishedAt || ''),
      wallMs,
      activeMs,
      events: positiveMs(row.events),
      steps: positiveMs(row.steps),
      toolCalls: positiveMs(row.toolCalls),
      turns: positiveMs(row.turns),
      ...(segments.length > 0 ? { segments } : {}),
    })
  }
  return rows
    .map((row, index) => ({ row, index, at: Date.parse(row.startedAt) }))
    .sort((left, right) => {
      const a = Number.isFinite(left.at) ? left.at : Number.POSITIVE_INFINITY
      const b = Number.isFinite(right.at) ? right.at : Number.POSITIVE_INFINITY
      return a === b ? left.index - right.index : a - b
    })
    .map(item => item.row)
}

/** Parse a stored timestamp to epoch ms, or NaN. */
function parseStartedAt(row: Record<string, unknown>): number {
  return Date.parse(String(row.startedAt || ''))
}

/**
 * Keep only well-formed turn spans: both ends parse, the end is after the
 * start, and the span lies within the role's wall-clock window. Older records
 * have no segments, so the timeline falls back to the single wall-clock bar.
 */
function normalizeRoleSegments(value: unknown, startAt: number, wallMs: number): RoleMetricSegment[] {
  if (!Array.isArray(value) || !Number.isFinite(startAt)) return []
  const windowEnd = startAt + wallMs
  const out: RoleMetricSegment[] = []
  for (const item of value) {
    if (item === null || typeof item !== 'object') continue
    const seg = item as Record<string, unknown>
    const from = Date.parse(String(seg.startedAt || ''))
    const to = Date.parse(String(seg.finishedAt || ''))
    if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) continue
    const clippedFrom = Math.max(from, startAt)
    const clippedTo = Math.min(to, windowEnd)
    if (clippedTo <= clippedFrom) continue
    out.push({ startedAt: new Date(clippedFrom).toISOString(), finishedAt: new Date(clippedTo).toISOString() })
  }
  return out.sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt))
}

function normalizeRun(row: RunLike): RunRow {
  return {
    runId: String(row.runId ?? ''),
    taskId: String(row.taskId ?? ''),
    title: String(row.title ?? ''),
    // Keep the raw status here — callers may rely on the original value. The
    // dashboard/heatmap/alerts normalize aliases at their entry (canonRuns), so
    // success/passed/succeeded still land in one bucket without rewriting storage.
    status: String(row.status ?? 'unknown'),
    startedAt: String(row.startedAt ?? ''),
    finishedAt: String(row.finishedAt ?? ''),
    durationMs: Number(row.durationMs ?? 0),
    steps: Number(row.steps ?? 0),
    toolCalls: Number(row.toolCalls ?? 0),
    errorCount: Number(row.errorCount ?? 0),
    trigger: String(row.trigger ?? ''),
    sessionId: String(row.sessionId ?? ''),
    ...(typeof row.sessionIdOriginal === 'string' && row.sessionIdOriginal.length > 0
      ? { sessionIdOriginal: row.sessionIdOriginal }
      : {}),
    message: String(row.message ?? ''),
    // Per-error detail (severity + message + code) the runner captures, so the
    // Runs page can expand a run into an error list instead of one summary line.
    errors: Array.isArray(row.errors)
      ? (row.errors as unknown[]).map(item => {
          const error = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>
          return {
            at: String(error.at || ''),
            phase: String(error.phase || ''),
            severity: String(error.severity || 'error'),
            message: String(error.message || ''),
            code: String(error.code || ''),
            ...(typeof error.tool === 'string' && error.tool.length > 0 ? { tool: error.tool } : {}),
            ...(typeof error.callId === 'string' && error.callId.length > 0 ? { callId: error.callId } : {}),
            ...(typeof error.call === 'string' && error.call.length > 0 ? { call: error.call } : {}),
          }
        }).filter(item => item.message.length > 0)
      : [],
    // The runner records these richer fields; keep them for the expanded view
    // instead of throwing away useful execution facts in normalization.
    waves: Array.isArray(row.waves) ? row.waves as unknown[] : [],
    roles: Array.isArray(row.roles) ? row.roles as unknown[] : [],
    roleMetrics: normalizeRoleMetrics(row.roleMetrics),
    runtime: row.runtime && typeof row.runtime === 'object' ? row.runtime : {},
    delivery: row.delivery && typeof row.delivery === 'object' ? row.delivery : undefined,
  }
}

/**
 * Wave-level history for one run.
 *
 * The domain keeps a run's wave and agent layers inside its own record, so
 * there is no per-run directory to open and no second file format to parse.
 * `runKey` may be a runId, or a sessionId/taskId that resolves back to one.
 * A traversal-shaped input reads as an empty list so the page degrades instead
 * of throwing.
 */

/**
 * Find one run's record in the table by runId, sessionId or taskId.
 * @param table - the run-record table.
 * @param key - any of those three identifiers.
 * @returns the matching record, or undefined.
 */
function resolveRunRow(
  table: { get(key: string): unknown; entries(): IterableIterator<[string, unknown]> },
  key: string,
): unknown {
  const direct = table.get(key)
  if (direct !== undefined) return direct
  for (const [, value] of table.entries()) {
    if (!value || typeof value !== 'object') continue
    const row = value as { runId?: unknown; sessionId?: unknown; taskId?: unknown }
    if (row.runId === key || row.sessionId === key || row.taskId === key) return value
  }
  return undefined
}

export function readWaveHistory(
  runTable: { get(key: string): unknown; entries(): IterableIterator<[string, unknown]> } | undefined,
  runKey: unknown,
): WaveRow[] {
  const key = String(runKey ?? '').trim()
  // A path segment, never a path: reject separators and dot segments outright.
  if (!key || key === '.' || key === '..' || key.includes('/') || key.includes('\\')) return []
  if (runTable === undefined || typeof runTable.get !== 'function') return []
  // The domain keeps a run's wave and agent layers inside its own record, so
  // there is no per-run directory to open and no second file format to parse.
  const row = resolveRunRow(runTable, key)
  const waves = row && Array.isArray((row as { waves?: unknown[] }).waves)
    ? (row as { waves: unknown[] }).waves
    : []
  return waves.filter(w => w && typeof w === 'object') as WaveRow[]
}

/**
 * Scheduler state from the domain's `scheduler` table
 * (`{ lastFiredAt: {taskId: iso}, leases: {taskId: {runId, startedAt}} }`). The
 * page shows this snapshot; it never drives the scheduler. A missing document
 * reads as empty maps so the status endpoint is always answerable.
 */
export function readSchedulerState(
  schedulerTable: { get(key: string): unknown } | undefined,
): SchedulerState {
  // Scheduler watermarks live in the domain's own `scheduler` table; the run
  // table carries no scheduler document and there is no file to fall back to.
  if (schedulerTable === undefined || typeof schedulerTable.get !== 'function') {
    return { lastFiredAt: {}, leases: {} }
  }
  const state = schedulerTable.get('state')
  if (!state || typeof state !== 'object') return { lastFiredAt: {}, leases: {} }
  const asMap = (value: unknown): Record<string, unknown> =>
    (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, unknown>
  return {
    lastFiredAt: asMap((state as { lastFiredAt?: unknown }).lastFiredAt),
    leases: asMap((state as { leases?: unknown }).leases),
  }
}

/** Dashboard counters for the overview tab; every number is derived, never guessed. */
export function summarize(reports: readonly SummaryReport[], runs: unknown, tasks: readonly SummaryTask[]): RunSummary {
  // A skipped occurrence is scheduling accounting, not a run: counting it here
  // made the overview disagree with the run list, which excludes it. "Today" is
  // the reader's calendar day, not UTC — a 06:00 Beijing run belongs to today.
  const rows = canonRuns(runs).filter(run => runStateOf(run).status !== 'skipped_overlap')
  const today = localDateKey(new Date())
  const todayRuns = rows.filter(run => localDateKey(run.startedAt) === today)
  const ok = rows.filter(run => run.status === 'succeeded').length
  return {
    reportCount: reports.length,
    latestReport: (reports[0]?.date ?? '') as string,
    latestReportItems: (reports[0]?.items ?? 0) as number,
    taskCount: tasks.length,
    enabledTasks: tasks.filter(task => task.enabled).length,
    runCount: rows.length,
    todayRuns: todayRuns.length,
    successCount: ok,
    failureCount: rows.filter(run => run.status === 'failed').length,
    totalErrors: rows.reduce((sum, run) => sum + (Number(run.errorCount) || 0), 0),
  }
}
