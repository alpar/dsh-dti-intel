import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, utimesSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { memoryRunTable } from './helpers/memory-run-table.mjs'
import { fileURLToPath } from 'node:url'
import { buildRunHealth, schedulerHealth } from '../lib/plugin-page/server/index.js'
import { createPageHandler } from '../plugin-page/index.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function res() {
  return { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v }, end(b) { this.body = b } }
}

test('buildRunHealth counts every canonical state', () => {
  const health = buildRunHealth([
    { taskId: 'a', status: 'success', startedAt: '2026-12-03T08:00:00Z' },
    { taskId: 'a', status: 'passed', startedAt: '2026-12-03T09:00:00Z' },
    { taskId: 'b', status: 'failed', startedAt: '2026-12-03T10:00:00Z', errorCount: 2 },
    { taskId: 'c', status: 'running', startedAt: '2026-12-03T11:00:00Z' },
    { taskId: 'd', status: 'timed_out', startedAt: '2026-12-03T12:00:00Z' },
  ], [])
  assert.equal(health.counts.succeeded, 2, 'aliases fold into one bucket')
  assert.equal(health.counts.failed, 1)
  assert.equal(health.counts.running, 1)
  assert.equal(health.counts.timed_out, 1)
  assert.equal(health.total, 5)
  assert.equal(health.active, 1)
})

test('buildRunHealth lists recent issues and next runs', () => {
  const health = buildRunHealth(
    [{ taskId: 't2', title: '周报', status: 'failed', startedAt: '2026-12-03T10:00:00Z', errorCount: 3 }],
    [
      { id: 't1', title: '日报', status: 'active', nextRunAt: '2026-12-04T08:00:00Z' },
      { id: 't2', title: '周报', status: 'active', nextRunAt: '2026-12-05T09:00:00Z' },
      { id: 't3', title: '停用', status: 'paused', nextRunAt: '2026-12-06T09:00:00Z' },
    ],
  )
  assert.equal(health.recentIssues.length, 1)
  assert.equal(health.recentIssues[0].title, '周报')
  assert.equal(health.nextRuns.length, 2, 'paused tasks are excluded')
  assert.equal(health.nextRuns[0].id, 't1', 'soonest first')
})

test('buildRunHealth ignores failures from tasks that no longer exist', () => {
  const health = buildRunHealth(
    [{ taskId: 'schedule-demo-1', title: '旧演示任务', status: 'failed', startedAt: '2026-12-03T10:00:00Z', errorCount: 3 }],
    [{ id: 'builtin_daily-news', title: '数字孪生情报日报', status: 'paused' }],
  )
  assert.deepEqual(health.recentIssues, [], 'orphan run must not keep the banner alive')
  assert.equal(health.issueCount, 0, 'an orphan failure is not an open issue')
})

test('buildRunHealth orders recent issues newest first and counts them all', () => {
  const health = buildRunHealth([
    { taskId: 't1', status: 'failed', startedAt: '2026-12-03T08:00:00Z', errorCount: 1 },
    { taskId: 't1', status: 'failed', startedAt: '2026-12-05T08:00:00Z', errorCount: 1 },
    { taskId: 't1', status: 'failed', startedAt: '2026-12-04T08:00:00Z', errorCount: 1 },
    { taskId: 't1', status: 'failed', startedAt: '2026-12-02T08:00:00Z', errorCount: 1 },
    { taskId: 't1', status: 'failed', startedAt: '2026-12-01T08:00:00Z', errorCount: 1 },
    { taskId: 't1', status: 'failed', startedAt: '2026-11-30T08:00:00Z', errorCount: 1 },
  ], [{ id: 't1', title: '日报', status: 'active' }])
  assert.equal(health.recentIssues[0].startedAt, '2026-12-05T08:00:00Z', 'newest failure first, not storage order')
  assert.equal(health.recentIssues.length, 5, 'the rail lists five')
  assert.equal(health.issueCount, 6, 'the count keeps every failure in the window')
})

test('buildRunHealth marks a failure recovered by a later success within a day', () => {
  const health = buildRunHealth([
    { taskId: 't1', title: '日报', status: 'failed', startedAt: '2026-12-03T08:00:00Z', errorCount: 1 },
    { taskId: 't1', title: '日报', status: 'succeeded', runId: 'r-ok', startedAt: '2026-12-03T10:00:00Z' },
  ], [{ id: 't1', title: '日报', status: 'active' }])
  assert.equal(health.recentIssues[0].recoveredByRunId, 'r-ok')
  assert.equal(health.recentIssues[0].sessionId, undefined, 'no session means no open-session button')
})

test('buildRunHealth carries a resumed flag on a failed run the session continued', () => {
  const health = buildRunHealth([
    { taskId: 't1', title: '日报', status: 'failed', runId: 'r-resumed', resumed: true, startedAt: '2026-12-03T08:00:00Z', errorCount: 1 },
    { taskId: 't1', title: '日报', status: 'failed', runId: 'r-plain', startedAt: '2026-12-03T09:00:00Z', errorCount: 1 },
  ], [{ id: 't1', title: '日报', status: 'active' }])
  assert.equal(health.recentIssues.find(issue => issue.startedAt === '2026-12-03T08:00:00Z').resumed, true)
  assert.equal(health.recentIssues.find(issue => issue.startedAt === '2026-12-03T09:00:00Z').resumed, undefined)
})

test('buildRunHealth does not call a success a day later a recovery', () => {
  const health = buildRunHealth([
    { taskId: 't1', title: '日报', status: 'failed', startedAt: '2026-12-03T08:00:00Z', errorCount: 1 },
    { taskId: 't1', title: '日报', status: 'succeeded', runId: 'r-late', startedAt: '2026-12-05T08:00:00Z' },
  ], [{ id: 't1', title: '日报', status: 'active' }])
  assert.equal(health.recentIssues[0].recoveredByRunId, undefined)
})

test('buildRunHealth carries the window it counted over', () => {
  const health = buildRunHealth([], [], { days: 7 })
  assert.equal(health.windowDays, 7)
  assert.equal(buildRunHealth([], []).windowDays, 0, 'no window means the whole history')
})

test('buildRunHealth is empty-safe', () => {
  const health = buildRunHealth([], [])
  assert.deepEqual(health.counts, {})
  assert.deepEqual(health.recentIssues, [])
  assert.deepEqual(health.nextRuns, [])
  assert.equal(health.total, 0)
  assert.equal(health.scheduler.state, 'unavailable', 'no scheduler evidence reads as unavailable')
})

test('schedulerHealth trusts a live status before the watermark', () => {
  assert.equal(schedulerHealth([], {}, { ticking: true }).state, 'active')
  assert.equal(schedulerHealth([], {}, { ticking: true, ownerActive: false }).state, 'standby')
  assert.equal(schedulerHealth([], {}, { ticking: false }).state, 'stopped')
})

test('schedulerHealth derives from the persisted fire watermark', () => {
  const now = new Date('2026-12-12T12:00:00Z')
  const tasks = [{ id: 't1', status: 'active', kind: 'daily' }]
  const fresh = schedulerHealth(tasks, { lastFiredAt: { t1: '2026-12-12T02:00:00Z' } }, undefined, now)
  assert.equal(fresh.state, 'active', '10h since the last fire is inside a 24h cycle')
  const dead = schedulerHealth(tasks, { lastFiredAt: { t1: '2026-12-10T02:00:00Z' } }, undefined, now)
  assert.equal(dead.state, 'stopped', '58h since the last fire exceeds the cycle plus slack')
  assert.equal(dead.hoursSince, 58)
  assert.equal(dead.minCycleHours, 24)
  const none = schedulerHealth(tasks, {}, undefined, now)
  assert.equal(none.state, 'unavailable')
})

test('/summary returns health and cards in one aggregate', async () => {
  const h = createPageHandler({
    workspaceRoot: '/tmp/dti-summary-test',
    schedule: () => ({ list: async () => ({ items: [] }) }),
  })
  const r = res()
  await h({ method: 'GET', url: '/dti-page/summary', headers: {} }, r)
  const data = JSON.parse(r.body)
  assert.ok(data.health && typeof data.health === 'object', 'health aggregate present')
  assert.ok(Array.isArray(data.cards), 'cards aggregate present')
  assert.ok(Array.isArray(data.notices), 'notices folded in')
})

test('/summary?days narrows the report and run counters to the window', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-sum-'))
  try {
    mkdirSync(join(dir, 'reports'), { recursive: true })
    mkdirSync(join(dir, 'runs'), { recursive: true })
    const now = Date.now()
    const day = 86400000
    const putReport = (name, msAgo) => {
      const file = join(dir, 'reports', name)
      writeFileSync(file, '# T\n共 1 条\n\n正文内容足够长，用于摘要与统计验证。\n')
      const at = new Date(now - msAgo)
      utimesSync(file, at, at)
    }
    putReport('2026-12-05-recent.md', 1 * day)
    putReport('2026-06-01-old.md', 200 * day)
    const iso = msAgo => new Date(now - msAgo).toISOString()
    const runs = memoryRunTable([
      { runId: 'r1', startedAt: iso(1 * day), status: 'succeeded', errorCount: 0 },
      { runId: 'r2', startedAt: iso(200 * day), status: 'failed', errorCount: 3 },
    ])
    const handler = createPageHandler({
      workspaceRoot: dir, runRoot: runs,
      schedule: () => ({ list: async () => ({ items: [] }) }),
    })
    const get = async url => { const r = res(); await handler({ method: 'GET', url, headers: {} }, r); return JSON.parse(r.body) }
    const all = await get('/dti-page/summary')
    assert.equal(all.reportCount, 2, 'all reports counted without a window')
    assert.equal(all.runCount, 2)
    assert.equal(all.failureCount, 1)
    const win = await get('/dti-page/summary?days=7')
    assert.equal(win.reportCount, 1, 'only the recent report counts in the window')
    assert.equal(win.runCount, 1, 'only the recent run counts in the window')
    assert.equal(win.failureCount, 0, 'the old failed run falls outside the window')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the board wires the health panel and skeleton loading', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  for (const marker of ['RailPanel', 'RunHealthPanel', 'dti-railpanel-toggle', 'dti-railpanel-chevron', 'dti-health-section', 'dti-health-grid', 'dti-health-window', 'healthViewRuns', 'formatRelativeFuture', 'schedulerDetailStopped', 'dti-skeleton', 'runHealth', 'recentIssues', 'nextRuns']) {
    assert.ok(page.includes(marker), 'client missing ' + marker)
  }
})

test('the health rail renders the resumed chip on a continued failed run', async () => {
  const board = await readFile(new URL('../plugin-page/client-src/board.js', import.meta.url), 'utf8')
  assert.ok(board.includes('issue.resumed === true'), 'the resumed chip is conditional on the issue flag')
  assert.ok(board.includes("t('runResumed')"), 'the resumed chip uses the shared copy key')
})

test('the notice center renders a compact timeline without cards or groups', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  for (const marker of ['dti-notice-dot', 'dti-notice-main', 'dti-notice-line', 'dti-notice-state', 'dti-notice-time', 'dti-notice-detail', 'dti-notice-more']) {
    assert.ok(page.includes(marker), 'client missing ' + marker)
  }
  assert.ok(page.includes("'data-level': notice.level || 'info'"), 'each row carries its severity level')
  assert.ok(page.includes("notice.kind !== 'succeeded'"), 'success records are filtered out of the notice center')
  assert.ok(page.includes('function noticeDetail('), 'the exact moment has one renderer')
  assert.ok(page.includes('formatDateTime(at)'), 'the line under the title is a year-to-second timestamp')
  assert.ok(page.includes('const at = notice.runAt || notice.completedAt'), 'every notice with a run time shows it')
  assert.ok(page.includes("h('span', { className: 'dti-notice-time' }, formatElapsed(at))"), 'the relative time stays on the title line')
  assert.equal(page.includes('dti-notice-groups'), false, 'the grouped card layout is gone')
  assert.equal(page.includes('noticeGroupAttention'), false, 'the group labels are gone')
  assert.equal(page.includes('dti-notice-top'), false, 'the two-line card header is gone')
  assert.equal(page.includes('.dti-notice-row .dti-card-meta'), false, 'the old single-line meta rule is gone')
})

test('every notice carries the taskId so the detail pane can match exactly', async () => {
  const { buildNotices } = await import('../lib/plugin-page/server/index.js')
  const notices = buildNotices(
    [{ taskId: 't1', status: 'failed', startedAt: '2026-12-03T08:00:00Z', errorCount: 1 }],
    [
      { id: 't1', title: '同名任务', status: 'active' },
      { id: 't2', title: '同名任务', status: 'paused' },
    ],
    { now: '2026-12-03T09:00:00Z' },
  )
  assert.ok(notices.length > 0)
  for (const notice of notices) assert.ok(notice.taskId, 'notice must carry taskId')
  const t1 = notices.filter(n => n.taskId === 't1')
  assert.ok(t1.length > 0, 't1 notices are addressable despite the shared title')
})

test('/report/html renders HTML and prefers a sibling .html file', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-html-'))
  try {
    mkdirSync(join(dir, 'reports'), { recursive: true })
    writeFileSync(join(dir, 'reports', '2026-12-05-demo.md'),
      '# 数字孪生情报\n\n> 2026-12-05 | 共 1 条\n\n### 1. 某平台发布 🏗️\n- **来源：** 媒体 A · 2026-12-05\n摘要正文。\n')
    const handler = createPageHandler({ workspaceRoot: dir, schedule: () => ({ list: async () => ({ items: [] }) }) })
    const a = res()
    await handler({ method: 'GET', url: '/dti-page/report/html?date=2026-12-05-demo', headers: {} }, a)
    assert.equal(a.statusCode, 200)
    assert.match(String(a.body), /<article class="paper">/)
    assert.match(String(a.body), /数字孪生/)
    // One renderer owns the reading view: a stale sibling .html left by an
    // older pipeline is ignored and rewritten, never served as a second style.
    const stale = join(dir, 'reports', '2026-12-05-demo.html')
    writeFileSync(stale, '<!doctype html><h1>SIBLING-MARK</h1>')
    const b = res()
    await handler({ method: 'GET', url: '/dti-page/report/html?date=2026-12-05-demo', headers: {} }, b)
    assert.equal(b.statusCode, 200)
    assert.equal(String(b.body).includes('SIBLING-MARK'), false, 'stale sibling html must not be served')
    assert.match(String(b.body), /<article class="paper">/)
    assert.equal(readFileSync(stale, 'utf8').includes('SIBLING-MARK'), false, 'the stale file is rewritten')
    const c = res()
    await handler({ method: 'GET', url: '/dti-page/report/html?date=1999-01-01', headers: {} }, c)
    assert.equal(c.statusCode, 404)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('/report/html inlines images inside the workspace but never a prefix-sibling directory', async () => {
  const parent = mkdtempSync(join(tmpdir(), 'dti-image-boundary-'))
  const workspace = join(parent, 'ws')
  const sibling = join(parent, 'ws-secret')
  try {
    mkdirSync(join(workspace, 'reports'), { recursive: true })
    mkdirSync(join(workspace, 'img'), { recursive: true })
    mkdirSync(sibling, { recursive: true })
    const insideSvg = '<svg xmlns="http://www.w3.org/2000/svg"><text>INSIDE-OK</text></svg>'
    const secretSvg = '<svg xmlns="http://www.w3.org/2000/svg"><text>SIBLING-SECRET</text></svg>'
    writeFileSync(join(workspace, 'img', 'inside.svg'), insideSvg)
    writeFileSync(join(sibling, 'secret.svg'), secretSvg)
    writeFileSync(join(workspace, 'reports', '2026-12-05-pictorial-image-boundary.md'), [
      '## 🌙 图片边界 2026-12-05',
      '### 今晚的故事',
      '正文。',
      '![工作区内图片](img/inside.svg)',
      '![兄弟目录图片](../ws-secret/secret.svg)',
    ].join('\n'))
    const handler = createPageHandler({ workspaceRoot: workspace, schedule: () => ({ list: async () => ({ items: [] }) }) })
    const response = res()
    await handler({ method: 'GET', url: '/dti-page/report/html?date=2026-12-05-pictorial-image-boundary', headers: {} }, response)
    assert.equal(response.statusCode, 200)
    const html = String(response.body)
    assert.ok(html.includes(Buffer.from(insideSvg).toString('base64')), 'an image inside the workspace is still inlined')
    assert.equal(html.includes(Buffer.from(secretSvg).toString('base64')), false,
      'a sibling whose path starts with the workspace prefix must be rejected')
    assert.equal(html.includes('secret.svg'), false, 'the rejected sibling reference never becomes a rendered image')
  } finally { rmSync(parent, { recursive: true, force: true }) }
})
