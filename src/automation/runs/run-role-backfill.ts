/**
 * Backfill the per-role detail of a finished run from the session tree.
 *
 * The live path records one row per session as its events arrive. That window
 * closes when the runner settles, so a role whose first event lands after the
 * seal — a verifier spawned while the lead was still waiting on a collector —
 * was missing from `roleMetrics`, and the Runs page showed a run with fewer
 * agents than it actually used.
 *
 * This pass re-reads the run's own session tree and adds only what is missing:
 * an existing role keeps the numbers the live listener already counted, and a
 * session with no readable events is skipped rather than guessed. The tree is
 * bounded by the run's main session, so a neighbouring run's sessions can
 * never leak into this row.
 */
import { isObjectLike } from '../../shared/guards.js'
import { turnSegmentsOf } from './run-observability.js'

/** One turn's span inside a role's wall-clock window. */
export interface RoleMetricSegment {
  startedAt: string
  finishedAt: string
}

/** One role row as the Runs page reads it. */
export interface RoleMetricRow {
  role: string
  sessionId: string
  startedAt: string
  finishedAt: string
  wallMs: number
  activeMs: number
  events: number
  steps: number
  toolCalls: number
  turns: number
  segments?: RoleMetricSegment[]
}

/** What this module needs from the host `sessions` service. */
export interface SessionsLike {
  get?: (sessionId: string) => unknown
  list?: (request?: Record<string, unknown>) => unknown
}

interface CountedRole {
  role: string
  sessionId: string
  firstAt: number
  lastAt: number
  events: number
  steps: number
  toolCalls: number
  turns: number
  activeMs: number
  activeSince: number
  turnSpans: Array<{ startAt: number; endAt: number }>
}

const stripPrefix = (value: unknown): string => String(value ?? '').trim().replace(/^session-/, '')

/** Unbox a host Remote result that wraps its payload in `{ value }`. */
function unbox(value: unknown): unknown {
  if (value !== null && typeof value === 'object' && 'value' in (value as Record<string, unknown>)) {
    return (value as Record<string, unknown>).value
  }
  return value
}

/**
 * Session ids in this run's tree: the main session plus every descendant.
 * Unknown parents are ignored, so a partial index yields a partial tree.
 */
export function collectRunTree(mainSessionId: string, rows: unknown): Set<string> {
  const tree = new Set<string>([stripPrefix(mainSessionId)])
  const parents = new Map<string, string>()
  const list = Array.isArray(rows) ? rows : []
  for (const row of list) {
    if (!isObjectLike(row)) continue
    const record = row as Record<string, unknown>
    const id = stripPrefix(record.sessionId ?? record.id)
    if (id.length === 0) continue
    parents.set(id, stripPrefix(record.parentSessionId ?? record.parentSession))
  }
  let grew = parents.size > 0
  while (grew) {
    grew = false
    for (const [id, parent] of parents) {
      if (tree.has(id) || parent.length === 0) continue
      if (tree.has(parent)) { tree.add(id); grew = true }
    }
  }
  return tree
}

/** Count one session's events into the same shape the live listener uses. */
function countSession(session: Record<string, unknown>, preset: string, isMain: boolean): CountedRole | undefined {
  const rawId = String(session.id || '')
  if (rawId.length === 0) return undefined
  if (typeof session.snapshotEvents !== 'function') return undefined
  let events: unknown
  try { events = (session.snapshotEvents as (from: number) => unknown)(0) } catch { return undefined }
  if (!Array.isArray(events) || events.length === 0) return undefined
  const header = isObjectLike(session.header) ? session.header : undefined
  const role = isMain ? 'main' : (preset || 'subagent')
  const counted: CountedRole = {
    role,
    sessionId: rawId,
    firstAt: 0,
    lastAt: 0,
    events: 0,
    steps: 0,
    toolCalls: 0,
    turns: 0,
    activeMs: 0,
    activeSince: 0,
    turnSpans: [],
  }
  for (const event of events) {
    if (!isObjectLike(event)) continue
    const at = Number((event as Record<string, unknown>).time || 0)
    if (!Number.isFinite(at) || at <= 0) continue
    const type = String((event as Record<string, unknown>).type || '')
    if (counted.firstAt === 0 || at < counted.firstAt) counted.firstAt = at
    if (at > counted.lastAt) counted.lastAt = at
    counted.events += 1
    if (type === 'step/start') counted.steps += 1
    if (type === 'tool/call') counted.toolCalls += 1
    if (type === 'turn/start') {
      counted.turns += 1
      counted.activeSince = at
      counted.turnSpans.push({ startAt: at, endAt: 0 })
    } else if (type === 'turn/end' && counted.activeSince > 0) {
      counted.activeMs += Math.max(0, at - counted.activeSince)
      counted.activeSince = 0
      const open = counted.turnSpans[counted.turnSpans.length - 1]
      if (open !== undefined && open.endAt === 0) open.endAt = Math.max(at, open.startAt)
    }
  }
  if (counted.events === 0) return undefined
  void header
  return counted
}

/**
 * Add the roles the live window missed, keeping every role it did record.
 * Returns the merged list sorted the way the Runs page expects (start time ascending).
 */
export function mergeRoleMetrics(
  recorded: readonly RoleMetricRow[],
  tree: ReadonlySet<string>,
  sessions: SessionsLike | undefined,
  mainSessionId: string,
): RoleMetricRow[] {
  const known = new Set(recorded.map(row => stripPrefix(row.sessionId)))
  const mainId = stripPrefix(mainSessionId)
  const merged: RoleMetricRow[] = [...recorded]
  if (sessions === undefined || typeof sessions.get !== 'function') return sortRoles(merged)
  for (const id of tree) {
    if (known.has(id)) continue
    let session: unknown
    try {
      session = unbox(sessions.get(id))
      // The tree is normalised (without the `session-` prefix), while the store
      // keys the main session by its full id.
      if (!isObjectLike(session)) session = unbox(sessions.get('session-' + id))
    } catch { continue }
    if (!isObjectLike(session)) continue
    const record = session as Record<string, unknown>
    const header = isObjectLike(record.header) ? record.header : undefined
    const preset = String(header?.agentPreset || record.agentPreset || '')
    const counted = countSession(record, preset, id === mainId)
    if (counted === undefined) continue
    known.add(id)
    merged.push({
      role: counted.role,
      sessionId: counted.sessionId,
      startedAt: new Date(counted.firstAt).toISOString(),
      finishedAt: new Date(counted.lastAt).toISOString(),
      wallMs: Math.max(0, counted.lastAt - counted.firstAt),
      activeMs: counted.activeMs + (counted.activeSince > 0 ? Math.max(0, counted.lastAt - counted.activeSince) : 0),
      events: counted.events,
      steps: counted.steps,
      toolCalls: counted.toolCalls,
      turns: counted.turns,
      segments: turnSegmentsOf(counted.turnSpans, counted.lastAt),
    })
  }
  return sortRoles(merged)
}

function sortRoles(rows: RoleMetricRow[]): RoleMetricRow[] {
  return rows
    .map((row, index) => ({ row, index, at: Date.parse(String(row.startedAt || '')) }))
    .sort((left, right) => {
      const a = Number.isFinite(left.at) ? left.at : Number.POSITIVE_INFINITY
      const b = Number.isFinite(right.at) ? right.at : Number.POSITIVE_INFINITY
      return a === b ? left.index - right.index : a - b
    })
    .map(item => item.row)
}

/**
 * Latest persisted event time across the run's session tree.
 *
 * The `session/event` subscription is best-effort: a live run has been seen
 * losing its events mid-flight while its sessions kept appending to their
 * logs. The idle watchdog therefore asks the session store itself what the
 * newest event time is, instead of trusting only delivered events.
 * Returns 0 when the session index or sessions are unreadable.
 */
export async function latestRunTreeEventAt(
  sessions: SessionsLike | undefined,
  mainSessionId: string,
): Promise<number> {
  if (sessions === undefined || typeof sessions.list !== 'function' || typeof sessions.get !== 'function') return 0
  let rows: unknown
  try {
    rows = unbox(await (sessions.list as (request?: Record<string, unknown>) => unknown)({}))
  } catch {
    return 0
  }
  const tree = collectRunTree(mainSessionId, rows)
  const rawById = new Map<string, string>()
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!isObjectLike(row)) continue
    const raw = String(row.sessionId ?? row.id ?? '')
    if (raw.length > 0) rawById.set(stripPrefix(raw), raw)
  }
  let latest = 0
  for (const id of tree) {
    let session: unknown
    const candidates = [rawById.get(id), id, 'session-' + id].filter((value): value is string => typeof value === 'string' && value.length > 0)
    for (const candidate of candidates) {
      try {
        const got = unbox(await (sessions.get as (sessionId: string) => unknown)(candidate))
        if (isObjectLike(got)) { session = got; break }
      } catch { /* try the next spelling */ }
    }
    if (!isObjectLike(session) || typeof session.snapshotEvents !== 'function') continue
    let events: unknown
    try {
      events = (session.snapshotEvents as (from: number) => unknown)(0)
    } catch {
      continue
    }
    if (!Array.isArray(events)) continue
    for (const event of events) {
      if (!isObjectLike(event)) continue
      const at = Number(event.time || 0)
      if (Number.isFinite(at) && at > latest) latest = at
    }
  }
  return latest
}

/**
 * The run's session tree, read from the host's session index.
 * Best-effort: a missing index yields just the main session, which makes the
 * merge a no-op rather than a wrong one.
 */
export async function readRunTree(
  sessions: SessionsLike | undefined,
  mainSessionId: string,
): Promise<Set<string>> {
  const tree = new Set<string>([stripPrefix(mainSessionId)])
  if (sessions === undefined || typeof sessions.list !== 'function') return tree
  try {
    const rows = unbox(await (sessions.list as (request?: Record<string, unknown>) => unknown)({}))
    return collectRunTree(mainSessionId, rows)
  } catch {
    return tree
  }
}
