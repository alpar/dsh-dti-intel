import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp, writeFile } from 'node:fs/promises'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { memoryRunTable } from './helpers/memory-run-table.mjs'

import { filterRuns, runCounts, readRunHistory } from '../lib/plugin-page/server/index.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function run(id, status, startedAt = '2026-12-06T00:00:00.000Z') {
  return { runId: id, taskId: 'task-1', status, startedAt, durationMs: 1000, errorCount: 0 }
}

const RUNS = [
  run('r1', 'queued'),
  run('r2', 'starting'),
  run('r3', 'running'),
  run('r4', 'succeeded'),
  run('r5', 'failed'),
  run('r6', 'timed_out'),
  run('r7', 'canceled'),
  run('r8', 'blocked_requires_user'),
]

test('active filter matches the running bucket, not the literal "active" status', () => {
  const active = filterRuns(RUNS, { state: 'active' })
  assert.deepEqual(active.map(row => row.runId), ['r1', 'r2', 'r3'])
})

test('failed filter matches every failure status counted by the chip', () => {
  const failed = filterRuns(RUNS, { state: 'failed' })
  assert.deepEqual(failed.map(row => row.runId), ['r5', 'r6', 'r7', 'r8'])
})

test('filter result sizes equal the counts shown on each chip', () => {
  const counts = runCounts(RUNS)
  assert.equal(filterRuns(RUNS, { state: 'all' }).length, counts.all)
  assert.equal(filterRuns(RUNS, { state: 'active' }).length, counts.active)
  assert.equal(filterRuns(RUNS, { state: 'succeeded' }).length, counts.succeeded)
  assert.equal(filterRuns(RUNS, { state: 'failed' }).length, counts.failed)
})

test('skipped_overlap occurrences stay out of the run list and its counts', () => {
  const rows = [...RUNS, { ...run('r-skipped', 'skipped_overlap'), trigger: 'scheduled' }]
  const listed = filterRuns(rows, { state: 'all' })
  assert.equal(listed.some(row => row.runId === 'r-skipped'), false, 'a skipped occurrence is not a run')
  assert.equal(listed.length, RUNS.length)
  for (const state of ['active', 'succeeded', 'failed']) {
    assert.equal(filterRuns(rows, { state }).some(row => row.runId === 'r-skipped'), false)
  }
  const counts = runCounts(rows)
  assert.equal(counts.all, RUNS.length, 'the All chip must not count skipped occurrences')
  assert.equal(counts.all, filterRuns(rows, { state: 'all' }).length)
})

test('each run row owns its error panel', async () => {
  const source = await readFile(join(ROOT, 'plugin-page/client-src/runs.js'), 'utf8')
  const runRow = source.slice(source.indexOf('function RunRow'), source.indexOf('/** Paged list state'))
  assert.ok(runRow.includes('const [errorsOpen, setErrorsOpen] = React.useState(false)'), 'each row needs its own error panel state')
  assert.ok(runRow.includes('const toggleErrors = event => {'), 'error panel must toggle independently')
  assert.ok(runRow.includes("fetchPage('/run/detail?key=' + encodeURIComponent(String(run.runId"), 'error details load on demand')
  assert.equal(runRow.includes('setOpen'), false, 'there is no detail card state to coordinate with')
})

test('run detail card is gone; the row summary is not interactive', async () => {
  const source = await readFile(join(ROOT, 'plugin-page/client-src/runs.js'), 'utf8')
  assert.equal(source.includes('dti-run-detail'), false, 'detail card markup must be removed')
  assert.equal(source.includes('dti-run-facts'), false, 'detail facts must be removed')
  assert.equal(source.includes('dti-run-message'), false, 'duplicate message block must be removed')
  assert.equal(source.includes('role: \'button\', tabIndex: 0'), false, 'summary must not act as a detail toggle')
})

test('run history keeps CapGen error detail fields', async () => {
  {
    // Records come from the domain table; the reader normalizes the error list.
    const table = memoryRunTable([{
      runId: 'r-rich', taskId: 't-rich', status: 'failed', startedAt: '2026-12-06T00:00:00Z',
      errorCount: 1,
      errors: [{ at: '2026-12-06T00:00:01Z', phase: 'tool', severity: 'warn', code: 'SEARCH_TIMEOUT', message: 'provider timeout', tool: 'web_search', callId: 'call-1' }],
    }])
    const [row] = readRunHistory(table, 10)
    assert.equal(row.errors[0].at, '2026-12-06T00:00:01Z')
    assert.equal(row.errors[0].phase, 'tool')
    assert.equal(row.errors[0].severity, 'warn')
    assert.equal(row.errors[0].tool, 'web_search')
    assert.equal(row.errors[0].callId, 'call-1')
  }
})

test('page load error banner can be dismissed and re-arms after recovery', async () => {
  const source = await readFile(join(ROOT, 'plugin-page/client-src/atoms.js'), 'utf8')
  assert.ok(source.includes('const [loadErrorDismissed, setLoadErrorDismissed] = React.useState(false)'), 'missing dismiss state')
  assert.ok(source.includes('if (!loadError) setLoadErrorDismissed(false)'), 'banner must re-arm after recovery')
  assert.ok(source.includes('loadError && !loadErrorDismissed'), 'dismissed banner must not render')
  assert.ok(source.includes("onClick: () => setLoadErrorDismissed(true)"), 'missing close action')
})
