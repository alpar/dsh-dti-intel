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
import { DOMAIN_NAME, domainSpec } from './storage-domain.js';
import { openJsonDomain } from './json-domain.js';
import { LEGACY_DOMAIN_NAME, migrateBuiltinIds, migrateLockDirectory, migrateNamespaceDocument, } from './namespace-migration.js';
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
const SHARED = new WeakMap();
export function openDomainAccess(ctx) {
    let handle;
    let disposed = false;
    let sharedEntry;
    let started = false;
    let hostServed = false;
    /**
     * Resolve and open the domain on first use.
     *
     * The lookup is deferred to here, not done at construction: `apply()` runs
     * while the plugin graph is still mounting, so a service mounted later in the
     * same boot would read as absent and the plugin would silently fall back to a
     * private table.
     */
    const start = () => {
        if (started || disposed)
            return;
        started = true;
        // 命名空间回退（ddi → dti）：先把旧文档搬到新名字下再打开，否则打开的人
        // 会看到一张空表，而真实记录还躺在旧文件里。幂等，第二次启动即空转。
        const migration = migrateNamespaceDocument(DOMAIN_NAME);
        if (migration.migrated) {
            ctx.logger?.warn?.(`dti: storage domain migrated from '${LEGACY_DOMAIN_NAME}' to '${DOMAIN_NAME}'`);
        }
        else if (migration.reason === 'failed') {
            ctx.logger?.warn?.(`dti: storage domain migration failed: ${migration.message ?? 'unknown'}`);
        }
        // 内置任务 id 去掉命名空间前缀：`dti_builtin_x` → `builtin_x`。同样在
        // 打开之前完成，并按 tasks / runs / scheduler 三处精确改写，不动 runId。
        const builtin = migrateBuiltinIds(DOMAIN_NAME);
        if (builtin.changed) {
            ctx.logger?.warn?.(`dti: builtin task ids migrated (${builtin.tasks} task keys, ${builtin.runs} runs, ${builtin.scheduler} scheduler entries)`);
        }
        migrateLockDirectory(DOMAIN_NAME);
        const facility = lookup(ctx);
        hostServed = facility !== undefined;
        if (facility === undefined) {
            // No host service: keep the records in the host's storages directory
            // anyway, in the same document shape the host's json backend uses. The
            // workspace must never become the database.
            const fallback = openJsonDomain(DOMAIN_NAME, domainSpec.version, Object.keys(domainSpec.tables));
            handle = fallback;
            return;
        }
        const key = facility;
        sharedEntry = SHARED.get(key);
        if (sharedEntry === undefined) {
            const entry = { handle: undefined, ready: Promise.resolve(), refs: 0 };
            entry.ready = (async () => {
                try {
                    entry.handle = await facility.open(domainSpec);
                }
                catch (error) {
                    const message = error instanceof Error ? error.message : String(error);
                    ctx.logger?.warn?.(`dti: storage domain '${DOMAIN_NAME}' unavailable: ${message}`);
                    entry.handle = undefined;
                }
            })();
            SHARED.set(key, entry);
            sharedEntry = entry;
        }
        sharedEntry.refs += 1;
    };
    const ready = async () => {
        start();
        if (sharedEntry === undefined)
            return;
        await sharedEntry.ready;
        handle = sharedEntry.handle;
    };
    return {
        // `served` answers "did this host mount the storage service", which is what
        // decides whether the one-time import may read an install's file. The JSON
        // fallback still persists to ~/.dsh/storages, but it must not import.
        get served() { return hostServed; },
        get available() { return handle !== undefined; },
        get domain() { return handle; },
        tableNow(name) {
            if (handle === undefined)
                return undefined;
            if (typeof handle.table === 'function')
                return handle.table(name);
            return handle.tables?.[name];
        },
        ready,
        async dispose() {
            if (disposed)
                return;
            disposed = true;
            handle = undefined;
            const entry = sharedEntry;
            if (entry !== undefined) {
                entry.refs -= 1;
                // The last consumer closes it; closing on the first unmount would pull
                // the table out from under every other live instance.
                if (entry.refs <= 0) {
                    const facility = lookup(ctx);
                    if (facility !== undefined)
                        SHARED.delete(facility);
                    try {
                        await entry.handle?.close();
                    }
                    catch { /* close is best-effort */ }
                }
            }
        },
    };
}
/** Resolve the facility, tolerating hosts where `ctx.get` is absent or throws. */
function lookup(ctx) {
    let value;
    try {
        value = typeof ctx.get === 'function' ? ctx.get('storageDomain') : undefined;
    }
    catch {
        value = undefined;
    }
    // Cordis also exposes a service as a plain property; `get` is the documented
    // lookup, but a context that only carries the property would otherwise be
    // mistaken for a host without the domain.
    if (value === undefined)
        value = ctx.storageDomain;
    if (value === null || typeof value !== 'object')
        return undefined;
    const open = value.open;
    if (typeof open !== 'function')
        return undefined;
    return value;
}
