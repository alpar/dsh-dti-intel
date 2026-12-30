/**
 * Read-time role aggregation for the Runs page.
 *
 * One role can be spawned into more than one session inside the same run: the
 * lead may retry a collector after it ends on max-tokens, or replace a failed
 * subagent. Those are separate session ids but the same agent/role, and the
 * runs page shows one row per agent. Merge them here so the role's turns, wall
 * time, cost and timeline are not split across duplicate rows; the stored run
 * record is never rewritten.
 */
import type { RoleCostRow, RoleMetricRow } from './runs.js'

/** Sum two cost rows into one, keeping the display currency consistent. */
function addCost(total: RoleCostRow, cost: RoleCostRow): RoleCostRow {
  const next: RoleCostRow = {
    ...total,
    cost: total.cost + cost.cost,
    calls: total.calls + cost.calls,
    input: total.input + cost.input,
    output: total.output + cost.output,
    cacheRead: total.cacheRead + cost.cacheRead,
  }
  if (total.displayCost !== undefined && cost.displayCost !== undefined) {
    next.displayCost = total.displayCost + cost.displayCost
  } else {
    delete next.displayCost
  }
  return next
}

/**
 * Merge role metrics rows that share the same role inside one run.
 * A single-session role is returned unchanged.
 */
export function mergeRoleRows<T extends { roleMetrics: RoleMetricRow[] }>(runs: T[]): T[] {
  return runs.map(run => {
    const rows = run.roleMetrics
    if (rows.length < 2) return run
    const byRole = new Map<string, RoleMetricRow[]>()
    for (const row of rows) {
      const key = String(row.role || '')
      const group = byRole.get(key)
      if (group === undefined) byRole.set(key, [row])
      else group.push(row)
    }
    if (![...byRole.values()].some(group => group.length > 1)) return run
    const merged: RoleMetricRow[] = []
    for (const group of byRole.values()) {
      if (group.length === 1) { merged.push(group[0]!); continue }
      const ordered = [...group].sort((left, right) => {
        const a = Date.parse(String(left.startedAt || ''))
        const b = Date.parse(String(right.startedAt || ''))
        return (Number.isFinite(a) ? a : Number.POSITIVE_INFINITY) - (Number.isFinite(b) ? b : Number.POSITIVE_INFINITY)
      })
      const first = ordered[0]!
      const sessionIds = [...new Set(ordered.map(row => row.sessionId).filter(id => id.length > 0))]
      const starts = ordered.map(row => Date.parse(String(row.startedAt || ''))).filter(Number.isFinite)
      const ends = ordered.map(row => Date.parse(String(row.finishedAt || ''))).filter(Number.isFinite)
      const startedAtMs = starts.length > 0 ? Math.min(...starts) : Number.NaN
      const finishedAtMs = ends.length > 0 ? Math.max(...ends) : Number.NaN
      const spanMs = Number.isFinite(startedAtMs) && Number.isFinite(finishedAtMs) && finishedAtMs > startedAtMs
        ? finishedAtMs - startedAtMs
        : ordered.reduce((sum, row) => sum + Number(row.wallMs || 0), 0)
      const segments = ordered
        .flatMap(row => Array.isArray(row.segments) ? row.segments : [])
        .sort((left, right) => Date.parse(left.startedAt) - Date.parse(right.startedAt))
      let cost: RoleCostRow | undefined
      for (const row of ordered) {
        if (row.cost === undefined) continue
        cost = cost === undefined ? { ...row.cost } : addCost(cost, row.cost)
      }
      merged.push({
        role: first.role,
        sessionId: first.sessionId,
        ...(sessionIds.length > 1 ? { sessionIds } : {}),
        startedAt: Number.isFinite(startedAtMs) ? new Date(startedAtMs).toISOString() : first.startedAt,
        finishedAt: Number.isFinite(finishedAtMs) ? new Date(finishedAtMs).toISOString() : first.finishedAt,
        wallMs: spanMs,
        activeMs: ordered.reduce((sum, row) => sum + Number(row.activeMs || 0), 0),
        events: ordered.reduce((sum, row) => sum + Number(row.events || 0), 0),
        steps: ordered.reduce((sum, row) => sum + Number(row.steps || 0), 0),
        toolCalls: ordered.reduce((sum, row) => sum + Number(row.toolCalls || 0), 0),
        turns: ordered.reduce((sum, row) => sum + Number(row.turns || 0), 0),
        ...(segments.length > 0 ? { segments } : {}),
        ...(cost !== undefined ? { cost } : {}),
      })
    }
    merged.sort((left, right) => {
      const a = Date.parse(String(left.startedAt || ''))
      const b = Date.parse(String(right.startedAt || ''))
      return (Number.isFinite(a) ? a : Number.POSITIVE_INFINITY) - (Number.isFinite(b) ? b : Number.POSITIVE_INFINITY)
    })
    return { ...run, roleMetrics: merged }
  })
}
