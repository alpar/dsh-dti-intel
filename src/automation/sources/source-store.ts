/**
 * Source store over the host storageDomain (six tables, Phase 1).
 *
 * Every mutation that reads-then-writes goes through one async queue per store
 * instance. Settings and source_meta.revision move together. Observations merge
 * per run/source/role/settingsRevision key so concurrent calls cannot lose
 * counts. Probe rows are separate and never enter successRate.
 */
import { invalidInput, upstream } from '../errors.js'
import type { DomainTable } from '../storage/domain-access.js'
import { normalizeSourceHealthDocument, countOutcomes, type NormalizedHealthEntry } from './source-health.js'
import { sourceById, SOURCES } from './registry.js'
import { createUnknownSourceState, reduceSourceState, type SourceStateEvent } from './source-state.js'
import type {
  EntryProbeRecord, ObservationErrorKind, ObservationOrigin, ObservationOutcome, ProbeResult,
  SourceMetaRecord, SourceObservationRecord, SourceProbeRecord, SourceSettingsRecord,
  SourceStateLogRecord, SourceStateRecord, TransitionBy,
} from './types.js'

export const SOURCE_TABLES = [
  'source_settings', 'source_meta', 'source_probes', 'source_observations',
  'source_state', 'source_state_log',
] as const
export type SourceTableName = (typeof SOURCE_TABLES)[number]

export interface SourceStoreDeps {
  table(name: SourceTableName): DomainTable | undefined
  now?: () => string
  defaultBudget?: number
  maxObservationRows?: number
  retentionMs?: number
}

export interface SourceSettingsPatch {
  enabled?: boolean
  roles?: string[]
  budget?: number
  entryUrls?: string[]
}

export interface ObservationDelta {
  runId: string
  sourceId: string
  role: string
  settingsRevision: number
  outcome: ObservationOutcome
  errorKind?: ObservationErrorKind
  message?: string
  count?: number
  ms?: number
  at?: string
  origin?: ObservationOrigin
}

const META_KEY = 'main'
const DEFAULT_BUDGET = 8
const DEFAULT_RETENTION_MS = 90 * 24 * 60 * 60 * 1000
const DEFAULT_MAX_OBSERVATIONS = 5000
const MAX_PROBE_LOG = 20

let stateLogSeq = 0

function clipMessage(message: unknown): string {
  return String(message ?? '')
    .replace(/(^|[\s?&])((?:token|key|api_key|apiKey|access_token)=)[^\s&]+/gi, '$1$2***')
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/g, '$1***')
    .slice(0, 200)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function observationKey(runId: string, sourceId: string, role: string, settingsRevision: number): string {
  return runId + '::' + sourceId + '::' + role + '::' + String(settingsRevision)
}

export interface SourceStore {
  ensureSeeded(): Promise<void>
  getMeta(): SourceMetaRecord
  listSettings(): SourceSettingsRecord[]
  getSettings(sourceId: string): SourceSettingsRecord | undefined
  updateSettings(sourceId: string, patch: SourceSettingsPatch): Promise<{ settings: SourceSettingsRecord; revision: number }>
  getProbe(sourceId: string): SourceProbeRecord | undefined
  putProbe(sourceId: string, result: ProbeResult): Promise<SourceProbeRecord>
  /** Replace the per-entry fetch results for a manual channel. */
  putEntryProbes(sourceId: string, entries: Record<string, EntryProbeRecord>, at: string): Promise<SourceProbeRecord>
  getState(sourceId: string): SourceStateRecord | undefined
  applyStateEvent(sourceId: string, event: SourceStateEvent): Promise<{ state: SourceStateRecord; changed: boolean }>
  recordObservation(delta: ObservationDelta): Promise<SourceObservationRecord>
  listObservations(sourceId?: string): SourceObservationRecord[]
  listStateLog(sourceId: string, limit?: number): SourceStateLogRecord[]
  importLegacyRun(input: { runId: string; doc: unknown; at?: string }): Promise<{ imported: number; skipped: boolean }>
}

export function createSourceStore(deps: SourceStoreDeps): SourceStore {
  const now = deps.now ?? (() => new Date().toISOString())
  const defaultBudget = deps.defaultBudget ?? DEFAULT_BUDGET
  const maxObservationRows = deps.maxObservationRows ?? DEFAULT_MAX_OBSERVATIONS
  const retentionMs = deps.retentionMs ?? DEFAULT_RETENTION_MS
  let tail: Promise<void> = Promise.resolve()

  const exclusive = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = tail.then(fn, fn)
    tail = run.then(() => undefined, () => undefined)
    return run
  }

  const table = (name: SourceTableName): DomainTable => {
    const found = deps.table(name)
    if (found === undefined) throw upstream('source store table unavailable: ' + name)
    return found
  }

  const defaultSettings = (def: (typeof SOURCES)[number], at: string): SourceSettingsRecord => ({
    sourceId: def.id,
    enabled: true,
    roles: [...def.defaultRoles],
    budget: defaultBudget,
    // A manual source may ship a starting coverage list; the user edits it.
    entryUrls: Array.isArray(def.entryUrls) ? [...def.entryUrls] : [],
    updatedAt: at,
  })

  const defaultMeta = (at: string): SourceMetaRecord => ({
    revision: 0,
    legacyImportedRunIds: [],
    updatedAt: at,
  })

  const readMeta = (): SourceMetaRecord => {
    const raw = table('source_meta').get(META_KEY)
    if (!isRecord(raw)) return defaultMeta(now())
    return {
      revision: typeof raw.revision === 'number' && Number.isFinite(raw.revision) ? raw.revision : 0,
      legacyImportedRunIds: Array.isArray(raw.legacyImportedRunIds)
        ? raw.legacyImportedRunIds.filter((x): x is string => typeof x === 'string')
        : [],
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now(),
    }
  }

  const readSettings = (sourceId: string): SourceSettingsRecord | undefined => {
    const raw = table('source_settings').get(sourceId)
    if (!isRecord(raw)) return undefined
    const record = raw as unknown as SourceSettingsRecord
    // Rows written before entryUrls existed read back as a stable empty list
    // instead of undefined, so callers never branch on the field's age.
    return Array.isArray(record.entryUrls) ? record : { ...record, entryUrls: [] }
  }

  const appendStateLog = async (row: SourceStateLogRecord): Promise<void> => {
    const key = 'stateLog|' + row.at + '|' + row.sourceId + '|' + String(stateLogSeq++).padStart(8, '0')
    await table('source_state_log').put(key, row)
  }

  const pruneObservations = async (at: string): Promise<void> => {
    const obs = table('source_observations')
    const entries = [...obs.entries()]
    const nowMs = Date.parse(at)
    const remove = new Set<string>()
    for (const [key, value] of entries) {
      if (!isRecord(value) || typeof value.at !== 'string') continue
      const t = Date.parse(value.at)
      if (Number.isFinite(nowMs) && Number.isFinite(t) && nowMs - t > retentionMs) remove.add(key)
    }
    const sorted = entries
      .filter(([, value]) => isRecord(value) && typeof value.at === 'string')
      .sort((a, b) => Date.parse(String((a[1] as Record<string, unknown>).at)) - Date.parse(String((b[1] as Record<string, unknown>).at)))
    const overflow = entries.length - remove.size - maxObservationRows
    for (let i = 0; i < overflow && i < sorted.length; i += 1) remove.add(sorted[i][0])
    for (const key of remove) await obs.delete(key)
  }

  return {
    async ensureSeeded(): Promise<void> {
      await exclusive(async () => {
        const at = now()
        const settings = table('source_settings')
        for (const def of SOURCES) {
          if (settings.get(def.id) === undefined) await settings.put(def.id, defaultSettings(def, at))
        }
        if (table('source_meta').get(META_KEY) === undefined) {
          await table('source_meta').put(META_KEY, defaultMeta(at))
        }
      })
    },

    getMeta(): SourceMetaRecord {
      return readMeta()
    },

    listSettings(): SourceSettingsRecord[] {
      const rows: SourceSettingsRecord[] = []
      for (const [key, value] of table('source_settings').entries()) {
        // Normalise here too, not only in readSettings: the detail view reads
        // through this list, and a row written before entryUrls existed must
        // still present an empty list rather than undefined.
        const normalised = readSettings(String(key))
        if (normalised !== undefined) rows.push(normalised)
        else if (isRecord(value)) rows.push(value as unknown as SourceSettingsRecord)
      }
      return rows.sort((a, b) => String(a.sourceId).localeCompare(String(b.sourceId)))
    },

    getSettings(sourceId: string): SourceSettingsRecord | undefined {
      return readSettings(sourceId)
    },

    async updateSettings(sourceId: string, patch: SourceSettingsPatch): Promise<{ settings: SourceSettingsRecord; revision: number }> {
      return exclusive(async () => {
        const def = sourceById(sourceId)
        if (def === undefined) throw invalidInput('unknown source: ' + sourceId)
        if (patch.enabled !== undefined && typeof patch.enabled !== 'boolean') throw invalidInput('enabled must be boolean')
        if (patch.budget !== undefined) {
          if (!Number.isInteger(patch.budget) || patch.budget < 1 || patch.budget > 20) {
            throw invalidInput('budget must be an integer in 1..20')
          }
        }
        let entryUrls: string[] | undefined
        if (patch.entryUrls !== undefined) {
          if (!Array.isArray(patch.entryUrls) || patch.entryUrls.some(u => typeof u !== 'string')) {
            throw invalidInput('entryUrls must be an array of strings')
          }
          // Only real http(s) entry points: a scheme-less string would be
          // resolved later against something arbitrary, and file:/javascript:
          // must never reach the fetcher.
          const cleaned: string[] = []
          for (const raw of patch.entryUrls) {
            const url = raw.trim()
            if (url.length === 0) continue
            let parsed: URL
            try { parsed = new URL(url) } catch { throw invalidInput('entryUrls must be absolute http(s) URLs: ' + url) }
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
              throw invalidInput('entryUrls must be http(s): ' + url)
            }
            if (url.length > 500) throw invalidInput('entryUrls entries must be at most 500 characters')
            if (!cleaned.includes(url)) cleaned.push(url)
          }
          if (cleaned.length > 20) throw invalidInput('entryUrls holds at most 20 entries')
          entryUrls = cleaned
        }
        let roles: string[] | undefined
        if (patch.roles !== undefined) {
          if (!Array.isArray(patch.roles) || patch.roles.some(r => typeof r !== 'string')) {
            throw invalidInput('roles must be an array of strings')
          }
          roles = [...new Set(patch.roles)]
          for (const role of roles) {
            if (!def.grantableRoles.includes(role)) throw invalidInput('role not grantable for ' + def.id + ': ' + role)
          }
        }
        const at = now()
        const current = readSettings(sourceId) ?? defaultSettings(def, at)
        const next: SourceSettingsRecord = {
          ...current,
          sourceId,
          enabled: patch.enabled ?? current.enabled,
          roles: roles ?? current.roles,
          budget: patch.budget ?? current.budget,
          entryUrls: entryUrls ?? current.entryUrls,
          updatedAt: at,
        }
        await table('source_settings').put(sourceId, next)
        const meta = readMeta()
        const nextMeta: SourceMetaRecord = { ...meta, revision: meta.revision + 1, updatedAt: at }
        await table('source_meta').put(META_KEY, nextMeta)
        return { settings: next, revision: nextMeta.revision }
      })
    },

    getProbe(sourceId: string): SourceProbeRecord | undefined {
      const raw = table('source_probes').get(sourceId)
      return isRecord(raw) ? raw as unknown as SourceProbeRecord : undefined
    },

    async putProbe(sourceId: string, result: ProbeResult): Promise<SourceProbeRecord> {
      return exclusive(async () => {
        if (sourceById(sourceId) === undefined) throw invalidInput('unknown source: ' + sourceId)
        const prev = table('source_probes').get(sourceId)
        const log = isRecord(prev) && Array.isArray(prev.log) ? [...(prev.log as ProbeResult[])] : []
        log.unshift(result)
        // Keep the per-entry results: a source-level probe must not erase what
        // each entry page returned, or the list would go blank on every check.
        const entries = isRecord(prev) && isRecord(prev.entries)
          ? prev.entries as Record<string, EntryProbeRecord>
          : undefined
        const entriesAt = isRecord(prev) && typeof prev.entriesAt === 'string' ? prev.entriesAt : undefined
        const next: SourceProbeRecord = {
          sourceId, last: result, log: log.slice(0, MAX_PROBE_LOG),
          ...(entries === undefined ? {} : { entries }),
          ...(entriesAt === undefined ? {} : { entriesAt }),
        }
        await table('source_probes').put(sourceId, next)
        return next
      })
    },

    async putEntryProbes(sourceId: string, entries: Record<string, EntryProbeRecord>, at: string): Promise<SourceProbeRecord> {
      return exclusive(async () => {
        if (sourceById(sourceId) === undefined) throw invalidInput('unknown source: ' + sourceId)
        const prev = table('source_probes').get(sourceId)
        // Replace the map wholesale: an address removed from the settings list
        // must not keep a stale row here, or the drawer would show a site that
        // is no longer fetched.
        const next: SourceProbeRecord = {
          sourceId,
          last: isRecord(prev) && prev.last !== undefined ? prev.last as ProbeResult | null : null,
          log: isRecord(prev) && Array.isArray(prev.log) ? (prev.log as ProbeResult[]).slice(0, MAX_PROBE_LOG) : [],
          entries,
          entriesAt: at,
        }
        await table('source_probes').put(sourceId, next)
        return next
      })
    },

    getState(sourceId: string): SourceStateRecord | undefined {
      const raw = table('source_state').get(sourceId)
      return isRecord(raw) ? raw as unknown as SourceStateRecord : undefined
    },

    async applyStateEvent(sourceId: string, event: SourceStateEvent): Promise<{ state: SourceStateRecord; changed: boolean }> {
      return exclusive(async () => {
        if (sourceById(sourceId) === undefined) throw invalidInput('unknown source: ' + sourceId)
        const prevRaw = table('source_state').get(sourceId)
        const prev = isRecord(prevRaw) ? prevRaw as unknown as SourceStateRecord : createUnknownSourceState(sourceId, event.at)
        const next = reduceSourceState(prev, event)
        if (next === prev) return { state: prev, changed: false }
        await table('source_state').put(sourceId, next)
        if (prev.state !== next.state && next.lastTransition !== null) {
          const t = next.lastTransition
          await appendStateLog({
            sourceId, at: t.at, from: t.from, to: t.to, by: t.by as TransitionBy,
            ...(t.note === undefined ? {} : { note: t.note }),
          })
        }
        return { state: next, changed: prev.state !== next.state }
      })
    },

    async recordObservation(delta: ObservationDelta): Promise<SourceObservationRecord> {
      return exclusive(async () => {
        if (sourceById(delta.sourceId) === undefined) throw invalidInput('unknown source: ' + delta.sourceId)
        if (delta.outcome !== 'ok' && delta.outcome !== 'fail' && delta.outcome !== 'skip' && delta.outcome !== 'partial') {
          throw invalidInput('invalid observation outcome: ' + String(delta.outcome))
        }
        const at = delta.at ?? now()
        const key = observationKey(delta.runId, delta.sourceId, delta.role, delta.settingsRevision)
        const obs = table('source_observations')
        const raw = obs.get(key)
        const prev: SourceObservationRecord = isRecord(raw)
          ? raw as unknown as SourceObservationRecord
          : {
              runId: delta.runId, sourceId: delta.sourceId, role: delta.role,
              settingsRevision: delta.settingsRevision, at, ok: 0, fail: 0, skip: 0, partial: 0,
              count: 0, calls: 0, msTotal: 0, errorKinds: {}, origin: delta.origin ?? 'gateway',
            }
        const errorKinds: Record<string, number> = { ...(prev.errorKinds ?? {}) }
        const errorKind = delta.errorKind ?? (delta.outcome === 'partial' ? 'partial' : delta.outcome === 'fail' ? 'unknown' : undefined)
        if (errorKind !== undefined) errorKinds[errorKind] = (errorKinds[errorKind] ?? 0) + 1
        const lastError = delta.outcome === 'fail' || delta.outcome === 'partial'
          ? { kind: errorKind ?? delta.outcome, message: clipMessage(delta.message ?? errorKind ?? delta.outcome), at }
          : prev.lastError
        const next: SourceObservationRecord = {
          ...prev,
          at,
          ok: prev.ok + (delta.outcome === 'ok' ? 1 : 0),
          fail: prev.fail + (delta.outcome === 'fail' ? 1 : 0),
          skip: prev.skip + (delta.outcome === 'skip' ? 1 : 0),
          partial: prev.partial + (delta.outcome === 'partial' ? 1 : 0),
          count: prev.count + Math.max(0, Math.floor(Number(delta.count ?? 0) || 0)),
          calls: prev.calls + 1,
          msTotal: prev.msTotal + Math.max(0, Number(delta.ms ?? 0) || 0),
          errorKinds,
          ...(lastError === undefined ? {} : { lastError }),
        }
        await obs.put(key, next)
        await pruneObservations(at)
        return next
      })
    },

    listObservations(sourceId?: string): SourceObservationRecord[] {
      const rows: SourceObservationRecord[] = []
      for (const [, value] of table('source_observations').entries()) {
        if (isRecord(value) && (sourceId === undefined || value.sourceId === sourceId)) rows.push(value as unknown as SourceObservationRecord)
      }
      // Gateway health calculations only need one source and do not depend on
      // order. Avoid sorting the complete history on every successful call.
      return sourceId === undefined ? rows.sort((a, b) => String(a.at).localeCompare(String(b.at))) : rows
    },

    listStateLog(sourceId: string, limit = 100): SourceStateLogRecord[] {
      const rows: SourceStateLogRecord[] = []
      for (const [, value] of table('source_state_log').entries()) {
        if (!isRecord(value)) continue
        if (value.sourceId === sourceId) rows.push(value as unknown as SourceStateLogRecord)
      }
      return rows.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, limit)
    },

    async importLegacyRun(input: { runId: string; doc: unknown; at?: string }): Promise<{ imported: number; skipped: boolean }> {
      return exclusive(async () => {
        const meta = readMeta()
        if (meta.legacyImportedRunIds.includes(input.runId)) return { imported: 0, skipped: true }
        const at = input.at ?? now()
        const entries: NormalizedHealthEntry[] = normalizeSourceHealthDocument(input.doc).entries
        const groups = new Map<string, NormalizedHealthEntry[]>()
        for (const entry of entries) {
          if (entry.sourceId === 'unmapped') continue
          const list = groups.get(entry.sourceId) ?? []
          list.push(entry)
          groups.set(entry.sourceId, list)
        }
        const obs = table('source_observations')
        let imported = 0
        for (const [sourceId, list] of groups) {
          if (sourceById(sourceId) === undefined) continue
          const c = countOutcomes(list)
          const errorKinds: Record<string, number> = {}
          let lastError: SourceObservationRecord['lastError']
          for (const entry of list) {
            if (entry.errorKind === undefined) continue
            errorKinds[entry.errorKind] = (errorKinds[entry.errorKind] ?? 0) + 1
            if (entry.outcome === 'fail' || entry.outcome === 'partial') {
              lastError = { kind: entry.errorKind, message: clipMessage(entry.message || entry.errorKind), at }
            }
          }
          const row: SourceObservationRecord = {
            runId: input.runId, sourceId, role: 'legacy', settingsRevision: 0, at,
            ok: c.ok, fail: c.fail, skip: c.skip, partial: c.partial,
            count: list.reduce((sum, e) => sum + e.count, 0), calls: 0, msTotal: 0,
            errorKinds, ...(lastError === undefined ? {} : { lastError }), origin: 'legacy',
          }
          await obs.put(observationKey(input.runId, sourceId, 'legacy', 0), row)
          imported += 1
        }
        const nextMeta: SourceMetaRecord = {
          ...meta,
          legacyImportedRunIds: [...meta.legacyImportedRunIds, input.runId],
          updatedAt: at,
        }
        await table('source_meta').put(META_KEY, nextMeta)
        return { imported, skipped: false }
      })
    },
  }
}
