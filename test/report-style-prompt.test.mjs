import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { DAILY_CATEGORIES } from '../lib/automation/reports/report-gate.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PATCH = join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml')
const SKILL = join(ROOT, 'preset/dsh-dti-intel/skills/dti-report-templates/SKILL.md')
const DAILY_SKILL = join(ROOT, 'preset/dsh-dti-intel/skills/dti-report-daily/SKILL.md')
const RESEARCH_SKILL = join(ROOT, 'preset/dsh-dti-intel/skills/dti-report-research/SKILL.md')

function blockFor(text, id) {
  const marker = '        id: ' + id
  const start = text.indexOf(marker)
  assert.ok(start >= 0, 'missing block ' + id)
  const next = text.indexOf('\n    - id: preset-', start)
  return next < 0 ? text.slice(start) : text.slice(start, next)
}

test('daily writer persona carries the de-AI writing voice and visual hierarchy', async () => {
  const text = await readFile(PATCH, 'utf8')
  const block = blockFor(text, 'dti-daily-writer')
  for (const marker of ['# WRITING VOICE', '禁止套话', '先事实后判断', '# LAYOUT', 'dti-report-daily', '旁注', '关键数字', '🏭']) {
    assert.ok(block.includes(marker), 'daily writer missing ' + marker)
  }
})

test('monitor tasks are routed away from the 15-25 item daily template', async () => {
  const text = await readFile(PATCH, 'utf8')
  const writer = blockFor(text, 'dti-daily-writer')
  assert.ok(writer.includes('分类为 monitor'), 'daily writer must recognise monitor tasks')
  assert.ok(writer.includes('不套用 15-25 条与四类计数'), 'monitor tasks must not be forced into the news digest bounds')
  assert.ok(writer.includes('无新增'), 'monitor tasks must state empty categories honestly')
  const main = blockFor(text, 'dsh-dti-intel')
  assert.ok(main.includes('分类为 monitor'), 'the lead must route monitor tasks to the template-driven watch list')
  const skill = await readFile(join(ROOT, 'preset/dsh-dti-intel/skills/dti-orchestration/SKILL.md'), 'utf8')
  assert.ok(skill.includes('分类为 monitor'), 'the orchestration skill must carry the monitor exception')
})

test('research writer persona carries the report hierarchy and citation rules', async () => {
  const text = await readFile(PATCH, 'utf8')
  const block = blockFor(text, 'dti-research-writer')
  for (const marker of ['# WRITING VOICE', '禁止套话', '# LAYOUT', 'dti-report-research', '反例与不确定性', '观察指标', '# CITATION & HIERARCHY', '（[来源名](url)，YYYY-MM-DD，一手/二手）']) {
    assert.ok(block.includes(marker), 'research writer missing ' + marker)
  }
})

test('report template skill keeps the shared style and citation protocol', async () => {
  const skill = await readFile(SKILL, 'utf8')
  for (const marker of ['去 AI 味', '禁止套话', '旁注', '关键数字用 **加粗**', '（[来源名](url)，YYYY-MM-DD）', '格式 lint']) {
    assert.ok(skill.includes(marker), 'report skill missing ' + marker)
  }
  // The renderer keys off these prefixes; a renamed prefix would silently
  // collapse the hierarchy back into one flat quote style.
  // Only the note keeps a quote prefix; the main line is prose and the report
  // lead is identified by position, so neither may be documented as a prefix.
  assert.ok(skill.includes('> 旁注：'), 'report skill must document the note prefix')
  assert.equal(skill.includes('> 今日判断：'), false, 'lead prefixes are banned in report examples')
  assert.equal(skill.includes('> 影响：'), false, 'the 影响 prefix is retired')
  assert.ok(skill.includes('不要写「影响：」前缀'), 'skill must state the prefix is retired')
})

test('the genre skills carry their own visual hierarchy and category emoji', async () => {
  const daily = await readFile(DAILY_SKILL, 'utf8')
  assert.ok(daily.includes('视觉层级'), 'daily skill must define the visual hierarchy')
  assert.ok(daily.includes('不要写「今日判断：」'), 'daily skill must ban the lead prefix')
  for (const category of DAILY_CATEGORIES) {
    assert.ok(daily.includes(category.emoji), `daily skill missing category emoji ${category.emoji}`)
    assert.ok(daily.includes(category.label), `daily skill missing category label ${category.label}`)
  }
  const research = await readFile(RESEARCH_SKILL, 'utf8')
  for (const marker of ['视觉层级', '事件链', '影响判断', '反例与不确定性', '观察指标']) {
    assert.ok(research.includes(marker), 'research skill missing ' + marker)
  }
})

test('daily skill puts the category emoji before the title text', async () => {
  const skill = await readFile(DAILY_SKILL, 'utf8')
  assert.ok(skill.includes('### N. 🏭 标题文字'), 'skill example must show the emoji before the title')
  assert.equal(skill.includes('### N. 标题文字 🏭'), false, 'skill must not keep the trailing-emoji example')
  assert.ok(/emoji 放在序号之后、标题文字之前/.test(skill), 'skill must state the placement rule')
})
