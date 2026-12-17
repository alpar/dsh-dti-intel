/**
 * The run-history memo: it must save work without ever hiding a change.
 *
 * The dangerous failure here is not "it did not cache", it is "it cached too
 * long". A run is written twice under the same key — `writeLiveRun` stores
 * `running`, `writeTerminalRun` overwrites it with the terminal state — so the
 * table length is identical across the most important transition there is. A
 * cache keyed on length would serve a running row forever, and the runs page
 * would show a task that never finishes.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { fingerprintOf, runsSnapshot, resetRunSnapshot } from '../lib/plugin-page/server/run-snapshot.js'

/** A table over a plain Map, matching the `{ entries() }` slice the readers use. */
function tableOf(rows) {
  const map = new Map(Object.entries(rows))
  return {
    map,
    entries: () => map.entries(),
  }
}

test('an unchanged table returns the same array instance', () => {
  const table = tableOf({ r1: { runId: 'r1', status: 'succeeded' } })
  let normalizations = 0
  const normalize = () => { normalizations += 1; return [{ runId: 'r1' }] }

  const first = runsSnapshot(table, 40, normalize)
  const second = runsSnapshot(table, 40, normalize)

  assert.equal(normalizations, 1, 'the second read must not re-normalize')
  assert.equal(first, second, 'and must hand back the very same array')
})

test('an overwrite that keeps the length is still detected', () => {
  // The transition this whole module exists for: same key, same count, new
  // state. Nothing about the table is "longer"; only the content moved.
  const table = tableOf({ r1: { runId: 'r1', status: 'running', finishedAt: '' } })
  let normalizations = 0
  const normalize = () => { normalizations += 1; return [{ status: table.map.get('r1').status }] }

  const running = runsSnapshot(table, 40, normalize)
  assert.equal(running[0].status, 'running')

  // writeTerminalRun writes the SAME key with the terminal record.
  table.map.set('r1', { runId: 'r1', status: 'succeeded', finishedAt: '2026-12-16T10:00:00Z' })

  const done = runsSnapshot(table, 40, normalize)
  assert.equal(normalizations, 2, 'an overwrite must re-normalize')
  assert.equal(done[0].status, 'succeeded', 'the reader must see the terminal state, not the running one')
  assert.equal(table.map.size, 1, 'the length never changed, which is why content is the key')
})

test('adding and removing a row both change the fingerprint', () => {
  const table = tableOf({ r1: { runId: 'r1', status: 'succeeded' } })
  const before = fingerprintOf(table)
  table.map.set('r2', { runId: 'r2', status: 'failed' })
  const added = fingerprintOf(table)
  table.map.delete('r2')
  const removed = fingerprintOf(table)

  assert.notEqual(before, added, 'a new row must change the fingerprint')
  assert.equal(removed, before, 'removing it again returns to the earlier fingerprint')
})

test('changing only sessionId or an equal-length errors payload invalidates the snapshot', () => {
  const table = tableOf({
    r1: {
      runId: 'r1', status: 'succeeded', taskId: 't1', title: 'same',
      sessionId: 'session-aaa', errors: [{ at: '2026-12-17T00:00:00Z', message: 'abc' }],
    },
  })
  let normalizations = 0
  const normalize = () => { normalizations += 1; return [{ sessionId: table.map.get('r1').sessionId }] }
  runsSnapshot(table, 40, normalize)
  const original = fingerprintOf(table)

  table.map.set('r1', { ...table.map.get('r1'), sessionId: 'session-aab' })
  const nextSession = fingerprintOf(table)
  assert.notEqual(nextSession, original, 'sessionId participates even when length and status stay fixed')
  runsSnapshot(table, 40, normalize)
  assert.equal(normalizations, 2, 'a new sessionId forces normalization')

  table.map.set('r1', {
    ...table.map.get('r1'),
    errors: [{ at: '2026-12-17T00:00:00Z', message: 'xyz' }],
  })
  const nextErrors = fingerprintOf(table)
  assert.notEqual(nextErrors, nextSession, 'equal-length errors payloads still differ')
  runsSnapshot(table, 40, normalize)
  assert.equal(normalizations, 3, 'new error contents force normalization')
})

test('adding, deleting or reordering fields is reflected by whole-row serialization', () => {
  const table = tableOf({ r1: { runId: 'r1', status: 'succeeded', nested: { a: 1, b: [2, 3] } } })
  const original = fingerprintOf(table)
  table.map.set('r1', { ...table.map.get('r1'), roleMetrics: [{ role: 'analyst' }] })
  const withField = fingerprintOf(table)
  assert.notEqual(withField, original, 'a newly added field invalidates the fingerprint')

  const reordered = { nested: { b: [2, 3], a: 1 }, status: 'succeeded', runId: 'r1', roleMetrics: [{ role: 'analyst' }] }
  table.map.set('r1', reordered)
  assert.equal(fingerprintOf(table), withField, 'object key order is stable canonicalization, not content')

  table.map.set('r1', { nested: { a: 1, b: [2, 3] }, status: 'succeeded', runId: 'r1' })
  assert.equal(fingerprintOf(table), original, 'deleting that field returns to the original fingerprint')
})

test('iteration order does not change the fingerprint', () => {
  // The domain makes no ordering promise; two equal tables in different orders
  // are the same content and must not force a re-read.
  const a = new Map([['r1', { runId: 'r1', status: 'ok' }], ['r2', { runId: 'r2', status: 'ok' }]])
  const b = new Map([['r2', { runId: 'r2', status: 'ok' }], ['r1', { runId: 'r1', status: 'ok' }]])
  assert.equal(
    fingerprintOf({ entries: () => a.entries() }),
    fingerprintOf({ entries: () => b.entries() }),
  )
})

test('a different limit recomputes instead of returning the longer array', () => {
  const table = tableOf({ r1: { runId: 'r1' }, r2: { runId: 'r2' }, r3: { runId: 'r3' } })
  const all = () => [...table.map.keys()]
  const limited = () => [...table.map.keys()].slice(0, 2)

  const wide = runsSnapshot(table, 40, all)
  const narrow = runsSnapshot(table, 2, limited)

  assert.equal(wide.length, 3)
  assert.equal(narrow.length, 2, 'the smaller limit must not be served the wider slice')
  // and going back to the wide limit still works
  assert.equal(runsSnapshot(table, 40, all).length, 3)
})

test('a missing table normalizes nothing and does not throw', () => {
  let calls = 0
  const normalize = () => { calls += 1; return [] }
  assert.deepEqual(runsSnapshot(undefined, 40, normalize), [])
  assert.deepEqual(runsSnapshot({}, 40, normalize), [], 'a table without entries() is not usable')
  assert.equal(calls, 2, 'each call still runs the caller normalizer, which returns empty')
  assert.equal(fingerprintOf(undefined), '', 'no table fingerprints as empty')
})

test('two tables with equal content do not share a snapshot', () => {
  // WeakMap keyed by table object: equal content in two workspaces must not be
  // served the same array, or one workspace would mutate the other's rows.
  const a = tableOf({ r1: { runId: 'r1', status: 'ok' } })
  const b = tableOf({ r1: { runId: 'r1', status: 'ok' } })
  const first = runsSnapshot(a, 40, () => [{ from: 'a' }])
  const second = runsSnapshot(b, 40, () => [{ from: 'b' }])
  assert.notEqual(first, second)
  assert.equal(second[0].from, 'b')
})

test('resetRunSnapshot forces the next read to re-normalize', () => {
  const table = tableOf({ r1: { runId: 'r1' } })
  let normalizations = 0
  const normalize = () => { normalizations += 1; return [] }
  runsSnapshot(table, 40, normalize)
  runsSnapshot(table, 40, normalize)
  assert.equal(normalizations, 1)
  resetRunSnapshot(table)
  runsSnapshot(table, 40, normalize)
  assert.equal(normalizations, 2, 'after a reset the memo must not answer')
})

test('two limits coexist instead of evicting each other', () => {
  // `board.ts` reads the same table with `runScanLimit` (2000) and with 500. A
  // single cache slot made them thrash: every alternation recomputed, measured
  // at 118ms for 200 calls against 35ms for one call repeated. Both must be
  // served from their own entry now.
  const rows = new Map()
  for (let i = 0; i < 3000; i += 1) {
    rows.set('r' + i, { runId: 'r' + i, status: 'succeeded', startedAt: new Date(Date.now() - i * 1000).toISOString() })
  }
  const table = { entries: () => rows.entries() }
  let normalizations = 0
  const count = (limit) => () => { normalizations += 1; return new Array(Math.min(limit, rows.size)).fill(null) }

  const wide = runsSnapshot(table, 2000, count(2000))
  const narrow = runsSnapshot(table, 500, count(500))
  assert.equal(wide.length, 2000)
  assert.equal(narrow.length, 500)

  // Both are cached: asking again recomputes neither.
  assert.equal(runsSnapshot(table, 2000, count(2000)), wide, 'the 2000 slice is reused')
  assert.equal(runsSnapshot(table, 500, count(500)), narrow, 'the 500 slice is reused')
  assert.equal(normalizations, 2, 'each limit was computed exactly once')
})

test('a content change invalidates every limit at once', () => {
  // The per-limit slots must not outlive the data they were sliced from: a
  // running row is overwritten with its terminal state under the same key, so a
  // stale slot would serve "running" forever.
  const table = tableOf({ r1: { runId: 'r1', status: 'running' } })
  const wide = () => [{ status: table.map.get('r1').status }]
  const narrow = () => [{ status: table.map.get('r1').status }]

  assert.equal(runsSnapshot(table, 2000, wide)[0].status, 'running')
  assert.equal(runsSnapshot(table, 500, narrow)[0].status, 'running')

  table.map.set('r1', { runId: 'r1', status: 'succeeded', finishedAt: '2026-12-16T10:00:00Z' })

  assert.equal(runsSnapshot(table, 2000, wide)[0].status, 'succeeded', 'the wide slot must not survive the change')
  assert.equal(runsSnapshot(table, 500, narrow)[0].status, 'succeeded', 'nor the narrow one')
})
