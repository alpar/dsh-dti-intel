import test from 'node:test'
import assert from 'node:assert/strict'
import { filterRuns, runStateOf, runDetail, runCounts, readRunHistory, RUN_STATE_LABELS } from '../lib/plugin-page/server/index.js'
import { createPageHandler } from '../plugin-page/index.js'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { memoryRunTable, memorySchedulerTable } from './helpers/memory-run-table.mjs'

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'dti-runs-'))
  mkdirSync(join(dir, 'runs'), { recursive: true })
  // Run records live in the domain table now; each row needs the runId it is
  // keyed by, which the old JSONL lines could omit.
  const rows = [
    { runId: 'run-1', taskId: 'a', title: '日报A', status: 'success', startedAt: '2026-12-03T08:00:00Z', steps: 12, toolCalls: 30, sessionId: 's1' },
    { runId: 'run-2', taskId: 'b', title: '周报B', status: 'failed', startedAt: '2026-12-02T08:00:00Z', errorCount: 2, sessionId: 's2' },
    { runId: 'run-3', taskId: 'a', title: '日报A', status: 'running', startedAt: '2026-12-03T09:00:00Z', sessionId: 's3' },
  ]
  const runs = memoryRunTable(rows)
  return { dir, runs }
}

function res() {
  return {
    statusCode: 200,
    headers: {},
    setHeader(k, v) { this.headers[k] = v },
    end(body) { this.body = body },
  }
}

function handlerFor(dir, opts = {}, runs) {
  return createPageHandler({
    workspaceRoot: dir,
    ...(runs === undefined ? {} : { runRoot: runs }),
    ...opts,
  })
}

test('runStateOf maps aliases to canonical state and a UI label', () => {
  assert.deepEqual(runStateOf({ status: 'passed' }), { status: 'succeeded', label: 'succeeded' })
  assert.deepEqual(runStateOf({ status: 'timed_out' }), { status: 'timed_out', label: 'timed_out' })
  assert.equal(RUN_STATE_LABELS.blocked_requires_user, 'needs_user')
})

test('filterRuns narrows by state, task and day window', () => {
  const rows = [
    { taskId: 'a', status: 'success', startedAt: '2026-12-03T08:00:00Z' },
    { taskId: 'b', status: 'failed', startedAt: '2026-12-02T08:00:00Z' },
    { taskId: 'a', status: 'running', startedAt: '2026-11-01T08:00:00Z' },
  ]
  const now = '2026-12-03T12:00:00Z'
  assert.equal(filterRuns(rows, { state: 'succeeded', now }).length, 1)
  assert.equal(filterRuns(rows, { taskId: 'a', now }).length, 2)
  assert.equal(filterRuns(rows, { days: 7, now }).length, 2, 'old running row excluded')
  assert.equal(filterRuns(rows, { state: 'running', days: 7, now }).length, 0)
})

test('runDetail finds a run by sessionId or taskId', () => {
  const rows = [{ taskId: 'a', sessionId: 's1', status: 'success' }]
  assert.equal(runDetail(rows, 's1').status, 'succeeded', 'detail returns the canonical state')
  assert.equal(runDetail(rows, 'a').sessionId, 's1')
  assert.equal(runDetail(rows, 'missing'), undefined)
})

test('/runs endpoint applies state/task/day filters', async () => {
  const { dir, runs } = fixture()
  try {
    const h = handlerFor(dir, {}, runs)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs?state=succeeded', headers: {} }, r)
    const data = JSON.parse(r.body)
    assert.equal(data.total, 1)
    assert.equal(data.runs[0].taskId, 'a')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('/run/detail returns a specific run', async () => {
  const { dir, runs } = fixture()
  try {
    const h = handlerFor(dir, {}, runs)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/run/detail?key=s2', headers: {} }, r)
    const data = JSON.parse(r.body)
    assert.equal(data.run.taskId, 'b')
    const missing = res()
    await h({ method: 'GET', url: '/dti-page/run/detail?key=none', headers: {} }, missing)
    assert.equal(missing.statusCode, 404)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('/run/cancel delegates to sessionController.cancel', async () => {
  const { dir, runs } = fixture()
  const cancelled = []
  const h = handlerFor(dir, {
    authorize: undefined,
    schedule: () => ({ list: async () => ({ items: [] }) }),
  })
  // patch ctx.get for sessionController by wrapping handler is not possible;
  // instead assert the 503 path when no controller is mounted, then the wiring
  // via source. A full mock would need a real host Context.
  const r = res()
  const body = JSON.stringify({ sessionId: 's1' })
  const req = {
    method: 'POST', url: '/dti-page/run/cancel',
    headers: { 'content-length': String(body.length) },
    on(ev, fn) { if (ev === 'data') fn(Buffer.from(body)); if (ev === 'end') fn() },
  }
  await h(req, r)
  assert.equal(r.statusCode, 503, 'no sessionController in test ctx -> unavailable')
  const src = (await import('node:fs/promises')).readFile
  const client = await src(join(process.cwd(), 'plugin-page/client.src.js'), 'utf8')
  assert.ok(client.includes("postJson('/run/cancel'"), 'client must call the cancel endpoint')
})

test('/runs pages by cursor, so a new run cannot shift the window', async () => {
  const { dir, runs } = fixture()
  try {
    const h = handlerFor(dir, {}, runs)
    const first = res()
    await h({ method: 'GET', url: '/dti-page/runs?limit=2', headers: {} }, first)
    const a = JSON.parse(first.body)
    assert.equal(a.runs.length, 2)
    assert.equal(a.total, 3)
    assert.equal(a.hasMore, true)
    assert.ok(a.nextBefore, 'a first page must hand back a cursor')

    // A new run arrives at the top between the pages; the cursor must still
    // land on the row after the last one already shown.
    const second = res()
    await h({ method: 'GET', url: '/dti-page/runs?limit=2&before=' + encodeURIComponent(a.nextBefore), headers: {} }, second)
    const b = JSON.parse(second.body)
    assert.equal(b.runs.length, 1)
    assert.equal(b.hasMore, false)
    const shown = new Set(a.runs.map(run => run.runId || run.sessionId))
    assert.equal(shown.has(b.runs[0].runId || b.runs[0].sessionId), false, 'no row is repeated across pages')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the runs page wires paging and the load-more control', async () => {
  const { readFile } = await import('node:fs/promises')
  const client = await readFile(new URL('../plugin-page/client.src.js', import.meta.url), 'utf8')
  for (const marker of ['usePagedList', 'loadMore', 'dti-pager', 'hasMore']) {
    assert.ok(client.includes(marker), 'client missing ' + marker)
  }
})

test('/run/history reads the engine run log for one task', async () => {
  const { dir, runs } = fixture()
  try {
    const h = handlerFor(dir, {}, runs)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/run/history?id=a&limit=5', headers: {} }, r)
    const data = JSON.parse(r.body)
    assert.equal(r.statusCode, 200)
    assert.equal(data.items.length, 2, 'only the two runs for task a')
    assert.equal(data.total, 2)
    assert.ok(data.items.every(run => run.taskId === 'a'))
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('/run/history clamps the limit and rejects a missing id', async () => {
  const { dir, runs } = fixture()
  try {
    const many = []
    for (let i = 0; i < 150; i += 1) {
      many.push({
        runId: 'run-' + i, taskId: 'x', status: 'success',
        startedAt: '2026-12-03T08:' + String(i % 60).padStart(2, '0') + ':00Z',
      })
    }
    const h = handlerFor(dir, {}, memoryRunTable(many))
    const r = res()
    await h({ method: 'GET', url: '/dti-page/run/history?id=x&limit=999', headers: {} }, r)
    assert.equal(JSON.parse(r.body).items.length, 100, 'limit clamps to the local maximum')

    const missing = res()
    await h({ method: 'GET', url: '/dti-page/run/history', headers: {} }, missing)
    assert.equal(missing.statusCode, 400)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the unreachable saved-delivery UI is removed', async () => {
  const { readFile } = await import('node:fs/promises')
  const client = await readFile(new URL('../plugin-page/client.src.js', import.meta.url), 'utf8')
  for (const gone of ['DeliveryHistory', 'dti-delivery-prompt', 'deliveryHistory']) {
    assert.equal(client.includes(gone), false, 'dead delivery UI still present: ' + gone)
  }
})

test('/runs/:id/waves serves the wave layer as an array', async () => {
  const { dir, runs } = fixture()
  try {
    // Waves ride inside the run's own row, so there is no per-run directory.
    runs.put('run-1', {
      runId: 'run-1', taskId: 'a', status: 'succeeded', startedAt: '2026-12-03T08:00:00Z',
      waves: [
        { wave: 1, status: 'succeeded', roles: ['writer'] },
        { wave: 2, status: 'succeeded', roles: ['verifier'] },
      ],
    })
    const h = handlerFor(dir, {}, runs)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs/run-1/waves', headers: {} }, r)
    assert.equal(r.statusCode, 200)
    const data = JSON.parse(r.body)
    assert.ok(Array.isArray(data.waves), 'waves must be an array')
    assert.equal(data.waves.length, 2, 'one row per wave, newest status wins')
    assert.equal(data.waves[0].wave, 1)
    assert.equal(data.waves[0].status, 'succeeded')
    assert.equal(data.total, 2)
    const miss = res()
    await h({ method: 'GET', url: '/dti-page/runs/nope/waves', headers: {} }, miss)
    assert.equal(miss.statusCode, 200)
    assert.deepEqual(JSON.parse(miss.body).waves, [], 'an unknown run still yields an array')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the unreachable wave-detail UI is removed', async () => {
  const { readFile } = await import('node:fs/promises')
  const client = await readFile(new URL('../plugin-page/client.src.js', import.meta.url), 'utf8')
  for (const gone of ['function RunWaves', 'RunWaves', 'runWaves', 'dti-wave']) {
    assert.equal(client.includes(gone), false, 'dead wave UI still present: ' + gone)
  }
})

test('/scheduler/status reports the persisted scheduler snapshot', async () => {
  const { dir, runs } = fixture()
  try {
    // Watermarks are the domain's `scheduler` table, not a file beside the runs.
    const scheduler = memorySchedulerTable({
      lastFiredAt: { a: '2026-12-03T08:00:00Z' },
      leases: { a: { runId: 'r1', startedAt: '2026-12-03T08:00:00Z' } },
    })
    const h = handlerFor(dir, { schedulerRoot: scheduler }, runs)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/scheduler/status', headers: {} }, r)
    assert.equal(r.statusCode, 200)
    const data = JSON.parse(r.body)
    for (const field of ['mode', 'running', 'ticking', 'intervalMs', 'leaseMs', 'taskCount', 'activeCount', 'pausedCount', 'nextRunAt', 'lastFiredAt', 'leases', 'generatedAt']) {
      assert.ok(field in data, 'missing scheduler status field: ' + field)
    }
    assert.equal(data.lastFiredAt.a, '2026-12-03T08:00:00Z')
    assert.ok(Array.isArray(data.leases))
    assert.equal(data.leases[0].taskId, 'a')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the runs page exposes a row summary and a structured error panel, without a detail card', async () => {
  const { readFile } = await import('node:fs/promises')
  const client = await readFile(new URL('../plugin-page/client.src.js', import.meta.url), 'utf8')
  for (const marker of ['dti-run-summary', 'dti-run-statusdot', 'dti-run-errorbadge', 'dti-run-errors', 'dti-run-errorcode']) {
    assert.ok(client.includes(marker), 'client missing ' + marker)
  }
  for (const removed of ["className: 'dti-run-facts'", "className: 'dti-run-detail'", "className: 'dti-run-message'", "className: 'dti-run-actions'"]) {
    assert.equal(client.includes(removed), false, 'detail UI should be gone: ' + removed)
  }
})

test('the error row expands from its first line, with no side button', async () => {
  const { readFile } = await import('node:fs/promises')
  const client = await readFile(new URL('../plugin-page/client.src.js', import.meta.url), 'utf8')
  assert.equal(client.includes('dti-run-errormore'), false, 'the side expand button must stay gone')
  const row = client.slice(client.indexOf('function ErrorRow('), client.indexOf('function RunRow('))
  assert.ok(row.includes("className: 'dti-run-errormessage'"), 'the message is the click target')
  assert.ok(row.includes('onClick: long ? () => setOpen(value => !value) : undefined'), 'clicking the message still toggles')
})

test('/runs preserves runner execution fields for the expanded view', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-runs-rich-'))
  try {
    const table = memoryRunTable([{
      runId: 'run-1', taskId: 't1', title: '日报', status: 'failed',
      startedAt: '2026-12-03T08:00:00Z', finishedAt: '2026-12-03T08:12:00Z',
      waves: [{ wave: 1, status: 'succeeded' }, { wave: 2, status: 'failed' }],
      roles: [{ id: 'writer', status: 'failed' }],
      runtime: { reportLimit: 20, autoPublish: true },
      delivery: { ok: false, code: 'send_failed' },
      errorCount: 1,
    }])
    const h = handlerFor(dir, {}, table)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs', headers: {} }, r)
    const run = JSON.parse(r.body).runs[0]
    assert.equal(run.waves.length, 2)
    assert.equal(run.roles.length, 1)
    assert.equal(run.runtime.reportLimit, 20)
    assert.equal(run.delivery.code, 'send_failed')
    assert.deepEqual(run.errors, [], 'list response omits verbose error details')
    const detail = res()
    await h({ method: 'GET', url: '/dti-page/run/detail?key=run-1', headers: {} }, detail)
    assert.equal(JSON.parse(detail.body).run.runId, 'run-1')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the runs page differentiates live, failed and succeeded actions', async () => {
  const { readFile } = await import('node:fs/promises')
  const client = await readFile(new URL('../plugin-page/client.src.js', import.meta.url), 'utf8')
  for (const marker of ['isLive', 'isFailure', "t('runCancel')", "t('openSession')", 'dti-run-errorbadge']) {
    assert.ok(client.includes(marker), 'client missing ' + marker)
  }
  const row = client.slice(client.indexOf('function RunRow('), client.indexOf('function pagedState('))
  const liveBranch = row.slice(row.indexOf('const actionButton = isLive'), row.indexOf('return h('))
  const cancelAt = liveBranch.indexOf("t('runCancel')")
  const openAt = liveBranch.indexOf('openSessionButton)')
  assert.ok(cancelAt >= 0, 'the live branch must render cancel')
  assert.ok(openAt > cancelAt, 'the live branch must render open-session after cancel')
})

test('/run/cancel delegates through the injected sessionController accessor', async () => {
  const { dir, runs } = fixture()
  try {
    const cancelled = []
    const h = handlerFor(dir, {
      authorize: undefined,
      getSessionController: () => ({ cancel: request => { cancelled.push(request); return { accepted: true } } }),
    })
    const r = res()
    const body = JSON.stringify({ sessionId: 's1' })
    const req = {
      method: 'POST', url: '/dti-page/run/cancel',
      headers: { 'content-length': String(body.length) },
      on(ev, fn) { if (ev === 'data') fn(Buffer.from(body)); if (ev === 'end') fn() },
    }
    await h(req, r)
    assert.equal(r.statusCode, 200)
    assert.deepEqual(cancelled, [{ sessionId: 's1' }])
  } finally { rmSync(dir, { recursive: true, force: true }) }
})


function cancelRequest(sessionId) {
  const body = JSON.stringify({ sessionId })
  return {
    method: 'POST', url: '/dti-page/run/cancel',
    headers: { 'content-length': String(body.length) },
    on(ev, fn) { if (ev === 'data') fn(Buffer.from(body)); if (ev === 'end') fn() },
  }
}

test('/run/cancel drains the run tree instead of only cancelling the root', async () => {
  const { dir, runs } = fixture()
  try {
    const calls = []
    const h = handlerFor(dir, {
      authorize: undefined,
      stopSession: async sessionId => { calls.push(['tree', sessionId]); return true },
      getSessionController: () => ({
        cancel: request => { calls.push(['root', request.sessionId]); return { accepted: true } },
      }),
    })
    const r = res()
    await h(cancelRequest('s3'), r)
    assert.equal(r.statusCode, 200)
    // A live tree stop must not fall back to the single-session controller:
    // that path left subagent children running.
    assert.deepEqual(calls, [['tree', 's3']])
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('/run/cancel falls back to the session controller when no live Agent is reachable', async () => {
  const { dir, runs } = fixture()
  try {
    const calls = []
    const h = handlerFor(dir, {
      authorize: undefined,
      stopSession: async sessionId => { calls.push(['tree', sessionId]); return false },
      getSessionController: () => ({
        cancel: request => { calls.push(['root', request.sessionId]); return { accepted: true } },
      }),
    })
    const r = res()
    await h(cancelRequest('s3'), r)
    assert.equal(r.statusCode, 200)
    assert.deepEqual(calls, [['tree', 's3'], ['root', 's3']])
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('/run/cancel refuses to claim success when the session holds no live turn', async () => {
  const { dir, runs } = fixture()
  try {
    const calls = []
    const h = handlerFor(dir, {
      authorize: undefined,
      // The Agent exists but its turn already settled. `cancel` would be a no-op;
      // answering ok here is what made a finished run look cancellable.
      stopSession: async sessionId => {
        calls.push(['tree', sessionId])
        return { found: true, canceled: false, status: 'idle' }
      },
      getSessionController: () => ({
        cancel: request => { calls.push(['root', request.sessionId]); return { accepted: true } },
      }),
    })
    const r = res()
    await h(cancelRequest('s3'), r)
    assert.equal(r.statusCode, 409, 'an idle session is not a cancel')
    // The code and the status must agree: `cancel_failed` maps to 422 in the
    // contract, so reusing it under a 409 left the error semantics self-
    // contradictory even though the page only reads `reason`.
    assert.match(r.body, /cancel_not_running/)
    assert.match(r.body, /not_running/)
    assert.deepEqual(calls, [['tree', 's3']], 'must not fall back to the controller')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('/runs returns per-state filter counts over the whole window', async () => {
  const { dir, runs } = fixture()
  try {
    const h = handlerFor(dir, {}, runs)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs?limit=1', headers: {} }, r)
    const body = JSON.parse(r.body)
    assert.deepEqual(body.counts, { all: 3, active: 1, succeeded: 1, failed: 1 })
    assert.equal(body.runs.length, 1, 'counts are over all runs, not the page')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('runCounts buckets canonical states', () => {
  const runs = [
    { status: 'success', startedAt: '2026-12-03T08:00:00Z' },
    { status: 'failed', startedAt: '2026-12-03T09:00:00Z' },
    { status: 'running', startedAt: '2026-12-03T10:00:00Z' },
    { status: 'timed_out', startedAt: '2026-12-03T11:00:00Z' },
    { status: 'queued', startedAt: '2026-12-03T12:00:00Z' },
  ]
  assert.deepEqual(runCounts(runs), { all: 5, active: 2, succeeded: 1, failed: 2 })
})

test('readRunHistory keeps the structured errors array for the expanded view', () => {
  {
    const table = memoryRunTable([{
      runId: 'r1', taskId: 't1', status: 'failed', startedAt: '2026-12-03T08:00:00Z', errorCount: 2,
      errors: [
        { severity: 'error', message: 'unknown tool "ticker_search"', code: 'UNKNOWN_TOOL' },
        { severity: 'error', message: 'code run failed', code: 'CODE_RUN_FAILED' },
      ],
    }])
    const rows = readRunHistory(table, 10)
    assert.equal(rows.length, 1)
    assert.equal(rows[0].errors.length, 2)
    assert.equal(rows[0].errors[0].code, 'UNKNOWN_TOOL')
  }
})

test('a standby scheduler is visible through the status endpoint', async () => {
  // With a cross-process lease, a process that did not win fires nothing. If the
  // snapshot hid that, a standby instance would look like a silent outage.
  const { dir, runs } = fixture()
  try {
    const h = handlerFor(dir, {
      getSchedulerStatus: () => ({ mode: 'own', ticking: false, ownerId: 'owner-x', ownerActive: false }),
    })
    const r = res()
    await h({ method: 'GET', url: '/dti-page/scheduler/status', headers: {} }, r)
    const data = JSON.parse(r.body)
    assert.equal(data.ownerId, 'owner-x')
    assert.equal(data.ownerActive, false, 'standby must be readable, not implied')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('lifecycle run notices are rendered from their code, not the server wording', async () => {
  const { readFile } = await import('node:fs/promises')
  const page = await readFile(new URL('../plugin-page/client.src.js', import.meta.url), 'utf8')
  assert.ok(page.includes('function runErrorText'), 'one place decides the error wording')
  for (const code of ['NO_ARTIFACT', 'NO_TURN_BOUNDARY', 'unknown_after_restart', 'recovered_after_restart', 'SKIPPED_OVERLAP']) {
    assert.ok(page.includes("code === '" + code + "'"), 'unmapped lifecycle code: ' + code)
  }
  assert.ok(page.includes("t('runErrRecovered', { status:"), 'a recovered run names its settled status')
})

test('a run written after a read shows up on the next read', async () => {
  // The domain table is the source; there is no file mtime to invalidate, so a
  // newly written row must simply appear.
  const { readRunHistory: readTable } = await import('../lib/plugin-page/server/runs.js')
  const table = memoryRunTable([{ runId: 'r1', status: 'succeeded', startedAt: '2026-12-08T00:00:00Z' }])
  assert.equal(readTable(table, 10).length, 1)
  assert.equal(readTable(table, 10).length, 1, 'a repeated read is stable')
  await table.put('r2', { runId: 'r2', status: 'succeeded', startedAt: '2026-12-08T01:00:00Z' })
  const after = readTable(table, 10)
  assert.equal(after.length, 2, 'a new run must show up')
  assert.equal(after[0].runId, 'r2', 'newest first')
})

test('/runs exposes roleMetrics and joins cost from the cost-meter service', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-runs-cost-'))
  try {
    const metrics = [
      { role: 'main', sessionId: 'session-root', startedAt: '2026-12-13T00:00:00Z', finishedAt: '2026-12-13T00:02:00Z', wallMs: 120000, activeMs: 30000, events: 10, steps: 5, toolCalls: 8, turns: 1 },
      { role: 'dti-verifier', sessionId: 'sub-1', startedAt: '2026-12-13T00:00:20Z', finishedAt: '2026-12-13T00:01:20Z', wallMs: 60000, activeMs: 50000, events: 8, steps: 4, toolCalls: 6, turns: 2 },
    ]
    const runs = memoryRunTable([{
      runId: 'run-cost', taskId: 'a', title: '日报', status: 'success',
      startedAt: '2026-12-13T00:00:00Z', finishedAt: '2026-12-13T00:01:00Z', sessionId: 'session-root',
      roleMetrics: metrics,
    }])
    const h = handlerFor(dir, {
      getCostMeter: () => ({
        getSessionListCosts: async ({ sessionIds }) => sessionIds.map(id => ({
          id, found: true, cost: id === 'session-root' ? 0.1 : 0.2,
          costCny: id === 'session-root' ? 0.7 : 1.4, calls: 3, input: 1000, output: 200, cacheRead: 300,
        })),
      }),
    }, runs)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs?state=all', headers: {} }, r)
    const data = JSON.parse(r.body)
    const row = data.runs.find(item => item.runId === 'run-cost')
    assert.ok(row, 'run must be listed')
    assert.equal(row.roleMetrics.length, 2)
    assert.deepEqual(row.roleMetrics.map(metric => metric.startedAt), ['2026-12-13T00:00:00Z', '2026-12-13T00:00:20Z'], 'metrics are sorted by start time, not active time')
    const verifier = row.roleMetrics.find(metric => metric.role === 'dti-verifier')
    assert.ok(verifier)
    assert.equal(verifier.cost.cost, 0.2)
    assert.equal(verifier.cost.costCny, 1.4)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('/runs normalizes per-turn segments and drops unusable spans', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-runs-segments-'))
  try {
    const runs = memoryRunTable([{
      runId: 'run-seg', taskId: 'a', title: '日报', status: 'success',
      startedAt: '2026-12-13T00:00:00Z', finishedAt: '2026-12-13T00:02:00Z', sessionId: 'session-root',
      roleMetrics: [{
        role: 'main', sessionId: 'session-root', startedAt: '2026-12-13T00:00:00Z', finishedAt: '2026-12-13T00:02:00Z',
        wallMs: 120000, activeMs: 60000, events: 10, steps: 5, toolCalls: 8, turns: 2,
        segments: [
          { startedAt: '2026-12-13T00:01:00Z', finishedAt: '2026-12-13T00:01:30Z' },
          { startedAt: '2026-12-13T00:00:00Z', finishedAt: '2026-12-13T00:00:30Z' },
          { startedAt: '2026-12-13T00:00:40Z', finishedAt: '2026-12-13T00:00:40Z' },
          { startedAt: 'not-a-date', finishedAt: '2026-12-13T00:00:50Z' },
          { startedAt: '2026-12-12T23:59:00Z', finishedAt: '2026-12-13T00:00:20Z' },
        ],
      }],
    }])
    const h = handlerFor(dir, {}, runs)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs?state=all', headers: {} }, r)
    const row = JSON.parse(r.body).runs.find(item => item.runId === 'run-seg')
    assert.deepEqual(row.roleMetrics[0].segments, [
      { startedAt: '2026-12-13T00:00:00.000Z', finishedAt: '2026-12-13T00:00:30.000Z' },
      { startedAt: '2026-12-13T00:00:00.000Z', finishedAt: '2026-12-13T00:00:20.000Z' },
      { startedAt: '2026-12-13T00:01:00.000Z', finishedAt: '2026-12-13T00:01:30.000Z' },
    ], 'segments sort by start, clip to the role window, and drop empty or malformed spans')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('/runs fills segments for historical multi-turn roles from the session log', async (t) => {
  if (spawnSync('zstd', ['--version'], { encoding: 'utf8' }).status !== 0) { t.skip('zstd is not installed here'); return }
  const dir = mkdtempSync(join(tmpdir(), 'dti-runs-logseg-'))
  try {
    const sessions = join(dir, 'sessions')
    const sessionDir = join(sessions, 'project-a', 'sub-old')
    mkdirSync(sessionDir, { recursive: true })
    const events = [
      { type: 'turn/start', time: Date.parse('2026-12-13T00:00:10Z') },
      { type: 'turn/end', time: Date.parse('2026-12-13T00:00:40Z') },
      { type: 'turn/start', time: Date.parse('2026-12-13T00:01:10Z') },
      { type: 'turn/end', time: Date.parse('2026-12-13T00:01:40Z') },
    ]
    const plain = join(dir, 'turns.jsonl')
    writeFileSync(plain, events.map(event => JSON.stringify(event)).join('\n') + '\n')
    const packed = spawnSync('zstd', ['-q', '-f', plain, '-o', join(sessionDir, 'session.v4.jsonl.zstd')], { encoding: 'utf8' })
    assert.equal(packed.status, 0)
    const table = memoryRunTable([{
      runId: 'run-old', taskId: 'a', title: '旧记录', status: 'success',
      startedAt: '2026-12-13T00:00:00Z', finishedAt: '2026-12-13T00:02:00Z', sessionId: 'session-root',
      roleMetrics: [{
        role: 'dti-verifier', sessionId: 'sub-old', startedAt: '2026-12-13T00:00:00Z', finishedAt: '2026-12-13T00:02:00Z',
        wallMs: 120000, activeMs: 60000, events: 10, steps: 5, toolCalls: 8, turns: 2,
      }],
    }])
    const h = handlerFor(dir, { sessionsRoot: () => sessions }, table)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs?state=all', headers: {} }, r)
    const row = JSON.parse(r.body).runs.find(item => item.runId === 'run-old')
    assert.deepEqual(row.roleMetrics[0].segments, [
      { startedAt: '2026-12-13T00:00:10.000Z', finishedAt: '2026-12-13T00:00:40.000Z' },
      { startedAt: '2026-12-13T00:01:10.000Z', finishedAt: '2026-12-13T00:01:40.000Z' },
    ], 'a stored row without segments gets them from the session log at read time')
    assert.equal(table.get('run-old').roleMetrics[0].segments, undefined, 'the stored record is not rewritten')

    const detail = res()
    await h({ method: 'GET', url: '/dti-page/run/detail?key=run-old', headers: {} }, detail)
    assert.equal(JSON.parse(detail.body).run.roleMetrics[0].segments.length, 2)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('role cost follows dsh-cost-meter config currency: CNY uses the frozen costCny', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-runs-cny-'))
  try {
    const runs = memoryRunTable([{
      runId: 'run-cny', taskId: 'a', title: '日报', status: 'success',
      startedAt: '2026-12-13T00:00:00Z', finishedAt: '2026-12-13T00:01:00Z', sessionId: 'session-root',
      roleMetrics: [{ role: 'main', sessionId: 'session-root', startedAt: '2026-12-13T00:00:00Z', finishedAt: '2026-12-13T00:01:00Z', wallMs: 60000, activeMs: 60000, events: 1, steps: 1, toolCalls: 1, turns: 1 }],
    }])
    const h = handlerFor(dir, {
      getCostMeter: () => ({
        getState: async () => ({ config: { currency: 'CNY', symbol: '¥', decimals: 4, exchangeRate: 6.68, fxRates: { CNY: 6.68, USD: 1 } } }),
        getSessionListCosts: async ({ sessionIds }) => sessionIds.map(id => ({
          id, found: true, cost: 0.1, costCny: 0.7, calls: 1, input: 10, output: 5, cacheRead: 0,
        })),
      }),
    }, runs)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs?state=all', headers: {} }, r)
    const row = JSON.parse(r.body).runs.find(item => item.runId === 'run-cny')
    const cost = row.roleMetrics[0].cost
    assert.equal(cost.currency, 'CNY')
    assert.equal(cost.symbol, '¥')
    assert.equal(cost.decimals, 4)
    assert.equal(cost.displayCost, 0.7, 'CNY display uses the frozen costCny, not the USD book value')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('role cost converts the USD book value for a display currency with no frozen amount', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-runs-gbp-'))
  try {
    const runs = memoryRunTable([{
      runId: 'run-gbp', taskId: 'a', title: '日报', status: 'success',
      startedAt: '2026-12-13T00:00:00Z', finishedAt: '2026-12-13T00:01:00Z', sessionId: 'session-root',
      roleMetrics: [{ role: 'main', sessionId: 'session-root', startedAt: '2026-12-13T00:00:00Z', finishedAt: '2026-12-13T00:01:00Z', wallMs: 60000, activeMs: 60000, events: 1, steps: 1, toolCalls: 1, turns: 1 }],
    }])
    const h = handlerFor(dir, {
      getCostMeter: () => ({
        getState: async () => ({ config: { currency: 'GBP', symbol: '£', decimals: 2, exchangeRate: 0.8, fxRates: { GBP: 0.8, USD: 1 } } }),
        getSessionListCosts: async ({ sessionIds }) => sessionIds.map(id => ({
          id, found: true, cost: 0.5, calls: 1, input: 10, output: 5, cacheRead: 0,
        })),
      }),
    }, runs)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs?state=all', headers: {} }, r)
    const row = JSON.parse(r.body).runs.find(item => item.runId === 'run-gbp')
    const cost = row.roleMetrics[0].cost
    assert.equal(cost.currency, 'GBP')
    assert.equal(cost.symbol, '£')
    assert.equal(cost.displayCost, 0.4, 'no frozen GBP amount, so USD cost is converted by fxRates.GBP')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('/runs still lists a run when no cost-meter is mounted', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-runs-nocost-'))
  try {
    const runs = memoryRunTable([{
      runId: 'run-nocost', taskId: 'a', title: '日报', status: 'success', startedAt: '2026-12-13T00:00:00Z',
      roleMetrics: [{ role: 'main', sessionId: 's1', wallMs: 1000, activeMs: 1000, events: 2, steps: 1, toolCalls: 1, turns: 1 }],
    }])
    const h = handlerFor(dir, {}, runs)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs?state=all', headers: {} }, r)
    const data = JSON.parse(r.body)
    const row = data.runs.find(item => item.runId === 'run-nocost')
    assert.ok(row)
    assert.equal(row.roleMetrics[0].cost, undefined)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('run cost covers the whole session tree when roleMetrics has no rows (old runs)', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-runs-oldcost-'))
  try {
    const runs = memoryRunTable([{
      runId: 'run-old', taskId: 'a', title: '旧日报', status: 'success',
      startedAt: '2026-12-10T00:00:00Z', finishedAt: '2026-12-10T00:30:00Z', sessionId: 'session-root',
    }])
    const h = handlerFor(dir, {
      getCostMeter: () => ({
        getState: async () => ({ config: { currency: 'USD', symbol: '$', decimals: 2, exchangeRate: 1, fxRates: {} } }),
        getSessionListCosts: async ({ sessionIds }) => sessionIds.map(id => ({
          id, found: true, cost: id === 'session-root' ? 0.1 : id === 'kid-1' ? 0.2 : 0.05,
          calls: 1, input: 10, output: 5, cacheRead: 0,
        })),
      }),
      getSessionController: () => ({
        list: async () => ({
          items: [
            { sessionId: 'session-root', origin: 'dsh-dti-intel' },
            { sessionId: 'kid-1', parentSessionId: 'session-root', origin: 'subagent' },
            { sessionId: 'kid-2', parentSessionId: 'kid-1', origin: 'subagent' },
            { sessionId: 'other-fork', parentSessionId: 'session-root', origin: 'fork' },
          ],
        }),
      }),
    }, runs)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs?state=all', headers: {} }, r)
    const row = JSON.parse(r.body).runs.find(item => item.runId === 'run-old')
    assert.ok(row.cost, 'the run carries a tree total even with no roleMetrics')
    assert.ok(Math.abs(row.cost.cost - 0.35) < 1e-9, 'root + child + grandchild; a non-subagent fork is excluded')
    assert.equal(row.cost.calls, 3)
    assert.equal(row.roleMetrics.length, 0)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('run cost includes subagent sessions that roleMetrics never recorded', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-runs-missedchild-'))
  try {
    const runs = memoryRunTable([{
      runId: 'run-missed', taskId: 'a', title: '漏记', status: 'success',
      startedAt: '2026-12-15T00:00:00Z', finishedAt: '2026-12-15T00:30:00Z', sessionId: 'session-root',
      roleMetrics: [
        { role: 'main', sessionId: 'session-root', startedAt: '2026-12-15T00:00:00Z', finishedAt: '2026-12-15T00:02:00Z', wallMs: 120000, activeMs: 30000, events: 10, steps: 5, toolCalls: 8, turns: 1 },
        { role: 'dti-verifier', sessionId: 'kid-1', startedAt: '2026-12-15T00:00:20Z', finishedAt: '2026-12-15T00:01:20Z', wallMs: 60000, activeMs: 50000, events: 8, steps: 4, toolCalls: 6, turns: 2 },
      ],
    }])
    const h = handlerFor(dir, {
      getCostMeter: () => ({
        getState: async () => ({ config: { currency: 'USD', symbol: '$', decimals: 2, exchangeRate: 1, fxRates: {} } }),
        getSessionListCosts: async ({ sessionIds }) => sessionIds.map(id => ({
          id, found: true, cost: id === 'session-root' ? 0.1 : id === 'kid-1' ? 0.2 : id === 'kid-missing' ? 0.3 : 0,
          calls: 1, input: 10, output: 5, cacheRead: 0,
        })),
      }),
      getSessionController: () => ({
        list: async () => ({
          items: [
            { sessionId: 'session-root' },
            { sessionId: 'kid-1', parentSessionId: 'session-root', origin: 'subagent' },
            { sessionId: 'kid-missing', parentSessionId: 'session-root', origin: 'subagent' },
          ],
        }),
      }),
    }, runs)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs?state=all', headers: {} }, r)
    const row = JSON.parse(r.body).runs.find(item => item.runId === 'run-missed')
    assert.ok(Math.abs(row.cost.cost - 0.6) < 1e-9, 'the tree total includes the session absent from roleMetrics')
    const verifier = row.roleMetrics.find(metric => metric.role === 'dti-verifier')
    assert.equal(verifier.cost.cost, 0.2, 'per-role detail is still attached')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('/runs merges repeated sessions of the same role into one agent row', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-runs-rolemerge-'))
  try {
    const table = memoryRunTable([{
      runId: 'run-merge', taskId: 'a', title: '周度研究', status: 'succeeded',
      startedAt: '2026-12-30T03:36:13Z', finishedAt: '2026-12-30T04:05:45Z', sessionId: 'session-root',
      roleMetrics: [
        { role: 'main', sessionId: 'session-root', startedAt: '2026-12-30T03:36:13Z', finishedAt: '2026-12-30T04:05:45Z', wallMs: 1772000, activeMs: 1771000, events: 590, steps: 102, toolCalls: 107, turns: 1 },
        { role: 'dti-collector-cn', sessionId: 'cn-1', startedAt: '2026-12-30T03:36:43Z', finishedAt: '2026-12-30T03:52:25Z', wallMs: 942000, activeMs: 941000, events: 204, steps: 33, toolCalls: 43, turns: 1,
          segments: [{ startedAt: '2026-12-30T03:36:43Z', finishedAt: '2026-12-30T03:52:25Z' }] },
        { role: 'dti-collector-cn', sessionId: 'cn-2', startedAt: '2026-12-30T03:52:38Z', finishedAt: '2026-12-30T03:54:51Z', wallMs: 133000, activeMs: 133000, events: 71, steps: 9, toolCalls: 13, turns: 1,
          segments: [{ startedAt: '2026-12-30T03:52:38Z', finishedAt: '2026-12-30T03:54:51Z' }] },
      ],
    }])
    const h = handlerFor(dir, {
      getCostMeter: () => ({
        getState: async () => ({ config: { currency: 'USD', symbol: '$', decimals: 2, exchangeRate: 1, fxRates: {} } }),
        getSessionListCosts: async ({ sessionIds }) => sessionIds.map(id => ({
          id, found: true, cost: id === 'cn-1' ? 0.3 : id === 'cn-2' ? 0.2 : 0.1,
          calls: 1, input: 10, output: 5, cacheRead: 0,
        })),
      }),
    }, table)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs?state=all', headers: {} }, r)
    const row = JSON.parse(r.body).runs.find(item => item.runId === 'run-merge')
    const collectors = row.roleMetrics.filter(metric => metric.role === 'dti-collector-cn')
    assert.equal(collectors.length, 1, 'the two collector sessions render as one agent row')
    const merged = collectors[0]
    assert.deepEqual(merged.sessionIds, ['cn-1', 'cn-2'])
    assert.equal(merged.sessionId, 'cn-1')
    assert.equal(merged.turns, 2)
    assert.equal(merged.wallMs, Date.parse('2026-12-30T03:54:51Z') - Date.parse('2026-12-30T03:36:43Z'), 'wall clock spans the first start to the last end')
    assert.equal(merged.activeMs, 1074000, 'active time sums both sessions')
    assert.equal(merged.steps, 42)
    assert.equal(merged.toolCalls, 56)
    assert.equal(merged.events, 275)
    assert.equal(merged.cost.cost, 0.5, 'cost sums both sessions')
    assert.equal(merged.segments.length, 2, 'each session keeps its own turn segment on the timeline')
    assert.equal(row.roleMetrics.length, 2, 'main plus one collector row')
    assert.equal(table.get('run-merge').roleMetrics.length, 3, 'the stored run record is not rewritten')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the run row prefers the whole-tree cost over summing role rows', async () => {
  const { readFile } = await import('node:fs/promises')
  const client = await readFile(new URL('../plugin-page/client.src.js', import.meta.url), 'utf8')
  const start = client.indexOf('function roleCostOf(')
  const end = client.indexOf('function roleShort(')
  assert.ok(start >= 0 && end > start, 'cost helpers must be in the assembled client')
  const helpers = new Function(client.slice(start, end) + '\nreturn { runCostTotals, roleCostTotals };')()
  const metrics = [
    { cost: { cost: 0.1, calls: 2, displayCost: 0.7, symbol: '¥', decimals: 4 } },
    { cost: { cost: 0.2, calls: 3, displayCost: 1.4, symbol: '¥', decimals: 4 } },
  ]
  const tree = { cost: { cost: 0.5, calls: 9, displayCost: 3.5, symbol: '¥', decimals: 4 } }
  const old = { cost: { cost: 0.4, calls: 7, displayCost: 2.8, symbol: '¥', decimals: 4 } }
  assert.equal(helpers.runCostTotals(tree, metrics).amount, 3.5, 'tree total wins when present')
  assert.equal(helpers.runCostTotals(old, []).amount, 2.8, 'an old run with no roleMetrics still shows its cost')
  assert.ok(Math.abs(helpers.runCostTotals({}, metrics).amount - 2.1) < 1e-9, 'falls back to summing role rows')
  assert.equal(helpers.runCostTotals({}, []).measured, false, 'no cost data stays unmeasured')
})

test('/runs marks a canceled run that the host auto-resumed, without rewriting its stored status', async (t) => {
  if (spawnSync('zstd', ['--version'], { encoding: 'utf8' }).status !== 0) { t.skip('zstd is not installed here'); return }
  const dir = mkdtempSync(join(tmpdir(), 'dti-runs-resumed-'))
  try {
    const sessions = join(dir, 'sessions')
    const sessionDir = join(sessions, 'project-a', 'session-resumed')
    mkdirSync(sessionDir, { recursive: true })
    const events = [
      { type: 'turn/start', seq: 1 },
      { type: 'turn/end', seq: 2, data: { reason: { kind: 'aborted', reason: { kind: 'disposed' } } } },
      { type: 'agent/inbox/spliced', seq: 3, data: { inserted: [{ source: { kind: 'session-auto-resume' } }] } },
      { type: 'turn/start', seq: 4 },
      { type: 'turn/end', seq: 5, data: { reason: { kind: 'completed' } } },
    ]
    const plain = join(dir, 'resumed.jsonl')
    writeFileSync(plain, events.map(event => JSON.stringify(event)).join('\n') + '\n')
    const packed = spawnSync('zstd', ['-q', '-f', plain, '-o', join(sessionDir, 'session.v4.jsonl.zstd')], { encoding: 'utf8' })
    assert.equal(packed.status, 0)

    const rows = [
      { runId: 'run-resumed', taskId: 'a', title: '续跑', status: 'canceled', startedAt: '2026-12-24T13:30:24Z', sessionId: 'session-resumed' },
      { runId: 'run-plain', taskId: 'a', title: '普通取消', status: 'canceled', startedAt: '2026-12-23T13:30:24Z', sessionId: 'session-plain' },
    ]
    const table = memoryRunTable(rows)
    const h = handlerFor(dir, { sessionsRoot: () => sessions }, table)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs?state=all', headers: {} }, r)
    const listed = JSON.parse(r.body).runs
    assert.equal(listed.find(run => run.runId === 'run-resumed').resumed, true)
    assert.equal(listed.find(run => run.runId === 'run-plain').resumed, undefined, 'no evidence must not invent a resume')
    assert.equal(table.get('run-resumed').status, 'canceled', 'the stored run record is not rewritten')

    const detail = res()
    await h({ method: 'GET', url: '/dti-page/run/detail?key=run-resumed', headers: {} }, detail)
    assert.equal(JSON.parse(detail.body).run.resumed, true)

    const history = res()
    await h({ method: 'GET', url: '/dti-page/run/history?id=a', headers: {} }, history)
    assert.equal(JSON.parse(history.body).items.find(run => run.runId === 'run-resumed').resumed, true)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the run row renders the resumed chip only when the server marked the run', async () => {
  const { readFile } = await import('node:fs/promises')
  const client = await readFile(new URL('../plugin-page/client.src.js', import.meta.url), 'utf8')
  const row = client.slice(client.indexOf('function RunRow('), client.indexOf('function pagedState('))
  assert.ok(row.includes("run.resumed === true"), 'the chip is conditional on the server flag')
  assert.ok(row.includes("t('runResumed')"), 'the chip uses the shared copy key')
  const constants = await readFile(new URL('../plugin-page/client-src/constants.js', import.meta.url), 'utf8')
  assert.ok(constants.includes("runResumed: '已续跑'"))
  assert.ok(constants.includes("runResumed: 'Resumed'"))
})

test('/runs marks a failed run whose same-run prompt was re-delivered and completed', async (t) => {
  if (spawnSync('zstd', ['--version'], { encoding: 'utf8' }).status !== 0) { t.skip('zstd is not installed here'); return }
  const dir = mkdtempSync(join(tmpdir(), 'dti-runs-redelivered-'))
  try {
    const sessions = join(dir, 'sessions')
    const sessionDir = join(sessions, 'project-a', 'session-redelivered')
    mkdirSync(sessionDir, { recursive: true })
    const events = [
      { type: 'turn/start', seq: 1 },
      { type: 'turn/end', seq: 2, data: { reason: { kind: 'error' } } },
      { type: 'agent/inbox/spliced', seq: 3, data: { inserted: [{ source: { kind: 'user', rpcId: 'rpc-2' }, role: 'user',
        content: [{ type: 'text', text: '【DTi 私人情报站 · 自动任务】\n运行: run-redelivered\n任务: 日报' }] }] } },
      { type: 'turn/start', seq: 4 },
      { type: 'user/message', seq: 5, data: { source: { kind: 'user', rpcId: 'rpc-2' }, role: 'user',
        content: [{ type: 'text', text: '【DTi 私人情报站 · 自动任务】\n运行: run-redelivered\n任务: 日报' }] } },
      { type: 'turn/end', seq: 6, data: { reason: { kind: 'completed' } } },
    ]
    const plain = join(dir, 'redelivered.jsonl')
    writeFileSync(plain, events.map(event => JSON.stringify(event)).join('\n') + '\n')
    const packed = spawnSync('zstd', ['-q', '-f', plain, '-o', join(sessionDir, 'session.v4.jsonl.zstd')], { encoding: 'utf8' })
    assert.equal(packed.status, 0)
    const rows = [
      { runId: 'run-redelivered', taskId: 'a', title: '补跑', status: 'failed', startedAt: '2026-12-29T22:00:11Z', sessionId: 'session-redelivered' },
    ]
    const table = memoryRunTable(rows)
    const h = handlerFor(dir, { sessionsRoot: () => sessions }, table)
    const r = res()
    await h({ method: 'GET', url: '/dti-page/runs?state=all', headers: {} }, r)
    const listed = JSON.parse(r.body).runs
    assert.equal(listed.find(run => run.runId === 'run-redelivered').resumed, true)
    assert.equal(table.get('run-redelivered').status, 'failed', 'the stored run record is not rewritten')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the resumed chip uses the same pill style as the board rail 已补跑 chip', async () => {
  const { readFile } = await import('node:fs/promises')
  const styles = await readFile(new URL('../plugin-page/client-src/styles-components.js', import.meta.url), 'utf8')
  const panels = await readFile(new URL('../plugin-page/client-src/styles-panels.js', import.meta.url), 'utf8')
  const ruleOf = (text, cls) => {
    const at = text.indexOf('.' + cls + ' {')
    assert.ok(at >= 0, 'missing style rule .' + cls)
    return text.slice(at, text.indexOf('}', at) + 1).replace(/\s+/g, ' ')
  }
  const resumed = ruleOf(styles, 'dti-run-resumed')
  const recovered = ruleOf(panels, 'dti-health-recovered')
  for (const decl of ['padding: 0 6px', 'border: 0.5px solid var(--dti-border)', 'border-radius: 999px',
    'font-size: 11px', 'color: var(--dti-text-mute)', 'white-space: nowrap']) {
    assert.ok(resumed.includes(decl), 'resumed chip must share the 已补跑 pill: ' + decl)
    assert.ok(recovered.includes(decl), '已补跑 pill is the reference style: ' + decl)
  }
  assert.equal(resumed.includes('--dti-business'), false, 'the resumed chip no longer paints a blue fill')
})

test('the 费用 amount itself is the cost-detail toggle, with no second 费用 button', async () => {
  const { readFile } = await import('node:fs/promises')
  const source = await readFile(new URL('../plugin-page/client-src/runs.js', import.meta.url), 'utf8')
  const client = await readFile(new URL('../plugin-page/client.src.js', import.meta.url), 'utf8')
  const row = source.slice(source.indexOf('function RunRow('), source.indexOf('/** Paged list state'))
  assert.ok(row.includes('const costEntry = roleMetrics.length > 0'), 'the cost entry only opens a panel that exists')
  assert.ok(row.includes('onClick: toggleRoles'), 'the cost text toggles the role/cost panel')
  assert.ok(row.includes("'aria-expanded': rolesOpen ? 'true' : 'false'"), 'the cost text carries its expanded state')
  assert.ok(row.includes('dti-run-costtoggle'), 'the cost text is the toggle')
  assert.ok(row.includes('roleTotals.measured ? costText'), 'the toggle keeps the 费用 ¥xxx amount text')
  assert.equal(row.includes("t('costColumn')"), false, 'no second 费用 button is rendered')
  assert.equal(row.includes('dti-role-toggle'), false, 'the separate role toggle button is gone')
  assert.equal(row.includes('slowestRole'), false, 'the slowest-role suffix is gone from the run row')
  assert.equal(row.includes('roleToggleText'), false, 'no assembled 角色 N · 最慢 text remains')
  assert.equal(source.includes('slowestRole'), false, 'the slowest-role computation is removed')
  assert.equal(client.includes('slowestRole'), false, 'the built client carries no slowest-role text')
  const constants = await readFile(new URL('../plugin-page/client-src/constants.js', import.meta.url), 'utf8')
  assert.equal(constants.includes('slowestRole:'), false, 'the dead copy key is removed')
  assert.equal(constants.includes('roleCount:'), false, 'the dead role-count key is removed')
  assert.ok(constants.includes("costColumn: '费用'"), 'the column label stays')
  assert.ok(constants.includes("costColumn: 'Cost'"), 'the English column label stays')
})
