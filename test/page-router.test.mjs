import test from 'node:test'
import { tmpdir as _tmp } from 'node:os'
import { join as _join } from 'node:path'
process.env.DTI_STORAGE_DIR = _join(_tmp(), 'dti-test-storages-' + process.pid)
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { memoryRunTable } from './helpers/memory-run-table.mjs'

import { BUNDLED_TEMPLATE_DIR, createPageHandler } from '../plugin-page/index.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function res() {
  return {
    statusCode: 200,
    headers: {},
    setHeader(key, value) { this.headers[key] = value },
    end(body) { this.body = body },
  }
}

function req(method, url, body) {
  const text = body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body))
  return {
    method,
    url,
    headers: text === undefined ? {} : { 'content-length': String(Buffer.byteLength(text)) },
    on(event, fn) {
      if (text === undefined) return
      if (event === 'data') fn(Buffer.from(text))
      if (event === 'end') fn()
    },
  }
}

async function call(handler, method, url, body) {
  const response = res()
  await handler(req(method, url, body), response)
  return {
    status: response.statusCode,
    headers: response.headers,
    body: response.body === undefined ? undefined : JSON.parse(response.body),
  }
}

function taskRow(id, title) {
  const trigger = { cadence: 'daily', time: '08:00', timeZone: 'Asia/Shanghai' }
  return {
    id,
    origin: 'custom',
    state: 'active',
    category: 'daily',
    custom: {
      title,
      description: '',
      instruction: '生成日报',
      category: 'daily',
      trigger,
      notifications: { inApp: true, onFailure: true, onSuccess: false },
    },
    trigger,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  }
}

function boardFixture() {
  const dir = mkdtempSync(join(tmpdir(), 'dti-router-'))
  mkdirSync(join(dir, 'reports'), { recursive: true })
  mkdirSync(join(dir, 'runs'), { recursive: true })
  writeFileSync(join(dir, 'reports/2026-12-05-daily.md'), '# 日报\n\n> 2026-12-05 | 共 6 条\n\n正文内容足够长，用于看板卡片摘要。\n')
  writeFileSync(join(dir, 'reports/2026-12-04-daily.md'), '# 昨日日报\n\n> 2026-12-04 | 共 3 条\n\n另一天的正文内容。\n')
  // Run records come from the domain table, not a file: the fixture carries the
  // table so the handler reads the same shape the host exposes.
  const runs = memoryRunTable([
    { runId: 'r1', taskId: 't1', status: 'succeeded', startedAt: '2026-12-05T08:00:00Z', errorCount: 0 },
    { runId: 'r2', taskId: 't1', status: 'failed', startedAt: '2026-12-04T08:00:00Z', errorCount: 2 },
  ])
  writeFileSync(join(dir, 'tasks.json'), JSON.stringify({ schemaVersion: 1, tasks: [taskRow('t1', '日报任务')] }))
  return { dir, runs }
}

test('/health reports host capability status without exposing service contents', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-health-capabilities-'))
  try {
    const capabilities = {
      profile: 'dti-web', ok: false,
      required: { storageDomain: true, sessionController: false },
      optional: { subagents: true },
    }
    const handler = createPageHandler({ workspaceRoot: dir, getHostCapabilities: () => capabilities })
    const response = await call(handler, 'GET', '/dti-page/health')
    assert.equal(response.status, 200)
    assert.deepEqual(response.body.host, capabilities)
    assert.equal(response.body.reportCount, 0)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('dispatcher returns 404 for unknown routes and 405 for unsupported methods', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-router-'))
  try {
    const handler = createPageHandler({ workspaceRoot: dir })
    const unknown = await call(handler, 'GET', '/dti-page/nope')
    assert.equal(unknown.status, 404)
    assert.deepEqual(unknown.body, { error: 'not_found', path: '/dti-page/nope' })

    const put = await call(handler, 'PUT', '/dti-page/reports')
    assert.equal(put.status, 405)
    assert.deepEqual(put.body, { error: 'method_not_allowed' })

    // A read route has no POST branch: the legacy contract is 404, not 405.
    const postToRead = await call(handler, 'POST', '/dti-page/reports')
    assert.equal(postToRead.status, 404)

    const getToWrite = await call(handler, 'GET', '/dti-page/task/save')
    assert.equal(getToWrite.status, 404)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('report verification treats a monitor report as a watch list, not a daily digest', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-router-monitor-'))
  try {
    mkdirSync(join(dir, 'reports'), { recursive: true })
    const md = [
      '## 📰 招投标与专利监测日报 2026-12-21',
      '',
      '> 2026-12-21 · 第 001 期 · 私人订阅版',
      '',
      '### 1. 招投标｜数字孪生',
      '某市数字孪生平台采购项目发布招标公告，预算 800 万元（[中国政府采购网](https://www.ccgp.gov.cn/example)，2026-12-21）。',
      '',
      '### 2. 中标｜物理AI',
      '某机器人公司中标仿真训练平台项目（[公共资源交易平台](https://example.com/award)，2026-12-21）。',
      '',
      '### 3. 专利｜sim-to-real 模拟仿真',
      '某申请人公开一项仿真到现实迁移方法专利（[CNIPA](https://example.com/patent)，2026-12-21）。',
      '',
    ].join('\n')
    writeFileSync(join(dir, 'reports/2026-12-21-tender-patent-monitor.md'), md)
    const handler = createPageHandler({ workspaceRoot: dir })
    const res = await call(handler, 'GET', '/dti-page/report/verify?date=2026-12-21')
    assert.equal(res.status, 200)
    // Three sourced entries is valid for a monitor watch list; the daily news
    // gate would reject it for being below its 15-item floor.
    assert.equal(res.body.ok, true, JSON.stringify(res.body.failures))
    assert.equal(res.body.entries, 3)
    assert.equal(res.body.failures.some(f => f.code === 'too_few_entries'), false)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('dispatcher refuses an oversized body before buffering it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-router-'))
  try {
    const handler = createPageHandler({ workspaceRoot: dir })
    let readStarted = false
    const oversized = {
      method: 'POST',
      url: '/dti-page/task/save',
      headers: { 'content-length': String(200 * 1024) },
      on() { readStarted = true },
    }
    const response = res()
    await handler(oversized, response)
    const body = JSON.parse(response.body)
    assert.equal(response.statusCode, 413)
    assert.equal(body.error, 'body_too_large')
    assert.equal(body.reason, 'body_too_large')
    assert.equal(readStarted, false, 'the cap must be enforced from content-length before reading')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('dispatcher maps invalid JSON and domain errors to stable codes', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-router-'))
  try {
    const handler = createPageHandler({ workspaceRoot: dir })
    const badJson = await call(handler, 'POST', '/dti-page/task/create', '{not json')
    assert.equal(badJson.status, 400)
    assert.equal(badJson.body.error, 'invalid_json')

    const missingReport = await call(handler, 'GET', '/dti-page/report?date=1999-01-01')
    assert.equal(missingReport.status, 404)
    assert.equal(missingReport.body.error, 'report_not_found')
    assert.equal(missingReport.body.date, '1999-01-01')

    const noKey = await call(handler, 'GET', '/dti-page/run/detail')
    assert.equal(noKey.status, 400)
    assert.equal(noKey.body.error, 'invalid_request')
    assert.equal(noKey.body.reason, 'key is required')

    const badDate = await call(handler, 'GET', '/dti-page/report/verify?date=12-05')
    assert.equal(badDate.status, 400)
    assert.equal(badDate.body.error, 'invalid_request')

    const missingTask = await call(handler, 'GET', '/dti-page/task/prompt?id=missing')
    assert.equal(missingTask.status, 404)
    assert.equal(missingTask.body.error, 'task_not_found')

    const unknownAction = await call(handler, 'POST', '/dti-page/task/action', { id: 'x', action: 'nonsense' })
    assert.equal(unknownAction.status, 400)
    assert.equal(unknownAction.body.error, 'unknown_action')

    const missingActionId = await call(handler, 'POST', '/dti-page/task/action', { action: 'pause' })
    assert.equal(missingActionId.status, 400)
    assert.equal(missingActionId.body.error, 'invalid_request')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('authorizer fails closed and maps 401/403', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-router-'))
  try {
    const throwing = createPageHandler({ workspaceRoot: dir, authorize: () => { throw new Error('boom') } })
    const unauthorized = await call(throwing, 'GET', '/dti-page/reports')
    assert.equal(unauthorized.status, 401)
    assert.deepEqual(unauthorized.body, { error: 'unauthorized' })

    const forbidding = createPageHandler({ workspaceRoot: dir, authorize: () => 403 })
    const forbidden = await call(forbidding, 'GET', '/dti-page/reports')
    assert.equal(forbidden.status, 403)
    assert.deepEqual(forbidden.body, { error: 'forbidden' })

    const open = createPageHandler({ workspaceRoot: dir })
    const allowed = await call(open, 'GET', '/dti-page/reports')
    assert.equal(allowed.status, 200)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('opening a report hands the rendered .html to the host opener', async () => {
  const { dir, runs } = boardFixture()
  const opened = []
  try {
    const handler = createPageHandler({ workspaceRoot: dir, openPath: path => { opened.push(path) } })
    const openedRes = await call(handler, 'POST', '/dti-page/report/open', { date: '2026-12-05' })
    assert.equal(openedRes.status, 200)
    assert.equal(openedRes.body.ok, true)
    assert.ok(openedRes.body.path.endsWith('2026-12-05-daily.html'), openedRes.body.path)
    assert.deepEqual(opened, [openedRes.body.path], 'the host opener receives the html path')
    assert.ok(existsSync(openedRes.body.path), 'the rendered html file must exist')
    assert.ok(readFileSync(openedRes.body.path, 'utf8').includes('<html'), 'the opened file is an html document')

    const missing = await call(handler, 'POST', '/dti-page/report/open', { date: '1999-01-01' })
    assert.equal(missing.status, 404)
    assert.equal(missing.body.error, 'report_not_found')

    const wrongMethod = await call(handler, 'GET', '/dti-page/report/open?date=2026-12-05')
    assert.equal(wrongMethod.status, 404)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('/board returns the full home-page aggregate in one response', async () => {
  const { dir, runs } = boardFixture()
  try {
    const handler = createPageHandler({ workspaceRoot: dir, runRoot: runs })
    const board = await call(handler, 'GET', '/dti-page/board')
    assert.equal(board.status, 200)
    assert.deepEqual(Object.keys(board.body).sort(), [
      'cards', 'generatedAt', 'health', 'notices', 'ok', 'reports', 'runs', 'summary', 'tasks',
    ])
    assert.equal(board.body.ok, true)
    assert.equal(Number.isNaN(Date.parse(board.body.generatedAt)), false, 'generatedAt must be ISO')

    const summary = await call(handler, 'GET', '/dti-page/summary')
    assert.equal(summary.status, 200)
    const { health, cards, notices, ...summaryCounts } = summary.body
    assert.deepEqual(board.body.summary, summaryCounts, 'board.summary must equal the old /summary counts')
    assert.deepEqual(board.body.health, health, 'board.health must equal /summary health')
    assert.deepEqual(board.body.cards, cards, 'board.cards must equal /summary cards')
    assert.deepEqual(board.body.notices, notices, 'board.notices must equal /summary notices')

    assert.equal(board.body.summary.reportCount, 2)
    assert.equal(board.body.summary.runCount, 2)
    assert.equal(board.body.summary.taskCount, 1)
    assert.equal(board.body.tasks.length, 1)
    assert.equal(board.body.tasks[0].id, 't1')
    assert.equal(board.body.runs.length, 2)
    assert.equal(board.body.reports.length, 2)
    for (const card of board.body.cards) {
      assert.deepEqual(Object.keys(card).sort(), ['bytes', 'date', 'items', 'title'])
    }
    for (const notice of board.body.notices) assert.ok('kind' in notice && 'taskId' in notice)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('/board is empty-safe on a fresh pipeline root', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-router-'))
  try {
    const handler = createPageHandler({ workspaceRoot: dir })
    const board = await call(handler, 'GET', '/dti-page/board')
    assert.equal(board.status, 200)
    assert.equal(board.body.ok, true)
    assert.equal(board.body.summary.reportCount, 0)
    assert.deepEqual(board.body.tasks, [])
    assert.deepEqual(board.body.runs, [])
    assert.deepEqual(board.body.reports, [])
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('feishu test route reports no_report when no report exists', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-router-'))
  try {
    const handler = createPageHandler({ workspaceRoot: dir })
    const response = res()
    await handler(req('POST', '/dti-page/feishu/test', {}), response)
    assert.equal(response.statusCode, 400)
    const body = JSON.parse(response.body)
    assert.equal(body.code, 'no_report')
    // The server sends a code only; the sentence lives in the client copy table.
    assert.equal(body.message, undefined, 'no sentence from the server')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the bundled template directory resolves next to the compiled host', () => {
  assert.ok(existsSync(BUNDLED_TEMPLATE_DIR), 'BUNDLED_TEMPLATE_DIR must exist after build: ' + BUNDLED_TEMPLATE_DIR)
  assert.ok(BUNDLED_TEMPLATE_DIR.endsWith(join('lib', 'automation', 'templates')), BUNDLED_TEMPLATE_DIR)
})

test('apply keeps name/apply exports and registers the page prefix', async () => {
  const host = await import('../plugin-page/index.js')
  assert.equal(host.name, 'dti-daily-page')
  assert.equal(host.PANEL_ID, 'dti-daily')
  assert.equal(host.PAGE_ROUTE, '/dti-page')
  assert.equal(typeof host.apply, 'function')

  let registration
  const ctx = {
    get(name) {
      if (name === 'connection') return undefined
      return undefined
    },
    inject(deps, fn) {
      assert.deepEqual(deps, ['webServer'])
      fn({
        effect: callback => callback(),
        webServer: { register(options) { registration = options; return options } },
        get: (...args) => ctx.get(...args),
      })
    },
    logger: { info() {} },
  }
  host.apply(ctx, { workspaceRoot: '/tmp/dti-apply-test' })
  assert.equal(registration.kind, 'prefix')
  assert.equal(registration.path, '/dti-page')
  const response = res()
  await registration.handler({ method: 'GET', url: '/dti-page/reports', headers: {} }, response)
  assert.equal(response.statusCode, 200)
})

test('the credentials route lists status only, and writes go through one seam', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-cred-'))
  const store = new Map()
  // A stand-in for the host credentials service: write-only, masked reads.
  const credentials = {
    describe: async ref => ({ configured: store.has(ref), writable: true, masked: store.has(ref) ? 'ghp_••••0' : '' }),
    set: async (ref, value) => { store.set(ref, value) },
    unset: async ref => { store.delete(ref) },
  }
  const handler = createPageHandler({ workspaceRoot: dir, getCredentials: () => credentials })

  const list = await call(handler, 'GET', '/dti-page/credentials')
  assert.equal(list.status, 200)
  assert.equal(list.body.rows.length, 4)
  assert.equal(list.body.rows[0].ref, 'GITHUB_TOKEN')
  assert.equal(list.body.rows[0].configured, false)
  // A read must never carry the value, only a mask.
  assert.equal(JSON.stringify(list.body).includes('value'), false)

  const set = await call(handler, 'POST', '/dti-page/credentials/set', { ref: 'GITHUB_TOKEN', value: 'ghp_test_1234567890' })
  assert.equal(set.status, 200)
  assert.equal(set.body.row.configured, true)
  assert.equal(set.body.row.mask.includes('ghp_test_1234567890'), false, 'the mask must not echo the secret')
  assert.equal(store.get('GITHUB_TOKEN'), 'ghp_test_1234567890')

  // A short value is refused rather than stored.
  const bad = await call(handler, 'POST', '/dti-page/credentials/set', { ref: 'GITHUB_TOKEN', value: 'short' })
  assert.equal(bad.status, 400)
  assert.equal(bad.body.reason, 'invalid_secret')
  assert.equal(store.get('GITHUB_TOKEN'), 'ghp_test_1234567890', 'a refused write leaves the old value')

  // A ref this plugin does not own cannot be written through its page.
  const stranger = await call(handler, 'POST', '/dti-page/credentials/set', { ref: 'FEISHU_APP_SECRET', value: 'someone_elses_secret' })
  assert.equal(stranger.status, 400)
  assert.equal(stranger.body.reason, 'unknown_credential')

  const clear = await call(handler, 'POST', '/dti-page/credentials/clear', { ref: 'GITHUB_TOKEN' })
  assert.equal(clear.status, 200)
  assert.equal(clear.body.row.configured, false)
  assert.equal(store.size, 0)
})

test('a host without a credentials service says so instead of pretending', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-cred-none-'))
  const handler = createPageHandler({ workspaceRoot: dir })
  const list = await call(handler, 'GET', '/dti-page/credentials')
  assert.equal(list.status, 200)
  assert.equal(list.body.rows[0].writable, false, 'no service means the row is not editable')
  const set = await call(handler, 'POST', '/dti-page/credentials/set', { ref: 'GITHUB_TOKEN', value: 'ghp_test_1234567890' })
  assert.equal(set.status, 503)
  assert.equal(set.body.reason, 'credentials_unavailable')
})
