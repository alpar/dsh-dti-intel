import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { createPageStorage, memoryTable } from '../lib/plugin-page/service/page-storage.js'
import { listReports } from '../lib/plugin-page/server/reports.js'

test('syncReportIndex adds period-last reports and prunes dead index rows', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-report-sync-'))
  try {
    mkdirSync(join(root, 'reports'), { recursive: true })
    writeFileSync(join(root, 'reports', 'policy-daily-2026-W50.md'), '# 政策日报\n共 8 条\n\n本周政策要点。\n', 'utf8')

    const table = memoryTable()
    // A stale row for a file that no longer qualifies (backup) and one for a
    // file that was deleted from disk.
    await table.put('2026-W02-research-brief.bak-20261207-0600', {
      key: '2026-W02-research-brief.bak-20261207-0600',
      file: '2026-W02-research-brief.bak-20261207-0600.md',
      workspacePath: root,
      createdAt: '2026-12-07T06:00:00.000Z',
      bytes: 10,
    })
    await table.put('2026-12-01-gone', {
      key: '2026-12-01-gone',
      file: '2026-12-01-gone.md',
      workspacePath: root,
      createdAt: '2026-12-01T00:00:00.000Z',
      bytes: 10,
    })

    const storage = createPageStorage({ workspaceRoot: root, reportTable: table })
    const rows = await storage.reportIndex()
    const files = rows.map(row => row.file).sort()
    assert.deepEqual(files, ['policy-daily-2026-W50.md'])
    assert.equal(table.get('2026-W02-research-brief.bak-20261207-0600'), undefined, 'backup row pruned')
    assert.equal(table.get('2026-12-01-gone'), undefined, 'missing file row pruned')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('syncReportIndex never prunes a workspace it could not read', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-report-sync2-'))
  try {
    const table = memoryTable()
    await table.put('2026-12-01-old', {
      key: '2026-12-01-old',
      file: '2026-12-01-old.md',
      workspacePath: root,
      createdAt: '2026-12-01T00:00:00.000Z',
      bytes: 10,
    })
    const storage = createPageStorage({ workspaceRoot: root, reportTable: table })
    const rows = await storage.reportIndex()
    assert.equal(rows.length, 1)
    assert.ok(table.get('2026-12-01-old') !== undefined, 'an unreadable workspace keeps its rows')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('syncReportIndex rewrites a row whose derived summary changed', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-report-summary-sync-'))
  try {
    mkdirSync(join(root, 'reports'), { recursive: true })
    writeFileSync(join(root, 'reports', '2026-12-19-pictorial-bedtime-story.md'),
      '## 📰 每日儿童睡前故事 2026-12-19\n\n今晚的故事：《小冰灯》 · 主角：团子\n\n## 🌙 夜幕降临\n\n山坡上住着几户人家，团子是一只小雪兔，毛白得像刚落下的一捧雪。\n\n> 插画：DSH 画报组 · 2026-12-19\n', 'utf8')
    const [fresh] = listReports(join(root, 'reports'))
    const table = memoryTable()
    // The row is what the old summary rule left behind: same file, same
    // timestamps, only the derived summary is stale.
    await table.put(root + '\u0000' + fresh.key, {
      ...fresh,
      summary: '插画：DSH 画报组 · 2026-12-19',
      workspacePath: root,
    })
    const storage = createPageStorage({ workspaceRoot: root, reportTable: table })
    const rows = await storage.reportIndex()
    assert.ok(rows[0].summary.includes('小冰灯'), 'the refreshed summary names the story')
    assert.equal(rows[0].summary.includes('插画：'), false)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('syncRunSessionLinks heals a run row from the projection cache', async () => {
  const home = mkdtempSync(join(tmpdir(), 'dti-home-'))
  const ws = mkdtempSync(join(tmpdir(), 'dti-ws-'))
  const prev = process.env.DSH_HOME
  try {
    // A session projection entry created exactly when the run started.
    const cacheDir = join(home, 'storages', 'session_projcache', 'sessions')
    mkdirSync(cacheDir, { recursive: true })
    writeFileSync(join(cacheDir, 'session-abc.json'), JSON.stringify({
      record: { identity: { createdAt: Date.parse('2026-12-05T02:53:27.187Z'), cwd: ws }, rows: { agentPreset: { val: 'digital-twin-intel' } } },
    }))
    mkdirSync(join(home, 'sessions', 'ws-1', 'session-abc'), { recursive: true })
    process.env.DSH_HOME = home

    const table = memoryTable()
    await table.put('run-1', {
      runId: 'run-1', status: 'failed', startedAt: '2026-12-05T02:53:27.187Z',
      finishedAt: '2026-12-05T02:53:27.248Z', sessionId: '', workspacePath: ws,
    })
    const storage = createPageStorage({ workspaceRoot: ws, runRoot: table, syncRunSessions: true })
    await storage.syncRunSessionLinks()
    assert.equal(table.get('run-1').sessionId, 'session-abc')
  } finally {
    if (prev === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prev
    rmSync(home, { recursive: true, force: true })
    rmSync(ws, { recursive: true, force: true })
  }
})

test('syncRunSessionLinks refuses to clear pointers when the cache is missing', async () => {
  const home = mkdtempSync(join(tmpdir(), 'dti-home2-'))
  const ws = mkdtempSync(join(tmpdir(), 'dti-ws2-'))
  const prev = process.env.DSH_HOME
  try {
    process.env.DSH_HOME = home
    mkdirSync(join(home, 'sessions', 'ws-1', 'session-live'), { recursive: true })
    const table = memoryTable()
    await table.put('run-2', {
      runId: 'run-2', status: 'failed', startedAt: '2026-12-05T02:53:27.187Z',
      finishedAt: '2026-12-05T02:53:27.248Z', sessionId: 'session-live', workspacePath: ws,
    })
    const storage = createPageStorage({ workspaceRoot: ws, runRoot: table, syncRunSessions: true })
    await storage.syncRunSessionLinks()
    assert.equal(table.get('run-2').sessionId, 'session-live', 'no cache means no destructive clear')
  } finally {
    if (prev === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prev
    rmSync(home, { recursive: true, force: true })
    rmSync(ws, { recursive: true, force: true })
  }
})

test('workspaceRoots includes workspaces that only a run record knows about', async () => {
  const ws = mkdtempSync(join(tmpdir(), 'dti-ws-main-'))
  const other = mkdtempSync(join(tmpdir(), 'dti-ws-other-'))
  try {
    mkdirSync(join(other, 'reports'), { recursive: true })
    writeFileSync(join(other, 'reports', '2026-12-04-digital-twin-intel.md'), '# 另一工作区的报告\n共 2 条\n\n正文足够长以生成摘要。\n', 'utf8')
    const table = memoryTable()
    await table.put('run-x', { runId: 'run-x', status: 'succeeded', workspacePath: other, startedAt: '2026-12-04T00:00:00.000Z' })
    const storage = createPageStorage({ workspaceRoot: ws, runRoot: table, reportTable: memoryTable() })
    const roots = await storage.workspaceRoots()
    assert.ok(roots.includes(realpathSync(other)), 'a run-record workspace must be scanned for reports')
    const rows = await storage.reportIndex()
    assert.ok(rows.some(row => row.file === '2026-12-04-digital-twin-intel.md'), 'its report must enter the index')
  } finally {
    rmSync(ws, { recursive: true, force: true })
    rmSync(other, { recursive: true, force: true })
  }
})

test('one workspace under two path spellings indexes its reports once', async () => {
  // macOS exposes the same directory as /tmp/x and /private/tmp/x. The default
  // root and a run record may use different spellings for one workspace; the
  // index must not store its report twice.
  const root = mkdtempSync(join(tmpdir(), 'dti-report-alias-'))
  const real = realpathSync(root)
  const alias = real.startsWith('/private/') ? real.slice('/private'.length) : real
  assert.notEqual(root, real, 'this test needs a workspace whose two spellings differ')
  try {
    mkdirSync(join(root, 'reports'), { recursive: true })
    writeFileSync(join(root, 'reports', '2026-12-23-alias.md'), '# 别名路径报告\n共 2 条\n\n正文足够长以生成摘要。\n', 'utf8')
    const runs = memoryTable()
    await runs.put('run-alias', { runId: 'run-alias', status: 'succeeded', workspacePath: alias, startedAt: '2026-12-23T00:00:00.000Z' })
    const table = memoryTable()
    const storage = createPageStorage({ workspaceRoot: root, runRoot: runs, reportTable: table })
    const roots = await storage.workspaceRoots()
    assert.equal(roots.length, 1, 'the alias spelling is the same workspace')
    const rows = await storage.reportIndex()
    const aliasRows = rows.filter(row => row.file === '2026-12-23-alias.md')
    assert.equal(aliasRows.length, 1, 'one report, one index row')
    const stored = [...table.entries()].filter(([, row]) => row.file === '2026-12-23-alias.md')
    assert.equal(stored.length, 1, 'the index table holds one row for the workspace')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a row indexed under the alias spelling is pruned once the real path is scanned', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-report-alias2-'))
  const real = realpathSync(root)
  const alias = real.startsWith('/private/') ? real.slice('/private'.length) : real
  try {
    mkdirSync(join(root, 'reports'), { recursive: true })
    writeFileSync(join(root, 'reports', '2026-12-23-prune.md'), '# 别名旧行\n共 2 条\n\n正文足够长以生成摘要。\n', 'utf8')
    const table = memoryTable()
    await table.put(alias + '\u0000' + '2026-12-23-prune', {
      key: '2026-12-23-prune', file: '2026-12-23-prune.md', workspacePath: alias,
      createdAt: '2026-12-23T00:00:00.000Z', bytes: 10, category: 'daily', summary: 'x', title: 'x',
    })
    const storage = createPageStorage({ workspaceRoot: root, reportTable: table })
    const rows = await storage.reportIndex()
    assert.equal(rows.filter(row => row.file === '2026-12-23-prune.md').length, 1)
    const stored = [...table.entries()].filter(([, row]) => row.file === '2026-12-23-prune.md')
    assert.equal(stored.length, 1, 'the stale alias row is pruned')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
