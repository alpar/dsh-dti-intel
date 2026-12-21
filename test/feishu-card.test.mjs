import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/**
 * One card component, two callers. The settings page's test push and an
 * unattended run used to describe the card separately, so a run that copied an
 * older script sent an older header while the page sent the current one. These
 * tests pin the component itself and the fact that both paths build the same
 * argument list.
 */
const { CARD_NOTE, cardMeta, deliveryArgs, deliveryCommandLine, stampText, triggerLabel, titleFromReport, taskTitle } =
  await import('../lib/automation/reports/feishu-card.js')
const { reportHeading, reportPeriodToken } = await import('../lib/automation/reports/report-contract.js')
const { buildRunPrompt } = await import('../lib/automation/roles/prompt-builder.js')
const { sendScriptPath } = await import('../lib/paths.js')

const DAILY = { cadence: 'daily', time: '08:00', timeZone: 'Asia/Shanghai' }

test('the card title is the report heading, verbatim', () => {
  const md = '## 📰 数字孪生日报 2026-12-10\n\n正文\n'
  assert.deepEqual(titleFromReport(md, '📰 兜底'), { title: '📰 数字孪生日报 2026-12-10', source: 'heading' })
})

test('an html h2 is a heading too, and frontmatter cannot hide it', () => {
  const html = '<h2>📰 研究简报 2026-W50</h2><p>x</p>'
  assert.equal(titleFromReport(html, '兜底').title, '📰 研究简报 2026-W50')
  const withFront = '---\ntitle: 内部\n---\n\n## 📰 政策日报 2026-12-11\n'
  assert.equal(titleFromReport(withFront, '兜底').title, '📰 政策日报 2026-12-11')
})

test('a body entry is never the card title', () => {
  assert.equal(reportHeading('正文\n\n### 1. 条目\n'), undefined)
  assert.deepEqual(titleFromReport('正文\n\n### 1. 条目\n', '📰 兜底'), { title: '📰 兜底', source: 'task' })
})

test('an over-long heading is cut to one card line', () => {
  const long = '很长的大标题'.repeat(40)
  const out = titleFromReport('## ' + long + '\n', '兜底')
  assert.ok(out.title.length <= 100, 'must fit the header: ' + out.title.length)
  assert.ok(out.title.endsWith('…'))
})

test('the schedule label is compact and human', () => {
  assert.equal(triggerLabel(DAILY), '每日 08:00')
  assert.equal(triggerLabel({ cadence: 'weekly', time: '09:00', weekdays: [3] }), '每周三 09:00')
  assert.equal(triggerLabel({ cadence: 'monthly', time: '10:00', dayOfMonth: 15 }), '每月 15 日 10:00')
  assert.equal(triggerLabel({ cadence: 'monthly', time: '10:00', dayOfMonth: 'last' }), '每月末 10:00')
  assert.equal(triggerLabel(undefined), '')
})

test('the stamp is the report file time in the task zone', () => {
  const at = new Date('2026-12-11T01:41:00Z')
  assert.equal(stampText(at, 'Asia/Shanghai'), '2026-12-11 09:41')
  assert.equal(stampText(at, 'UTC'), '2026-12-11 01:41')
  // An unusable zone must not throw: the card is more important than the zone.
  assert.match(stampText(at, 'Not/AZone'), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)
})

test('the subtitle is prefix + frequency + report time', () => {
  const meta = cardMeta({
    content: '## 📰 数字孪生日报 2026-12-11\n',
    reportName: '2026-12-11-digital-twin-intel.md',
    reportMtime: new Date('2026-12-11T01:41:00Z'),
    schedule: DAILY,
  })
  // Frequency before the stamp: "how often this arrives" then "when this one was
  // written". The stamp closes the line.
  assert.equal(meta.subtitle, 'DSH 自动生成 · 每日 08:00 · 2026-12-11 09:41')
  assert.equal(meta.title, '📰 数字孪生日报 2026-12-11')
  assert.equal(meta.titleSource, 'heading')
})

test('an explicit subtitle is used verbatim', () => {
  const meta = cardMeta({
    content: '## 📰 某日报 2026-12-11\n',
    reportMtime: new Date('2026-12-11T01:41:00Z'),
    schedule: DAILY,
    subtitleOverride: '自定义副标题',
  })
  assert.equal(meta.subtitle, '自定义副标题')
})

test('the default note names the product as it ships today', () => {
  const meta = cardMeta({ content: '## 📰 某日报 2026-12-11\n', reportMtime: new Date('2026-12-11T01:41:00Z') })
  assert.equal(meta.note, CARD_NOTE)
  // The plugin left the digital-twin niche long ago; a card for an arbitrary
  // topic must not resurrect the pre-rename product name in its footer.
  assert.ok(meta.note.includes('DTi 新闻情报站'), 'uses the current product name')
  assert.equal(meta.note.includes('数字孪生行业情报'), false, 'no stale pre-rename name')
})

test('a headingless report falls back to the task title with its period', () => {
  assert.equal(taskTitle('policy-daily-2026-W50.md', '政策情报'), '📰 政策情报 2026-W50')
  assert.equal(taskTitle('2026-12-deepdive.md', ''), '📰 DTi情报站 2026-12')
})

test('the period token reads both filename shapes and rejects backups', () => {
  assert.equal(reportPeriodToken('2026-12-11-digital-twin-intel.md'), '2026-12-11')
  assert.equal(reportPeriodToken('policy-daily-2026-W50.md'), '2026-W50')
  assert.equal(reportPeriodToken('2026-W02-research-brief.md'), '2026-W02')
  assert.equal(reportPeriodToken('2026-W02-research-brief.bak-20261207-0600.md'), undefined)
})

test('the delivery arguments carry the schedule facts, in one order', () => {
  const args = deliveryArgs({
    scriptPath: '/pkg/scripts/dsh_feishu_send.mjs',
    reportPath: '/w/reports/2026-12-11-policy-news.md',
    schedule: DAILY,
    chat: 'oc_1',
    dryRun: true,
  })
  assert.deepEqual(args, [
    '--report', '/w/reports/2026-12-11-policy-news.md',
    '--schedule', '每日 08:00',
    '--time-zone', 'Asia/Shanghai',
    '--chat', 'oc_1',
    '--dry-run',
  ])
  assert.deepEqual(deliveryArgs({ scriptPath: 'x', reportPath: 'r.md' }), ['--report', 'r.md'])
})

test('the delivery command quotes a path with spaces', () => {
  const line = deliveryCommandLine({
    scriptPath: '/Applications/DSH App/pkg/scripts/dsh_feishu_send.mjs',
    reportPath: '/w/reports/2026-12-11-policy-news.md',
    schedule: DAILY,
  })
  assert.equal(
    line,
    'node "/Applications/DSH App/pkg/scripts/dsh_feishu_send.mjs" --report /w/reports/2026-12-11-policy-news.md --schedule "每日 08:00" --time-zone Asia/Shanghai',
  )
})

test('the run prompt carries exactly the command the test push would run', () => {
  const schedule = { cadence: 'weekly', time: '09:00', weekdays: [1], timeZone: 'Asia/Shanghai' }
  const prompt = buildRunPrompt({
    id: 'builtin_dti-weekly-research',
    title: '[DTI] 数字孪生周度研究',
    instruction: '按模板产出周报。',
    category: 'weekly',
    runId: 'run-test',
    schedule,
    pushEnabled: true,
    feishuEnabled: true,
    now: Date.parse('2026-12-11T05:00:00Z'),
    timeZone: 'Asia/Shanghai',
  })
  const expected = deliveryCommandLine({
    scriptPath: sendScriptPath(),
    reportPath: 'reports/<报告文件名>.md',
    schedule,
  })
  assert.ok(prompt.includes(expected), 'prompt must name the one canonical entry:\n' + prompt)
  assert.ok(prompt.includes('禁止把脚本复制进 runs/'), 'and forbid stale copies')
})

test('no delivery command is offered when the push gate is off', () => {
  const base = {
    id: 'builtin_dti-daily-news',
    title: '[DTI] 数字孪生日报',
    instruction: '产出日报。',
    category: 'daily',
    schedule: DAILY,
    now: Date.parse('2026-12-11T05:00:00Z'),
    timeZone: 'Asia/Shanghai',
  }
  for (const off of [{ pushEnabled: false }, { feishuEnabled: false }]) {
    const prompt = buildRunPrompt({ ...base, ...off })
    assert.equal(prompt.includes('--report reports/<报告文件名>.md'), false, 'gated run must not carry a send command')
  }
})

test('the shipped script is the one the plugin names, and it wins over a workspace copy', async () => {
  const script = sendScriptPath()
  assert.ok(script.endsWith(join('scripts', 'dsh_feishu_send.mjs')), 'names the shipped script')
  assert.equal(existsSync(script), true, 'and it exists')

  const root = mkdtempSync(join(tmpdir(), 'dti-feishu-stale-'))
  try {
    mkdirSync(join(root, 'scripts'), { recursive: true })
    writeFileSync(join(root, 'scripts', 'dsh_feishu_send.mjs'), '// an older copy a run kept\n')
    const { findSendScript } = await import('../lib/plugin-page/service/feishu.js')
    assert.equal(findSendScript(root), script, 'a stale workspace copy must not win')
  } finally { rmSync(root, { recursive: true, force: true }) }
})
test('a task test push sends its own report, not the newest one', async () => {
  const { reportForTask } = await import('../lib/plugin-page/service/feishu.js')
  const rows = [
    { file: '2026-12-11-policy-news.md' },
    { file: '2026-12-11-digital-twin-intel.md' },
    { file: '2026-12-11-ai-news.md' },
  ]
  // Newest overall is the policy report; the daily task must still get its own.
  assert.deepEqual(reportForTask(rows, 'builtin_dti-daily-news'), { row: rows[1], matched: true })
  assert.deepEqual(reportForTask(rows, 'builtin_ai-news-push'), { row: rows[2], matched: true })
  // A task with no marker keeps the old behaviour, and says so.
  assert.deepEqual(reportForTask(rows, 'dti_custom_x'), { row: rows[0], matched: false })
  // A known family with no file of its own also degrades to newest.
  assert.deepEqual(reportForTask([{ file: '2026-12-11-policy-news.md' }], 'builtin_dti-health-daily'),
    { row: { file: '2026-12-11-policy-news.md' }, matched: false })
  assert.deepEqual(reportForTask([], 'builtin_dti-daily-news'), { row: undefined, matched: false })
})

test('every bundled template derives a unique report family from its output path', async () => {
  const { reportForTask, familyOfTemplateOutput, templateFamilyForTask } = await import('../lib/plugin-page/service/feishu.js')
  const { listMarkdownTemplates } = await import('../lib/plugin-page/server/templates.js')
  const { bundledTemplateDir } = await import('../lib/paths.js')
  const rows = listMarkdownTemplates(bundledTemplateDir())
  assert.equal(rows.length, 16)
  const families = []
  for (const row of rows) {
    const family = familyOfTemplateOutput(row.output)
    assert.ok(family, row.id + ' must derive a family from output ' + row.output)
    assert.equal(templateFamilyForTask('builtin_' + row.id), family)
    families.push(family)
  }
  assert.equal(new Set(families).size, 16, 'families must not collide across templates')

  for (const row of rows) {
    const family = familyOfTemplateOutput(row.output)
    const other = families.find(candidate => candidate !== family)
    const latestOther = { file: '2026-12-18-' + other + '.md' }
    const ownOlder = { file: '2026-12-17-' + family + '.md' }
    assert.deepEqual(
      reportForTask([latestOther, ownOlder], 'builtin_' + row.id),
      { row: ownOlder, matched: true },
      row.id + ' must pick its older own-family report instead of the newest report overall',
    )
  }
})

test('the three formerly markerless template tasks send their own family, never global newest', async () => {
  const { reportForTask } = await import('../lib/plugin-page/service/feishu.js')
  for (const [taskId, ownFile] of [
    ['builtin_dti-ai-news', '2026-12-17-ai-news.md'],
    ['builtin_dti-newspaper-daily', '2026-12-17-newspaper.md'],
    ['builtin_dti-story-daily', '2026-12-17-pictorial-bedtime-story.md'],
  ]) {
    const latestOther = { file: '2026-12-18-policy-news.md' }
    const own = { file: ownFile }
    assert.deepEqual(reportForTask([latestOther, own], taskId), { row: own, matched: true },
      taskId + ' must not fall back to the global newest report')
  }
})

test('the push gate states its verdict instead of asking the agent to check', async () => {
  const { PUSH_GATE_LINE } = await import('../lib/automation/roles/prompt-builder.js')
  const both = PUSH_GATE_LINE(true, true)
  // The old wording ("任务自身的开关仍须为开启") read as a task the agent had to
  // verify with tools it does not have; a run then fell back to "master switch
  // on + the instruction allows it" and said so in its report.
  assert.equal(both.includes('仍须为开启'), false, 'no homework: the plugin already resolved both switches')
  assert.match(both, /均已由插件核对/)
  assert.match(both, /无法再去读取|不需要也无法/)
  assert.match(PUSH_GATE_LINE(true, false), /任务开关=关闭/)
  assert.match(PUSH_GATE_LINE(false, true), /总开关=关闭/)
})
