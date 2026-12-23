import { test } from 'node:test'
import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { readFileSync, rmSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync, spawnSync } from 'node:child_process'
import { parseQaReport, qaReceiptAllowsMerge } from '../scripts/release-flow.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const QA_SKILL = join(ROOT, '.dsh', 'skills', 'dti-release-qa', 'SKILL.md')
const RELEASE_SKILL = join(ROOT, '.dsh', 'skills', 'dti-release', 'SKILL.md')
const SCRIPT = join(ROOT, 'scripts', 'release-flow.mjs')

function report(commit, verdict = 'PASS') {
  return [
    '## 1. 结论',
    verdict + ' —— 五道门全绿，无阻断项',
    '',
    '## 2. 基线',
    'commit ' + commit + ' / version 1.0.0 / node v24 / 宿主 0.3.0 / 变更范围 2 文件',
    '',
    '## 3. 门禁结果',
    '| 检查 | 命令 | 结果 | 证据 |',
    '| G1 | npm run build | PASS | ok |',
    '',
    '## 4. 问题清单',
    '无',
    '',
    '## 5. 未覆盖项',
    '无',
    '',
    '## 6. 放行条件',
    '无',
    '',
  ].join('\n')
}

function fails(args, cwd) {
  try {
    execFileSync(process.execPath, args, { cwd, stdio: 'pipe' })
    return ''
  } catch (error) {
    return String(error.stderr ?? error.message)
  }
}

test('dti-release-qa skill is discoverable at <name>/SKILL.md', async () => {
  const text = await readFile(QA_SKILL, 'utf8')
  const front = text.match(/^---\n([\s\S]*?)\n---\n/)
  assert.ok(front, 'skill needs YAML frontmatter')
  assert.match(front[1], /^name: dti-release-qa$/m)
  assert.match(front[1], /^description: .+$/m)
  assert.ok(text.includes('subagent'), 'skill must state the subagent gate')
  await assert.rejects(access(join(ROOT, '.dsh', 'skills', 'dti-release-qa', 'dti-release-qa.md')))
})

test('release docs scope the QA gate to a GitHub Release only', async () => {
  const release = await readFile(RELEASE_SKILL, 'utf8')
  for (const doc of ['CONTRIBUTING.md', 'AGENTS.md', 'docs/release-qa.md']) {
    const text = await readFile(join(ROOT, doc), 'utf8')
    assert.ok(text.includes('dti-release-qa'), doc + ' must name the QA skill')
    assert.ok(text.includes('subagent'), doc + ' must name the subagent gate')
  }
  assert.ok(release.includes('dti-release-qa'))
  assert.ok(release.includes('qa-record'))
  assert.ok(release.includes('--accepted-conditional'))
  // The gate is Release-only: a merge must not wait on a QA receipt.
  assert.equal(
    release.includes('只等 CI'),
    true,
    'the skill must say merge waits on CI alone',
  )
  const index = await readFile(join(ROOT, 'docs', 'README.md'), 'utf8')
  assert.ok(index.includes('release-qa.md'))
})

test('release docs keep the three-action QA boundary table stable', async () => {
  const qa = await readFile(join(ROOT, 'docs/release-qa.md'), 'utf8')
  assert.match(qa, /^\| 日常提交 \/ 合并 PR \| 不需要 \| CI 通过即可 `merge` \|$/m)
  assert.match(qa, /^\| 打 tag、升小版本 \| 不需要 \| CI 通过 → 打 tag → 推送 \|$/m)
  assert.match(qa, /^\| \*\*发 GitHub Release\*\* \| \*\*必须\*\* \| .*`gh release create` \|$/m)

  const releasing = await readFile(join(ROOT, 'RELEASING.md'), 'utf8')
  assert.match(releasing, /^\| 合并 PR \|.*\| 不需要 \| CI 两个检查通过 \|$/m)
  assert.match(releasing, /^\| 打 tag \/ 升小版本 \|.*\| 不需要 \| CI 通过 → tag 推送 \|$/m)
  assert.match(releasing, /^\| \*\*发 GitHub Release\*\* \|.*\| \*\*必须\*\* \| .*`gh release create` \|$/m)
  assert.ok(releasing.includes('`merge` 只等 CI，不校验任何 QA 回执'))
})

test('QA prompts carry the reading list, environment boundary and real previous-tag scope', async () => {
  const qaSkill = await readFile(QA_SKILL, 'utf8')
  for (const token of ['必读材料', 'AGENTS.md', 'README.md', 'CONTRIBUTING.md', 'docs/release-qa.md', 'docs/layout.md', '临时 DSH_HOME', '不打印 secret', 'Node 20', 'qa-env.mjs', 'auto/deepseek-v4.1-flash', '运行过程备注']) {
    assert.ok(qaSkill.includes(token), 'dti-release-qa skill missing: ' + token)
  }
  assert.equal(/model:\s*[`"']?workbuddy\/deepseek-v4\.1-flash/.test(qaSkill), false, 'QA skill must not set the unregistered workbuddy model')
  assert.ok(qaSkill.includes('UNKNOWN_MODEL'), 'skill must warn that the unregistered workbuddy model yields UNKNOWN_MODEL')
  assert.equal(qaSkill.includes('默认 `true`（own 模式）'), false, 'stale v1.7 compatibility wording must go')
  assert.equal(qaSkill.includes('只重写 `runs.jsonl` 旧文件'), false, 'retired backfill wording must go')

  const docs = await readFile(join(ROOT, 'docs/release-qa.md'), 'utf8')
  for (const token of ['委派提示词模板', '必读材料', '临时 DSH_HOME', 'NOT RUN', 'qa-env.mjs', 'auto/deepseek-v4.1-flash']) {
    assert.ok(docs.includes(token), 'docs/release-qa.md missing: ' + token)
  }
  const releaseSkill = await readFile(RELEASE_SKILL, 'utf8')
  assert.ok(releaseSkill.includes('docs/release-qa.md'))
  assert.equal(releaseSkill.includes('QA 闸门只在 `merge` 前触发'), false, 'QA only guards GitHub Release')

  const output = execFileSync(process.execPath, [SCRIPT, 'qa'], { cwd: ROOT, encoding: 'utf8' })
  for (const token of ['AGENTS.md', 'docs/release-qa.md', '临时 DSH_HOME', '不打印 secret', 'qa-env.mjs', 'auto/deepseek-v4.1-flash', '运行过程备注']) {
    assert.ok(output.includes(token), 'release-flow qa output missing: ' + token)
  }
  const described = spawnSync('git', ['describe', '--tags', '--abbrev=0'], { cwd: ROOT, encoding: 'utf8' })
  if (described.status === 0) {
    const tag = described.stdout.trim()
    const exact = spawnSync('git', ['describe', '--tags', '--exact-match', 'HEAD'], { cwd: ROOT, encoding: 'utf8' })
    const base = exact.status === 0
      ? execFileSync('git', ['describe', '--tags', '--abbrev=0', 'HEAD^'], { cwd: ROOT, encoding: 'utf8' }).trim()
      : tag
    assert.ok(output.includes(base + '..HEAD'), 'change scope should use ' + base)
    if (exact.status === 0) assert.equal(output.includes('变更范围：' + tag + '..HEAD'), false, 'tagged HEAD must not be an empty scope')
  } else {
    assert.ok(output.includes('no tag found'), 'shallow checkout without tags must fall back without crashing')
  }
})

test('parseQaReport accepts the six-section contract and rejects missing sections', () => {
  const sha = 'a'.repeat(40)
  const good = parseQaReport(report(sha))
  assert.equal(good.verdict, 'PASS')
  assert.ok(good.baseline.includes(sha))

  const bad = parseQaReport('## 1. 结论\nPASS\n')
  assert.match(bad.error, /missing section/)
})

test('only PASS or an accepted CONDITIONAL PASS unlocks a GitHub Release', () => {
  assert.equal(qaReceiptAllowsMerge(undefined), false)
  assert.equal(qaReceiptAllowsMerge({ verdict: 'BLOCK' }), false)
  assert.equal(qaReceiptAllowsMerge({ verdict: 'PASS' }), true)
  assert.equal(qaReceiptAllowsMerge({ verdict: 'CONDITIONAL PASS' }), false)
  assert.equal(qaReceiptAllowsMerge({ verdict: 'CONDITIONAL PASS', acceptedConditional: true }), true)
})

test('qa-record writes a receipt for HEAD and refuses stale or blocked reports', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-release-qa-'))
  try {
    execFileSync('git', ['init', '-q'], { cwd: dir })
    execFileSync('git', ['config', 'user.email', 'qa@example.invalid'], { cwd: dir })
    execFileSync('git', ['config', 'user.name', 'QA Test'], { cwd: dir })
    writeFileSync(join(dir, 'a.txt'), 'first\n')
    execFileSync('git', ['add', '.'], { cwd: dir })
    execFileSync('git', ['commit', '-qm', 'first'], { cwd: dir })
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim()

    const file = join(dir, 'report.md')
    writeFileSync(file, report(sha))
    execFileSync(process.execPath, [SCRIPT, 'qa-record', file], { cwd: dir, encoding: 'utf8' })
    const receiptPath = join(dir, '.tmp', 'release-qa', sha + '.json')
    const receipt = JSON.parse(readFileSync(receiptPath, 'utf8'))
    assert.equal(receipt.verdict, 'PASS')
    assert.equal(receipt.commit, sha)

    writeFileSync(file, report(sha, 'BLOCK'))
    assert.match(fails([SCRIPT, 'qa-record', file], dir), /BLOCK/)

    writeFileSync(file, report(sha, 'CONDITIONAL PASS'))
    assert.match(fails([SCRIPT, 'qa-record', file], dir), /CONDITIONAL PASS/)
    execFileSync(process.execPath, [SCRIPT, 'qa-record', file, '--accepted-conditional'], { cwd: dir })
    assert.equal(JSON.parse(readFileSync(receiptPath, 'utf8')).acceptedConditional, true)

    writeFileSync(join(dir, 'a.txt'), 'second\n')
    execFileSync('git', ['add', '.'], { cwd: dir })
    execFileSync('git', ['commit', '-qm', 'second'], { cwd: dir })
    writeFileSync(file, report(sha))
    assert.match(fails([SCRIPT, 'qa-record', file], dir), /baseline/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the QA skill and delegation prompts forbid the reviewer from creating the Release page itself', async () => {
  const qaSkill = await readFile(QA_SKILL, 'utf8')
  for (const token of ['gh release create', 'gh release edit', 'gh release delete', '只读质检', '六段报告', '主会话在记录 QA 回执后创建']) {
    assert.ok(qaSkill.includes(token), 'dti-release-qa skill must state the read-only boundary: missing ' + token)
  }
  // The main session copies the delegation prompt from the docs / the `qa` output;
  // if the boundary is only in the skill, a copy-pasted prompt can still omit it.
  const docs = await readFile(join(ROOT, 'docs', 'release-qa.md'), 'utf8')
  assert.ok(docs.includes('只读质检，硬约束'), 'docs/release-qa.md prompt must carry the read-only boundary')
  assert.ok(docs.includes('gh release create'), 'docs/release-qa.md prompt must name the forbidden command')
  const output = execFileSync(process.execPath, [SCRIPT, 'qa'], { cwd: ROOT, encoding: 'utf8' })
  assert.ok(output.includes('只读质检，硬约束'), 'release-flow qa prompt must carry the read-only boundary')
  assert.ok(output.includes('gh release create'), 'release-flow qa prompt must name the forbidden command')
})

test('the QA skill requires all three production report layouts, monitor included', async () => {
  const qaSkill = await readFile(QA_SKILL, 'utf8')
  // Three production renderers: newspaper (default), pictorial, monitor. QA once
  // tested only pictorial + newspaper and missed the monitor template.
  for (const token of ['monitor', 'renderMonitorHtml', '招投标', '专利', '三套']) {
    assert.ok(qaSkill.includes(token), 'QA skill must cover the monitor layout: missing ' + token)
  }
  assert.equal(/生产路径只有 newspaper 与 pictorial 两套/.test(qaSkill), false, 'stale two-layout wording must go')
  assert.equal(/两套生产渲染器/.test(qaSkill), false, 'stale two-renderer wording must go')
  const pipeline = await readFile(join(ROOT, 'docs', 'report-format-and-error-pipeline.md'), 'utf8')
  assert.ok(pipeline.includes("category === 'monitor'") && pipeline.includes('renderMonitorHtml'),
    'the report pipeline doc must list the monitor renderer')
})
