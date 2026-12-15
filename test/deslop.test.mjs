import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PATCH = join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml')
const DESLOP_SKILL = join(ROOT, 'preset/dsh-dti-intel/skills/dti-deslop/SKILL.md')
const TEMPLATE_SKILL = join(ROOT, 'preset/dsh-dti-intel/skills/dti-report-templates/SKILL.md')
const SCANNER = join(ROOT, 'pipeline/scan_ai_flavor.py')

/** Slice one preset block out of the patch so a marker in another role cannot pass. */
function blockFor(text, id) {
  const marker = '        id: ' + id
  const start = text.indexOf(marker)
  assert.ok(start >= 0, 'missing block ' + id)
  const next = text.indexOf('\n    - id: preset-', start)
  return next < 0 ? text.slice(start) : text.slice(start, next)
}

/** Run the scanner on a literal string and return its score and exit code. */
function scoreText(text, extra = []) {
  try {
    const out = execFileSync('python3', [SCANNER, '--text', text, '--json', ...extra], {
      cwd: ROOT,
      encoding: 'utf8',
    })
    return { score: JSON.parse(out).score, code: 0 }
  } catch (err) {
    // Exit code 1 is "over threshold", which still prints valid JSON.
    if (err.status === 1 && err.stdout) {
      return { score: JSON.parse(err.stdout).score, code: 1 }
    }
    throw err
  }
}

test('dti-deslop skill exists and carries the three-part protocol', async () => {
  const skill = await readFile(DESLOP_SKILL, 'utf8')
  for (const marker of [
    'name: dti-deslop',
    '语料层',
    '翻案腔',
    '三遍法',
    'scan_ai_flavor.py',
    '不碰',
    '格式契约',
  ]) {
    assert.ok(skill.includes(marker), 'deslop skill missing ' + marker)
  }
  // The boundary must be explicit: the skill may not invite rewriting facts.
  assert.ok(/数字、日期、链接、代码/.test(skill), 'skill must protect facts and markup')
})

test('writers must load dti-deslop and self-check with the scanner', async () => {
  const text = await readFile(PATCH, 'utf8')
  for (const id of ['dti-daily-writer', 'dti-research-writer']) {
    const block = blockFor(text, id)
    assert.ok(block.includes('# DESLOP'), id + ' missing # DESLOP section')
    assert.ok(block.includes('dti-deslop'), id + ' must reference the dti-deslop skill')
    assert.ok(block.includes('scan_ai_flavor.py'), id + ' must reference the scanner')
    assert.ok(block.includes('--report'), id + ' must show the scanner invocation')
  }
})

test('verifier treats the scan as a reference item, not a rejection ground', async () => {
  const text = await readFile(PATCH, 'utf8')
  const block = blockFor(text, 'dti-verifier')
  assert.ok(block.includes('# DESLOP'), 'verifier missing # DESLOP section')
  assert.ok(/参考项/.test(block), 'verifier must label the scan as a reference item')
  assert.ok(/不作为拒稿依据|不进入你的失败判定/.test(block), 'verifier must not reject on style alone')
})

test('lead gates publication on the score without overriding factual checks', async () => {
  const text = await readFile(PATCH, 'utf8')
  const block = blockFor(text, 'dsh-dti-intel')
  assert.ok(block.includes('# DESLOP 验收口径'), 'lead missing the deslop acceptance rule')
  assert.ok(block.includes('scan_ai_flavor.py'), 'lead must reference the scanner')
  assert.ok(/事实/.test(block), 'lead must keep the factual veto intact')
})

test('template skill defers to dti-deslop instead of duplicating rules', async () => {
  const skill = await readFile(TEMPLATE_SKILL, 'utf8')
  assert.ok(skill.includes('dti-deslop'), 'template skill must point at dti-deslop')
  assert.ok(skill.includes('scan_ai_flavor.py'), 'template skill must reference the scanner')
})

test('scanner flags AI-flavored prose and passes plain reporting', () => {
  const slop = '首先，值得注意的是，在当今数字化转型的时代背景下，数字孪生技术正在赋能各行各业。'
    + '有研究表明，该技术可以显著提升效率。这不仅是技术的进步，更是产业范式的重塑。'
    + '综上所述，我们应该进一步优化生态闭环。希望这对你有帮助。'
  const clean = 'NVIDIA 在 2026 年 12 月 3 日发布了 Isaac Lab 2.0，把仿真到真机的迁移时间从 6 周压到 11 天。'
    + '官方博客给出的数据是 5000 个并行环境。这版支持 URDF 直接导入，但只覆盖四足与机械臂，人形还是走 OmniIsaac 老路径。'
    + '短期看对国内厂商影响有限，因为多数还在用 1.2 版本。'

  const bad = scoreText(slop)
  const good = scoreText(clean)
  assert.ok(bad.score >= 35, 'AI-flavored text should exceed the threshold, got ' + bad.score)
  assert.ok(good.score < 35, 'plain reporting should pass, got ' + good.score)
  // Reporting mode must never fail a run: the DSH recorder turns any
  // `[exit code: 1]` into COMMAND_FAILED, and a writer runs this repeatedly.
  assert.equal(bad.code, 0, 'reporting mode must exit 0 even over threshold')
  assert.equal(good.code, 0, 'plain reporting should exit 0')
})

test('scanner only fails a run in --strict mode', () => {
  const slop = '首先，值得注意的是，在当今数字化转型的时代背景下，数字孪生技术正在赋能各行各业。'
    + '有研究表明，该技术可以显著提升效率。这不仅是技术的进步，更是产业范式的重塑。'
    + '综上所述，我们应该进一步优化生态闭环。希望这对你有帮助。'
  const clean = 'NVIDIA 在 2026 年 12 月 3 日发布了 Isaac Lab 2.0，把迁移时间从 6 周压到 11 天。'

  const gated = scoreText(slop, ['--strict'])
  assert.equal(gated.code, 1, '--strict must exit 1 over threshold')
  const passing = scoreText(clean, ['--strict'])
  assert.equal(passing.code, 0, '--strict must exit 0 under threshold')
})

test('scanner leaves URLs and inline code out of the em dash count', () => {
  const text = '跑 `npm run build -- --watch` 后看 `https://example.com/a--b--c` 这个地址，正常。'
  const out = execFileSync('python3', [SCANNER, '--text', text, '--json'], { cwd: ROOT, encoding: 'utf8' })
  const result = JSON.parse(out)
  assert.equal(result.structure.em_dash.total, 0, 'dashes inside code and URLs must not count')
  assert.ok(result.protected_spans > 0, 'protected spans should be recorded')
})

test('scanner scores AI flavor by density, not raw count alone', () => {
  // Four stock phrases concentrated in a short brief should read as obvious AI
  // flavor even though the absolute count is small.
  const concentrated = '值得关注的是，该方案在当今数字化转型的背景下有效赋能了训练。'
    + '业内普遍认为，这标志着具有深远意义的里程碑。综上所述，数据规模成为关键抓手。'
  const result = scoreText(concentrated)
  assert.ok(result.score >= 35, 'concentrated stock phrasing should fail, got ' + result.score)
})

test('scanner does not penalize the emoji the report contract requires', () => {
  // Every entry heading carries a category emoji by contract; counting them as
  // "emoji as bullets" would fail every valid report.
  const report = [
    '## 📰 数字孪生情报 2026-12-08',
    '',
    '> 本期最值得记住的变化是迁移周期被压到两周以内。',
    '',
    '### 1. 🏭 NVIDIA 把迁移周期压到 11 天',
    '仿真到真机的迁移时间从 6 周降到 11 天（[NVIDIA Blog](https://example.com/a)，2026-12-03，一手）。',
    '',
    '### 2. 🤖 某厂商发布数据集',
    '数据集规模是 12 万条轨迹（[示例](https://example.com/b)，2026-12-04，二手）。',
  ].join('\n')
  const out = execFileSync('python3', [SCANNER, '--text', report, '--json'], { cwd: ROOT, encoding: 'utf8' })
  const result = JSON.parse(out)
  // Emoji are reported but never scored: the same text with every emoji removed
  // must land on the same score, and the count is still visible for reference.
  const plain = report.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
  const plainOut = execFileSync('python3', [SCANNER, '--text', plain, '--json'], { cwd: ROOT, encoding: 'utf8' })
  const plainResult = JSON.parse(plainOut)
  assert.ok(result.structure.emoji > 0, 'the emoji count is still reported')
  assert.equal(result.score, plainResult.score, 'emoji must not change the score')
  assert.ok(result.score < 35, 'a contract-compliant report should pass, got ' + result.score)
})

test('scanner does not penalize the bold the report contract asks for', () => {
  // The contract tells writers to bold key numbers, so a 15-entry daily carries
  // dozens of `**`. A fixed count cap would flag every valid report; only bold
  // *density* is a style signal. Real dailies sit near 7-8 bold spans per 1000
  // characters, so this sample mirrors that: long entries, one or two bolds each.
  const entry = (n) => `### ${n}. 🏭 某厂商发布第 ${n} 项能力\n`
    + `该公司在 2026 年 12 月 ${n} 日披露了这项能力，单条规模是 **${n}0 万台**，`
    + `整体投入约为上一期的两倍，交付周期从六周压缩到十一天，团队规模没有明显变化，`
    + `客户集中在制造与物流两个行业，合同期限多为三年，验收标准以现场跑通为准（[来源](https://example.com/${n})，2026-12-0${n}，一手）。\n`
    + `这版支持 URDF 直接导入，但只覆盖四足与机械臂，人形仍走老路径，`
    + `短期看对已有仿真团队的厂商更友好，新团队的上手成本还没有公开披露，`
    + `官方只说会在明年一季度给出迁移工具，具体时间表未定。\n`
  const report = ['## 📰 数字孪生情报 2026-12-08', '', '> 本期变化集中在仿真效率。', '']
    .concat([1, 2, 3, 4, 5, 6, 7, 8].map(entry)).join('\n')
  const out = execFileSync('python3', [SCANNER, '--text', report, '--json'], { cwd: ROOT, encoding: 'utf8' })
  const result = JSON.parse(out)
  const boldNotes = result.structure.notes.filter(n => n.includes('加粗'))
  assert.equal(boldNotes.length, 0, 'contract-driven bold must not be flagged: ' + boldNotes.join('; '))
})
