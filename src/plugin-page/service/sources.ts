/**
 * Source console page service (Phase 4).
 *
 * Seven routes behind the existing page dispatcher: list, detail, set, roles,
 * probe, probe-all, recover. Rows are derived from source_settings + the last
 * 7 days of source_observations + source_state/probe; nothing is cached as a
 * second source of truth.
 */
import { listSources, sourceById } from '../../automation/sources/registry.js'
import type {
  EntryProbeRecord, ProbeResult, SourceDef, SourceObservationRecord, SourceSettingsRecord,
  SourceStateRecord, SourceProbeRecord,
} from '../../automation/sources/types.js'
import { ROLE_TOOL_ALLOW } from '../../automation/roles/role-tool-surface.js'
import { PageError, badRequest } from '../errors.js'
import type { PageContext, PageHandlers } from './context.js'

const WINDOW_MS = 7 * 24 * 60 * 60 * 1000
const PROBE_CACHE_MS = 10 * 60 * 1000
const PROBE_ALL_MIN_MS = 60 * 1000
const RECORD_LIMIT = 20
/** How long the synchronous callers (probe-all) wait for an entry run. */
const ENTRY_RUN_WAIT_MS = 180_000

export type SourceTone = 'ok' | 'degraded' | 'fail' | 'off' | 'unknown'

export interface SourceStats {
  ok: number
  fail: number
  skip: number
  partial: number
  calls: number
  count: number
  rate: number | null
}

function allowedRolesFor(def: SourceDef): string[] {
  const allow = ROLE_TOOL_ALLOW as unknown as Record<string, readonly string[]>
  return def.grantableRoles.filter(role => Array.isArray(allow[role]) && allow[role].includes('dti_source_call'))
}

function aggregateObservations(obs: SourceObservationRecord[]): SourceStats {
  let ok = 0, fail = 0, skip = 0, partial = 0, calls = 0, count = 0
  for (const o of obs) {
    ok += Number(o.ok) || 0
    fail += Number(o.fail) || 0
    skip += Number(o.skip) || 0
    partial += Number(o.partial) || 0
    calls += Number(o.calls) || 0
    count += Number(o.count) || 0
  }
  const denom = ok + fail + partial
  return { ok, fail: fail + partial, skip, partial, calls, count, rate: denom > 0 ? Math.round((ok * 100) / denom) : null }
}

function latestObservation(obs: SourceObservationRecord[]): SourceObservationRecord | undefined {
  let latest: SourceObservationRecord | undefined
  for (const o of obs) if (latest === undefined || o.at > latest.at) latest = o
  return latest
}

function recordStatus(o: SourceObservationRecord): 'ok' | 'fail' | 'skip' {
  if ((Number(o.fail) || 0) + (Number(o.partial) || 0) > 0) return 'fail'
  if ((Number(o.ok) || 0) > 0) return 'ok'
  return 'skip'
}

function recordOf(o: SourceObservationRecord): Record<string, unknown> {
  const note = o.lastError !== undefined
    ? o.lastError.kind + ': ' + o.lastError.message
    : (o.role || '—') + ' · ' + String(o.calls || 0) + ' 次调用'
  return { at: o.at, status: recordStatus(o), count: o.count, note, role: o.role, runId: o.runId }
}

function toneOf(enabled: boolean, stats: SourceStats, state: SourceStateRecord | undefined, probe: SourceProbeRecord | undefined): SourceTone {
  if (!enabled) return 'off'
  if (state !== undefined) {
    if (state.state === 'fail') return 'fail'
    if (state.state === 'degraded') return 'degraded'
    if (state.state === 'ok') return 'ok'
  }
  if (stats.rate === null) return 'unknown'
  if (probe?.last != null && probe.last.ok === false) return 'fail'
  if (stats.rate < 50) return 'fail'
  if (stats.rate < 80) return 'degraded'
  return 'ok'
}

/**
 * Tone for a channel the adapter cannot call.
 *
 * Its health is the health of its entry pages, so the verdict comes from the
 * last real fetch of each one: a page that returned text works, a 200 with no
 * article is degraded, and nothing fetchable is a failure. Before the first
 * check there is no evidence either way, so the row stays "untested" rather
 * than claiming health it has not measured.
 */
function manualTone(settings: SourceSettingsRecord, probe: SourceProbeRecord | undefined): SourceTone {
  const urls = Array.isArray(settings.entryUrls) ? settings.entryUrls.filter(url => String(url || '').trim().length > 0) : []
  if (urls.length === 0) return 'fail'
  const entries = probe?.entries ?? {}
  const rows = urls.map(url => entries[url]).filter(row => row !== undefined)
  // No entry has been fetched yet: the list exists but nothing is known.
  if (rows.length === 0) return 'unknown'
  const ok = rows.filter(row => row.status === 'ok').length
  if (ok === 0) return 'fail'
  if (ok < urls.length) return 'degraded'
  return 'ok'
}

function emptySettings(def: SourceDef): SourceSettingsRecord {
  return { sourceId: def.id, enabled: false, roles: [], budget: 8, entryUrls: [], updatedAt: '' }
}

export interface EntryView {
  url: string
  name: string
  status: 'ok' | 'empty' | 'fail' | 'pending'
  at: string | null
  chars: number
  httpStatus: number | null
  detail: string
  /** Failure class (network/timeout/blocked/...) so the row can name its cause. */
  kind: string | null
  /** HTTP attempts taken; 1 when it worked first time. */
  attempts: number
  /** How the text was obtained: plain fetch or headless render. */
  mode: string | null
}

/**
 * The entry rows the drawer lists.
 *
 * Every configured address appears, including one never fetched (pending), so
 * the list is the user's coverage list rather than only the successes. The name
 * comes from the curated label, then the fetched title, then the host.
 */
function entryViews(def: SourceDef, settings: SourceSettingsRecord, probe: SourceProbeRecord | undefined): EntryView[] {
  const urls = Array.isArray(settings.entryUrls) ? settings.entryUrls : []
  const stored = probe?.entries ?? {}
  const labels = def.entryNames ?? {}
  return urls.map(url => {
    const got = stored[url]
    const label = labels[url]
    const name = got?.name ?? (typeof label === 'string' && label.length > 0 ? label : hostOf(url))
    if (got === undefined) return { url, name, status: 'pending', at: null, chars: 0, httpStatus: null, detail: '尚未检测', kind: null, attempts: 0, mode: null }
    return {
      url, name, status: got.status, at: got.at, chars: got.chars,
      httpStatus: got.httpStatus, detail: got.detail,
      kind: got.kind ?? null, attempts: got.attempts ?? 1, mode: got.mode ?? null,
    }
  })
}

function hostOf(url: string): string {
  try { return new URL(url).host } catch { return url }
}

function makeRow(def: SourceDef, settings: SourceSettingsRecord, obs: SourceObservationRecord[], state: SourceStateRecord | undefined, probe: SourceProbeRecord | undefined): Record<string, unknown> {
  const stats = aggregateObservations(obs)
  const latest = latestObservation(obs)
  // A manual channel is judged by what its entry pages actually returned; the
  // same rows feed the detail so the list and the drawer cannot disagree.
  const entries = def.access === 'manual' ? entryViews(def, settings, probe) : undefined
  return {
    id: def.id, name: def.name, kind: def.kind, group: def.group, access: def.access, description: def.description, need: def.need,
    actions: [...def.actions], enabled: settings.enabled, roles: settings.roles, budget: settings.budget,
    entryUrls: Array.isArray(settings.entryUrls) ? settings.entryUrls : [],
    ...(entries === undefined ? {} : { entries }),
    grantableRoles: allowedRolesFor(def),
    tone: def.access === 'manual' && settings.enabled
      ? manualTone(settings, probe)
      : toneOf(settings.enabled, stats, state, probe),
    stats, rate: stats.rate, state: state?.state ?? 'unknown', recovering: state?.recovering === true,
    hasProbe: def.probe !== null, last: latest === undefined ? null : recordOf(latest),
  }
}

/**
 * Live progress of a running entry check.
 *
 * A check now allows a 30s timeout and up to four attempts per page, so twenty
 * portals can take a minute or more. Holding the request open that long gives
 * the UI nothing to show, so the check runs in the background and the drawer
 * polls this record for "done / total".
 */
interface EntryRunState {
  sourceId: string
  startedAt: string
  total: number
  done: number
  ok: number
  empty: number
  fail: number
  running: boolean
  error?: string
  /**
   * Entries that have settled so far, keyed by URL.
   *
   * The drawer polls this during a run so a finished row updates while the rest
   * are still being fetched; without it every row kept its previous verdict
   * until the whole check finished.
   */
  live: Record<string, EntryProbeRecord>
}

export function createSourcesService(ctx: PageContext): PageHandlers {
  let lastProbeAllAt = 0
  /** One check per source at a time; keyed by source id, memory only. */
  const entryRuns = new Map<string, EntryRunState>()

  function requireStore() {
    if (ctx.sourceStore === undefined) {
      throw new PageError('sources_unavailable', 'source store is not available on this page host', { status: 503, reason: 'sources_unavailable' })
    }
    return ctx.sourceStore
  }

  async function snapshot(): Promise<{ revision: number; rows: Record<string, unknown>[]; counts: Record<string, number> }> {
    const store = requireStore()
    await store.ensureSeeded()
    const settingsBy = new Map(store.listSettings().map(s => [s.sourceId, s]))
    const cutoff = Date.now() - WINDOW_MS
    const allObs = store.listObservations().filter(o => Date.parse(o.at) >= cutoff)
    const rows = listSources().map(def => {
      const settings = settingsBy.get(def.id) ?? emptySettings(def)
      const obs = allObs.filter(o => o.sourceId === def.id)
      return makeRow(def, settings, obs, store.getState(def.id), store.getProbe(def.id))
    })
    let bad = 0, degraded = 0, off = 0
    // Per-group counts let the console label its group buttons with real
    // numbers; a group with no sources should read 0, not be missing.
    const groups: Record<string, number> = { news: 0, tender: 0, patent: 0 }
    for (const row of rows) {
      const tone = row.tone
      if (tone === 'fail' || tone === 'degraded') bad += 1
      if (tone === 'degraded') degraded += 1
      if (tone === 'off') off += 1
      const group = String(row.group ?? '')
      if (group.length > 0) groups[group] = (groups[group] ?? 0) + 1
    }
    return { revision: store.getMeta().revision, rows, counts: { all: rows.length, bad, degraded, off, ...groups } }
  }

  async function credentialRows(def: SourceDef): Promise<Array<{ ref: string; configured: boolean; mask: string }>> {
    const service = ctx.getCredentials()
    const out: Array<{ ref: string; configured: boolean; mask: string }> = []
    for (const ref of def.credentials) {
      let info: Record<string, unknown> = {}
      try {
        if (service !== undefined) info = ((await service.describe(ref)) || {}) as Record<string, unknown>
      } catch { info = {} }
      out.push({ ref, configured: info.configured === true, mask: String(info.masked ?? info.mask ?? '') })
    }
    return out
  }

  async function detailOf(def: SourceDef): Promise<Record<string, unknown>> {
    const store = requireStore()
    await store.ensureSeeded()
    const settings = store.listSettings().find(s => s.sourceId === def.id) ?? emptySettings(def)
    const allObs = store.listObservations().filter(o => o.sourceId === def.id).sort((a, b) => b.at.localeCompare(a.at))
    const stats = aggregateObservations(allObs.filter(o => Date.parse(o.at) >= Date.now() - WINDOW_MS))
    const probe = store.getProbe(def.id)
    // A running check holds fresher per-URL results than the store, which only
    // receives them when the whole run ends. Prefer the live ones so a settled
    // row updates immediately.
    const liveRun = entryRuns.get(def.id)
    const probeForView = liveRun !== undefined && liveRun.running && Object.keys(liveRun.live).length > 0
      ? { ...(probe ?? { sourceId: def.id, last: null, log: [] }), entries: { ...(probe?.entries ?? {}), ...liveRun.live } }
      : probe
    const entryList = def.access === 'manual' ? entryViews(def, settings, probeForView) : undefined
    return {
      source: { ...def, grantableRoles: allowedRolesFor(def) },
      settings,
      stats,
      ...(entryList === undefined ? {} : { entries: entryList, entriesAt: probe?.entriesAt ?? null, entryRun: entryRunView(def.id) }),
      records: allObs.slice(0, RECORD_LIMIT).map(recordOf),
      probe: probe?.last ?? null,
      probeLog: probe?.log ?? [],
      state: store.getState(def.id) ?? null,
      stateLog: store.listStateLog(def.id, RECORD_LIMIT),
      credentials: await credentialRows(def),
    }
  }

  /** Public view of a running (or just-finished) entry check. */
  function entryRunView(id: string): Record<string, unknown> | null {
    const run = entryRuns.get(id)
    if (run === undefined) return null
    return { ...run, live: { ...run.live } }
  }

  /**
   * Run an entry check in the background and return immediately.
   *
   * The per-URL results land in the store as each page settles, so a poll sees
   * both the summary counts and the individual rows filling in.
   */
  function startEntryRun(id: string): EntryRunState {
    const existing = entryRuns.get(id)
    if (existing !== undefined && existing.running) return existing
    const store = requireStore()
    const settings = store.listSettings().find(row => row.sourceId === id)
    const total = settings === undefined ? 0 : settings.entryUrls.length
    const run: EntryRunState = {
      sourceId: id, startedAt: new Date().toISOString(), total,
      done: 0, ok: 0, empty: 0, fail: 0, running: true, live: {},
    }
    entryRuns.set(id, run)
    void (async () => {
      try {
        const got = typeof ctx.probeEntries === 'function'
          ? await ctx.probeEntries(id, (entry, done, total) => {
              // Counts move as each page settles, so the drawer's bar tracks a
              // check that can take a minute instead of sitting at zero.
              run.done = done
              run.total = total
              run.live[entry.url] = entry
              if (entry.status === 'ok') run.ok += 1
              else if (entry.status === 'empty') run.empty += 1
              else run.fail += 1
            })
          : undefined
        if (got === undefined) throw new PageError('probe_unavailable', 'entry probe is not available on this page host', { status: 503, reason: 'probe_unavailable' })
        await store.putEntryProbes(id, got.entries, got.entriesAt)
        await store.putProbe(id, got.probe)
        await store.applyStateEvent(id, { type: 'probe', at: got.probe.at, ok: got.probe.ok })
        const values = Object.values(got.entries)
        run.ok = values.filter(e => e.status === 'ok').length
        run.empty = values.filter(e => e.status === 'empty').length
        run.fail = values.filter(e => e.status === 'fail').length
        run.total = values.length
      } catch (error) {
        run.error = error instanceof Error ? error.message : String(error)
      } finally {
        run.done = run.total
        run.running = false
      }
    })()
    return run
  }

  async function rowFor(id: string): Promise<{ row: Record<string, unknown> | undefined; revision: number }> {
    const snap = await snapshot()
    return { row: snap.rows.find(r => r.id === id), revision: snap.revision }
  }

  function assertDef(id: string): SourceDef {
    const def = sourceById(id)
    if (def === undefined) throw badRequest('unknown_source')
    return def
  }

  async function probeOne(id: string, force = false): Promise<{ probe: ProbeResult; cached: boolean }> {
    const store = requireStore()
    const def = assertDef(id)
    const cached = store.getProbe(id)?.last
    // A manual channel's probe fetches every entry page, so it is never served
    // from cache: the operator pressed the button to learn what the sites do
    // now, and a list edited a minute ago must not report its old verdict.
    const fetchEntries = def.probe?.via === 'entries' || def.access === 'manual'
    if (!fetchEntries && !force && cached != null && Number.isFinite(Date.parse(cached.at)) && Date.now() - Date.parse(cached.at) < PROBE_CACHE_MS) {
      return { probe: cached, cached: true }
    }
    if (fetchEntries) {
      // The route starts a background run for these (see `startEntryRun`), so a
      // synchronous call here would be the second code path for one feature.
      // probe-all still uses this path and waits, which is fine for a batch.
      const run = startEntryRun(id)
      const deadline = Date.now() + ENTRY_RUN_WAIT_MS
      while (entryRuns.get(id)?.running === true && Date.now() < deadline) {
        await new Promise<void>(resolve => setTimeout(resolve, 250))
      }
      const finished = entryRuns.get(id)
      const last = store.getProbe(id)?.last
      if (finished !== undefined && finished.error !== undefined) throw new PageError('probe_failed', finished.error, { status: 500, reason: 'probe_failed' })
      return { probe: last ?? { at: run.startedAt, ok: false, ms: 0, detail: '检测已开始', kind: 'pending' }, cached: false }
    }
    if (typeof ctx.probeSource !== 'function') {
      throw new PageError('probe_unavailable', 'source prober is not available on this page host', { status: 503, reason: 'probe_unavailable' })
    }
    let result: ProbeResult | undefined
    try { result = await ctx.probeSource(id) } catch (error) {
      result = { at: new Date().toISOString(), ok: false, ms: 0, detail: error instanceof Error ? error.message : String(error), kind: 'unknown' }
    }
    if (result === undefined) throw badRequest('probe_unsupported')
    await store.putProbe(id, result)
    await store.applyStateEvent(id, { type: 'probe', at: result.at, ok: result.ok })
    return { probe: result, cached: false }
  }

  return {
    'sources.list': async request => {
      const snap = await snapshot()
      request.json(200, { ok: true, ...snap })
    },

    'sources.detail': async request => {
      const id = String(request.url.searchParams.get('id') || '')
      const def = sourceById(id)
      if (def === undefined) { request.json(404, { error: 'source_not_found', id }); return }
      request.json(200, { ok: true, ...(await detailOf(def)) })
    },

    'sources.set': async request => {
      const body = await request.body()
      const id = String(body.id || '')
      assertDef(id)
      // One route writes the switch and the entry-page list: both are per-source
      // settings, and splitting them would give two revisions for one edit.
      const patch: { enabled?: boolean; entryUrls?: string[] } = {}
      if (typeof body.enabled === 'boolean') patch.enabled = body.enabled
      if (body.entryUrls !== undefined) {
        if (!Array.isArray(body.entryUrls)) throw badRequest('entry_urls_required')
        patch.entryUrls = body.entryUrls.map(String)
      }
      if (patch.enabled === undefined && patch.entryUrls === undefined) throw badRequest('enabled_required')
      const store = requireStore()
      await store.ensureSeeded()
      try { await store.updateSettings(id, patch) } catch { throw badRequest('invalid_source_settings') }
      const { row, revision } = await rowFor(id)
      request.json(200, { ok: true, row, revision })
    },

    'sources.roles': async request => {
      const body = await request.body()
      const id = String(body.id || '')
      const def = assertDef(id)
      if (!Array.isArray(body.roles) || body.roles.some(r => typeof r !== 'string')) throw badRequest('invalid_roles')
      const allowed = new Set(allowedRolesFor(def))
      const roles = [...new Set(body.roles as string[])]
      if (roles.some(r => !allowed.has(r))) throw badRequest('invalid_roles')
      const store = requireStore()
      await store.ensureSeeded()
      try { await store.updateSettings(id, { roles }) } catch (error) { throw badRequest('invalid_roles') }
      const { row, revision } = await rowFor(id)
      request.json(200, { ok: true, row, revision })
    },

    'sources.probe': async request => {
      const body = await request.body()
      const id = String(body.id || '')
      const def = assertDef(id)
      if (def.probe === null) throw badRequest('probe_unsupported')
      // A manual channel fetches up to twenty pages with retries: start it in
      // the background and answer at once, so the drawer can show progress
      // instead of freezing on one long request.
      if (def.probe.via === 'entries' || def.access === 'manual') {
        const run = startEntryRun(id)
        const { row, revision } = await rowFor(id)
        request.json(200, { ok: true, started: true, run: { ...run }, row, revision })
        return
      }
      const result = await probeOne(id)
      const { row, revision } = await rowFor(id)
      request.json(200, { ok: true, probe: result.probe, cached: result.cached, row, revision })
    },

    'sources.probe-all': async request => {
      const now = Date.now()
      if (now - lastProbeAllAt < PROBE_ALL_MIN_MS) {
        throw new PageError('too_many_requests', 'probe_all_rate_limited', { status: 429, reason: 'probe_all_rate_limited' })
      }
      lastProbeAllAt = now
      const store = requireStore()
      await store.ensureSeeded()
      const enabled = new Set(store.listSettings().filter(s => s.enabled).map(s => s.sourceId))
      const allDefs = listSources()
      // A manual channel's probe is a local check of its entry list, so it is
      // probed here too: leaving it out would keep the row on "untested" and
      // make the summary claim a skip that no longer exists.
      const targets = allDefs.filter(def => def.probe !== null && enabled.has(def.id))
      const skippedEnabled = allDefs.filter(def => def.probe === null && enabled.has(def.id)).length
      const results: Array<Record<string, unknown>> = []
      let cursor = 0
      const worker = async (): Promise<void> => {
        while (cursor < targets.length) {
          const def = targets[cursor]
          cursor += 1
          try {
            const got = await probeOne(def.id)
            results.push({ id: def.id, ok: got.probe.ok, ms: got.probe.ms, cached: got.cached })
          } catch (error) {
            results.push({ id: def.id, ok: false, ms: 0, cached: false, error: error instanceof Error ? error.message : String(error) })
          }
        }
      }
      await Promise.all([worker(), worker()])
      const ok = results.filter(r => r.ok === true).length
      const cached = results.filter(r => r.cached === true).length
      request.json(200, { ok: true, results, summary: { total: results.length, ok, fail: results.length - ok, cached, skipped: skippedEnabled }, revision: store.getMeta().revision })
    },

    'sources.recover': async request => {
      const body = await request.body()
      const id = String(body.id || '')
      const def = assertDef(id)
      if (def.probe === null) throw badRequest('probe_unsupported')
      const got = await probeOne(id, true)
      const { row, revision } = await rowFor(id)
      request.json(200, { ok: true, probe: got.probe, row, revision })
    },
  }
}
