/**
 * The plugin's storage-domain handle.
 *
 * One seam between the plugin and the host's `storageDomain` service, so no
 * caller has to know how a domain is opened, closed, or replaced when it is
 * absent. Three states matter to callers:
 *
 *   - the host serves `storageDomain`: tables are opened once and reused;
 *   - the host does not (a minimal or headless host): `available` is false and
 *     callers fall back to the legacy file, so the plugin still works;
 *   - the open failed: the error is reported once and the fallback applies.
 *
 * The handle is deliberately not a singleton across plugin instances: two
 * profiles in one process each need their own domain, and a domain name can
 * only be open once per host.
 */
import { DOMAIN_NAME, domainSpec } from './storage-domain.js'
import { openJsonDomain, storagesDir, type JsonDomain } from './json-domain.js'
import { runMigrations } from './migration-registry.js'

/** The structural slice of a host table this plugin uses. */
export interface DomainTable {
  get(key: string): unknown
  put(key: string, value: unknown): Promise<void>
  delete(key: string): Promise<void>
  entries(): IterableIterator<[string, unknown]>
}

/**
 * The structural slice of an opened domain this plugin uses.
 *
 * The host's domain exposes tables through `table(name)`; the JSON fallback
 * exposes a `tables` record. Both shapes are accepted here, because reading
 * `tables.runs` off a host domain silently answered undefined and the runs
 * list reported zero records while the file held them.
 */
export interface DomainHandle {
  readonly name: string
  readonly tables?: Record<string, DomainTable>
  table?(name: string): DomainTable | undefined
  close(): Promise<void>
}

/** What a caller gets: the handle when the host serves the domain. */
export interface DomainAccess {
  /**
   * Whether this host serves the domain at all, decided synchronously from the
   * service lookup. Callers that must choose a storage mode before any await
   * use this instead of {@link available}, which only becomes true once the
   * async open has settled.
   */
  readonly served: boolean
  /**
   * One table from the already-opened domain, or undefined.
   *
   * The name says `OrUndefined` because that is the whole contract: a domain
   * that has not opened yet answers undefined rather than throwing. Callers
   * must handle it — the bug this replaced read `tables.runs` off an unopened
   * domain, got undefined, and reported zero runs while the file held them.
   *
   * Synchronous on purpose: a store constructed before the open settles must
   * not be handed a handle that swaps underneath it, or its first read would
   * see an empty table and its first write would replace real data.
   */
  tableOrUndefined(name: string): unknown

  /** False when the host has no `storageDomain` service or opening failed. */
  readonly available: boolean
  /** The opened domain, or undefined when unavailable. */
  readonly domain: DomainHandle | undefined
  /** Resolve once the open attempt has settled (success or failure). */
  ready(): Promise<void>
  /** Close the domain; safe to call when it was never opened. */
  dispose(): Promise<void>
}

/** Minimal context shape: only the service lookup is used. */
export interface DomainHostContext {
  get?: (name: string) => unknown
  logger?: { warn?: (message: string) => void; error?: (message: string) => void }
}

/**
 * The host's `storageDomain.open` is async and can only be called once per
 * domain name, so the open is started here and awaited by the first caller that
 * needs data.
 * @param ctx - the plugin context, for the service lookup and logging.
 * @returns an access handle whose `ready()` settles the open attempt.
 */
/**
 * Handles shared by every plugin instance in this process.
 *
 * The automation plane is mounted per agent session, and the page is a separate
 * host-plane row; all of them need the SAME domain, and the host allows a
 * domain name to be open only once. The map is module-level because Node caches
 * this module for the whole process, which is exactly the scope the host's
 * "already-open" rule describes.
 */
const SHARED = new WeakMap<object, { handle: DomainHandle | undefined; ready: Promise<void>; refs: number }>()

export function openDomainAccess(ctx: DomainHostContext): DomainAccess {
  let handle: DomainHandle | undefined
  let disposed = false
  let sharedEntry: { handle: DomainHandle | undefined; ready: Promise<void>; refs: number } | undefined
  let started = false
  let hostServed = false

  /**
   * Resolve and open the domain on first use.
   *
   * The lookup is deferred to here, not done at construction: `apply()` runs
   * while the plugin graph is still mounting, so a service mounted later in the
   * same boot would read as absent and the plugin would silently fall back to a
   * private table.
   */
  const start = (): void => {
    if (started || disposed) return
    started = true
    // All three legacy-shape migrations now live in a registry with a watermark,
    // so a machine can answer "which of these already ran" and a finished
    // migration can eventually be archived. They must still run BEFORE the domain
    // is opened: the namespace move relocates the document the open would create.
    //
    // Never throws; a failure is logged and retried next boot. The watermark is a
    // sibling file (`migrations.json`), not a key in the domain document — see
    // migration-registry.ts for the measurement that ruled the other design out.
    runMigrations(storagesDir(), message => ctx.logger?.warn?.(message))
    const facility = lookup(ctx)
    hostServed = facility !== undefined
    if (facility === undefined) {
      // No host service: keep the records in the host's storages directory
      // anyway, in the same document shape the host's json backend uses. The
      // workspace must never become the database.
      const fallback = openJsonDomain(DOMAIN_NAME, domainSpec.version, Object.keys(domainSpec.tables)) as unknown as JsonDomain
      handle = fallback as unknown as DomainHandle
      return
    }
    const key = facility as unknown as object
    sharedEntry = SHARED.get(key)
    if (sharedEntry === undefined) {
      const entry = { handle: undefined as DomainHandle | undefined, ready: Promise.resolve(), refs: 0 }
      entry.ready = (async () => {
        try {
          entry.handle = await facility.open(domainSpec) as unknown as DomainHandle
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          ctx.logger?.warn?.(`dti: storage domain '${DOMAIN_NAME}' unavailable: ${message}`)
          entry.handle = undefined
        }
      })()
      SHARED.set(key, entry)
      sharedEntry = entry
    }
    sharedEntry.refs += 1
  }

  const ready = async (): Promise<void> => {
    start()
    if (sharedEntry === undefined) return
    await sharedEntry.ready
    handle = sharedEntry.handle
  }

  return {
    // `served` answers "did this host mount the storage service", which is what
    // decides whether the one-time import may read an install's file. The JSON
    // fallback still persists to ~/.dsh/storages, but it must not import.
    get served() { return hostServed },
    get available() { return handle !== undefined },
    get domain() { return handle },
    tableOrUndefined(name: string): unknown {
      if (handle === undefined) return undefined
      if (typeof handle.table === 'function') return handle.table(name)
      return handle.tables?.[name]
    },
    ready,
    async dispose() {
      if (disposed) return
      disposed = true
      handle = undefined
      const entry = sharedEntry
      if (entry !== undefined) {
        entry.refs -= 1
        // The last consumer closes it; closing on the first unmount would pull
        // the table out from under every other live instance.
        if (entry.refs <= 0) {
          const facility = lookup(ctx)
          if (facility !== undefined) SHARED.delete(facility as unknown as object)
          try { await entry.handle?.close() } catch { /* close is best-effort */ }
        }
      }
    },
  }
}

/** Resolve the facility, tolerating hosts where `ctx.get` is absent or throws. */
function lookup(ctx: DomainHostContext): { open: (spec: unknown) => Promise<unknown> } | undefined {
  let value: unknown
  try {
    value = typeof ctx.get === 'function' ? ctx.get('storageDomain') : undefined
  } catch {
    value = undefined
  }
  // Cordis also exposes a service as a plain property; `get` is the documented
  // lookup, but a context that only carries the property would otherwise be
  // mistaken for a host without the domain.
  if (value === undefined) value = (ctx as { storageDomain?: unknown }).storageDomain
  if (value === null || typeof value !== 'object') return undefined
  const open = (value as { open?: unknown }).open
  if (typeof open !== 'function') return undefined
  return value as { open: (spec: unknown) => Promise<unknown> }
}
