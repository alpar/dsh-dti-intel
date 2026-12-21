/**
 * Automation runtime assembly: task table, runner seam and own scheduler.
 *
 * Kept out of `index.ts` so the plugin entry only owns config and the wiring of
 * the three tool families. Everything here is created lazily on `apply()`.
 */
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { legacyPipelineRoot } from '../paths.js'
import { loadTemplates } from './tasks/template-engine.js'
import type { Template } from './tasks/template-engine.js'
import { createTaskStore } from './tasks/task-store.js'
import { migrateWorkspaceRecords } from './storage/workspace-migration.js'
import { removeOrphanBuiltinTasks } from './tasks/orphan-builtin-cleanup.js'
import { consolidateReports, legacyReportSources } from './reports/report-consolidate.js'
import type { TaskTable } from './tasks/task-store.js'
import { openDomainAccess } from './storage/domain-access.js'
import type { DomainTable } from './storage/domain-access.js'
import { createSourceStore } from './sources/source-store.js'
import type { SourceStore } from './sources/source-store.js'
import { createTaskService } from './tasks/task-service.js'
import { createOwnerLease } from './scheduling/owner-lease.js'
import { writeRun } from './runs/run-record.js'
import type { RunTable as RunTableLike } from './runs/run-record.js'
import type { TaskService, TaskServiceOptions } from './tasks/task-service.js'
import { createScheduler } from './scheduling/scheduler.js'
import type { Scheduler, SchedulerStateInput } from './scheduling/scheduler.js'
import { createBundleEnabledProbe } from './scheduling/bundle-probe.js'
import { runTaskInNewSession, isTaskRunning, taskRunState, bindSchedulerState } from './runs/session-runner.js'
import { runWorkspaceFor, schedulerTaskView } from './runs/session-runner-support.js'
import type { TaskRecord } from './runs/session-runner.js'
import { previousFireAt, isDue } from './scheduling/schedule-calc.js'
import { notConfigured } from './errors.js'
import { translator, resolveLocale } from './i18n.js'
import { getRuntimeConfig, taskSettingsFromRuntime } from '../config/index.js'
import type { AutomationConfig, PluginContext, ToolDeps } from './tools/types.js'
import { isObjectLike, messageOf } from '../shared/guards.js'

export interface AutomationRuntime {
  deps: ToolDeps
  /**
   * Import an older build's `tasks.json` into the storage domain.
   *
   * Exposed rather than done inside the constructor: the caller decides when
   * the one-time upgrade runs, and a host that serves no domain simply has
   * nothing to import into.
   */
  importLegacyTasks: () => Promise<number>
  /** Migrate retired scheduler watermarks on request; never runs on its own. */
  importSchedulerState: (options?: { dryRun?: boolean }) => Promise<{ imported: string[]; skipped: string[]; source: string }>
  /**
   * One-time workspace move: repoint records from the configured old path to
   * the new one. Idempotent; returns how many records changed.
   */
  migrateWorkspace: () => Promise<number>
  /**
   * Remove builtin task rows whose template no longer ships. A retired or
   * split template can leave a row pointing at nothing; such a row cannot be
   * deleted through the service (builtins are never deletable), so this startup
   * pass drops it. Idempotent; returns the ids removed.
   */
  cleanupOrphanBuiltins: () => Promise<string[]>
  /** Whether this host serves the storage domain the import would write into. */
  servesDomain: () => boolean
  /** Await the domain open so `servesDomain` reflects the real service. */
  readyDomain: () => Promise<void>
  /**
   * The domain's `runs` table.
   *
   * Run records have one home now, so callers (startup reconcile, the page)
   * read and write this table instead of scanning workspaces for JSONL files.
   */
  runTable: () => RunTableLike
  /** Source tool-system store over the same storage domain (Phase 1/2). */
  sourceStore: () => SourceStore
}

type AutomationTask = TaskRecord

/** Service lookup that also tolerates hosts where `ctx.get` is absent. */
function serviceOf(ctx: PluginContext, name: string): unknown {
  try {
    return typeof ctx.get === 'function' ? ctx.get(name) : undefined
  } catch {
    return undefined
  }
}

export function createAutomationRuntime(ctx: PluginContext, config: AutomationConfig): AutomationRuntime {
  const resolved = config
  const templateDir = resolved.templateDir
  // The plugin's own records live in the host's storage domain, the way CapGen
  // keeps `capital_automation`. Opening is async, so it starts here and every
  // reader awaits `ready()` through the accessors below.
  const domain = openDomainAccess(ctx as unknown as { get?: (name: string) => unknown; logger?: never })
  const sourceStore = createSourceStore({ table: name => domain.tableOrUndefined(name) as DomainTable | undefined })
  const t = translator(resolveLocale(resolved.locale))
  // ctx.logger may be absent in minimal hosts; never let logging break a tool call.
  const log = (level: string, message: string, detail?: unknown): void => {
    try {
      const sink = ctx.logger && ctx.logger[level]
      if (typeof sink === 'function') {
        ;(sink as (...args: unknown[]) => unknown).call(ctx.logger, detail === undefined ? message : message + ' ' + JSON.stringify(detail))
      }
    } catch { /* a broken log sink must not fail the tool call it describes */ }
  }

  async function templates(): Promise<Template[]> {
    return await loadTemplates(templateDir)
  }

  /**
   * One host table, or undefined when this host serves no storage domain.
   *
   * Awaits the open attempt so the first read sees real data rather than an
   * empty table that a later write would then overwrite.
   */
  /**
   * The plugin's own state directory, for things that cannot live in a domain.
   *
   * A cross-process lease needs a real directory with per-claim subdirectories;
   * it is plugin state, not task data, so it sits under the host's storages
   * area beside the domains rather than inside any task's workspace.
   */
  function pluginStateDir(): string {
    const home = String(process.env.DSH_HOME || '').trim()
    const base = home.length > 0 ? home : join(homedir(), '.dsh')
    return join(base, 'storages', 'dti_automation-locks')
  }

  /**
   * Where one task's run records live: inside the workspace it runs in.
   *
   * A skipped run still needs a row, and that row belongs with the task's other
   * artifacts — not in a plugin-wide directory the run itself cannot write to.
   */
  function runRootFor(_task: Record<string, unknown>): unknown {
    // Run records are persistent data: they go to the storage domain, not into
    // a workspace that may be cleaned or replaced.
    return runTable()
  }

  const memoryRuns = new Map<string, unknown>()
  const runTableProxy: RunTableLike = {
    get: key => (domain.tableOrUndefined('runs') as RunTableLike | undefined)?.get(key) ?? memoryRuns.get(key),
    put: async (key, value) => {
      const host = domain.tableOrUndefined('runs') as RunTableLike | undefined
      if (host !== undefined) { await host.put(key, value); return }
      memoryRuns.set(key, value)
    },
    delete: async key => {
      const host = domain.tableOrUndefined('runs') as RunTableLike | undefined
      if (host !== undefined) { await host.delete(key); return }
      memoryRuns.delete(key)
    },
    entries: () => (domain.tableOrUndefined('runs') as RunTableLike | undefined)?.entries() ?? memoryRuns.entries(),
  }
  /** The domain's `scheduler` table: occurrence watermarks and leases. */
  function schedulerTable(): { get(key: string): unknown; put(key: string, value: unknown): Promise<void> } | undefined {
    return domain.tableOrUndefined('scheduler') as { get(key: string): unknown; put(key: string, value: unknown): Promise<void> } | undefined
  }
  function runTable(): RunTableLike {
    return runTableProxy
  }

  /**
   * The task table.
   *
   * Resolved synchronously so the store can be constructed at `apply()` time:
   * the host's table when this host serves the domain, otherwise an in-memory
   * one. The choice is made from the service lookup alone — never by waiting on
   * an async open, because a caller that ran before the open settled would read
   * an empty table and then write over real data.
   */
  /**
   * A stable table handle that routes to the host domain once it is open.
   *
   * `apply()` is synchronous while opening a domain is not, so the store is
   * constructed before the table exists. This proxy resolves the destination on
   * every call; the store awaits `ready()` before its first read, so by then it
   * reads and writes the real table. Before that, an isolated map keeps a
   * headless or test host working.
   */
  const memoryTasks = new Map<string, unknown>()
  const taskTableProxy: TaskTable = {
    get: key => hostTaskTable()?.get(key) ?? memoryTasks.get(key),
    put: async (key, value) => {
      const host = hostTaskTable()
      if (host !== undefined) { await host.put(key, value); return }
      memoryTasks.set(key, value)
    },
    delete: async key => {
      const host = hostTaskTable()
      if (host !== undefined) { await host.delete(key); return }
      memoryTasks.delete(key)
    },
    entries: () => hostTaskTable()?.entries() ?? memoryTasks.entries(),
  }
  function hostTaskTable(): TaskTable | undefined {
    return domain.tableOrUndefined('tasks') as TaskTable | undefined
  }
  function taskTable(): TaskTable {
    return taskTableProxy
  }

  /** Read the persisted scheduler state from the domain, if it has one. */
  async function domainState(): Promise<Record<string, unknown> | undefined> {
    await domain.ready()
    const stored = (domain.tableOrUndefined('scheduler') as { get(key: string): unknown } | undefined)?.get('state')
    return isObjectLike(stored) ? stored : undefined
  }

  /** Persist scheduler state into the domain. */
  async function writeDomainState(value: Record<string, unknown>): Promise<void> {
    await domain.ready()
    await (domain.tableOrUndefined('scheduler') as { put(key: string, value: unknown): Promise<void> } | undefined)?.put('state', value)
  }

  /**
   * Every run directory this profile knows about.
   *
   * Collected from the task table rather than by scanning the filesystem: a
   * workspace a task no longer uses is not ours to walk, and a scan of `~/.dsh`
   * would be both slow and a permission problem in its own right.
   */
  function knownRunRoots(): string[] {
    if (resolved.defaultCwd) return [join(resolved.defaultCwd, 'runs')]
    return []
  }

  /**
   * S7 execution seam: one stored task -> one Runner run. The launcher is bound
   * lazily from the live host services so `apply()` stays cheap and headless.
   */
  async function runScheduledTask(taskValue: unknown): Promise<unknown> {
    const task: AutomationTask = isObjectLike(taskValue) ? taskValue : {}
    // Production path: a fresh Session in the task's Workspace, never a child
    // subagent of whatever session happened to trigger the scheduler.
    const sessionController = serviceOf(ctx, 'sessionController')
    if (isObjectLike(sessionController) && typeof sessionController.create === 'function' && typeof sessionController.prompt === 'function') {
      return runTaskInNewSession(ctx, task, {
        runRoot: runTable(),
        schedulerRoot: schedulerTable(),
        fallbackCwd: resolved.defaultCwd,
        runtime: getRuntimeConfig(),
        trigger: 'scheduled',
        profileName: 'desktop',
      })
    }
    // There is no second execution path. A run needs a Session so its record
    // lands in the domain where every page reads it; without the controller
    // there is nothing to run and nothing to record.
    throw notConfigured('sessionController is required for scheduled runs')
  }

  // The task table is host-owned data (storage domain), the single source of
  // truth since S7; the service owns CRUD and delegates execution to the Runner
  // seam above. A `tasks.json` from an older build is imported once on first
  // read, then never touched again.
  const store = createTaskStore({
    table: () => taskTable(),
    ready: () => domain.ready(),
    legacyFile: String(resolved.legacyTaskFile || ''),
  })
  let servicePromise: Promise<TaskService> | undefined
  async function service(): Promise<TaskService> {
    if (servicePromise !== undefined) return servicePromise
    servicePromise = (async () => {
      const definitions = new Map<string, unknown>()
      for (const template of await templates()) {
        definitions.set(template.id, {
          // The shipped revision, so a task can tell its definition is stale.
          version: template.version,
          category: template.category || template.cadence,
          title: template.title,
          description: template.description,
          // The authored order, not the rendered body: the body is the plugin's
          // execution scaffolding and prompt-builder emits its own run header,
          // so rendering it here both duplicated the prompt and stored one
          // run's ids and paths inside a definition that must stay static.
          instruction: template.instruction.trim(),
          // Plugin-owned scaffolding rides on the definition, with its
          // {{placeholders}} intact; prompt-builder renders them per run.
          ...(template.body.trim() ? { context: template.body.trim() } : {}),
          ...(template.output.trim() ? { output: template.output.trim() } : {}),
          trigger: {
            cadence: template.cadence,
            time: template.time,
            timeZone: template.timezone,
            weekdays: template.weekdays,
            ...(template.cadence === 'monthly' && template.dayOfMonth !== undefined ? { dayOfMonth: template.dayOfMonth } : {}),
          },
          roles: template.roles,
          limits: undefined,
          notifications: undefined,
        })
      }
      return createTaskService({
        store,
        definitions,
        defaultCwd: resolved.defaultCwd,
        profileName: 'desktop',
        settings: taskSettingsFromRuntime(),
        runTask: runScheduledTask,
        workspacePathFor: async task => (await runWorkspaceFor(ctx as never, task as never, resolved.defaultCwd)).path,
      } as TaskServiceOptions & { defaultCwd?: string })
    })()
    return servicePromise
  }

  // ── S6 own scheduler ──────────────────────────────────────────────────────
  // The local task table is the only source of truth. Nothing runs at apply()
  // time — the task table is read lazily on the first tick.
  const schedulerState = {
    lastFiredAt: {} as Record<string, unknown>,
    leases: {} as Record<string, { runId?: unknown; startedAt?: unknown }>,
    // Occurrence keys already claimed. Persisted, or a restart would re-fire an
    // instant that was already handled.
    lastHandled: {} as Record<string, string>,
    // Prepare failures that still have retry budget, keyed by task id.
    dispatchFailures: {} as Record<string, { occurrenceKey: string; attempts: number; lastError: string }>,
  }
  bindSchedulerState(schedulerState)
  let schedulerHydrated = false
  /**
   * One-time workspace move; the work lives in {@link migrateWorkspaceRecords}.
   *
   * Awaits the domain open first, because the table must exist before rows are
   * read. Empty paths (the default) make it a no-op.
   */
  async function migrateWorkspacePointers(): Promise<number> {
    await domain.ready()
    // Reports written by older builds live in their own workspaces. Copy them
    // into the default one before repointing records, so a repointed row points
    // at a file that exists. Idempotent: a second run copies nothing.
    try {
      const home = String(process.env.DSH_HOME || '').trim()
        || join(process.env.HOME || process.env.USERPROFILE || '', '.dsh')
      const target = String(resolved.workspaceMigrationTo || '').trim()
      if (target.length > 0) {
        const moved = consolidateReports(target, legacyReportSources(home))
        if (moved.copied + moved.renamed > 0) log('info', 'reports_consolidated', moved)
      }
    } catch { /* consolidation must never block startup */ }
    return migrateWorkspaceRecords({
      from: String(resolved.workspaceMigrationFrom || '').trim(),
      to: String(resolved.workspaceMigrationTo || '').trim(),
      tableOrUndefined: name => domain.tableOrUndefined(name),
      registry: getWorkspaceRegistry(),
      log,
    })
  }

  /** The host's workspace registry, or undefined when this host has none. */
  function getWorkspaceRegistry(): { list?: () => Array<{ id?: string; path?: string; title?: string }> } | undefined {
    try {
      const value = ctx.get?.('workspaceRegistry')
      return isObjectLike(value) ? value as { list?: () => Array<{ id?: string; path?: string; title?: string }> } : undefined
    } catch {
      return undefined
    }
  }

  async function hydrateSchedulerState(): Promise<void> {
    if (schedulerHydrated) return
    schedulerHydrated = true
    const state = await domainState()
    if (state !== undefined) {
      if (isObjectLike(state.lastFiredAt)) Object.assign(schedulerState.lastFiredAt, state.lastFiredAt)
      if (isObjectLike(state.leases)) Object.assign(schedulerState.leases, state.leases)
      if (isObjectLike(state.lastHandled)) Object.assign(schedulerState.lastHandled, state.lastHandled)
      if (isObjectLike(state.dispatchFailures)) Object.assign(schedulerState.dispatchFailures, state.dispatchFailures)
    }
    // Watermarks are NOT auto-imported from the retired file. A missing
    // watermark makes `isDue` treat the task as never fired and catch it up,
    // so a silent import would hide a real data gap; migrating is an explicit
    // operator action (see `importSchedulerState` on the runtime).
  }
  /**
   * Carry scheduler watermarks over from the retired file — on request only.
   *
   * This is deliberately NOT automatic. A missing watermark makes `isDue` treat
   * a task as never fired and catch it up, so an automatic import would quietly
   * paper over a real data gap; worse, it would run before an operator could see
   * that the gap existed. The caller decides when to migrate, and the report says
   * exactly what changed.
   * @returns the ids written, and the ids already current.
   */
  async function importSchedulerState(
    options: { dryRun?: boolean } = {},
  ): Promise<{ imported: string[]; skipped: string[]; source: string }> {
    const source = join(legacyPipelineRoot(), 'runs', 'scheduler.json')
    const empty = { imported: [] as string[], skipped: [] as string[], source }
    let parsed: unknown
    try {
      parsed = JSON.parse(readFileSync(source, 'utf8'))
    } catch {
      return empty
    }
    const legacy = isObjectLike(parsed) && isObjectLike(parsed.lastFiredAt) ? parsed.lastFiredAt : undefined
    if (legacy === undefined) return empty
    const imported: string[] = []
    const skipped: string[] = []
    for (const [id, at] of Object.entries(legacy)) {
      if (typeof at !== 'string' || at.length === 0) continue
      const current = schedulerState.lastFiredAt[id]
      // Only fill a gap or advance a watermark; never move one backwards.
      if (typeof current !== 'string' || at > current) {
        schedulerState.lastFiredAt[id] = at
        imported.push(id)
      } else {
        skipped.push(id)
      }
    }
    // A dry run computes the same plan and writes nothing, so the operator can
    // see the change before it lands.
    if (options.dryRun === true) return { imported, skipped, source }
    if (imported.length > 0) await persistSchedulerState()
    log('info', 'scheduler_state_imported', { imported: imported.length, skipped: skipped.length })
    return { imported, skipped, source }
  }

  async function persistSchedulerState(): Promise<void> {
    try {
      await writeDomainState({
        lastFiredAt: schedulerState.lastFiredAt,
        leases: schedulerState.leases,
        lastHandled: schedulerState.lastHandled,
        dispatchFailures: schedulerState.dispatchFailures,
      })
    } catch (error) {
      log('warn', 'scheduler_state_persist_failed', { message: messageOf(error) })
    }
  }
  async function schedulerTasks(): Promise<Array<Record<string, unknown>>> {
    await hydrateSchedulerState()
    const tasks = await (await service()).list()
    return tasks.map((task) => {
      const id = String(task.id)
      // A manual run advances the same occurrence clock. Merge both sources so
      // a page-triggered run cannot be "caught up" by the scheduler after it.
      const lastFiredAt = [schedulerState.lastFiredAt[id], taskRunState.lastFinishedAt.get(id)]
        .filter(Boolean)
        .sort()
        .pop()
      return schedulerTaskView(task as unknown as Record<string, unknown>, lastFiredAt)
    })
  }
  // One process per profile owns the schedule; the rest stand by. The lease
  // lives beside the scheduler state so both survive together.
  const ownerLease = createOwnerLease({
    directory: join(pluginStateDir(), 'owner'),
    ownerId: `owner-${process.pid}-${Math.random().toString(36).slice(2, 8)}`,
    leaseMs: Number(resolved.schedulerLeaseMs) > 0 ? Number(resolved.schedulerLeaseMs) : 30 * 60_000,
    profileKey: 'desktop',
  })
  const scheduler: Scheduler = createScheduler({
    listTasks: schedulerTasks,
    previousFireAt,
    isDue,
    log,
    now: () => new Date(),
    state: schedulerState as SchedulerStateInput,
    onStateChange: persistSchedulerState,
    runTask: runScheduledTask,
    isTaskBlocked: task => isTaskRunning(isObjectLike(task) ? task.id : undefined),
    intervalMs: resolved.schedulerIntervalMs,
    leaseMs: resolved.schedulerLeaseMs,
    ownership: ownerLease,
    keyPrefix: 'dti',
    // A scheduled run needs the session controller; ticking before it exists
    // would burn the occurrence instead of retrying it on the next tick.
    isReady: () => {
      try {
        const getService = ctx.get
        if (typeof getService !== 'function') return false
        return getService.call(ctx, 'sessionController') !== undefined
      } catch { return false }
    },
    // The plugin manager's enable switch removes this bundle from the profile
    // but does not dispose a preset fiber, so the interval started here would
    // tick forever and keep renewing the owner lease. Probe the profile's
    // bundle list each tick and stand down as soon as it no longer lists us.
    // The probe answers "is it enabled", so only an explicit `false` stops;
    // `undefined` (unknown profile layout) keeps scheduling.
    shouldStop: () => createBundleEnabledProbe({})() === false,
    // A skipped occurrence is recorded, so a gap on the board has an explanation
    // instead of looking like nothing ever happened.
    onSkipped: async (task, info) => {
      try {
        await writeRun(await runRootFor(task), {
          runId: `skipped-${String(task.id)}-${Date.now().toString(36)}`,
          taskId: String(task.id || ''),
          title: String(task.title || task.id || ''),
          status: 'skipped_overlap',
          trigger: '定时触发',
          startedAt: info.scheduledFor || new Date().toISOString(),
          finishedAt: new Date().toISOString(),
          durationMs: 0,
          errorCount: 1,
          sessionId: '',
          workspace: String(task.workspace || ''),
          workspaceTitle: String(task.workspaceTitle || ''),
          workspacePath: '',
          roles: [],
          waves: [],
          errors: [{
            phase: 'schedule',
            severity: 'warning',
            code: 'SKIPPED_OVERLAP',
            message: info.reason === 'already_handled'
              ? '该调度点此前已处理，本次不重复触发。'
              : '上一次运行尚未结束，本调度点跳过。',
            at: new Date().toISOString(),
          }],
        })
      } catch { /* recording a skip must never break the tick */ }
    },
    onDispatchFailed: async (task, info) => {
      try {
        const finishedAt = new Date().toISOString()
        await writeRun(await runRootFor(task), {
          runId: info.runId,
          taskId: String(task.id || ''),
          title: String(task.title || task.id || ''),
          status: 'failed',
          trigger: '定时触发',
          startedAt: info.scheduledFor || finishedAt,
          finishedAt,
          durationMs: 0,
          errorCount: 1,
          sessionId: '',
          workspace: String(task.workspace || ''),
          workspaceTitle: String(task.workspaceTitle || ''),
          workspacePath: '',
          roles: [],
          waves: [],
          errors: [{
            phase: 'schedule',
            severity: 'error',
            code: 'DISPATCH_FAILED',
            message: `调度派发连续失败（${info.attempts} 次）：${info.lastError}`,
            at: finishedAt,
          }],
        })
      } catch { /* failure reporting must never break the scheduler */ }
    },
  })
  try { ctx.dtiScheduler = scheduler } catch { /* host ctx may be read-only */ }
  const startScheduler = (): (() => void) => {
    scheduler.start({ intervalMs: resolved.schedulerIntervalMs })
    return () => { scheduler.stop() }
  }
  if (typeof ctx.effect === 'function') ctx.effect(startScheduler, 'dti-scheduler')
  else startScheduler()

  /**
   * Drop builtin rows whose template is gone; see
   * {@link removeOrphanBuiltinTasks}. The live id set comes from the same
   * template list the definitions are built from, so a row is kept exactly
   * when its definition exists.
   */
  async function cleanupOrphanBuiltinTasks(): Promise<string[]> {
    await domain.ready()
    if (!domain.served) return []
    try {
      const live = await templates()
      const result = await removeOrphanBuiltinTasks({
        tableOrUndefined: () => domain.tableOrUndefined('tasks') as never,
        templateIds: () => live.map(template => template.id),
        log: (level, message, detail) => log(level, message, detail),
      })
      return result.removed
    } catch {
      // Cleanup is best-effort: a table that cannot be read must not stop boot.
      return []
    }
  }

  return {
    importLegacyTasks: () => store.importLegacy(),
    cleanupOrphanBuiltins: () => cleanupOrphanBuiltinTasks(),
    importSchedulerState,
    migrateWorkspace: () => migrateWorkspacePointers(),
    servesDomain: () => domain.served,
    readyDomain: () => domain.ready(),
    runTable,
    sourceStore: () => sourceStore,
    deps: {
      t,
      log,
      templates,
      service,
      config: { timezone: resolved.timezone },
      // Startup reconcile has to visit every workspace that owns run records:
      // there is no single directory they all live under any more.
      runRoots: () => knownRunRoots(),
      credentials: ctx.credentials,
      importSchedulerState,
    },
  }
}
