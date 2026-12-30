/**
 * PageContext: everything the route services may touch, assembled once by
 * `createPageHandler`. Services receive this object instead of importing the
 * host plugin context, so they stay testable with a plain object.
 */
import { join } from 'node:path'
import type { IncomingMessage } from 'node:http'

import { createTaskStore, type TaskStore } from '../../automation/tasks/task-store.js'
import type { SourceStore } from '../../automation/sources/source-store.js'
import type { EntryProbeRecord, ProbeResult } from '../../automation/sources/types.js'
import { createPageStorage } from './page-storage.js'
import { bindReportIndex } from '../../automation/runs/session-runner-support.js'
import type { StopTreeResult } from '../../automation/runs/session-tree.js'
import { readAutoResumeEvidence, readTurnSegmentsFromLog, type AutoResumeEvidence, type TurnSpan } from '../../automation/runs/session-log.js'
import { getRuntimeConfig, taskSettingsFromRuntime } from '../../config/index.js'
import { createTaskService, type TaskService } from '../../automation/tasks/task-service.js'
import { normalizeRunStatus } from '../../automation/runs/run-status.js'
import { nextFireAt } from '../../automation/scheduling/schedule-calc.js'
import type { ResolvedTask, TaskTrigger } from '../../automation/tasks/task-model.js'
import { openInDefaultBrowser } from '../open-path.js'
import {
  compareTemplates,
  describeTrigger,
  listMarkdownTemplates,
  listTemplates,
  readRunHistory,
  type ReportRow,
  type TemplateRow,
} from '../server/index.js'

/** A page task row: the shape the Tasks tab has always rendered. */
export interface PageTaskRow {
  id: string
  title: string
  status: 'active' | 'paused'
  enabled: boolean
  running: boolean
  lastDeliveryStatus: string
  kind: string
  trigger: string
  scheduledAt: string
  nextRunAt: string
  time: string
  weekdays: number[]
  dayOfMonth: number | 'last' | undefined
  timeZone: string
  lastDelivery: { deliveredAt: string; status: string; targetSessionId?: string } | null
  createdAt: string
  updatedAt: string
  description: string
  instruction: string
  origin: string
  state: string
  category: string
  workspace: string
  workspaceTitle: string
  mode: string
  effectiveLimits: unknown
  sourceBuiltinId: string | undefined
  notifications: unknown
}

/** Minimal session-controller surface used by the cancel route. */
export interface SessionControllerLike {
  cancel?: (input: { sessionId: string }) => unknown
}

/**
 * The host credentials service surface the settings page uses.
 *
 * Write-only by design: `describe` answers status and a mask, never the value,
 * so a page read cannot leak a token into the browser or a log line.
 */
export interface CredentialServiceLike {
  describe(ref: string): Promise<unknown>
  set(ref: string, value: string): Promise<unknown>
  unset(ref: string): Promise<unknown>
}

/** Result of the page authorizer: 401/403/undefined. */
export type AuthorizeFn = (req: IncomingMessage) => number | undefined

/** Options accepted by `createPageHandler`; unknown keys are ignored (legacy callers). */
export interface PageHandlerOptions {
  /** Workspace whose reports/runs/logs the page reads. */
  workspaceRoot?: unknown
  /** The host's `tasks` table (storage domain); shared with the automation plane. */
  taskTable?: unknown
  /** Awaited before the first table read, so an async domain open is visible. */
  taskReady?: unknown
  /** The host's `reports` index table; absent means the page scans instead. */
  reportTable?: unknown
  /** The host's `runs` table; absent means a directory of JSONL (tests). */
  runRoot?: unknown
  /** The host's `scheduler` table; absent falls back to `runRoot`. */
  schedulerRoot?: unknown
  /** A `tasks.json` from an older build, imported once when the table is empty. */
  legacyTaskFile?: unknown
  bundledTemplateRoot?: unknown
  runTask?: (task: ResolvedTask) => unknown
  listWorkspaces?: () => unknown
  getWorkspaceTitle?: (id: string) => unknown
  listModes?: () => Promise<unknown> | unknown
  authorize?: AuthorizeFn
  /** Open one host file in its default application; tests inject a stub. */
  openPath?: (filePath: string) => Promise<void> | void
  getSessionController?: () => SessionControllerLike | undefined
  /** Host session directory (light cached headers) for whole-tree cost joins. */
  getSessionQuery?: () => unknown
  /** Session-log root; tests inject a fixture, production follows DSH_HOME. */
  sessionsRoot?: unknown
  /** dsh-cost-meter's service, when that plugin is mounted. */
  getCostMeter?: () => unknown
  /** The host credentials service, when this profile exposes one. */
  getCredentials?: () => CredentialServiceLike | undefined
  /**
   * Stop a session together with its subagent descendants and await the drain.
   * Cancelling a task run needs this: the root session's own turn is not the
   * whole run, and a live child would otherwise wake it again.
   *
   * The result distinguishes the two ways this can miss, because they mean
   * different things to a user: no Agent at all (`found: false`) versus an
   * Agent that simply holds no live turn (`found: true, canceled: false`).
   */
  stopSession?: (sessionId: string) => Promise<StopTreeResult> | StopTreeResult
  getSchedulerStatus?: () => unknown
  getHostCapabilities?: () => Record<string, unknown>
  /** Source console store, shared with the automation plane's source gateway. */
  sourceStore?: unknown
  /** Runs one adapter probe for the console's probe route. */
  probeSource?: (sourceId: string) => Promise<ProbeResult | undefined>
  /**
   * Fetches every entry page of a manual channel.
   *
   * Kept separate from `probeSource` because the per-URL results must reach the
   * store, and because the page host owns the fetch dependencies (adapter,
   * credentials, timeout). The page layer only persists what this returns.
   */
  probeEntries?: (sourceId: string, onEntryDone?: (entry: EntryProbeRecord, done: number, total: number) => void) => Promise<{ probe: ProbeResult; entries: Record<string, EntryProbeRecord>; entriesAt: string } | undefined>
  [key: string]: unknown
}

/** One dispatched request; `body()` is lazy so read-only routes never buffer. */
export interface PageRequest {
  readonly method: 'GET' | 'POST'
  readonly url: URL
  readonly params: Readonly<Record<string, string>>
  body(): Promise<Record<string, unknown>>
  json(status: number, body: unknown): void
  html(status: number, body: string): void
}

export type PageHandler = (request: PageRequest) => Promise<void> | void
export type PageHandlers = Record<string, PageHandler>

/** The shared dependency slice every service factory receives. */
export interface PageContext {
  /**
   * The workspace the page reads run artifacts from. Reports, runs and logs are
   * workspace-owned, so this is one workspace, not a plugin-wide root.
   */
  readonly workspaceRoot: string
  readonly reportRoot: string
  /**
   * Every workspace that may own reports, derived from the task table.
   *
   * A run writes into its own workspace, so the board has to look across all of
   * them; a single directory no longer describes where reports live.
   */
  reportRoots(): Promise<string[]>
  /** Refresh the report index in the storage domain from the workspaces. */
  syncReportIndex(): Promise<void>
  /** The report index rows, newest first. */
  reportIndex(): Promise<ReportRow[]>
  /** Await the storage domain before reading run records. */
  readyRuns(): Promise<void>
  /** Repair run rows whose session pointer is missing (once per process). */
  syncRunSessionLinks(): Promise<void>
  /** The domain's `scheduler` table. */
  readonly schedulerRoot: { get(key: string): unknown } | undefined
  /** Every workspace that may own a report or a log, derived from the task table. */
  runRoots(): Promise<string[]>
  readonly logRoot: string
  /** The domain's `runs` table: the only source of run records. */
  readonly runRoot: { get(key: string): unknown; entries(): IterableIterator<[string, unknown]> } | undefined
  readonly templateRoot: string
  readonly bundledTemplateRoot: string
  readonly runScanLimit: number
  readonly profileName: string
  hostCapabilities(): Record<string, unknown>
  readonly taskStore: TaskStore
  getTaskService(): Promise<TaskService>
  listPageTasks(): Promise<PageTaskRow[]>
  /** Dormant builtin rows for the template catalog, task-shaped. */
  listPageTemplates(): Promise<PageTaskRow[]>
  listAllTemplates(): TemplateRow[]
  triggerFromTiming(timing: unknown, fallbackZone?: string): TaskTrigger | undefined
  listWorkspaces(): unknown[]
  getWorkspaceTitle(id: string): string
  listModes(): Promise<unknown[]>
  getSessionController(): SessionControllerLike | undefined
  /** Host session directory for whole-tree cost joins, when the host exposes it. */
  getSessionQuery(): unknown
  /** Host auto-resume evidence for one session, read from its durable log. */
  autoResumeOf(sessionId: string, runId?: string): AutoResumeEvidence | undefined
  /** Per-turn spans for one session, read from its durable log when a run record lacks them. */
  turnSegmentsOf(sessionId: string): TurnSpan[]
  /** dsh-cost-meter's service, or undefined when that plugin is not installed. */
  getCostMeter(): unknown
  /**
   * The host credentials service (encrypted record store), or undefined when
   * this profile has none. The settings page writes secrets through it so a
   * token never travels as an environment variable or an argv entry.
   */
  getCredentials(): CredentialServiceLike | undefined
  /**
   * Stop a live session *and the subagent sessions it spawned*, then wait for
   * that tree to drain.
   *
   * A task run is a tree, not one session: the lead session delegates work to
   * subagents, which are independent host sessions. `sessionController.cancel`
   * only stops the session it is given, so cancelling the root left children
   * running — and their completion notices later woke the cancelled run into a
   * second, full turn. This mirrors CapGen's runner: cancel the root, then
   * `subagents.drainDescendants([root])`, which closes tree admission so a
   * late child notice is injected instead of waking the session. The result
   * separates "no live Agent for the id" (fall back to the controller) from
   * "Agent found but idle" (nothing left to cancel, so do not claim success).
   */
  stopSession(sessionId: string): Promise<StopTreeResult>
  /** Hand one rendered report file to the OS default browser. */
  openPath(filePath: string): Promise<void> | void
  getSchedulerStatus?(): unknown
  getDefaultSchedule?(): { daily: string; weekly: string }
  readonly defaultSchedule: { daily: string; weekly: string }
  /** Source console store (shared with the source gateway). */
  readonly sourceStore?: SourceStore
  /** Runs one source probe via its adapter; undefined when no probe exists. */
  probeSource?(sourceId: string): Promise<ProbeResult | undefined>
  /** Fetches every entry page of a manual channel and returns per-URL results. */
  probeEntries?(sourceId: string, onEntryDone?: (entry: EntryProbeRecord, done: number, total: number) => void): Promise<{ probe: ProbeResult; entries: Record<string, EntryProbeRecord>; entriesAt: string } | undefined>
}

/** Human-readable trigger, reusing the page's one formatter. */
function triggerText(trigger: unknown): string {
  const t = trigger && typeof trigger === 'object' ? (trigger as Record<string, unknown>) : {}
  // "Last day" has no cron spelling, so writing 28 into the expression and
  // letting the formatter read it back would print a concrete 28th. Say it
  // directly instead.
  if (t.cadence === 'monthly' && t.dayOfMonth === 'last') {
    const time = String(t.time || '08:00').slice(0, 5)
    const zone = t.timeZone ? ' · ' + String(t.timeZone) : ''
    return '每月月末 ' + time + zone
  }
  const monthlyExpression = t.cadence === 'monthly'
    ? (String(t.time || '08:00').split(':').reverse().join(' ') + ' '
      + String(t.dayOfMonth || 1) + ' * *')
    : undefined
  return describeTrigger({
    kind: t.cadence === 'monthly' ? 'cron' : t.cadence,
    time: t.time,
    timeZone: t.timeZone,
    weekdays: t.weekdays,
    expression: monthlyExpression,
  }) || '—'
}

/** Convert the page's host timing union back into a DTI trigger. */
function convertTriggerFromTiming(timing: unknown, fallbackZone?: string): TaskTrigger | undefined {
  const t = timing && typeof timing === 'object' ? (timing as Record<string, unknown>) : undefined
  if (t === undefined) return undefined
  const blockOf = (value: unknown): Record<string, unknown> => (value && typeof value === 'object' ? value as Record<string, unknown> : {})
  const zoneOf = (block: Record<string, unknown>): string => String(block.time_zone || fallbackZone || 'Asia/Shanghai')
  const hhmm = (value: unknown): string => String(value || '').slice(0, 5)
  const weekly = blockOf(t.weekly)
  if (t.kind === 'weekly' && t.weekly) {
    return {
      cadence: 'weekly',
      time: hhmm(weekly.time),
      timeZone: zoneOf(weekly),
      weekdays: Array.isArray(weekly.weekdays) ? weekly.weekdays as number[] : [],
    }
  }
  const cron = blockOf(t.cron)
  if (t.kind === 'cron' && t.cron) {
    const parts = String(cron.expression || '').trim().split(/\s+/)
    const minute = Number(parts[0])
    const hour = Number(parts[1])
    const dom = parts[2]
    return {
      cadence: 'monthly',
      time: String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0'),
      timeZone: zoneOf(cron),
      dayOfMonth: Number(dom) || 1,
    }
  }
  const daily = blockOf(t.daily)
  if (t.kind === 'daily' && t.daily) return { cadence: 'daily', time: hhmm(daily.time), timeZone: zoneOf(daily) }
  const at = blockOf(t.at)
  if (t.kind === 'at' && t.at) return { cadence: 'daily', time: hhmm(at.time), timeZone: zoneOf(at) }
  return undefined
}

/** Resolve one local task into the row shape the page has always rendered. */
function toPageTask(_svc: TaskService, model: ResolvedTask, workspaceTitle: string): Omit<PageTaskRow, 'lastDelivery' | 'lastDeliveryStatus'> {
  const next = nextFireAt(model.trigger, new Date())
  const status = model.state === 'active' ? 'active' : 'paused'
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
      || String((model as unknown as Record<string, unknown>).prompt || '')
      || String((model as unknown as Record<string, unknown>).summary || '')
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
  }
}


/** Assemble the page context once; services never re-derive these paths. */
export function createPageContext(options: PageHandlerOptions): PageContext {
  const workspaceRoot = String(options.workspaceRoot || '')
  // Scan bound, not a page size: the Runs list pages by cursor, so the read
  // must be able to reach past the first page. CapGen reads 2 000 rows for the
  // same reason. A 40-row scan made "load more" unreachable — page one was the
  // whole history.
  const runScanLimit = 2000
  const profileName = String(options.profileName || 'desktop')
  const defaultSchedule = typeof options.getDefaultSchedule === 'function'
    ? options.getDefaultSchedule()
    : { daily: '08:00', weekly: 'MON 09:00' }
  const reportRoot = join(workspaceRoot, 'reports')
  const logRoot = join(workspaceRoot, 'logs')
  // Run records are persistent data and live in the storage domain; `runRoot`
  // is that table (a test fixture may still pass a directory).
  const runRoot = (options.runRoot as never) ?? join(workspaceRoot, 'runs')
  // Scheduler watermarks are their own domain table, not part of the run rows.
  const schedulerRoot = (options.schedulerRoot as never) ?? runRoot
  const templateRoot = join(workspaceRoot, 'templates')
  const bundledTemplateRoot = String(options.bundledTemplateRoot || '')
  const listWorkspaces = typeof options.listWorkspaces === 'function' ? options.listWorkspaces : () => []
  const getWorkspaceTitleOption = typeof options.getWorkspaceTitle === 'function' ? options.getWorkspaceTitle : undefined
  const listModesOption = typeof options.listModes === 'function' ? options.listModes : async () => []
  const getSessionController = typeof options.getSessionController === 'function'
    ? options.getSessionController
    : () => undefined
  const getSessionQuery = typeof options.getSessionQuery === 'function'
    ? options.getSessionQuery
    : () => undefined
  const autoResumeOf = (sessionId: string, runId?: string): AutoResumeEvidence | undefined => {
    try {
      const injected = options.sessionsRoot
      const root = typeof injected === 'function'
        ? String((injected as () => unknown)())
        : String(injected || '')
      // No injected root means a test fixture or minimal host: stay silent
      // rather than scanning the developer's real session directory.
      if (root.length === 0) return undefined
      return readAutoResumeEvidence(root, sessionId, runId)
    } catch { return undefined }
  }
  const turnSegmentsOf = (sessionId: string): TurnSpan[] => {
    try {
      const injected = options.sessionsRoot
      const root = typeof injected === 'function'
        ? String((injected as () => unknown)())
        : String(injected || '')
      if (root.length === 0) return []
      return readTurnSegmentsFromLog(root, sessionId)
    } catch { return [] }
  }
  const getCostMeter = typeof options.getCostMeter === 'function'
    ? options.getCostMeter
    : () => undefined
  // Absent in a minimal host or a test fixture: the credentials routes answer
  // "unavailable" instead of pretending a secret was written.
  const getCredentials = typeof options.getCredentials === 'function'
    ? options.getCredentials
    : () => undefined
  const sourceStore = options.sourceStore as SourceStore | undefined
  const probeSourceOption = typeof options.probeSource === 'function' ? options.probeSource : undefined
  const probeEntriesOption = typeof options.probeEntries === 'function' ? options.probeEntries : undefined
  // A minimal host (or a test fixture) may expose no Agent registry; then there
  // is no way to stop descendants, and the cancel route falls back to the root.
  const stopSessionOption = typeof options.stopSession === 'function'
    ? options.stopSession
    : () => false
  const openPathOption = typeof options.openPath === 'function'
    ? options.openPath
    : openInDefaultBrowser

  // Merge bundled markdown templates with the pipeline's own JSON ones.
  const listAllTemplates = (): TemplateRow[] => {
    const seen = new Map<string, TemplateRow>()
    for (const row of listTemplates(templateRoot)) seen.set(row.id, row)
    if (bundledTemplateRoot) {
      for (const row of listMarkdownTemplates(bundledTemplateRoot)) seen.set(row.id, row)
    }
    return [...seen.values()].sort(compareTemplates)
  }

  // Storage (tables, workspaces, report index) is one seam, built once.
  const storage = createPageStorage({
    workspaceRoot,
    taskTable: options.taskTable,
    reportTable: options.reportTable,
    runRoot: options.runRoot,
    schedulerRoot: options.schedulerRoot,
    taskReady: options.taskReady,
    listWorkspaces,
    tasks: async () => (await getTaskService()).list() as unknown as Array<{ workspace?: unknown }>,
  })
  const readyRuns = storage.ready
  const syncRunSessionLinks = storage.syncRunSessionLinks
  const runRoots = storage.runRoots
  const reportRoots = storage.reportRoots
  const syncReportIndex = storage.syncReportIndex
  const reportIndex = storage.reportIndex
  // The run path counts editions from the same persisted index the board reads.
  // Scanning the workspace there instead gave one report two issue numbers once
  // a task changed workspace. Headless callers get no reader and keep the scan.
  bindReportIndex(reportIndex)

  // The local task table is the single source of truth (S7).
  let taskServicePromise: Promise<TaskService> | undefined
  // The task table is host-owned data, shared with the automation plane: one
  // domain, so the page and the scheduler can never disagree about it. A caller
  // that injected no table (a test fixture, a minimal host) gets an isolated
  // in-memory table rather than reaching into the live one.
  // Warm the domain open at construction: the first request would otherwise
  // read run records before the async open settled and answer an empty list.
  if (typeof options.taskReady === 'function') void (options.taskReady as () => Promise<void>)().catch(() => {})
  const taskStore = createTaskStore({
    table: () => storage.taskTable as never,
    ready: typeof options.taskReady === 'function' ? options.taskReady as () => Promise<void> : undefined,
    // A workspace-local `tasks.json` is the per-workspace upgrade source; an
    // explicit option wins so a caller can point at the old fixed root.
    legacyFile: options.legacyTaskFile ?? (workspaceRoot ? join(workspaceRoot, 'tasks.json') : undefined),
  })
  /**
   * The workspace path a task runs in.
   *
   * A task stores a workspace id; the path lives in the host's registry. A task
   * that names no workspace follows the default workspace from the plugin
   * config page (the same rule the runner applies), then the page root.
   */
  function workspacePathOf(id: string): string {
    const declared = String(id || '')
    const wanted = declared || String(getRuntimeConfig().defaultWorkspace || '')
    if (wanted.length > 0) {
      if (wanted.startsWith('/')) return wanted
      for (const row of listWorkspaces() as Array<Record<string, unknown>>) {
        if (row && String(row.id) === wanted) return String(row.path || '')
      }
      const title = getWorkspaceTitleOption ? String(getWorkspaceTitleOption(wanted) || '') : ''
      if (title.length > 0) {
        for (const row of listWorkspaces() as Array<Record<string, unknown>>) {
          if (row && String(row.title) === title) return String(row.path || '')
        }
      }
    }
    return workspaceRoot
  }

  const getTaskService = (): Promise<TaskService> => {
    if (taskServicePromise !== undefined) return taskServicePromise
    taskServicePromise = (async () => {
      // One-time upgrade: a workspace that still holds an old `tasks.json` gets
      // its rows imported before the first read. Idempotent, so a restart is safe.
      await taskStore.importLegacy()
      const definitions = new Map<string, unknown>()
      for (const row of listAllTemplates()) {
        const meta = row as TemplateRow & { roles?: unknown }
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
        })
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
      })
    })()
    return taskServicePromise
  }

  const listPageTasks = async (): Promise<PageTaskRow[]> => {
    const svc = await getTaskService()
    const models = await svc.list()
    const runs = readRunHistory(runRoot, 500)
    const activeTaskIds = new Set(
      runs
        .filter(run => normalizeRunStatus(run.status) === 'running')
        .map(run => String(run.taskId || '')),
    )
    // Most recent run per task; readRunHistory is already sorted and deduped.
    const lastRunByTask = new Map<string, (typeof runs)[number]>()
    for (const run of runs) {
      const id = String(run.taskId || '')
      if (id && !lastRunByTask.has(id)) lastRunByTask.set(id, run)
    }
    const rows: PageTaskRow[] = []
    for (const model of models) {
      if (model.state === 'dormant') continue
      try {
        const lastRun = lastRunByTask.get(String(model.id))
        const workspaceTitle = getWorkspaceTitleOption !== undefined ? String(getWorkspaceTitleOption(model.workspace) || '') : ''
        rows.push({
          ...toPageTask(svc, model, workspaceTitle),
          // Carry the session id: cancelling a live run needs it, and the host's
          // delivery record does not supply one. Without it the task list can
          // show a run but offers no way to stop it.
          lastDelivery: lastRun
            ? {
                deliveredAt: lastRun.startedAt,
                status: String(lastRun.status),
                targetSessionId: String((lastRun as { sessionId?: unknown }).sessionId ?? ''),
              }
            : null,
          lastDeliveryStatus: lastRun ? String(lastRun.status) : '',
          running: activeTaskIds.has(String(model.id)),
        })
      } catch {
        /* one malformed task must not take down the whole home page */
      }
    }
    return rows
  }

  /**
   * The template catalog is the dormant slice of the same task table. Rows are
   * resolved exactly like live tasks, so the one detail view renders them too.
   */
  const listPageTemplates = async (): Promise<PageTaskRow[]> => {
    const svc = await getTaskService()
    const models = await svc.listTemplates()
    return models.map(model => ({
      ...toPageTask(svc, model, ''),
      lastDelivery: null,
      lastDeliveryStatus: '',
      running: false,
    }))
  }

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
      try { return options.getHostCapabilities?.() ?? {} } catch { return {} }
    },
    defaultSchedule,
    taskStore,
    getTaskService,
    listPageTasks,
    listPageTemplates,
    listAllTemplates,
    triggerFromTiming: convertTriggerFromTiming,
    listWorkspaces: (): unknown[] => {
      let workspaces: unknown = []
      try { workspaces = listWorkspaces() } catch { workspaces = [] }
      return Array.isArray(workspaces) ? workspaces : []
    },
    getWorkspaceTitle: (id: string): string => {
      if (getWorkspaceTitleOption === undefined) return ''
      try { return String(getWorkspaceTitleOption(id) || '') } catch { return '' }
    },
    listModes: async (): Promise<unknown[]> => {
      let modes: unknown = []
      try { modes = await listModesOption() } catch { modes = [] }
      return Array.isArray(modes) ? modes : []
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
    stopSession: async (sessionId: string): Promise<StopTreeResult> => {
      try {
        const result = await stopSessionOption(sessionId)
        // A host wiring an older boolean is still valid: true means it was
        // cancelled, false means it never found the Agent.
        if (typeof result === 'boolean') return { found: result, canceled: result, status: result ? 'running' : 'absent' }
        return result
      } catch {
        return { found: false, canceled: false, status: 'error' }
      }
    },
    openPath: (filePath: string) => openPathOption(filePath),
    ...(typeof options.getSchedulerStatus === 'function' ? { getSchedulerStatus: options.getSchedulerStatus } : {}),
  }
}
