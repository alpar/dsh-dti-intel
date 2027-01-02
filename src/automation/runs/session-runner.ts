/**
 * Run one DTI task in a fresh Session owned by the task's Workspace.
 *
 * This is the CapGen-style execution seam: the task does not become a child
 * subagent of the page session. It creates a normal Session through the host
 * session controller, submits the layered run prompt, waits for the Agent to
 * become idle, and records the result in the same runs.jsonl shape the page
 * already reads.
 *
 * The run is three phases over one `RunContext`: `prepareRun` claims the
 * single-flight slot and arms the watchdog, `superviseRun` drives the session
 * and never throws for a run-level failure, `finalizeRun` derives the terminal
 * status and writes the record. Only the last phase writes anything durable.
 *
 * Pure support (types, workspace/artifact adapters, delivery and record
 * writers) lives in `session-runner-support.ts`; this module owns the run
 * state machine and its four public exports.
 */
import { randomUUID } from 'node:crypto'
import { buildRunPrompt } from '../roles/prompt-builder.js'
import { createRunWatchdog, minutesFromLimits, type RunWatchdog } from './run-watchdog.js'
import { inspectArtifact, invalidImagesMessage } from './run-artifact.js'
import { reconcileRecordedErrors } from './run-error-reconcile.js'
import { mergeRoleMetrics, readRunTree, type SessionsLike } from './run-role-backfill.js'
import { normalizePipelinePaths } from '../../paths.js'
import { TASK_PREFIX } from '../tasks/task-model.js'
import { outcomeOf } from './run-status.js'
import { markAutomationSession, unmarkAutomationSession } from './automation-sessions.js'
import { scriptRuntimeFacts } from './script-fingerprint.js'
import { markDispatchPhase, notConfigured, upstream } from '../errors.js'
import { normalizeSessionId, roleMetricsOf, subscribeRunEvents, warnTerminalWriteFailed, type RoleSessionAccumulator } from './run-observability.js'
import { stopSessionTree } from './session-tree.js'
import {
  createIdleRecheck,
  appendError,
  sendOverrunNudge,
  startProgressWatch,
  codeOf,
  dedupeErrors,
  isObjectLike,
  lastTurnEnd,
  makeRunId,
  markSchedulerFired,
  messageOf,
  publishedReports,
  runWorkspaceFor,
  serviceOf,
  sessionControllerOf,
  sessionTitle,
  writeLiveRun,
  writeTerminalRun,
} from './session-runner-support.js'
import type {
  AgentLike,
  DshContext,
  RunErrorEntry,
  RunTaskOptions,
  RuntimeLike,
  SessionControllerLike,
  SessionRunRecord,
  TaskRecord,
  TaskRunState,
  WorkspaceInfo,
} from './session-runner-support.js'

export type {
  AgentLike,
  DshContext,
  RunErrorEntry,
  RunTaskOptions,
  RuntimeLike,
  SchedulerStateLike,
  SessionControllerLike,
  SessionLike,
  SessionRunRecord,
  TaskRecord,
  TaskRunState,
  WorkspaceInfo,
} from './session-runner-support.js'

/**
 * Process-wide run state shared by every execution surface (the page's manual
 * run and the task scheduler) because both import this module once per host.
 * `active` is the single-flight guard: one task can never be started twice in
 * the same process, even if a scheduled catch-up fires while a manual run is
 * still alive. `lastFinishedAt` lets the scheduler treat a manual run as the
 * day's fire so it does not catch up behind it.
 */
export const taskRunState: TaskRunState = {
  active: new Map(),
  lastFinishedAt: new Map(),
  schedulerState: undefined,
  terminalWriteFailures: 0,
}

/** Share the scheduler's in-memory state so a manual run advances it too. */
export function bindSchedulerState(state: unknown): void {
  if (state && typeof state === 'object') taskRunState.schedulerState = state as typeof taskRunState.schedulerState
}

/** Whether a task currently owns a live run in this process. */
export function isTaskRunning(taskId: unknown): boolean {
  return taskRunState.active.has(String(taskId ?? ''))
}

/** Record one failure on the run's context; the shape is `appendError`'s. */
function addError(context: RunContext, message: unknown, code: unknown, severity?: 'error' | 'warn'): void {
  appendError(context.errors, message, code, severity)
}

/**
 * The state one run carries from preparation through its terminal record.
 *
 * The mutable half is written by whichever phase owns it; the readonly half is
 * decided once in `prepareRun`. Carrying it explicitly (rather than as closure
 * variables of one long function) is what lets the watchdog, the abort race and
 * the terminal derivation all read the same values.
 */
interface RunContext {
  // ── immutable inputs ──
  readonly ctx: DshContext
  readonly task: TaskRecord
  readonly options: RunTaskOptions
  readonly sessionController: SessionControllerLike
  readonly runId: string
  readonly taskKey: string
  readonly startedAt: Date
  readonly workspace: WorkspaceInfo
  readonly runRoot: unknown
  readonly runtime: RuntimeLike
  readonly triggerLabel: 'manual' | 'scheduled'
  readonly taskTrigger: Record<string, unknown> | undefined
  readonly lifetime: AbortController
  /** Resolves when the watchdog fires, so the idle wait can be raced. */
  readonly aborted: Promise<void>
  readonly limitBlocks: readonly unknown[]
  readonly runTimeoutMinutes: number
  readonly watchdog: RunWatchdog
  readonly maxSteps: number
  readonly maxToolCalls: number
  // ── mutable, written by whichever phase owns it ──
  sessionId: string
  failure: string
  /** Set when the watchdog ended the run: it overrides the turn-derived status. */
  forcedStatus: string
  stopSessionEvents: unknown
  stopProgressPoll: () => void
  agent: AgentLike | undefined
  overranWallClock: boolean
  /** Id the overrun nudge is sent to; only known once the session exists. */
  nudgeSessionId: string
  readonly errors: RunErrorEntry[]
  /** Tool call names by call id, so a failure can name its tool. */
  readonly toolNames: Map<string, string>
  /** What each call targeted, so a failure is actionable. */
  readonly toolCalls: Map<string, string>
  readonly trackedSessionIds: Set<string>
  readonly roleSessions: Map<string, RoleSessionAccumulator>
  limitStopPromise: Promise<void> | undefined
  /** Consecutive idle rechecks that could not read the tree; see onTimeout. */
  idleRecheckTimeouts: number
  /** Last live model-stream chunk seen for this run's tree (epoch ms); 0 = none. */
  lastStreamActivityAt: number
  wakeOnAbort: () => void
}

/**
 * Create and drive one run. Returns the same record shape as the wave runner.
 * `trigger` is `scheduled` for scheduler runs and `manual` for page actions.
 */
export async function runTaskInNewSession(
  ctx: DshContext,
  task: TaskRecord,
  options: RunTaskOptions = {},
): Promise<SessionRunRecord> {
  // `prepareRun` sits INSIDE the try, and `context` starts undefined, so the
  // finally can only touch a claim that was actually made.
  //
  // It used to sit outside, which leaked the single-flight claim: `prepareRun`
  // writes `active` early (deliberately — see its own comment) and can then
  // throw, on a missing `runRoot` or a bad ctx. That throw skipped the finally,
  // so `active` kept the task key forever and every later run of that task
  // failed with "task is already running". Reproduced before the fix:
  // `runTaskInNewSession(ctx, task, {})` with no runRoot threw, and
  // `isTaskRunning(task.id)` still answered true.
  let context: RunContext | undefined
  try {
    // Only a failure here, before a Session exists, is safe for the scheduler
    // to retry; failures after prepare must never replay an existing Session.
    try { context = await prepareRun(ctx, task, options) } catch (error) { throw markDispatchPhase(error, 'prepare') }
    await superviseRun(context)
    return await finalizeRun(context)
  } finally {
    // Only the claim holder may release it: `prepareRun` throwing before setting
    // `context` means it either never claimed, or claimed and failed before
    // returning — in both cases this delete is the correct cleanup, and
    // `prepareRun` no longer leaves anything behind on its failure paths.
    if (context !== undefined) taskRunState.active.delete(context.taskKey)
  }
}

/**
 * Phase 1 — build the run context and arm the watchdog.
 * Owns: single-flight claim, workspace resolution, lifetime wiring, limits.
 *
 * Order is load-bearing: the claim is written *before* the workspace and
 * `runRoot` are resolved, so a second concurrent call is rejected immediately
 * rather than after both have resolved. Do not "fix" this into validate-then-set.
 */
async function prepareRun(
  ctx: DshContext,
  task: TaskRecord,
  options: RunTaskOptions,
): Promise<RunContext> {
  const sessionController = sessionControllerOf(ctx)
  const runId = makeRunId(task.id)
  const taskKey = String(task.id || '')
  // Single-flight: the scheduler's own lease cannot see a manual run, so the
  // shared guard lives here, on the one seam every execution path uses.
  if (taskRunState.active.has(taskKey)) throw upstream('task is already running: ' + taskKey)
  taskRunState.active.set(taskKey, runId)
  // Everything past the claim is wrapped: this function deliberately claims
  // BEFORE it resolves the workspace and runRoot, so a failure in between would
  // otherwise leave the claim set forever and every later run of this task would
  // be rejected with "task is already running". Releasing here keeps the claim
  // and its release in one place, so the caller cannot get it wrong.
  try {
    const startedAt = new Date()
    // The run's own workspace is the only writable root there is. A separate
    // pipeline root outside it could only be written after an escalation, which
    // an unattended run may never request — so there is no second root to keep
    // in sync, and no artifact copy afterwards.
    const workspace = await runWorkspaceFor(ctx, task, options.fallbackCwd || process.cwd())
    // The record store is the domain's `runs` table, never a directory: a run
    // written to a file is a run no page can see. Falling back to one here is what
    // made manually triggered runs invisible.
    const runRoot = options.runRoot
    if (runRoot === undefined) throw notConfigured('runTaskInNewSession: runRoot (the runs table) is required')
  const runtime: RuntimeLike = { ...(options.runtime || {}), ...scriptRuntimeFacts() }
  const triggerLabel: 'manual' | 'scheduled' = options.trigger === 'manual' ? 'manual' : 'scheduled'
  const taskTrigger = isObjectLike(task.trigger) ? task.trigger : undefined
  // The host `sessionController.prompt(request, signal)` is a Remote method:
  // its second argument is a required AbortSignal, and the implementation
  // calls `signal.throwIfAborted()` before admitting the prompt. Own a
  // run-level controller so a cancelled/aborted run also stops admission.
  const lifetime = new AbortController()
  const abortSignal = options.signal
  if (abortSignal) {
    if (abortSignal.aborted) lifetime.abort(abortSignal.reason)
    else abortSignal.addEventListener('abort', () => lifetime.abort(abortSignal.reason), { once: true })
  }
  // A hung tool would leave `whenIdle()` pending forever; the scheduler would
  // then re-fire on a stale lease and two sessions would share reports/. See
  // run-watchdog.ts.
  const limitBlocks = [task.effectiveLimits, task.limits]
  // Resolves when the watchdog fires. `whenIdle()` never rejects on its own, so
  // without this race a hung tool kept the run alive forever: the lease stayed
  // in `taskRunState.active` and that task could never fire again.
  let wakeOnAbort: () => void = () => {}
  const aborted = new Promise<void>(resolve => { wakeOnAbort = resolve })
  const runTimeoutMinutes = minutesFromLimits(limitBlocks, 'runTimeoutMinutes', 60)
  const maxSteps = minutesFromLimits(limitBlocks, 'maxSteps', 300)
  const maxToolCalls = minutesFromLimits(limitBlocks, 'maxToolCalls', 1200)
  // Assigned a few lines below; the watchdog's callback runs only after the run
  // is under way, so reading it lazily through the closure is safe and keeps one
  // source of truth for the nudge target instead of a shadowed local.
  let context!: RunContext
  const nudgeOverrun = (): void => {
    sendOverrunNudge(sessionController, {
      requestId: 'dti-nudge-' + randomUUID(),
      sessionId: context.nudgeSessionId,
      minutes: runTimeoutMinutes,
      signal: lifetime.signal,
      timeZone: task.timeZone,
    })
  }
  const watchdog = createRunWatchdog({
    runTimeoutMinutes,
    idleTimeoutMinutes: minutesFromLimits(limitBlocks, 'idleTimeoutMinutes', 5),
    onTimeout: reason => {
      // The wall-clock limit is a budget, not a verdict. On overrun steer the
      // main session to chase its subagents and close out, then keep waiting
      // for the real turn end and the artifact check; only the idle watchdog
      // (genuine lack of progress) ends the run early.
      if (reason === 'run_timeout') { context.overranWallClock = true; nudgeOverrun(); return }
      // Idle fire: re-check the session tree before ending the run. Both re-arm
      // paths (the event subscription and the tree poll) are best-effort, so a
      // healthy delegated run can lose them all while its subagents keep
      // appending events — the tree itself is the ground truth. Only a tree
      // still silent inside the idle window is a genuine lack of progress.
      const recheck = createIdleRecheck({
        sessions: serviceOf(ctx, 'sessions') as SessionsLike | undefined,
        idleMinutes: minutesFromLimits(limitBlocks, 'idleTimeoutMinutes', 5),
        streamActivityAt: () => context.lastStreamActivityAt,
      })
      void recheck(context.sessionId).then(verdict => {
        if (verdict === 'progress' && context.forcedStatus === '') {
          // Real progress the re-arm paths missed: re-arm and keep waiting.
          context.watchdog.armIdle()
          return
        }
        if (verdict === 'unreadable') {
          // The tree probe is the guard against false kills, so an unreadable
          // tree gets a bounded benefit of the doubt instead of a verdict.
          context.idleRecheckTimeouts += 1
          if (context.idleRecheckTimeouts < 3 && context.forcedStatus === '') {
            context.watchdog.armIdle()
            return
          }
        }
        try { lifetime.abort(new Error(reason)) } catch { /* already aborted */ }
        try { wakeOnAbort() } catch { /* already resolved */ }
        // The watchdog ended the run, so stop the session tree too. Without
        // this the main session keeps finishing its turns while the record
        // already says failed — the "session completed, run failed" split.
        void stopSessionTree(ctx, context.sessionId, context.agent, 'timeout')
          .catch(() => { /* best-effort; the abort already ended the wait */ })
      })
    },
  })
  context = {
    ctx,
    task,
    options,
    sessionController,
    runId,
    taskKey,
    startedAt,
    workspace,
    runRoot,
    runtime,
    triggerLabel,
    taskTrigger,
    lifetime,
    aborted,
    limitBlocks,
    runTimeoutMinutes,
    watchdog,
    maxSteps,
    maxToolCalls,
    sessionId: '',
    failure: '',
    forcedStatus: '',
    stopSessionEvents: undefined,
    stopProgressPoll: () => {},
    agent: undefined,
    overranWallClock: false,
    nudgeSessionId: '',
    errors: [],
    toolNames: new Map(),
    toolCalls: new Map(),
    trackedSessionIds: new Set(),
    roleSessions: new Map(),
    limitStopPromise: undefined,
    idleRecheckTimeouts: 0,
    lastStreamActivityAt: 0,
    wakeOnAbort,
    }
    return context
  } catch (error) {
    // The claim was made; this function is not returning a context that the
    // caller's finally could release, so release it here. Without this a failed
    // `prepareRun` pins the task as running for the life of the process.
    taskRunState.active.delete(taskKey)
    throw error
  }
}

/**
 * Compose the layered run prompt for this context, with every stored path
 * remapped onto the run's own workspace.
 */
async function composeRunPrompt(context: RunContext): Promise<string> {
  const { task, options, workspace, runtime, runId, triggerLabel, taskTrigger } = context
  const outputRoot = workspace.path
  // Stored text from older builds may still embed the fixed root they were
  // created with; rewrite it onto this run's workspace. There is no second
  // root to reconcile with, so this is the only rewrite that happens.
  const remapToWorkspace = (value: unknown): string => normalizePipelinePaths(value, outputRoot)
  const taskContext = remapToWorkspace(task.context || '')
  const taskLimits = isObjectLike(task.limits) ? task.limits : undefined
  const taskEffectiveLimits = isObjectLike(task.effectiveLimits) ? task.effectiveLimits : undefined
  // `resolveTask` has already merged the defaults, so this object exists for
  // every resolved task. Falling back to `{}` when it looked absent turned
  // "not overridden" into "switch off": `feishu === true` then read false and
  // the run was told not to push, even though the switch was on.
  const resolvedNotifications = task.notifications
  const taskNotifications: Record<string, unknown> = isObjectLike(resolvedNotifications)
    ? resolvedNotifications as Record<string, unknown>
    : { feishu: true }
  const prompt = buildRunPrompt({
    id: task.id,
    title: TASK_PREFIX + String(task.title || task.id || ''),
    description: task.description,
    instruction: task.instruction,
    category: task.category,
    context: taskContext,
    output: task.output,
    templateVersion: task.templateVersion,
    runId,
    occurrence: runId,
    trigger: triggerLabel,
    cadence: taskTrigger?.cadence,
    profileName: options.profileName || 'desktop',
    mode: task.mode || 'dsh-dti-intel',
    workspaceTitle: workspace.title,
    workspace: outputRoot,
    workspaceRoot: outputRoot,
    now: Date.now(),
    timeZone: taskTrigger?.timeZone || task.timeZone || 'Asia/Shanghai',
    timeoutMinutes: taskEffectiveLimits?.runTimeoutMinutes || taskLimits?.runTimeoutMinutes || 60,
    idleMinutes: taskEffectiveLimits?.idleTimeoutMinutes || taskLimits?.idleTimeoutMinutes || 5,
    pushEnabled: runtime.pushEnabled,
    feishuEnabled: taskNotifications.feishu === true,
    // The issue number in the edition line is counted from what this task
    // already published, so the prompt carries the real list instead of a
    // placeholder the agent would copy verbatim.
    published: await publishedReports(outputRoot),
    // The delivery command in the prompt names the schedule and its zone;
    // the send script cannot read the task table itself.
    schedule: taskTrigger,
  })
  // A task may carry an absolute pipeline path outside its order; the
  // session runs in its own workspace, so rewrite those paths too.
  return remapToWorkspace(prompt)
}

/**
 * Phase 2 — create the session, publish the live row, submit the prompt,
 * wait for the turn to settle. Never throws for a run-level failure: the
 * failure is recorded on `context.failure` so the terminal record still lands.
 *
 * Two nested scopes, and the difference matters: the inner finally releases the
 * subscription, the progress poll and the unattended marks, but it is only
 * reached once the session exists. The outer finally clears the watchdog on
 * *every* path, including a failure during `create`/`resolveAgent` that never
 * entered the inner scope. Both are as the pre-split function had them.
 */
async function superviseRun(context: RunContext): Promise<void> {
  const { ctx, task, workspace, sessionController, runRoot, runId, startedAt, taskTrigger } = context
  try {
    const created = await sessionController.create({
      ...(workspace.id ? { workspaceId: workspace.id } : { cwd: workspace.path }),
      agentPreset: String(task.mode || context.options.agentPreset || 'dsh-dti-intel'),
    })
    const createdRecord = created as { sessionId?: unknown }
    context.sessionId = String(createdRecord.sessionId || '')
    if (!context.sessionId) throw upstream('sessionController.create returned no sessionId')
    context.nudgeSessionId = context.sessionId
    // Keep the service handle itself: if the plugin is reloaded mid-run the
    // old ctx (and its event listeners) can go away, but the host's session
    // store stays valid and is still the durable source of progress.
    const progressSessions = serviceOf(ctx, 'sessions') as SessionsLike | undefined
    context.trackedSessionIds.add(normalizeSessionId(context.sessionId))
    // Make the unattended guard treat this session (and its children) as a run.
    markAutomationSession(context.sessionId)
    context.stopSessionEvents = subscribeRunEvents({
      ...context,
      noteStreamActivity: at => { context.lastStreamActivityAt = at },
      onUsage: usage => {
        if (context.forcedStatus !== '') return
        const exceeded = usage.steps > context.maxSteps
          ? { kind: 'step', count: usage.steps, limit: context.maxSteps }
          : usage.toolCalls > context.maxToolCalls
            ? { kind: 'tool_call', count: usage.toolCalls, limit: context.maxToolCalls }
            : undefined
        if (exceeded === undefined) return
        const code = exceeded.kind === 'step' ? 'RUN_STEP_LIMIT' : 'RUN_TOOL_CALL_LIMIT'
        context.failure = exceeded.kind === 'step'
          ? `主会话步骤数超过上限（${exceeded.count}/${exceeded.limit}）`
          : `运行工具调用数超过上限（${exceeded.count}/${exceeded.limit}）`
        context.forcedStatus = 'failed'
        addError(context, context.failure, code)
        try { context.lifetime.abort(new Error(code)) } catch { /* already aborted */ }
        context.wakeOnAbort()
        context.limitStopPromise = stopSessionTree(ctx, context.sessionId, context.agent, 'limit')
          .then(stopped => {
            if (stopped.canceled) return
            // Not every miss is the same: no Agent at all means the host cannot
            // stop it, while an idle Agent simply has no turn left to interrupt.
            const detail = stopped.found
              ? '运行 session 已不在运行态（status=' + stopped.status + '），无需停止'
              : '宿主未提供可取消的运行 session，无法确认子 Agent 已停止'
            addError(context, detail, 'RUN_LIMIT_CANCEL_UNAVAILABLE', 'warn')
          })
          .catch(error => addError(context, '停止超限运行失败：' + messageOf(error), 'RUN_LIMIT_CANCEL_FAILED', 'warn'))
      },
    })
    // Publish the live phase before the prompt. The page dedupes by runId and
    // keeps the last row, so this enables live polling and the cancel action;
    // the terminal record appended below replaces it in the view.
    const liveRecord = {
      runId,
      taskId: String(task.id || ''),
      title: String(task.title || task.id || ''),
      status: 'running',
      // Kept on the row so a restart recovery can tell a report-producing
      // category (pictorial included) from one whose deliverable is not a report.
      category: String(task.category || ''),
      trigger: context.triggerLabel === 'manual' ? '手动运行' : '定时触发',
      startedAt: startedAt.toISOString(),
      finishedAt: '',
      durationMs: 0,
      errorCount: 0,
      sessionId: context.sessionId,
      workspace: workspace.id,
      workspaceTitle: workspace.title,
      workspacePath: workspace.path,
      roles: [{ id: 'main', wave: 1, status: 'running' }],
      waves: [{ wave: 1, status: 'running', roles: ['main'] }],
      runtime: context.runtime,
    }
    await writeLiveRun(runRoot, liveRecord)
    try {
      await sessionController.rename({ sessionId: context.sessionId, title: sessionTitle(task, startedAt, runId) })
    } catch { /* title is cosmetic; a missing rename must not fail the run */ }

    const resolved = await sessionController.resolveAgent(context.sessionId)
    const resolvedRecord = resolved as { agent?: unknown }
    if (!resolved || !resolvedRecord.agent) throw upstream('sessionController.resolveAgent returned no agent')
    const agent = resolvedRecord.agent as AgentLike
    context.agent = agent

    const prompt = await composeRunPrompt(context)

    try {
      await sessionController.prompt({
        requestId: 'dti-' + randomUUID(),
        sessionId: context.sessionId,
        mode: 'queue',
        content: [{ type: 'text', text: prompt }],
        clientTimeZone: taskTrigger?.timeZone || task.timeZone || 'Asia/Shanghai',
      }, context.lifetime.signal)
      context.watchdog.armIdle()
      // `session/event` delivery is best-effort (a live run has been observed
      // losing its events mid-flight while its sessions kept appending to the
      // log). Poll the session tree's newest persisted event so the idle
      // deadline follows real progress rather than only the delivery channel.
      context.stopProgressPoll = startProgressWatch({
        sessions: progressSessions,
        sessionId: context.sessionId,
        idleMinutes: minutesFromLimits(context.limitBlocks, 'idleTimeoutMinutes', 5),
        armIdle: () => context.watchdog.armIdle(),
      })
      await Promise.race([(agent.whenIdle as () => Promise<unknown>)(), context.aborted])
      if (context.limitStopPromise !== undefined) await context.limitStopPromise
      const subagents = serviceOf(ctx, 'subagents')
      if (context.forcedStatus === '' && isObjectLike(subagents) && typeof subagents.waitForTreeWork === 'function') {
        // Keep the receiver: waitForTreeWork reads `this.manager`; a detached
        // function call throws "Cannot read properties of undefined
        // (reading 'manager')" even though the service is healthy.
        const waitForTreeWork = subagents.waitForTreeWork as (subject: unknown) => Promise<boolean>
        while (await waitForTreeWork.call(subagents, agent)) {
          context.watchdog.armIdle()
          await Promise.race([(agent.whenIdle as () => Promise<unknown>)(), context.aborted])
        }
      }
      const sessions = serviceOf(ctx, 'sessions')
      try { await (sessions as { flush?: (subject: unknown) => unknown } | undefined)?.flush?.(agent.session) } catch { /* optional persistence flush */ }
    } finally {
      // Same order as before the split: clear the watchdog first, then stop the
      // progress poll. Reversing it would let an in-flight poll re-arm the idle
      // deadline after the clear and turn a finished run into an idle_timeout.
      context.watchdog.clear()
      context.stopProgressPoll()
      if (typeof context.stopSessionEvents === 'function') context.stopSessionEvents()
      // The run is over: its sessions are no longer unattended.
      for (const id of context.trackedSessionIds) unmarkAutomationSession(id)
    }
  } catch (error) {
    if (context.forcedStatus === '') {
      context.failure = messageOf(error)
      addError(context, context.failure, codeOf(error))
    }
  } finally {
    context.watchdog.clear()
  }
}

/**
 * Phase 3 — derive the terminal status, backfill roles, write the record,
 * advance the scheduler water marks. Reads the workspace and the session tree;
 * writes only the runs table and the water marks.
 */
async function finalizeRun(context: RunContext): Promise<SessionRunRecord> {
  const { ctx, task, options, sessionController, runRoot, runId, taskKey, workspace, startedAt, runTimeoutMinutes } = context
  if (context.overranWallClock) {
    addError(context, '运行超过最长运行时间（' + runTimeoutMinutes + ' 分钟），已向主会话发送催办提醒。', 'RUN_TIMEOUT', 'warn')
  }
  const timedOut = context.watchdog.reason()
  if (timedOut === 'idle_timeout') {
    // The idle watchdog fired, so the abort surfaced as an ordinary error.
    // Only lack of progress ends a run early now; the wall-clock overrun
    // above is merely recorded as a warning.
    // Last-resort arbitration: the watchdog already re-checked the tree
    // before aborting, but that probe races real events. When the tree was
    // still producing inside the idle window at settle time, the run was cut
    // off mid-work, not idle — record the unknown truth instead of a false
    // "failed" (the board once showed failed while the sessions completed).
    const recheck = createIdleRecheck({
      sessions: serviceOf(ctx, 'sessions') as SessionsLike | undefined,
      idleMinutes: minutesFromLimits(context.limitBlocks, 'idleTimeoutMinutes', 5),
      streamActivityAt: () => context.lastStreamActivityAt,
    })
    const verdict = await recheck(context.sessionId).catch(() => 'unreadable' as const)
    if (verdict === 'progress') {
      context.failure = '空闲看门狗中止了仍在产出的运行（会话树在超时窗口内仍有事件），终态未知'
      addError(context, context.failure, 'IDLE_TIMEOUT', 'warn')
      context.forcedStatus = 'unknown_after_restart'
    } else {
      context.failure = '运行空闲超时，长时间无进展，已中止'
      addError(context, context.failure, 'IDLE_TIMEOUT')
      context.forcedStatus = 'failed'
    }
  }

  const finishedAt = new Date()
  // The host settles a turn with a durable `turn/end` event. Read it after
  // the Agent goes idle: a user cancel or a turn error must not be recorded
  // as a green "succeeded" run just because the Session stopped cleanly.
  const turnEnd = lastTurnEnd(context.agent?.session)
  const turnReason = turnEnd?.data?.reason
  let status = 'failed'
  let message = context.failure
  if (context.forcedStatus !== '') {
    // The watchdog, not the turn, decided how this run ended.
    status = context.forcedStatus
  } else if (context.failure) {
    status = 'failed'
  } else if (turnEnd) {
    status = outcomeOf({ kind: turnReason?.kind === undefined ? undefined : String(turnReason.kind), hasTurnBoundary: true, timeout: turnReason?.timeout === true })
    if (status === 'canceled') message = '运行已取消（' + String(turnReason?.reason?.kind || 'user') + '）'
    else if (status === 'failed') { message = String(turnReason?.error?.message || 'agent turn failed'); addError(context, message, turnReason?.error?.code) }
  } else {
    status = 'unknown_after_restart'
    message = 'no turn boundary was recorded'
    addError(context, message, 'NO_TURN_BOUNDARY')
  }
  // Reconcile failures recorded by subagent roles: their events may never reach
  // the run-level listener, but the recorder wrote them next to the workspace.
  try {
    await reconcileRecordedErrors(context.errors, workspace.path, context.sessionId, startedAt.getTime(), sessionController)
  } catch { /* diagnostics must never fail the run */ }
  const artifact = inspectArtifact(workspace.path, startedAt.getTime(), String(task.category || ''), task.output)
  if (artifact.kind === 'missing') {
    // Not a green run: the deliverable never appeared. A warn let a blank
    // report show as success on the board.
    addError(context, '本轮标记成功，但未产生任何报告文件。', 'NO_ARTIFACT')
    if (status === 'succeeded') status = 'failed'
  } else if (artifact.kind === 'empty') {
    addError(context, '报告文件存在但内容为空：' + artifact.file, 'EMPTY_ARTIFACT')
    if (status === 'succeeded') status = 'failed'
  } else if (artifact.kind === 'invalid_images') {
    // A report whose inline images were truncated is not a finished picture
    // card: the page would show broken pictures while the run read as green.
    addError(context, invalidImagesMessage(artifact), 'REPORT_IMAGE_INVALID')
    if (status === 'succeeded') status = 'failed'
  } else if (artifact.kind === 'name_mismatch') {
    // The deliverable is fine; only the name drifted. The board infers a
    // report's layout from the file name, so a drifted name picks the wrong
    // template — a warning keeps the run green while it stays visible.
    addError(
      context,
      '报告文件名与任务约定的落盘路径不符：' + artifact.file + '（约定 ' + artifact.expected + '）；看板版式按文件名推断，命名漂移会选错模板。',
      'REPORT_NAME_MISMATCH',
      'warn',
    )
  }
  const errorList = dedupeErrors(context.errors)
  const recordedRoles = roleMetricsOf(context.roleSessions)
  // The live listener only sees events that arrive before the run settles.
  // A role spawned while the lead was blocked in `wait_agent()` can still be
  // missing here, so re-read the run's own session tree and add what is
  // absent. Roles already counted keep their numbers.
  let roleMetrics = recordedRoles
  try {
    const sessionsService = serviceOf(ctx, 'sessions') as Parameters<typeof readRunTree>[0]
    const tree = await readRunTree(sessionsService, context.sessionId)
    roleMetrics = mergeRoleMetrics(recordedRoles, tree, sessionsService, context.sessionId)
  } catch { /* diagnostics must never fail the run */ }
  const totalSteps = roleMetrics.reduce((sum, metric) => sum + metric.steps, 0)
  const totalToolCalls = roleMetrics.reduce((sum, metric) => sum + metric.toolCalls, 0)
  const record: SessionRunRecord = {
    runId,
    taskId: String(task.id || ''),
    title: String(task.title || task.id || ''),
    status,
    category: String(task.category || ''),
    trigger: context.triggerLabel === 'manual' ? '手动运行' : '定时触发',
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    durationMs: finishedAt.getTime() - startedAt.getTime(),
    errorCount: status === 'failed' ? Math.max(1, errorList.length) : errorList.length,
    sessionId: context.sessionId,
    workspace: workspace.id,
    workspaceTitle: workspace.title,
    workspacePath: workspace.path,
    roles: [{ id: 'main', wave: 1, status }],
    waves: [{ wave: 1, status, roles: ['main'] }],
    ...(roleMetrics.length > 0 ? { roleMetrics, steps: totalSteps, toolCalls: totalToolCalls } : {}),
    runtime: context.runtime,
    ...(errorList.length > 0 ? { errors: errorList } : {}),
  }
  if (message) record.message = message
  // Write the record first, then advance the water marks: the reverse order
  // would let a crash drop the run while the task already counted as fired.
  const written = await writeTerminalRun(runRoot, record)
  if (!written.ok) {
    taskRunState.terminalWriteFailures += 1
    warnTerminalWriteFailed(ctx, runId, written.error)
  }
  // A manual run is the day's fire. Advance both the live scheduler state
  // and scheduler.json, otherwise the next tick catches up behind it and
  // creates a duplicate independent Session.
  const finishedIso = finishedAt.toISOString()
  taskRunState.lastFinishedAt.set(taskKey, finishedIso)
  if (taskRunState.schedulerState?.lastFiredAt) taskRunState.schedulerState.lastFiredAt[taskKey] = finishedIso
  await markSchedulerFired(options.schedulerRoot, taskKey, finishedIso)
  return record
}
