import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runStartupRepair } from '../lib/automation/runs/startup-repair.js'
import { memoryTaskTable } from './helpers/memory-task-table.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function cacheFile(cacheDir, id, createdAt, preset = 'dsh-dti-intel') {
  mkdirSync(cacheDir, { recursive: true })
  writeFileSync(join(cacheDir, id + '.json'), JSON.stringify({
    record: { identity: { createdAt, cwd: '/w' }, rows: { agentPreset: { val: preset } } },
  }))
}

test('startup repair proves turns, closes unknowns, clears dead pointers and normalizes skips', async () => {
  const home = mkdtempSync(join(tmpdir(), 'dti-startup-repair-'))
  try {
    const sessionsRoot = join(home, '.dsh', 'sessions')
    const cacheDir = join(home, '.dsh', 'storages', 'session_projcache', 'sessions')
    mkdirSync(join(sessionsRoot, 'group', 'live-session'), { recursive: true })
    const created = Date.parse('2026-12-16T00:00:00.000Z')
    cacheFile(cacheDir, 'live-session', created)
    cacheFile(cacheDir, 'session-proof', created)
    cacheFile(cacheDir, 'session-unknown', created)

    const table = memoryTaskTable()
    for (const row of [
      { runId: 'r-proof', taskId: 't1', status: 'running', startedAt: '2026-12-16T00:00:00.000Z', sessionId: 'session-proof', category: '' },
      { runId: 'r-unknown', taskId: 't1', status: 'running', startedAt: '2026-12-16T00:01:00.000Z', sessionId: 'session-unknown', category: '' },
      { runId: 'r-dead', taskId: 't1', status: 'succeeded', startedAt: '2026-12-16T00:02:00.000Z', sessionId: 'session-dead', category: '' },
      {
        runId: 'r-skip', taskId: 't1', status: 'skipped_overlap',
        startedAt: '2026-12-16T00:00:00.000Z', finishedAt: '2026-12-16T00:00:05.000Z',
        durationMs: 5000, sessionId: '',
      },
    ]) await table.put(row.runId, row)
    const logs = []
    const ctx = {
      get: name => name !== 'sessionController' ? undefined : {
        resolveAgent: async sessionId => ({
          agent: {
            session: {
              snapshotEvents: () => sessionId === 'session-proof'
                ? [{ type: 'turn/end', data: { reason: { kind: 'completed' } } }]
                : [],
            },
          },
        }),
      },
      logger: { info: (...args) => logs.push(args) },
    }
    const result = await runStartupRepair({ ctx, runTable: table, sessionsRoot: () => sessionsRoot })

    const rows = new Map(table.snapshot().map(row => [row.runId, row]))
    assert.equal(rows.get('r-proof').status, 'succeeded', 'a durable turn/end proves the interrupted run finished')
    assert.equal(rows.get('r-unknown').status, 'unknown_after_restart', 'no evidence must not be guessed as failure or success')
    assert.ok(rows.get('r-unknown').errors.some(error => error.code === 'unknown_after_restart'))
    assert.equal(rows.get('r-dead').sessionId, '')
    assert.equal(rows.get('r-dead').sessionIdOriginal, 'session-dead')
    assert.equal(rows.get('r-dead').sessionMissing, true)
    assert.equal(rows.get('r-skip').startedAt, '2026-12-16T00:00:05.000Z')
    assert.equal(rows.get('r-skip').durationMs, 0)
    assert.equal(result.reconcile.reconciled, 2)
    assert.equal(result.repair.missing, 1)
    assert.equal(result.repair.normalized, 1)
    assert.equal(result.stillMissing, 0)
    assert.ok(logs.some(args => args[0] === 'dti startup repair: begin'))
    assert.ok(logs.some(args => args[0] === 'dti run session repair' && args[1].stillMissing === 0))
  } finally { rmSync(home, { recursive: true, force: true }) }
})

test('the automation entry delegates startup repair instead of owning it', () => {
  const source = readFileSync(join(ROOT, 'src/automation/index.ts'), 'utf8')
  assert.match(source, /runStartupRepair\(\{ ctx, runTable: runtime\.runTable\(\) \}\)/)
  assert.equal(source.includes('function repairSessions'), false)
  assert.equal(source.includes('reconcileStaleRuns'), false)
  assert.ok(source.split('\n').length < 120)
})
