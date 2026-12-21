import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { reconcileStaleRuns, STALE_RUN_STATUS } from '../lib/automation/runs/run-reconcile.js'

/**
 * An in-memory stand-in for the domain's `runs` table.
 *
 * The reconcile reads and writes the table now — there is no JSONL file to seed
 * — so the test builds the same table shape the host exposes.
 */
function seed(rows) {
  const map = new Map(rows.map(row => [String(row.runId), row]))
  return {
    entries: () => map.entries(),
    put: async (key, value) => { map.set(String(key), value) },
    get: key => map.get(String(key)),
  }
}

function lastRow(table, runId) {
  return table.get(runId)
}

test('a run that cannot prove its end is closed as unknown and not retried', async () => {
  const table = seed([{
    runId: 'run-a', status: 'running', startedAt: '2026-12-08T14:56:46.100Z',
    workspacePath: '/tmp/ws-a', sessionId: 'session-a',
    roles: [{ id: 'main', wave: 1, status: 'running' }],
    waves: [{ wave: 1, status: 'running', roles: ['main'] }],
  }])
  try {
    // No artifact copy exists any more: a run wrote into its own workspace, so
    // there is nothing to move when the record is settled.
    const result = await reconcileStaleRuns({
      runTable: table,
      outcomeFor: async () => undefined,
    })
    assert.equal(result.reconciled, 1)
    assert.equal(result.unknown, 1)
    const row = lastRow(table, 'run-a')
    assert.equal(row.status, STALE_RUN_STATUS)
    assert.ok(row.finishedAt, 'a closed run needs a finish time')
    assert.equal(row.roles[0].status, STALE_RUN_STATUS, 'phases must not stay running')
    assert.equal(row.waves[0].status, STALE_RUN_STATUS)
    assert.ok(row.errors.some(e => e.code === STALE_RUN_STATUS), 'the reason is recorded')
  } finally { /* table needs no cleanup */ }
})

test('a run whose turn can be proven settles with that outcome', async () => {
  const table = seed([{
    runId: 'run-b', status: 'running', startedAt: '2026-12-08T14:00:00.000Z',
    workspacePath: '/tmp/ws-b',
  }])
  try {
    const result = await reconcileStaleRuns({
      runTable: table,
      outcomeFor: async () => ({ status: 'failed' }),
    })
    assert.equal(result.unknown, 0, 'a proven run is not unknown')
    const row = lastRow(table, 'run-b')
    assert.equal(row.status, 'failed')
    assert.ok(row.errors.some(e => e.code === 'recovered_after_restart'))
  } finally { /* table needs no cleanup */ }
})

test('a finished run is left untouched', async () => {
  const table = seed([{ runId: 'run-c', status: 'succeeded', startedAt: '2026-12-08T10:00:00.000Z' }])
  try {
    const before = JSON.stringify(table.get('run-done'))
    const result = await reconcileStaleRuns({ runTable: table })
    assert.equal(result.reconciled, 0)
    assert.equal(JSON.stringify(table.get('run-done')), before, 'a settled row is left alone')
  } finally { /* table needs no cleanup */ }
})

test('a recovered success must still show its report, else NO_ARTIFACT', async () => {
  // A turn boundary proves the turn ended, not that the deliverable exists.
  // Without a report a recovered "succeeded" would be exactly the silent
  // failure the live path guards against.
  const table = seed([{
    runId: 'run-d', status: 'running', startedAt: new Date().toISOString(), category: 'monthly',
  }])
  const pipeline = mkdtempSync(join(tmpdir(), 'dti-pipe-'))
  try {
    await reconcileStaleRuns({
      runTable: table,
      outcomeFor: async () => ({ status: 'succeeded' }),
    })
    const row = lastRow(table, 'run-d')
    assert.equal(row.status, 'succeeded')
    assert.ok(row.errors.some(e => e.code === 'NO_ARTIFACT'), 'a missing report must be reported')
    assert.equal(row.errorCount, 1)
  } finally { rmSync(pipeline, { recursive: true, force: true }) }
})

test('a recovered success with a fresh report raises no artifact warning', async () => {
  const startedAt = new Date().toISOString()
  // The report lives in the workspace the run used, so the row names it.
  const workspace = mkdtempSync(join(tmpdir(), 'dti-ws-'))
  const table = seed([{
    runId: 'run-e', status: 'running', startedAt, category: 'monthly',
    workspacePath: workspace,
  }])
  try {
    mkdirSync(join(workspace, 'reports'), { recursive: true })
    writeFileSync(join(workspace, 'reports', '2026-12-deepdive.md'), '# report\n')
    await reconcileStaleRuns({
      runTable: table,
      outcomeFor: async () => ({ status: 'succeeded' }),
    })
    const row = lastRow(table, 'run-e')
    assert.equal(row.status, 'succeeded')
    assert.equal(row.errorCount, 0)
    assert.equal(row.errors, undefined)
  } finally { rmSync(workspace, { recursive: true, force: true }) }
})

test('a recovered monitor success must still show its report, else NO_ARTIFACT', async () => {
  // The monitor template runs daily but is a watch list, not a daily digest;
  // it must still be held to the same artifact check so a silent empty run
  // cannot pass as success.
  const table = seed([{
    runId: 'run-monitor', status: 'running', startedAt: new Date().toISOString(), category: 'monitor',
  }])
  const workspace = mkdtempSync(join(tmpdir(), 'dti-ws-monitor-'))
  try {
    table.get('run-monitor').workspacePath = workspace
    mkdirSync(join(workspace, 'reports'), { recursive: true })
    await reconcileStaleRuns({
      runTable: table,
      outcomeFor: async () => ({ status: 'succeeded' }),
    })
    const missing = lastRow(table, 'run-monitor')
    assert.ok(missing.errors.some(e => e.code === 'NO_ARTIFACT'), 'a missing monitor report must be reported')

    writeFileSync(join(workspace, 'reports', '2026-12-21-tender-patent-monitor.md'), '# 招投标与专利监测日报\n\n正文。\n')
    const table2 = seed([{
      runId: 'run-monitor-ok', status: 'running', startedAt: new Date().toISOString(), category: 'monitor',
      workspacePath: workspace,
    }])
    await reconcileStaleRuns({ runTable: table2, outcomeFor: async () => ({ status: 'succeeded' }) })
    const ok = lastRow(table2, 'run-monitor-ok')
    assert.equal(ok.errors, undefined, 'a fresh monitor report clears the artifact warning')
  } finally { rmSync(workspace, { recursive: true, force: true }) }
})

test('a recovered failure always counts at least one error', async () => {
  const table = seed([{ runId: 'run-f', status: 'running', startedAt: new Date().toISOString() }])
  const pipeline = mkdtempSync(join(tmpdir(), 'dti-pipe-'))
  try {
    await reconcileStaleRuns({
      runTable: table,
      outcomeFor: async () => ({ status: 'failed' }),
    })
    const row = lastRow(table, 'run-f')
    assert.equal(row.status, 'failed')
    assert.ok(row.errorCount >= 1, 'a failed run cannot report zero errors')
  } finally { rmSync(pipeline, { recursive: true, force: true }) }
})
