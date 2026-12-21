import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, utimesSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { memoryRunTable } from './helpers/memory-run-table.mjs'
import { apply as applyRuntimeConfig } from '../lib/config/index.js'
import { readFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const data = await import(join(ROOT, 'lib/plugin-page/server/index.js'))
const host = await import(join(ROOT, 'plugin-page/index.js'))

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'dti-page-'))
  mkdirSync(join(dir, 'reports'), { recursive: true })
  mkdirSync(join(dir, 'logs'), { recursive: true })
  writeFileSync(join(dir, 'reports/2026-12-03-digital-twin-intel.md'),
    '# 数字孪生·物理AI·世界模型 行业情报 2026-12-03 📰\n\n> 2026-12-03 | 共 16 条 | 数据源：RSS\n')
  writeFileSync(join(dir, 'reports/2026-12-02-digital-twin-intel.md'),
    '# 数字孪生·物理AI·世界模型 行业情报 2026-12-02\n\n> 2026-12-02 | 共 23 条\n')
  writeFileSync(join(dir, 'reports/notes.txt'), 'not a report')
  writeFileSync(join(dir, 'logs/operation-log.md'),
    '# 运行日志\n\n## 2026-12-02 导入\n\n- 导入完成\n- 采集冒烟通过\n\n## 2026-12-03 实跑\n\n- 产出 16 条\n')
  writeFileSync(join(dir, 'logs/collect-2026-12-03.log'), 'x'.repeat(2048))
  return dir
}

/** Minimal local task row, enough for task-store repair + resolve. */
function taskRow(id, title, overrides = {}) {
  const trigger = overrides.trigger || { cadence: 'daily', time: '08:00', timeZone: 'Asia/Shanghai' }
  return {
    id,
    origin: overrides.origin || 'custom',
    state: overrides.state || 'active',
    category: overrides.category || 'daily',
    custom: {
      title,
      description: overrides.description || '',
      instruction: overrides.instruction || '生成日报',
      category: overrides.category || 'daily',
      trigger,
      notifications: { inApp: true, onFailure: true, onSuccess: false },
    },
    trigger,
    createdAt: overrides.createdAt || '2026-12-01T00:00:00.000Z',
    updatedAt: overrides.updatedAt || '2026-12-01T00:00:00.000Z',
  }
}

function seedTasks(dir, rows) {
  writeFileSync(join(dir, 'tasks.json'), JSON.stringify({ schemaVersion: 1, tasks: rows }))
}

async function callRoute(handler, method, url, body) {
  const payload = body === undefined ? undefined : JSON.stringify(body)
  const req = {
    method,
    url,
    headers: payload === undefined ? {} : { 'content-length': String(Buffer.byteLength(payload)) },
    on(ev, fn) {
      if (payload === undefined) return
      if (ev === 'data') fn(Buffer.from(payload))
      if (ev === 'end') fn()
    },
  }
  const res = { statusCode: 0, body: null, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
  await handler(req, res)
  return res
}

test('listReports reads dated reports newest first and skips other files', () => {
  const dir = fixture()
  try {
    const reports = join(dir, 'reports')
    // Order now follows generation time, so pin each file's mtime to its date.
    const t3 = new Date('2026-12-03T08:00:00+08:00')
    const t2 = new Date('2026-12-02T08:00:00+08:00')
    utimesSync(join(reports, '2026-12-03-digital-twin-intel.md'), t3, t3)
    utimesSync(join(reports, '2026-12-02-digital-twin-intel.md'), t2, t2)
    const rows = data.listReports(reports)
    assert.equal(rows.length, 2, 'only dated reports should be listed')
    assert.equal(rows[0].date, '2026-12-03')
    assert.equal(rows[0].items, 16)
    assert.equal(rows[1].items, 23)
    assert.ok(rows[0].title.includes('数字孪生'))
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('reportItemCount returns 0 when the summary line is missing', () => {
  assert.equal(data.reportItemCount('# t\n\nno summary'), 0)
  assert.equal(data.reportItemCount('共 7 条'), 7)
  assert.equal(data.reportItemCount('## t\n\n### 1. 甲\n\n### 2. 乙\n'), 2, 'monitor field-line reports fall back to numbered H3 entries')
})

test('readReport rejects a path traversal attempt', () => {
  const dir = fixture()
  try {
    assert.equal(data.readReport(join(dir, 'reports'), '../../etc/passwd'), undefined)
    assert.equal(data.readReport(join(dir, 'reports'), '2026-12-03').startsWith('#'), true)
    assert.equal(data.readReport(join(dir, 'reports'), '2020-01-01'), undefined)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('parseOperationLog splits headings into entries, newest first', () => {
  const entries = data.parseOperationLog('# log\n\n## A\n\n- one\n- two\n\n## B\n\n- three\n')
  assert.equal(entries.length, 2)
  assert.equal(entries[0].heading, 'B', 'newest entry first')
  assert.deepEqual(entries[0].details, ['three'])
  assert.deepEqual(entries[1].details, ['one', 'two'])
})

test('filterDtiTasks keeps only plugin-owned tasks', () => {
  const rows = data.filterDtiTasks([
    { id: '1', title: '[DTI] daily', status: 'active' },
    { id: '2', title: 'unrelated', status: 'active' },
    { id: '3', title: '[DTI] weekly' },
  ])
  assert.equal(rows.length, 2)
  assert.equal(rows[0].id, '1')
  assert.equal(rows[0].status, 'active')
})

test('the route serves reports, a single report and logs', async () => {
  const dir = fixture()
  try {
    const handler = host.createPageHandler({ workspaceRoot: dir })
    const call = async url => {
      const res = { statusCode: 0, body: null, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
      await handler({ method: 'GET', url }, res)
      return res
    }
    const list = await call('/dti-page/reports')
    assert.equal(list.statusCode, 200)
    assert.equal(list.body.reports.length, 2)

    const one = await call('/dti-page/report?date=2026-12-03')
    assert.equal(one.statusCode, 200)
    assert.ok(one.body.markdown.includes('16 条'))

    const missing = await call('/dti-page/report?date=1999-01-01')
    assert.equal(missing.statusCode, 404)

    const logs = await call('/dti-page/logs')
    assert.equal(logs.statusCode, 200)
    assert.equal(logs.body.entries.length, 2)
    assert.equal(logs.body.files.length, 2)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the route accepts GET and POST, and rejects everything else', async () => {
  const dir = fixture()
  try {
    const handler = host.createPageHandler({ workspaceRoot: dir })
    // A read endpoint still answers a GET.
    const get = { statusCode: 0, body: null, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
    await handler({ method: 'GET', url: '/dti-page/reports' }, get)
    assert.equal(get.statusCode, 200)

    // POST is admitted by the method gate; a read-only path has no POST branch,
    // so it falls through to 404 rather than 405. What matters is that the gate
    // no longer refuses POST outright.
    const post = { statusCode: 0, body: null, headers: {}, on() {}, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
    await handler({ method: 'POST', url: '/dti-page/reports' }, post)
    assert.notEqual(post.statusCode, 405)

    // A method the route never serves is still refused.
    const put = { statusCode: 0, body: null, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
    await handler({ method: 'PUT', url: '/dti-page/reports' }, put)
    assert.equal(put.statusCode, 405)

    const unknown = { statusCode: 0, body: null, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
    await handler({ method: 'GET', url: '/dti-page/nope' }, unknown)
    assert.equal(unknown.statusCode, 404)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('a write endpoint reports 404 for an unknown local task', async () => {
  const dir = fixture()
  try {
    const handler = host.createPageHandler({ workspaceRoot: dir })
    const res = await callRoute(handler, 'POST', '/dti-page/task/action', { id: 'missing', action: 'pause' })
    assert.equal(res.statusCode, 404)
    assert.equal(res.body.error, 'NOT_FOUND')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('a write endpoint refuses an oversized body before buffering it', async () => {
  const dir = fixture()
  try {
    const handler = host.createPageHandler({ workspaceRoot: dir })
    const res = { statusCode: 0, body: null, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
    // The declared length lives on the request; that is what the guard reads.
    const req = { method: 'POST', url: '/dti-page/task/save', headers: { 'content-length': String(200 * 1024) }, on() {} }
    await handler(req, res)
    assert.equal(res.statusCode, 413)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('an authorizer that throws fails closed as 401', async () => {
  const dir = fixture()
  try {
    const handler = host.createPageHandler({ workspaceRoot: dir, authorize: () => { throw new Error('boom') } })
    const res = { statusCode: 0, body: null, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
    await handler({ method: 'GET', url: '/dti-page/reports' }, res)
    assert.equal(res.statusCode, 401)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('client and host agree on the route prefix', async () => {
  const client = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(client.includes("const PAGE_ROUTE = '/dti-page'"), 'client route drifted')
  assert.equal(host.PAGE_ROUTE, '/dti-page')
})

test('clicking a report opens a dedicated HTML detail page', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const start = page.indexOf('function ReportsTab')
  const list = page.slice(start, page.indexOf('function ReportView', start))
  assert.ok(list.includes('onClick: () => onOpen(report.key || report.date)'), 'a card opens the detail page')
  assert.equal(list.includes('setPreview'), false, 'no inline preview on the list')
  const rv = page.slice(page.indexOf('function ReportView'), page.indexOf('function NoticesSection'))
  assert.ok(rv.includes("'/report/html?date='"), 'detail fetches the HTML report')
  assert.ok(rv.includes('srcDoc: html'), 'detail renders the HTML via srcDoc')
  assert.ok(rv.includes('onClick: onBack'), 'detail has a back button')
  // The desktop drops a blob: popup, so the open action must go through the host.
  assert.ok(rv.includes("postJson('/report/open'"), 'detail asks the host to open the report in the local browser')
  assert.equal(rv.includes('URL.createObjectURL'), false, 'no blob: popup the desktop would deny')
})

test('the page fetches every tab from the host route', async () => {
  const client = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  for (const path of ["'/reports'", "'/tasks'", "'/report/html?date='"]) {
    assert.ok(client.includes(path), 'client does not fetch ' + path)
  }
  assert.equal(client.includes('props.tasks'), false, 'page must not read injected props that nothing fills')
})

test('volatile settings are unwrapped before use', async () => {
  // .volatile() resolves to a wrapper with get(); a bare read yields "[object Object]"
  // and every file lookup silently misses. This bit us once in production.
  const host = await import(join(ROOT, 'plugin-page/index.js'))
  assert.equal(typeof host.readSetting, 'function', 'readSetting must be exported for the test')
  assert.equal(host.readSetting({ root: { get: () => '/tmp/x' } }, 'root', '/fallback'), '/tmp/x')
  assert.equal(host.readSetting({ root: '/tmp/y' }, 'root', '/fallback'), '/tmp/y')
  assert.equal(host.readSetting({}, 'root', '/fallback'), '/fallback')
  assert.equal(host.readSetting({ root: '' }, 'root', '/fallback'), '/fallback')
})

test('the settings card injects one stylesheet built from host tokens', async () => {
  const client = await readFile(join(ROOT, 'config-ui/src/client.js'), 'utf8')
  assert.ok(client.includes("document.createElement('style')"), 'stylesheet must be injected')
  assert.ok(client.includes('dti-config-style'), 'style tag needs a stable id to stay single')
  // Every colour must come from a host token, never a literal: a hardcoded hex
  // breaks the light/dark switch and the theme check.
  const css = client.slice(client.indexOf('const CSS ='), client.indexOf('function ensureStyle'))
  assert.equal(/#[0-9a-fA-F]{3,6}/.test(css), false, 'literal hex colour in the settings stylesheet')
  assert.ok(css.includes('var(--dsw-alias-label-primary)'), 'must use the host label token')
  assert.ok(css.includes('0.5px solid var(--dsw-alias-border-l2)'), 'field separators must use the 0.5px border token')
})

test('settings card reuses host primitives for DSH-native styling', async () => {
  const client = await readFile(join(ROOT, 'config-ui/src/client.js'), 'utf8')
  assert.ok(client.includes("require('@deepseek-ai/dsh-client-ui-primitives')"), 'must reuse host UI primitives like CapGen')
  for (const primitive of ['SettingsForm', 'SettingsFormModel', 'SegmentedControl', 'Switch']) {
    assert.ok(client.includes(primitive), primitive + ' primitive missing')
  }
  assert.ok(client.includes('h(Switch,'), 'boolean rows must use host Switch')
  assert.ok(client.includes('h(SegmentedControl,'), 'tabs must use host SegmentedControl')
  // The credential tab used to hand-roll its password input. It now uses the
  // host's own secret field, so the frame, badge and spacing cannot drift.
  assert.ok(client.includes('SettingsSecretField'), 'credential rows must use the host secret field')
  assert.ok(client.includes("h(SettingsSecretField,"), 'the secret field must render through h()')
  assert.equal(/type: 'password'/.test(client), false, 'no hand-rolled password input')
  assert.equal(/type: 'checkbox'/.test(client), false, 'raw checkbox left in the settings card')
})

test('short numeric fields sit in an auto-fit grid', async () => {
  const client = await readFile(join(ROOT, 'config-ui/src/client.js'), 'utf8')
  assert.ok(/repeat\(auto-fit, minmax\(1\d\dpx, 1fr\)\)/.test(client), 'numeric grid missing')
  assert.ok(client.includes("className: 'dti-grid'"), 'grid class not used')
})

test('the page reuses the same design tokens as the settings card', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const css = page.slice(page.indexOf('const CSS_TOKENS ='), page.indexOf('function ensureStyle'))
  // The page now routes every colour through a --dti-* semantic layer, so the
  // host tokens are required in the token definitions rather than in each rule.
  // The intent (no hard-coded colour, host palette only) is unchanged and
  // stricter: a rule that skips the layer would still be caught by the
  // "no raw --dsw-alias outside the layer" check below.
  // The layer spans the light definitions plus the dark override block, so the
  // slice runs to the end of the media query that re-points the tokens.
  const layerStart = css.indexOf('--dti-surface')
  const mediaStart = css.indexOf('@media (prefers-color-scheme')
  const mediaEnd = css.indexOf('}', css.indexOf('}', mediaStart) + 1) + 1
  const tokenBlock = css.slice(layerStart, mediaEnd)
  for (const token of ['--dsw-alias-label-primary', '--dsw-alias-label-secondary', '--dsw-alias-label-tertiary', '--dsw-alias-border-l2', '--dsw-alias-bg-base']) {
    assert.ok(tokenBlock.includes('var(' + token + ')'), 'token layer missing host token: ' + token)
  }
  const outsideLayer = css.replace(tokenBlock, '')
  // Literal colours belong to the token layer only: a category hue is a brand
  // colour with no host alias, so it is declared once as --dti-cat-* and every
  // rule below reads the variable. Rules outside the layer must stay colourless.
  assert.equal(/#[0-9a-fA-F]{3,6}/.test(outsideLayer), false, 'literal hex colour outside the token layer')
  const rawUses = outsideLayer.match(/var\(--dsw-alias-[a-z0-9-]+\)/g) || []
  assert.deepEqual(rawUses, [], 'rules must use --dti-* tokens, not raw host aliases')
  assert.ok(page.includes('SegmentedControl'), 'page tabs should reuse the host SegmentedControl')
})

test('a failed heatmap day keeps its volume ramp and adds the fail ring', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // The level class is always present by volume, and a failed day adds the fail
  // class on top, so it shows both how busy it was and that it failed.
  assert.ok(page.includes("'dti-heat-cell dti-heat-l' + level(cell.total)"), 'cells ride the level ramp by volume')
  assert.ok(page.includes("(cell.failed > 0 ? ' dti-heat-fail' : '')"), 'failed cells add the fail ring over the ramp')
})

test('the settings card hides the host rows it replaces', async () => {
  const client = await readFile(join(ROOT, 'config-ui/src/client.js'), 'utf8')
  // Without this the profile rows render under our card and the page shows each field twice.
  assert.ok(client.includes('section[data-plugin-rows]'), 'host rows must be hidden')
  assert.ok(client.includes(':has(.dti-config-card'), 'hide rule must key on our card')
})

test('report HTML is escaped on the server, never injected by the client', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const newspaper = await readFile(join(ROOT, 'src/plugin-page/server/report-newspaper.ts'), 'utf8')
  const pictorial = await readFile(join(ROOT, 'src/plugin-page/server/report-pictorial.ts'), 'utf8')
  // The client only places server-rendered HTML in an isolated iframe; escaping
  // belongs to the server renderer, not a dead in-browser markdown parser.
  assert.equal(page.includes('dangerouslySetInnerHTML'), false, 'raw HTML injection point')
  assert.ok(page.includes('srcDoc: html'), 'client renders server html via srcDoc')
  for (const [name, server] of [['newspaper', newspaper], ['pictorial', pictorial]]) {
    assert.ok(server.includes('function escapeHtml'), name + ' renderer escapes report text')
  }
  assert.ok(newspaper.includes('rel="noreferrer"'), 'external links must not leak the opener')
})

test('run timestamps are formatted, not raw ISO', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes('function formatTime'), 'formatTime missing')
  assert.ok(page.includes('function formatRunTime'), 'formatRunTime missing')
  assert.ok(page.includes('formatRunTime(run.startedAt)'), 'run times must be formatted')
})

test('locale files are exported so the host can read the display name', async () => {
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'))
  // readPluginMeta resolves <pkg>/locale/<lang>.json through the exports map.
  // Without this wildcard the host silently falls back to the package name, so
  // the plugin list keeps showing "@alpar/dsh-dti-intel" no matter what the
  // locale files contain.
  assert.ok(pkg.exports['./locale/*.json'], 'exports must map ./locale/*.json')
  for (const lang of ['zh', 'en']) {
    const dict = JSON.parse(await readFile(join(ROOT, 'locale', lang + '.json'), 'utf8'))
    assert.ok(dict.meta, lang + '.json must carry a meta block')
    assert.equal(typeof dict.meta.title, 'string', lang + '.json meta.title missing')
    assert.ok(dict.meta.title.length > 0, lang + '.json meta.title empty')
  }
  // English is the file the host reads first; without it the whole lookup is skipped.
  const en = JSON.parse(await readFile(join(ROOT, 'locale/en.json'), 'utf8'))
  assert.ok(en.meta.title.includes('DTi'), 'en title must be present')
})

test('every t() key used in the client exists in both locales', async () => {
  const source = await readFile(new URL('../plugin-page/client.src.js', import.meta.url), 'utf8')
  // Keys the client asks for, e.g. t('taskTitle') or t('items', { count }).
  const used = new Set([...source.matchAll(/\bt\('([A-Za-z][A-Za-z0-9]*)'/g)].map(m => m[1]))
  const zhBlock = source.slice(source.indexOf('zh: {'), source.indexOf('en: {'))
  const enBlock = source.slice(source.indexOf('en: {'), source.indexOf('};', source.indexOf('en: {')))
  // Several keys share one line (tabList / tabTasks / tabLogs), so match every
  // "name:" pair rather than only the first on each line.
  const declared = block => new Set([...block.matchAll(/([A-Za-z][A-Za-z0-9]*):\s*'/g)].map(m => m[1]))
  const zh = declared(zhBlock)
  const en = declared(enBlock)
  const missingZh = [...used].filter(k => !zh.has(k))
  const missingEn = [...used].filter(k => !en.has(k))
  assert.deepEqual(missingZh, [], 'missing zh keys: ' + missingZh.join(', '))
  assert.deepEqual(missingEn, [], 'missing en keys: ' + missingEn.join(', '))
})
test('the heatmap endpoint aggregates real runs per day', async () => {
  const dir = fixture()
  try {
    mkdirSync(join(dir, 'runs'), { recursive: true })
    // Anchor to today: a hard-coded date silently expires and the "today" cell
    // becomes zero the next morning.
    const nowDate = new Date()
    const pad2 = n => String(n).padStart(2, '0')
    const stamp = hh => nowDate.getFullYear() + '-' + pad2(nowDate.getMonth() + 1) + '-' + pad2(nowDate.getDate()) + 'T' + hh + ':00:00+08:00'
    const runs = memoryRunTable([
      { runId: 'r1', startedAt: stamp('08'), status: 'success', errorCount: 0 },
      { runId: 'r2', startedAt: stamp('09'), status: 'failed', errorCount: 3 },
    ])
    const handler = host.createPageHandler({ workspaceRoot: dir, runRoot: runs })
    const res = { statusCode: 0, body: null, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
    await handler({ method: 'GET', url: '/dti-page/heatmap?days=3' }, res)
    assert.equal(res.statusCode, 200)
    assert.equal(res.body.cells.length, 3)
    const today = res.body.cells[res.body.cells.length - 1]
    assert.equal(today.total, 2)
    assert.equal(today.success, 1)
    assert.equal(today.failed, 1)
    // The endpoint serves run/success/failure per day only; tool error counts
    // belong to the run rows, not the calendar.
    assert.equal('errors' in today, false)
    assert.equal('errors' in res.body.summary, false)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('a template is turned into a local task with derived timing', async () => {
  const dir = fixture()
  try {
    mkdirSync(join(dir, 'templates'), { recursive: true })
    writeFileSync(join(dir, 'templates/weekly.json'), JSON.stringify({
      title: '周度研究', summary: '每周一汇总', trigger: '每周一 09:00', timeZone: 'Asia/Shanghai', builtin: true,
      prompt: '生成周度深度研究报告',
    }))
    const handler = host.createPageHandler({ workspaceRoot: dir })
    const res = await callRoute(handler, 'POST', '/dti-page/task/from-template', { templateId: 'weekly' })
    assert.equal(res.statusCode, 200)
    const created = res.body.task
    assert.equal(created.id, 'builtin_weekly')
    assert.equal(created.title, '周度研究')
    assert.equal(created.trigger.cadence, 'weekly')
    assert.deepEqual(created.trigger.weekdays, [1])
    // The stored order survives and the contract class follows the rule.
    const prompt = await callRoute(handler, 'GET', '/dti-page/task/prompt?id=' + encodeURIComponent(created.id))
    assert.equal(prompt.statusCode, 200)
    assert.ok(prompt.body.assembled.includes('生成周度深度研究报告'), 'the real prompt must survive')
    assert.ok(prompt.body.assembled.includes('任务指令（唯一可执行指令）'), 'the order must be labelled')
    assert.ok(prompt.body.assembled.includes('任务分类: weekly'), 'a weekly rule must get weekly guidance')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('a JSON template keeps summary as the description and prompt as the order', async () => {
  const dir = fixture()
  try {
    mkdirSync(join(dir, 'templates'), { recursive: true })
    writeFileSync(join(dir, 'templates/weekly.json'), JSON.stringify({
      title: '周度研究', summary: '每周一汇总要点', prompt: '生成周度深度研究报告', trigger: '每周一 09:00', builtin: true,
    }))
    const handler = host.createPageHandler({ workspaceRoot: dir })
    const res = await callRoute(handler, 'POST', '/dti-page/task/from-template', { templateId: 'weekly' })
    assert.equal(res.statusCode, 200)
    const tasks = await callRoute(handler, 'GET', '/dti-page/tasks')
    const row = tasks.body.tasks[0]
    assert.equal(row.description, '每周一汇总要点', 'summary is the short description')
    assert.equal(row.instruction, '生成周度深度研究报告', 'prompt is the executable order')
    const prompt = await callRoute(handler, 'GET', '/dti-page/task/prompt?id=' + encodeURIComponent(row.id))
    assert.ok(prompt.body.assembled.includes('生成周度深度研究报告'), 'the order reaches the prompt')
    assert.equal(prompt.body.assembled.includes('核验上下文'), false, 'a JSON prompt must not be dumped into background context')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('a workspace picked on the template config page survives adding the template', async () => {
  // The add button sends no workspace, and the profile has a configured default.
  // Reading only the request body dropped the choice made while the template was
  // dormant, so every added task silently landed in the default workspace.
  const dir = fixture()
  const previous = applyRuntimeConfig(undefined, {})
  try {
    applyRuntimeConfig(undefined, { defaultWorkspace: 'workspace-profile-default' })
    mkdirSync(join(dir, 'templates'), { recursive: true })
    writeFileSync(join(dir, 'templates/daily.json'), JSON.stringify({
      title: '日报', prompt: '生成当日日报', trigger: '每天 08:00', builtin: true,
    }))
    const handler = host.createPageHandler({ workspaceRoot: dir })
    const catalog = await callRoute(handler, 'GET', '/dti-page/templates')
    const tpl = catalog.body.templates[0]
    const picked = 'workspace-picked-on-template'
    const saved = await callRoute(handler, 'POST', '/dti-page/task/save', {
      id: tpl.id, workspace: picked, workspaceTitle: '模板里选的工作区',
    })
    assert.equal(saved.statusCode, 200, 'the template config page can store a workspace')
    const added = await callRoute(handler, 'POST', '/dti-page/task/from-template', { templateId: tpl.sourceBuiltinId })
    assert.equal(added.statusCode, 200)
    assert.equal(added.body.task.workspace, picked, 'the picked workspace must survive the add')
    assert.equal(added.body.task.workspaceTitle, '模板里选的工作区')
    assert.notEqual(added.body.task.workspace, 'workspace-profile-default', 'the profile default must not win')
  } finally {
    applyRuntimeConfig(undefined, previous)
    rmSync(dir, { recursive: true, force: true })
  }
})

test('creating from an unknown template is a 404, not a silent success', async () => {
  const dir = fixture()
  try {
    const handler = host.createPageHandler({ workspaceRoot: dir })
    const res = await callRoute(handler, 'POST', '/dti-page/task/from-template', { templateId: 'missing' })
    assert.equal(res.statusCode, 404)
    assert.equal(res.body.error, 'template_not_found')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the template catalog is the dormant slice of the task table', async () => {
  // A template is a dormant builtin record, not a second data source. Adding it
  // activates that same record, so it leaves the catalog and joins the tasks.
  const dir = fixture()
  try {
    mkdirSync(join(dir, 'templates'), { recursive: true })
    writeFileSync(join(dir, 'templates/daily.json'), JSON.stringify({ title: '日报', prompt: '生成当日日报', trigger: '每天 08:00', builtin: true }))
    const handler = host.createPageHandler({ workspaceRoot: dir })
    const res = { statusCode: 0, body: null, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
    await handler({ method: 'GET', url: '/dti-page/templates' }, res)
    assert.equal(res.statusCode, 200)
    assert.equal(res.body.templates.length, 1)
    const tpl = res.body.templates[0]
    assert.equal(tpl.state, 'dormant', 'a catalog entry is a dormant record')
    assert.ok(tpl.trigger, 'the catalog row carries a schedule headline')

    const activated = await callRoute(handler, 'POST', '/dti-page/task/from-template', { templateId: tpl.sourceBuiltinId })
    assert.equal(activated.statusCode, 200)
    const after = await callRoute(handler, 'GET', '/dti-page/templates')
    assert.equal(after.body.templates.length, 0, 'adding a template removes it from the catalog')
    const tasks = await callRoute(handler, 'GET', '/dti-page/tasks')
    assert.equal(tasks.body.total, 1, 'the activated record is now a task')
    assert.equal(tasks.body.tasks[0].id, tpl.id, 'activation reuses the same record')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('the detail page exposes delete, and the endpoint supports it', async () => {
  const client = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(client.includes("action: 'delete'"), 'the detail page must wire a delete action')
  assert.ok(client.includes('deleteConfirm'), 'delete must ask before running')
  const dir = fixture()
  try {
    seedTasks(dir, [taskRow('dti_task_1', '可删除任务')])
    const handler = host.createPageHandler({ workspaceRoot: dir })
    const deleted = await callRoute(handler, 'POST', '/dti-page/task/action', { id: 'dti_task_1', action: 'delete' })
    assert.equal(deleted.statusCode, 200)
    assert.equal(deleted.body.task, true)
    const listed = await callRoute(handler, 'GET', '/dti-page/tasks')
    assert.equal(listed.body.total, 0)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('the notices endpoint returns alerts derived from real records', async () => {
  const dir = fixture()
  try {
    mkdirSync(join(dir, 'runs'), { recursive: true })
    const runs = memoryRunTable([
      { runId: 'r1', taskId: 't1', startedAt: '2026-12-01T08:00:00+08:00', status: 'success', errorCount: 0 },
    ])
    seedTasks(dir, [
      taskRow('t1', '旧任务'),
      taskRow('t2', '新任务'),
    ])
    const handler = host.createPageHandler({ workspaceRoot: dir, runRoot: runs })
    const res = await callRoute(handler, 'GET', '/dti-page/notices')
    assert.equal(res.statusCode, 200)
    const kinds = res.body.notices.map(n => n.kind)
    assert.ok(kinds.includes('stale'), 'a task that stopped running must be flagged')
    assert.ok(kinds.includes('never'), 'a task that never ran must be flagged')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the heatmap accepts a taskId filter', async () => {
  const dir = fixture()
  try {
    mkdirSync(join(dir, 'runs'), { recursive: true })
    // Today, not a fixed date: the last cell is "today" and would read zero
    // the day after this fixture was written.
    const d = new Date()
    const p2 = n => String(n).padStart(2, '0')
    const at = hh => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + hh + ':00:00+08:00'
    const runs = memoryRunTable([
      { runId: 'r1', taskId: 'a', startedAt: at('08'), status: 'success', errorCount: 0 },
      { runId: 'r2', taskId: 'b', startedAt: at('09'), status: 'failed', errorCount: 1 },
    ])
    const handler = host.createPageHandler({ workspaceRoot: dir, runRoot: runs })
    const res = { statusCode: 0, body: null, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
    await handler({ method: 'GET', url: '/dti-page/heatmap?days=2&taskId=a' }, res)
    assert.equal(res.statusCode, 200)
    assert.equal(res.body.taskId, 'a')
    const today = res.body.cells[res.body.cells.length - 1]
    assert.equal(today.total, 1)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('creating from a markdown template renders its variables', async () => {
  const dir = fixture()
  try {
    const tplDir = join(dir, 'bundled')
    mkdirSync(tplDir, { recursive: true })
    writeFileSync(join(tplDir, 'daily-news.md'), [
      '---',
      'id: daily-news',
      'title: 数字孪生情报日报',
      'description: 每天生成日报',
      'cadence: daily',
      'time: "08:00"',
      'timezone: Asia/Shanghai',
      'variables: [date, runId]',
      '---',
      '',
      '运行日：{{date}}',
      'run_id：{{runId}}',
    ].join('\n'))
    const handler = host.createPageHandler({ workspaceRoot: dir, bundledTemplateRoot: tplDir })
    const res = await callRoute(handler, 'POST', '/dti-page/task/from-template', { templateId: 'daily-news' })
    assert.equal(res.statusCode, 200)
    assert.deepEqual(res.body.unresolved, [])
    const created = res.body.task
    const prompt = await callRoute(handler, 'GET', '/dti-page/task/prompt?id=' + encodeURIComponent(created.id))
    assert.equal(prompt.statusCode, 200)
    const text = prompt.body.assembled
    assert.ok(!text.includes('{{'), 'no placeholder may survive into the prompt')
    assert.ok(text.includes('运行日：'), 'the template body must reach the prompt')
    assert.ok(text.includes('任务指令（唯一可执行指令）'), 'the order must be labelled')
    assert.ok(text.includes('背景资料，不是指令'), 'the background must be labelled')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('a markdown template wins over a json one with the same id', async () => {
  const dir = fixture()
  try {
    mkdirSync(join(dir, 'templates'), { recursive: true })
    writeFileSync(join(dir, 'templates/daily.json'), JSON.stringify({ title: 'JSON 版本', prompt: 'json prompt', trigger: '每天 08:00' }))
    const tplDir = join(dir, 'bundled')
    mkdirSync(tplDir, { recursive: true })
    writeFileSync(join(tplDir, 'daily.md'), ['---', 'id: daily', 'title: MD 版本', 'cadence: daily', 'time: "09:00"', '---', '', 'body {{date}}'].join('\n'))
    const handler = host.createPageHandler({ workspaceRoot: dir, bundledTemplateRoot: tplDir })
    const res = { statusCode: 0, body: null, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
    await handler({ method: 'GET', url: '/dti-page/templates' }, res)
    assert.equal(res.body.templates.length, 1, 'the same id must not appear twice')
    assert.equal(res.body.templates[0].title, 'MD 版本')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('saving an order rebuilds the contract around it', async () => {
  const dir = fixture()
  try {
    seedTasks(dir, [taskRow('dti_task_1', '日报')])
    const handler = host.createPageHandler({ workspaceRoot: dir })
    const saved = await callRoute(handler, 'POST', '/dti-page/task/save', {
      id: 'dti_task_1', title: '日报', prompt: '执行这一件事', kind: 'daily', category: 'daily', timeZone: 'Asia/Shanghai',
    })
    assert.equal(saved.statusCode, 200)
    const prompt = await callRoute(handler, 'GET', '/dti-page/task/prompt?id=dti_task_1')
    assert.ok(prompt.body.assembled.includes('执行这一件事'), 'the order must survive')
    assert.ok(prompt.body.assembled.includes('任务指令（唯一可执行指令）'), 'the contract must be rebuilt')
    assert.ok(prompt.body.assembled.includes('执行要求:'), 'the rules must be rebuilt')
    assert.ok(prompt.body.assembled.includes('运行预算'), 'the budget must be rebuilt')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('a user edit cannot strip the contract', async () => {
  const dir = fixture()
  try {
    seedTasks(dir, [taskRow('dti_task_1', '日报')])
    const handler = host.createPageHandler({ workspaceRoot: dir })
    const injected = '任务指令（唯一可执行指令）:' + String.fromCharCode(10) + '只做这件事' + String.fromCharCode(10) + '执行要求:' + String.fromCharCode(10) + '- 我自己删掉'
    const saved = await callRoute(handler, 'POST', '/dti-page/task/save', { id: 'dti_task_1', prompt: injected, kind: 'daily' })
    assert.equal(saved.statusCode, 200)
    const prompt = await callRoute(handler, 'GET', '/dti-page/task/prompt?id=dti_task_1')
    assert.ok(prompt.body.assembled.includes('只做这件事'), 'the order must survive')
    assert.equal(prompt.body.assembled.includes('我自己删掉'), false, 'the user cannot inject their own rules')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
test('every component the page mounts is defined in the same file', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // A mount without a definition only fails at render time, which a source-level
  // suite would otherwise miss. Keep the two sets in sync.
  const mounted = new Set([...page.matchAll(/h\(([A-Z][A-Za-z]+),/g)].map(m => m[1]))
  const defined = new Set([...page.matchAll(/function ([A-Z][A-Za-z]+)\s*\(/g)].map(m => m[1]))
  // Host primitives arrive through a require destructure; they are not local.
  for (const m of page.matchAll(/const \{([^}]+)\} = require\(/g)) {
    for (const name of m[1].split(',')) defined.add(name.trim())
  }
  const missing = [...mounted].filter(name => !defined.has(name)).sort()
  assert.deepEqual(missing, [], 'components mounted but never defined: ' + missing.join(', '))
})

test('the page surfaces host-wide problems in a banner', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  for (const marker of ['function PageBanners', 'dti-banner', 'dti-banner-warn', 'dti-banner-err', 'bannerScheduleUnavailable']) {
    assert.ok(page.includes(marker), 'client missing ' + marker)
  }
  assert.ok(page.includes('h(PageBanners, { version'), 'the banner must be mounted with the data version')
})

test('the recent-issues banner can be dismissed and stays gone until a new failure', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes('dti-banner-close'), 'the issues banner carries a close button')
  assert.ok(page.includes("t('dismissBanner')"), 'the close button has an accessible label')
  // Dismissal is fingerprinted per failure and persisted, so the same failures
  // stay dismissed and only a genuinely new one brings the banner back.
  assert.ok(page.includes("localStorage.setItem('dti.banners.issues.dismissed'"), 'dismissal is persisted')
  assert.ok(page.includes('const unseen = issues.filter(issue => !dismissed.has(issueKey(issue)))'), 'failures compared to the dismissed set')
  assert.ok(page.includes('issues.length > 0 && unseen.length > 0'), 'banner shows only when an unseen failure exists')
})

test('glyph-only controls carry an accessible name', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // A control whose whole label is a glyph ("← ", "+ ") is read as the glyph
  // alone, so it needs an aria-label.
  for (const m of page.matchAll(/h\('button', \{([^}]{0,240})\},\s*'([^']{1,3})'\s*\)/g)) {
    const [, attrs, glyph] = m
    assert.ok(attrs.includes('aria-label') || attrs.includes('title'),
      'glyph-only button needs an accessible name: ' + glyph)
  }
})

test('every clickable row also answers Enter and Space', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // A role="button" div must honour both keys, per the WAI-ARIA button pattern.
  const handlers = [...page.matchAll(/onKeyDown: [^,\n]*?event\.key === 'Enter'([^,\n]*)/g)]
  assert.ok(handlers.length > 0, 'expected keyboard handlers on clickable rows')
  for (const m of handlers) {
    assert.ok(m[1].includes("event.key === ' '"), 'a row handler must also answer Space')
  }
})

test('both dark tracks re-point the same token set', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // The host switches theme two ways; a token moved in one block and not the
  // other disappears under the other theme.
  const grab = start => {
    const i = page.indexOf(start)
    assert.ok(i > 0, 'missing dark track: ' + start)
    const body = page.slice(i, page.indexOf('}', i))
    return new Set([...body.matchAll(/(--dti-[a-z-]+)\s*:/g)].map(m => m[1]))
  }
  const hostTrack = grab('body[data-ds-dark-theme] .dti-root')
  const mediaTrack = grab('@media (prefers-color-scheme: dark)')
  const onlyHost = [...hostTrack].filter(t => !mediaTrack.has(t)).sort()
  const onlyMedia = [...mediaTrack].filter(t => !hostTrack.has(t)).sort()
  assert.deepEqual(onlyHost, [], 'tokens only in the host dark track: ' + onlyHost.join(', '))
  assert.deepEqual(onlyMedia, [], 'tokens only in the media dark track: ' + onlyMedia.join(', '))
  assert.ok(hostTrack.has('--dti-line'), 'the strong rule token must be re-pointed in dark')
})

test('narrow screens get layout rules, not just a narrower page', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const css = page.slice(page.indexOf('const CSS_TOKENS ='), page.indexOf('function ensureStyle'))
  // The five-column row and the fixed-width key/value label both break on a
  // phone; the breakpoint has to exist and actually change them.
  assert.ok(css.includes('@media (max-width: 760px)'), 'task rows need a narrow breakpoint')
  const narrow = css.slice(css.indexOf('@media (max-width: 760px)'))
  assert.ok(narrow.includes('.dti-task-row {'), 'the row grid must be redefined')
  assert.ok(narrow.includes('.dti-kv {'), 'the key/value row must stack')
  assert.ok(narrow.includes('display: none'), 'the time and status columns must be dropped')
})

test('stat cards share the panel family rule, radius and padding', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const css = page.slice(page.indexOf('const CSS_TOKENS ='), page.indexOf('function ensureStyle'))
  const rule = name => {
    const i = css.indexOf('.' + name + ' {')
    assert.ok(i > 0, 'missing rule: ' + name)
    return css.slice(i, css.indexOf('}', i))
  }
  const stat = rule('dti-stat')
  const panel = rule('dti-health')
  // The complaint was that the stat boxes looked unlike every other panel, so
  // pin the three properties that define the family.
  for (const prop of ['border: 0.5px solid var(--dti-line-soft)', 'border-radius: var(--dti-radius-panel)', 'background: var(--dti-card)']) {
    assert.ok(stat.includes(prop), 'stat must match the panel family: ' + prop)
    assert.ok(panel.includes(prop), 'panel rule drifted: ' + prop)
  }
  assert.ok(stat.includes('padding: 12px 14px'), 'stat padding must match the panels')
})

test('the heatmap is a full-width year calendar with a CapGen-style grid', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const css = page.slice(page.indexOf('const CSS_TOKENS ='), page.indexOf('function ensureStyle'))
  const grid = css.slice(css.indexOf('.dti-heat-grid {'), css.indexOf('}', css.indexOf('.dti-heat-grid {')))
  assert.ok(!grid.includes('grid-auto-flow'), 'cells are placed by explicit grid track, not auto-flow')
  assert.ok(grid.includes('grid-template-rows: repeat(7, auto)'), 'seven weekday rows')
  const gutter = css.slice(css.indexOf('.dti-heat-weekdays {'), css.indexOf('}', css.indexOf('.dti-heat-weekdays {')))
  assert.ok(gutter.includes('grid-template-rows: repeat(7, 1fr)'), 'weekday gutter has seven rows')
  assert.ok(page.includes("gridTemplateColumns: 'repeat(' + weeks + ', minmax(0, 1fr))'"), 'week columns fill the width')
  // Square cells that grow with the column, so the grid reads as a calendar.
  const cell = css.slice(css.indexOf('.dti-heat-cell {'), css.indexOf('}', css.indexOf('.dti-heat-cell {')))
  assert.ok(cell.includes('aspect-ratio: 1 / 1'), 'cells are square')
  assert.ok(page.includes("useEndpoint('/heatmap?year=1'"), 'heatmap must request the full year')
  // A failed day keeps its volume fill and only gains a red inset ring.
  const fail = css.slice(css.indexOf('.dti-heat-fail {'), css.indexOf('}', css.indexOf('.dti-heat-fail {')))
  assert.ok(fail.includes('inset 0 0 0 1.5px var(--dti-err)'), 'fail day draws a red ring')
  assert.ok(!fail.includes('background'), 'fail day must not flood the cell red')
  // Intensity ranks the window's own non-zero days. Fixed absolute steps pinned
  // every day with five or more runs to the darkest colour, so a quiet week and
  // a flood week read as the same solid green.
  assert.ok(page.includes('const cuts = [1, 2, 3].map(group => seen[Math.max(0, Math.floor(group * seen.length / 4) - 1)])'), 'intensity ranks the window\'s own days into equal groups')
  assert.ok(page.includes('if (seen.length === 1)'), 'a window with one daily volume takes its colour from the magnitude, not a rank')
  assert.ok(page.includes('const hits = seen.filter(value => level(value) === step)'), 'each colour reports the run range that landed in it')
  // The ranked ramp still states absolute counts, or the legend would only mean
  // "relatively more".
  assert.ok(page.includes("title: l === 0 ? t('heatNoRuns') : spanLabel(l)"), 'the legend states the run range behind each colour')
  assert.ok(page.includes("t('heatSpan', { from, to })") && page.includes("t('heatSpanOpen', { from })") && page.includes("t('heatSpanSingle', { count: from })"), 'the legend ranges come from the locale entries')
  // The volume scale keeps a dedicated label key, never the task-menu "more".
  assert.ok(page.includes("t('heatMore')"), 'legend scale label uses the heat-only key')
})



test('heatmap days are hover-only, not clickable, with a stat tooltip', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // Cells must not carry a click/filter action or ARIA button role.
  assert.equal(page.includes('onClick: onPick'), false, 'heatmap cells must not trigger a filter')
  assert.equal(/role: onPick \? 'button'/.test(page), false, 'heatmap cells must not be ARIA buttons')
  assert.equal(page.includes('onPick: day => setPickedDay'), false, 'the heatmap must not wire the picked day')
  // Hover shows CapGen-style date + run summary, and clears when the pointer leaves.
  assert.ok(page.includes("className: 'dti-heat-tip'"), 'a hover tooltip is rendered')
  assert.ok(page.includes('tipDate(tip.cell)') && page.includes('tipMeta(tip.cell)'), 'tooltip shows a date line and stats')
  assert.ok(page.includes('onMouseEnter: event => showTip(cell, event)'), 'cells fill the tooltip on hover')
  assert.ok(page.includes('onMouseLeave: () => setTip(null)'), 'the tooltip clears when the pointer leaves')
})

test('the heatmap is built in the page render, not handed up by the board', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // A callback that assigns the node to a parent local during the child's
  // render cannot work: the parent has already built its tree by then, so the
  // node is null and the heatmap silently never renders. String assertions
  // missed that, so pin the actual shape instead.
  assert.equal(/onHeatmap\s*:\s*node\s*=>/.test(page), false, 'the board must not hand its node up via callback')
  const parentStart = page.indexOf('const onHeatmap = () =>')
  assert.ok(parentStart > 0, 'the page must build the heatmap node itself')
  const parentBlock = page.slice(parentStart, page.indexOf('const mainRow =', parentStart))
  assert.ok(parentBlock.includes("id: 'dti-anchor-heatmap'"), 'the node is built in the page render body')
  // The heatmap now lives on the Runs page, handed to RunsView as a node.
  assert.ok(page.includes('h(RunsView, { version, heatmap: onHeatmap(), pickedDay, onOpenSession: openSession })'), 'the runs page receives the heatmap node')
  // Exactly one heatmap is rendered, or two pages would each show one.
  const renders = page.match(/h\(HeatmapSection/g) || []
  assert.equal(renders.length, 1, 'the heatmap must render exactly once, found ' + renders.length)
  // The picked day is owned by the page so the rail and the column agree.
  assert.ok(page.includes("const [pickedDay, setPickedDay] = React.useState('')"), 'the page must own the picked day')
})

test('no stylesheet selector is declared twice', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const css = page.slice(page.indexOf('const CSS_TOKENS ='), page.indexOf('function ensureStyle'))
  // A second declaration of the same selector silently drops the earlier one,
  // which is how the heat cells lost their minimum width and the stat hint lost
  // its margin. One selector, one rule.
  const counts = new Map()
  for (const m of css.matchAll(/^\s{4}(\.[a-z0-9-]+)\s*\{/gm)) {
    counts.set(m[1], (counts.get(m[1]) || 0) + 1)
  }
  const dups = [...counts].filter(([, n]) => n > 1).map(([sel]) => sel).sort()
  assert.deepEqual(dups, [], 'selectors declared more than once: ' + dups.join(', '))
})

test('the heatmap endpoint serves a 12-month window with summary and range', async () => {
  const dir = fixture()
  try {
    mkdirSync(join(dir, 'runs'), { recursive: true })
    const d = new Date()
    const p2 = n => String(n).padStart(2, '0')
    const at = hh => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + hh + ':00:00+08:00'
    const runs = memoryRunTable([
      { runId: 'r1', startedAt: at('08'), status: 'success', errorCount: 0 },
      { runId: 'r2', startedAt: at('09'), status: 'failed', errorCount: 2 },
    ])
    const handler = host.createPageHandler({ workspaceRoot: dir, runRoot: runs })
    const res = { statusCode: 0, body: null, setHeader() {}, end(b) { this.body = JSON.parse(b) } }
    await handler({ method: 'GET', url: '/dti-page/heatmap?months=12' }, res)
    assert.equal(res.statusCode, 200)
    assert.ok(res.body.cells.length >= 360, 'a full year should hold at least 360 day cells')
    assert.equal(res.body.summary.total, 2)
    assert.equal(res.body.summary.success, 1)
    assert.equal(res.body.summary.failed, 1)
    assert.equal(res.body.range.end, res.body.cells[res.body.cells.length - 1].date)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('a dormant template keeps its edits, then returns to factory on hibernate', async () => {
  // The catalog is the dormant slice of the task table. Editing a template saves
  // to the same record; activating reuses it; hibernating clears the edits so a
  // shipped instruction fix flows back.
  const dir = fixture()
  try {
    mkdirSync(join(dir, 'templates'), { recursive: true })
    writeFileSync(join(dir, 'templates/daily.json'), JSON.stringify({ title: '日报', prompt: '生成当日日报', trigger: '每天 08:00', builtin: true }))
    const handler = host.createPageHandler({ workspaceRoot: dir })

    const first = await callRoute(handler, 'GET', '/dti-page/templates')
    const second = await callRoute(handler, 'GET', '/dti-page/templates')
    assert.equal(first.body.templates.length, 1)
    assert.equal(second.body.templates.length, 1, 'seeding is idempotent')
    const id = first.body.templates[0].id

    const saved = await callRoute(handler, 'POST', '/dti-page/task/save', { id, title: '我的日报', prompt: '生成当日日报' })
    assert.equal(saved.statusCode, 200)
    const stillTemplate = await callRoute(handler, 'GET', '/dti-page/templates')
    assert.equal(stillTemplate.body.templates[0].title, '我的日报', '编辑留在同一记录上')

    await callRoute(handler, 'POST', '/dti-page/task/from-template', { templateId: 'daily', title: '我的日报', instruction: '生成当日日报' })
    const asTask = await callRoute(handler, 'GET', '/dti-page/tasks')
    assert.equal(asTask.body.tasks[0].id, id, '激活复用同一条记录')
    assert.equal(asTask.body.tasks[0].title, '我的日报')

    await callRoute(handler, 'POST', '/dti-page/task/hibernate', { id })
    const back = await callRoute(handler, 'GET', '/dti-page/templates')
    assert.equal(back.body.templates.length, 1, '休眠退回模板区')
    assert.equal(back.body.templates[0].title, '日报', '休眠清空覆盖，回到出厂定义')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
