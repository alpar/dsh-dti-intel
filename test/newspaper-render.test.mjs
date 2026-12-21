import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { NEWSPAPER_HTML_STYLE, parseNewspaper, renderNewspaperHtml } from '../lib/plugin-page/server/report-newspaper.js'
import { renderReportHtml, reportCategory } from '../lib/plugin-page/server/reports.js'

const SAMPLE = [
  '## 📰 每日新闻报纸 2026-12-12',
  '> 2026-12-12 · 第 001 期 · 私人订阅版',
  '',
  '## 今日头条',
  '### 1. 🤖 某模型发布新版本',
  '这是一条正文。',
  '> 来源：[官方博客](https://example.com/a)（2026-12-11）',
  '',
  '## 开源世界',
  '### 2. 🌍 某开源工具更新',
  '- 要点一',
  '- 要点二',
  '> 来源：[GitHub](https://example.com/b)：更新日志',
  '',
  '## 信息缺口与明日关注',
  '本轮缺一块硬证据。',
  '明日优先补一手来源。',
].join('\n')

test('the newspaper golden stays byte-identical', () => {
  const markdown = [
    '## 📰 每日新闻报纸 2026-12-12',
    '> 2026-12-12 · 第 001 期 · 私人订阅版',
    '',
    '## 今日头条',
    '### 1. 🤖 某模型发布新版本',
    '这是一条正文，含 **关键数字** 与 [官方博客](https://example.com/a)（2026-12-11）。',
    '> 来源：[官方博客](https://example.com/a)（2026-12-11）',
    '',
    '## 信息缺口与明日关注',
    '本轮缺一块硬证据。',
  ].join('\n')
  const html = renderNewspaperHtml({ markdown, title: 'T', date: '2026-12-12', issue: '007' })
  assert.equal(
    createHash('sha256').update(html).digest('hex'),
    'df1fa1df4f46221fb75974d978cc797f9a750f16b560dc65ba2ccc965b1536af',
  )
})

test('parses a newspaper report into masthead, columns and sourced stories', () => {
  const doc = parseNewspaper(SAMPLE)
  assert.equal(doc.title, '📰 每日新闻报纸 2026-12-12')
  assert.equal(doc.meta, '2026-12-12 · 第 001 期 · 私人订阅版')
  assert.equal(doc.sections.length, 3)
  assert.deepEqual(doc.sections[2].body, ['本轮缺一块硬证据。', '明日优先补一手来源。'], 'section prose survives even without a numbered item')
  assert.equal(doc.sections[0].name, '今日头条')
  assert.equal(doc.sections[0].articles[0].title, '🤖 某模型发布新版本', 'the item number is dropped, the category emoji stays')
  assert.deepEqual(doc.sections[1].articles[0].bullets, ['要点一', '要点二'])
  assert.ok(doc.sections[0].articles[0].cites[0].includes('example.com/a'))
})

test('renders a front page with named columns and clickable sources', () => {
  const html = renderNewspaperHtml({ markdown: SAMPLE })
  assert.ok(html.includes('<article class="paper">'))
  assert.ok(html.includes('<section class="paper-col"><h2>今日头条</h2>'), 'columns are real sections')
  assert.ok(html.includes('<h3>🤖 某模型发布新版本</h3>'))
  assert.ok(html.includes('class="cite"'))
  assert.ok(html.includes('href="https://example.com/a" target="_blank"'))
  assert.ok(html.includes('<li>要点一</li>'))
  assert.ok(html.includes('<p class="section-note">本轮缺一块硬证据。</p>'))
  assert.equal(html.includes('<table'), false)
})

test('escapes markup instead of emitting it into the newspaper', () => {
  const html = renderNewspaperHtml({ markdown: '## 报纸\n### 1. <script>alert(1)</script>\n正文' })
  assert.ok(html.includes('&lt;script&gt;'))
  assert.equal(html.includes('<script>'), false)
})

test('dangerous link schemes never become href while https links remain clickable', () => {
  const markdown = [
    '## 📰 安全测试 2026-12-17',
    '### 1. 🏭 条目',
    '[脚本](javascript:alert) [数据](data:text/html;base64,PHNjcmlwdD4=) [旧脚本](vbscript:msgbox)',
    '[正常来源](https://example.com/safe)',
  ].join('\n')
  const html = renderNewspaperHtml({ markdown })
  for (const scheme of ['javascript:', 'data:', 'vbscript:']) {
    assert.equal(html.includes('href="' + scheme), false, `${scheme} must not become an href`)
  }
  assert.ok(html.includes('href="https://example.com/safe"'), 'a normal https source stays clickable')
})

test('escapes HTML in the masthead title and edition line', () => {
  const markdown = [
    '## 📰 行业情报 <img src=x onerror=alert(1)> 2026-12-17',
    '> 2026-12-17 · <script>alert(1)</script>',
    '',
    '### 1. 🏭 条目',
    '正文',
  ].join('\n')
  const html = renderNewspaperHtml({ markdown })
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'))
  assert.equal(html.includes('<img'), false)
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'))
  assert.equal(html.includes('<script>'), false)

  const counted = renderNewspaperHtml({ markdown, issue: '012' })
  assert.equal(counted.includes('<script>'), false)
  assert.ok(counted.includes('&lt;script&gt;'))
})

test('a quote in a column without stories renders as a quote, not a literal ">"', () => {
  // A trailing 信息缺口 section has prose but no numbered items, so its 旁注
  // lines land in section.body instead of a story's cite line. The marker that
  // carried them used to reach the renderer as a literal ">" and be escaped to
  // "&gt;", printing an angle bracket at the end of the page.
  const markdown = [
    '## 📰 数字孪生日报 2026-12-18',
    '> 2026-12-18 · 第 001 期 · 私人订阅版',
    '### 1. 🏭 条目',
    '正文。',
    '',
    '## 信息缺口与明日关注',
    '八处没闭合。',
    '> 旁注：窗口口径为 2026-12-15 至 2026-12-18。',
  ].join('\n')
  const html = renderNewspaperHtml({ markdown })
  // Same markup and class as a sourced 旁注 inside a story, so the trailing
  // column's note does not stand out with a different look.
  assert.ok(html.includes('<p class="cite">旁注：窗口口径为 2026-12-15 至 2026-12-18。</p>'))
  assert.equal(html.includes('&gt; 旁注'), false, 'the quote marker must not print as an escaped angle bracket')
  assert.ok(html.includes('<p class="section-note">八处没闭合。</p>'), 'ordinary section prose is unaffected')
})

test('a flat daily list is grouped into front-page columns by category emoji', () => {
  const flat = [
    '## 📰 数字孪生日报 2026-12-12',
    '> 2026-12-12 · 第 001 期 · 私人订阅版',
    '### 1. 🏭 数字孪生条目',
    '正文一。',
    '### 2. 🤖 物理 AI 条目',
    '正文二。',
    '### 3. 🌍 世界模型条目',
    '正文三。',
    '### 4. 🔗 跨主题条目',
    '正文四。',
  ].join('\n')
  const doc = parseNewspaper(flat)
  assert.deepEqual(doc.sections.map(section => section.name), ['今日头条', '人工智能', '开源世界', '深度阅读'])
  assert.equal(doc.sections[0].articles[0].title, '🏭 数字孪生条目')
  assert.equal(doc.sections[3].articles[0].title, '🔗 跨主题条目')
})

test('other domains keep their own category columns instead of one dump column', () => {
  const flat = [
    '## 📰 政策情报日报 2026-W50',
    '> 2026-W50 · 第 001 期 · 私人订阅版',
    '### 1. 📋 监管条目',
    '正文。',
    '### 2. ⚖️ 立法条目',
    '正文。',
    '### 3. 🏛️ 产业政策条目',
    '正文。',
  ].join('\n')
  const doc = parseNewspaper(flat)
  assert.deepEqual(doc.sections.map(section => section.name), ['监管动态', '立法司法', '产业政策'])

  const health = parseNewspaper('## 📰 医疗日报\n### 1. 💊 新药\n正文。\n### 2. 🩺 器械\n正文。')
  assert.deepEqual(health.sections.map(section => section.name), ['新药研发', '医疗器械'])
})

test('columns flow instead of using a grid that stretches short sections', () => {
  assert.ok(NEWSPAPER_HTML_STYLE.includes('columns:3 300px'), 'columns must balance the stories')
  assert.ok(NEWSPAPER_HTML_STYLE.includes('break-inside:avoid'), 'a story must not split across columns')
  assert.equal(NEWSPAPER_HTML_STYLE.includes('grid-template-columns'), false, 'a grid row leaves blank space under short sections')
})

test('every report category opens as a newspaper front page', () => {
  const newspaper = renderReportHtml({ markdown: SAMPLE, layout: 'newspaper' })
  assert.ok(newspaper.includes('<article class="paper">'))
  // renderReportHtml has one production output path now: the front page.
  const daily = renderReportHtml({ markdown: SAMPLE, layout: 'daily' })
  assert.ok(daily.includes('<article class="paper">'))
  assert.equal(daily.includes('<article class="report">'), false)
  assert.equal(reportCategory('2026-12-12-newspaper.md'), 'newspaper')
  assert.equal(reportCategory('2026-12-12-digital-twin-intel.md'), 'daily')
})

// --- Issue numbers -----------------------------------------------------------
// The edition line's 第 N 期 is a publication count, not a date. It is counted
// from the reports a task already published, so these tests pin the rules that
// used to produce a constant 第 001 期.

test('the series of a report is its filename without the period token', async () => {
  const { reportSeries } = await import('../lib/automation/reports/report-contract.js')
  assert.equal(reportSeries('2026-12-12-newspaper.md'), 'newspaper')
  assert.equal(reportSeries('policy-daily-2026-W50.md'), 'policy-daily')
  assert.equal(reportSeries('2026-12-health-deepdive.md'), 'health-deepdive')
  assert.equal(reportSeries('2026-12-12-newspaper.bak-20261213.md'), undefined, 'a backup is not a report')
  assert.equal(reportSeries('notes.md'), undefined, 'a name with no period belongs to no series')
})

test('the issue number counts this series and nothing else', async () => {
  const { issueNoFor } = await import('../lib/automation/reports/report-contract.js')
  const rows = [
    { file: '2026-12-10-newspaper.md', date: '2026-12-10' },
    { file: '2026-12-11-newspaper.md', date: '2026-12-11' },
    { file: '2026-12-11-tech-news.md', date: '2026-12-11' },
  ]
  assert.equal(issueNoFor(rows, 'newspaper', '2026-12-12'), 3, 'two published issues make the next one 3')
  assert.equal(issueNoFor(rows, 'tech-news', '2026-12-12'), 2, 'a different series counts on its own')
  assert.equal(issueNoFor([], 'newspaper', '2026-12-12'), 1, 'the first issue is 1')
})

test('re-running the same period keeps its issue number instead of skipping one', async () => {
  const { issueNoFor } = await import('../lib/automation/reports/report-contract.js')
  const rows = [
    { file: '2026-12-10-newspaper.md', date: '2026-12-10' },
    { file: '2026-12-11-newspaper.md', date: '2026-12-11' },
  ]
  assert.equal(issueNoFor(rows, 'newspaper', '2026-12-11'), 2, 'a retry of the last period stays 2')
  assert.equal(issueNoFor(rows, 'newspaper', '2026-12-12'), 3)
})

test('the count does not reset at a year boundary', async () => {
  const { issueNoFor } = await import('../lib/automation/reports/report-contract.js')
  const rows = [
    { file: '2026-12-31-newspaper.md', date: '2026-12-31' },
    { file: '2027-01-01-newspaper.md', date: '2027-01-01' },
  ]
  assert.equal(issueNoFor(rows, 'newspaper', '2027-01-02'), 3, 'issues accumulate across the year boundary')
})

test('the rendered edition line takes the counted issue, not the authored one', () => {
  const html = renderNewspaperHtml({ markdown: SAMPLE, issue: '037' })
  assert.ok(html.includes('<div class="edition">2026-12-12 · 第 037 期 · 私人订阅版</div>'), 'the stale 001 is replaced')
  assert.equal(html.includes('第 001 期'), false)
})

test('a line without an issue segment gets one, and an empty line becomes it', () => {
  const dated = '## 📰 报纸\n> 2026-12-12 · 私人订阅版\n### 1. 🤖 条目\n正文。'
  const withNumber = renderNewspaperHtml({ markdown: dated, issue: '012' })
  assert.ok(withNumber.includes('第 012 期'), 'the issue is appended to the authored line')

  const bare = renderNewspaperHtml({ markdown: '## 📰 报纸\n### 1. 🤖 条目\n正文。', issue: '005' })
  assert.ok(bare.includes('<div class="edition">第 005 期</div>'), 'a report with no line still prints one')
})

test('without a counted issue the authored line is left alone', () => {
  const html = renderNewspaperHtml({ markdown: SAMPLE })
  assert.ok(html.includes('第 001 期'), 'an unknown count must not invent a number')
})

test('a report written with no layout instructions still renders as a newspaper', () => {
  // The form rules live in the prompt now, so a template may say only "write
  // today's news". This is what such a run produces, with no edition line and
  // no authored column headings — the renderer must still build the front page.
  const bare = [
    '## 📰 每日新闻报纸 2026-12-13',
    '### 1. 🏭 数字孪生条目',
    '正文一。',
    '> 来源：[官方](https://example.com/a)（2026-12-12）',
    '### 2. 🤖 物理 AI 条目',
    '正文二。',
    '> 来源：[博客](https://example.com/b)（2026-12-12）',
  ].join('\n')
  const html = renderNewspaperHtml({ markdown: bare, date: '2026-12-13', issue: '009' })
  assert.ok(html.includes('<article class="paper">'), 'the front page is built without authored layout')
  // With no authored line the renderer builds one from the date plus the count,
  // so the front page still shows an edition even when the writer wrote none.
  assert.ok(html.includes('<div class="edition">2026-12-13 · 第 009 期</div>'), 'an edition line is generated when the writer wrote none')
  assert.ok(html.includes('href="https://example.com/a"'), 'sources stay clickable')
  assert.ok(html.includes('<section class="paper-col">'), 'items are grouped into columns by category emoji')
  assert.equal(html.includes('<table'), false, 'no table is invented')
})
