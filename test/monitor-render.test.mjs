import test from 'node:test'
import assert from 'node:assert/strict'
import { renderReportHtml } from '../lib/plugin-page/server/reports.js'
import { parseMonitorReport } from '../lib/plugin-page/server/report-monitor-parse.js'

const TENDER = [
  '## 📰 招投标与中标监测 2026-12-21',
  '',
  '> 口径：以公告发布 / 更正日期判定归期；按「项目编号 + 原文链接」跨渠道去重。',
  '',
  '## 招投标 / 采购',
  '',
  '### 1. 重庆市普通公路 G210/G319 数字孪生示范项目（第二次）',
  '- 项目编号：CQS26C03284',
  '- 采购人 / 招标人：重庆市公路事务中心',
  '- 所在地：重庆',
  '- 预算 / 控制价：300 万元',
  '- 发布日期：2026-12-17',
  '- 截止时间：2027-01-07 10:00',
  '- 摘要：普通公路数字孪生示范建设，<b>不是 HTML</b>',
  '- 原文：[ccgp 原文](https://www.ccgp.gov.cn/a?x=1&y=2)',
  '',
  '### 2. 宿迁学院具身智能设备项目',
  '- 采购人 / 招标人：宿迁学院',
  '- 所在地：江苏 宿迁',
  '- 预算 / 控制价：500 万元',
  '- 发布日期：2026-12-16',
  '- 截止时间：2027-01-06 09:30',
  '- 摘要：具身智能设备采购。',
  '- 原文：[原文](https://example.com/tender-2)',
  '',
  '## 中标 / 成交',
  '',
  '### 1. 浦东新区数字孪生水网建设项目（一期）中标',
  '- 项目编号：310115000261020142367-15389864',
  '- 招标人：上海市浦东新区（水务主管部门）',
  '- 中标人：长江空间信息技术工程有限公司',
  '- 所在地：上海 浦东新区',
  '- 中标金额：15868.90 万元（4 个标项合计）',
  '- 公告日期：2026-12-17',
  '- 摘要：数字孪生水网基础平台及泵闸管理等四个标项。',
  '- 原文：[ccgp 原文](https://example.com/award-1)',
  '',
  '## 采集渠道与检索关键词',
  '- 采集渠道：中国政府采购网、公共资源交易平台',
  '- 核心词：数字孪生、物理AI',
  '- 同义 / 变体：孪生、数字孪生体',
  '- 时间过滤：近 7 天',
  '',
  '## 完整性说明',
  '- 12-07～12-13 区间缺报，建议补跑',
  '- 金额口径：综合类为项目整体金额。',
].join('\n')

test('monitor category routes to the v4 画报系列 watch-list renderer', () => {
  const html = renderReportHtml({ title: '招投标与中标监测 2026-12-21', markdown: TENDER, date: '2026-12-21', issue: '7', category: 'monitor' })
  assert.ok(html.includes('class="report"'), 'the series report shell is rendered')
  assert.ok(html.includes('<b class="brand">DTi 监控报告</b>'), 'the top bar brand is DTi 监控报告')
  assert.equal(html.includes('<b class="brand">DTi 画报</b>'), false, 'the old split brand is gone from the top bar')
  assert.ok(html.includes('监控报告'), 'the report is marked as a monitor report')
  assert.ok(html.includes('<span class="bar-issue rv">第 007 期</span>'), 'the issue sits at the right of the header bar')
  assert.ok(html.includes('<span class="bar-title">招投标与中标监测</span>'), 'the report title returns to the header bar')
  assert.ok(html.indexOf('bar-title') < html.indexOf('bar-issue'), 'the report title sits before the issue on the right')
  assert.ok(html.includes('DTi 招投标监测'), 'tender footer uses the DTi tender monitor wording')
  assert.equal(html.includes('class="ribbon rv"'), false, 'the ribbon is removed; the issue lives in the bar')
  assert.equal(html.includes('<header class="head">'), false, 'the redundant title header block is removed')
  assert.equal(html.includes('<h1'), false, 'the repeated page title is gone')
  assert.ok(html.indexOf('统计口径') > html.indexOf('id="monitor-quality"'), 'the scope note now sits after the completeness section')
  assert.ok(html.includes('--f-display'), 'the v4 design tokens/style block is present')
  assert.ok(html.includes('第 007 期'), 'the issue comes from the renderer caller')
  assert.ok(html.includes('<title>招投标与中标监测 · 2026-12-21</title>'), 'the document title has the date exactly once')
  assert.ok(html.includes('1280px'), 'the 1280px series canvas is present')
  const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'))
  assert.ok(css.includes('width:100%;margin:0;'), 'the yellow sheet has no outer margin')
  assert.equal(css.includes('width:min(1280px,calc(100% - 40px));margin:26px auto 0'), false)
  const block1080 = css.slice(css.indexOf('@media (max-width:1080px)'), css.indexOf('@media (max-width:760px)'))
  for (const collapse of ['.status{grid-template-columns:1fr 1fr}', '.kpis,.kpis--four{grid-template-columns:repeat(2', '.t3-list{grid-template-columns:1fr', '.source-grid{grid-template-columns:1fr}']) {
    assert.equal(block1080.includes(collapse), false, 'the 1080 breakpoint must not collapse columns: ' + collapse)
  }
  assert.ok(css.includes('.kpis,.kpis--four{grid-template-columns:repeat(2,minmax(0,1fr))!important}'), 'columns only collapse at the 760 phone breakpoint')

  // Structure: status strip, KPI band, distribution, TOP3, grouped tables, sources, quality, footer.
  for (const marker of ['class="status rv"', 'class="kpis"', 'class="dist"', 'class="top3 rv"', 'class="mr-table"', 'class="deadlines"', 'class="source-grid rv"', 'class="quality"', 'class="foot-card rv"']) {
    assert.ok(html.includes(marker), 'missing design block: ' + marker)
  }
  assert.equal((html.match(/class="tick"/g) || []).length, 7, 'the 7-day monitor window is drawn')
  assert.ok(html.includes('3<small>条</small>'), 'total counts the parsed entries')
  assert.ok(html.includes('1.35fr repeat(2,minmax(0,1fr))'), 'KPI columns follow the groups present in the report')

  // Values are derived from field lines, not guessed from prose.
  assert.ok(html.includes('1.5869') && html.includes('亿元'), '15868.90 万元 is shown as 1.5869 亿元')
  assert.ok(html.includes('300<small>万元</small>'), 'the tender budget is parsed into its display unit')
  assert.ok(html.includes('17 天后'), 'the deadline ledger counts days from the report date')
  assert.ok(html.includes('2027-01-07'), 'the deadline date survives in the ledger')
  assert.ok(html.includes('重庆市公路事务中心'), 'buyer appears in the table')
  assert.ok(html.includes('data-label="采购人 / 所在地"'), 'mobile labels are attached to table cells')
  assert.ok(html.includes('中国政府采购网'), 'source channels render as chips')
  assert.ok(html.includes('12-07～12-13 区间缺报'), 'completeness notes render in the quality block')
  assert.ok(html.includes('普通公路数字孪生示范建设'), 'the summary is present')
  assert.ok(html.includes('&lt;b&gt;不是 HTML&lt;/b&gt;'), 'HTML in report text is escaped')
  assert.equal(html.includes('<b>不是 HTML</b>'), false, 'report text must never become raw markup')
  assert.ok(html.includes('href="https://www.ccgp.gov.cn/a?x=1&amp;y=2"'), 'the original URL is kept and attribute-escaped')
})

test('the parser reads numbered field-line entries, groups, and dated deadlines', () => {
  const doc = parseMonitorReport(TENDER)
  assert.equal(doc.isPatent, false)
  assert.equal(doc.rawTitle, '📰 招投标与中标监测 2026-12-21')
  assert.deepEqual(doc.sections.map(section => section.kind), ['group', 'group', 'source', 'quality'])
  const tender = doc.sections[0].entries
  assert.equal(tender.length, 2)
  assert.equal(tender[0].fields.buyer, '重庆市公路事务中心')
  assert.equal(tender[0].fields.deadline, '2027-01-07 10:00')
  assert.equal(tender[1].region, '江苏 宿迁')
  assert.equal(doc.sections[1].entries[0].fields.winner, '长江空间信息技术工程有限公司')
})

test('legacy narrative monitor reports still render with derived amounts, dates and links', () => {
  const legacy = [
    '## 📰 招投标与中标监测 2026-12-21',
    '',
    '> 2026-12-21 · 私人订阅版',
    '',
    '## 一、招标与采购公告',
    '',
    '### 重庆市某数字孪生项目 · 重庆市',
    '',
    '重庆市公路事务中心公开招标数字孪生项目，**预算 300 万元**，发布日 2026-12-17，投标截止 **2027-01-07 10:00**（[来源：公共资源交易平台](https://example.com/legacy)（2026-12-17））。',
    '',
    '## 统计与覆盖',
    '- 共 1 条',
  ].join('\n')
  const html = renderReportHtml({ title: '招投标与中标监测 2026-12-21', markdown: legacy, date: '2026-12-21', issue: '1', category: 'monitor' })
  assert.ok(html.includes('class="mr-table"'), 'legacy reports still get the watch-list table')
  assert.ok(html.includes('重庆市某数字孪生项目'), 'the heading becomes the project title')
  assert.ok(html.includes('<span class="where">重庆市</span>'), 'the · region suffix is split off the heading')
  assert.ok(html.includes('300<small>万元</small>'), 'a bold amount in the narrative becomes the budget cell')
  assert.ok(html.includes('2026-12-17'), 'the publication date is derived from the prose')
  assert.ok(html.includes('2027-01-07 10:00'), 'the deadline is derived from the prose')
  assert.ok(html.includes('17 天后'), 'the derived deadline enters the ledger')
  assert.ok(html.includes('共 1 条'), 'the legacy stats section is kept as quality notes')
  assert.ok(html.includes('href="https://example.com/legacy"'), 'the source link is preserved')
})

test('patent monitor reports switch KPI and columns to patent fields', () => {
  const patent = [
    '## 📰 专利监测 2026-12-21',
    '',
    '> 口径：按公开日（公告日）归入本期；同一专利族的多个公开号合并为一条。',
    '',
    '## 公开 / 授权专利',
    '',
    '### 1. 一种数字孪生城市建模方法',
    '- 公开号：CN123456789A',
    '- 申请人：示例科技有限公司',
    '- 发明人：张三',
    '- 申请日：2025-01-02',
    '- 公开日：2026-12-15',
    '- 类型：发明申请',
    '- 领域：数字孪生',
    '- 摘要：基于数字孪生的城市建模方法。',
    '- 原文：[Google Patents](https://patents.google.com/patent/CN123456789A/zh)',
    '',
    '### 2. 机器人控制方法',
    '- 公开号：US1234567B2',
    '- 申请人：Example Robotics Inc.',
    '- 申请日：2024-06-01',
    '- 公开日：2026-12-17',
    '- 类型：授权公告',
    '- 摘要：机器人控制方法。',
    '- 原文：[Google Patents](https://patents.google.com/patent/US1234567B2/en)',
    '',
    '### 3. 仿真训练系统',
    '- 公开号：WO202600001A1',
    '- 申请人：Example Lab',
    '- 申请日：2025-03-01',
    '- 公开日：2026-12-18',
    '- 类型：PCT 国际申请',
    '- 摘要：仿真训练系统。',
    '- 原文：[Google Patents](https://patents.google.com/patent/WO202600001A1/en)',
  ].join('\n')
  const doc = parseMonitorReport(patent)
  assert.equal(doc.isPatent, true)
  const html = renderReportHtml({ title: '专利监测 2026-12-21', markdown: patent, date: '2026-12-21', issue: '2', category: 'monitor' })
  assert.ok(html.includes('kpis--four'), 'patent overview uses three type cards')
  assert.ok(html.includes('发明申请') && html.includes('授权公告') && html.includes('PCT 国际申请'))
  assert.ok(html.includes('>1<') && html.includes('>2<'), 'type counts are derived from the entries')
  assert.equal(html.includes('class="top3 rv"'), false, 'patent reports do not invent a money TOP3')
  assert.ok(html.includes('公开号 / 专利名称'))
  assert.ok(html.includes('申请人 / 发明人'))
  assert.ok(html.includes('DTi 专利监测'))
  assert.equal(html.includes('专利雷达'), false, 'the casual radar line is gone')
  assert.equal(html.includes('本期专利监测已完成'), false, 'the previous temporary footer line is gone')
  assert.ok(html.includes('覆盖领域'))
  assert.ok(html.includes('专利 · 7 日窗口'))
  assert.equal(html.includes('每日监测'), false, 'the cadence chip states the report window, not a hard-coded daily schedule')
  assert.equal(html.includes('每 日监测'), false, 'no stray space in the patent status label')
  assert.ok(html.includes('CN123456789A'))
  assert.ok(html.includes('US1234567B2'))
})

test('missing fields render as 未载明 and empty reports do not crash', () => {
  const sparse = '## 📰 专利监测 2026-12-21\n\n## 公开 / 授权专利\n\n### 1. 只有名称的专利\n- 公开号：CN000000000A\n- 公开日：2026-12-21\n'
  const html = renderReportHtml({ title: '专利监测 2026-12-21', markdown: sparse, date: '2026-12-21', category: 'monitor' })
  assert.ok(html.includes('未载明'))
  assert.equal(html.includes('>undefined<'), false)
  assert.equal(html.includes('NaN'), false)
  const empty = renderReportHtml({ title: '招标监测 2026-12-21', markdown: '## 📰 招标监测 2026-12-21\n', date: '2026-12-21', category: 'monitor' })
  assert.ok(empty.includes('本期暂无条目'))
  assert.ok(empty.includes('class="report"'))
  assert.equal(empty.includes('undefined'), false)
})

test('unsafe report markup and links never become executable HTML', () => {
  const hostile = [
    '## 📰 招标监测 2026-12-21',
    '## 招投标 / 采购',
    '### 1. <img src=x onerror=alert(1)>',
    '- 采购人 / 招标人：<script>alert(1)</script>',
    '- 摘要：<a href="javascript:alert(1)">click</a>',
    '- 原文：[坏链接](javascript:alert(1))',
  ].join('\n')
  const html = renderReportHtml({ title: '招标监测 2026-12-21', markdown: hostile, date: '2026-12-21', category: 'monitor' })
  assert.equal(html.includes('<script>alert(1)</script>'), false)
  assert.equal(html.includes('<img src=x'), false)
  assert.equal(html.includes('href="javascript:'), false, 'javascript URLs are never emitted as links')
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'))
})

test('the category boundary still routes other classes to their existing layouts', () => {
  assert.ok(renderReportHtml({ markdown: '## test\n\n> meta\n\n### 1. story\nbody\n', date: '2026-12-21', category: 'pictorial' }).includes('pinyin'), 'pictorial still uses its own renderer')
  const daily = renderReportHtml({ markdown: '## 📰 数字孪生日报 2026-12-21\n\n### 1. 🏭 条目\n正文\n', date: '2026-12-21', category: 'daily' })
  assert.ok(daily.includes('paper-columns'), 'daily still uses the newspaper layout')
  assert.equal(daily.includes('DTi 画报'), false)
})

test('a watch list whose file name drifted still opens as the monitor layout', () => {
  // The 12-28 patent run wrote patent-daily-2026-12-28.md because the build it
  // ran on shipped no output convention: the category fell to daily while the
  // body stayed a watch list. Content, not the file name, picks the layout.
  const drifted = renderReportHtml({ title: '专利监测 2026-12-28', markdown: PATENT_DRIFTED, date: '2026-12-28', category: 'daily' })
  assert.ok(drifted.includes('DTi 监控报告'), 'the structured body re-routes to the monitor renderer')
})

test('a daily digest with numbered entries is never re-routed to the monitor layout', () => {
  const daily = renderReportHtml({ markdown: DAILY_DIGEST, date: '2026-12-28', category: 'daily' })
  assert.ok(daily.includes('paper-columns'), 'prose entries keep the newspaper layout')
})

const PATENT_DRIFTED = [
  '## 📰 专利监测 2026-12-28',
  '',
  '> 2026-12-28 · 私人订阅版 | 共 10 条 | 数据源：Google Patents（网关故障，降级 web_search 定向检索）· Espacenet · EPO/USPTO 公开目录',
  '',
  '## 公开 / 授权专利',
  '',
  '### 1. 量子线路的数字孪生方法、装置、设备及存储介质',
  '- 公开号：CN123335966A',
  '- 申请人：北京智源人工智能研究院',
  '- 申请日：2026-09-04',
  '- 公开日：2026-12-22',
  '- 类型：发明申请',
  '- 领域：数字孪生',
  '- 摘要：实现对量子线路执行结果的可信预测。',
  '- 原文：[Google Patents](https://patents.google.com/patent/CN123335966A/zh)',
  '',
  '### 2. 一种物流枢纽数字孪生管控系统及方法',
  '- 公开号：CN123336314A',
  '- 申请人：贵阳中科富创科技有限公司',
  '- 申请日：2026-11-25',
  '- 公开日：2026-12-22',
  '- 类型：发明申请',
  '- 领域：数字孪生',
  '- 摘要：分布式时空数据库构建与并发数据因果一致性保护。',
  '- 原文：[Google Patents](https://patents.google.com/patent/CN123336314A/zh)',
  '',
  '### 3. 一种机械手视觉抓取的数字孪生协同优化系统及方法',
  '- 公开号：CN123328341A',
  '- 申请人：北自所（北京）科技发展股份有限公司',
  '- 申请日：2026-10-15',
  '- 公开日：2026-12-22',
  '- 类型：发明申请',
  '- 领域：数字孪生',
  '- 摘要：虚实双向数据驱动的闭环协同优化。',
  '- 原文：[Google Patents](https://patents.google.com/patent/CN123328341A/zh)',
].join('\n')

const DAILY_DIGEST = [
  '## 📰 数字孪生日报 2026-12-28',
  '',
  '> 2026-12-28 · 第 052 期 · 私人订阅版',
  '',
  '## 世界模型：能力边界与数据平台化',
  '',
  '### 1. 🌍 Genmo 发 45B 稀疏 MoE 世界模型 Mochi 2',
  '两条奔着控制去，一条奔着数据去。',
  '',
  '### 2. 🌍 Echo-RoboWorld 把动作条件视频模型改造成机器人数据生产线',
  '验收标准从「画面像不像」挪到「能不能训出策略」。',
  '',
  '### 3. 🌍 论文把动态背景与环境参数一起生成',
  '指向引擎可读的世界模型。',
  '',
  '### 4. 🤖 HumanoidDojo 基准：56 项全身移动操作',
  '最好模型成功率 30.8%。',
].join('\n')
