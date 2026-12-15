import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeRunStatus, outcomeOf, isTerminal } from '../lib/automation/runs/run-status.js'
import { summarize, buildHeatmap, buildNotices, readRunHistory } from '../lib/plugin-page/server/index.js'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { memoryRunTable } from './helpers/memory-run-table.mjs'

test('normalizeRunStatus folds every writer spelling into one vocabulary', () => {
  for (const alias of ['success', 'succeeded', 'passed', 'ok', 'done']) {
    assert.equal(normalizeRunStatus(alias), 'succeeded', alias)
  }
  for (const alias of ['failed', 'error', 'errored']) {
    assert.equal(normalizeRunStatus(alias), 'failed', alias)
  }
  assert.equal(normalizeRunStatus('timed_out'), 'timed_out')
  assert.equal(normalizeRunStatus('timeout'), 'timed_out')
  assert.equal(normalizeRunStatus('cancelled'), 'canceled')
  assert.equal(normalizeRunStatus('SUCCEEDED'), 'succeeded', 'case insensitive')
  assert.equal(normalizeRunStatus('something_weird'), 'unknown')
})

test('summarize counts aliases as success, not as failures', () => {
  const out = summarize(
    [],
    [
      { status: 'success', startedAt: '2026-12-03T00:00:00Z' },
      { status: 'passed', startedAt: '2026-12-03T00:00:00Z' },
      { status: 'succeeded', startedAt: '2026-12-03T00:00:00Z' },
      { status: 'failed', startedAt: '2026-12-03T00:00:00Z' },
      { status: 'timed_out', startedAt: '2026-12-03T00:00:00Z' },
    ],
    [],
  )
  assert.equal(out.successCount, 3, 'success/passed/succeeded are one bucket')
  assert.equal(out.failureCount, 1, 'timed_out is not counted as a plain failure but is not success either')
  assert.equal(out.runCount, 5)
})

test('heatmap buckets passed and succeeded together', () => {
  const cells = buildHeatmap([
    { status: 'passed', errorCount: 0, startedAt: '2026-12-03T08:00:00+08:00' },
    { status: 'succeeded', errorCount: 0, startedAt: '2026-12-03T09:00:00+08:00' },
  ], { days: 1, today: new Date('2026-12-03T12:00:00+08:00') })
  assert.equal(cells[0].total, 2)
  assert.equal(cells[0].success, 2)
  assert.equal(cells[0].failed, 0)
})

test('raw storage keeps its status but the dashboard normalizes it', () => {
  // The store is a faithful record: it must not silently rewrite what a writer
  // stored. Normalization happens at the read/aggregate boundary instead.
  const table = memoryRunTable([
    { runId: 'r1', status: 'success', startedAt: '2026-12-03T08:00:00Z' },
    { runId: 'r2', status: 'passed', startedAt: '2026-12-02T08:00:00Z' },
  ])
  const rows = readRunHistory(table, 10)
  assert.deepEqual(rows.map(r => r.status).sort(), ['passed', 'success'], 'storage keeps the raw value')
  const out = summarize([], rows, [])
  assert.equal(out.successCount, 2, 'both aliases count as success at the dashboard boundary')
})

test('notices treat a succeeded last run as healthy and a failed one as error', () => {
  const tasks = [{ id: 't1', title: '日报', status: 'active' }]
  const ok = buildNotices([{ taskId: 't1', status: 'passed', startedAt: '2026-12-03T08:00:00Z' }], tasks, { now: '2026-12-03T09:00:00Z' })
  assert.equal(ok.filter(n => n.kind === 'failed').length, 0)
  const bad = buildNotices([{ taskId: 't1', status: 'failed', startedAt: '2026-12-03T08:00:00Z', errorCount: 2 }], tasks, { now: '2026-12-03T09:00:00Z' })
  assert.equal(bad.filter(n => n.kind === 'failed').length, 1)
})

test('outcomeOf stays consistent with the canonical vocabulary', () => {
  assert.equal(outcomeOf({ kind: 'completed', hasTurnBoundary: true }), 'succeeded')
  assert.equal(normalizeRunStatus(outcomeOf({ kind: 'completed', hasTurnBoundary: true })), 'succeeded')
  assert.equal(isTerminal('succeeded'), true)
})
