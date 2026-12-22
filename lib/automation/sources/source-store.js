/**
 * Source store over the host storageDomain (six tables, Phase 1).
 *
 * Every mutation that reads-then-writes goes through one async queue per store
 * instance. Settings and source_meta.revision move together. Observations merge
 * per run/source/role/settingsRevision key so concurrent calls cannot lose
 * counts. Probe rows are separate and never enter successRate.
 */
import { invalidInput, upstream } from '../errors.js';
import { normalizeSourceHealthDocument, countOutcomes } from './source-health.js';
import { sourceById, SOURCES } from './registry.js';
import { createUnknownSourceState, reduceSourceState } from './source-state.js';
export const SOURCE_TABLES = [
    'source_settings', 'source_meta', 'source_probes', 'source_observations',
    'source_state', 'source_state_log',
];
const META_KEY = 'main';
const DEFAULT_BUDGET = 8;
const DEFAULT_RETENTION_MS = 90 * 24 * 60 * 60 * 1000;
const DEFAULT_MAX_OBSERVATIONS = 5000;
const MAX_PROBE_LOG = 20;
let stateLogSeq = 0;
function clipMessage(message) {
    return String(message ?? '')
        .replace(/(^|[\s?&])((?:token|key|api_key|apiKey|access_token)=)[^\s&]+/gi, '$1$2***')
        .replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/g, '$1***')
        .slice(0, 200);
}
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
export function observationKey(runId, sourceId, role, settingsRevision) {
    return runId + '::' + sourceId + '::' + role + '::' + String(settingsRevision);
}
export function createSourceStore(deps) {
    const now = deps.now ?? (() => new Date().toISOString());
    const defaultBudget = deps.defaultBudget ?? DEFAULT_BUDGET;
    const maxObservationRows = deps.maxObservationRows ?? DEFAULT_MAX_OBSERVATIONS;
    const retentionMs = deps.retentionMs ?? DEFAULT_RETENTION_MS;
    let tail = Promise.resolve();
    const exclusive = (fn) => {
        const run = tail.then(fn, fn);
        tail = run.then(() => undefined, () => undefined);
        return run;
    };
    const table = (name) => {
        const found = deps.table(name);
        if (found === undefined)
            throw upstream('source store table unavailable: ' + name);
        return found;
    };
    const defaultSettings = (def, at) => ({
        sourceId: def.id,
        enabled: true,
        roles: [...def.defaultRoles],
        budget: defaultBudget,
        // A manual source may ship a starting coverage list; the user edits it.
        entryUrls: Array.isArray(def.entryUrls) ? [...def.entryUrls] : [],
        updatedAt: at,
    });
    const defaultMeta = (at) => ({
        revision: 0,
        legacyImportedRunIds: [],
        updatedAt: at,
    });
    const readMeta = () => {
        const raw = table('source_meta').get(META_KEY);
        if (!isRecord(raw))
            return defaultMeta(now());
        return {
            revision: typeof raw.revision === 'number' && Number.isFinite(raw.revision) ? raw.revision : 0,
            legacyImportedRunIds: Array.isArray(raw.legacyImportedRunIds)
                ? raw.legacyImportedRunIds.filter((x) => typeof x === 'string')
                : [],
            updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now(),
        };
    };
    const readSettings = (sourceId) => {
        const raw = table('source_settings').get(sourceId);
        if (!isRecord(raw))
            return undefined;
        const record = raw;
        // Rows written before entryUrls existed read back as a stable empty list
        // instead of undefined, so callers never branch on the field's age.
        return Array.isArray(record.entryUrls) ? record : { ...record, entryUrls: [] };
    };
    const appendStateLog = async (row) => {
        const key = 'stateLog|' + row.at + '|' + row.sourceId + '|' + String(stateLogSeq++).padStart(8, '0');
        await table('source_state_log').put(key, row);
    };
    const pruneObservations = async (at) => {
        const obs = table('source_observations');
        const entries = [...obs.entries()];
        const nowMs = Date.parse(at);
        const remove = new Set();
        for (const [key, value] of entries) {
            if (!isRecord(value) || typeof value.at !== 'string')
                continue;
            const t = Date.parse(value.at);
            if (Number.isFinite(nowMs) && Number.isFinite(t) && nowMs - t > retentionMs)
                remove.add(key);
        }
        const sorted = entries
            .filter(([, value]) => isRecord(value) && typeof value.at === 'string')
            .sort((a, b) => Date.parse(String(a[1].at)) - Date.parse(String(b[1].at)));
        const overflow = entries.length - remove.size - maxObservationRows;
        for (let i = 0; i < overflow && i < sorted.length; i += 1)
            remove.add(sorted[i][0]);
        for (const key of remove)
            await obs.delete(key);
    };
    return {
        async ensureSeeded() {
            await exclusive(async () => {
                const at = now();
                const settings = table('source_settings');
                for (const def of SOURCES) {
                    if (settings.get(def.id) === undefined)
                        await settings.put(def.id, defaultSettings(def, at));
                }
                if (table('source_meta').get(META_KEY) === undefined) {
                    await table('source_meta').put(META_KEY, defaultMeta(at));
                }
            });
        },
        getMeta() {
            return readMeta();
        },
        listSettings() {
            const rows = [];
            for (const [key, value] of table('source_settings').entries()) {
                // Normalise here too, not only in readSettings: the detail view reads
                // through this list, and a row written before entryUrls existed must
                // still present an empty list rather than undefined.
                const normalised = readSettings(String(key));
                if (normalised !== undefined)
                    rows.push(normalised);
                else if (isRecord(value))
                    rows.push(value);
            }
            return rows.sort((a, b) => String(a.sourceId).localeCompare(String(b.sourceId)));
        },
        getSettings(sourceId) {
            return readSettings(sourceId);
        },
        async updateSettings(sourceId, patch) {
            return exclusive(async () => {
                const def = sourceById(sourceId);
                if (def === undefined)
                    throw invalidInput('unknown source: ' + sourceId);
                if (patch.enabled !== undefined && typeof patch.enabled !== 'boolean')
                    throw invalidInput('enabled must be boolean');
                if (patch.budget !== undefined) {
                    if (!Number.isInteger(patch.budget) || patch.budget < 1 || patch.budget > 20) {
                        throw invalidInput('budget must be an integer in 1..20');
                    }
                }
                let entryUrls;
                if (patch.entryUrls !== undefined) {
                    if (!Array.isArray(patch.entryUrls) || patch.entryUrls.some(u => typeof u !== 'string')) {
                        throw invalidInput('entryUrls must be an array of strings');
                    }
                    // Only real http(s) entry points: a scheme-less string would be
                    // resolved later against something arbitrary, and file:/javascript:
                    // must never reach the fetcher.
                    const cleaned = [];
                    for (const raw of patch.entryUrls) {
                        const url = raw.trim();
                        if (url.length === 0)
                            continue;
                        let parsed;
                        try {
                            parsed = new URL(url);
                        }
                        catch {
                            throw invalidInput('entryUrls must be absolute http(s) URLs: ' + url);
                        }
                        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
                            throw invalidInput('entryUrls must be http(s): ' + url);
                        }
                        if (url.length > 500)
                            throw invalidInput('entryUrls entries must be at most 500 characters');
                        if (!cleaned.includes(url))
                            cleaned.push(url);
                    }
                    if (cleaned.length > 20)
                        throw invalidInput('entryUrls holds at most 20 entries');
                    entryUrls = cleaned;
                }
                let roles;
                if (patch.roles !== undefined) {
                    if (!Array.isArray(patch.roles) || patch.roles.some(r => typeof r !== 'string')) {
                        throw invalidInput('roles must be an array of strings');
                    }
                    roles = [...new Set(patch.roles)];
                    for (const role of roles) {
                        if (!def.grantableRoles.includes(role))
                            throw invalidInput('role not grantable for ' + def.id + ': ' + role);
                    }
                }
                const at = now();
                const current = readSettings(sourceId) ?? defaultSettings(def, at);
                const next = {
                    ...current,
                    sourceId,
                    enabled: patch.enabled ?? current.enabled,
                    roles: roles ?? current.roles,
                    budget: patch.budget ?? current.budget,
                    entryUrls: entryUrls ?? current.entryUrls,
                    updatedAt: at,
                };
                await table('source_settings').put(sourceId, next);
                const meta = readMeta();
                const nextMeta = { ...meta, revision: meta.revision + 1, updatedAt: at };
                await table('source_meta').put(META_KEY, nextMeta);
                return { settings: next, revision: nextMeta.revision };
            });
        },
        getProbe(sourceId) {
            const raw = table('source_probes').get(sourceId);
            return isRecord(raw) ? raw : undefined;
        },
        async putProbe(sourceId, result) {
            return exclusive(async () => {
                if (sourceById(sourceId) === undefined)
                    throw invalidInput('unknown source: ' + sourceId);
                const prev = table('source_probes').get(sourceId);
                const log = isRecord(prev) && Array.isArray(prev.log) ? [...prev.log] : [];
                log.unshift(result);
                // Keep the per-entry results: a source-level probe must not erase what
                // each entry page returned, or the list would go blank on every check.
                const entries = isRecord(prev) && isRecord(prev.entries)
                    ? prev.entries
                    : undefined;
                const entriesAt = isRecord(prev) && typeof prev.entriesAt === 'string' ? prev.entriesAt : undefined;
                const next = {
                    sourceId, last: result, log: log.slice(0, MAX_PROBE_LOG),
                    ...(entries === undefined ? {} : { entries }),
                    ...(entriesAt === undefined ? {} : { entriesAt }),
                };
                await table('source_probes').put(sourceId, next);
                return next;
            });
        },
        async putEntryProbes(sourceId, entries, at) {
            return exclusive(async () => {
                if (sourceById(sourceId) === undefined)
                    throw invalidInput('unknown source: ' + sourceId);
                const prev = table('source_probes').get(sourceId);
                // Replace the map wholesale: an address removed from the settings list
                // must not keep a stale row here, or the drawer would show a site that
                // is no longer fetched.
                const next = {
                    sourceId,
                    last: isRecord(prev) && prev.last !== undefined ? prev.last : null,
                    log: isRecord(prev) && Array.isArray(prev.log) ? prev.log.slice(0, MAX_PROBE_LOG) : [],
                    entries,
                    entriesAt: at,
                };
                await table('source_probes').put(sourceId, next);
                return next;
            });
        },
        getState(sourceId) {
            const raw = table('source_state').get(sourceId);
            return isRecord(raw) ? raw : undefined;
        },
        async applyStateEvent(sourceId, event) {
            return exclusive(async () => {
                if (sourceById(sourceId) === undefined)
                    throw invalidInput('unknown source: ' + sourceId);
                const prevRaw = table('source_state').get(sourceId);
                const prev = isRecord(prevRaw) ? prevRaw : createUnknownSourceState(sourceId, event.at);
                const next = reduceSourceState(prev, event);
                if (next === prev)
                    return { state: prev, changed: false };
                await table('source_state').put(sourceId, next);
                if (prev.state !== next.state && next.lastTransition !== null) {
                    const t = next.lastTransition;
                    await appendStateLog({
                        sourceId, at: t.at, from: t.from, to: t.to, by: t.by,
                        ...(t.note === undefined ? {} : { note: t.note }),
                    });
                }
                return { state: next, changed: prev.state !== next.state };
            });
        },
        async recordObservation(delta) {
            return exclusive(async () => {
                if (sourceById(delta.sourceId) === undefined)
                    throw invalidInput('unknown source: ' + delta.sourceId);
                if (delta.outcome !== 'ok' && delta.outcome !== 'fail' && delta.outcome !== 'skip' && delta.outcome !== 'partial') {
                    throw invalidInput('invalid observation outcome: ' + String(delta.outcome));
                }
                const at = delta.at ?? now();
                const key = observationKey(delta.runId, delta.sourceId, delta.role, delta.settingsRevision);
                const obs = table('source_observations');
                const raw = obs.get(key);
                const prev = isRecord(raw)
                    ? raw
                    : {
                        runId: delta.runId, sourceId: delta.sourceId, role: delta.role,
                        settingsRevision: delta.settingsRevision, at, ok: 0, fail: 0, skip: 0, partial: 0,
                        count: 0, calls: 0, msTotal: 0, errorKinds: {}, origin: delta.origin ?? 'gateway',
                    };
                const errorKinds = { ...(prev.errorKinds ?? {}) };
                const errorKind = delta.errorKind ?? (delta.outcome === 'partial' ? 'partial' : delta.outcome === 'fail' ? 'unknown' : undefined);
                if (errorKind !== undefined)
                    errorKinds[errorKind] = (errorKinds[errorKind] ?? 0) + 1;
                const lastError = delta.outcome === 'fail' || delta.outcome === 'partial'
                    ? { kind: errorKind ?? delta.outcome, message: clipMessage(delta.message ?? errorKind ?? delta.outcome), at }
                    : prev.lastError;
                const next = {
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
                };
                await obs.put(key, next);
                await pruneObservations(at);
                return next;
            });
        },
        listObservations(sourceId) {
            const rows = [];
            for (const [, value] of table('source_observations').entries()) {
                if (isRecord(value) && (sourceId === undefined || value.sourceId === sourceId))
                    rows.push(value);
            }
            // Gateway health calculations only need one source and do not depend on
            // order. Avoid sorting the complete history on every successful call.
            return sourceId === undefined ? rows.sort((a, b) => String(a.at).localeCompare(String(b.at))) : rows;
        },
        listStateLog(sourceId, limit = 100) {
            const rows = [];
            for (const [, value] of table('source_state_log').entries()) {
                if (!isRecord(value))
                    continue;
                if (value.sourceId === sourceId)
                    rows.push(value);
            }
            return rows.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, limit);
        },
        async importLegacyRun(input) {
            return exclusive(async () => {
                const meta = readMeta();
                if (meta.legacyImportedRunIds.includes(input.runId))
                    return { imported: 0, skipped: true };
                const at = input.at ?? now();
                const entries = normalizeSourceHealthDocument(input.doc).entries;
                const groups = new Map();
                for (const entry of entries) {
                    if (entry.sourceId === 'unmapped')
                        continue;
                    const list = groups.get(entry.sourceId) ?? [];
                    list.push(entry);
                    groups.set(entry.sourceId, list);
                }
                const obs = table('source_observations');
                let imported = 0;
                for (const [sourceId, list] of groups) {
                    if (sourceById(sourceId) === undefined)
                        continue;
                    const c = countOutcomes(list);
                    const errorKinds = {};
                    let lastError;
                    for (const entry of list) {
                        if (entry.errorKind === undefined)
                            continue;
                        errorKinds[entry.errorKind] = (errorKinds[entry.errorKind] ?? 0) + 1;
                        if (entry.outcome === 'fail' || entry.outcome === 'partial') {
                            lastError = { kind: entry.errorKind, message: clipMessage(entry.message || entry.errorKind), at };
                        }
                    }
                    const row = {
                        runId: input.runId, sourceId, role: 'legacy', settingsRevision: 0, at,
                        ok: c.ok, fail: c.fail, skip: c.skip, partial: c.partial,
                        count: list.reduce((sum, e) => sum + e.count, 0), calls: 0, msTotal: 0,
                        errorKinds, ...(lastError === undefined ? {} : { lastError }), origin: 'legacy',
                    };
                    await obs.put(observationKey(input.runId, sourceId, 'legacy', 0), row);
                    imported += 1;
                }
                const nextMeta = {
                    ...meta,
                    legacyImportedRunIds: [...meta.legacyImportedRunIds, input.runId],
                    updatedAt: at,
                };
                await table('source_meta').put(META_KEY, nextMeta);
                return { imported, skipped: false };
            });
        },
    };
}
