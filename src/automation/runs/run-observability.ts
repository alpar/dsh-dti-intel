/**
 * Run observability: session-tree event subscription, lineage tracking, role
 * telemetry and the terminal-write warning. Kept apart from the run state
 * machine so the orchestrator reads as prepare -> supervise -> finalize.
 */
import { isObjectLike, messageOf } from '../../shared/guards.js'
import { markAutomationSession } from './automation-sessions.js'
import { inferToolFailure, pushRunError, summarizeToolCall, toolResultText } from './session-runner-support.js'
import type { DshContext, RunErrorEntry } from './session-runner-support.js'
import type { RunWatchdog } from './run-watchdog.js'
import type { RoleMetricRow } from './run-role-backfill.js'

/** Per-session accumulator kept while the run is live. */
export interface RoleSessionAccumulator {
  role: string
  sessionId: string
  firstAt: number
  lastAt: number
  events: number
  steps: number
  toolCalls: number
  turns: number
  activeMs: number
  activeSince: number
  /** One span per turn: [turn/start, turn/end], open while the turn runs. */
  turnSpans: Array<{ startAt: number; endAt: number }>
}

/** The slice of RunContext this module observes. */
export interface RunObservabilityContext {
  readonly ctx: DshContext
  readonly watchdog: RunWatchdog
  readonly errors: RunErrorEntry[]
  readonly toolNames: Map<string, string>
  readonly toolCalls: Map<string, string>
  sessionId: string
  readonly trackedSessionIds: Set<string>
  readonly roleSessions: Map<string, RoleSessionAccumulator>
  /**
   * Usage callback. `steps` counts only the main session (a per-tree cap on
   * lead steps, so a verifier/analyst that burns dozens of its own steps cannot
   * starve the lead of its budget); `toolCalls` stays tree-wide.
   */
  onUsage?: (usage: { steps: number; toolCalls: number }) => void
  /** Last time a live model stream chunk was seen for this run's tree. */
  noteStreamActivity?: (at: number) => void
}

/** Normalize the optional `session-` prefix shared by main and subagent ids. */
export function normalizeSessionId(value: unknown): string {
  return String(value ?? '').replace(/^session-/, '')
}

/** Surface a terminal-write failure without letting the logger erase the run. */
export function warnTerminalWriteFailed(ctx: DshContext, runId: string, error: unknown): void {
  try {
    const logger = isObjectLike(ctx.logger) ? ctx.logger : undefined
    const warn = logger && typeof logger.warn === 'function' ? logger.warn : undefined
    if (warn === undefined) return
    warn.call(logger, 'run_record_write_failed ' + JSON.stringify({ runId, message: messageOf(error) }))
  } catch { /* diagnostics must never fail the run */ }
}

/** A compact description of what a tool call targeted, never its whole payload. */
function callSummaryOf(data: Record<string, unknown>): string {
  return summarizeToolCall(data.arguments ?? data.args)
}

/**
 * Subscribe the run to every `session/event` in its own session tree: tool
 * failures feed the run record and events accumulate per-role telemetry.
 * The subscription is global because scheduled runs live in another context.
 */
export function subscribeRunEvents(context: RunObservabilityContext): unknown {
  if (typeof context.ctx.on !== 'function') return undefined
  let mainSteps = 0
  let totalToolCalls = 0
  const trackSession = (session: unknown): boolean => {
    if (!isObjectLike(session)) return false
    const selfId = normalizeSessionId(context.sessionId)
    let cursor: Record<string, unknown> | undefined = session
    const visited = new Set<string>()
    for (let hops = 0; cursor !== undefined && hops < 32; hops += 1) {
      const rawId = String(cursor.id || '')
      if (rawId.length === 0) return false
      const id = normalizeSessionId(rawId)
      if (id === selfId || context.trackedSessionIds.has(id)) {
        context.trackedSessionIds.add(id)
        markAutomationSession(id)
        return true
      }
      if (visited.has(id)) return false
      visited.add(id)
      // The durable header is exposed both flattened and under `.header`.
      const header: Record<string, unknown> | undefined = isObjectLike(cursor.header)
        ? cursor.header
        : undefined
      const parent: string = String(header?.parentSession || cursor.parentSession || '')
      if (parent.length === 0) return false
      cursor = { id: parent }
    }
    return false
  }
  const noteRoleEvent = (session: Record<string, unknown>, event: Record<string, unknown>): void => {
    const rawId = String(session.id || '')
    if (rawId.length === 0) return
    const at = Number(event.time || 0)
    if (!Number.isFinite(at) || at <= 0) return
    const id = normalizeSessionId(rawId)
    const header = isObjectLike(session.header) ? session.header : undefined
    const preset = String(header?.agentPreset || session.agentPreset || '')
    const existing = context.roleSessions.get(id)
    if (existing === undefined) {
      context.roleSessions.set(id, {
        role: id === normalizeSessionId(context.sessionId) ? 'main' : (preset || 'subagent'),
        sessionId: rawId,
        firstAt: at,
        lastAt: at,
        events: 1,
        steps: event.type === 'step/start' ? 1 : 0,
        toolCalls: event.type === 'tool/call' ? 1 : 0,
        turns: event.type === 'turn/start' ? 1 : 0,
        activeMs: 0,
        activeSince: event.type === 'turn/start' ? at : 0,
        turnSpans: event.type === 'turn/start' ? [{ startAt: at, endAt: 0 }] : [],
      })
      return
    }
    existing.lastAt = Math.max(existing.lastAt, at)
    existing.events += 1
    if (event.type === 'step/start') existing.steps += 1
    if (event.type === 'tool/call') existing.toolCalls += 1
    if (event.type === 'turn/start') {
      existing.turns += 1
      existing.activeSince = at
      existing.turnSpans.push({ startAt: at, endAt: 0 })
    } else if (event.type === 'turn/end' && existing.activeSince > 0) {
      existing.activeMs += Math.max(0, at - existing.activeSince)
      existing.activeSince = 0
      const open = existing.turnSpans[existing.turnSpans.length - 1]
      if (open !== undefined && open.endAt === 0) open.endAt = Math.max(at, open.startAt)
    }
    if (existing.role === 'subagent' && preset.length > 0) existing.role = preset
  }
  const stopSessionEvents = context.ctx.on('session/event', (...args: unknown[]) => {
    const session = args[0]
    const event = isObjectLike(args[1]) ? args[1] : undefined
    if (!trackSession(session) || event === undefined) return
    // Any event from this run's tree is progress; the lead waits in
    // wait_agent() while its children work, so arming on all events avoids
    // sealing a healthy delegated run as idle_timeout.
    context.watchdog.armIdle()
    if (isObjectLike(session)) noteRoleEvent(session, event)
    if (event.type === 'step/start' || event.type === 'tool/call') {
      // Steps cap the main session only: a run's orchestration budget must not
      // be consumed by a subagent's own exploration (a verifier that reads
      // plugin source or historical runs can burn 80+ steps by itself). Tool
      // calls remain tree-wide.
      const eventSessionId = isObjectLike(session) && typeof session.id === 'string' ? session.id : ''
      const isMain = normalizeSessionId(eventSessionId) === normalizeSessionId(context.sessionId)
      if (event.type === 'step/start') {
        if (isMain) mainSteps += 1
      } else {
        totalToolCalls += 1
      }
      context.onUsage?.({ steps: mainSteps, toolCalls: totalToolCalls })
    }
    const data = isObjectLike(event.data) ? event.data : undefined
    if ((event.type === 'tool/call' || event.type === 'tool/ptc-dispatch') && data !== undefined) {
      const callId = String(data.callId || '')
      const name = String(data.name || 'tool')
      if (callId.length > 0) {
        context.toolNames.set(callId, name)
        const summary = callSummaryOf(data)
        if (summary) context.toolCalls.set(callId, summary)
      }
      return
    }
    if (event.type !== 'tool/result' || data === undefined) return
    const message = isObjectLike(data.message) ? data.message : undefined
    const callId = String(message?.toolCallId || '')
    const failureText = toolResultText(message?.content)
    const errorInfo = isObjectLike(data.error) ? data.error : undefined
    const flagged = message?.isError === true
    const inferred = flagged ? undefined : inferToolFailure(failureText)
    if (!flagged && inferred === undefined) return
    const reason = String(errorInfo?.reason || errorInfo?.message || '').trim()
    pushRunError(context.errors, {
      phase: 'tool',
      ...(inferred === undefined ? {} : { severity: inferred.severity }),
      code: errorInfo?.code || errorInfo?.name || inferred?.code || 'tool_error',
      message: [failureText, reason && !failureText.includes(reason) ? reason : '']
        .filter(Boolean).join(' — ') || '工具调用失败。',
      ...(context.toolNames.get(callId) === undefined ? {} : { tool: context.toolNames.get(callId)! }),
      ...(callId.length === 0 ? {} : { callId }),
      ...(context.toolCalls.get(callId) === undefined ? {} : { call: context.toolCalls.get(callId)! }),
    })
  }, { global: true })

  // A model request can stream for minutes without appending a single durable
  // event: the assistant message is only appended after the stream settles.
  // `session/event` and the persisted-event poller therefore see a silent tree
  // while the model is visibly producing reasoning, and the idle watchdog used
  // to seal such a run as IDLE_TIMEOUT (2027-01-02 bedtime-story run: 210 s of
  // continuous chunks, first durable event arrived after the abort). The host
  // emits `agent/assistant-stream` for every live chunk; treat chunks from the
  // run's own session tree as progress. Only frames from a run-tree session
  // count, so another run's stream cannot keep this one alive.
  const belongsToRunTree = (agent: unknown): boolean => {
    if (!isObjectLike(agent)) return false
    const session = isObjectLike(agent.session) ? agent.session : undefined
    const rawId = String(session?.id || agent.sessionId || agent.id || '')
    if (rawId.length === 0) return false
    const selfId = normalizeSessionId(context.sessionId)
    let cursorId = normalizeSessionId(rawId)
    let cursor: Record<string, unknown> | undefined = session
    const visited = new Set<string>()
    for (let hops = 0; hops < 32; hops += 1) {
      if (cursorId.length === 0 || visited.has(cursorId)) return false
      if (cursorId === selfId || context.trackedSessionIds.has(cursorId)) {
        context.trackedSessionIds.add(cursorId)
        return true
      }
      visited.add(cursorId)
      const header = isObjectLike(cursor?.header) ? cursor.header : undefined
      const parent = String(header?.parentSession || cursor?.parentSession || '')
      if (parent.length === 0) return false
      cursorId = normalizeSessionId(parent)
      cursor = { id: cursorId }
    }
    return false
  }
  const stopAssistantStream = typeof context.ctx.on === 'function'
    ? context.ctx.on('agent/assistant-stream', (...args: unknown[]) => {
      const payload = isObjectLike(args[0]) ? args[0] : undefined
      if (payload === undefined) return
      if (!belongsToRunTree(payload.agent)) return
      const frame = isObjectLike(payload.frame) ? payload.frame : undefined
      // `end` carries no new work; the durable settlement that follows (or the
      // abort that follows) already re-arms or ends the run.
      if (frame !== undefined && frame.type === 'end') return
      const at = Date.now()
      context.noteStreamActivity?.(at)
      context.watchdog.armIdle()
    }, { global: true })
    : undefined
  return () => {
    if (typeof stopSessionEvents === 'function') stopSessionEvents()
    if (typeof stopAssistantStream === 'function') stopAssistantStream()
  }
}

/** Convert live accumulators into the persisted RoleMetricRow shape. */
export function roleMetricsOf(roleSessions: ReadonlyMap<string, RoleSessionAccumulator>): RoleMetricRow[] {
  return [...roleSessions.values()]
    .filter(metric => metric.events > 0)
    .map(metric => ({
      role: metric.role,
      sessionId: metric.sessionId,
      startedAt: new Date(metric.firstAt).toISOString(),
      finishedAt: new Date(metric.lastAt).toISOString(),
      wallMs: metric.lastAt - metric.firstAt,
      activeMs: metric.activeMs + (metric.activeSince > 0 ? Math.max(0, metric.lastAt - metric.activeSince) : 0),
      events: metric.events,
      steps: metric.steps,
      toolCalls: metric.toolCalls,
      turns: metric.turns,
      segments: turnSegmentsOf(metric.turnSpans, metric.lastAt),
    }))
}

/** Close a still-open turn at the session's last event; drop empty spans. */
export function turnSegmentsOf(
  spans: ReadonlyArray<{ startAt: number; endAt: number }>,
  lastAt: number,
): Array<{ startedAt: string; finishedAt: string }> {
  return spans
    .map(span => ({ startAt: span.startAt, endAt: span.endAt > 0 ? span.endAt : Math.max(span.startAt, lastAt) }))
    .filter(span => span.endAt > span.startAt)
    .map(span => ({ startedAt: new Date(span.startAt).toISOString(), finishedAt: new Date(span.endAt).toISOString() }))
}
