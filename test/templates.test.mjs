import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { loadTemplates, renderTemplate, unresolvedVars } from '../lib/automation/tasks/template-engine.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const TEMPLATES = join(ROOT, 'templates')

test('loads every built-in domain template with required fields', async () => {
  const list = await loadTemplates(TEMPLATES)
  const ids = list.map(t => t.id).sort()
  assert.deepEqual(ids, [
    'dti-ai-news', 'dti-daily-news', 'dti-health-daily', 'dti-health-monthly', 'dti-health-weekly',
    'dti-monthly-deepdive', 'dti-newspaper-daily', 'dti-patent-daily', 'dti-policy-daily', 'dti-policy-monthly',
    'dti-policy-weekly', 'dti-story-daily', 'dti-tech-daily', 'dti-tech-monthly', 'dti-tech-weekly',
    'dti-tender-daily', 'dti-weekly-research',
  ])
  for (const t of list) {
    assert.ok(t.title, t.id + ' needs a title')
    assert.ok(t.cadence, t.id + ' needs a cadence')
    assert.equal('agentPreset' in t, false, 'templates must not carry a preset pointer')
    assert.ok(t.variables.length > 0, t.id + ' needs variables')
  }
})

test('each domain template declares its domain and maps to its own categories', async () => {
  const { categoriesForDomain } = await import('../lib/automation/reports/report-contract.js')
  const byId = Object.fromEntries((await loadTemplates(TEMPLATES)).map(t => [t.id, t]))
  assert.equal(byId['dti-policy-daily'].domain, 'policy')
  assert.equal(byId['dti-tech-daily'].domain, 'tech')
  assert.equal(byId['dti-health-daily'].domain, 'health')
  assert.equal(byId['dti-daily-news'].domain, '', 'digital-twin templates keep the default (empty) domain')
  assert.deepEqual(categoriesForDomain('policy').map(c => c.key), ['regulation', 'legislature', 'industrial-policy', 'local'])
  assert.deepEqual(categoriesForDomain('tech').map(c => c.key), ['ai', 'chip', 'software', 'device'])
  assert.deepEqual(categoriesForDomain('health').map(c => c.key), ['drug', 'medical-device', 'public-health', 'care'])
})

test('the page catalog keys every template by its task category, not a display label', async () => {
  const { listMarkdownTemplates, taskCategoryKey } = await import('../lib/plugin-page/server/templates.js')
  const rows = listMarkdownTemplates(join(ROOT, 'lib/automation/templates'))
  assert.equal(rows.length, 17)
  // A Chinese label ("日报") in `category` is not a task-category key: the task
  // model's whitelist rejects it and falls back to 'research', which painted a
  // whole family of templates in one colour.
  for (const row of rows) {
    // pictorial is the bedtime-story template's explicit category: stories are
    // picture cards, and the key is in the task whitelist.
    assert.ok(['daily', 'weekly', 'monthly', 'newspaper', 'research', 'pictorial', 'monitor'].includes(row.category),
      row.id + ' must carry a category key, got ' + JSON.stringify(row.category))
  }
  // Category and cadence describe different things and may legitimately differ:
  // category says what the report IS (its title period and colour), cadence says
  // when it runs. A "run every workday" schedule is `weekly` with
  // weekdays [1..5] — `weekdays` is only read for weekly, so a daily cadence
  // cannot express it. dti-ai-news is the reviewed case: daily report, workday
  // schedule.
  const workdayWeekly = rows.filter(row => row.cadence === 'weekly' && row.category === 'daily')
  assert.ok(workdayWeekly.every(row => row.id === 'dti-ai-news'),
    'only the reviewed workday-scheduled daily may differ: ' + workdayWeekly.map(row => row.id).join(', '))
  assert.equal(taskCategoryKey('日报', 'weekly'), 'weekly', 'a display label falls back to the cadence')
  assert.equal(taskCategoryKey('research', 'weekly'), 'research', 'an explicit key wins over the cadence')
  assert.equal(taskCategoryKey(undefined, undefined), 'daily')
})

test('tender and patent monitors ship as separate, concise templates', async () => {
  const list = await loadTemplates(TEMPLATES)
  const byId = Object.fromEntries(list.map(t => [t.id, t]))
  const tender = byId['dti-tender-daily']
  const patent = byId['dti-patent-daily']
  assert.ok(tender, 'the tender monitor template must ship')
  assert.ok(patent, 'the patent monitor template must ship')
  assert.equal(byId['dti-tender-patent-daily'], undefined, 'tender and patent are monitored as separate tasks')
  for (const t of [tender, patent]) {
    assert.equal(t.category, 'monitor', 'a watch list is a monitor task, not a daily news digest')
    assert.equal(t.cadence, 'weekly')
    assert.equal(t.time, '05:30')
    assert.equal(t.timezone, 'Asia/Shanghai')
    assert.deepEqual(t.variables, ['date'])
    // The order stays as short as the news templates; source calls, fields,
    // dedupe and degradation live in the assembled prompt, not here.
    assert.ok(t.instruction.length >= 150, t.id + ' order too thin: ' + t.instruction.length)
    assert.ok(t.instruction.length <= 300, t.id + ' order too long: ' + t.instruction.length)
    for (const term of ['数字孪生', '物理AI', '虚拟训练场', 'sim-to-real 模拟仿真']) {
      assert.ok(t.instruction.includes(term), 'scope must name ' + term)
    }
    assert.equal(t.instruction.includes('dti_source_call'), false, 'tool syntax belongs to prompt assembly')
    assert.equal(t.instruction.includes('tender-cn'), false, 'source ids belong to prompt assembly')
    assert.equal(t.instruction.includes('web_search'), false, 'fallback rules belong to prompt assembly')
    assert.deepEqual(unresolvedVars(renderTemplate(t, { date: '2026-12-21' })), [])
  }
  assert.equal(tender.title, '招投标与中标监测', 'monitor titles do not carry the 日报 suffix')
  assert.equal(patent.title, '专利监测', 'monitor titles do not carry the 日报 suffix')
  assert.equal(tender.output, 'reports/{{date}}-tender-monitor.md')
  assert.equal(patent.output, 'reports/{{date}}-patent-monitor.md')
  assert.ok(tender.instruction.includes('招投标') && tender.instruction.includes('中标'))
  assert.equal(tender.instruction.includes('专利'), false, 'the tender monitor is not a patent task')
  assert.ok(patent.instruction.includes('专利'))
  assert.equal(patent.instruction.includes('招投标'), false, 'the patent monitor is not a tender task')
  assert.ok(tender.body.includes('7 天'), 'the body carries the collection window')
  assert.ok(patent.body.includes('公开日'), 'patent publication date is addressed')
  const { listMarkdownTemplates } = await import('../lib/plugin-page/server/templates.js')
  const rows = listMarkdownTemplates(TEMPLATES)
  for (const [id, weekday] of [['dti-tender-daily', 2], ['dti-patent-daily', 1]]) {
    const row = rows.find(r => r.id === id)
    const dayName = ['', '一', '二', '三', '四', '五', '六', '日'][weekday]
    assert.equal(row.trigger, '每周' + dayName + ' 05:30')
    assert.equal(row.timing.kind, 'weekly')
    assert.equal(row.timing.weekly.time, '05:30:00')
    assert.deepEqual(row.timing.weekly.weekdays, [weekday])
  }
})

test('the template body carries only the scaffolding the runner cannot infer', async () => {
  const list = await loadTemplates(TEMPLATES)
  const daily = list.find(t => t.id === 'dti-daily-news')
  const body = renderTemplate(daily, { date: '2026-12-03', runId: '2026-12-03-0800', workspaceRoot: '/tmp/pipeline' })
  // The body names only the collection window. Wave plans, role names, data
  // discipline and the unattended policy belong to the preset and
  // prompt-builder; repeating them here doubled the prompt and drifted. The
  // deliverable path has its own field (`output`), rendered once.
  assert.ok(body.includes('24 小时'), 'the collection window is stated')
  const outputPath = renderTemplate({ ...daily, body: daily.output }, { date: '2026-12-03', runId: '2026-12-03-0800', workspaceRoot: '/tmp/pipeline' })
  assert.ok(outputPath.includes('reports/2026-12-03-digital-twin-intel.md'), 'the deliverable path is rendered from output')
  for (const duplicate of ['collector-cn', 'verifier', 'daily-writer', '禁止编造', '不直接检索']) {
    assert.equal(body.includes(duplicate), false, 'the body must not repeat the runner: ' + duplicate)
  }
  assert.deepEqual(unresolvedVars(body), [])
})

test('a JSON template carries the same fields as a markdown one', async () => {
  const { listTemplates, describeCadence } = await import('../lib/plugin-page/server/templates.js')
  const dir = join(tmpdir(), 'dti-json-tpl-' + process.pid)
  mkdirSync(dir, { recursive: true })
  try {
    writeFileSync(join(dir, 'my.json'), JSON.stringify({
      title: '测试模板', prompt: '只做测试。', summary: '简介',
      cadence: 'monthly', time: '10:00', dayOfMonth: 15,
      output: 'reports/{{month}}-test.md', version: 3,
    }))
    const rows = listTemplates(dir)
    assert.equal(rows.length, 1)
    // Both formats feed the same row shape; a field only one format populated
    // silently vanished from the other.
    assert.equal(rows[0].output, 'reports/{{month}}-test.md', 'JSON templates carry the deliverable path')
    assert.equal(rows[0].version, 3, 'JSON templates carry their revision')
    assert.equal(rows[0].dayOfMonth, 15, 'JSON templates carry the monthly day')
  } finally { rmSync(dir, { recursive: true }) }

  // The schedule line must state the declared day, not a hardcoded 1st.
  assert.equal(describeCadence({ cadence: 'monthly', time: '10:00', dayOfMonth: 15 }), '每月 15 日 10:00')
  assert.equal(describeCadence({ cadence: 'monthly', time: '10:00', dayOfMonth: 'last' }), '每月月末 10:00')
  assert.equal(describeCadence({ cadence: 'monthly', time: '10:00' }), '每月 1 日 10:00')
})

test('template copy stays in the digital-twin domain', async () => {
  const list = await loadTemplates(TEMPLATES)
  const copy = readdirSync(TEMPLATES)
    .filter(name => name.endsWith('.md'))
    .map(name => readFileSync(join(TEMPLATES, name), 'utf8'))
    .join('\n')
  for (const term of ['自选股', '个股', '标的', '指数与板块', '外盘与汇率', '公告原文', '行情']) {
    assert.equal(copy.includes(term), false, 'stock-research term leaked into template copy: ' + term)
  }
  assert.ok(copy.includes('数字孪生'), 'template copy must keep the DTI domain')
})

test('builtin templates are agent-driven and declare no runner wave plan', async () => {
  const list = await loadTemplates(TEMPLATES)
  for (const t of list) {
    // Collaboration is driven by the main agent through the preset subagent
    // tools, so a template must not carry a runner wave plan.
    assert.deepEqual(t.roles, [], t.id + ' must not declare a runner wave plan')
  }
})
