/**
 * The storage migration registry, with a watermark recording what has run.
 *
 * Why a registry rather than three inline calls
 * ---------------------------------------------
 * `domain-access.ts` ran its three migrations by calling them in sequence, and
 * each proved its own idempotency by inspecting the filesystem (`existsSync(to)`,
 * `existsSync(from)`). That works, but it cannot answer "which migrations has
 * this machine already run", so a completed migration can never be deleted — a
 * machine that has not upgraded since before it existed would lose data. It also
 * paid a full `JSON.parse` of the domain document on every boot, forever.
 *
 * A watermark answers that question. Once an id is listed, it is skipped, and the
 * migration becomes safe to archive.
 *
 * Why the watermark is its own file, NOT a key in the domain document
 * ------------------------------------------------------------------
 * The design sketched `migrations` as a top-level key of `<domain>.json`. That
 * does not work: `openJsonDomain` rebuilds its in-memory document from exactly
 * `unit`/`global`/`tables`, so the first table write persists a document without
 * the key. Measured, not assumed — writing `{unit,global,migrations,tables}` then
 * calling `put()` left `['unit','global','tables']` on disk. A watermark stored
 * there would be erased on the first write and every boot would re-run every
 * migration: the cost the registry was meant to remove, plus a false record.
 *
 * Keeping it in a sibling file also decouples the two lifecycles. The watermark is
 * written BEFORE a migration runs (so an interrupted run is retried) and the
 * domain document is written by the storage layer afterwards; sharing one file
 * would mean two writers with different ideas about the whole document.
 *
 * Rule for callers: this module never throws. A storage migration that cannot run
 * must leave the plugin working on what is already there, and report it.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { upstream } from '../errors.js'
import { healWebfetchGrant } from './source-settings-heal.js'
import { storagesDir } from './json-domain.js'
import { migrateBuiltinIds, migrateLockDirectory, migrateNamespaceDocument } from './namespace-migration.js'

/** One migration. `id` and `version` are permanent once released. */
export interface Migration {
  /** Stable id, `1-ddi-to-dti`-shaped. Goes into the watermark and the logs. */
  readonly id: string
  /** The domain version this migration belongs to. */
  readonly version: number
  /** One line for the log, in the imperative: what it does, not what it is. */
  readonly summary: string
  /** Idempotent. Throwing is reported, never fatal. */
  run(dir: string): { changed: boolean; detail?: string }
}

/** What has been applied on this machine. */
export interface MigrationWatermark {
  /** Ids that completed (whether or not they changed anything). Order preserved. */
  applied: string[]
  /** ISO timestamp per id, for diagnosis. */
  ranAt: Record<string, string>
}

/** The watermark file name, beside the domain documents it describes. */
const WATERMARK_FILE = 'migrations.json'

/** The registry. Order is a contract: it is the order migrations are attempted. */
export const MIGRATIONS: readonly Migration[] = [
  {
    id: '1-ddi-to-dti',
    version: 1,
    summary: "rename the ddi_automation document to dti_automation",
    run: dir => {
      const result = migrateNamespaceDocument('dti_automation', 'ddi_automation', dir)
      // `migrated` false with reason 'absent' is the normal steady state, not a
      // failure: there is no legacy document to move.
      // Typed like the rest of `automation/`: a bare `Error` here is rejected by
      // the packaging guard, and an upstream failure is what this is.
      if (result.reason === 'failed') throw upstream(result.message || 'namespace migration failed')
      return { changed: result.migrated === true, detail: result.reason }
    },
  },
  {
    id: '1-strip-builtin-prefix',
    version: 1,
    summary: 'drop the dti_builtin_ prefix from builtin task ids',
    run: dir => {
      const result = migrateBuiltinIds('dti_automation', dir)
      return {
        changed: result.changed === true,
        detail: `${result.tasks} task keys, ${result.runs} runs, ${result.scheduler} scheduler entries`,
      }
    },
  },
  {
    id: '1-rename-lock-dir',
    version: 1,
    summary: 'rename the ddi lock directory to dti',
    run: dir => ({ changed: migrateLockDirectory('dti_automation', dir) === true }),
  },
  {
    id: '2-webfetch-retrieval-grant',
    version: 2,
    summary: 'grant the webfetch source to the retrieval roles so collectors keep a raw fetch channel',
    run: dir => {
      const result = healWebfetchGrant('dti_automation', dir)
      return {
        changed: result.changed,
        detail: result.added.length > 0 ? 'added roles: ' + result.added.join(', ') : result.reason,
      }
    },
  },
]

/** Absolute path of the watermark file for a directory. */
export function watermarkPath(dir: string = storagesDir()): string {
  return join(dir, WATERMARK_FILE)
}

/**
 * Read the watermark. An unreadable or malformed file reads as "nothing applied".
 *
 * Deliberately not an error: a corrupt watermark costs one wasted migration pass
 * (every migration is idempotent by contract), while throwing here would stop the
 * plugin from starting over a bookkeeping file.
 */
export function readWatermark(dir: string = storagesDir()): MigrationWatermark {
  const empty: MigrationWatermark = { applied: [], ranAt: {} }
  try {
    const path = watermarkPath(dir)
    if (!existsSync(path)) return empty
    const parsed = JSON.parse(readFileSync(path, 'utf8')) as Partial<MigrationWatermark>
    if (parsed === null || typeof parsed !== 'object') return empty
    const applied = Array.isArray(parsed.applied)
      ? parsed.applied.filter((id): id is string => typeof id === 'string')
      : []
    const ranAt: Record<string, string> = {}
    if (parsed.ranAt !== null && typeof parsed.ranAt === 'object') {
      for (const [id, at] of Object.entries(parsed.ranAt)) {
        if (typeof at === 'string') ranAt[id] = at
      }
    }
    return { applied, ranAt }
  } catch {
    return empty
  }
}

/** Write the watermark atomically (temp file, then rename). Best effort. */
function writeWatermark(dir: string, watermark: MigrationWatermark): void {
  try {
    mkdirSync(dir, { recursive: true })
    const target = watermarkPath(dir)
    const tmp = target + '.tmp'
    writeFileSync(tmp, JSON.stringify(watermark, null, 2) + '\n', 'utf8')
    renameSync(tmp, target)
  } catch {
    // Bookkeeping only. A migration that ran stays idempotent, so losing the
    // record costs a re-run next boot, never correctness.
  }
}

export interface MigrationOutcome {
  /** Ids attempted in this pass. */
  ran: string[]
  /** Ids that threw; they stay out of the watermark and are retried next boot. */
  failed: string[]
  /** Ids skipped because the watermark already listed them. */
  skipped: string[]
}

/**
 * Run every migration not yet in the watermark.
 *
 * Never throws: a failure is recorded in `failed`, left out of the watermark, and
 * retried on the next boot. That is why `ok && changed === false` still advances
 * the watermark — "finished, nothing to do" and "did something" are different
 * facts, and conflating them would re-run every check on every start.
 */
export function runMigrations(
  dir: string = storagesDir(),
  log?: (message: string) => void,
  registry: readonly Migration[] = MIGRATIONS,
): MigrationOutcome {
  const outcome: MigrationOutcome = { ran: [], failed: [], skipped: [] }
  const watermark = readWatermark(dir)
  const applied = new Set(watermark.applied)
  let dirty = false

  for (const migration of registry) {
    if (applied.has(migration.id)) { outcome.skipped.push(migration.id); continue }
    try {
      const result = migration.run(dir)
      applied.add(migration.id)
      watermark.applied.push(migration.id)
      watermark.ranAt[migration.id] = new Date().toISOString()
      dirty = true
      outcome.ran.push(migration.id)
      log?.(`dti: migration ${migration.id} applied (${result.changed ? 'changed' : 'no-op'})`
        + (result.detail ? ` — ${result.detail}` : ''))
    } catch (error) {
      outcome.failed.push(migration.id)
      dirty = true
      const message = error instanceof Error ? error.message : String(error)
      log?.(`dti: migration ${migration.id} failed, will retry: ${message}`)
    }
  }

  if (dirty) writeWatermark(dir, watermark)
  return outcome
}

/** Test helper: the ids in registry order, so a reorder is a visible change. */
export function migrationIds(registry: readonly Migration[] = MIGRATIONS): string[] {
  return registry.map(migration => migration.id)
}
