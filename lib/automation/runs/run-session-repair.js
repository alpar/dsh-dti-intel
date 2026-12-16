import { isRecord } from '../../shared/guards.js';
/** DTi presets a run's main session can carry. `cordis`/`ptc` are not run sessions. */
function isDtiPreset(preset) {
    return preset === 'dsh-dti-intel'
        || preset === 'digital-twin-intel'
        || preset.startsWith('dti-');
}
function normalisePath(value) {
    return String(value || '').trim().replace(/\/+$/, '');
}
/** Same directory, tolerating the pre-migration workspace name. */
function sameWorkspace(runPath, sessionCwd) {
    const a = normalisePath(runPath);
    const b = normalisePath(sessionCwd);
    if (a.length === 0 || b.length === 0)
        return true;
    if (a === b)
        return true;
    return a.split('/').pop() === b.split('/').pop();
}
const START_TOLERANCE_MS = 15_000;
/** A migrated workspace can change the cwd; an exact start time still proves identity. */
const EXACT_START_MS = 2_000;
export function planRunSessionRepair(rows, index, liveSessionIds) {
    const byId = new Map(index.map(entry => [entry.id, entry]));
    const patches = new Map();
    for (const row of rows) {
        const key = String(row.runId || '');
        if (key.length === 0)
            continue;
        const status = String(row.status || '');
        // Skipped occurrences never created a session. Their startedAt is the
        // scheduled instant, which makes the row look like a 12-hour run; show the
        // moment the skip was actually recorded instead.
        if (status === 'skipped_overlap') {
            const started = String(row.startedAt || '');
            const finished = String(row.finishedAt || '');
            if (started.length > 0 && finished.length > 0 && started !== finished) {
                patches.set(key, { ...row, startedAt: finished, durationMs: 0 });
            }
            continue;
        }
        const sessionId = String(row.sessionId || '');
        if (sessionId.length > 0 && byId.has(sessionId))
            continue;
        const startedMs = Date.parse(String(row.startedAt || ''));
        let linked;
        if (Number.isFinite(startedMs)) {
            const candidates = index.filter(entry => {
                if (!isDtiPreset(entry.preset))
                    return false;
                const delta = Math.abs(entry.createdAt - startedMs);
                if (delta > START_TOLERANCE_MS)
                    return false;
                // A workspace that moved (the ddi -> dti migration renamed one) is only
                // trusted when the start matches to the second; otherwise require the
                // same directory.
                if (delta <= EXACT_START_MS)
                    return true;
                return sameWorkspace(row.workspacePath, entry.cwd);
            });
            if (candidates.length === 1)
                linked = candidates[0];
        }
        if (linked !== undefined) {
            patches.set(key, { ...row, sessionId: linked.id, sessionMissing: false });
        }
        else if (sessionId.length > 0) {
            // Clearing a pointer is destructive, so it needs proof that the session
            // is really gone: an empty or partial projection cache must never wipe a
            // valid link. Without the on-disk id set we leave the row untouched.
            if (liveSessionIds === undefined || liveSessionIds.has(sessionId))
                continue;
            patches.set(key, { ...row, sessionId: '', sessionIdOriginal: sessionId, sessionMissing: true });
        }
    }
    return patches;
}
/** Apply the plan. Best-effort: one failed write never blocks the rest. */
export async function repairRunSessions(table, index, liveSessionIds) {
    const result = { linked: 0, missing: 0, normalized: 0 };
    if (table === undefined || typeof table.entries !== 'function')
        return result;
    // An empty index means the projection cache is missing or unreadable, not
    // that every session vanished.
    if (index.length === 0)
        return result;
    const rows = [];
    for (const [key, value] of table.entries()) {
        if (!isRecord(value))
            continue;
        rows.push({ ...value, runId: String(value.runId || key) });
    }
    const patches = planRunSessionRepair(rows, index, liveSessionIds);
    for (const [key, row] of patches) {
        if (String(row.sessionId || '').length > 0 && row.sessionMissing !== true)
            result.linked += 1;
        else if (row.sessionMissing === true)
            result.missing += 1;
        else
            result.normalized += 1;
        try {
            await table.put(key, row);
        }
        catch { /* leave the row as it was */ }
    }
    return result;
}
/** Read the cheap session projection cache: id, creation time, cwd, preset. */
export function readSessionIndex(cacheDir, deps) {
    let names;
    try {
        names = deps.readdirSync(cacheDir);
    }
    catch {
        return [];
    }
    const index = [];
    for (const name of names) {
        if (!name.endsWith('.json'))
            continue;
        try {
            const doc = JSON.parse(deps.readFileSync(cacheDir + '/' + name));
            const record = isRecord(doc.record) ? doc.record : undefined;
            const identity = isRecord(record?.identity) ? record.identity : undefined;
            const createdAt = Number(identity?.createdAt);
            if (!Number.isFinite(createdAt))
                continue;
            const rows = isRecord(record?.rows) ? record.rows : {};
            const presetRow = isRecord(rows.agentPreset) ? rows.agentPreset : {};
            index.push({
                id: name.slice(0, -'.json'.length),
                createdAt,
                cwd: String(identity?.cwd || ''),
                preset: String(presetRow.val || ''),
            });
        }
        catch { /* one unreadable projection must not hide the others */ }
    }
    return index;
}
