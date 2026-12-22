import type { AgentLike } from './session-runner-support.js'

interface SessionTreeContext {
  get?: (name: string) => unknown
  logger?: { info?: (message: string) => unknown }
}

/** Signals a drained tree, so callers can tell "still running" from "stopped". */
export interface StopTreeResult {
  /** A live Agent was found for this id. */
  found: boolean
  /** Its `cancel` was actually delivered while it was running. */
  canceled: boolean
  /** The Agent's lifecycle state when the request was read. */
  status: string
}

/**
 * Stop a session and drain its descendants so late child results cannot wake the tree.
 *
 * `cancel` is not a request the Agent queues: the host itself only calls it when
 * `status === 'running'`, because an idle Agent has no turn to interrupt. Calling
 * it anyway returned without error, so this used to report a successful cancel
 * while the run carried on to `succeeded` — the worst possible answer, since the
 * user stops trusting the button and the run keeps spending tokens. The result
 * now says what actually happened instead of what was attempted.
 */
export async function stopSessionTree(
  ctx: SessionTreeContext,
  sessionId: string,
  knownAgent?: AgentLike,
  reason = 'user',
): Promise<StopTreeResult> {
  let agent: AgentLike | undefined = knownAgent
  try {
    const registry = ctx.get?.('agents') as { get?: (id: string) => AgentLike | undefined } | undefined
    agent = registry?.get?.(sessionId) ?? agent
  } catch { /* use the agent handle already held by the runner */ }
  if (agent === undefined) return { found: false, canceled: false, status: 'absent' }
  const cancel = agent.cancel
  if (typeof cancel !== 'function') return { found: true, canceled: false, status: 'no-cancel' }
  // An Agent that is not running has no turn to cancel. Reporting success there
  // is what made the cancel button look broken-but-fine: the page said ok and
  // the run finished green minutes later. An Agent whose status cannot be read
  // is still worth cancelling — the alternative is refusing a real request.
  const status = typeof agent.status === 'string' ? agent.status : 'unknown'
  // `!= null` on purpose: a host may signal "unknown" with null just as well as
  // with an absent field, and reading null as "not running" would refuse a real
  // cancel. Only a readable, non-running status short-circuits.
  if (agent.status != null && status !== 'running') {
    return { found: true, canceled: false, status }
  }
  let delivered = false
  try {
    await Promise.resolve(cancel.call(agent, { kind: reason }))
    delivered = true
  } catch { /* raced with the turn settling; fall through to the drain */ }
  try {
    const subagents = ctx.get?.('subagents') as {
      drainDescendants?: (parents: AgentLike[]) => Promise<unknown>
    } | undefined
    if (typeof subagents?.drainDescendants === 'function') {
      let timer: ReturnType<typeof setTimeout> | undefined
      try {
        await Promise.race([
          Promise.resolve(subagents.drainDescendants([agent])).catch(() => undefined),
          new Promise(resolve => {
            timer = setTimeout(resolve, 10_000)
            timer.unref?.()
          }),
        ])
      } finally {
        if (timer !== undefined) clearTimeout(timer)
      }
    }
  } catch (error) {
    ctx.logger?.info?.('dti: draining subagents failed: ' + String(error))
  }
  return { found: true, canceled: delivered, status }
}
