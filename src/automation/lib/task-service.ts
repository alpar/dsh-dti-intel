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
import { buildRunPrompt } from './prompt-builder.js'
import { publishedReports } from './session-runner-support.js'
import { getRuntimeConfig } from '../../config/index.js'
import { DtiError } from './errors.js'
import {
  STATES, LIMIT_DEFAULTS,
  defaultCustomConfig, normalizeTrigger, validateWire,
  resolveTask, buildStoredPatch, copyAsMine,
  isDeepEqual,
} from './task-model.js'
import type {
  DefaultCustomConfig, ResolvedTask, TaskSettings, TaskTrigger,
} from './task-model.js'
import type { TaskRow, TaskStore } from './task-store.js'

export const TASK_PREFIX = '[DTI] '

/** Options accepted by the task service; the store is the only hard dependency. */
export interface TaskServiceOptions {
  store: TaskStore
  definitions?: Map<string, unknown> | unknown
  now?: () => number
  settings?: unknown
  profileName?: unknown
  runTask?: (task: ResolvedTask) => unknown | Promise<unknown>
  /**
   * Resolve the workspace path a task runs in.
   *
   * The prompt preview must show what a run would actually receive, and a run's
   * paths are rewritten onto its workspace. Without this the preview kept the
   * retired fixed root while the live run pointed at a workspace — the two
   * disagreed, and the preview was the one a user read.
   */
  workspacePathFor?: (task: ResolvedTask) => Promise<string> | string
}

/** The service surface returned to tools and page handlers. */
export interface TaskService {
  list(): Promise<ResolvedTask[]>
  /** Dormant builtin rows resolved for the template catalog. Seeds them first. */
  listTemplates(): Promise<ResolvedTask[]>
  get(id: unknown): Promise<ResolvedTask | undefined>
  create(wire: unknown): Promise<ResolvedTask>
  enableTemplate(builtinId: unknown): Promise<ResolvedTask>
  copy(id: unknown): Promise<ResolvedTask>
  patch(id: unknown, wire: unknown): Promise<ResolvedTask>
  setState(id: unknown, state: unknown): Promise<ResolvedTask>
  syncTemplate(id: unknown): Promise<ResolvedTask>
  hibernate(id: unknown): Promise<ResolvedTask>
  remove(id: unknown): Promise<boolean>
  run(id: unknown): Promise<unknown>
  promptFor(resolved: ResolvedTask, runId?: string): Promise<string>
  carrierPrefix: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

/** Strip the DTI prefix for display, without mutating the stored title. */
export function displayTitle(carrier: unknown): string {
  const raw = String((carrier as { title?: unknown } | null | undefined)?.title ?? '')
  return raw.startsWith(TASK_PREFIX) ? raw.slice(TASK_PREFIX.length) : raw
}

export function createTaskService(options: TaskServiceOptions): TaskService {
  const store = options.store
  const definitions: Map<string, unknown> = options.definitions instanceof Map ? options.definitions : new Map()
  const now = typeof options.now === 'function' ? options.now : () => Date.now()
  const settings: TaskSettings = isRecord(options.settings) ? options.settings : {}
  const profileName = String(options.profileName ?? 'desktop')
  const runTask = typeof options.runTask === 'function' ? options.runTask : undefined

  function fail(code: string, message: string): never {
    throw new DtiError(code, message)
  }

  function definitionFor(id: unknown): unknown {
    return definitions.get(String(id))
  }

  /** Attach pass-through row extras that the prompt builder understands. */
  function withRowExtras(resolved: ResolvedTask, row: TaskRow | undefined): ResolvedTask {
    if (row?.context !== undefined) resolved.context = String(row.context)
    if (row?.templateVersion !== undefined) resolved.templateVersion = Number(row.templateVersion)
    return resolved
  }

  /** Compose the layered prompt from a resolved task; one builder, every surface. */
  async function promptFor(resolved: ResolvedTask, runId?: string): Promise<string> {
    const workspaceRoot = typeof options.workspacePathFor === 'function'
      ? String(await options.workspacePathFor(resolved) || '')
      : ''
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
    })
  }

  /** Every stored task, resolved against its builtin definition when it has one. */
  async function list(): Promise<ResolvedTask[]> {
    const rows = await store.list()
    // A dormant builtin is a template definition, not a task. Callers must see
    // it in the template catalog, never in the task list.
    return rows.filter(row => row.state !== 'dormant')
      .map(row => withRowExtras(store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings), row))
  }

  /** Read the definition's shipped version, if the loader attached one. */
  function definitionVersionOf(definition: unknown): number {
    const value = isRecord(definition) ? definition.version : undefined
    return Number.isFinite(Number(value)) ? Number(value) : 1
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
  function pruneStaleOverrides(
    overrides: Record<string, unknown>,
    baseline: Record<string, unknown>,
  ): Record<string, unknown> {
    const next: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(overrides)) {
      // Compare against the definition as the task would resolve without any
      // overrides: that baseline already normalizes the trigger and fills the
      // default limits, so a semantically identical value is not mistaken for
      // a user edit. `context` is plugin-owned either way — the UI never edits
      // it, so a stored copy is always a stale scaffold.
      if (key === 'context') continue
      // A workspace is a real decision even when it equals the default: CapGen
      // keeps it for the same reason. Dropping it here sent the task back to the
      // profile default and wrote its reports into the wrong directory.
      if (key === 'workspace' || key === 'workspaceTitle') { next[key] = value; continue }
      if (isDeepEqual(value, baseline[key])) continue
      next[key] = value
    }
    return next
  }

  async function ensureDormant(): Promise<void> {
    const rows = await store.list()
    const have = new Set(rows
      .filter(row => row.origin === 'builtin' && row.sourceBuiltinId !== undefined)
      .map(row => String(row.sourceBuiltinId)))
    const stamp = new Date(now()).toISOString()
    for (const id of definitions.keys()) {
      if (have.has(String(id))) continue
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
      })
    }
    // Bring existing rows up to the shipped revision. Rows without a stored
    // version predate the field, so they migrate on first read.
    for (const row of rows) {
      const id = row.sourceBuiltinId === undefined ? undefined : String(row.sourceBuiltinId)
      if (row.origin !== 'builtin' || id === undefined) continue
      const definition = definitionFor(id)
      if (definition === undefined) continue
      const shipped = definitionVersionOf(definition)
      const stored = Number(row.definitionVersion)
      if (Number.isFinite(stored) && stored >= shipped) continue
      const baseline = store.resolvedFor({ ...row, overrides: {} }, definition, settings) as unknown as Record<string, unknown>
      const overrides = isRecord(row.overrides) ? pruneStaleOverrides(row.overrides, baseline) : {}
      await store.patch(String(row.id), current => ({
        ...current,
        ...(Object.keys(overrides).length > 0 ? { overrides } : { overrides: undefined }),
        definitionVersion: shipped,
        updatedAt: stamp,
      }))
    }
  }

  /** Dormant builtin rows resolved against their definition, in catalog order. */
  async function listTemplates(): Promise<ResolvedTask[]> {
    await ensureDormant()
    const rows = await store.list()
    const order = [...definitions.keys()].map(String)
    const rank = (value: unknown): number => {
      const at = order.indexOf(String(value))
      return at === -1 ? order.length : at
    }
    return rows
      .filter(row => row.origin === 'builtin' && row.state === 'dormant' && row.sourceBuiltinId !== undefined)
      .map(row => withRowExtras(store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings), row))
      .sort((a, b) => rank(a.sourceBuiltinId) - rank(b.sourceBuiltinId))
  }

  async function get(id: unknown): Promise<ResolvedTask | undefined> {
    const row = await store.get(String(id))
    if (row === undefined) return undefined
    return withRowExtras(store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings), row)
  }

  /** Create a task in the local table. `wire` is the user-editable wire shape. */
  async function create(wire: unknown): Promise<ResolvedTask> {
    const issues = validateWire(wire)
    if (Object.keys(issues).length > 0) fail('INVALID_INPUT', JSON.stringify(issues))
    // Same field whitelist the patch path uses: spreading the raw wire let any
    // unknown key into the stored record, where it sat invisible until a later
    // rename made it active.
    const allowed = buildStoredPatch(wire, 'custom', settings)
    const cfg: DefaultCustomConfig & Record<string, unknown> = {
      ...defaultCustomConfig(settings),
      ...(allowed.custom ?? {}),
      origin: 'custom',
      state: 'active',
    }
    cfg.trigger = normalizeTrigger(cfg.trigger)
    const id = `dti_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
    const stored = await store.put({
      id, origin: 'custom', state: 'active', category: cfg.category,
      custom: cfg,
      // Top-level mirror: the scheduler reads this field, and resolveTask keeps
      // custom.trigger as the source of truth for the page/prompt.
      trigger: cfg.trigger,
      ownSchedule: true,
    })
    return store.resolvedFor(stored, null, settings)
  }

  /** Enable a builtin template: dormant -> active, no new custom record. */
  async function enableTemplate(builtinId: unknown): Promise<ResolvedTask> {
    const definition = definitionFor(builtinId)
    if (definition === undefined) fail('NOT_FOUND', 'template not found: ' + builtinId)
    const existing = (await store.list()).find(row => row.sourceBuiltinId === builtinId && row.origin === 'builtin')
    if (existing !== undefined) {
      const next = await store.patch(existing.id, row => ({ ...row, state: 'active' }))
      return store.resolvedFor(next, definition, settings)
    }
    const id = `builtin_${builtinId}`
    const resolved = resolveTask({
      id, origin: 'builtin', sourceBuiltinId: builtinId, state: 'active',
    }, definition, settings)
    const stored = await store.put({
      id, origin: 'builtin', sourceBuiltinId: builtinId, state: 'active',
      category: resolved.category, overrides: {},
      trigger: normalizeTrigger((definition as { trigger?: unknown }).trigger),
      ownSchedule: true,
      // Stamp the shipped revision at creation. Without it the row reads as
      // "older build", and the next `ensureDormant()` pass prunes the overrides
      // the user just set while adding the template — the task then shows the
      // template's defaults instead of the edited values.
      definitionVersion: definitionVersionOf(definition),
    })
    return store.resolvedFor(stored, definition, settings)
  }

  /** Copy a builtin into an editable custom task (paused, suffixed title). */
  async function copy(id: unknown): Promise<ResolvedTask> {
    const row = await store.get(String(id))
    if (row === undefined) fail('NOT_FOUND', 'task not found: ' + id)
    const resolved = store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings)
    if (resolved.origin !== 'builtin') fail('INVALID_ORIGIN', 'only builtin tasks can be copied')
    const newId = `dti_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
    const copyModel = copyAsMine(resolved, newId)
    copyModel.trigger = clone(copyModel.custom.trigger) as TaskTrigger
    copyModel.ownSchedule = true
    copyModel.category = resolved.category
    const stored = await store.put(copyModel)
    return store.resolvedFor(stored, null, settings)
  }

  /** Patch a task: validate wire, write the stored patch, keep trigger mirrored. */
  async function patch(id: unknown, wire: unknown): Promise<ResolvedTask> {
    const row = await store.get(String(id))
    if (row === undefined) fail('NOT_FOUND', 'task not found: ' + id)
    const resolved = store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings)
    const merged = Object.assign({}, resolved as unknown as Record<string, unknown>, wire) as Record<string, unknown>
    const issues = validateWire(merged)
    if (Object.keys(issues).length > 0) fail('INVALID_INPUT', JSON.stringify(issues))
    const patchBlock = buildStoredPatch(wire, resolved.origin, settings, resolved)
    const wireProps = Object(wire) as Record<string, unknown>
    const nextRow = await store.patch(String(id), current => {
      const out: TaskRow = { ...current }
      if (patchBlock.overrides) {
        const currentOverrides = isRecord(current.overrides) ? current.overrides : {}
        out.overrides = { ...currentOverrides, ...patchBlock.overrides }
      }
      if (patchBlock.custom) {
        const currentCustom = isRecord(current.custom) ? current.custom : {}
        out.custom = { ...currentCustom, ...patchBlock.custom }
      }
      if (wireProps.category !== undefined) out.category = wireProps.category
      if (wireProps.trigger !== undefined) out.trigger = normalizeTrigger(wireProps.trigger)
      return out
    })
    return store.resolvedFor(nextRow, definitionFor((nextRow as TaskRow).sourceBuiltinId), settings)
  }

  async function setState(id: unknown, state: unknown): Promise<ResolvedTask> {
    if (typeof state !== 'string' || !STATES.includes(state)) fail('INVALID_INPUT', 'unknown state: ' + state)
    const row = await store.get(String(id))
    if (row === undefined) fail('NOT_FOUND', 'task not found: ' + id)
    const next = await store.patch(String(id), current => ({ ...current, state }))
    return store.resolvedFor(next, definitionFor(next?.sourceBuiltinId), settings)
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
  function resetOverrides(row: TaskRow, definition: unknown): Record<string, unknown> {
    const current = isRecord(row.overrides) ? row.overrides : {}
    const baseline = store.resolvedFor({ ...row, overrides: {} }, definition, settings) as unknown as Record<string, unknown>
    // `pruneStaleOverrides` already keeps the workspace choice, so this is the
    // same rule the revision migration applies — one definition of "real edit".
    return pruneStaleOverrides(current, baseline)
  }

  async function syncTemplate(id: unknown): Promise<ResolvedTask> {
    const row = await store.get(String(id))
    if (row === undefined) fail('NOT_FOUND', 'task not found: ' + id)
    const definition = definitionFor(row.sourceBuiltinId)
    const resolved = store.resolvedFor(row, definition, settings)
    if (resolved.origin !== 'builtin') fail('INVALID_ORIGIN', 'only builtin tasks can sync a template')
    const next = await store.patch(String(id), current => {
      const kept = resetOverrides(current, definition)
      return { ...current, ...(Object.keys(kept).length > 0 ? { overrides: kept } : { overrides: undefined }) }
    })
    return store.resolvedFor(next, definitionFor(next?.sourceBuiltinId), settings)
  }

  async function hibernate(id: unknown): Promise<ResolvedTask> {
    const row = await store.get(String(id))
    if (row === undefined) fail('NOT_FOUND', 'task not found: ' + id)
    const resolved = store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings)
    if (resolved.origin !== 'builtin') fail('INVALID_ORIGIN', 'only builtin tasks can hibernate')
    // Hibernate means "back to the shipped template", so the edits go — but the
    // workspace choice survives, exactly as it does on sync.
    const next = await store.patch(String(id), current => {
      const currentOverrides = isRecord(current.overrides) ? current.overrides : {}
      const kept: Record<string, unknown> = {}
      for (const key of ['workspace', 'workspaceTitle']) {
        if (currentOverrides[key] !== undefined) kept[key] = currentOverrides[key]
      }
      return { ...current, state: 'dormant', ...(Object.keys(kept).length > 0 ? { overrides: kept } : { overrides: undefined }) }
    })
    return store.resolvedFor(next, definitionFor(next?.sourceBuiltinId), settings)
  }

  async function remove(id: unknown): Promise<boolean> {
    const row = await store.get(String(id))
    if (row === undefined) fail('NOT_FOUND', 'task not found: ' + id)
    const resolved = store.resolvedFor(row, definitionFor(row.sourceBuiltinId), settings)
    if (resolved.origin === 'builtin') fail('INVALID_ORIGIN', 'builtin tasks cannot be deleted; hibernate instead')
    await store.remove(String(id))
    return true
  }

  async function run(id: unknown): Promise<unknown> {
    const task = await get(id)
    if (task === undefined) fail('NOT_FOUND', 'task not found: ' + id)
    if (typeof runTask !== 'function') fail('UPSTREAM', 'runner unavailable')
    return runTask(task)
  }

  return {
    list, listTemplates, get, create, enableTemplate, copy, patch, setState, syncTemplate, hibernate, remove, run,
    promptFor, carrierPrefix: TASK_PREFIX,
  }
}
