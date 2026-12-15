/**
 * DTI task service (refactor S7a).
 *
 * Owns the DTI task table directly: CRUD, state transitions, prompt assembly
 * and serialized writes. Since S7 the host `schedule` service is no longer
 * consulted — no carrier is created, edited, listed or run from here.
 *
 * Execution seams:
 *   - `scheduler.js` scans the stored rows and reads their top-level `trigger`
 *     (kept in sync with the effective trigger on every create/edit).
 *   - `run(id)` delegates to an injected `runTask(task)` callback, so the
 *     service stays free of DSH imports and testable with plain functions.
 *
 * Legacy `carrierId` values remain readable on old rows, but are never written
 * or dereferenced by this module anymore.
 */
import { buildRunPrompt } from './prompt-builder.js';
import { publishedReports } from './session-runner-support.js';
import { getRuntimeConfig } from '../../config/index.js';
import { DtiError } from './errors.js';
import { STATES, LIMIT_DEFAULTS, defaultCustomConfig, normalizeTrigger, validateWire, resolveTask, buildStoredPatch, copyAsMine, isDeepEqual, } from './task-model.js';
export const TASK_PREFIX = '[DTI] ';
function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function clone(value) {
    return JSON.parse(JSON.stringify(value));
}
/** Strip the DTI prefix for display, without mutating the stored title. */
export function displayTitle(carrier) {
    const raw = String(carrier?.title ?? '');
    return raw.startsWith(TASK_PREFIX) ? raw.slice(TASK_PREFIX.length) : raw;
}
export function createTaskService(options) {
    const store = options.store;
    const definitions = options.definitions instanceof Map ? options.definitions : new Map();
    const now = typeof options.now === 'function' ? options.now : () => Date.now();
    const settings = isRecord(options.settings) ? options.settings : {};
    const profileName = String(options.profileName ?? 'desktop');
    const runTask = typeof options.runTask === 'function' ? options.runTask : undefined;
    function fail(code, message) {
        throw new DtiError(code, message);
    }
    function definitionFor(id) {
        return definitions.get(String(id));
    }
    /** Attach pass-through row extras that the prompt builder understands. */
    function withRowExtras(resolved, row) {
        if (row?.context !== undefined)
            resolved.context = String(row.context);
        if (row?.templateVersion !== undefined)
            resolved.templateVersion = Number(row.templateVersion);
        return resolved;
    }
    /** Compose the layered prompt from a resolved task; one builder, every surface. */
    async function promptFor(resolved, runId) {
        const workspaceRoot = typeof options.workspacePathFor === 'function'
            ? String(await options.workspacePathFor(resolved) || '')
            : '';
        return buildRunPrompt({
            workspaceRoot,
            id: resolved.id,
            title: TASK_PREFIX + resolved.title,
            description: resolved.description,
            instruction: resolved.instruction,
            workspace: resolved.workspace || '',
            workspaceTitle: resolved.workspaceTitle || '',
            mode: resolved.mode || 'dsh-dti-intel',
            category: resolved.category,
            context: resolved.context,
            output: resolved.output,
            templateVersion: resolved.templateVersion,
            runId: runId || resolved.id,
            occurrence: runId || resolved.id,
            trigger: 'scheduled',
            cadence: resolved.trigger.cadence,
            profileName,
            now: now(),
            timeZone: resolved.trigger.timeZone,
            timeoutMinutes: (resolved.effectiveLimits ?? LIMIT_DEFAULTS).runTimeoutMinutes,
            idleMinutes: (resolved.effectiveLimits ?? LIMIT_DEFAULTS).idleTimeoutMinutes,
            pushEnabled: getRuntimeConfig().pushEnabled,
            feishuEnabled: resolved.notifications?.feishu === true,
            // The preview runs against a workspace, so the issue number it shows is
            // counted from the reports that workspace already holds. When the caller
            // cannot name a workspace the count starts at 1, which is what a fresh
            // task would print.
            published: await publishedReports(workspaceRoot),
            // The preview must equal what a run gets: the delivery command names the
            // schedule, and a preview that omitted it read differently from the run.
            schedule: resolved.trigger,
        });
    }
    /** Every stored task, resolved against its builtin definition when it has one. */
    async function list() {
        const rows = await store.list();
        // A dormant builtin is a template definition, not a task. Callers must see
        // it in the template catalog, never in the task list.
        return rows.filter(row => row.state !== 'dormant')
            .map(row => withRowExtras(store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings), row));
    }
    /** Read the definition's shipped version, if the loader attached one. */
    function definitionVersionOf(definition) {
        const value = isRecord(definition) ? definition.version : undefined;
        return Number.isFinite(Number(value)) ? Number(value) : 1;
    }
    /**
     * Materialise one dormant record per builtin definition. Idempotent: an
     * existing row in any state is left alone, so activation and user edits
     * survive. This is what lets the catalog be a slice of the task table
     * instead of a second data source.
     */
    /**
     * Drop the overrides a definition revision has made redundant.
     *
     * An older build copied the whole definition into `overrides` on first save,
     * so every field shadowed it and a shipped fix never reached the task. A
     * field that still equals the current definition carries no user intent, so
     * removing it lets the task follow the definition again. This is CapGen's
     * `migrateBuiltinRecord`, kept at the same seam.
     */
    function pruneStaleOverrides(overrides, baseline) {
        const next = {};
        for (const [key, value] of Object.entries(overrides)) {
            // Compare against the definition as the task would resolve without any
            // overrides: that baseline already normalizes the trigger and fills the
            // default limits, so a semantically identical value is not mistaken for
            // a user edit. `context` is plugin-owned either way — the UI never edits
            // it, so a stored copy is always a stale scaffold.
            if (key === 'context')
                continue;
            // A workspace is a real decision even when it equals the default: CapGen
            // keeps it for the same reason. Dropping it here sent the task back to the
            // profile default and wrote its reports into the wrong directory.
            if (key === 'workspace' || key === 'workspaceTitle') {
                next[key] = value;
                continue;
            }
            if (isDeepEqual(value, baseline[key]))
                continue;
            next[key] = value;
        }
        return next;
    }
    async function ensureDormant() {
        const rows = await store.list();
        const have = new Set(rows
            .filter(row => row.origin === 'builtin' && row.sourceBuiltinId !== undefined)
            .map(row => String(row.sourceBuiltinId)));
        const stamp = new Date(now()).toISOString();
        for (const id of definitions.keys()) {
            if (have.has(String(id)))
                continue;
            await store.put({
                id: `builtin_${id}`,
                origin: 'builtin',
                sourceBuiltinId: id,
                state: 'dormant',
                overrides: {},
                ownSchedule: true,
                definitionVersion: definitionVersionOf(definitionFor(id)),
                createdAt: stamp,
                updatedAt: stamp,
            });
        }
        // Bring existing rows up to the shipped revision. Rows without a stored
        // version predate the field, so they migrate on first read.
        for (const row of rows) {
            const id = row.sourceBuiltinId === undefined ? undefined : String(row.sourceBuiltinId);
            if (row.origin !== 'builtin' || id === undefined)
                continue;
            const definition = definitionFor(id);
            if (definition === undefined)
                continue;
            const shipped = definitionVersionOf(definition);
            const stored = Number(row.definitionVersion);
            if (Number.isFinite(stored) && stored >= shipped)
                continue;
            const baseline = store.resolvedFor({ ...row, overrides: {} }, definition, settings);
            const overrides = isRecord(row.overrides) ? pruneStaleOverrides(row.overrides, baseline) : {};
            await store.patch(String(row.id), current => ({
                ...current,
                ...(Object.keys(overrides).length > 0 ? { overrides } : { overrides: undefined }),
                definitionVersion: shipped,
                updatedAt: stamp,
            }));
        }
    }
    /** Dormant builtin rows resolved against their definition, in catalog order. */
    async function listTemplates() {
        await ensureDormant();
        const rows = await store.list();
        const order = [...definitions.keys()].map(String);
        const rank = (value) => {
            const at = order.indexOf(String(value));
            return at === -1 ? order.length : at;
        };
        return rows
            .filter(row => row.origin === 'builtin' && row.state === 'dormant' && row.sourceBuiltinId !== undefined)
            .map(row => withRowExtras(store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings), row))
            .sort((a, b) => rank(a.sourceBuiltinId) - rank(b.sourceBuiltinId));
    }
    async function get(id) {
        const row = await store.get(String(id));
        if (row === undefined)
            return undefined;
        return withRowExtras(store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings), row);
    }
    /** Create a task in the local table. `wire` is the user-editable wire shape. */
    async function create(wire) {
        const issues = validateWire(wire);
        if (Object.keys(issues).length > 0)
            fail('INVALID_INPUT', JSON.stringify(issues));
        // Same field whitelist the patch path uses: spreading the raw wire let any
        // unknown key into the stored record, where it sat invisible until a later
        // rename made it active.
        const allowed = buildStoredPatch(wire, 'custom', settings);
        const cfg = {
            ...defaultCustomConfig(settings),
            ...(allowed.custom ?? {}),
            origin: 'custom',
            state: 'active',
        };
        cfg.trigger = normalizeTrigger(cfg.trigger);
        const id = `dti_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
        const stored = await store.put({
            id, origin: 'custom', state: 'active', category: cfg.category,
            custom: cfg,
            // Top-level mirror: the scheduler reads this field, and resolveTask keeps
            // custom.trigger as the source of truth for the page/prompt.
            trigger: cfg.trigger,
            ownSchedule: true,
        });
        return store.resolvedFor(stored, null, settings);
    }
    /** Enable a builtin template: dormant -> active, no new custom record. */
    async function enableTemplate(builtinId) {
        const definition = definitionFor(builtinId);
        if (definition === undefined)
            fail('NOT_FOUND', 'template not found: ' + builtinId);
        const existing = (await store.list()).find(row => row.sourceBuiltinId === builtinId && row.origin === 'builtin');
        if (existing !== undefined) {
            const next = await store.patch(existing.id, row => ({ ...row, state: 'active' }));
            return store.resolvedFor(next, definition, settings);
        }
        const id = `builtin_${builtinId}`;
        const resolved = resolveTask({
            id, origin: 'builtin', sourceBuiltinId: builtinId, state: 'active',
        }, definition, settings);
        const stored = await store.put({
            id, origin: 'builtin', sourceBuiltinId: builtinId, state: 'active',
            category: resolved.category, overrides: {},
            trigger: normalizeTrigger(definition.trigger),
            ownSchedule: true,
            // Stamp the shipped revision at creation. Without it the row reads as
            // "older build", and the next `ensureDormant()` pass prunes the overrides
            // the user just set while adding the template — the task then shows the
            // template's defaults instead of the edited values.
            definitionVersion: definitionVersionOf(definition),
        });
        return store.resolvedFor(stored, definition, settings);
    }
    /** Copy a builtin into an editable custom task (paused, suffixed title). */
    async function copy(id) {
        const row = await store.get(String(id));
        if (row === undefined)
            fail('NOT_FOUND', 'task not found: ' + id);
        const resolved = store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings);
        if (resolved.origin !== 'builtin')
            fail('INVALID_ORIGIN', 'only builtin tasks can be copied');
        const newId = `dti_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
        const copyModel = copyAsMine(resolved, newId);
        copyModel.trigger = clone(copyModel.custom.trigger);
        copyModel.ownSchedule = true;
        copyModel.category = resolved.category;
        const stored = await store.put(copyModel);
        return store.resolvedFor(stored, null, settings);
    }
    /** Patch a task: validate wire, write the stored patch, keep trigger mirrored. */
    async function patch(id, wire) {
        const row = await store.get(String(id));
        if (row === undefined)
            fail('NOT_FOUND', 'task not found: ' + id);
        const resolved = store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings);
        const merged = Object.assign({}, resolved, wire);
        const issues = validateWire(merged);
        if (Object.keys(issues).length > 0)
            fail('INVALID_INPUT', JSON.stringify(issues));
        const patchBlock = buildStoredPatch(wire, resolved.origin, settings, resolved);
        const wireProps = Object(wire);
        const nextRow = await store.patch(String(id), current => {
            const out = { ...current };
            if (patchBlock.overrides) {
                const currentOverrides = isRecord(current.overrides) ? current.overrides : {};
                out.overrides = { ...currentOverrides, ...patchBlock.overrides };
            }
            if (patchBlock.custom) {
                const currentCustom = isRecord(current.custom) ? current.custom : {};
                out.custom = { ...currentCustom, ...patchBlock.custom };
            }
            if (wireProps.category !== undefined)
                out.category = wireProps.category;
            if (wireProps.trigger !== undefined)
                out.trigger = normalizeTrigger(wireProps.trigger);
            return out;
        });
        return store.resolvedFor(nextRow, definitionFor(nextRow.sourceBuiltinId), settings);
    }
    async function setState(id, state) {
        if (typeof state !== 'string' || !STATES.includes(state))
            fail('INVALID_INPUT', 'unknown state: ' + state);
        const row = await store.get(String(id));
        if (row === undefined)
            fail('NOT_FOUND', 'task not found: ' + id);
        const next = await store.patch(String(id), current => ({ ...current, state }));
        return store.resolvedFor(next, definitionFor(next?.sourceBuiltinId), settings);
    }
    /**
     * Drop the overrides a definition revision has made redundant, keeping every
     * field the user actually changed.
     *
     * Syncing used to keep only the workspace, so one click silently discarded a
     * rewritten title or order. CapGen's `migrateBuiltinRecord` is the reference:
     * an override that still equals the shipped definition carries no user
     * intent and is dropped so the definition can flow through again, while a
     * real edit stays. The workspace is always kept, even when it equals the
     * default, because picking it was a decision.
     */
    function resetOverrides(row, definition) {
        const current = isRecord(row.overrides) ? row.overrides : {};
        const baseline = store.resolvedFor({ ...row, overrides: {} }, definition, settings);
        // `pruneStaleOverrides` already keeps the workspace choice, so this is the
        // same rule the revision migration applies — one definition of "real edit".
        return pruneStaleOverrides(current, baseline);
    }
    async function syncTemplate(id) {
        const row = await store.get(String(id));
        if (row === undefined)
            fail('NOT_FOUND', 'task not found: ' + id);
        const definition = definitionFor(row.sourceBuiltinId);
        const resolved = store.resolvedFor(row, definition, settings);
        if (resolved.origin !== 'builtin')
            fail('INVALID_ORIGIN', 'only builtin tasks can sync a template');
        const next = await store.patch(String(id), current => {
            const kept = resetOverrides(current, definition);
            return { ...current, ...(Object.keys(kept).length > 0 ? { overrides: kept } : { overrides: undefined }) };
        });
        return store.resolvedFor(next, definitionFor(next?.sourceBuiltinId), settings);
    }
    async function hibernate(id) {
        const row = await store.get(String(id));
        if (row === undefined)
            fail('NOT_FOUND', 'task not found: ' + id);
        const resolved = store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings);
        if (resolved.origin !== 'builtin')
            fail('INVALID_ORIGIN', 'only builtin tasks can hibernate');
        // Hibernate means "back to the shipped template", so the edits go — but the
        // workspace choice survives, exactly as it does on sync.
        const next = await store.patch(String(id), current => {
            const currentOverrides = isRecord(current.overrides) ? current.overrides : {};
            const kept = {};
            for (const key of ['workspace', 'workspaceTitle']) {
                if (currentOverrides[key] !== undefined)
                    kept[key] = currentOverrides[key];
            }
            return { ...current, state: 'dormant', ...(Object.keys(kept).length > 0 ? { overrides: kept } : { overrides: undefined }) };
        });
        return store.resolvedFor(next, definitionFor(next?.sourceBuiltinId), settings);
    }
    async function remove(id) {
        const row = await store.get(String(id));
        if (row === undefined)
            fail('NOT_FOUND', 'task not found: ' + id);
        const resolved = store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings);
        if (resolved.origin === 'builtin')
            fail('INVALID_ORIGIN', 'builtin tasks cannot be deleted; hibernate instead');
        await store.remove(String(id));
        return true;
    }
    async function run(id) {
        const task = await get(id);
        if (task === undefined)
            fail('NOT_FOUND', 'task not found: ' + id);
        if (typeof runTask !== 'function')
            fail('UPSTREAM', 'runner unavailable');
        return runTask(task);
    }
    return {
        list, listTemplates, get, create, enableTemplate, copy, patch, setState, syncTemplate, hibernate, remove, run,
        promptFor, carrierPrefix: TASK_PREFIX,
    };
}
