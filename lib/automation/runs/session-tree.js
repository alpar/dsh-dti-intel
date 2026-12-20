/** Stop a session and drain its descendants so late child results cannot wake the tree. */
export async function stopSessionTree(ctx, sessionId, knownAgent, reason = 'user') {
    let agent = knownAgent;
    try {
        const registry = ctx.get?.('agents');
        agent = registry?.get?.(sessionId) ?? agent;
    }
    catch { /* use the agent handle already held by the runner */ }
    const cancel = agent?.cancel;
    if (agent === undefined || typeof cancel !== 'function')
        return false;
    try {
        await Promise.resolve(cancel.call(agent, { kind: reason }));
    }
    catch { /* already idle or disposed */ }
    try {
        const subagents = ctx.get?.('subagents');
        if (typeof subagents?.drainDescendants === 'function') {
            let timer;
            try {
                await Promise.race([
                    Promise.resolve(subagents.drainDescendants([agent])).catch(() => undefined),
                    new Promise(resolve => {
                        timer = setTimeout(resolve, 10_000);
                        timer.unref?.();
                    }),
                ]);
            }
            finally {
                if (timer !== undefined)
                    clearTimeout(timer);
            }
        }
    }
    catch (error) {
        ctx.logger?.info?.('dti: draining subagents failed: ' + String(error));
    }
    return true;
}
