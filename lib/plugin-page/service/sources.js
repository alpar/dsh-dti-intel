/**
 * Source console page service (Phase 4).
 *
 * Seven routes behind the existing page dispatcher: list, detail, set, roles,
 * probe, probe-all, recover. Rows are derived from source_settings + the last
 * 7 days of source_observations + source_state/probe; nothing is cached as a
 * second source of truth.
 */
import { listSources, sourceById } from '../../automation/sources/registry.js';
import { ROLE_TOOL_ALLOW } from '../../automation/roles/role-tool-surface.js';
import { PageError, badRequest } from '../errors.js';
const WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const PROBE_CACHE_MS = 10 * 60 * 1000;
const PROBE_ALL_MIN_MS = 60 * 1000;
const RECORD_LIMIT = 20;
function allowedRolesFor(def) {
    const allow = ROLE_TOOL_ALLOW;
    return def.grantableRoles.filter(role => Array.isArray(allow[role]) && allow[role].includes('dti_source_call'));
}
function aggregateObservations(obs) {
    let ok = 0, fail = 0, skip = 0, partial = 0, calls = 0, count = 0;
    for (const o of obs) {
        ok += Number(o.ok) || 0;
        fail += Number(o.fail) || 0;
        skip += Number(o.skip) || 0;
        partial += Number(o.partial) || 0;
        calls += Number(o.calls) || 0;
        count += Number(o.count) || 0;
    }
    const denom = ok + fail + partial;
    return { ok, fail: fail + partial, skip, partial, calls, count, rate: denom > 0 ? Math.round((ok * 100) / denom) : null };
}
function latestObservation(obs) {
    let latest;
    for (const o of obs)
        if (latest === undefined || o.at > latest.at)
            latest = o;
    return latest;
}
function recordStatus(o) {
    if ((Number(o.fail) || 0) + (Number(o.partial) || 0) > 0)
        return 'fail';
    if ((Number(o.ok) || 0) > 0)
        return 'ok';
    return 'skip';
}
function recordOf(o) {
    const note = o.lastError !== undefined
        ? o.lastError.kind + ': ' + o.lastError.message
        : (o.role || '—') + ' · ' + String(o.calls || 0) + ' 次调用';
    return { at: o.at, status: recordStatus(o), count: o.count, note, role: o.role, runId: o.runId };
}
function toneOf(enabled, stats, state, probe) {
    if (!enabled)
        return 'off';
    if (state !== undefined) {
        if (state.state === 'fail')
            return 'fail';
        if (state.state === 'degraded')
            return 'degraded';
        if (state.state === 'ok')
            return 'ok';
    }
    if (stats.rate === null)
        return 'unknown';
    if (probe?.last != null && probe.last.ok === false)
        return 'fail';
    if (stats.rate < 50)
        return 'fail';
    if (stats.rate < 80)
        return 'degraded';
    return 'ok';
}
function emptySettings(def) {
    return { sourceId: def.id, enabled: false, roles: [], budget: 8, updatedAt: '' };
}
function makeRow(def, settings, obs, state, probe) {
    const stats = aggregateObservations(obs);
    const latest = latestObservation(obs);
    return {
        id: def.id, name: def.name, kind: def.kind, description: def.description, need: def.need,
        actions: [...def.actions], enabled: settings.enabled, roles: settings.roles, budget: settings.budget,
        grantableRoles: allowedRolesFor(def), tone: toneOf(settings.enabled, stats, state, probe),
        stats, rate: stats.rate, state: state?.state ?? 'unknown', recovering: state?.recovering === true,
        hasProbe: def.probe !== null, last: latest === undefined ? null : recordOf(latest),
    };
}
export function createSourcesService(ctx) {
    let lastProbeAllAt = 0;
    function requireStore() {
        if (ctx.sourceStore === undefined) {
            throw new PageError('sources_unavailable', 'source store is not available on this page host', { status: 503, reason: 'sources_unavailable' });
        }
        return ctx.sourceStore;
    }
    async function snapshot() {
        const store = requireStore();
        await store.ensureSeeded();
        const settingsBy = new Map(store.listSettings().map(s => [s.sourceId, s]));
        const cutoff = Date.now() - WINDOW_MS;
        const allObs = store.listObservations().filter(o => Date.parse(o.at) >= cutoff);
        const rows = listSources().map(def => {
            const settings = settingsBy.get(def.id) ?? emptySettings(def);
            const obs = allObs.filter(o => o.sourceId === def.id);
            return makeRow(def, settings, obs, store.getState(def.id), store.getProbe(def.id));
        });
        let bad = 0, degraded = 0, off = 0;
        for (const row of rows) {
            const tone = row.tone;
            if (tone === 'fail' || tone === 'degraded')
                bad += 1;
            if (tone === 'degraded')
                degraded += 1;
            if (tone === 'off')
                off += 1;
        }
        const hostTools = typeof ctx.readHostTools === 'function' ? await ctx.readHostTools() : [];
        return { revision: store.getMeta().revision, rows, counts: { all: rows.length, bad, degraded, off }, hostTools };
    }
    async function credentialRows(def) {
        const service = ctx.getCredentials();
        const out = [];
        for (const ref of def.credentials) {
            let info = {};
            try {
                if (service !== undefined)
                    info = ((await service.describe(ref)) || {});
            }
            catch {
                info = {};
            }
            out.push({ ref, configured: info.configured === true, mask: String(info.masked ?? info.mask ?? '') });
        }
        return out;
    }
    async function detailOf(def) {
        const store = requireStore();
        await store.ensureSeeded();
        const settings = store.listSettings().find(s => s.sourceId === def.id) ?? emptySettings(def);
        const allObs = store.listObservations().filter(o => o.sourceId === def.id).sort((a, b) => b.at.localeCompare(a.at));
        const stats = aggregateObservations(allObs.filter(o => Date.parse(o.at) >= Date.now() - WINDOW_MS));
        const probe = store.getProbe(def.id);
        return {
            source: { ...def, grantableRoles: allowedRolesFor(def) },
            settings,
            stats,
            records: allObs.slice(0, RECORD_LIMIT).map(recordOf),
            probe: probe?.last ?? null,
            probeLog: probe?.log ?? [],
            state: store.getState(def.id) ?? null,
            stateLog: store.listStateLog(def.id, RECORD_LIMIT),
            credentials: await credentialRows(def),
        };
    }
    async function rowFor(id) {
        const snap = await snapshot();
        return { row: snap.rows.find(r => r.id === id), revision: snap.revision };
    }
    function assertDef(id) {
        const def = sourceById(id);
        if (def === undefined)
            throw badRequest('unknown_source');
        return def;
    }
    async function probeOne(id, force = false) {
        const store = requireStore();
        assertDef(id);
        const cached = store.getProbe(id)?.last;
        if (!force && cached != null && Number.isFinite(Date.parse(cached.at)) && Date.now() - Date.parse(cached.at) < PROBE_CACHE_MS) {
            return { probe: cached, cached: true };
        }
        if (typeof ctx.probeSource !== 'function') {
            throw new PageError('probe_unavailable', 'source prober is not available on this page host', { status: 503, reason: 'probe_unavailable' });
        }
        let result;
        try {
            result = await ctx.probeSource(id);
        }
        catch (error) {
            result = { at: new Date().toISOString(), ok: false, ms: 0, detail: error instanceof Error ? error.message : String(error), kind: 'unknown' };
        }
        if (result === undefined)
            throw badRequest('probe_unsupported');
        await store.putProbe(id, result);
        await store.applyStateEvent(id, { type: 'probe', at: result.at, ok: result.ok });
        return { probe: result, cached: false };
    }
    return {
        'sources.list': async (request) => {
            const snap = await snapshot();
            request.json(200, { ok: true, ...snap });
        },
        'sources.detail': async (request) => {
            const id = String(request.url.searchParams.get('id') || '');
            const def = sourceById(id);
            if (def === undefined) {
                request.json(404, { error: 'source_not_found', id });
                return;
            }
            request.json(200, { ok: true, ...(await detailOf(def)) });
        },
        'sources.set': async (request) => {
            const body = await request.body();
            const id = String(body.id || '');
            assertDef(id);
            if (typeof body.enabled !== 'boolean')
                throw badRequest('enabled_required');
            const store = requireStore();
            await store.ensureSeeded();
            try {
                await store.updateSettings(id, { enabled: body.enabled });
            }
            catch (error) {
                throw badRequest('invalid_source_settings');
            }
            const { row, revision } = await rowFor(id);
            request.json(200, { ok: true, row, revision });
        },
        'sources.roles': async (request) => {
            const body = await request.body();
            const id = String(body.id || '');
            const def = assertDef(id);
            if (!Array.isArray(body.roles) || body.roles.some(r => typeof r !== 'string'))
                throw badRequest('invalid_roles');
            const allowed = new Set(allowedRolesFor(def));
            const roles = [...new Set(body.roles)];
            if (roles.some(r => !allowed.has(r)))
                throw badRequest('invalid_roles');
            const store = requireStore();
            await store.ensureSeeded();
            try {
                await store.updateSettings(id, { roles });
            }
            catch (error) {
                throw badRequest('invalid_roles');
            }
            const { row, revision } = await rowFor(id);
            request.json(200, { ok: true, row, revision });
        },
        'sources.probe': async (request) => {
            const body = await request.body();
            const id = String(body.id || '');
            const def = assertDef(id);
            if (def.probe === null)
                throw badRequest('probe_unsupported');
            const result = await probeOne(id);
            const { row, revision } = await rowFor(id);
            request.json(200, { ok: true, probe: result.probe, cached: result.cached, row, revision });
        },
        'sources.probe-all': async (request) => {
            const now = Date.now();
            if (now - lastProbeAllAt < PROBE_ALL_MIN_MS) {
                throw new PageError('too_many_requests', 'probe_all_rate_limited', { status: 429, reason: 'probe_all_rate_limited' });
            }
            lastProbeAllAt = now;
            const store = requireStore();
            await store.ensureSeeded();
            const enabled = new Set(store.listSettings().filter(s => s.enabled).map(s => s.sourceId));
            const allDefs = listSources();
            const targets = allDefs.filter(def => def.probe !== null && enabled.has(def.id));
            const skippedEnabled = allDefs.filter(def => def.probe === null && enabled.has(def.id)).length;
            const results = [];
            let cursor = 0;
            const worker = async () => {
                while (cursor < targets.length) {
                    const def = targets[cursor];
                    cursor += 1;
                    try {
                        const got = await probeOne(def.id);
                        results.push({ id: def.id, ok: got.probe.ok, ms: got.probe.ms, cached: got.cached });
                    }
                    catch (error) {
                        results.push({ id: def.id, ok: false, ms: 0, cached: false, error: error instanceof Error ? error.message : String(error) });
                    }
                }
            };
            await Promise.all([worker(), worker()]);
            const ok = results.filter(r => r.ok === true).length;
            const cached = results.filter(r => r.cached === true).length;
            request.json(200, { ok: true, results, summary: { total: results.length, ok, fail: results.length - ok, cached, skipped: skippedEnabled }, revision: store.getMeta().revision });
        },
        'sources.recover': async (request) => {
            const body = await request.body();
            const id = String(body.id || '');
            const def = assertDef(id);
            if (def.probe === null)
                throw badRequest('probe_unsupported');
            const got = await probeOne(id, true);
            const { row, revision } = await rowFor(id);
            request.json(200, { ok: true, probe: got.probe, row, revision });
        },
    };
}
