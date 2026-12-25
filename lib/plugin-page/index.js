/**
 * Host half of the DTi Intel page bundle.
 *
 * The 1,135-line monolith now only assembles: one context, seven service maps
 * and one dispatcher. Every route's behaviour lives in `service/*.ts`; the
 * machinery (auth, method gate, body cap, error mapping) lives in
 * `dispatcher.ts`.
 */
import z from '@deepseek-ai/schemastery';
import { notConfigured } from '../automation/errors.js';
import { stopSessionTree } from '../automation/runs/session-tree.js';
import { sessionsRootFor } from '../automation/runs/session-log.js';
import { openDomainAccess } from '../automation/storage/domain-access.js';
import { createSourceStore } from '../automation/sources/source-store.js';
import { createSourceAdapters } from '../automation/sources/adapters/index.js';
import { createSourceProber, probeEntryList } from '../automation/sources/source-probe.js';
import { sourceById } from '../automation/sources/registry.js';
import { asResolver, resolveSecret } from '../automation/tools/collector-credentials.js';
import { getRuntimeConfig } from '../config/index.js';
import { bundledTemplateDir } from '../paths.js';
import { PANEL_ID, PAGE_ROUTE, PLUGIN_NAME } from './contract.js';
import { createDispatcher, makeAuthorize } from './dispatcher.js';
import { migrateWorkspaceRecords } from '../automation/storage/workspace-migration.js';
import { auditSucceededRunImages } from '../automation/runs/run-image-audit.js';
import { createBoardService } from './service/board.js';
import { createPageContext } from './service/context.js';
import { createFeishuHandlers } from './service/feishu.js';
import { createCredentialHandlers } from './service/credentials.js';
import { createReportsService } from './service/reports.js';
import { createRunsService } from './service/runs.js';
import { createSystemService } from './service/system.js';
import { createTasksService } from './service/tasks.js';
import { createSourcesService } from './service/sources.js';
import { createTemplatesService } from './service/templates.js';
export { PANEL_ID, PAGE_ROUTE };
export const name = PLUGIN_NAME;
/**
 * `storageDomain` is the plugin's own data plane (task table, run records,
 * report index). Declaring it makes the host resolve the service before this
 * plugin mounts; without it `ctx.get('storageDomain')` answers undefined and the
 * plugin would silently fall back to a private in-memory table.
 */
export const inject = ['storageDomain'];
/** Markdown templates shipped inside this package (lib/automation/templates after build). */
export const BUNDLED_TEMPLATE_DIR = bundledTemplateDir();
/**
 * No data-root setting: a run's files belong to the workspace its session runs
 * in. The page reads and writes through that workspace, which is also the only
 * directory an unattended run is allowed to write to.
 */
export const Config = z.object({
    /** Workspace used when a task has none registered. Empty follows the host default. */
    defaultWorkspacePath: z.string().default('').volatile(),
    /** Older build's `tasks.json`, imported once on upgrade. Empty means none. */
    legacyTaskFile: z.string().default('').volatile(),
    /** One-time workspace move: records at `from` are repointed to `to`. */
    workspaceMigrationFrom: z.string().default('').volatile(),
    workspaceMigrationTo: z.string().default('').volatile(),
});
/** .volatile() fields resolve to a wrapper with get(); a bare read yields the wrapper itself. */
export function readSetting(settings, key, fallback) {
    const source = settings && typeof settings === 'object' ? settings : {};
    const value = source[key];
    const plain = value && typeof value.get === 'function'
        ? value.get()
        : value;
    return (plain === undefined || plain === null || plain === '' ? fallback : plain);
}
/** Assemble PageContext + the seven service maps + one dispatcher. */
export function createPageHandler(options = {}) {
    const context = createPageContext(options);
    const handlers = {
        ...createReportsService(context),
        ...createRunsService(context),
        ...createTasksService(context),
        ...createTemplatesService(context),
        ...createSystemService(context),
        ...createBoardService(context),
        ...createFeishuHandlers(context),
        ...createCredentialHandlers(context),
        ...createSourcesService(context),
    };
    return createDispatcher({
        handlers,
        ...(options.authorize === undefined ? {} : { authorize: options.authorize }),
    });
}
/** Load one compiled automation runtime module used by the page's run path. */
async function loadAutomation(name) {
    try {
        return await import('../automation/runs/' + name + '.js');
    }
    catch (error) {
        throw error instanceof Error ? error : new Error('automation module unavailable: ' + name);
    }
}
/**
 * Execution seam for the page's "run now" action. Binds the live subagent
 * services lazily; when the host cannot supply them the action reports 503
 * rather than pretending a run started.
 */
function buildPageRunTask(ctx, tables) {
    return async (task) => {
        let sessionController;
        try {
            sessionController = ctx.get('sessionController');
        }
        catch {
            sessionController = undefined;
        }
        const controller = sessionController;
        if (controller && typeof controller.create === 'function' && typeof controller.prompt === 'function') {
            const mod = await loadAutomation('session-runner');
            const runTaskInNewSession = mod.runTaskInNewSession;
            return runTaskInNewSession(ctx, task, {
                // Without these the record went to a directory the pages never read,
                // which is why a manually triggered run showed nowhere.
                runRoot: tables.runTable,
                schedulerRoot: tables.schedulerTable,
                runtime: getRuntimeConfig(),
                trigger: 'manual',
                profileName: 'desktop',
            });
        }
        // There is no second execution path: a run needs a Session so its record
        // lands in the domain the pages read. Without the controller there is
        // nothing to run, and saying so is better than writing an invisible record.
        throw notConfigured('sessionController is required for page-triggered runs');
    };
}
export function apply(ctx, config) {
    const settings = config || {};
    const authorize = makeAuthorize(ctx);
    const workspaceRoot = String(readSetting(settings, 'defaultWorkspacePath', '')) || process.cwd();
    // The page reads and writes the same host-owned task table the automation
    // plane uses. Two stores over two files would let the page and the scheduler
    // disagree about which tasks exist — the exact split this refactor removes.
    const domain = openDomainAccess(ctx);
    const sourceStore = createSourceStore({ table: name => domain.tableOrUndefined(name) });
    const sourceAdapters = createSourceAdapters({
        getSecret: async (ref) => resolveSecret(asResolver(ctx.get('credentials')), ref),
    });
    const sourceProber = createSourceProber(sourceAdapters, {
        // A manual channel is judged by its saved entry-page list, which only the
        // store knows; reading it lazily keeps the prober stateless.
        readEntryUrls: sourceId => {
            const found = sourceStore.listSettings().find(row => row.sourceId === sourceId);
            return found === undefined ? [] : found.entryUrls;
        },
        // Curated site names ship with the registry; a fetched title is the
        // fallback for an address the user added.
        readEntryNames: sourceId => ({ ...(sourceById(sourceId)?.entryNames ?? {}) }),
    });
    const probeSource = async (sourceId) => {
        const def = sourceById(sourceId);
        if (def === undefined || def.probe === null)
            return undefined;
        return sourceProber(def);
    };
    /**
     * Fetch every entry page for a manual channel.
     *
     * The per-URL results have to reach the store, so this returns the whole
     * outcome instead of one probe verdict; the page layer persists it.
     */
    const probeEntries = async (sourceId, onEntryDone) => {
        const def = sourceById(sourceId);
        if (def === undefined || def.probe === null)
            return undefined;
        if (def.probe.via !== 'entries' && def.access !== 'manual')
            return undefined;
        const found = sourceStore.listSettings().find(row => row.sourceId === sourceId);
        const urls = found === undefined ? [] : found.entryUrls;
        return probeEntryList(sourceId, urls, {
            readEntryUrls: () => urls,
            readEntryNames: () => ({ ...(def.entryNames ?? {}) }),
            ...(onEntryDone === undefined ? {} : { onEntryDone }),
        });
    };
    /**
     * One table proxy, opened on demand.
     *
     * The domain opens asynchronously, so a synchronous read that arrives first
     * would see an empty table and answer "no records" — which is what made the
     * runs list read 0 while the file held 40 rows. Reads therefore block on the
     * open through the page's `taskReady` gate before touching the table.
     */
    const tableProxy = (name) => {
        const table = () => domain.tableOrUndefined(name);
        return {
            get: (key) => table()?.get(key),
            put: async (key, value) => {
                await domain.ready();
                const t = table();
                if (t === undefined)
                    throw new Error('storage domain unavailable: table ' + name);
                await t.put(key, value);
            },
            delete: async (key) => {
                await domain.ready();
                const t = table();
                if (t === undefined)
                    throw new Error('storage domain unavailable: table ' + name);
                await t.delete(key);
            },
            entries: () => {
                const t = table();
                if (t !== undefined)
                    return t.entries();
                const empty = new Map();
                return empty.entries();
            },
        };
    };
    const runTable = tableProxy('runs');
    const reportTable = tableProxy('reports');
    const schedulerTable = tableProxy('scheduler');
    const taskTable = tableProxy('tasks');
    /**
     * One idempotent repair pass for picture-card runs that settled before the
     * inline-image guard existed: a succeeded run whose report carries a damaged
     * image gets the error it should have recorded and is settled as failed.
     * Only rows that are provably broken change, so this is cheap to repeat and
     * a no-op once the run is flagged. Runs through the domain's own tables.
     */
    let runImageAudit;
    function runImageAuditOnce() {
        if (runImageAudit !== undefined)
            return;
        runImageAudit = (async () => {
            await domain.ready();
            await auditSucceededRunImages({ runTable, taskTable });
        })().catch(() => { });
    }
    /**
     * 工作区迁移只跑一次。
     *
     * 放在第一次页面请求里而不是 `apply()` 里：`apply()` 执行时服务图还没挂完，
     * `workspaceRegistry` 此时读不到，任务的工作区 id 就换不了。请求到达时
     * 服务已经就绪。失败时清掉缓存，下一次请求再试。
     */
    let workspaceMigration;
    function runWorkspaceMigration() {
        if (workspaceMigration !== undefined)
            return workspaceMigration;
        const run = (async () => {
            await domain.ready();
            return await migrateWorkspaceRecords({
                from: String(readSetting(settings, 'workspaceMigrationFrom', '')),
                to: String(readSetting(settings, 'workspaceMigrationTo', '')),
                tableOrUndefined: name => domain.tableOrUndefined(name),
                registry: lookupWorkspaceRegistry(),
                log: (_level, message) => ctx.logger?.info?.('dti-daily-page: ' + message),
            });
        })();
        workspaceMigration = run.catch(error => {
            workspaceMigration = undefined;
            throw error;
        });
        return workspaceMigration;
    }
    /** The host's workspace registry, or undefined when this host has none. */
    function lookupWorkspaceRegistry() {
        try {
            const value = ctx.get('workspaceRegistry');
            return value !== null && typeof value === 'object'
                ? value
                : undefined;
        }
        catch {
            return undefined;
        }
    }
    // The domain handle lives as long as this plugin's registration; the host
    // closes it when the plugin unloads, so no explicit dispose call is needed
    // here. `dispose()` stays available for tests that open one directly.
    ctx.inject(['webServer'], injected => {
        const webCtx = injected;
        const pageHandler = createPageHandler({
            workspaceRoot,
            taskTable,
            taskReady: () => domain.ready(),
            reportTable,
            runRoot: runTable,
            // The host page service is the only place that repairs legacy run
            // pointers: the automation plugin is mounted per preset, so its
            // startup hook may not run until a DTI chat opens.
            syncRunSessions: true,
            schedulerRoot: schedulerTable,
            legacyTaskFile: String(readSetting(settings, 'legacyTaskFile', '')),
            getDefaultSchedule: () => ({ daily: '08:00', weekly: 'MON 09:00' }),
            bundledTemplateRoot: BUNDLED_TEMPLATE_DIR,
            profileName: readSetting(settings, 'profileName', 'desktop'),
            getHostCapabilities: () => {
                const service = (name) => {
                    try {
                        return ctx.get(name);
                    }
                    catch {
                        return undefined;
                    }
                };
                const callable = (name, method) => {
                    const value = service(name);
                    return value !== null && typeof value === 'object'
                        && typeof value[method] === 'function';
                };
                const required = {
                    storageDomain: domain.served,
                    sessionController: callable('sessionController', 'create')
                        && callable('sessionController', 'prompt')
                        && callable('sessionController', 'resolveAgent'),
                    agentPresets: callable('agentPresets', 'list'),
                    workspaceRegistry: callable('workspaceRegistry', 'list'),
                };
                return {
                    configuredProfileHint: String(readSetting(settings, 'profileName', 'desktop')),
                    ok: Object.values(required).every(Boolean),
                    required,
                    optional: {
                        subagents: service('subagents') !== undefined,
                        credentials: service('credentials') !== undefined,
                        costMeter: service('costMeter') !== undefined,
                    },
                };
            },
            authorize,
            runTask: buildPageRunTask(ctx, { runTable, schedulerTable }),
            getSessionController: () => {
                try {
                    return ctx.get('sessionController');
                }
                catch {
                    return undefined;
                }
            },
            // Light cached headers (id + parentSession + origin) for the run cost
            // tree join; absent on hosts that do not mount the query service.
            getSessionQuery: () => {
                try {
                    return ctx.get('sessionQuery');
                }
                catch {
                    return undefined;
                }
            },
            // Durable proof that the host auto-resumed a session after a restart.
            // Read from the session log at serve time; absent in tests unless they
            // inject a fixture root.
            sessionsRoot: () => sessionsRootFor(),
            // Cost is a separate plugin's data. Read it through its service instead
            // of the ledger file: that plugin owns pricing, currency and rounding.
            getCostMeter: () => {
                try {
                    return ctx.get('costMeter');
                }
                catch {
                    return undefined;
                }
            },
            // The settings card writes tokens through this route, so the host
            // credentials service has to reach the page context: a token read from
            // an environment variable would be visible to every child process.
            getCredentials: () => {
                try {
                    return ctx.get('credentials');
                }
                catch {
                    return undefined;
                }
            },
            sourceStore,
            probeSource,
            probeEntries,
            // One user action ("cancel run") must stop the run, and a run is a session
            // tree: lead session plus its subagent sessions. Cancel the root, then
            // drain the tree exactly as CapGen's runner does. Draining closes tree
            // admission, so a child that settles later has its notice injected
            // instead of waking the cancelled session into another turn.
            stopSession: (sessionId) => stopSessionTree(ctx, sessionId),
            listModes: async () => {
                try {
                    const registry = ctx.get('agentPresets');
                    if (!registry || typeof registry.list !== 'function')
                        return [];
                    return (await registry.list())
                        // The host's own picker drops a row carrying `broken`: it failed
                        // to activate, so a task created against it would fail at run time.
                        .filter(preset => preset.broken === undefined)
                        // Only presets that can run a task belong here. The `dti-` ids are
                        // this plugin's subagent roles — they exist to be spawned by the lead
                        // and never schedule anything themselves. Everything else stays,
                        // including the host's own modes, so this list matches the host's.
                        .filter(preset => {
                        const id = String(preset.id || '');
                        return id !== '' && !id.startsWith('dti-');
                    })
                        .map(preset => ({
                        id: String(preset.id || ''),
                        title: String(preset.name || preset.id || ''),
                        description: String(preset.description || ''),
                    }));
                }
                catch {
                    return [];
                }
            },
            listWorkspaces: () => {
                try {
                    const registry = ctx.get('workspaceRegistry');
                    return registry && typeof registry.list === 'function'
                        ? registry.list().map(workspace => ({ id: String(workspace.id), title: String(workspace.title || workspace.path || ''), path: String(workspace.path || '') }))
                        : [];
                }
                catch {
                    return [];
                }
            },
            getWorkspaceTitle: (id) => {
                try {
                    const registry = ctx.get('workspaceRegistry');
                    const workspace = registry && typeof registry.get === 'function' ? registry.get(id) : undefined;
                    return workspace && workspace.title ? String(workspace.title) : '';
                }
                catch {
                    return '';
                }
            },
            getSchedulerStatus: () => {
                try {
                    const scheduler = ctx.get('dtiScheduler');
                    return scheduler && typeof scheduler.status === 'function' ? scheduler.status() : undefined;
                }
                catch {
                    return undefined;
                }
            },
        });
        const register = () => webCtx.webServer.register({
            kind: 'prefix',
            path: PAGE_ROUTE,
            // 第一次请求等迁移完成再放行；之后直接进 dispatcher。
            handler: (req, res) => runWorkspaceMigration().catch(() => 0).then(() => pageHandler(req, res)),
        });
        if (typeof webCtx.effect === 'function')
            webCtx.effect(register, 'dti-daily-page: report data route');
        else
            register();
    });
    // Kick the repair once the domain is open; the first page request also runs
    // it, so a host that never opens the page still heals on its next boot.
    runImageAuditOnce();
    ctx.logger?.info?.('dti-daily-page: host route active at ' + PAGE_ROUTE);
}
