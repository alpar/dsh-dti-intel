import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, writeFileSync, mkdirSync, rmSync, utimesSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { memoryRunTable } from './helpers/memory-run-table.mjs'
import {
  toTaskRowDetailed,
  describeTrigger,
  filterDtiTasksDetailed,
  readRunHistory,
  readReport,
  listReports,
  reportPeriodOf,
  reportDigest,
  renderLegacyReportHtml,
  reportTitle,
  reportPeriod,
  markdownToHtml,
  reportCategory,
  reportSummary,
  reportItemCount,
  listTemplates,
  summarize,
  shortTime,
  templateTiming,
  weekdaysFromTrigger,
  normalizeClock,
  normalizeTiming,
  buildHeatmap,
  summarizeHeatmap,
  runCounts,
  buildNotices,
  dayOfMonthFromTrigger,
  compareTemplates,
} from '../lib/plugin-page/server/index.js'

function workspace() {
  const root = mkdtempSync(join(tmpdir(), 'dti-page-'))
  return { root, done: () => rmSync(root, { recursive: true, force: true }) }
}

test('describeTrigger renders each schedule kind as one readable line', () => {
  assert.equal(describeTrigger({ kind: 'daily', time: '08:00', timeZone: 'Asia/Shanghai' }), '每天 08:00 · Asia/Shanghai')
  assert.equal(
    describeTrigger({ kind: 'weekly', time: '07:00', weekdays: [2, 3, 4, 5, 6], timeZone: 'Asia/Shanghai' }),
    '每周二、周三、周四、周五、周六 07:00 · Asia/Shanghai',
  )
  assert.equal(describeTrigger({ kind: 'every', everySeconds: 300 }), '每 300 秒')
  assert.equal(describeTrigger({ kind: 'at', scheduledAtLocal: '2026-12-05 14:00' }), '单次 2026-12-05 14:00')
  // An unknown kind must not throw: the row still renders its kind verbatim.
  assert.equal(describeTrigger({ kind: 'mystery' }), 'mystery')
  assert.equal(describeTrigger({}), '—')
})

test('a weekday set folds to the words a person uses', () => {
  const z = 'Asia/Shanghai'
  const weekly = days => describeTrigger({ kind: 'weekly', time: '09:00', weekdays: days, timeZone: z })
  // Five working days read as 工作日, not a five-name list. This is the same
  // fold the trigger picker shows, so the picker and the row cannot disagree.
  assert.equal(weekly([1, 2, 3, 4, 5]), '每工作日 09:00 · ' + z)
  assert.equal(weekly([6, 7]), '每周末 09:00 · ' + z)
  assert.equal(weekly([1, 2, 3, 4, 5, 6, 7]), '每天 09:00 · ' + z)
  // A single day must not stutter into 每周周一.
  assert.equal(weekly([1]), '每周一 09:00 · ' + z)
  assert.equal(weekly([3]), '每周三 09:00 · ' + z)
  // An irregular set stays explicit.
  assert.equal(weekly([1, 3, 5]), '每周一、周三、周五 09:00 · ' + z)
})

test('a monthly day reads as a phrase, including the last day', () => {
  const z = 'Asia/Shanghai'
  assert.equal(describeTrigger({ kind: 'cron', expression: '0 10 1 * *', timeZone: z }), '每月 1 日 10:00 · ' + z)
  assert.equal(describeTrigger({ kind: 'cron', expression: '0 10 28 * *', timeZone: z }), '每月 28 日 10:00 · ' + z)
  // `L` is the last day of the month; it must not leak as a raw token.
  assert.equal(describeTrigger({ kind: 'cron', expression: '0 10 L * *', timeZone: z }), '每月最后一天 10:00 · ' + z)
})

test('toTaskRowDetailed surfaces the fields the detail panes read', () => {
  const row = toTaskRowDetailed({
    id: 'schedule-1',
    title: '[DTI] 日报',
    status: 'active',
    kind: 'daily',
    time: '08:00',
    timeZone: 'Asia/Shanghai',
    prompt: '生成日报',
    lastDelivery: { scheduledAt: 'a', deliveredAt: '2026-12-03T00:00:00Z', targetSessionId: 's1' },
  })
  assert.equal(row.enabled, true)
  assert.equal(row.trigger, '每天 08:00 · Asia/Shanghai')
  assert.equal(row.prompt, '生成日报')
  assert.equal(row.lastDelivery.deliveredAt, '2026-12-03T00:00:00Z')
})

test('filterDtiTasksDetailed keeps the prefix rule and drops foreign tasks', () => {
  const rows = filterDtiTasksDetailed([
    { id: 'a', title: '[DTI] 日报', status: 'active', kind: 'daily', time: '08:00' },
    { id: 'b', title: 'CapGen 周报', status: 'active', kind: 'daily' },
    { id: 'c', title: '[DTI] 研究', status: 'paused', kind: 'weekly', weekdays: [1] },
  ])
  assert.deepEqual(rows.map(r => r.id), ['a', 'c'])
  assert.equal(rows[1].enabled, false)
})

test('readRunHistory skips malformed lines and returns newest first', () => {
  const { root, done } = workspace()
  try {
    // Rows come from the domain table; a malformed row is skipped, not parsed.
    const table = memoryRunTable([
      { runId: 'r1', taskId: 't1', status: 'success', startedAt: '2026-12-01T00:00:00Z' },
      { taskId: 'no-run-id', status: 'failed' },
      { runId: 'r2', taskId: 't1', status: 'failed', startedAt: '2026-12-02T00:00:00Z', errorCount: 2 },
    ])
    const rows = readRunHistory(table, 10)
    assert.equal(rows.length, 2)
    assert.equal(rows[0].startedAt, '2026-12-02T00:00:00Z')
    assert.equal(rows[0].errorCount, 2)
    assert.equal(rows[1].status, 'success')
  } finally { done() }
})

test('readRunHistory honours the limit and an absent file', () => {
  const { root, done } = workspace()
  try {
    // No table at all reads as empty rather than throwing.
    assert.deepEqual(readRunHistory(undefined, 5), [])
    const table = memoryRunTable(Array.from({ length: 30 }, (_, i) => ({
      runId: 'r' + i, taskId: 't', startedAt: '2026-12-0' + ((i % 9) + 1) + 'T00:00:00Z',
    })))
    assert.equal(readRunHistory(table, 5).length, 5)
  } finally { done() }
})

test('listTemplates requires a title and a prompt', () => {
  const { root, done } = workspace()
  try {
    assert.deepEqual(listTemplates(join(root, 'templates')), [])
    const dir = join(root, 'templates')
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'good.json'), JSON.stringify({ title: '日报', prompt: '生成', builtin: true }))
    writeFileSync(join(dir, 'no-prompt.json'), JSON.stringify({ title: '缺指令' }))
    writeFileSync(join(dir, 'broken.json'), '{not json')
    const rows = listTemplates(dir)
    assert.deepEqual(rows.map(r => r.title), ['日报'])
    assert.equal(rows[0].builtin, true)
  } finally { done() }
})

test('listTemplates carries cadence/time from a JSON template schedule', () => {
  const { root, done } = workspace()
  try {
    const dir = join(root, 'templates')
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'ai-news-push.json'), JSON.stringify({
      title: '每日 AI 新闻推送', prompt: '生成', cadence: 'daily', time: '09:00', timeZone: 'Asia/Shanghai',
    }))
    writeFileSync(join(dir, 'weekly-watch.json'), JSON.stringify({
      title: '周观察', prompt: '生成', cadence: 'weekly', time: '10:30', weekdays: [1, 3],
    }))
    const byId = new Map(listTemplates(dir).map(r => [r.id, r]))
    const daily = byId.get('ai-news-push')
    assert.equal(daily.cadence, 'daily')
    assert.equal(daily.time, '09:00')
    assert.deepEqual(daily.timing, { kind: 'daily', daily: { time: '09:00:00', time_zone: 'Asia/Shanghai' } })
    const weekly = byId.get('weekly-watch')
    assert.equal(weekly.cadence, 'weekly')
    assert.equal(weekly.time, '10:30')
    assert.deepEqual(weekly.weekdays, [1, 3])
    assert.deepEqual(weekly.timing, { kind: 'weekly', weekly: { time: '10:30:00', time_zone: 'Asia/Shanghai', weekdays: [1, 3] } })
  } finally { done() }
})

test('summarize derives every counter from the rows it is given', () => {
  const out = summarize(
    [{ date: '2026-12-03', items: 16 }],
    [
      { status: 'success', errorCount: 0, startedAt: '2026-12-03T00:00:00Z' },
      { status: 'failed', errorCount: 3, startedAt: '2026-12-02T00:00:00Z' },
    ],
    [{ enabled: true }, { enabled: false }],
  )
  assert.equal(out.reportCount, 1)
  assert.equal(out.latestReport, '2026-12-03')
  assert.equal(out.latestReportItems, 16)
  assert.equal(out.taskCount, 2)
  assert.equal(out.enabledTasks, 1)
  assert.equal(out.successCount, 1)
  assert.equal(out.failureCount, 1)
  assert.equal(out.totalErrors, 3)
})

test('readRunHistory sorts on the timestamp, not on file order', () => {
  const { root, done } = workspace()
  try {
    // Insertion order is not time order: the reader sorts on the timestamp.
    const table = memoryRunTable([
      { runId: 'a', taskId: 't', startedAt: '2026-12-02T00:00:00Z' },
      { runId: 'b', taskId: 't', startedAt: '2026-12-05T00:00:00Z' },
      { runId: 'c', taskId: 't', startedAt: '2026-12-01T00:00:00Z' },
    ])
    const dates = readRunHistory(table, 10).map(r => r.startedAt)
    assert.deepEqual(dates, ['2026-12-05T00:00:00Z', '2026-12-02T00:00:00Z', '2026-12-01T00:00:00Z'])
  } finally { done() }
})

test('shortTime drops the fractional seconds the host stores', () => {
  assert.equal(shortTime('09:30:00.000'), '09:30')
  assert.equal(shortTime('08:00:00'), '08:00')
  assert.equal(shortTime('7:05'), '07:05')
  assert.equal(shortTime(''), '')
  assert.equal(shortTime(undefined), '')
})

test('describeTrigger never leaks milliseconds into the UI', () => {
  assert.equal(
    describeTrigger({ kind: 'weekly', time: '09:30:00.000', weekdays: [1, 3, 5], timeZone: 'Asia/Shanghai' }),
    '每周一、周三、周五 09:30 · Asia/Shanghai',
  )
})

test('a task row never repeats the time zone', () => {
  const row = toTaskRowDetailed({
    id: 'x', title: '[DTI] t', status: 'active', kind: 'daily',
    time: '08:00:00.000', timeZone: 'Asia/Shanghai',
  })
  // describeTrigger already carries the zone; the row must expose it once.
  const occurrences = row.trigger.split('Asia/Shanghai').length - 1
  assert.equal(occurrences, 1)
})
test('templateTiming derives a host-valid timing from the trigger text', () => {
  const daily = templateTiming({ trigger: '每天 08:00', timeZone: 'Asia/Shanghai' })
  assert.deepEqual(daily, { kind: 'daily', daily: { time: '08:00:00', time_zone: 'Asia/Shanghai' } })
  const weekly = templateTiming({ trigger: '每周一 09:00' })
  assert.deepEqual(weekly, { kind: 'weekly', weekly: { time: '09:00:00', time_zone: 'Asia/Shanghai', weekdays: [1] } })
})

test('templateTiming falls back to 08:00 when no clock is written', () => {
  const timing = templateTiming({ trigger: '每天' })
  assert.equal(timing.daily.time, '08:00:00')
})

test('templateTiming prefers explicit structured timing over the display string', () => {
  const timing = templateTiming({
    trigger: '每天 08:00',
    timing: { kind: 'weekly', weekly: { time: '21:15', time_zone: 'UTC', weekdays: [5, 3, 3] } },
  })
  // Explicit timing is authoritative: it is returned as written, not rewritten.
  assert.deepEqual(timing, { kind: 'weekly', weekly: { time: '21:15', time_zone: 'UTC', weekdays: [5, 3, 3] } })
  assert.equal(timing.kind, 'weekly', 'an explicit rule must not be downgraded to daily')
})

test('weekdaysFromTrigger reads only weekday phrases', () => {
  assert.deepEqual(weekdaysFromTrigger('每周一、周三'), [1, 3])
  assert.deepEqual(weekdaysFromTrigger('每周一,周三'), [1, 3])
  assert.deepEqual(weekdaysFromTrigger('每周日'), [7])
  assert.deepEqual(weekdaysFromTrigger('每天 08:00'), [])
  assert.deepEqual(weekdaysFromTrigger(''), [])
})

test('normalizeClock always produces HH:mm:ss', () => {
  assert.equal(normalizeClock('9:05'), '09:05:00')
  assert.equal(normalizeClock('09:30:00.000'), '09:30:00')
  assert.equal(normalizeClock('nope'), '08:00:00')
})

test('normalizeTiming demotes a weekly rule with no weekdays to daily', () => {
  const timing = normalizeTiming({ kind: 'weekly', weekly: { time: '09:00', weekdays: [] } })
  assert.deepEqual(timing, { kind: 'daily', daily: { time: '09:00:00', time_zone: 'Asia/Shanghai' } })
})

test('buildHeatmap counts real runs per day and zero-fills gaps', () => {
  const runs = [
    { startedAt: '2026-12-03T08:00:00+08:00', status: 'success', errorCount: 0 },
    { startedAt: '2026-12-03T09:00:00+08:00', status: 'failed', errorCount: 2 },
    { startedAt: '2026-12-01T08:00:00+08:00', status: 'success', errorCount: 0 },
  ]
  const cells = buildHeatmap(runs, { days: 3, today: new Date('2026-12-03T12:00:00+08:00') })
  assert.equal(cells.length, 3)
  assert.deepEqual(cells.map(c => c.date), ['2026-12-01', '2026-12-02', '2026-12-03'])
  assert.equal(cells[0].total, 1)
  assert.equal(cells[1].total, 0, 'a day with no record stays zero, never interpolated')
  assert.equal(cells[2].total, 2)
  assert.equal(cells[2].success, 1)
  assert.equal(cells[2].failed, 1)
  // Tool errors are not a heatmap dimension: the calendar answers "did it run,
  // did it fail", not "how many tool calls failed inside it".
  assert.equal('errors' in cells[2], false)
})

test('buildHeatmap ignores rows without a usable date', () => {
  const cells = buildHeatmap([{ startedAt: '', status: 'success' }, { startedAt: 'nope', status: 'success' }], { days: 2, today: new Date('2026-12-03T00:00:00+08:00') })
  assert.equal(cells.every(c => c.total === 0), true)
})

test('buildHeatmap buckets a UTC stamp by the reader\'s local day', () => {
  // Records store startedAt as toISOString() (UTC). Slicing the string put an
  // early-morning local run under the previous day, so "today" read zero while
  // the record existed. Built from local midnight so the case holds in any
  // time zone — a UTC runner's 00:30 is not the previous UTC day, but its
  // expectation is derived the same way and stays true.
  const localDay = new Date(2026, 11, 17)
  const early = new Date(2026, 11, 17, 0, 30) // local 12-17 00:30
  const mid = new Date(2026, 11, 17, 6, 0)   // local 12-17 06:00
  const cells = buildHeatmap([
    { startedAt: early.toISOString(), status: 'succeeded', errorCount: 0 },
    { startedAt: mid.toISOString(), status: 'succeeded', errorCount: 0 },
  ], { days: 1, today: new Date(2026, 11, 17, 12, 0) })
  const pad = n => String(n).padStart(2, '0')
  const want = localDay.getFullYear() + '-' + pad(localDay.getMonth() + 1) + '-' + pad(localDay.getDate())
  assert.equal(cells.length, 1)
  assert.equal(cells[0].date, want, 'the cell is keyed on the local day, not the UTC slice')
  assert.equal(cells[0].total, 2, 'both local-day runs land in that cell')
})

test('buildHeatmap leaves skipped_overlap accounting rows out of the calendar', () => {
  // A skipped occurrence never ran; the runs list and its chips exclude it, so
  // the calendar must too or the two pages disagree on the same day.
  const at = h => new Date(2026, 11, 17, h, 0).toISOString()
  const cells = buildHeatmap([
    { startedAt: at(6), status: 'succeeded', errorCount: 0 },
    { startedAt: at(5), status: 'skipped_overlap', errorCount: 0 },
    { startedAt: at(7), status: 'skipped_overlap', errorCount: 0 },
  ], { days: 1, today: new Date(2026, 11, 17, 12, 0) })
  assert.equal(cells[0].total, 1)
  assert.equal(cells[0].success, 1)
})

test('summarize counts today on the local calendar and skips overlap rows', () => {
  // Anchor to the local wall clock: an early-morning run in a +08:00 zone is
  // stored under the previous UTC day, which is exactly what used to make
  // "today" read zero. Built from `now` so this test never expires.
  const now = new Date()
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 30)
  const out = summarize(
    [],
    [
      { status: 'succeeded', errorCount: 0, startedAt: at.toISOString() },
      { status: 'skipped_overlap', errorCount: 0, startedAt: at.toISOString() },
    ],
    [],
  )
  assert.equal(out.runCount, 1, 'overlap accounting is not a run')
  assert.equal(out.todayRuns, 1, 'the run inside today counts as today')
})

test('the heatmap paints a real failure only, never a canceled run', () => {
  // The calendar is an error signal: a day the reader stopped on purpose
  // (canceled) or never opened (skipped) must not be marked as a failure. The
  // list chip's wider "failed" bucket is a filter, not a verdict on the day.
  const rows = [
    { startedAt: '2026-12-17T06:00:00.000Z', status: 'succeeded', errorCount: 0 },
    { startedAt: '2026-12-17T06:10:00.000Z', status: 'failed', errorCount: 1 },
    { startedAt: '2026-12-17T06:20:00.000Z', status: 'canceled', errorCount: 0 },
    { startedAt: '2026-12-17T06:30:00.000Z', status: 'timed_out', errorCount: 0 },
  ]
  const cells = buildHeatmap(rows, { days: 1, today: new Date('2026-12-17T08:20:00+08:00') })
  const fromCalendar = summarizeHeatmap(cells)
  assert.equal(fromCalendar.failed, 1, 'only the literal failed run is an error on the calendar')
  assert.equal(fromCalendar.success, 1)
  assert.equal(fromCalendar.total, 4, 'every real run still fills the day')
  // The list chip keeps its wider filter bucket so its own count opens a list
  // with the same number of rows.
  assert.equal(runCounts(rows).failed, 3)
})
test('templateTiming turns a monthly trigger into a cron rule', () => {
  const timing = templateTiming({ trigger: '每月1日 09:00', timeZone: 'Asia/Shanghai' })
  assert.equal(timing.kind, 'cron')
  assert.equal(timing.cron.time_zone, 'Asia/Shanghai')
  // Cron is minute hour day-of-month: day 1 at 09:00.
  assert.deepEqual(timing.cron.expression.split(' ').slice(0, 3), ['00', '9', '1'])
})

test('dayOfMonthFromTrigger reads only monthly phrases', () => {
  assert.equal(dayOfMonthFromTrigger('每月1日'), 1)
  assert.equal(dayOfMonthFromTrigger('每月 15 号'), 15)
  assert.equal(dayOfMonthFromTrigger('每天 08:00'), null)
  assert.equal(dayOfMonthFromTrigger('每周日 09:00'), null, '每周日 must not be read as monthly')
  assert.equal(dayOfMonthFromTrigger('每月32日'), null)
})

test('buildHeatmap filters to one task without changing the window', () => {
  const runs = [
    { taskId: 'a', startedAt: '2026-12-03T08:00:00+08:00', status: 'success', errorCount: 0 },
    { taskId: 'b', startedAt: '2026-12-03T09:00:00+08:00', status: 'failed', errorCount: 1 },
  ]
  const all = buildHeatmap(runs, { days: 2, today: new Date('2026-12-03T12:00:00+08:00') })
  const onlyA = buildHeatmap(runs, { days: 2, today: new Date('2026-12-03T12:00:00+08:00'), taskId: 'a' })
  assert.equal(all.length, 2)
  assert.equal(onlyA.length, 2, 'the window length must not shrink when filtering')
  assert.equal(all[1].total, 2)
  assert.equal(onlyA[1].total, 1)
  assert.equal(onlyA[1].success, 1)
  assert.equal(onlyA[1].failed, 0)
})

test('buildNotices reports a failed last run as an error', () => {
  const notices = buildNotices(
    [{ taskId: 'a', startedAt: '2026-12-03T08:00:00+08:00', status: 'failed', errorCount: 2 }],
    [{ id: 'a', title: '[DTI] 日报', status: 'active' }],
    { now: new Date('2026-12-03T09:00:00+08:00') },
  )
  assert.equal(notices.length, 1)
  assert.equal(notices[0].kind, 'failed')
  assert.equal(notices[0].level, 'error')
  assert.ok(notices[0].detail.includes('2'))
})

test('buildNotices flags a task that stopped running', () => {
  // 100h with a daily cadence clears the cycle (24h) plus the grace (48h).
  const notices = buildNotices(
    [{ taskId: 'a', startedAt: '2026-12-01T08:00:00+08:00', status: 'success', errorCount: 0 }],
    [{ id: 'a', title: '[DTI] 日报', status: 'active' }],
    { now: new Date('2026-12-06T12:00:00+08:00'), staleHours: 48 },
  )
  assert.equal(notices.length, 1)
  assert.equal(notices[0].kind, 'stale')
})

test('buildNotices keeps a weekly report inside its normal cycle out of stale', () => {
  // 59h since the last run is well inside a 7-day cycle. The old absolute
  // 48h cutoff flagged it as "long unrun" even though it was on schedule.
  const notices = buildNotices(
    [{ taskId: 'w', startedAt: '2026-12-09T14:40:00+08:00', status: 'success', errorCount: 0 }],
    [{ id: 'w', title: '[DTI] 周报', status: 'active', kind: 'weekly', weekdays: [1] }],
    { now: new Date('2026-12-12T10:00:00+08:00'), staleHours: 48 },
  )
  assert.equal(notices.filter(n => n.kind === 'stale').length, 0)
})

test('buildNotices keeps a monthly report inside its normal cycle out of stale', () => {
  const notices = buildNotices(
    [{ taskId: 'm', startedAt: '2026-12-09T15:22:00+08:00', status: 'success', errorCount: 0 }],
    [{ id: 'm', title: '[DTI] 月报', status: 'active', kind: 'monthly', dayOfMonth: 1 }],
    { now: new Date('2026-12-12T10:00:00+08:00'), staleHours: 48 },
  )
  assert.equal(notices.filter(n => n.kind === 'stale').length, 0)
})

test('buildNotices keeps a daily report inside its normal cycle out of stale', () => {
  const notices = buildNotices(
    [{ taskId: 'd', startedAt: '2026-12-11T08:00:00+08:00', status: 'success', errorCount: 0 }],
    [{ id: 'd', title: '[DTI] 日报', status: 'active', kind: 'daily' }],
    { now: new Date('2026-12-12T04:00:00+08:00'), staleHours: 48 },
  )
  assert.equal(notices.filter(n => n.kind === 'stale').length, 0, '20h after a daily run is still in-cycle')
})

test('buildNotices respects the widest weekday gap of a daily task', () => {
  // Mon–Fri fires; Friday → Monday is the widest gap (3 days). A Sunday check
  // must not flag the task as long unrun while it waits for Monday.
  const notices = buildNotices(
    [{ taskId: 'x', startedAt: '2026-12-11T08:00:00+08:00', status: 'success', errorCount: 0 }], // Fri
    [{ id: 'x', title: '[DTI] 工作日日报', status: 'active', kind: 'daily', weekdays: [1, 2, 3, 4, 5] }],
    { now: new Date('2026-12-13T12:00:00+08:00'), staleHours: 48 }, // Sun, 52h later
  )
  assert.equal(notices.filter(n => n.kind === 'stale').length, 0)
})

test('buildNotices still flags a weekly task that missed its cycle', () => {
  // 244h since the last run: more than one 7-day cycle plus the grace.
  const notices = buildNotices(
    [{ taskId: 'w', startedAt: '2026-12-01T08:00:00+08:00', status: 'success', errorCount: 0 }],
    [{ id: 'w', title: '[DTI] 周报', status: 'active', kind: 'weekly', weekdays: [1] }],
    { now: new Date('2026-12-11T12:00:00+08:00'), staleHours: 48 },
  )
  assert.equal(notices.filter(n => n.kind === 'stale').length, 1)
})

test('buildNotices separates never-run from stopped-running', () => {
  const notices = buildNotices(
    [],
    [{ id: 'b', title: '[DTI] 新建任务', status: 'active' }],
    { now: new Date('2026-12-03T12:00:00+08:00') },
  )
  assert.equal(notices.length, 1)
  assert.equal(notices[0].kind, 'never')
})

test('buildNotices is empty when everything is healthy', () => {
  const notices = buildNotices(
    [{ taskId: 'a', startedAt: '2026-12-03T08:00:00+08:00', status: 'success', errorCount: 0 }],
    [{ id: 'a', title: '[DTI] 日报', status: 'active' }],
    { now: new Date('2026-12-03T09:00:00+08:00') },
  )
  assert.deepEqual(notices, [])
})
test('templateTiming understands the frontmatter cadence shape', () => {
  const daily = templateTiming({ cadence: 'daily', time: '08:00', timezone: 'Asia/Shanghai' })
  assert.deepEqual(daily, { kind: 'daily', daily: { time: '08:00:00', time_zone: 'Asia/Shanghai' } })
  const weekly = templateTiming({ cadence: 'weekly', time: '09:00', weekdays: [1], timezone: 'Asia/Shanghai' })
  assert.equal(weekly.kind, 'weekly')
  assert.deepEqual(weekly.weekly.weekdays, [1])
  const monthly = templateTiming({ cadence: 'monthly', time: '10:00', timezone: 'Asia/Shanghai' })
  assert.equal(monthly.kind, 'cron', 'monthly must not be flattened into daily')
  assert.equal(monthly.cron.expression, '00 10 1 * *')
})

test('every bundled markdown template yields a usable timing', async () => {
  const { listMarkdownTemplates } = await import('../lib/plugin-page/server/index.js')
  const { join, dirname } = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'templates')
  const rows = listMarkdownTemplates(dir)
  assert.equal(rows.length, 15)
  for (const row of rows) {
    assert.ok(row.timing, row.id + ' must carry a timing or its add button stays disabled')
    assert.ok(['daily', 'weekly', 'cron'].includes(row.timing.kind), row.id + ' has an unusable kind')
  }
})
test('a monthly cron expression uses minute hour day order', () => {
  const timing = templateTiming({ cadence: 'monthly', time: '10:00', timezone: 'Asia/Shanghai' })
  // Cron is minute hour day-of-month. Getting this backwards reads as
  // 'day 10 at 00:01' instead of 'day 1 at 10:00'.
  assert.equal(timing.cron.expression, '00 10 1 * *')
  const fromTrigger = templateTiming({ trigger: '每月1日 09:00' })
  assert.equal(fromTrigger.cron.expression, '00 9 1 * *')
})

test('a monthly cron trigger reads back as 每月 N 日 HH:mm', () => {
  const timing = templateTiming({ cadence: 'monthly', time: '10:00', timezone: 'Asia/Shanghai' })
  const line = describeTrigger({ kind: 'cron', expression: timing.cron.expression, timeZone: 'Asia/Shanghai' })
  assert.equal(line, '每月 1 日 10:00 · Asia/Shanghai')
})

test('a non-monthly cron expression is left raw', () => {
  const line = describeTrigger({ kind: 'cron', expression: '*/5 * * * *', timeZone: 'UTC' })
  assert.equal(line, '*/5 * * * * · UTC')
})
test('templateTiming returns an already-resolved timing unchanged', () => {
  const resolved = { kind: 'cron', cron: { expression: '00 10 1 * *', time_zone: 'Asia/Shanghai' } }
  // Re-deriving from a listed row dropped the cadence and silently produced a
  // daily rule, so a monthly task showed up as 每天 08:00.
  assert.deepEqual(templateTiming({ id: 'dti-monthly-deepdive', timing: resolved }), resolved)
})

test('a listed monthly row keeps its cron timing', async () => {
  const { listMarkdownTemplates } = await import('../lib/plugin-page/server/index.js')
  const { join, dirname } = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'templates')
  const row = listMarkdownTemplates(dir).find(r => r.id === 'dti-monthly-deepdive')
  assert.equal(row.timing.kind, 'cron', 'the monthly template must not be listed as daily')
  assert.deepEqual(templateTiming(row), row.timing, 're-deriving must not change it')
})
test('compareTemplates orders daily before weekly before monthly, then title', () => {
  const list = [
    { id: 'm', title: '月度', cadence: 'monthly' },
    { id: 'd2', title: '日报B', cadence: 'daily' },
    { id: 'w', title: '周报', cadence: 'weekly' },
    { id: 'd1', title: '日报A', cadence: 'daily' },
  ]
  assert.deepEqual(list.sort(compareTemplates).map(t => t.id), ['d1', 'd2', 'w', 'm'])
})

test('compareTemplates falls back to timing.kind for JSON templates', () => {
  const a = { id: 'a', title: 'A', timing: { kind: 'daily' } }
  const b = { id: 'b', title: 'B', timing: { kind: 'cron' } }
  assert.ok(compareTemplates(a, b) < 0, 'daily sorts before cron/monthly')
})


test('readReport resolves the same dated files listReports shows', () => {
  const { root, done } = workspace()
  try {
    mkdirSync(join(root, 'reports'), { recursive: true })
    writeFileSync(join(root, 'reports', '2026-12-04-custom.md'), '# Custom\n共 1 条\n', 'utf8')
    const listed = listReports(join(root, 'reports'))
    assert.equal(listed.length, 1)
    assert.equal(listed[0].title, 'Custom')
    assert.match(readReport(join(root, 'reports'), '2026-12-04'), /Custom/)
  } finally { done() }
})

test('listReports enriches rows with category, digest and mtime', () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-report-cards-'))
  try {
    mkdirSync(join(root, 'reports'), { recursive: true })
    writeFileSync(join(root, 'reports', '2026-12-05-weekly-research.md'),
      '# 本周结论\n\n共 12 条\n\n世界模型进入多模态阶段，三条主线同时推进。\n', 'utf8')
    const [row] = listReports(join(root, 'reports'))
    assert.equal(row.category, 'weekly')
    assert.match(row.summary, /世界模型进入多模态阶段/)
    assert.ok(row.createdAt && !Number.isNaN(Date.parse(row.createdAt)))
    assert.equal(row.items, 12)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('reportCategory classifies known names and defaults to daily', () => {
  assert.equal(reportCategory('2026-12-05-digital-twin-intel.md'), 'daily')
  assert.equal(reportCategory('2026-12-05-weekly-research.md'), 'weekly')
  assert.equal(reportCategory('2026-12-2026-deepdive.md'), 'monthly')
  assert.equal(reportCategory('2026-12-05-monitor-review.md'), 'monitor')
  assert.equal(reportCategory('2026-12-15-pictorial-bedtime-story.md'), 'pictorial')
  // A story report written before the pictorial rename carries the research
  // slug but must still land in the picture-card bucket, not with research.
  assert.equal(reportCategory('2026-12-15-research-bedtime-story.md'), 'pictorial')
  assert.equal(reportSummary('# T\n共 3 条\n\n> quote\n**重点**：一句话摘要，说明当天最有价值的事实。'),
    '重点：一句话摘要，说明当天最有价值的事实。')
  assert.equal(reportSummary('# T\n- **来源：** 媒体 A · 2026-12-04\n这是一段真正的正文摘要，长度足够被采纳。'),
    '这是一段真正的正文摘要，长度足够被采纳。')
})

test('reportSummary produces a 150-200 character digest from highlights', () => {
  const text = [
    '# Report',
    '共 20 条',
    '## 当日要点',
    '- **主线一：具身智能资本转向核心部件**：头部整机融资退潮，大脑与传感器环节逆势获投，份额向少数公司集中，交付里程碑成为新的分水岭。',
    '- **主线二：仿真资产向 Physical AI 迁移**：既有数字孪生平台把场景库与真值数据打包为训练底座，跨行业复用成为主要变现路径。',
    '- **主线三：世界模型开源化**：多模态训练成本下降，开源权重与评测基准同时推进，研究门槛进一步降低。',
    '## 数字孪生（6 条）',
    '### 1. 某公司在深圳发布新平台',
    '- **来源：** 媒体 A · 2026-12-05',
  ].join('\n')
  const summary = reportSummary(text)
  assert.ok(summary.length >= 150 && summary.length <= 200, 'digest length was ' + summary.length)
  assert.ok(summary.includes('主线一'))
  assert.ok(!summary.includes('来源'))
  assert.ok(!summary.includes('#'))
})

test('listReports includes weekly and monthly report kinds with openable keys', () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-report-kinds-'))
  try {
    mkdirSync(join(root, 'reports'), { recursive: true })
    for (const [name, body] of [
      ['2026-12-05-digital-twin-intel.md', '# Daily\n共 10 条\n\n正文内容足够长用于摘要提取与验证。'],
      ['2026-W02-research-brief.md', '# Weekly\n共 8 条\n\n周报正文内容足够长用于摘要提取与验证。'],
      ['2026-12-deepdive.md', '# Monthly\n共 20 条\n\n月报正文内容足够长用于摘要提取与验证。'],
    ]) writeFileSync(join(root, 'reports', name), body, 'utf8')
    const rows = listReports(join(root, 'reports'))
    assert.equal(rows.length, 3)
    const kinds = Object.fromEntries(rows.map(r => [r.date, r]))
    assert.equal(kinds['2026-12-05'].category, 'daily')
    assert.equal(kinds['2026-W02'].category, 'weekly')
    assert.equal(kinds['2026-12'].category, 'monthly')
    for (const row of rows) {
      assert.ok(row.key.endsWith('.md') === false)
      assert.match(readReport(join(root, 'reports'), row.key), /^# /)
    }
    assert.match(readReport(join(root, 'reports'), '2026-12-05'), /Daily/)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('listReports orders by generation time, not by filename period', () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-report-order-'))
  try {
    mkdirSync(join(root, 'reports'), { recursive: true })
    // A weekly brief carries a January period but is the newest file; a daily
    // report carries a December date but was produced earlier. Time must win.
    const spec = [
      ['2026-W02-research-brief.md', '2026-12-05T06:17:00'],
      ['2026-12-05-digital-twin-intel.md', '2026-12-05T03:14:00'],
      ['2026-12-deepdive.md', '2026-12-04T15:15:00'],
      ['2026-12-04-digital-twin-intel.md', '2026-12-04T02:00:00'],
    ]
    for (const [name, stamp] of spec) {
      const full = join(root, 'reports', name)
      writeFileSync(full, '# T\n共 1 条\n\n这一段正文足够长，用于摘要提取与排序验证。\n', 'utf8')
      const at = new Date(stamp + '+08:00')
      utimesSync(full, at, at)
    }
    const keys = listReports(join(root, 'reports')).map(r => r.key)
    assert.deepEqual(keys, [
      '2026-W02-research-brief',
      '2026-12-05-digital-twin-intel',
      '2026-12-deepdive',
      '2026-12-04-digital-twin-intel',
    ])
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('buildHeatmap with months spans the first of the month 12 months back', () => {
  const cells = buildHeatmap([], { months: 12, today: new Date('2026-12-05T12:00:00+08:00') })
  assert.equal(cells[0].date, '2025-12-01', 'window starts on the first of the month, 12 months back')
  assert.equal(cells[cells.length - 1].date, '2026-12-05', 'window ends today')
  assert.equal(cells.length, 370, 'Dec 1 2025 through Dec 5 2026 is 370 days')
})

test('summarizeHeatmap sums every count across cells', () => {
  const cells = [
    { total: 2, success: 1, failed: 1 },
    { total: 0, success: 0, failed: 0 },
    { total: 5, success: 5, failed: 0 },
  ]
  assert.deepEqual(summarizeHeatmap(cells), { total: 7, success: 6, failed: 1 })
  assert.deepEqual(summarizeHeatmap([]), { total: 0, success: 0, failed: 0 })
})

test('buildHeatmap year mode spans Jan 1 to Dec 31 and flags future days', () => {
  const cells = buildHeatmap([
    { startedAt: '2026-01-02T08:00:00+08:00', status: 'success', errorCount: 0 },
  ], { year: true, today: new Date('2026-12-05T12:00:00+08:00') })
  assert.equal(cells[0].date, '2026-01-01', 'the window starts on Jan 1')
  assert.equal(cells[cells.length - 1].date, '2026-12-31', 'the window ends on Dec 31')
  assert.equal(cells.length, 365, '2026 is not a leap year')
  const jan2 = cells.find(c => c.date === '2026-01-02')
  assert.equal(jan2.total, 1, 'real run counted')
  assert.equal(jan2.future, false, 'a past day is not future')
  const dec20 = cells.find(c => c.date === '2026-12-20')
  assert.equal(dec20.future, true, 'a day after today is flagged future')
  assert.equal(dec20.total, 0)
})

test('reportDigest pulls a summary and item titles from a daily report', () => {
  const md = [
    '## 数字孪生·物理AI·世界模型 行业情报 2026-12-05 📰',
    '> 2026-12-05 | 共 2 条 | 数据源：RSS',
    '### 1. 某公司发布新平台 🏗️',
    '- **来源：** 媒体 A · 2026-12-05',
    '- **链接：** [阅读原文](https://x)',
    '这是一段足够长的摘要正文，用来验证摘要提取。',
    '### 2. 世界模型开源 🤖',
    '- **来源：** 媒体 B · 2026-12-05',
  ].join('\n')
  const d = reportDigest(md)
  assert.ok(d.summary.length > 0)
  assert.equal(d.items.length, 2)
  assert.equal(d.items[0].title, '某公司发布新平台')
  assert.match(d.items[0].source, /媒体 A/)
})

test('renderReportHtml wraps markdown into a readable html document', () => {
  const html = renderLegacyReportHtml({ title: 'T', markdown: '## 标题\n\n### 条目\n- **来源：** 媒体 A', date: '2026-12-05' })
  assert.match(html, /<article class="report">/)
  assert.match(html, /article\.report\{[^}]*max-width:60rem/, 'long lines stay within a readable measure')
  // The page is embedded in the board panel, so its own chrome must stay tight.
  assert.match(html, /article\.report\{[^}]*padding:14px 12px/, 'report padding must stay small')
  assert.match(html, /<h2>标题<\/h2>/)
  assert.match(html, /<strong>来源：<\/strong>/)
  assert.match(markdownToHtml('- a\n- b'), /<ul>\n<li>a<\/li>\n<li>b<\/li>\n<\/ul>/)
})

test('reportPeriod extracts the period token from a report key', () => {
  assert.equal(reportPeriod('2026-12-05-digital-twin-intel'), '2026-12-05')
  assert.equal(reportPeriod('2026-W02-research-brief'), '2026-W02')
  assert.equal(reportPeriod('2026-12-deepdive'), '2026-12')
})

test('report html has no duplicate meta header and keeps quote hierarchy', () => {
  const markdown = [
    '## 标题',
    '',
    '> 今日判断：一句话结论。',
    '',
    '> 2026-12-06 | 共 21 条 | 数据源：A/B',
    '',
    '### 1. 条目 🏭',
    '> 影响：次要说明。',
    '正文（[来源](https://example.com/a)，2026-12-06）。',
    '> 旁注：更次要。',
  ].join('\n')
  const html = renderLegacyReportHtml({ title: 'T', markdown, date: '2026-12-06', kind: '日报' })
  assert.equal(/<blockquote>2026-12-06 · 日报<\/blockquote>/.test(html), false, 'no duplicate date/kind header')
  assert.ok(html.includes('q-lead'), 'conclusion quote must be classified')
  assert.ok(html.includes('q-impact'), 'impact quote must be classified')
  assert.ok(html.includes('q-note'), 'note quote must be classified')
  assert.ok(html.includes('q-meta'), 'data line must be a colophon')
  assert.match(html, /--r-fs-label:11px/, 'type scale must mirror am (label 11px)')
  assert.match(html, /q-meta\{[^}]*var\(--r-fs-label\)/, 'meta must use the smallest label size')
  assert.match(html, /--r-ink-3:#8b929e/, 'must expose an ink-3 muted level')
  assert.equal(/blockquote\{margin:0 0 20px[^}]*background:#f1f5ff/.test(html), false, 'impact/note must not share the conclusion card style')
})

test('report html drops empty bullets and keeps section headings readable', () => {
  const html = renderLegacyReportHtml({ title: 'T', markdown: '## 标题\n\n#### 事件链\n- \n-  -\n- 真实条目', date: '2026-12-06' })
  assert.equal((html.match(/<li>/g) || []).length, 1, 'empty bullets must not render')
  assert.ok(html.includes('<li>真实条目</li>'))
  // Section labels sit below body text and carry no rule: they must not read as
  // a second title bar under the item heading.
  assert.match(html, /\.item-section h4\{font-size:var\(--r-fs-text\)/, 'a label h4 must keep the small section size')
  assert.equal(/h4\{[^}]*border-bottom/.test(html), false, 'h4 must not draw a rule')
  assert.equal(html.includes('h3::before'), false, 'h3 must carry no marker glyph')
  assert.equal(/h3\{[^}]*border-left/.test(html), false, 'the coloured rail must be gone')
  assert.equal(html.includes('▷'), false, 'no triangle marker anywhere')
})

test('report typography: item title and prose are larger, sections are indented', () => {
  const md = [
    '## 标题',
    '',
    '> 报告结论一句话。',
    '',
    '> 2026-W49 · 共 2 个主题',
    '',
    '### 1. 🏭 主题标题',
    '主题自己的结论，应是正文。',
    '#### 事件链',
    '- 12-04 某事件（[来源](https://example.com/a)，2026-12-04）',
    '#### 影响判断',
    '影响正文。',
  ].join('\n')
  const html = renderLegacyReportHtml({ title: 'T', markdown: md, date: '2026-W49' })
  // Report lead keeps the card; the data line is meta, not a second card.
  // Count rendered elements, not CSS mentions: the stylesheet also names the class.
  assert.equal((html.match(/<blockquote class="q-lead">/g) || []).length, 1, 'exactly one report lead card')
  assert.match(html, /--r-fs-lead:17px/, 'the lead must be two steps above body text')
  assert.ok(html.includes('q-meta'), 'the data line is a colophon')
  // The topic's own conclusion is prose, not a callout.
  assert.equal(html.includes('q-topic-lead'), false, 'topic lead must not be a callout')
  // A topic lead written as plain markdown prose renders as the item's own
  // paragraph (larger body), never as a callout.
  assert.ok(html.includes('主题自己的结论，应是正文。'))
  assert.equal(/<blockquote[^>]*>[^<]*主题自己的结论/.test(html), false, 'topic lead must not be a quote')
  // h4 sections are nested in an indent container.
  assert.ok(html.includes('<div class="item-section">'), 'sections must be wrapped')
  // Two levels: the item prose indents once, the section block indents again.
  assert.match(html, /p\.item-body\{[^}]*margin:10px 0 10px 16px/, 'item prose indents one level')
  assert.match(html, /\.item-section\{margin-left:16px/, 'sections share the secondary indent level')
  assert.match(html, /\.item-section h4\{font-size:var\(--r-fs-text\)/, 'section labels are one step larger')
  assert.match(html, /\.item-section p\{line-height:1\.7/, 'section prose uses calmer leading')
  // Item title and prose are one step larger than the section body.
  assert.match(html, /--r-fs-item-title:17px/)
  assert.match(html, /--r-fs-item-body:15px/)
  assert.match(html, /p\.item-body\{font-size:var\(--r-fs-item-body\)/)
})

test('a trailing category emoji is moved before the title at render time', () => {
  const html = renderLegacyReportHtml({ title: 'T', markdown: '### 1. 标题文字 🤖', date: '2026-12-06' })
  assert.ok(html.includes('<h3>1. 🤖 标题文字</h3>'), 'emoji must render before the title text')
  assert.equal(html.includes('标题文字 🤖'), false, 'trailing emoji must not survive')
  // A heading without an emoji is left exactly as written.
  const plain = renderLegacyReportHtml({ title: 'T', markdown: '### 2. 没有表情的标题', date: '2026-12-06' })
  assert.ok(plain.includes('<h3>2. 没有表情的标题</h3>'))
})

test('digest reads an inline citation when the report no longer has a 来源 line', () => {
  const md = [
    '## 数字孪生·物理AI·世界模型 行业情报 2026-12-06 📰',
    '',
    '### 1. 🤖 某公司发布新平台',
    '正文一句话（[36氪](https://example.com/a)，2026-12-04，一手）。',
    '',
    '### 2. 🌍 旧格式条目',
    '- **来源：** 媒体 B · 2026-12-05',
    '旧格式正文。',
  ].join('\n')
  const d = reportDigest(md)
  assert.equal(d.items[0].source, '36氪', 'inline citation must yield the link label')
  assert.equal(d.items[1].source, '媒体 B', 'legacy 来源 line must still work')
})

test('a document title emoji moves to the front, entries keep their own rule', () => {
  const trailing = renderLegacyReportHtml({ title: 't', markdown: '## 行业情报 2026-12-06 📰', date: '2026-12-06' })
  assert.ok(trailing.includes('<h2>📰 行业情报 2026-12-06</h2>'), 'trailing title emoji must move to the front')
  const leading = renderLegacyReportHtml({ title: 't', markdown: '## 📰 行业情报 2026-12-06', date: '2026-12-06' })
  assert.ok(leading.includes('<h2>📰 行业情报 2026-12-06</h2>'), 'a leading title emoji stays put')
  // The page <title> and list rows carry the words only, never the decoration.
  assert.equal(reportTitle('## 📰 行业情报 2026-12-06', 'x'), '行业情报 2026-12-06')
  assert.equal(reportTitle('## 行业情报 2026-12-06 📰', 'x'), '行业情报 2026-12-06')
})

test('an item main line is indented prose, not a quote, and drops its prefix', () => {
  const md = ['### 1. 🤖 标题', '> 影响：为什么重要', '正文段落。', '> 旁注：注。'].join('\n')
  const html = renderLegacyReportHtml({ title: 't', markdown: md, date: '2026-12-06' })
  assert.equal(html.includes('影响：'), false, 'the 影响 prefix must be gone')
  assert.equal(/<blockquote class="q-impact">/.test(html), false, 'the main line must not be a quote')
  assert.ok(html.includes('<p class="item-body">为什么重要</p>'), 'the main line is indented prose')
  assert.match(html, /p\.item-body\{[^}]*font-size:var\(--r-fs-item-body\)/, 'main line is larger than section text')
  // A daily item has no h4 sections, so nothing may be wrapped in a section box.
  assert.equal(html.includes('class="item-section"'), false, 'daily items carry no section wrapper')
})

test('every paragraph before the first h4 belongs to the item main content', () => {
  const daily = renderLegacyReportHtml({
    title: 't',
    markdown: '### 1. 🤖 标题\n主内容第一段。\n主内容第二段。\n> 旁注：注。',
    date: '2026-12-06',
  })
  assert.equal((daily.match(/class="item-body"/g) || []).length, 2, 'both main paragraphs indent')
  // A topic report stops the lead at its first section heading.
  const weekly = renderLegacyReportHtml({
    title: 't',
    markdown: '### 1. 🤖 主题\n结论段。\n#### 事件链\n- 条目',
    date: '2026-12-06',
  })
  assert.equal((weekly.match(/class="item-body"/g) || []).length, 1, 'only the lead paragraph sizes up')
})

test('every item paragraph is indented prose, and a note indents with it', () => {
  const md = ['### 1. 🤖 标题', '主内容第一段。', '主内容第二段。', '> 旁注：注。'].join('\n')
  const html = renderLegacyReportHtml({ title: 't', markdown: md, date: '2026-12-06' })
  assert.equal((html.match(/class="item-body"/g) || []).length, 2, 'both item paragraphs take the prose size')
  assert.match(html, /p\.item-body\{[^}]*margin:10px 0 10px 16px/, 'item prose indents one level')
  assert.match(html, /blockquote\.q-note\{margin:8px 0 0 16px/, 'the note starts at the prose indent')
})

test('section content indents deeper than the item prose', () => {
  const md = ['### 1. 🤖 主题', '结论段。', '#### 事件链', '- 条目'].join('\n')
  const html = renderLegacyReportHtml({ title: 't', markdown: md, date: '2026-12-06' })
  assert.ok(html.includes('<div class="item-section">'), 'an h4 opens a section wrapper')
  // Secondary content sits at the same depth as a daily item's note (16px).
  assert.match(html, /\.item-section\{margin-left:16px/, 'sections use the shared secondary indent')
  assert.match(html, /\.item-section blockquote\.q-note\{margin-left:0/, 'a note inside a section does not double-indent')
})

test('a bare quote under a topic heading renders as the topic main line, not a quote', () => {
  // Regression: the W50 weekly wrote every topic's main line as a bare `>`
  // quote; the contract wants it as plain prose, so the renderer repairs the
  // shape by position instead of demoting it to a grey quote.
  const md = [
    '### 1. 🏭 主题标题',
    '> 主题主内容一句话，被 writer 误写成引用块。',
    '#### 事件链',
    '- 条目',
    '> 旁注：口径说明。',
  ].join('\n')
  const html = renderLegacyReportHtml({ title: 't', markdown: md, date: '2026-W50' })
  assert.ok(html.includes('<p class="item-body">主题主内容一句话，被 writer 误写成引用块。</p>'),
    'the bare main-line quote renders as indented prose')
  assert.ok(html.includes('blockquote class="q-note"'), 'the labelled note stays a note')
  assert.equal(/blockquote[^>]*>主题主内容/.test(html), false, 'the main line must not stay a quote')
})

test('a quote between topic sections stays a neutral quote', () => {
  // Inside an h4 section the topic-lead window is closed: an unlabelled quote
  // there is an ordinary quotation, not the topic main line.
  const md = [
    '### 1. 🏭 主题标题',
    '主内容段落。',
    '#### 影响判断',
    '> 无前缀的普通引用文字。',
  ].join('\n')
  const html = renderLegacyReportHtml({ title: 't', markdown: md, date: '2026-W50' })
  assert.ok(html.includes('blockquote class="q-quote"'), 'section quotes stay neutral quotes')
})

test('a monthly content h4 anchors its prose instead of sinking into a small section', () => {
  // Regression: in the 2026-12 deepdive every h4 (趋势1、转折点2、上期 T1…)
  // opened a small-type section block, so ten-page sections rendered as
  // 12px grey labels over stacked paragraphs.
  const md = [
    '### 🧭 本月结论与跨月趋势',
    '章节导语段落。',
    '#### 趋势1 · 物理AI条目数第一（推断，置信度 medium）',
    '趋势主内容段落，带 **27** 条关键数字。',
    '影响判断（推断，置信度 medium）：短期看发布会数量还会涨。',
    '反例与不确定性：429 台是单公司单月销量。',
    '观察指标：物理AI verified 占比是否到 20%。',
  ].join('\n')
  const html = renderLegacyReportHtml({ title: 't', markdown: md, date: '2026-12' })
  assert.ok(html.includes('<h4>趋势1 · 物理AI条目数第一（推断，置信度 medium）</h4>'),
    'a content h4 keeps its own title text')
  assert.ok(html.includes('<p class="item-body">趋势主内容段落，带 <strong>27</strong> 条关键数字。</p>'),
    'prose under a content h4 reads as main content, not a buried section')
  assert.ok(html.includes('<h4>影响判断（推断，置信度 medium）</h4>'),
    'a prefixed paragraph is promoted to a section label')
  assert.ok(html.includes('<p>短期看发布会数量还会涨。</p>'), 'the prefixed body becomes the section paragraph')
  assert.equal((html.match(/<div class="item-section">/g) || []).length, 3,
    'each labelled block opens its own section')
})

test('report reading experience: bold facts highlight, paragraphs indent, lines stay bounded', () => {
  const html = renderLegacyReportHtml({ title: 't', markdown: '正文 **84** 条。', date: '2026-12' })
  assert.match(html, /strong\{color:var\(--r-accent\)/, 'bold facts read as the highlighted layer')
  assert.match(html, /p\{margin:9px 0;text-indent:2em\}/, 'body paragraphs open with a two-character indent')
  assert.match(html, /article\.report\{[^}]*max-width:60rem/, 'long lines stay within a readable measure')
  assert.match(html, /h4\{font-size:var\(--r-fs-heading\)/, 'a content h4 is a real subheading')
})

test('the list summary comes from the report lead, not the first item', () => {
  const md = [
    '## 📰 行业情报 2026-12-06',
    '> 全篇结论一句话，说明今天最值得记住的变化。',
    '',
    '> 2026-12-06 | 共 1 条 | 数据源：某媒体',
    '',
    '### 1. 🤖 某条目',
    '这是该条目为何重要的说明文字，不应成为全篇摘要。',
    '正文段落（[来源](https://example.com/a)，2026-12-04）。',
  ].join('\n')
  const summary = reportSummary(md)
  assert.ok(summary.includes('全篇结论'), 'summary must use the report lead')
  assert.equal(summary.includes('为何重要'), false, 'an item line must not become the summary')
  assert.equal(reportItemCount(md), 1)
})

test('the Feishu send script resolves from the plugin, not from a workspace', async () => {
  // The script is a tool the plugin ships, not a run artifact: a workspace that
  // never carried a copy must not make the test-send fail with "Cannot find
  // module". This is what happened after the storage refactor.
  const { findSendScript } = await import('../lib/plugin-page/service/feishu.js')
  const resolved = findSendScript('/tmp/a-workspace-with-no-scripts')
  assert.ok(resolved.endsWith(join('scripts', 'dsh_feishu_send.mjs')), 'it names the script')
  assert.equal(existsSync(resolved), true, 'and the file it names actually exists')
})


test('a report may name its period last', () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-report-period-last-'))
  try {
    mkdirSync(join(root, 'reports'), { recursive: true })
    writeFileSync(join(root, 'reports', 'policy-daily-2026-W50.md'), '# 政策日报\n共 8 条\n\n本周政策要点。\n', 'utf8')
    writeFileSync(join(root, 'reports', '2026-W02-research-brief.bak-20261207-0600.md'), '# 备份\n', 'utf8')
    const listed = listReports(join(root, 'reports'))
    assert.equal(listed.length, 1, 'a backup file is never a report')
    assert.equal(listed[0].file, 'policy-daily-2026-W50.md')
    assert.equal(listed[0].date, '2026-W50')
    assert.match(readReport(join(root, 'reports'), 'policy-daily-2026-W50'), /政策日报/)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('reportPeriodOf accepts both shapes and rejects backups', () => {
  assert.equal(reportPeriodOf('2026-12-05-digital-twin-intel.md'), '2026-12-05')
  assert.equal(reportPeriodOf('2026-W02-research-brief.md'), '2026-W02')
  assert.equal(reportPeriodOf('policy-daily-2026-W50.md'), '2026-W50')
  assert.equal(reportPeriodOf('2026-12-deepdive.md'), '2026-12')
  assert.equal(reportPeriodOf('2026-W02-research-brief.bak-20261207-0600.md'), undefined)
  assert.equal(reportPeriodOf('operation-log.md'), undefined)
})
