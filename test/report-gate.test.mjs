import test from 'node:test'
import assert from 'node:assert/strict'
import { checkDailyReport, countEntries, categoriesPresent, entriesMissingSource } from '../lib/automation/reports/report-gate.js'

const entry = (emoji, i) => `- ${emoji} 条目${i} [来源](https://example.com/${i})`

function goodReport() {
  const lines = []
  for (let i = 0; i < 16; i++) lines.push(entry('🏭', i))
  lines.push(entry('🤖', 'a'), entry('🌍', 'b'), entry('🔗', 'c'))
  return lines.join('\n')
}

test('a complete report passes every observable check', () => {
  const verdict = checkDailyReport(goodReport())
  assert.equal(verdict.ok, true, JSON.stringify(verdict.failures))
  assert.equal(verdict.entries, 19)
  assert.deepEqual(verdict.categories.sort(), ['cross', 'digital-twin', 'physical-ai', 'world-model'])
})

test('the gate rejects a count outside the agreed range', () => {
  const few = checkDailyReport([entry('🏭', 1), entry('🤖', 2), entry('🌍', 3), entry('🔗', 4)].join('\n'))
  assert.equal(few.ok, false)
  assert.ok(few.failures.some(f => f.code === 'too_few_entries'))

  const many = checkDailyReport(Array.from({ length: 30 }, (_, i) => entry('🏭', i)).join('\n'))
  assert.ok(many.failures.some(f => f.code === 'too_many_entries'))
})

test('the gate rejects an entry without a source link', () => {
  const text = goodReport() + '\n- 🏭 这条没有链接'
  const verdict = checkDailyReport(text)
  assert.ok(verdict.failures.some(f => f.code === 'missing_source'))
  assert.equal(entriesMissingSource(text).length, 1)
})

test('the gate rejects a missing category', () => {
  const text = Array.from({ length: 16 }, (_, i) => entry('🏭', i)).join('\n')
  const verdict = checkDailyReport(text)
  assert.ok(verdict.failures.some(f => f.code === 'missing_category'))
  assert.deepEqual(categoriesPresent(text), ['digital-twin'])
})

test('category mentions in prose do not count as real coverage', () => {
  const text = [
    '## 🏭 数字孪生栏目',
    '',
    '- 🏭 唯一真实条目 [来源](https://example.com/1)',
    '正文提到 🤖 物理 AI、🌍 世界模型与 🔗 跨主题，但它们只是说明。',
    '- 这里也提到 🤖 和 世界模型，但不在行首。',
    '## 关于数字孪生日报的说明',
  ].join('\n')
  assert.deepEqual(categoriesPresent(text), ['digital-twin'])
  const daily = Array.from({ length: 16 }, (_, i) => entry('🏭', i)).join('\n')
    + '\n正文提到 🤖 物理 AI、🌍 世界模型、🔗 跨主题。'
  const verdict = checkDailyReport(daily)
  assert.ok(verdict.failures.some(failure => failure.code === 'missing_category'),
    'mentions outside a structural line start must not satisfy coverage')
})

test('heading, numbered-heading and bullet category markers all count once', () => {
  const text = [
    '## 🏭 栏目',
    '### 1. 🤖 标题',
    '- 🌍 条目',
    '- 🔗 另一条',
    '## 跨主题：正文标签',
  ].join('\n')
  assert.deepEqual(categoriesPresent(text), ['digital-twin', 'physical-ai', 'world-model', 'cross'])
})

test('the gate rejects markdown tables and rules', () => {
  const withTable = goodReport() + '\n| a | b |\n|---|---|\n| 1 | 2 |'
  assert.ok(checkDailyReport(withTable).failures.some(f => f.code === 'forbidden_markup'))

  const withRule = goodReport() + '\n\n---\n\n后记'
  assert.ok(checkDailyReport(withRule).failures.some(f => f.code === 'forbidden_markup'))
})

test('the gate only counts entries that carry a dated source', () => {
  // A plain bullet is prose, not an entry, and must not inflate the count.
  const text = '- 这是一句说明\n- 另一句\n' + goodReport()
  assert.equal(countEntries(text), 19)
})

test('the gate understands numbered entries with separate source and link bullets', () => {
  const lines = ['## 行业情报']
  const add = (emoji, i) => lines.push(
    `### ${i}. ${emoji} 条目${i}`,
    `- **来源：** 来源 ${i}`,
    `- **链接：** [阅读原文](https://example.com/${i})`,
  )
  for (let i = 1; i <= 16; i += 1) add('🏭', i)
  add('🤖', 17); add('🌍', 18); add('🔗', 19)
  const verdict = checkDailyReport(lines.join('\n'))
  assert.equal(verdict.ok, true, JSON.stringify(verdict.failures))
  assert.equal(verdict.entries, 19)
  assert.deepEqual(verdict.categories.sort(), ['cross', 'digital-twin', 'physical-ai', 'world-model'])
})

test('a topic report is not held to the daily entry bounds', () => {
  // Five topics with sources: valid as a research brief, invalid as a news list.
  const lines = ['## 数字孪生·物理AI·世界模型 研究报告 2026-W02 📰', '', '> 核心判断一句话。', '']
  for (let i = 1; i <= 5; i += 1) {
    lines.push(`### ${i}. 🏭 主题${i}`)
    lines.push(`正文（[来源](https://example.com/${i})，2026-12-0${i}）。`)
    lines.push('')
  }
  const md = lines.join('\n')
  assert.equal(checkDailyReport(md).ok, false, 'daily rules must still reject five entries')
  assert.equal(checkDailyReport(md, { kind: 'weekly' }).ok, true, 'a topic report is valid with five sections')
})
