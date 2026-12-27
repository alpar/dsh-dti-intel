import test from 'node:test'
import assert from 'node:assert/strict'
import { createIdleRecheck } from '../lib/automation/runs/session-runner-support.js'

/** Sessions service reading one session whose events are fixed at build time. */
function sessionsWith(events, listBehavior = 'ok') {
  const rows = [{ sessionId: 'painter-1', parentSession: 'session-1' }]
  const byId = {
    'session-1': { id: 'session-1', snapshotEvents: () => [{ type: 'turn/end', time: 2000 }] },
    'painter-1': { id: 'painter-1', snapshotEvents: () => events },
  }
  return {
    list: async () => {
      if (listBehavior === 'hang') return new Promise(() => {})
      return { value: rows }
    },
    get: async id => ({ value: byId[id] ?? byId['session-' + id] }),
  }
}

test('a tree event inside the idle window is progress', async () => {
  const recheck = createIdleRecheck({ sessions: sessionsWith([{ type: 'tool/call', time: Date.now() - 500 }]), idleMinutes: 1 })
  assert.equal(await recheck('session-1'), 'progress',
    'an event younger than the idle window proves the run is still working')
})

test('a tree quiet for the whole idle window is silent', async () => {
  const recheck = createIdleRecheck({ sessions: sessionsWith([{ type: 'tool/call', time: Date.now() - 10_000 }]), idleMinutes: 0.1 })
  assert.equal(await recheck('session-1'), 'silent', 'no event inside the window is a genuine lack of progress')
})

test('a missing sessions service is unreadable, never silent', async () => {
  // Reading "no service" as silent would kill runs whose re-arm paths are the
  // only thing broken; unreadable gets the bounded benefit of the doubt.
  const recheck = createIdleRecheck({ sessions: undefined, idleMinutes: 1 })
  assert.equal(await recheck('session-1'), 'unreadable')
})

test('a wedged sessions call is unreadable within the probe bound', async () => {
  const recheck = createIdleRecheck({
    sessions: sessionsWith([{ type: 'tool/call', time: Date.now() }], 'hang'),
    idleMinutes: 1,
    probeTimeoutMs: 50,
  })
  assert.equal(await recheck('session-1'), 'unreadable', 'a hung probe must not be read as a verdict')
})
