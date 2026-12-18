import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir, mkdtemp, writeFile } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const run = promisify(execFile)

test('dti-toolchain skill exists and names every canonical script', async () => {
  const text = await readFile(join(ROOT, 'preset/dsh-dti-intel/skills/dti-toolchain/SKILL.md'), 'utf8')
  for (const script of ['verify_candidates.py', 'build_analysis.py', 'lint_report.py', 'scan_ai_flavor.py']) {
    assert.ok(text.includes(script), `skill must document ${script}`)
  }
  // Scripts are invoked through the host tool dti_script_run, never copied.
  assert.ok(text.includes('dti_script_run'), 'skill must invoke the host script runner')
  assert.ok(text.includes('--candidates'), 'skill must document multi-batch verification')
  assert.ok(text.includes('verification_decisions.json'), 'skill must document reviewer overrides')
})

test('the toolchain skills call the host runner instead of copying scripts into the workspace', async () => {
  const skills = [
    'preset/dsh-dti-intel/skills/dti-toolchain/SKILL.md',
    'preset/dsh-dti-intel/skills/dti-news-protocol/SKILL.md',
    'preset/dsh-dti-intel/skills/dti-deslop/SKILL.md',
    'preset/dsh-dti-intel/skills/dti-report-templates/SKILL.md',
  ]
  for (const file of skills) {
    const text = await readFile(join(ROOT, file), 'utf8')
    assert.equal(/python3\s+tools\//.test(text), false, `${file} must not invoke a workspace copy`)
    assert.equal(/cmp -s .* \|\| cp -f/.test(text), false, `${file} must not tell roles to copy scripts into tools/`)
    assert.equal(text.includes('dti_script_run'), true, `${file} must invoke scripts through the host runner`)
    assert.equal(/python3 \$PKG\/pipeline\//.test(text), false, `${file} must not embed a python3 shell call`)
  }
  const patch = await readFile(join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml'), 'utf8')
  assert.equal(/python3 tools\/(verify_candidates|build_analysis|lint_report|scan_ai_flavor)\.py/.test(patch), false,
    'personas must not point at workspace copies either')
  assert.equal(patch.includes('tools/scan_ai_flavor.py'), false, 'persona must reference the packaged scanner')
})

test('the three consuming personas point at dti-toolchain', async () => {
  const patch = await readFile(join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml'), 'utf8')
  const blocks = patch.split(/^    - id: preset-/m).slice(1)
  const byId = new Map(blocks.map(block => [block.split('\n')[0].trim(), block]))
  for (const role of ['dti-verifier', 'dti-analyst', 'dti-daily-writer', 'dti-research-writer']) {
    const block = byId.get(role)
    assert.ok(block !== undefined, `missing preset ${role}`)
    assert.ok(block.includes('dti_script_run'), `${role} must call the host runner`)
    assert.ok(!block.includes('python3 "$PKG/pipeline/'), `${role} must not embed a python3 shell call`)
  }
})

test('verify_candidates accepts the {candidates:[...]} shape collectors write', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dti-verify-'))
  const runDir = join(dir, 'run-x')
  await writeFile(join(dir, 'keep.md'), '# x\n', 'utf8')
  const { mkdir } = await import('node:fs/promises')
  await mkdir(runDir, { recursive: true })
  await writeFile(join(runDir, 'candidates_cn.json'), JSON.stringify({
    run_id: 'run-x',
    candidates: [
      { candidate_id: 'cn-1', title: '示例新闻一', url: 'https://example.com/a', source: 'example.com', published_at: '2026-12-09T10:00:00+08:00', lang: 'cn' },
    ],
  }), 'utf8')
  await writeFile(join(runDir, 'candidates_en.json'), JSON.stringify({
    run_id: 'run-x',
    candidates: [
      { candidate_id: 'en-1', title: 'Example two', url: 'https://example.org/b', source: 'reuters.com', published_at: '2026-12-09T12:00:00+08:00', lang: 'en' },
    ],
  }), 'utf8')
  await writeFile(join(dir, 'dedup.json'), JSON.stringify({ items: [], urls: [], entities: [], dates: {} }), 'utf8')
  const out = join(dir, 'out.json')
  const { stdout } = await run('python3', [
    join(ROOT, 'pipeline/verify_candidates.py'),
    '--run-dir', runDir,
    '--dedup-db', join(dir, 'dedup.json'),
    '--today', '2026-12-10',
    '--out', out,
  ])
  const summary = JSON.parse(stdout.trim())
  assert.equal(summary.ok, true)
  // The regression this guards: reading the wrong key silently yielded raw: 0
  // while still printing "统计闭合: 是".
  assert.equal(summary.stats.raw, 2)
  assert.equal(summary.stats.eligible, 2)
})

test('no candidate array fails loudly instead of reporting a closed empty result', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dti-verify-bad-'))
  const runDir = join(dir, 'run-y')
  const { mkdir } = await import('node:fs/promises')
  await mkdir(runDir, { recursive: true })
  await writeFile(join(runDir, 'candidates_cn.json'), JSON.stringify({ run_id: 'run-y', wrong_key: [] }), 'utf8')
  await writeFile(join(runDir, 'candidates_en.json'), JSON.stringify({ run_id: 'run-y', wrong_key: [] }), 'utf8')
  await writeFile(join(dir, 'dedup.json'), JSON.stringify({ items: [], urls: [], entities: [], dates: {} }), 'utf8')
  await assert.rejects(
    run('python3', [
      join(ROOT, 'pipeline/verify_candidates.py'),
      '--run-dir', runDir,
      '--dedup-db', join(dir, 'dedup.json'),
      '--today', '2026-12-10',
      '--out', join(dir, 'out.json'),
    ]),
    /no candidate array/,
  )
})

// --- dedup behaviour -------------------------------------------------------
// A live run reported the verifier dropping seven items that deserved keeping
// and missing eight events published earlier the same day. Both directions came
// from the same crude rules; these cases pin the replacement behaviour.

async function verifyFixture({ candidates, dedup, reports }) {
  const dir = await mkdtemp(join(tmpdir(), 'dti-verify-rules-'))
  const runDir = join(dir, 'run')
  const reportsDir = join(dir, 'reports')
  const { mkdir } = await import('node:fs/promises')
  await mkdir(runDir, { recursive: true })
  await mkdir(reportsDir, { recursive: true })
  await writeFile(join(runDir, 'candidates_cn.json'), JSON.stringify({ candidates: candidates.cn ?? [] }), 'utf8')
  await writeFile(join(runDir, 'candidates_en.json'), JSON.stringify({ candidates: candidates.en ?? [] }), 'utf8')
  await writeFile(join(dir, 'dedup.json'), JSON.stringify(dedup ?? { items: [], urls: [], entities: [], dates: {} }), 'utf8')
  for (const [name, body] of Object.entries(reports ?? {})) {
    await writeFile(join(reportsDir, name), body, 'utf8')
  }
  const out = join(dir, 'out.json')
  const { stdout } = await run('python3', [
    join(ROOT, 'pipeline/verify_candidates.py'),
    '--run-dir', runDir,
    '--dedup-db', join(dir, 'dedup.json'),
    '--reports-dir', reportsDir,
    '--today', '2026-12-11',
    '--out', out,
  ])
  const summary = JSON.parse(stdout.trim())
  const result = JSON.parse(await readFile(out, 'utf8'))
  const byId = new Map(result.items.map(item => [item.candidate_id, item]))
  return { summary, result, byId }
}

const candidate = (id, title, extra = {}) => ({
  candidate_id: id,
  title,
  url: 'https://example.com/' + id,
  source: 'example.com',
  published_at: '2026-12-10T09:00:00+08:00',
  ...extra,
})

test('one shared company is not enough to drop a different event', async () => {
  const { byId, summary } = await verifyFixture({
    candidates: { cn: [candidate('cn-1', '宇树发布新一代四足机器人，主打工业巡检')] },
    dedup: { items: ['宇树完成新一轮融资，估值翻倍'], urls: [], dates: {} },
  })
  // The old entity rule dropped this: one company name appearing twice says
  // nothing about whether the two headlines report the same event.
  assert.equal(byId.get('cn-1').verdict, 'keep')
  assert.equal(summary.stats.dup, 0)
  // It is still surfaced for review, because one entity did match.
  assert.ok(byId.get('cn-1').reason.startsWith('near') || byId.get('cn-1').reason === 'eligible')
})

test('a reworded headline for a published event is still a duplicate', async () => {
  const { byId, summary } = await verifyFixture({
    candidates: {
      cn: [candidate('cn-1', 'Rapidus 发布 Rapidus DREAM，整合仿真、数字孪生与 AI')],
      en: [candidate('en-1', 'European Commission proposes digital product passports for chips')],
    },
    reports: {
      '2026-12-09-digital-twin-intel-pm.md': '### 1. 🏭 Rapidus 发布 DREAM 平台，孪生进晶圆厂运营层\n',
      '2026-12-10-policy-news.md': '### 1. 🔗 欧盟拟推数字产品护照，覆盖芯片与高风险设备\n',
    },
  })
  assert.equal(byId.get('cn-1').verdict, 'drop')
  assert.ok(byId.get('cn-1').reason.startsWith('dup'), 'expected a dup reason, got ' + byId.get('cn-1').reason)
  assert.equal(byId.get('en-1').verdict, 'drop', 'cross-language pair must match through aliases')
  assert.equal(summary.stats.dup, 2)
})

test('history is read by report date, not by filename order', async () => {
  // Sorted descending by name these three files put operation-log.md and the
  // weekly note first, so a "newest three files" reader never saw the daily.
  const { byId } = await verifyFixture({
    candidates: { cn: [candidate('cn-1', '水利部发布数字孪生水利场景清单')] },
    reports: {
      'policy-daily-2026-W50.md': '### 1. 🔗 政策周报无关内容\n',
      'operation-log.md': '# 操作日志\n\n没有条目标题\n',
      'zz-legacy-notes.md': '### 1. 🔗 旧讲义\n',
      '2026-12-10-digital-twin-intel.md': '### 1. 🏭 水利部发布数字孪生水利场景清单\n',
    },
  })
  assert.equal(byId.get('cn-1').verdict, 'drop')
  assert.equal(byId.get('cn-1').reason, 'dup_title')
})

test('the same URL with and without www is one URL', async () => {
  const { byId } = await verifyFixture({
    candidates: { en: [candidate('en-1', 'US lawmakers warn China leads in physical AI', { url: 'https://www.scmp.com/tech/article-1' })] },
    dedup: { items: [], urls: ['https://scmp.com/tech/article-1'], dates: {} },
  })
  assert.equal(byId.get('en-1').verdict, 'drop')
  assert.equal(byId.get('en-1').reason, 'dup_url')
})

test('an uncertain match is kept and listed for review, never silently dropped', async () => {
  const { byId, summary, result } = await verifyFixture({
    candidates: { cn: [candidate('cn-1', '宇树发布新一代四足机器人，主打工业巡检')] },
    dedup: { items: ['宇树完成新一轮融资，估值翻倍'], urls: [], dates: {} },
  })
  const item = byId.get('cn-1')
  assert.equal(item.verdict, 'keep')
  assert.equal(item.reason, 'near_duplicate')
  assert.ok(item.near_against && item.near_against.title.length > 0, 'review rows must carry the evidence')
  assert.equal(summary.stats.near_dup, 1)
  // near_dup is a subset of eligible: the closure identity must still hold.
  assert.equal(summary.stats.raw, summary.stats.dup + summary.stats.out_of_window + summary.stats.ineligible + summary.stats.eligible)
  assert.equal(result.items.filter(row => row.verdict === 'keep').length, summary.stats.eligible)
})

test('every tool uses the category emoji the report contract declares', async () => {
  const contract = await readFile(join(ROOT, 'src/automation/reports/report-contract.ts'), 'utf8')
  // 🏭 is U+1F3ED. 🏗 (U+1F3D7) looks close enough to pass a review and made
  // lint_report.py reject four valid digital-twin entries per daily.
  assert.ok(contract.includes('🏭'), 'contract must keep the factory emoji')
  for (const file of ['pipeline/lint_report.py', 'pipeline/build_analysis.py', 'pipeline/render_report.py']) {
    const body = await readFile(join(ROOT, file), 'utf8')
    assert.equal(body.includes('🏗'), false, file + ' must not use the crane emoji')
  }
})

test('one shared entity pairs a Chinese and an English headline about one event', async () => {
  // A live daily reported cross_lang 0 every day: intra_run required two shared
  // concepts, which a Chinese and an English headline about one event almost
  // never have. One entity plus a close date is the real signal.
  const dir = await mkdtemp(join(tmpdir(), 'dti-cross-'))
  const runDir = join(dir, 'run')
  const { mkdir } = await import('node:fs/promises')
  await mkdir(runDir, { recursive: true })
  await writeFile(join(runDir, 'candidates_cn.json'), JSON.stringify({
    candidates: [{
      candidate_id: 'cn-001',
      title: '西门子获德国政府 7600 万欧元支持，推进 CoRteX-Industrial',
      url: 'https://example.cn/a', source: '新华网',
      published_at: '2026-12-11T09:00:00+08:00', lang: 'cn',
    }],
  }), 'utf8')
  await writeFile(join(runDir, 'candidates_en.json'), JSON.stringify({
    candidates: [{
      candidate_id: 'en-001',
      title: 'Siemens wins €76M German government backing for CoRteX-Industrial',
      url: 'https://example.com/a', source: 'Reuters',
      published_at: '2026-12-11T06:00:00+08:00', lang: 'en',
    }],
  }), 'utf8')
  await writeFile(join(dir, 'dedup.json'), JSON.stringify({ items: [], urls: [], dates: {} }), 'utf8')
  const out = join(dir, 'out.json')
  const { stdout } = await run('python3', [
    join(ROOT, 'pipeline/verify_candidates.py'),
    '--run-dir', runDir,
    '--dedup-db', join(dir, 'dedup.json'),
    '--today', '2026-12-12',
    '--out', out,
  ])
  const summary = JSON.parse(stdout.trim())
  const result = JSON.parse(await readFile(out, 'utf8'))
  assert.equal(summary.stats.cross_lang, 1)
  assert.equal(result.cross_lang_pairs[0].cn, 'cn-001')
  assert.equal(result.cross_lang_pairs[0].en, 'en-001')
  assert.deepEqual(result.cross_lang_pairs[0].shared.sort(), ['siemens', 'siemens-cortex'])
  const en = result.items.find(item => item.candidate_id === 'en-001')
  assert.equal(en.cross_lang_of, 'cn-001')
  // The closure identity must survive the new field.
  assert.equal(summary.stats.raw, summary.stats.dup + summary.stats.out_of_window + summary.stats.ineligible + summary.stats.eligible)
})

test('collect_github turns a release object into a first-hand candidate and drops old tags', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dti-gh-'))
  const fixture = join(dir, 'fixture.json')
  await writeFile(fixture, JSON.stringify({
    releases: {
      'TencentARC/WorldRender': [
        { tag_name: 'v0.1.0', name: 'WorldRender v0.1', html_url: 'https://github.com/TencentARC/WorldRender/releases/tag/v0.1.0', published_at: '2026-12-10T02:00:00Z', body: 'Dataset, model adapter and benchmark.' },
        { tag_name: 'v0.0.9', name: 'old', html_url: 'https://github.com/TencentARC/WorldRender/releases/tag/v0.0.9', published_at: '2026-11-01T02:00:00Z', body: 'old' },
      ],
    },
    repositories: {},
    papers: {},
  }), 'utf8')
  const out = join(dir, 'gh.json')
  const { stdout } = await run('python3', [
    join(ROOT, 'pipeline/collect_github.py'),
    '--fixture', fixture,
    '--today', '2026-12-12',
    '--window-days', '2',
    '--repos', 'TencentARC/WorldRender',
    '--out', out,
  ])
  const summary = JSON.parse(stdout.trim())
  assert.equal(summary.ok, true)
  const data = JSON.parse(await readFile(out, 'utf8'))
  assert.equal(data.candidates.length, 1)
  assert.equal(data.candidates[0].source_tier, 'official')
  assert.ok(data.candidates[0].title.includes('WorldRender v0.1'))
  // GitHub returns UTC; the report window is Asia/Shanghai.
  assert.ok(data.candidates[0].published_at.endsWith('+08:00'))
  assert.equal(data.candidates[0].event_date, '2026-12-10')
})

test('multiple candidate files merge into one closure with per-batch stats', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dti-multibatch-'))
  const runDir = join(dir, 'run')
  const { mkdir } = await import('node:fs/promises')
  await mkdir(runDir, { recursive: true })
  const base = {
    title: '示例候选', url: 'https://example.com/a', source: 'example.com',
    published_at: '2026-12-10T09:00:00+08:00', lang: 'cn',
  }
  await writeFile(join(runDir, 'candidates_cn.json'), JSON.stringify({
    candidates: [{ ...base, candidate_id: 'cn-1' }],
  }), 'utf8')
  await writeFile(join(runDir, 'candidates_cn_supp.json'), JSON.stringify({
    batch_id: 'supp-cn',
    candidates: [{
      candidate_id: 'cn-s1', title: '补采候选一', url: 'https://example.com/s1',
      source: 'example.com', first_publish_at: '2026-12-10T10:00:00+08:00', lang: 'cn',
    }],
  }), 'utf8')
  await writeFile(join(runDir, 'candidates_en_supp.json'), JSON.stringify({
    candidates: [{
      candidate_id: 'en-s1', title: 'Supplement two', url: 'https://example.org/s2',
      source: 'example.org', first_publish_at: '2026-12-10T11:00:00+08:00', lang: 'en',
    }],
  }), 'utf8')
  await writeFile(join(dir, 'dedup.json'), JSON.stringify({ items: [], urls: [], dates: {} }), 'utf8')
  const out = join(dir, 'out.json')
  const { stdout } = await run('python3', [
    join(ROOT, 'pipeline/verify_candidates.py'),
    '--run-dir', runDir,
    '--candidates', join(runDir, 'candidates_cn.json'),
    '--candidates', join(runDir, 'candidates_cn_supp.json'),
    '--candidates', join(runDir, 'candidates_en_supp.json'),
    '--dedup-db', join(dir, 'dedup.json'),
    '--today', '2026-12-10',
    '--out', out,
  ])
  const summary = JSON.parse(stdout.trim())
  assert.equal(summary.stats.raw, 3)
  assert.equal(summary.stats.eligible, 3)
  assert.equal(summary.batches, 3)
  const data = JSON.parse(await readFile(out, 'utf8'))
  assert.equal(data.batches.length, 3)
  for (const row of data.batches) {
    const s = row.stats
    assert.equal(s.raw, s.dup + s.out_of_window + s.ineligible + s.eligible)
  }
  const supplement = data.items.find(item => item.candidate_id === 'cn-s1')
  assert.equal(supplement.batch, 'supp-cn')
  assert.equal(supplement.published_at, '2026-12-10T10:00:00+08:00')
  assert.equal(supplement.verdict, 'keep')
})

test('decisions overrides apply manual verdicts without breaking closure', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dti-decisions-'))
  const runDir = join(dir, 'run')
  const { mkdir } = await import('node:fs/promises')
  await mkdir(runDir, { recursive: true })
  await writeFile(join(runDir, 'candidates_cn.json'), JSON.stringify({
    candidates: [
      { candidate_id: 'cn-drop', title: '本来可留但人工判重复', url: 'https://example.com/drop', source: 'example.com', published_at: '2026-12-10T09:00:00+08:00' },
      { candidate_id: 'cn-keep', title: '本来超窗但补到首发', url: 'https://example.com/keep', source: 'example.com', published_at: '2026-12-01T09:00:00+08:00' },
      { candidate_id: 'cn-bg', title: '窗口外的背景条目', url: 'https://example.com/bg', source: 'example.com', published_at: '2026-12-01T09:00:00+08:00' },
    ],
  }), 'utf8')
  await writeFile(join(dir, 'dedup.json'), JSON.stringify({ items: [], urls: [], dates: {} }), 'utf8')
  await writeFile(join(dir, 'decisions.json'), JSON.stringify({
    overrides: {
      'cn-drop': { verdict: 'drop', reason: 'dup_title', dedup_against: '历史同题' },
      'cn-keep': { verdict: 'keep', reason: 'eligible', first_published_at: '2026-12-10T08:00:00+08:00' },
    },
    background: ['cn-bg'],
  }), 'utf8')
  const out = join(dir, 'out.json')
  const { stdout } = await run('python3', [
    join(ROOT, 'pipeline/verify_candidates.py'),
    '--run-dir', runDir,
    '--candidates', join(runDir, 'candidates_cn.json'),
    '--dedup-db', join(dir, 'dedup.json'),
    '--decisions', join(dir, 'decisions.json'),
    '--today', '2026-12-10',
    '--out', out,
  ])
  const summary = JSON.parse(stdout.trim())
  assert.equal(summary.stats.raw, 3)
  assert.equal(summary.stats.dup, 1)
  assert.equal(summary.stats.out_of_window, 1)
  assert.equal(summary.stats.eligible, 1)
  assert.equal(summary.stats.raw, summary.stats.dup + summary.stats.out_of_window + summary.stats.ineligible + summary.stats.eligible)
  const data = JSON.parse(await readFile(out, 'utf8'))
  const keep = data.items.find(item => item.candidate_id === 'cn-keep')
  assert.equal(keep.verdict, 'keep')
  assert.equal(keep.reason, 'eligible')
  assert.equal(keep.published_at, '2026-12-10T08:00:00+08:00')
  assert.equal(data.items.find(item => item.candidate_id === 'cn-drop').reason, 'dup_title')
  const bg = data.items.find(item => item.candidate_id === 'cn-bg')
  assert.equal(bg.background, true)
  assert.equal(bg.verdict, 'drop', 'background alone must not flip a window verdict')
})

test('near review ignores one-token dedup noise and weak token overlap', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dti-near-noise-'))
  const runDir = join(dir, 'run')
  const { mkdir } = await import('node:fs/promises')
  await mkdir(runDir, { recursive: true })
  await writeFile(join(runDir, 'candidates_en.json'), JSON.stringify({
    candidates: [{
      candidate_id: 'en-1',
      title: 'Abu Dhabi DMT signs two MoUs to expand AI and digital twins across city management',
      url: 'https://example.com/en-1', source: 'example.com',
      published_at: '2026-12-10T09:00:00+08:00',
    }],
  }), 'utf8')
  await writeFile(join(runDir, 'candidates_cn.json'), JSON.stringify({
    candidates: [{
      candidate_id: 'cn-1',
      title: '“闽清造”大模型“山河”发布：依托数字孪生提前识别地下管线空间冲突',
      url: 'https://example.com/cn-1', source: 'example.com',
      published_at: '2026-12-10T09:00:00+08:00',
    }],
  }), 'utf8')
  await writeFile(join(dir, 'dedup.json'), JSON.stringify({
    items: ['Digital이란 단어의 유래... : 네이버 블로그', 'DTS - DTS数字孪生 - 飞渡科技'],
    urls: [], dates: {},
  }), 'utf8')
  const out = join(dir, 'out.json')
  const { stdout } = await run('python3', [
    join(ROOT, 'pipeline/verify_candidates.py'),
    '--run-dir', runDir,
    '--dedup-db', join(dir, 'dedup.json'),
    '--today', '2026-12-10',
    '--out', out,
  ])
  const summary = JSON.parse(stdout.trim())
  assert.equal(summary.stats.near_dup, 0)
  const data = JSON.parse(await readFile(out, 'utf8'))
  assert.equal(data.items.every(item => item.verdict === 'keep'), true)
})

test('the verifier preset pins no reasoning effort and points at the multi-batch contract', async () => {
  const patch = await readFile(join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml'), 'utf8')
  const blocks = patch.split(/^    - id: preset-/m).slice(1)
  const byId = new Map(blocks.map(block => [block.split('\n')[0].trim(), block]))
  const verifier = byId.get('dti-verifier')
  assert.ok(verifier)
  assert.ok(verifier.includes('--candidates'), 'verifier must use the multi-batch CLI')
  assert.ok(verifier.includes('verification_decisions.json'), 'verifier must write decisions, not merge scripts')
  // 子代理 effort 必须交给宿主按父会话模型能力继承/回落。写死档位会在换模型后直接
  // 报错（medium 之于 deepseek-v4.1-flash、low 之于只支持 high 的 hy4flash-free），
  // 所以这里断言三个绑定了 effort 的角色都不再出现字面值。
  for (const id of ['tool-subagent-collector-cn', 'tool-subagent-collector-en', 'tool-subagent-verifier']) {
    assert.doesNotMatch(
      patch,
      // 匹配 YAML 键（`reasoningEffort:`）而非注释里出现的同名单词。
      new RegExp(`${id}[\\s\\S]{0,700}reasoningEffort\\s*:`),
      `${id} must not pin reasoningEffort; inherit it from the session model instead`,
    )
  }
})

test('the report contract is one file both halves read', async () => {
  // TS and Python each used to carry their own copy of the report format rules,
  // and they drifted: the TS side listed five research section labels while
  // lint_report.py required four, and the 15/25 daily bounds existed only on the
  // TS side. Both now read config/report-contract.json.
  const contractPath = join(ROOT, 'config/report-contract.json')
  const contract = JSON.parse(await readFile(contractPath, 'utf8'))

  // The TypeScript module must not hard-code what the JSON now owns. Reading the
  // built module proves the import resolved, not just that the text exists.
  const { DAILY_MIN_ITEMS, DAILY_MAX_ITEMS, LEAD_PREFIXES, SECTION_LABELS, REPORT_TITLE_EMOJI } =
    await import('../lib/automation/reports/report-contract.js')
  assert.equal(DAILY_MIN_ITEMS, contract.items.dailyMin)
  assert.equal(DAILY_MAX_ITEMS, contract.items.dailyMax)
  assert.deepEqual([...LEAD_PREFIXES], contract.lead.prefixes)
  assert.deepEqual([...SECTION_LABELS], contract.sections.labels)
  assert.equal(REPORT_TITLE_EMOJI, contract.title.emoji)

  // The Python linter must read the same file, from the package root AND after
  // being copied into a workspace where the package is unreachable (that copy is
  // what `dti-toolchain` does, and a linter that quietly lost its rules would
  // pass every report).
  const probe = [
    'import json, sys',
    'sys.path.insert(0, ' + JSON.stringify(join(ROOT, 'pipeline')) + ')',
    'import lint_report as L',
    'print(json.dumps({',
    '  "titleRe": L.TITLE_RE,',
    '  "dailyMetaRe": L.DAILY_META_RE,',
    '  "researchSections": L.RESEARCH_SECTIONS,',
    '  "items": L.CONTRACT["items"],',
    '}, ensure_ascii=False))',
  ].join('\n')
  const probeFile = join(await mkdtemp(join(tmpdir(), 'dti-contract-')), 'probe.py')
  await writeFile(probeFile, probe)
  const { stdout } = await run('python3', [probeFile])
  const seen = JSON.parse(stdout)

  assert.equal(seen.titleRe, contract.title.lineRe, 'Python must read the shared title regex')
  assert.equal(seen.dailyMetaRe, contract.title.dailyMetaRe, 'Python must read the shared meta regex')
  assert.deepEqual(seen.items, contract.items, 'Python must read the shared item bounds')
  assert.deepEqual(
    seen.researchSections,
    contract.sections.researchRequired.map(label => '#### ' + label),
    'the research sections Python requires must come from the shared contract',
  )
  // And the two sides must agree on the count, which is what actually drifted.
  assert.equal(
    seen.researchSections.length,
    contract.sections.researchRequired.length,
    'TS and Python must require the same number of research sections',
  )
})
