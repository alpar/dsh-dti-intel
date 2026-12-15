import test from 'node:test'
import assert from 'node:assert/strict'
import {
  writeRun,
  writeWave,
  writeAgent,
} from '../lib/automation/runs/run-record.js'
import { readRunHistory } from '../lib/plugin-page/server/index.js'
import { memoryRunTable } from './helpers/memory-run-table.mjs'

/**
 * The three-layer run record, against the storage-domain table.
 *
 * Run records live only in the domain now: one row per runId, with the wave and
 * agent layers merged inside that row. The old file layout (`runs.jsonl` plus a
 * per-run directory) is gone, so these tests describe the shape the page reads.
 */

/* ── three-layer writes ──────────────────────────────────────────────────── */

test('a run row carries its wave and agent layers', async () => {
  const table = memoryRunTable()
  await writeRun(table, {
    runId: 'run-1', taskId: 't1', status: 'succeeded',
    startedAt: '2026-12-04T00:00:00Z', finishedAt: '2026-12-04T00:01:00Z',
    durationMs: 60000, errorCount: 0,
  })
  await writeWave(table, 'run-1', { wave: 1, status: 'succeeded', roles: ['a', 'b'] })
  await writeWave(table, 'run-1', { wave: 2, status: 'failed' })
  await writeAgent(table, 'run-1', { wave: 1, role: 'a', status: 'succeeded', output: 'a.txt' })
  await writeAgent(table, 'run-1', { wave: 2, role: 'b', status: 'failed' })

  assert.equal(table.size(), 1, 'one row per runId, not one per layer')
  const row = table.get('run-1')
  assert.equal(row.status, 'succeeded', 'the run layer survives the later writes')
  assert.deepEqual(row.waves.map(w => w.wave), [1, 2])
  assert.equal(row.agents.length, 2)
  assert.deepEqual(row.agents.filter(a => a.wave === 1).map(a => a.role), ['a'])
})

test('wave and agent layers are isolated per runId', async () => {
  const table = memoryRunTable()
  await writeRun(table, { runId: 'run-a', status: 'succeeded', startedAt: '2026-12-04T00:00:00Z' })
  await writeRun(table, { runId: 'run-b', status: 'succeeded', startedAt: '2026-12-03T00:00:00Z' })
  await writeWave(table, 'run-a', { wave: 1, status: 'succeeded' })
  await writeWave(table, 'run-b', { wave: 1, status: 'failed' })
  await writeAgent(table, 'run-a', { wave: 1, role: 'x', status: 'succeeded' })

  assert.equal(table.get('run-a').waves[0].status, 'succeeded')
  assert.equal(table.get('run-b').waves[0].status, 'failed')
  assert.equal(table.get('run-b').agents, undefined, 'agents do not bleed across runs')
  assert.equal(table.size(), 2)
})

test('records keep extra fields and normalize numbers', async () => {
  const table = memoryRunTable()
  const row = await writeRun(table, {
    runId: 'r', taskId: 't', status: 'succeeded', extra: 'kept',
    durationMs: '123', errorCount: '2',
  })
  assert.equal(row.extra, 'kept')
  assert.equal(row.durationMs, 123)
  assert.equal(row.errorCount, 2)
  assert.equal(row.runId, 'r')
})

/* ── typed guards ────────────────────────────────────────────────────────── */

test('every writer requires its identifiers with a typed INVALID_INPUT', async () => {
  const table = memoryRunTable()
  await assert.rejects(() => writeRun(table, { taskId: 't' }), error => error && error.code === 'INVALID_INPUT')
  await assert.rejects(() => writeWave(table, '', { wave: 1 }), error => error && error.code === 'INVALID_INPUT')
  await assert.rejects(() => writeAgent(table, '', { role: 'a' }), error => error && error.code === 'INVALID_INPUT')
  await assert.rejects(() => writeRun(undefined, { runId: 'x' }), error => error && error.code === 'INVALID_INPUT')
})

/* ── the reader ──────────────────────────────────────────────────────────── */

test('a run written many times keeps its last state, one row', async () => {
  const table = memoryRunTable()
  // A run's status transitions rewrite the same row; the reader sees one run.
  await writeRun(table, { runId: 'run-x', taskId: 't', status: 'queued', startedAt: '2026-12-04T00:00:00Z' })
  await writeRun(table, { runId: 'run-x', taskId: 't', status: 'running', startedAt: '2026-12-04T00:00:00Z' })
  await writeRun(table, { runId: 'run-x', taskId: 't', status: 'succeeded', startedAt: '2026-12-04T00:00:00Z', errorCount: 0 })
  // A second, unrelated run must survive alongside it.
  await writeRun(table, { runId: 'run-y', taskId: 't2', status: 'failed', startedAt: '2026-12-03T00:00:00Z', errorCount: 2 })

  const rows = readRunHistory(table, 40)
  assert.equal(rows.length, 2, 'one row per runId')
  assert.equal(rows.find(row => row.runId === 'run-x').status, 'succeeded', 'the newest state wins')
  assert.equal(rows.find(row => row.runId === 'run-y').status, 'failed')
})

test('a row without a runId is skipped rather than collapsed into another', () => {
  // The table is keyed by runId, so a row without one cannot be stored and must
  // not be mistaken for a different run.
  const table = memoryRunTable([
    { runId: 'r1', taskId: 't', status: 'success', startedAt: '2026-12-01T00:00:00Z' },
    { taskId: 't', status: 'failed', startedAt: '2026-12-02T00:00:00Z' },
  ])
  const rows = readRunHistory(table, 10)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].runId, 'r1')
})

test('raw storage keeps its status but the dashboard normalizes it', () => {
  const table = memoryRunTable([
    { runId: 'r1', taskId: 't', status: 'success', startedAt: '2026-12-01T00:00:00Z' },
    { runId: 'r2', taskId: 't', status: 'passed', startedAt: '2026-12-02T00:00:00Z' },
  ])
  const rows = readRunHistory(table, 10)
  // The reader keeps the raw value; canonRuns buckets aliases for the dashboard.
  assert.deepEqual(rows.map(row => row.status).sort(), ['passed', 'success'])
})

test('run history keeps CapGen error detail fields', () => {
  const table = memoryRunTable([{
    runId: 'r1', taskId: 't', status: 'failed', startedAt: '2026-12-01T00:00:00Z',
    errors: [
      { at: '2026-12-01T00:01:00Z', phase: 'run', severity: 'error', message: 'boom', code: 'E1', tool: 'bash', callId: 'c1' },
      { at: '', phase: '', severity: '', message: '', code: '' },
    ],
  }])
  const row = readRunHistory(table, 10)[0]
  assert.equal(row.errors.length, 1, 'empty-message errors are dropped')
  assert.equal(row.errors[0].tool, 'bash')
  assert.equal(row.errors[0].callId, 'c1')
})
