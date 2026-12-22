/**
 * Source Gateway — the only model-facing way to fetch from a source (Phase 2).
 *
 * Pure core: role is passed explicitly so tests can exercise every gate without
 * a host session. The tool wrapper resolves the role from the session preset and
 * the run id from the run workspace (runs/<runId>).
 */
import { ROLE_TOOL_ALLOW } from '../roles/role-tool-surface.js'
import { DTI_ROOT_PRESET_ID } from '../roles/role-guard.js'
import { sourceById, SOURCES } from './registry.js'
import { canStartHalfOpen, createUnknownSourceState } from './source-state.js'
import type { SourceStore } from './source-store.js'
import type {
  ObservationErrorKind, ObservationOutcome, SourceDef, SourceItem,
  SourceSettingsRecord, SourceStateRecord, SourceAction,
} from './types.js'

export const DEFAULT_CALL_TIMEOUT_MS = 10_000
export const DEFAULT_BATCH_DEADLINE_MS = 30_000
export const DEFAULT_MAX_BATCH_CALLS = 16
export const DEFAULT_CONCURRENCY = 4
export const DEFAULT_PER_SOURCE = 2
export const DEFAULT_LIMIT = 5
/**
 * Ceiling for one call's item count.
 *
 * ggzy returns 20 notices per page, so a 20-item cap could never read past the
 * first page — one task run saw 23 candidates while the same keyword had 613
 * notices upstream. 60 lets the tender adapter page through what the caller
 * asked for without unbounded fan-out.
 */
export const MAX_LIMIT = 60
export const OBSERVATION_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

export interface SourceCallInput {
  source: string
  action: string
  query?: string
  url?: string
  since?: string
  until?: string
  limit?: number
}

export interface SourceCallErrorBody {
  kind: ObservationErrorKind
  message: string
  retryable: boolean
}

export interface SourceCallSuccess {
  ok: true
  source: string
  action: string
  items: SourceItem[]
  count: number
  ms: number
  revision: number
}

export interface SourceCallFailure {
  ok: false
  error: SourceCallErrorBody
  revision: number
}

export type SourceCallResult = SourceCallSuccess | SourceCallFailure

export interface SourceStateViewItem {
  id: string
  name: string
  kind: string
  description: string
  actions: readonly string[]
  enabled: boolean
  granted: boolean
  credentialOk: boolean
  budget: number
  state: string
  recovering: boolean
  halfOpenInFlight: boolean
}

export interface SourceStateView {
  revision: number
  role: string
  sources: SourceStateViewItem[]
  blocked: Array<{ id: string; reason: string }>
}

export interface SourceAdapterResult {
  ok: boolean
  outcome?: 'ok' | 'partial'
  items?: SourceItem[]
  ms?: number
  error?: { kind?: string; message?: string; retryable?: boolean }
}

export interface SourceAdapterContext {
  signal?: AbortSignal
}

export type SourceAdapter = (def: SourceDef, input: SourceCallInput, context: SourceAdapterContext) => Promise<SourceAdapterResult>

export interface SourceGatewayDeps {
  store: SourceStore
  now?: () => string
  hasCredential?: (refs: readonly string[]) => Promise<boolean> | boolean
  callAdapter?: SourceAdapter
  callTimeoutMs?: number
  batchDeadlineMs?: number
  maxBatchCalls?: number
  concurrencyLimit?: number
  perSourceLimit?: number
}

export interface SourceCallContext {
  runId: string
  signal?: AbortSignal
}

export interface SourceCallBatchInput {
  calls: SourceCallInput[]
  concurrency?: number
}

export type SourceBatchEntry = SourceCallResult & { index: number; duplicateOf?: number }

export interface SourceCallBatchResult {
  ok: boolean
  revision: number
  results?: SourceBatchEntry[]
  summary?: { total: number; unique: number; ok: number; fail: number; skip: number; ms: number }
  error?: SourceCallErrorBody
}

export interface SourceGateway {
  state(role: string): Promise<SourceStateView>
  call(role: string, input: SourceCallInput, context: SourceCallContext): Promise<SourceCallResult>
  callBatch(role: string, input: SourceCallBatchInput, context: SourceCallContext): Promise<SourceCallBatchResult>
  resetBudgets(runId?: string): void
}

const RETRYABLE: ReadonlySet<string> = new Set(['rate_limited', 'timeout', 'network'])
const SKIP_KINDS: ReadonlySet<string> = new Set([
  'disabled', 'role_not_granted', 'capability_denied', 'credential_missing',
  'budget_exhausted', 'temporarily_blocked',
  // A manual channel has no automated path by design: calling it says nothing
  // about the channel's health, so it must not count as a failure.
  'manual_access',
])

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function normalizedKind(kind: unknown): ObservationErrorKind {
  return typeof kind === 'string' && kind.length > 0 ? kind as ObservationErrorKind : 'unknown'
}

export function knownRole(role: string): boolean {
  if (role === DTI_ROOT_PRESET_ID) return true
  return Object.prototype.hasOwnProperty.call(ROLE_TOOL_ALLOW, role)
}

/** A role may call sources only when its capability-derived allow-list carries a retrieval capability. */
export function roleHasRetrievalCapability(role: string): boolean {
  const allowed = (ROLE_TOOL_ALLOW as Record<string, readonly string[]>)[role]
  if (allowed === undefined) return false
  return allowed.includes('dti_source_call') || allowed.includes('web_search') || allowed.includes('research')
}

function validLimit(limit: unknown): number | undefined {
  if (limit === undefined) return DEFAULT_LIMIT
  if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) return undefined
  return limit
}

function rateFromObservations(rows: ReturnType<SourceStore['listObservations']>, at: string): number | null {
  const now = Date.parse(at)
  let ok = 0
  let fail = 0
  for (const row of rows) {
    if (row.origin === 'legacy') continue
    const t = Date.parse(row.at)
    if (!Number.isFinite(t) || (Number.isFinite(now) && now - t > OBSERVATION_WINDOW_MS)) continue
    ok += Number(row.ok) || 0
    fail += (Number(row.fail) || 0) + (Number(row.partial) || 0)
  }
  const denom = ok + fail
  return denom > 0 ? ok / denom : null
}

function dedupeKey(call: SourceCallInput): string {
  return JSON.stringify([
    call?.source ?? '', call?.action ?? '', call?.query ?? '', call?.url ?? '',
    call?.since ?? '', call?.until ?? '', call?.limit ?? null,
  ])
}

export function createSourceGateway(deps: SourceGatewayDeps): SourceGateway {
  const store = deps.store
  const now = deps.now ?? (() => new Date().toISOString())
  const callTimeoutMs = deps.callTimeoutMs ?? DEFAULT_CALL_TIMEOUT_MS
  const batchDeadlineMs = deps.batchDeadlineMs ?? DEFAULT_BATCH_DEADLINE_MS
  const maxBatchCalls = deps.maxBatchCalls ?? DEFAULT_MAX_BATCH_CALLS
  const concurrencyLimit = deps.concurrencyLimit ?? DEFAULT_CONCURRENCY
  const perSourceLimit = deps.perSourceLimit ?? DEFAULT_PER_SOURCE
  const budgets = new Map<string, number>()

  const revisionOf = (): number => store.getMeta().revision
  const failure = (kind: ObservationErrorKind, message: string, retryable = RETRYABLE.has(kind)): SourceCallFailure => ({
    ok: false,
    error: { kind, message, retryable },
    revision: revisionOf(),
  })

  const credentialsOk = async (def: SourceDef): Promise<boolean> => {
    if (def.credentials.length === 0) return true
    if (deps.hasCredential === undefined) return true
    try { return await deps.hasCredential(def.credentials) } catch { return false }
  }

  async function gate(role: string, input: SourceCallInput): Promise<{ ok: true; def: SourceDef; settings: SourceSettingsRecord } | { ok: false; kind: ObservationErrorKind; message: string }> {
    if (typeof role !== 'string' || role.length === 0 || !knownRole(role)) return { ok: false, kind: 'role_unknown', message: 'unknown or missing DTI role' }
    const def = sourceById(typeof input?.source === 'string' ? input.source : '')
    if (def === undefined) return { ok: false, kind: 'unknown_source', message: 'unknown source: ' + String(input?.source ?? '') }
    if (typeof input.action !== 'string' || !def.actions.includes(input.action as SourceAction)) {
      return { ok: false, kind: 'action_not_allowed', message: 'action not allowed for ' + def.id + ': ' + String(input.action ?? '') }
    }
    const settings = store.getSettings(def.id)
    if (settings === undefined || settings.enabled !== true) return { ok: false, kind: 'disabled', message: 'source disabled: ' + def.id }
    if (!def.grantableRoles.includes(role) || !roleHasRetrievalCapability(role)) {
      return { ok: false, kind: 'capability_denied', message: 'role outside grantableRoles or retrieval capability' }
    }
    if (!settings.roles.includes(role)) return { ok: false, kind: 'role_not_granted', message: 'role not granted for ' + def.id + ': ' + role }
    if (!(await credentialsOk(def))) return { ok: false, kind: 'credential_missing', message: 'credential missing for ' + def.id }
    return { ok: true, def, settings }
  }

  async function recordSkip(role: string, def: SourceDef, kind: ObservationErrorKind, message: string, runId: string, at: string): Promise<void> {
    if (!SKIP_KINDS.has(kind)) return
    try {
      await store.recordObservation({
        runId, sourceId: def.id, role, settingsRevision: revisionOf(),
        outcome: 'skip', errorKind: kind, message, at,
      })
    } catch { /* observation recording must not change the gateway verdict */ }
  }

  async function state(role: string): Promise<SourceStateView> {
    await store.ensureSeeded()
    const revision = revisionOf()
    const sources: SourceStateViewItem[] = []
    const blocked: Array<{ id: string; reason: string }> = []
    for (const def of SOURCES) {
      const settings = store.getSettings(def.id)
      const st = store.getState(def.id)
      let reason: string | undefined
      if (settings === undefined || settings.enabled !== true) reason = 'disabled'
      else if (!def.grantableRoles.includes(role) || !roleHasRetrievalCapability(role)) reason = 'capability_denied'
      else if (!settings.roles.includes(role)) reason = 'role_not_granted'
      else if (!(await credentialsOk(def))) reason = 'credential_missing'
      if (reason !== undefined) { blocked.push({ id: def.id, reason }); continue }
      if (settings === undefined) continue
      sources.push({
        id: def.id, name: def.name, kind: def.kind, description: def.description,
        actions: [...def.actions], enabled: true, granted: true, credentialOk: true,
        budget: settings.budget, state: st?.state ?? 'unknown',
        recovering: st?.recovering === true, halfOpenInFlight: st?.halfOpenInFlight === true,
      })
    }
    return { revision, role, sources, blocked }
  }

  async function call(role: string, input: SourceCallInput, context: SourceCallContext): Promise<SourceCallResult> {
    await store.ensureSeeded()
    const at = now()
    const revision = revisionOf()
    if (!isObject(input)) return failure('invalid_args', 'source input must be an object')
    const limit = validLimit(input.limit)
    if (limit === undefined) return failure('invalid_args', 'limit must be an integer in 1..' + String(MAX_LIMIT))
    const g = await gate(role, input)
    if (!g.ok) {
      if (g.kind && g.kind !== 'role_unknown' && g.kind !== 'unknown_source' && g.kind !== 'action_not_allowed') {
        const def = sourceById(String(input.source))
        if (def !== undefined) await recordSkip(role, def, g.kind, g.message, context.runId, at)
      }
      return failure(g.kind, g.message)
    }
    const { def, settings } = g
    const budgetKey = context.runId + '::' + def.id
    const used = budgets.get(budgetKey) ?? 0
    if (used >= settings.budget) {
      await recordSkip(role, def, 'budget_exhausted', 'budget exhausted for ' + def.id, context.runId, at)
      return failure('budget_exhausted', 'budget exhausted for ' + def.id, false)
    }

    const st: SourceStateRecord = store.getState(def.id) ?? createUnknownSourceState(def.id, at)
    let halfOpen = false
    if (st.state === 'fail') {
      if (!canStartHalfOpen(st, at)) {
        await recordSkip(role, def, 'temporarily_blocked', 'source is cooling down: ' + def.id, context.runId, at)
        return failure('temporarily_blocked', 'source is cooling down: ' + def.id, true)
      }
      const started = await store.applyStateEvent(def.id, { type: 'half-open-start', at, owner: role })
      if (!started.state.halfOpenInFlight) {
        await recordSkip(role, def, 'temporarily_blocked', 'half-open attempt already running: ' + def.id, context.runId, at)
        return failure('temporarily_blocked', 'half-open attempt already running: ' + def.id, true)
      }
      halfOpen = true
    }

    budgets.set(budgetKey, used + 1)
    const startedMs = Date.now()
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    let adapterResult: SourceAdapterResult
    try {
      const adapter: SourceAdapter = deps.callAdapter ?? (() => Promise.resolve({
        ok: false, error: { kind: 'config', message: 'no source adapter configured for ' + def.id },
      }))
      const promise = Promise.resolve()
        .then(() => adapter(def, { ...input, limit }, { signal: controller.signal }))
        .catch(error => ({ ok: false, error: { kind: 'unknown', message: errorMessage(error) } }))
      adapterResult = await Promise.race([
        promise,
        new Promise<SourceAdapterResult>(resolve => {
          timer = setTimeout(() => { controller.abort(); resolve({ ok: false, error: { kind: 'timeout', message: 'source call timed out' } }) }, callTimeoutMs)
        }),
      ])
      if (context.signal?.aborted === true) adapterResult = { ok: false, error: { kind: 'timeout', message: 'source call aborted' } }
    } catch (error) {
      adapterResult = { ok: false, error: { kind: 'unknown', message: errorMessage(error) } }
    } finally {
      if (timer !== undefined) clearTimeout(timer)
    }

    const items = Array.isArray(adapterResult.items) ? adapterResult.items : []
    const success = adapterResult.ok === true
    const rawErrorKind = success ? undefined : normalizedKind(adapterResult.error?.kind)
    // A manual channel has no automated path at all, so this call measures
    // nothing about its health: record it as a skip instead of a failure, or a
    // working channel would slowly read as broken just because it was asked.
    const manualSkip = rawErrorKind !== undefined && SKIP_KINDS.has(rawErrorKind)
    const outcome: ObservationOutcome = manualSkip ? 'skip' : success ? (adapterResult.outcome === 'partial' ? 'partial' : 'ok') : 'fail'
    const errorKind = manualSkip ? rawErrorKind : rawErrorKind
    const ms = typeof adapterResult.ms === 'number' ? adapterResult.ms : Math.max(0, Date.now() - startedMs)
    const message = adapterResult.error?.message ?? (success ? '' : 'adapter failed')

    await store.recordObservation({
      runId: context.runId, sourceId: def.id, role, settingsRevision: revision,
      outcome, ...(errorKind === undefined ? {} : { errorKind }), message,
      count: items.length, ms, at,
    })

    if (manualSkip) {
      // No state event: a skip must not move the health machine either way.
    } else if (halfOpen) {
      await store.applyStateEvent(def.id, { type: 'half-open-result', at, ok: success })
    } else {
      const rate = rateFromObservations(store.listObservations(def.id), at)
      await store.applyStateEvent(def.id, { type: 'observation', at, outcome, rate })
    }

    if (success) return { ok: true, source: def.id, action: input.action, items, count: items.length, ms, revision: revisionOf() }
    return {
      ok: false,
      error: {
        kind: errorKind as ObservationErrorKind,
        message,
        retryable: typeof adapterResult.error?.retryable === 'boolean' ? adapterResult.error.retryable : RETRYABLE.has(String(errorKind)),
      },
      revision: revisionOf(),
    }
  }

  async function callBatch(role: string, input: SourceCallBatchInput, context: SourceCallContext): Promise<SourceCallBatchResult> {
    await store.ensureSeeded()
    const started = Date.now()
    const calls = Array.isArray(input?.calls) ? input.calls : null
    if (calls === null || calls.length === 0 || calls.length > maxBatchCalls) {
      return { ok: false, revision: revisionOf(), error: { kind: 'invalid_args', message: 'calls must be 1..' + String(maxBatchCalls), retryable: false } }
    }
    const requested = input.concurrency === undefined ? concurrencyLimit : input.concurrency
    if (typeof requested !== 'number' || !Number.isInteger(requested) || requested < 1 || requested > concurrencyLimit) {
      return { ok: false, revision: revisionOf(), error: { kind: 'invalid_args', message: 'concurrency must be 1..' + String(concurrencyLimit), retryable: false } }
    }
    const concurrency = requested

    const canonical: number[] = []
    const duplicateOf = new Map<number, number>()
    const seen = new Map<string, number>()
    for (let i = 0; i < calls.length; i += 1) {
      const key = dedupeKey(calls[i])
      const first = seen.get(key)
      if (first === undefined) { seen.set(key, i); canonical.push(i) } else { duplicateOf.set(i, first) }
    }

    const results: Array<SourceCallResult | undefined> = new Array(calls.length)
    const deadline = started + batchDeadlineMs
    let active = 0
    const waiters: Array<() => void> = []
    const acquire = async (): Promise<void> => {
      if (active < concurrency) { active += 1; return }
      await new Promise<void>(resolve => waiters.push(resolve))
      active += 1
    }
    const release = (): void => { active -= 1; const next = waiters.shift(); if (next !== undefined) next() }

    const groups = new Map<string, number[]>()
    for (const index of canonical) {
      const src = String(calls[index]?.source ?? '')
      const list = groups.get(src) ?? []
      list.push(index)
      groups.set(src, list)
    }
    const chains = new Map<string, Promise<void>>()
    const all: Array<Promise<void>> = []
    for (const [src, indexes] of groups) {
      // Per-source limit: chunks of perSourceLimit run together, chunks are serial.
      for (let start = 0; start < indexes.length; start += perSourceLimit) {
        const chunk = indexes.slice(start, start + perSourceLimit)
        const previous = chains.get(src) ?? Promise.resolve()
        const p = previous.then(async () => {
          await Promise.all(chunk.map(async index => {
            if (Date.now() > deadline) {
              results[index] = failure('timeout', 'batch deadline exceeded', true)
              return
            }
            await acquire()
            try {
              const remaining = deadline - Date.now()
              let timer: ReturnType<typeof setTimeout> | undefined
              const timeout = new Promise<SourceCallResult>(resolve => {
                timer = setTimeout(() => resolve(failure('timeout', 'batch deadline exceeded', true)), Math.max(1, remaining))
              })
              try { results[index] = await Promise.race([call(role, calls[index], context), timeout]) }
              finally { if (timer !== undefined) clearTimeout(timer) }
            } finally { release() }
          }))
        })
        chains.set(src, p.catch(() => {}))
        all.push(p)
      }
    }
    await Promise.all(all)

    const final: SourceBatchEntry[] = new Array(calls.length)
    for (let i = 0; i < calls.length; i += 1) {
      const first = duplicateOf.get(i)
      const source = results[first ?? i] ?? failure('unknown', 'source call did not run')
      final[i] = { ...source, index: i, ...(first === undefined ? {} : { duplicateOf: first }) }
    }
    const summary = { total: calls.length, unique: canonical.length, ok: 0, fail: 0, skip: 0, ms: Date.now() - started }
    for (const r of final) {
      if (r.ok) summary.ok += 1
      else if (SKIP_KINDS.has(r.error.kind)) summary.skip += 1
      else summary.fail += 1
    }
    return { ok: true, revision: revisionOf(), results: final, summary }
  }

  return {
    state, call, callBatch,
    resetBudgets(runId?: string): void {
      if (runId === undefined) { budgets.clear(); return }
      for (const key of [...budgets.keys()]) if (key.startsWith(runId + '::')) budgets.delete(key)
    },
  }
}
