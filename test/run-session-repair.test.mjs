import test from 'node:test'
import assert from 'node:assert/strict'

import { planRunSessionRepair, repairRunSessions, readSessionIndex } from '../lib/automation/runs/run-session-repair.js'

const T = (iso) => Date.parse(iso)

function session(id, createdAt, cwd, preset = 'dsh-dti-intel') {
  return { id, createdAt, cwd, preset }
}

test('a run with no session gains one from an exact start-time match', () => {
  const rows = [{
    runId: 'r1',
    status: 'failed',
    startedAt: '2026-12-05T02:53:27.187Z',
    finishedAt: '2026-12-05T02:53:27.248Z',
    sessionId: '',
    workspacePath: '/w/bot',
  }]
  const index = [session('s1', T('2026-12-05T02:53:27.187Z'), '/w/bot')]
  const patch = planRunSessionRepair(rows, index)
  assert.equal(patch.size, 1)
  assert.equal(patch.get('r1').sessionId, 's1')
})

test('a non-DTi preset at the same instant is not accepted', () => {
  const rows = [{ runId: 'r2', status: 'succeeded', startedAt: '2026-12-04T10:28:03.287Z', sessionId: '', workspacePath: '' }]
  const index = [session('s2', T('2026-12-04T10:28:03.287Z'), '/w/default', 'cordis')]
  assert.equal(planRunSessionRepair(rows, index).size, 0)
})

test('a start time outside the window is not accepted', () => {
  const rows = [{ runId: 'r3', status: 'failed', startedAt: '2026-12-05T02:53:27.187Z', sessionId: '', workspacePath: '/w' }]
  const index = [session('s3', T('2026-12-05T02:53:59.187Z'), '/w')]
  assert.equal(planRunSessionRepair(rows, index).size, 0)
})

test('a moved workspace is accepted only when the start matches to the second', () => {
  const base = { runId: 'r4', status: 'failed', startedAt: '2026-12-05T02:54:31.237Z', sessionId: '', workspacePath: '/w/.dsh-dti-intel_workspace' }
  const moved = [session('s4', T('2026-12-05T02:54:31.237Z'), '/w/Digital-twin-intel-workspace')]
  assert.equal(planRunSessionRepair([base], moved).get('r4')?.sessionId, 's4')
  const late = [session('s5', T('2026-12-05T02:54:39.000Z'), '/w/Digital-twin-intel-workspace')]
  assert.equal(planRunSessionRepair([base], late).size, 0)
})

test('a dead pointer is cleared and kept for audit when nothing matches', () => {
  const rows = [{
    runId: 'r5',
    status: 'canceled',
    startedAt: '2026-12-04T11:31:11.686Z',
    sessionId: 'session-gone',
    workspacePath: '/w',
  }]
  const patch = planRunSessionRepair(rows, [], new Set(['other-session']))
  const row = patch.get('r5')
  assert.equal(row.sessionId, '')
  assert.equal(row.sessionIdOriginal, 'session-gone')
  assert.equal(row.sessionMissing, true)
})

test('a dead pointer survives when the disk set cannot prove it is gone', () => {
  const rows = [{ runId: 'r5b', status: 'canceled', startedAt: '2026-12-04T11:31:11.686Z', sessionId: 'session-gone', workspacePath: '/w' }]
  assert.equal(planRunSessionRepair(rows, []).size, 0, 'no disk proof means no destructive clear')
  assert.equal(planRunSessionRepair(rows, [], new Set(['session-gone'])).size, 0, 'a live id is never cleared')
})

test('a valid pointer is left untouched', () => {
  const rows = [{ runId: 'r6', status: 'succeeded', startedAt: '2026-12-09T00:00:00.000Z', sessionId: 's6' }]
  const index = [session('s6', T('2026-12-09T00:00:00.000Z'), '/w')]
  assert.equal(planRunSessionRepair(rows, index).size, 0)
})

test('skipped rows never gain a session; their start time moves to the skip moment', () => {
  const rows = [{
    runId: 'skipped-1',
    status: 'skipped_overlap',
    startedAt: '2026-12-09T23:50:00.000Z',
    finishedAt: '2026-12-10T11:41:07.438Z',
    durationMs: 0,
    sessionId: '',
  }]
  const patch = planRunSessionRepair(rows, [session('s7', T('2026-12-09T23:50:00.000Z'), '/w')])
  const row = patch.get('skipped-1')
  assert.equal(row.sessionId, '', 'a skipped row must not gain a session pointer')
  assert.equal(row.startedAt, '2026-12-10T11:41:07.438Z')
  assert.equal(row.durationMs, 0)
})

test('repairRunSessions writes only the changed rows and counts them', async () => {
  const rows = [
    { runId: 'a', status: 'failed', startedAt: '2026-12-05T02:53:27.187Z', sessionId: '', workspacePath: '/w' },
    { runId: 'b', status: 'succeeded', startedAt: '2026-12-09T00:00:00.000Z', sessionId: 'ok' },
    { runId: 'c', status: 'skipped_overlap', startedAt: '2026-12-09T23:50:00.000Z', finishedAt: '2026-12-10T11:41:07.438Z', durationMs: 0, sessionId: '' },
  ]
  const table = {
    *entries() { for (const row of rows) yield [row.runId, row] },
    async put() {},
  }
  const index = [session('s1', T('2026-12-05T02:53:27.187Z'), '/w'), session('ok', T('2026-12-09T00:00:00.000Z'), '/w')]
  const result = await repairRunSessions(table, index, new Set())
  assert.deepEqual(result, { linked: 1, missing: 0, normalized: 1 })
})

test('readSessionIndex reads the projection cache without touching session logs', () => {
  const files = {
    '/cache/a.json': JSON.stringify({ record: { identity: { createdAt: 1000, cwd: '/w' }, rows: { agentPreset: { val: 'dti-analyst' } } } }),
    '/cache/b.json': JSON.stringify({ record: { identity: { createdAt: 2000, cwd: '/x' }, rows: {} } }),
    '/cache/bad.json': 'not json',
  }
  const index = readSessionIndex('/cache', {
    readFileSync: p => files[p],
    readdirSync: () => ['a.json', 'b.json', 'bad.json'],
  })
  assert.deepEqual(index, [
    { id: 'a', createdAt: 1000, cwd: '/w', preset: 'dti-analyst' },
    { id: 'b', createdAt: 2000, cwd: '/x', preset: '' },
  ])
})


test('an empty index performs no repair at all', async () => {
  const rows = [{ runId: 'x', status: 'failed', startedAt: '2026-12-05T02:53:27.187Z', sessionId: 'gone', workspacePath: '/w' }]
  const table = { *entries() { for (const row of rows) yield [row.runId, row] }, async put() { throw new Error('must not write') } }
  const result = await repairRunSessions(table, [], new Set())
  assert.deepEqual(result, { linked: 0, missing: 0, normalized: 0 })
})
