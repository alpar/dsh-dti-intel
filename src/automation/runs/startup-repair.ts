/**
 * Startup repair, independent of the plugin entry: settle runs interrupted by
 * a restart and rebuild missing/dead run -> session pointers. Both passes are
 * best-effort and idempotent; a failure only means the next restart retries.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { reconcileStaleRuns } from './run-reconcile.js'
import type { ReconcileRunTable, StaleRunReconcileResult } from './run-reconcile.js'
import { lastTurnEnd } from './session-runner-support.js'
import { outcomeOf } from './run-status.js'
import { readLastTurnEndFromLog, sessionsRootFor } from './session-log.js'
import { readSessionIndex, repairRunSessions } from './run-session-repair.js'
import type { RepairRunTable, RunSessionRepairResult } from './run-session-repair.js'

export interface StartupRepairContext {
  get?: (name: string) => unknown
  logger?: { info?: (...args: unknown[]) => unknown }
}

export interface StartupRepairOptions {
  readonly ctx: StartupRepairContext
  readonly runTable: unknown
  /** Injected for tests; production reads the host session root. */
  readonly sessionsRoot?: () => string
  readonly readFile?: (path: string) => string
  readonly readdir?: (path: string) => string[]
  readonly exists?: (path: string) => boolean
  readonly reconcile?: typeof reconcileStaleRuns
  readonly repair?: typeof repairRunSessions
}

export interface StartupRepairResult {
  readonly reconcile: StaleRunReconcileResult | undefined
  readonly repair: RunSessionRepairResult | undefined
  readonly stillMissing: number | undefined
}

function logInfo(ctx: StartupRepairContext, message: string, detail?: unknown): void {
  try {
    const logger = ctx.logger
    const sink = logger?.info
    if (typeof sink === 'function') sink.call(logger, message, detail)
  } catch { /* logging must never block the repair */ }
}

/**
 * First pass: a run that was mid-flight when the process died is settled from
 * the durable `turn/end` evidence (host session first, zstd log fallback), or
 * recorded as `unknown_after_restart` when no evidence exists.
 */
async function reconcileRuns(options: StartupRepairOptions): Promise<StaleRunReconcileResult | undefined> {
  const { ctx, runTable } = options
  const outcomeFor = async (row: Record<string, unknown>): Promise<{ status: string } | undefined> => {
    const sessionId = String(row.sessionId || '')
    if (!sessionId) return undefined
    const statusOf = (kind: string | undefined, timeout: boolean): string => outcomeOf({
      kind: kind === undefined ? undefined : String(kind),
      hasTurnBoundary: true,
      timeout,
    })
    try {
      const getService = ctx.get
      const controller = typeof getService === 'function'
        ? getService.call(ctx, 'sessionController') as { resolveAgent?: (id: string) => Promise<unknown> } | undefined
        : undefined
      const resolve = controller?.resolveAgent
      if (typeof resolve === 'function') {
        const resolved = await resolve.call(controller, sessionId) as { agent?: { session?: unknown } } | undefined
        const turnEnd = lastTurnEnd(resolved?.agent?.session as never)
        const reason = turnEnd?.data?.reason
        if (reason) {
          return { status: statusOf(reason.kind === undefined ? undefined : String(reason.kind), reason.timeout === true) }
        }
      }
    } catch { /* fall through to the log */ }
    const logged = readLastTurnEndFromLog((options.sessionsRoot ?? sessionsRootFor)(), sessionId)
    if (!logged) return undefined
    return { status: statusOf(logged.kind, logged.timeout === true) }
  }
  try {
    return await (options.reconcile ?? reconcileStaleRuns)({
      runTable: runTable as ReconcileRunTable,
      outcomeFor,
    })
  } catch {
    return undefined
  }
}

/** Second pass: link legacy/dead session pointers and normalize skipped rows. */
async function repairSessionLinks(options: StartupRepairOptions): Promise<{ result: RunSessionRepairResult; stillMissing: number } | undefined> {
  const { ctx, runTable } = options
  const table = runTable as (RepairRunTable & { entries(): IterableIterator<[string, unknown]> }) | undefined
  if (table === undefined || typeof table.entries !== 'function') return undefined
  const read = options.readFile ?? (path => readFileSync(path, 'utf8'))
  const readdir = options.readdir ?? (path => readdirSync(path))
  const exists = options.exists ?? existsSync
  const rootOf = options.sessionsRoot ?? sessionsRootFor
  const home = dirname(rootOf())
  const cacheDir = join(home, 'storages', 'session_projcache', 'sessions')
  let needs = 0
  for (const [, value] of table.entries()) {
    const row = value as Record<string, unknown> | null
    if (row === null || typeof row !== 'object') continue
    if (String(row.status || '') === 'skipped_overlap') {
      if (String(row.startedAt || '') !== String(row.finishedAt || '')) needs += 1
      continue
    }
    const sid = String(row.sessionId || '')
    if (sid.length === 0 || !exists(join(cacheDir, sid + '.json'))) needs += 1
  }
  if (needs === 0) return undefined
  const index = readSessionIndex(cacheDir, { readFileSync: read, readdirSync: readdir })
  // Proof of absence: every session directory that exists on disk. A dead
  // pointer is cleared only when its id is in neither the cache nor this set.
  const live = new Set<string>()
  try {
    for (const workspaceDir of readdir(rootOf())) {
      let ids: string[] = []
      try { ids = readdir(join(rootOf(), workspaceDir)) } catch { continue }
      for (const id of ids) live.add(id)
    }
  } catch { /* no session root: clearing stays disabled */ }
  const result = await (options.repair ?? repairRunSessions)(table, index, live).catch(() => undefined)
  if (result === undefined) return undefined
  if (result.linked + result.missing + result.normalized === 0) return undefined
  // Verify against a fresh read: a write that lands before the domain has
  // finished opening can be replaced by the domain's own load.
  let stillMissing = 0
  for (const [, value] of table.entries()) {
    const row = value as Record<string, unknown> | null
    if (row === null || typeof row !== 'object') continue
    if (String(row.status || '') === 'skipped_overlap') continue
    const sid = String(row.sessionId || '')
    if (sid.length === 0 && row.sessionMissing !== true) stillMissing += 1
  }
  logInfo(ctx, 'dti run session repair', { ...result, stillMissing })
  return { result, stillMissing }
}

/** Run both startup passes after the storage domain is open. */
export async function runStartupRepair(options: StartupRepairOptions): Promise<StartupRepairResult> {
  logInfo(options.ctx, 'dti startup repair: begin')
  // Start reconciliation before awaiting the link repair, preserving the
  // original concurrent startup order; both touch independent row fields.
  const reconciliation = reconcileRuns(options)
  const repaired = await repairSessionLinks(options)
  const reconcile = await reconciliation
  return { reconcile, repair: repaired?.result, stillMissing: repaired?.stillMissing }
}
