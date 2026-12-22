import test from 'node:test'
import assert from 'node:assert/strict'
import { stopSessionTree } from '../lib/automation/runs/session-tree.js'

/** A context whose `agents` registry answers with the given Agent. */
function contextWith(agent, extra = {}) {
  return {
    get(name) {
      if (name === 'agents') return { get: () => agent }
      if (name === 'subagents') return { drainDescendants: async () => undefined }
      return extra[name]
    },
    logger: { info() {} },
  }
}

test('a running Agent is cancelled and reported as such', async () => {
  const calls = []
  const agent = { status: 'running', cancel(cause) { calls.push(cause.kind) } }
  const result = await stopSessionTree(contextWith(agent), 'session-1')
  assert.deepEqual(result, { found: true, canceled: true, status: 'running' })
  assert.deepEqual(calls, ['user'], 'the reason reaches the host cancel call')
})

test('an idle Agent is found but not reported as cancelled', async () => {
  // The host's `cancel` is a no-op outside a turn. Claiming success here is what
  // made the cancel button look accepted while the run finished green.
  const calls = []
  const agent = { status: 'idle', cancel() { calls.push('called') } }
  const result = await stopSessionTree(contextWith(agent), 'session-1')
  assert.deepEqual(result, { found: true, canceled: false, status: 'idle' })
  assert.deepEqual(calls, [], 'an idle Agent has no turn to interrupt')
})

test('a null status is treated as unknown, not as idle', async () => {
  // A host may signal "unknown" with null just as well as with an absent field.
  // Reading null as "not running" would refuse a cancel that would have worked.
  const calls = []
  const agent = { status: null, cancel(cause) { calls.push(cause.kind) } }
  const result = await stopSessionTree(contextWith(agent), 'session-1')
  assert.equal(result.canceled, true, 'unknown status must not block the cancel')
  assert.deepEqual(calls, ['user'])
})

test('an Agent without a status field is still cancelled', async () => {
  const calls = []
  const agent = { cancel(cause) { calls.push(cause.kind) } }
  const result = await stopSessionTree(contextWith(agent), 'session-1')
  assert.equal(result.canceled, true)
  assert.deepEqual(calls, ['user'])
})

test('an Agent without cancel is reported as found but uncancellable', async () => {
  const result = await stopSessionTree(contextWith({ status: 'running' }), 'session-1')
  assert.deepEqual(result, { found: true, canceled: false, status: 'no-cancel' })
})

test('no Agent for the id is distinct from an idle one', async () => {
  const result = await stopSessionTree(contextWith(undefined), 'session-1')
  assert.deepEqual(result, { found: false, canceled: false, status: 'absent' })
})

test('a cancel that throws does not report success', async () => {
  const agent = { status: 'running', cancel() { throw new Error('already disposed') } }
  const result = await stopSessionTree(contextWith(agent), 'session-1')
  assert.equal(result.found, true)
  assert.equal(result.canceled, false, 'a cancel that threw was not delivered')
})

test('the tree is drained after a cancel so late children cannot wake it', async () => {
  const drained = []
  const agent = { status: 'running', cancel() {} }
  const ctx = {
    get(name) {
      if (name === 'agents') return { get: () => agent }
      if (name === 'subagents') return { drainDescendants: async parents => { drained.push(parents.length) } }
      return undefined
    },
    logger: { info() {} },
  }
  await stopSessionTree(ctx, 'session-1')
  assert.deepEqual(drained, [1])
})
