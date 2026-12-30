/**
 * PageContext: everything the route services may touch, assembled once by
 * `createPageHandler`. Services receive this object instead of importing the
 * host plugin context, so they stay testable with a plain object.
 */
import { join } from 'node:path';
import { createTaskStore } from '../../automation/tasks/task-store.js';
import { createPageStorage } from './page-storage.js';
import { bindReportIndex } from '../../automation/runs/session-runner-support.js';
import { readAutoResumeEvidence, readTurnSegmentsFromLog } from '../../automation/runs/session-log.js';
import { getRuntimeConfig, taskSettingsFromRuntime } from '../../config/index.js';
import { createTaskService } from '../../automation/tasks/task-service.js';
import { normalizeRunStatus } from '../../automation/runs/run-status.js';
import { nextFireAt } from '../../automation/scheduling/schedule-calc.js';
import { openInDefaultBrowser } from '../open-path.js';
import { compareTemplates, describeTrigger, listMarkdownTemplates, listTemplates, readRunHistory, } from '../server/index.js';
/** Human-readable trigger, reusing the page's one formatter. */
function triggerText(trigger) {
    const t = trigger && typeof trigger === 'object' ? trigger : {};
    // "Last day" has no cron spelling, so writing 28 into the expression and
    // letting the formatter read it back would print a concrete 28th. Say it
    // directly instead.
    if (t.cadence === 'monthly' && t.dayOfMonth === 'last') {
        const time = String(t.time || '08:00').slice(0, 5);
        const zone = t.timeZone ? ' · ' + String(t.timeZone) : '';
        return '每月月末 ' + time + zone;
    }
    const monthlyExpression = t.cadence === 'monthly'
        ? (String(t.time || '08:00').split(':').reverse().join(' ') + ' '
            + String(t.dayOfMonth || 1) + ' * *')
        : undefined;
    return describeTrigger({
        kind: t.cadence === 'monthly' ? 'cron' : t.cadence,
        time: t.time,
        timeZone: t.timeZone,
        weekdays: t.weekdays,
        expression: monthlyExpression,
    }) || '—';
}
/** Convert the page's host timing union back into a DTI trigger. */
function convertTriggerFromTiming(timing, fallbackZone) {
    const t = timing && typeof timing === 'object' ? timing : undefined;
    if (t === undefined)
        return undefined;
    const blockOf = (value) => (value && typeof value === 'object' ? value : {});
    const zoneOf = (block) => String(block.time_zone || fallbackZone || 'Asia/Shanghai');
    const hhmm = (value) => String(value || '').slice(0, 5);
    const weekly = blockOf(t.weekly);
    if (t.kind === 'weekly' && t.weekly) {
        return {
            cadence: 'weekly',
            time: hhmm(weekly.time),
            timeZone: zoneOf(weekly),
            weekdays: Array.isArray(weekly.weekdays) ? weekly.weekdays : [],
        };
    }
    const cron = blockOf(t.cron);
    if (t.kind === 'cron' && t.cron) {
        const parts = String(cron.expression || '').trim().split(/\s+/);
        const minute = Number(parts[0]);
        const hour = Number(parts[1]);
        const dom = parts[2];
        return {
            cadence: 'monthly',
            time: String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0'),
            timeZone: zoneOf(cron),
            dayOfMonth: Number(dom) || 1,
        };
    }
    const daily = blockOf(t.daily);
    if (t.kind === 'daily' && t.daily)
        return { cadence: 'daily', time: hhmm(daily.time), timeZone: zoneOf(daily) };
    const at = blockOf(t.at);
    if (t.kind === 'at' && t.at)
        return { cadence: 'daily', time: hhmm(at.time), timeZone: zoneOf(at) };
    return undefined;
}
/** Resolve one local task into the row shape the page has always rendered. */
function toPageTask(_svc, model, workspaceTitle) {
    const next = nextFireAt(model.trigger, new Date());
    const status = model.state === 'active' ? 'active' : 'paused';
    return {
        id: model.id,
        title: model.title,
        status,
        enabled: status === 'active',
        running: false,
        kind: model.trigger?.cadence || 'daily',
        trigger: triggerText(model.trigger),
        scheduledAt: next ? next.toISOString() : '',
        nextRunAt: next ? next.toISOString() : '',
        time: model.trigger?.time || '',
        weekdays: model.trigger?.weekdays || [],
        dayOfMonth: model.trigger?.dayOfMonth,
        timeZone: model.trigger?.timeZone || '',
        createdAt: model.createdAt,
        updatedAt: model.updatedAt,
        description: model.description,
        // The stored order may sit on any of these fields depending on how the
        // task was created; the assembled prompt is no longer shipped with the row.
        instruction: (model.instruction
            || String(model.prompt || '')
            || String(model.summary || '')
            || model.title || ''),
        origin: model.origin,
        state: model.state,
        category: model.category,
        workspace: model.workspace || '',
        workspaceTitle: workspaceTitle || model.workspaceTitle || '',
        mode: model.mode || 'dsh-dti-intel',
        effectiveLimits: model.effectiveLimits,
        sourceBuiltinId: model.sourceBuiltinId,
        notifications: model.notifications,
    };
}
/** Assemble the page context once; services never re-derive these paths. */
export function createPageContext(options) {
    const workspaceRoot = String(options.workspaceRoot || '');
    // Scan bound, not a page size: the Runs list pages by cursor, so the read
    // must be able to reach past the first page. CapGen reads 2 000 rows for the
    // same reason. A 40-row scan made "load more" unreachable — page one was the
    // whole history.
    const runScanLimit = 2000;
    const profileName = String(options.profileName || 'desktop');
    const defaultSchedule = typeof options.getDefaultSchedule === 'function'
        ? options.getDefaultSchedule()
        : { daily: '08:00', weekly: 'MON 09:00' };
    const reportRoot = join(workspaceRoot, 'reports');
    const logRoot = join(workspaceRoot, 'logs');
    // Run records are persistent data and live in the storage domain; `runRoot`
    // is that table (a test fixture may still pass a directory).
    const runRoot = options.runRoot ?? join(workspaceRoot, 'runs');
    // Scheduler watermarks are their own domain table, not part of the run rows.
    const schedulerRoot = options.schedulerRoot ?? runRoot;
    const templateRoot = join(workspaceRoot, 'templates');
    const bundledTemplateRoot = String(options.bundledTemplateRoot || '');
    const listWorkspaces = typeof options.listWorkspaces === 'function' ? options.listWorkspaces : () => [];
    const getWorkspaceTitleOption = typeof options.getWorkspaceTitle === 'function' ? options.getWorkspaceTitle : undefined;
    const listModesOption = typeof options.listModes === 'function' ? options.listModes : async () => [];
    const getSessionController = typeof options.getSessionController === 'function'
        ? options.getSessionController
        : () => undefined;
    const getSessionQuery = typeof options.getSessionQuery === 'function'
        ? options.getSessionQuery
        : () => undefined;
    const autoResumeOf = (sessionId, runId) => {
        try {
            const injected = options.sessionsRoot;
            const root = typeof injected === 'function'
                ? String(injected())
                : String(injected || '');
            // No injected root means a test fixture or minimal host: stay silent
            // rather than scanning the developer's real session directory.
            if (root.length === 0)
                return undefined;
            return readAutoResumeEvidence(root, sessionId, runId);
        }
        catch {
            return undefined;
        }
    };
    const turnSegmentsOf = (sessionId) => {
        try {
            const injected = options.sessionsRoot;
            const root = typeof injected === 'function'
                ? String(injected())
                : String(injected || '');
            if (root.length === 0)
                return [];
            return readTurnSegmentsFromLog(root, sessionId);
        }
        catch {
            return [];
        }
    };
    const getCostMeter = typeof options.getCostMeter === 'function'
        ? options.getCostMeter
        : () => undefined;
    // Absent in a minimal host or a test fixture: the credentials routes answer
    // "unavailable" instead of pretending a secret was written.
    const getCredentials = typeof options.getCredentials === 'function'
        ? options.getCredentials
        : () => undefined;
    const sourceStore = options.sourceStore;
    const probeSourceOption = typeof options.probeSource === 'function' ? options.probeSource : undefined;
    const probeEntriesOption = typeof options.probeEntries === 'function' ? options.probeEntries : undefined;
    // A minimal host (or a test fixture) may expose no Agent registry; then there
    // is no way to stop descendants, and the cancel route falls back to the root.
    const stopSessionOption = typeof options.stopSession === 'function'
        ? options.stopSession
        : () => false;
    const openPathOption = typeof options.openPath === 'function'
        ? options.openPath
        : openInDefaultBrowser;
    // Merge bundled markdown templates with the pipeline's own JSON ones.
    const listAllTemplates = () => {
        const seen = new Map();
        for (const row of listTemplates(templateRoot))
            seen.set(row.id, row);
        if (bundledTemplateRoot) {
            for (const row of listMarkdownTemplates(bundledTemplateRoot))
                seen.set(row.id, row);
        }
        return [...seen.values()].sort(compareTemplates);
    };
    // Storage (tables, workspaces, report index) is one seam, built once.
    const storage = createPageStorage({
        workspaceRoot,
        taskTable: options.taskTable,
        reportTable: options.reportTable,
        runRoot: options.runRoot,
        schedulerRoot: options.schedulerRoot,
        taskReady: options.taskReady,
        listWorkspaces,
        tasks: async () => (await getTaskService()).list(),
    });
    const readyRuns = storage.ready;
    const syncRunSessionLinks = storage.syncRunSessionLinks;
    const runRoots = storage.runRoots;
    const reportRoots = storage.reportRoots;
    const syncReportIndex = storage.syncReportIndex;
    const reportIndex = storage.reportIndex;
    // The run path counts editions from the same persisted index the board reads.
    // Scanning the workspace there instead gave one report two issue numbers once
    // a task changed workspace. Headless callers get no reader and keep the scan.
    bindReportIndex(reportIndex);
    // The local task table is the single source of truth (S7).
    let taskServicePromise;
    // The task table is host-owned data, shared with the automation plane: one
    // domain, so the page and the scheduler can never disagree about it. A caller
    // that injected no table (a test fixture, a minimal host) gets an isolated
    // in-memory table rather than reaching into the live one.
    // Warm the domain open at construction: the first request would otherwise
    // read run records before the async open settled and answer an empty list.
    if (typeof options.taskReady === 'function')
        void options.taskReady().catch(() => { });
    const taskStore = createTaskStore({
        table: () => storage.taskTable,
        ready: typeof options.taskReady === 'function' ? options.taskReady : undefined,
        // A workspace-local `tasks.json` is the per-workspace upgrade source; an
        // explicit option wins so a caller can point at the old fixed root.
        legacyFile: options.legacyTaskFile ?? (workspaceRoot ? join(workspaceRoot, 'tasks.json') : undefined),
    });
    /**
     * The workspace path a task runs in.
     *
     * A task stores a workspace id; the path lives in the host's registry. A task
     * that names no workspace follows the default workspace from the plugin
     * config page (the same rule the runner applies), then the page root.
     */
    function workspacePathOf(id) {
        const declared = String(id || '');
        const wanted = declared || String(getRuntimeConfig().defaultWorkspace || '');
        if (wanted.length > 0) {
            if (wanted.startsWith('/'))
                return wanted;
            for (const row of listWorkspaces()) {
                if (row && String(row.id) === wanted)
                    return String(row.path || '');
            }
            const title = getWorkspaceTitleOption ? String(getWorkspaceTitleOption(wanted) || '') : '';
            if (title.length > 0) {
                for (const row of listWorkspaces()) {
                    if (row && String(row.title) === title)
                        return String(row.path || '');
                }
            }
        }
        return workspaceRoot;
    }
    const getTaskService = () => {
        if (taskServicePromise !== undefined)
            return taskServicePromise;
        taskServicePromise = (async () => {
            // One-time upgrade: a workspace that still holds an old `tasks.json` gets
            // its rows imported before the first read. Idempotent, so a restart is safe.
            await taskStore.importLegacy();
            const definitions = new Map();
            for (const row of listAllTemplates()) {
                const meta = row;
                definitions.set(row.id, {
                    // The shipped revision, so a task can tell its definition is stale.
                    version: Number.isFinite(Number(row.version)) ? Number(row.version) : 1,
                    category: row.category || row.cadence || 'daily',
                    title: row.title,
                    description: row.summary || '',
                    // The instruction is the authored order, never the rendered body.
                    // The body carries {{date}}/{{runId}}; baking it here showed a template
                    // a run prompt with today's date and a run id.
                    instruction: row.instruction || row.prompt || row.summary || row.title,
                    // The plugin-owned scaffolding lives on the definition, not copied
                    // into every task: prompt-builder renders its placeholders per run,
                    // and a template fix reaches every task that never edited it.
                    ...(row.body && String(row.body).trim() ? { context: String(row.body).trim() } : {}),
                    ...(row.output && String(row.output).trim() ? { output: String(row.output).trim() } : {}),
                    trigger: {
                        cadence: row.cadence || 'daily',
                        time: row.time || (row.cadence === 'weekly'
                            ? (String(defaultSchedule.weekly).split(' ').pop() || '09:00')
                            : defaultSchedule.daily),
                        timeZone: row.timeZone || 'Asia/Shanghai',
                        weekdays: row.weekdays || [],
                        // A monthly definition without its day silently fires on the 1st.
                        ...(row.cadence === 'monthly' && row.dayOfMonth !== undefined ? { dayOfMonth: row.dayOfMonth } : {}),
                    },
                    roles: meta.roles,
                    limits: undefined,
                    notifications: undefined,
                });
            }
            return createTaskService({
                store: taskStore,
                definitions,
                profileName: 'desktop',
                settings: taskSettingsFromRuntime(),
                runTask: options.runTask,
                // The preview must show the workspace a run would actually use; without
                // this the stored paths kept pointing at the retired fixed root.
                workspacePathFor: task => workspacePathOf(task.workspace || ''),
            });
        })();
        return taskServicePromise;
    };
    const listPageTasks = async () => {
        const svc = await getTaskService();
        const models = await svc.list();
        const runs = readRunHistory(runRoot, 500);
        const activeTaskIds = new Set(runs
            .filter(run => normalizeRunStatus(run.status) === 'running')
            .map(run => String(run.taskId || '')));
        // Most recent run per task; readRunHistory is already sorted and deduped.
        const lastRunByTask = new Map();
        for (const run of runs) {
            const id = String(run.taskId || '');
            if (id && !lastRunByTask.has(id))
                lastRunByTask.set(id, run);
        }
        const rows = [];
        for (const model of models) {
            if (model.state === 'dormant')
                continue;
            try {
                const lastRun = lastRunByTask.get(String(model.id));
                const workspaceTitle = getWorkspaceTitleOption !== undefined ? String(getWorkspaceTitleOption(model.workspace) || '') : '';
                rows.push({
                    ...toPageTask(svc, model, workspaceTitle),
                    // Carry the session id: cancelling a live run needs it, and the host's
                    // delivery record does not supply one. Without it the task list can
                    // show a run but offers no way to stop it.
                    lastDelivery: lastRun
                        ? {
                            deliveredAt: lastRun.startedAt,
                            status: String(lastRun.status),
                            targetSessionId: String(lastRun.sessionId ?? ''),
                        }
                        : null,
                    lastDeliveryStatus: lastRun ? String(lastRun.status) : '',
                    running: activeTaskIds.has(String(model.id)),
                });
            }
            catch {
                /* one malformed task must not take down the whole home page */
            }
        }
        return rows;
    };
    /**
     * The template catalog is the dormant slice of the same task table. Rows are
     * resolved exactly like live tasks, so the one detail view renders them too.
     */
    const listPageTemplates = async () => {
        const svc = await getTaskService();
        const models = await svc.listTemplates();
        return models.map(model => ({
            ...toPageTask(svc, model, ''),
            lastDelivery: null,
            lastDeliveryStatus: '',
            running: false,
        }));
    };
    return {
        workspaceRoot,
        reportRoot,
        reportRoots,
        syncReportIndex,
        reportIndex,
        readyRuns,
        syncRunSessionLinks,
        schedulerRoot,
        runRoots,
        logRoot,
        runRoot,
        templateRoot,
        bundledTemplateRoot,
        runScanLimit,
        profileName,
        hostCapabilities: () => {
            try {
                return options.getHostCapabilities?.() ?? {};
            }
            catch {
                return {};
            }
        },
        defaultSchedule,
        taskStore,
        getTaskService,
        listPageTasks,
        listPageTemplates,
        listAllTemplates,
        triggerFromTiming: convertTriggerFromTiming,
        listWorkspaces: () => {
            let workspaces = [];
            try {
                workspaces = listWorkspaces();
            }
            catch {
                workspaces = [];
            }
            return Array.isArray(workspaces) ? workspaces : [];
        },
        getWorkspaceTitle: (id) => {
            if (getWorkspaceTitleOption === undefined)
                return '';
            try {
                return String(getWorkspaceTitleOption(id) || '');
            }
            catch {
                return '';
            }
        },
        listModes: async () => {
            let modes = [];
            try {
                modes = await listModesOption();
            }
            catch {
                modes = [];
            }
            return Array.isArray(modes) ? modes : [];
        },
        getSessionController,
        getSessionQuery,
        autoResumeOf,
        turnSegmentsOf,
        getCostMeter,
        getCredentials,
        ...(sourceStore === undefined ? {} : { sourceStore }),
        ...(probeSourceOption === undefined ? {} : { probeSource: probeSourceOption }),
        ...(probeEntriesOption === undefined ? {} : { probeEntries: probeEntriesOption }),
        stopSession: async (sessionId) => {
            try {
                const result = await stopSessionOption(sessionId);
                // A host wiring an older boolean is still valid: true means it was
                // cancelled, false means it never found the Agent.
                if (typeof result === 'boolean')
                    return { found: result, canceled: result, status: result ? 'running' : 'absent' };
                return result;
            }
            catch {
                return { found: false, canceled: false, status: 'error' };
            }
        },
        openPath: (filePath) => openPathOption(filePath),
        ...(typeof options.getSchedulerStatus === 'function' ? { getSchedulerStatus: options.getSchedulerStatus } : {}),
    };
}
