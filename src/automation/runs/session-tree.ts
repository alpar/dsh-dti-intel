import type { AgentLike } from './session-runner-support.js'

interface SessionTreeContext {
  get?: (name: string) => unknown
  logger?: { info?: (message: string) => unknown }
}

/** Stop a session and drain its descendants so late child results cannot wake the tree. */
export async function stopSessionTree(
  ctx: SessionTreeContext,
  sessionId: string,
  knownAgent?: AgentLike,
  reason = 'user',
): Promise<boolean> {
  let agent: AgentLike | undefined = knownAgent
  try {
    const registry = ctx.get?.('agents') as { get?: (id: string) => AgentLike | undefined } | undefined
    agent = registry?.get?.(sessionId) ?? agent
  } catch { /* use the agent handle already held by the runner */ }
  const cancel = agent?.cancel
  if (agent === undefined || typeof cancel !== 'function') return false
  try { await Promise.resolve(cancel.call(agent, { kind: reason })) } catch { /* already idle or disposed */ }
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
  return true
}
