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
import { readFile } from 'node:fs/promises'
import { CATEGORIES, ORIGINS, STATES, LIMIT_DEFAULTS, LIMIT_BOUNDS, clamp, resolveTask } from './task-model.js'
import { rewriteNamespaceText, stripBuiltinPrefix } from '../storage/namespace-migration.js'
import type { LimitKey, ResolvedTask, TaskSettings } from './task-model.js'
import { invalidInput } from '../errors.js'
import { isRecord } from '../../shared/guards.js'

const SCHEMA_VERSION = 1

/**
 * Row migrations, applied in order on read. Repair-on-read fixes bad values;
 * a migration changes *shape*, which repair cannot express — so the two stay
 * separate and each has its own test.
 */
type RowMigration = (row: TaskRow) => TaskRow

const MIGRATIONS: ReadonlyMap<number, RowMigration> = new Map([
  // 0 → 1: rows written before the version field existed. Nothing to move; the
  // stamp matters because a later shape change needs a known baseline.
  [0, row => row],
])

/** Bring one row up to {@link SCHEMA_VERSION}; unknown versions stay untouched. */
function migrateRow(row: TaskRow): TaskRow {
  const raw = Number(row.schemaVersion)
  let version = Number.isFinite(raw) && raw >= 0 ? raw : 0
  let out = row
  while (version < SCHEMA_VERSION) {
    const step = MIGRATIONS.get(version)
    if (step === undefined) break
    out = { ...step(out), schemaVersion: version + 1 }
    version += 1
  }
  return out
}

/** Stored row: known fields are repaired on read, unknown fields pass through. */
export interface TaskRow {
  [key: string]: unknown
  id?: string
  createdAt?: string
  updatedAt?: string
  origin?: string
  state?: string
  category?: unknown
  limits?: unknown
  custom?: unknown
  overrides?: unknown
  sourceBuiltinId?: unknown
  trigger?: unknown
  ownSchedule?: boolean
  carrierId?: unknown
}

/**
 * The table this store reads and writes. Structural so the store never imports
 * the host's storage package: `ctx.storageDomain.open()` answers this shape.
 */
export interface TaskTable {
  get(key: string): unknown
  put(key: string, value: unknown): Promise<void>
  delete(key: string): Promise<void>
  entries(): IterableIterator<[string, unknown]>
}

export interface TaskStoreOptions {
  /**
   * Resolves the host's `tasks` table. A function, not the table itself: the
   * domain opens asynchronously, and a store constructed at `apply()` time would
   * otherwise capture "not open yet" as "no table".
   */
  table: () => TaskTable
  /**
   * Awaited before the first read, so the table function sees the opened
   * domain. Absent means the table is already available.
   */
  ready?: () => Promise<void>
  /**
   * A `tasks.json` from an older build, read only by {@link importLegacy}.
   *
   * Deliberately not read on load: an empty table is equally what a fresh
   * install and a test fixture have, and importing there would hand a test the
   * live install's tasks. The migration is an explicit step.
   */
  legacyFile?: unknown
  now?: () => number
}

/** The store contract task-service is written against. */
export interface TaskStore {
  list(): Promise<TaskRow[]>
  get(id: unknown): Promise<TaskRow | undefined>
  put(input: unknown): Promise<TaskRow>
  patch(id: unknown, patcher: (row: TaskRow) => TaskRow): Promise<TaskRow | undefined>
  remove(id: unknown): Promise<boolean>
  /** Import an older build's `tasks.json`; see {@link TaskStore.importLegacy}. */
  importLegacy(): Promise<number>
  resolvedFor(row: unknown, definition: unknown, settings?: TaskSettings): ResolvedTask
  readonly file: string
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

/** CapGen parity: clamp stored ints on read instead of rejecting the record. */
function repairTask(row: unknown): TaskRow {
  const task: TaskRow = migrateRow(isRecord(row) ? clone(row) : {})
  if (!ORIGINS.includes(String(task.origin))) task.origin = 'custom'
  if (!STATES.includes(String(task.state))) task.state = 'active'
  if (!CATEGORIES.includes(String(task.category)) && isRecord(task.custom)) {
    const customCategory = task.custom.category
    if (typeof customCategory === 'string' && CATEGORIES.includes(customCategory)) task.category = customCategory
  }
  const repairLimits = (block: unknown): Record<string, unknown> | undefined => {
    if (!isRecord(block)) return undefined
    for (const key of Object.keys(LIMIT_DEFAULTS) as LimitKey[]) {
      const [min, max] = LIMIT_BOUNDS[key]
      block[key] = clamp(block[key], min, max, LIMIT_DEFAULTS[key])
    }
    return block
  }
  if (isRecord(task.limits)) task.limits = repairLimits(task.limits)
  if (isRecord(task.custom) && isRecord(task.custom.limits)) task.custom.limits = repairLimits(task.custom.limits)
  if (isRecord(task.overrides) && isRecord(task.overrides.limits)) task.overrides.limits = repairLimits(task.overrides.limits)
  // Every row is stamped, so a future migration knows its baseline.
  task.schemaVersion = SCHEMA_VERSION
  return task
}

export function createTaskStore(options: TaskStoreOptions): TaskStore {
  const tableOf = options.table
  const ready = options.ready
  const legacyFile = options.legacyFile === undefined ? '' : String(options.legacyFile)
  const now = typeof options?.now === 'function' ? options.now : () => Date.now()
  let chain: Promise<unknown> = Promise.resolve()

  /**
   * Read the table from the host. Nothing is cached: the page and the scheduler
   * each hold a store over the same host table, and an instance-local snapshot
   * made one miss the other's writes. Awaiting `ready()` per read also lets a
   * failed open be retried instead of poisoning the store forever.
   *
   * Repair is applied to a fresh clone, so a row that cannot be keyed is
   * dropped rather than failing the whole table.
   */
  async function readRows(): Promise<Map<string, TaskRow>> {
    if (typeof ready === 'function') await ready()
    const rows = new Map<string, TaskRow>()
    for (const [, value] of tableOf().entries()) {
      const task = repairTask(value)
      if (task.id) rows.set(String(task.id), task)
    }
    return rows
  }

  /** Write one row through the host; the domain owns durability. */
  async function flushRow(task: TaskRow): Promise<void> {
    await tableOf().put(String(task.id), task)
  }

  /** Mutating operations serialize through one chain; reads see the settled table. */
  function serialize<T>(run: () => Promise<T>): Promise<T> {
    const result = chain.then(run, run)
    chain = result.catch(() => undefined)
    return result
  }

  async function list(): Promise<TaskRow[]> {
    const rows = await readRows()
    return [...rows.values()].sort((a, b) => {
      const at = String(a.createdAt ?? '')
      const bt = String(b.createdAt ?? '')
      return at < bt ? -1 : at > bt ? 1 : String(a.id).localeCompare(String(b.id))
    })
  }

  async function get(id: unknown): Promise<TaskRow | undefined> {
    const rows = await readRows()
    return rows.get(String(id))
  }

  async function put(input: unknown): Promise<TaskRow> {
    return serialize(async () => {
      if (typeof ready === 'function') await ready()
      const task = repairTask(input)
      if (!task.id) throw invalidInput('task id is required')
      if (!task.createdAt) task.createdAt = new Date(now()).toISOString()
      task.updatedAt = new Date(now()).toISOString()
      await flushRow(task)
      return clone(task)
    })
  }

  async function patch(id: unknown, patcher: (row: TaskRow) => TaskRow): Promise<TaskRow | undefined> {
    return serialize(async () => {
      const rows = await readRows()
      // Base the write on the live host row: the page and the scheduler each
      // hold a store over the same table.
      const live = tableOf().get(String(id))
      const current = live !== undefined ? repairTask(live) : rows.get(String(id))
      if (current === undefined) return undefined
      const next = repairTask(patcher(clone(current)))
      next.id = String(id)
      next.updatedAt = new Date(now()).toISOString()
      await flushRow(next)
      return clone(next)
    })
  }

  async function remove(id: unknown): Promise<boolean> {
    return serialize(async () => {
      const rows = await readRows()
      const existed = rows.delete(String(id))
      if (existed) await tableOf().delete(String(id))
      return existed
    })
  }

  /**
   * Import an older build's `tasks.json` into this table.
   *
   * Idempotent: a row already present is left alone, so running it twice cannot
   * clobber an edit made after the first import. Every imported row is written
   * immediately, so a crash mid-import resumes rather than restarting.
   * @returns the number of rows written.
   */
  async function importLegacy(): Promise<number> {
    if (legacyFile.length === 0) return 0
    let parsed: unknown
    try {
      parsed = JSON.parse(await readFile(legacyFile, 'utf8'))
    } catch (error) {
      const code = isRecord(error) ? error.code : undefined
      if (code === 'ENOENT') return 0
      throw error
    }
    const imported = isRecord(parsed) && Array.isArray(parsed.tasks) ? parsed.tasks : []
    const rows = await readRows()
    let written = 0
    for (const raw of imported) {
      const task = repairTask(raw)
      if (!task.id) continue
      // 命名空间回退：旧 tasks.json 里的 id 仍带 `ddi_` 前缀，导入时一并改成
      // `dti_`。否则同一任务会在表里占两个键（迁移来的新键 + 原样导入的旧键）。
      const id = stripBuiltinPrefix(rewriteNamespaceText(String(task.id)))
      task.id = id
      if (rows.has(id)) continue
      rows.set(id, task)
      await flushRow(task)
      written += 1
    }
    return written
  }

  /** Resolve a stored row against a builtin definition into the page shape. */
  function resolvedFor(row: unknown, definition: unknown, settings?: TaskSettings): ResolvedTask {
    return resolveTask(row, definition, settings)
  }

  return { list, get, put, patch, remove, importLegacy, resolvedFor, get file() { return legacyFile } }
}
