/**
 * Three-layer run recording for DTI (refactor S5).
 *
 * A run is recorded at three granularities so the page can show a single run
 * row, its per-wave progress, and the per-agent detail inside a wave without
 * re-reading the whole history:
 *
 *   run   : the domain `runs` table, one row per runId
 *   wave  : the `waves` array inside that row, one entry per wave
 *   agent : the `agents` array inside that row, one entry per role/agent
 *
 * The domain table is the single store. There is no JSONL file and no per-run
 * directory: the layers are arrays on the row, so one read yields the whole run.
 * The single-writer rule (only the runner calls these) is what prevents two
 * terminal states for one runId — see the risk register "波次状态写入竞态".
 */
import { invalidInput } from '../errors.js';
const trim = (value) => String(value ?? '').trim();
/** True when the value is a host table (the only accepted record store). */
export function isRunTable(value) {
    return value !== null && typeof value === 'object'
        && typeof value.get === 'function'
        && typeof value.put === 'function';
}
/** The table is the only record store; anything else is a caller bug. */
function requireTable(value) {
    if (!isRunTable(value))
        throw invalidInput('run-record: a runs table is required');
    return value;
}
/** Merge one record into the domain row for a run, keeping its nested layers. */
async function mergeRunRow(table, runId, patch) {
    const previous = table.get(runId) ?? {};
    const next = { ...previous, ...patch, runId };
    await table.put(runId, next);
    return next;
}
/* ── writers ─────────────────────────────────────────────────────────────── */
/** Merge one run-level record into the domain row for a run. */
export async function writeRun(runRoot, record = {}) {
    const table = requireTable(runRoot);
    const source = record && typeof record === 'object' ? record : {};
    const runId = trim(source.runId);
    if (!runId)
        throw invalidInput('run-record: run.runId is required');
    const row = {
        ...source,
        runId,
        taskId: String(source.taskId ?? ''),
        status: String(source.status ?? 'unknown'),
        startedAt: String(source.startedAt ?? ''),
        finishedAt: String(source.finishedAt ?? ''),
        durationMs: Number(source.durationMs ?? 0),
        errorCount: Number(source.errorCount ?? 0),
    };
    await mergeRunRow(table, runId, row);
    return row;
}
/** Append one wave-level record to the run's `waves` array. */
export async function writeWave(runRoot, runId, wave = {}) {
    const table = requireTable(runRoot);
    const id = trim(runId);
    if (!id)
        throw invalidInput('run-record: runId is required');
    const source = wave && typeof wave === 'object' ? wave : {};
    const row = {
        ...source,
        runId: id,
        wave: Number(source.wave ?? 1),
        status: String(source.status ?? 'unknown'),
    };
    const current = table.get(id) ?? {};
    const waves = Array.isArray(current.waves) ? current.waves.slice() : [];
    waves.push(row);
    await table.put(id, { ...current, runId: id, waves });
    return row;
}
/** Append one agent/role-level record to the run's `agents` array. */
export async function writeAgent(runRoot, runId, agent = {}) {
    const table = requireTable(runRoot);
    const id = trim(runId);
    if (!id)
        throw invalidInput('run-record: runId is required');
    const source = agent && typeof agent === 'object' ? agent : {};
    const row = {
        ...source,
        runId: id,
        wave: Number(source.wave ?? 1),
        role: String(source.role ?? source.id ?? ''),
        status: String(source.status ?? 'unknown'),
    };
    const current = table.get(id) ?? {};
    const agents = Array.isArray(current.agents) ? current.agents.slice() : [];
    agents.push(row);
    await table.put(id, { ...current, runId: id, agents });
    return row;
}
