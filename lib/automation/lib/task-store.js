/**
 * DTI task store.
 *
 * The task table is **host-owned data**, exactly as in CapGen: it lives in the
 * `dti_automation` storage domain (`~/.dsh/storages/dti_automation.json`), not
 * in a file the plugin picks. Two reasons, both learned the hard way:
 *
 *   1. A task table under a directory of our own meant the table sat outside
 *      every task workspace, so a run that touched it hit the sandbox boundary
 *      and was denied — and an unattended run may not ask for an escalation.
 *   2. The host owns durability for its domains (atomic writes, single-writer
 *      serialization). Re-implementing that over a loose JSON file was our own
 *      bug surface, and one interrupted write could lose the whole table.
 *
 * Durability rules that still apply here:
 *   - one serialize chain so create/patch/copy cannot interleave writes
 *   - clamp stored limits on read; one stale row never breaks the whole table
 *   - unknown fields pass through untouched, so a forward-compatible edit by a
 *     newer version is not silently dropped
 *
 * A `tasks.json` written by an older build is read **once** and imported, so an
 * upgrade keeps its tasks. Nothing writes that file afterwards.
 */
import { readFile } from 'node:fs/promises';
import { CATEGORIES, ORIGINS, STATES, LIMIT_DEFAULTS, LIMIT_BOUNDS, clamp, resolveTask } from './task-model.js';
import { rewriteNamespaceText, stripBuiltinPrefix } from './namespace-migration.js';
import { invalidInput } from './errors.js';
const SCHEMA_VERSION = 1;
const MIGRATIONS = new Map([
    // 0 → 1: rows written before the version field existed. Nothing to move; the
    // stamp matters because a later shape change needs a known baseline.
    [0, row => row],
]);
/** Bring one row up to {@link SCHEMA_VERSION}; unknown versions stay untouched. */
function migrateRow(row) {
    const raw = Number(row.schemaVersion);
    let version = Number.isFinite(raw) && raw >= 0 ? raw : 0;
    let out = row;
    while (version < SCHEMA_VERSION) {
        const step = MIGRATIONS.get(version);
        if (step === undefined)
            break;
        out = { ...step(out), schemaVersion: version + 1 };
        version += 1;
    }
    return out;
}
function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function clone(value) {
    return JSON.parse(JSON.stringify(value));
}
/** CapGen parity: clamp stored ints on read instead of rejecting the record. */
function repairTask(row) {
    const task = migrateRow(isRecord(row) ? clone(row) : {});
    if (!ORIGINS.includes(String(task.origin)))
        task.origin = 'custom';
    if (!STATES.includes(String(task.state)))
        task.state = 'active';
    if (!CATEGORIES.includes(String(task.category)) && isRecord(task.custom)) {
        const customCategory = task.custom.category;
        if (typeof customCategory === 'string' && CATEGORIES.includes(customCategory))
            task.category = customCategory;
    }
    const repairLimits = (block) => {
        if (!isRecord(block))
            return undefined;
        for (const key of Object.keys(LIMIT_DEFAULTS)) {
            const [min, max] = LIMIT_BOUNDS[key];
            block[key] = clamp(block[key], min, max, LIMIT_DEFAULTS[key]);
        }
        return block;
    };
    if (isRecord(task.limits))
        task.limits = repairLimits(task.limits);
    if (isRecord(task.custom) && isRecord(task.custom.limits))
        task.custom.limits = repairLimits(task.custom.limits);
    if (isRecord(task.overrides) && isRecord(task.overrides.limits))
        task.overrides.limits = repairLimits(task.overrides.limits);
    // Every row is stamped, so a future migration knows its baseline.
    task.schemaVersion = SCHEMA_VERSION;
    return task;
}
export function createTaskStore(options) {
    const tableOf = options.table;
    const ready = options.ready;
    const legacyFile = options.legacyFile === undefined ? '' : String(options.legacyFile);
    const now = typeof options?.now === 'function' ? options.now : () => Date.now();
    let chain = Promise.resolve();
    let cache;
    let loaded = false;
    /**
     * Load the table from the host, importing an older build's file once.
     *
     * The import is a repair pass over rows the host never validated, so it runs
     * through the same `repairTask` as a live read; a row that cannot be keyed is
     * dropped rather than failing the whole table.
     */
    async function load() {
        if (loaded)
            return cache;
        loaded = true;
        if (typeof ready === 'function')
            await ready();
        const rows = new Map();
        for (const [, value] of tableOf().entries()) {
            const task = repairTask(value);
            if (task.id)
                rows.set(String(task.id), task);
        }
        cache = rows;
        return cache;
    }
    /** Write one row through the host; the domain owns durability. */
    async function flushRow(task) {
        await tableOf().put(String(task.id), task);
    }
    /** Mutating operations serialize through one chain; reads see the settled table. */
    function serialize(run) {
        const result = chain.then(run, run);
        chain = result.catch(() => undefined);
        return result;
    }
    async function list() {
        const rows = await load();
        return [...rows.values()].sort((a, b) => {
            const at = String(a.createdAt ?? '');
            const bt = String(b.createdAt ?? '');
            return at < bt ? -1 : at > bt ? 1 : String(a.id).localeCompare(String(b.id));
        });
    }
    async function get(id) {
        const rows = await load();
        return rows.get(String(id));
    }
    async function put(input) {
        return serialize(async () => {
            const rows = await load();
            const task = repairTask(input);
            if (!task.id)
                throw invalidInput('task id is required');
            if (!task.createdAt)
                task.createdAt = new Date(now()).toISOString();
            task.updatedAt = new Date(now()).toISOString();
            rows.set(String(task.id), task);
            await flushRow(task);
            return clone(task);
        });
    }
    async function patch(id, patcher) {
        return serialize(async () => {
            const rows = await load();
            // Read the live row, not the cached one. The page and the scheduler each
            // hold a store over the same host table; basing the write on a stale
            // cached row silently rolled back whatever the other instance wrote.
            const live = tableOf().get(String(id));
            const current = live !== undefined ? repairTask(live) : rows.get(String(id));
            if (current === undefined)
                return undefined;
            const next = repairTask(patcher(clone(current)));
            next.id = String(id);
            next.updatedAt = new Date(now()).toISOString();
            rows.set(String(id), next);
            await flushRow(next);
            return clone(next);
        });
    }
    async function remove(id) {
        return serialize(async () => {
            const rows = await load();
            const existed = rows.delete(String(id));
            if (existed)
                await tableOf().delete(String(id));
            return existed;
        });
    }
    /**
     * Import an older build's `tasks.json` into this table.
     *
     * Idempotent: a row already present is left alone, so running it twice cannot
     * clobber an edit made after the first import. Every imported row is written
     * immediately, so a crash mid-import resumes rather than restarting.
     * @returns the number of rows written.
     */
    async function importLegacy() {
        if (legacyFile.length === 0)
            return 0;
        let parsed;
        try {
            parsed = JSON.parse(await readFile(legacyFile, 'utf8'));
        }
        catch (error) {
            const code = isRecord(error) ? error.code : undefined;
            if (code === 'ENOENT')
                return 0;
            throw error;
        }
        const imported = isRecord(parsed) && Array.isArray(parsed.tasks) ? parsed.tasks : [];
        const rows = await load();
        let written = 0;
        for (const raw of imported) {
            const task = repairTask(raw);
            if (!task.id)
                continue;
            // 命名空间回退：旧 tasks.json 里的 id 仍带 `ddi_` 前缀，导入时一并改成
            // `dti_`。否则同一任务会在表里占两个键（迁移来的新键 + 原样导入的旧键）。
            const id = stripBuiltinPrefix(rewriteNamespaceText(String(task.id)));
            task.id = id;
            if (rows.has(id))
                continue;
            rows.set(id, task);
            await flushRow(task);
            written += 1;
        }
        return written;
    }
    /** Resolve a stored row against a builtin definition into the page shape. */
    function resolvedFor(row, definition, settings) {
        return resolveTask(row, definition, settings);
    }
    return { list, get, put, patch, remove, importLegacy, resolvedFor, get file() { return legacyFile; } };
}
