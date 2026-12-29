import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_WAIT_SLICE_MS, MAX_WAIT_SLICE_MS, waitForAgentsToolDefinition } from '../lib/automation/tools/wait-agents.js'

function agent(overrides = {}) {
  return {
    session: { id: 'session-root', header: {} },
    inbox: { nextTurn: [], nextStep: [] },
    status: 'running',
    ...overrides,
  }
}

function deps(overrides = {}) {
  return {
    subagents: () => ({ waitForTreeWork: async () => true }),
    agents: () => ({ get: () => undefined }),
    now: () => 1000,
    ...overrides,
  }
}

test('wait_for_agents returns all_settled immediately when the tree is empty', async () => {
  const tool = waitForAgentsToolDefinition(deps({ subagents: () => ({ waitForTreeWork: async () => false }) }))
  const result = await tool.execute({}, { agent: agent(), signal: new AbortController().signal })
  assert.equal(result.status, 'all_settled')
  assert.deepEqual(result.running, [])
  assert.equal(result.pending_messages, 0)
  assert.equal(tool.name, 'wait_for_agents')
  assert.equal(tool.isConcurrencySafe, undefined, 'waiting is an ordering barrier, never concurrent-safe')
})

test('wait_for_agents returns message when a child relay is already pending', async () => {
  const tool = waitForAgentsToolDefinition(deps())
  const relay = { source: { kind: 'agent-message' } }
  const result = await tool.execute({}, { agent: agent({ inbox: { nextTurn: [relay], nextStep: [] } }), signal: new AbortController().signal })
  assert.equal(result.status, 'message')
  assert.equal(result.pending_messages, 1)
})

test('settlement notices are not actionable messages', async () => {
  const tool = waitForAgentsToolDefinition(deps({ subagents: () => ({ waitForTreeWork: async () => false }) }))
  const notice = { source: { kind: 'subagent-settled' } }
  const result = await tool.execute({}, { agent: agent({ inbox: { nextTurn: [notice], nextStep: [] } }), signal: new AbortController().signal })
  assert.equal(result.status, 'all_settled')
  assert.equal(result.pending_messages, 0)
})

test('user input wins over a child relay', async () => {
  const tool = waitForAgentsToolDefinition(deps())
  const user = { source: { kind: 'user' } }
  const relay = { source: { kind: 'agent-message' } }
  const result = await tool.execute({}, { agent: agent({ inbox: { nextTurn: [relay, user], nextStep: [] } }), signal: new AbortController().signal })
  assert.equal(result.status, 'user_input')
  assert.equal(result.pending_messages, 2)
})

test('timeout lists still-running children instead of pretending completion', async () => {
  const tool = waitForAgentsToolDefinition(deps({
    waitSliceMs: 10,
    subagents: () => ({
      waitForTreeWork: () => new Promise(() => {}),
      listDescendants: async () => [{ kind: 'child', id: 'c1', label: 'collector', activity: 'running' }],
    }),
  }))
  const result = await tool.execute({}, { agent: agent(), signal: new AbortController().signal })
  assert.equal(result.status, 'timeout')
  assert.deepEqual(result.running, [{ id: 'c1', label: 'collector' }])
  assert.match(result.hint, /继续调用 wait_for_agents/)
})

test('a relay arriving while waiting returns message and disposes the listener', async () => {
  let listener
  const events = {
    on: (name, fn) => { if (name === 'agent/inbox/inserted') listener = fn; return () => { listener = undefined } },
  }
  const tool = waitForAgentsToolDefinition(deps({
    events,
    waitSliceMs: 5000,
    subagents: () => ({ waitForTreeWork: () => new Promise(() => {}) }),
  }))
  const a = agent()
  const pending = tool.execute({}, { agent: a, signal: new AbortController().signal })
  await new Promise(resolve => setTimeout(resolve, 20))
  const relay = { source: { kind: 'agent-message' } }
  // The host inserts the message into the inbox before emitting the event;
  // pendingCounts reads the inbox, so the test must do the same.
  a.inbox.nextStep.push(relay)
  listener({ agent: a, message: relay })
  const result = await pending
  assert.equal(result.status, 'message')
  assert.equal(listener, undefined, 'the inbox listener must be disposed after returning')
})

test('only the root may wait; a delegated subagent is rejected', async () => {
  const tool = waitForAgentsToolDefinition(deps())
  await assert.rejects(
    () => tool.execute({}, { agent: agent({ session: { id: 'child-1', header: { origin: 'subagent' } } }), signal: new AbortController().signal }),
    /只对主 Agent 开放/,
  )
})

test('a user fork (parentSession without subagent origin) is still treated as root', async () => {
  const tool = waitForAgentsToolDefinition(deps({ subagents: () => ({ waitForTreeWork: async () => false }) }))
  const result = await tool.execute({}, {
    agent: agent({ session: { id: 'fork-1', header: { parentSession: 'session-parent' } } }),
    signal: new AbortController().signal,
  })
  assert.equal(result.status, 'all_settled')
})

test('missing subagents service fails loudly and names both wait methods', async () => {
  const tool = waitForAgentsToolDefinition(deps({ subagents: () => undefined }))
  await assert.rejects(
    () => tool.execute({}, { agent: agent(), signal: new AbortController().signal }),
    /waitForTreeWork\/waitForChildren/,
  )
})

test('waitForTreeWork is preferred over the rollback name waitForChildren', async () => {
  let treeCalls = 0
  let childCalls = 0
  const tool = waitForAgentsToolDefinition(deps({
    subagents: () => ({
      waitForTreeWork: async () => { treeCalls += 1; return false },
      waitForChildren: async () => { childCalls += 1; return false },
    }),
  }))
  await tool.execute({}, { agent: agent(), signal: new AbortController().signal })
  assert.equal(treeCalls, 1)
  assert.equal(childCalls, 0)
})

test('the rollback name still works when only waitForChildren exists', async () => {
  let calls = 0
  const tool = waitForAgentsToolDefinition(deps({
    subagents: () => ({ waitForChildren: async () => { calls += 1; return false } }),
  }))
  const result = await tool.execute({}, { agent: agent(), signal: new AbortController().signal })
  assert.equal(result.status, 'all_settled')
  assert.equal(calls, 1)
})

test('cancellation ends the wait and removes the inbox listener', async () => {
  let disposed = false
  const events = { on: () => () => { disposed = true } }
  const tool = waitForAgentsToolDefinition(deps({
    events,
    waitSliceMs: 5000,
    subagents: () => ({ waitForTreeWork: () => new Promise(() => {}) }),
  }))
  const controller = new AbortController()
  const pending = tool.execute({}, { agent: agent(), signal: controller.signal })
  await new Promise(resolve => setTimeout(resolve, 10))
  controller.abort(new Error('stop'))
  await assert.rejects(() => pending, /stop/)
  assert.equal(disposed, true)
})

test('the registered tool has a valid output schema', () => {
  const tool = waitForAgentsToolDefinition(deps())
  assert.equal(tool.output.schema.type, 'object')
  assert.deepEqual(tool.output.schema.properties.status.enum, ['all_settled', 'message', 'user_input', 'timeout'])
})

test('default wait slice is 90 seconds so the lead stops burning steps on 30s polls', () => {
  assert.equal(DEFAULT_WAIT_SLICE_MS, 90_000)
  assert.equal(MAX_WAIT_SLICE_MS, 180_000)
  const tool = waitForAgentsToolDefinition(deps())
  assert.ok(tool.description.includes('90 秒'), 'the description must name the new window')
})

test('the timeout hint tells the lead not to probe with bash between waits', async () => {
  const tool = waitForAgentsToolDefinition(deps({
    waitSliceMs: 10,
    subagents: () => ({
      waitForTreeWork: () => new Promise(() => {}),
      listDescendants: async () => [{ kind: 'child', id: 'c1', label: 'analyst', activity: 'running' }],
    }),
  }))
  const result = await tool.execute({}, { agent: agent(), signal: new AbortController().signal })
  assert.match(result.hint, /继续调用 wait_for_agents/)
  assert.match(result.hint, /不要先用 bash 查时钟或 ls 文件/)
})
