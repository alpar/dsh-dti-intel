import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, readFile, mkdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { apply } from '../lib/automation/index.js'
import { tmpdir as _tmp } from 'node:os'
import { join as _join } from 'node:path'
process.env.DTI_STORAGE_DIR = _join(_tmp(), 'dti-test-storages-' + process.pid)

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

async function fixture() {
  const dir = await mkdtemp(join(tmpdir(), 'dti-tools-'))
  const run = join(dir, '2026-12-03-0800')
  await mkdir(run, { recursive: true })
  await writeFile(join(run, 'candidates_cn.json'), JSON.stringify({
    run_id: '2026-12-03-0800', collector: 'cn',
    items: [
      { candidate_id: 'cn-0001', title: '新事件测试标题', url: 'https://example.com/new', source: '官方博客', published_at: '2026-12-02', lang: 'zh', snippet: '摘要' },
      { candidate_id: 'cn-0002', title: '重复标题测试', url: 'https://example.com/dup', source: '某媒体', published_at: '2026-12-02', lang: 'zh', snippet: '摘要' },
      { candidate_id: 'cn-0003', title: '旧闻测试标题', url: 'https://example.com/old', source: '某媒体', published_at: '2026-01-01', lang: 'zh', snippet: '摘要' },
    ],
  }))
  await writeFile(join(run, 'candidates_en.json'), JSON.stringify({ run_id: '2026-12-03-0800', collector: 'en', items: [] }))
  const dedup = join(dir, 'dedup.json')
  await writeFile(dedup, JSON.stringify({ items: ['重复标题测试'], urls: [], entities: [], dates: {} }))
  const analysis = join(dir, 'analysis.json')
  await writeFile(analysis, JSON.stringify({
    date: '2026-12-03', source_stats: '测试源',
    clusters: [{ cluster_id: 'cl-01', title: '新事件测试标题', emoji: '🏭', item_ids: ['cn-0001'], summary: '测试摘要，包含具体事实。' }],
    research_themes: [{ title: '测试主题', emoji: '🔗', event_chain: '事件链', evidence: '证据', impact: '影响', counterpoints: '反例', watch_next: '观察' }],
  }))
  return { dir, run, dedup, analysis }
}

test('verify_candidates closes stats and filters duplicate/old items', async () => {
  const f = await fixture()
  execFileSync('python3', [join(ROOT, 'pipeline/verify_candidates.py'), '--run-dir', f.run, '--dedup-db', f.dedup, '--today', '2026-12-03'], { cwd: ROOT })
  const data = JSON.parse(await readFile(join(f.run, 'verified_items.json'), 'utf8'))
  assert.equal(data.stats.raw, 3)
  assert.equal(data.stats.dup, 1)
  assert.equal(data.stats.out_of_window, 1)
  assert.equal(data.stats.eligible, 1)
  assert.equal(data.stats.selected, 1)
  const report = await readFile(join(f.run, 'verification_report.md'), 'utf8')
  assert.ok(report.includes('统计闭合: 是'))
})

test('lint accepts a valid daily report', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dti-lint-'))
  const report = join(dir, 'good.md')
  await writeFile(report, [
    '## 📰 情报日报 2026-12-03',
    '',
    '> 2026-12-03 | 共 1 条 | 数据源：测试',
    '',
    '### 1. 🏭 测试标题',
    '',
    '一段包含具体事实的摘要（[测试媒体](https://example.com)，2026-12-02）。',
  ].join('\n'))
  const out = execFileSync('python3', [join(ROOT, 'pipeline/lint_report.py'), '--report', report], { cwd: ROOT }).toString()
  assert.ok(out.includes('LINT_OK'))
})

test('lint rejects tables and horizontal rules', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dti-lint-bad-'))
  const report = join(dir, 'bad.md')
  await writeFile(report, [
    '## 📰 情报日报 2026-12-03',
    '',
    '> 2026-12-03 | 共 1 条 | 数据源：测试',
    '',
    '| 表格 | 不允许 |',
    '|---|---|',
    '',
    '---',
    '',
    '### 1. 🏭 测试标题',
    '',
    '摘要（[测试媒体](https://example.com)，2026-12-02）。',
  ].join('\n'))
  let status = 0
  try {
    execFileSync('python3', [join(ROOT, 'pipeline/lint_report.py'), '--report', report], { cwd: ROOT, stdio: 'pipe' })
  } catch (error) {
    status = error.status
  }
  assert.equal(status, 1)
})

test('render_report builds a daily report from analysis and verified items', async () => {
  const f = await fixture()
  execFileSync('python3', [join(ROOT, 'pipeline/verify_candidates.py'), '--run-dir', f.run, '--dedup-db', f.dedup, '--today', '2026-12-03'], { cwd: ROOT })
  const out = join(f.dir, 'daily.md')
  execFileSync('python3', [join(ROOT, 'pipeline/render_report.py'), '--analysis', f.analysis, '--verified', join(f.run, 'verified_items.json'), '--kind', 'daily', '--date', '2026-12-03', '--out', out], { cwd: ROOT })
  const text = await readFile(out, 'utf8')
  assert.ok(text.includes('## 📰 情报日报 2026-12-03'))
  assert.ok(text.includes('### 1. 🏭 新事件测试标题'))
  assert.ok(text.includes('https://example.com/new'))
})

test('lint accepts a valid research report', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dti-lint-research-'))
  const report = join(dir, 'research.md')
  await writeFile(report, [
    '## 📰 情报研究 2026-12-03',
    '',
    '> 2026-12-03 | 共 1 个主题 | 数据源：测试',
    '',
    '### 1. 🔗 测试主题',
    '',
    '#### 事件链',
    '事件链内容。',
    '',
    '#### 影响判断',
    '影响内容。',
    '',
    '#### 反例与不确定性',
    '反例内容。',
    '',
    '#### 下周观察指标',
    '观察内容。',
  ].join('\n'))
  const out = execFileSync('python3', [join(ROOT, 'pipeline/lint_report.py'), '--report', report, '--kind', 'research'], { cwd: ROOT }).toString()
  assert.ok(out.includes('LINT_OK kind=research'))
})

test('render_report builds a research report from themes', async () => {
  const f = await fixture()
  execFileSync('python3', [join(ROOT, 'pipeline/verify_candidates.py'), '--run-dir', f.run, '--dedup-db', f.dedup, '--today', '2026-12-03'], { cwd: ROOT })
  const out = join(f.dir, 'research.md')
  execFileSync('python3', [join(ROOT, 'pipeline/render_report.py'), '--analysis', f.analysis, '--verified', join(f.run, 'verified_items.json'), '--kind', 'research', '--period', '2026-12-03', '--out', out], { cwd: ROOT })
  const text = await readFile(out, 'utf8')
  assert.ok(text.includes('## 📰 情报研究 2026-12-03'))
  assert.ok(text.includes('### 1. 🔗 测试主题'))
  assert.ok(text.includes('#### 事件链'))
})

test('build_analysis produces themes from verified items', async () => {
  const f = await fixture()
  execFileSync('python3', [join(ROOT, 'pipeline/verify_candidates.py'), '--run-dir', f.run, '--dedup-db', f.dedup, '--today', '2026-12-03'], { cwd: ROOT })
  const analysis = join(f.dir, 'built-analysis.json')
  execFileSync('python3', [join(ROOT, 'pipeline/build_analysis.py'), '--verified', join(f.run, 'verified_items.json'), '--out', analysis], { cwd: ROOT })
  const data = JSON.parse(await readFile(analysis, 'utf8'))
  assert.equal(data.clusters.length, 1)
  assert.ok(data.research_themes.length >= 3)
})

test('run_pipeline completes verify-analyze-render-lint', async () => {
  const f = await fixture()
  // --no-bounds: this fixture carries one item to keep the test small, and the
  // pipeline's default is the production policy (daily 15-25). The point here is
  // that the four steps chain and produce a manifest, not that a toy report
  // would pass a real acceptance gate. The bounds themselves are covered by the
  // linter tests, which call --bounds explicitly.
  execFileSync('python3', [join(ROOT, 'pipeline/run_pipeline.py'), '--run-dir', f.run, '--dedup-db', f.dedup, '--today', '2026-12-03', '--no-bounds'], { cwd: ROOT })
  const manifest = JSON.parse(await readFile(join(f.run, 'run_manifest.json'), 'utf8'))
  assert.equal(manifest.status, 'passed')
  assert.ok(await readFile(join(f.run, 'daily.md'), 'utf8'))
  assert.ok(await readFile(join(f.run, 'research.md'), 'utf8'))
})

test('dti_task_create/list use the local task table, never the host schedule', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dti-tools-task-'))
  const tools = new Map()
  const ctx = {
    tools: { register: definition => tools.set(definition.name, definition) },
    logger: { info() {}, warn() {}, error() {} },
    // No `schedule` service at all: any host call would fail loudly.
    get: () => undefined,
  }
  apply(ctx, {
    templateDir: join(ROOT, 'templates'),
    workspaceRoot: dir,
    defaultCwd: dir,
    timezone: 'Asia/Shanghai',
    locale: 'zh',
    useOwnScheduler: false,
    schedulerIntervalMs: 60000,
    schedulerLeaseMs: 1800000,
    subagentProvider: '',
  })
  const exec = { agent: { id: 'agent-1', session: { id: 'session-1' } } }
  const created = await tools.get('dti_task_create').execute({ id: 'dti-daily-news', date: '2026-12-03' }, exec)
  assert.equal(created.id, 'builtin_dti-daily-news')
  assert.equal(created.title, '数字孪生日报')
  assert.equal(created.status, 'active')
  assert.ok(created.scheduledAt, 'next fire is computed from the local trigger')
  assert.equal('agentPreset' in created, false, 'no preset pointer in the create result')
  const listed = await tools.get('dti_task_list').execute({}, exec)
  assert.equal(listed.total, 1)
  assert.equal(listed.tasks[0].id, created.id)
  assert.equal(listed.tasks[0].state, 'active')
  const inactive = await tools.get('dti_task_list').execute({ active: false }, exec)
  assert.equal(inactive.total, 0)
  await rm(dir, { recursive: true, force: true })
})
