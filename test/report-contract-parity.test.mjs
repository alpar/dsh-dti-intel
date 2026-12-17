import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

/** Flatten a contract document into `a.b.c -> value`, the shape both sides use. */
function flatten(value, prefix = '') {
  const out = {}
  for (const [key, inner] of Object.entries(value)) {
    const path = prefix === '' ? key : prefix + '.' + key
    if (inner !== null && typeof inner === 'object' && !Array.isArray(inner)) Object.assign(out, flatten(inner, path))
    else out[path] = inner
  }
  return out
}

/** Read `_FALLBACK` and `_FALLBACK_ABSENT` out of the Python module, as JSON. */
function pythonContract() {
  const script = [
    'import json, sys',
    "sys.path.insert(0, 'pipeline')",
    'import lint_report as L',
    'print(json.dumps({"fallback": L._FALLBACK, "absent": L._FALLBACK_ABSENT}, ensure_ascii=False))',
  ].join('\n')
  const raw = execFileSync('python3', ['-c', script], { cwd: ROOT, encoding: 'utf8' })
  const parsed = JSON.parse(raw)
  return { fallback: flatten(parsed.fallback), absent: parsed.absent }
}

test('every contract key is either embedded or explicitly declared absent', () => {
  // The fallback is a partial copy on purpose: the linter runs inside a task
  // workspace where config/ is unreachable. An UNdeclared gap is the problem —
  // it looks identical to a field someone added to the JSON and forgot here.
  const contract = flatten(JSON.parse(readFileSync(join(ROOT, 'config', 'report-contract.json'), 'utf8')))
  const { fallback, absent } = pythonContract()
  const declared = new Set(Object.keys(absent))
  const unexplained = Object.keys(contract).filter(key => !(key in fallback) && !declared.has(key))
  assert.deepEqual(unexplained, [], 'a contract key missing from _FALLBACK must be declared in _FALLBACK_ABSENT')
})

test('the declared-absent list names only real contract keys', () => {
  const contract = flatten(JSON.parse(readFileSync(join(ROOT, 'config', 'report-contract.json'), 'utf8')))
  const { fallback, absent } = pythonContract()
  const stale = Object.keys(absent).filter(key => !(key in contract) && !(key in fallback))
  assert.deepEqual(stale, [], 'a stale whitelist entry hides a real drift')
  const both = Object.keys(absent).filter(key => key in fallback)
  assert.deepEqual(both, [], 'a key cannot be both embedded and declared absent')
})

test('the embedded values equal the contract values they mirror', () => {
  // A rule that exists on both sides with different values is worse than a
  // missing one: each half passes its own tests.
  const contract = flatten(JSON.parse(readFileSync(join(ROOT, 'config', 'report-contract.json'), 'utf8')))
  const { fallback } = pythonContract()
  const mismatched = Object.keys(fallback)
    .filter(key => key in contract)
    .filter(key => JSON.stringify(fallback[key]) !== JSON.stringify(contract[key]))
    .map(key => key + ': fallback=' + JSON.stringify(fallback[key]) + ' contract=' + JSON.stringify(contract[key]))
  assert.deepEqual(mismatched, [])
})

test('the linter still lints when no contract file is reachable', () => {
  // The copy inside a task workspace has no config/ beside it. Falling back is
  // the normal path there, so the fallback must be complete enough to run.
  const script = [
    'import json, sys',
    "sys.path.insert(0, 'pipeline')",
    'import lint_report as L',
    'print("ok" if L.TITLE_RE and L.DAILY_META_RE and L.EMOJI_RE else "missing")',
  ].join('\n')
  const out = execFileSync('python3', ['-c', script], { cwd: ROOT, env: { ...process.env, DTI_REPORT_CONTRACT: '/nonexistent/contract.json' }, encoding: 'utf8' })
  assert.equal(out.trim(), 'ok')
})

test('the four copied pipeline scripts use the embedded fallback without a config file', () => {
  const workspace = mkdtempSync(join(tmpdir(), 'dti-pipeline-fallback-'))
  try {
    const tools = join(workspace, 'tools')
    mkdirSync(tools)
    for (const script of ['verify_candidates.py', 'build_analysis.py', 'lint_report.py', 'scan_ai_flavor.py']) {
      copyFileSync(join(ROOT, 'pipeline', script), join(tools, script))
    }
    const env = { ...process.env }
    delete env.DTI_REPORT_CONTRACT
    const dump = (toolsDir, script) => JSON.parse(execFileSync(
      'python3',
      [join(toolsDir, script), '--dump-contract'],
      { cwd: workspace, env, encoding: 'utf8' },
    ))
    const fallback = dump(tools, 'lint_report.py')
    const configured = dump(join(ROOT, 'pipeline'), 'lint_report.py')
    const contract = JSON.parse(readFileSync(join(ROOT, 'config', 'report-contract.json'), 'utf8'))

    assert.equal('lineRe' in contract.lead, false, 'lead.lineRe must not survive as a second source of truth')
    assert.deepEqual(fallback, configured, 'fallback rules equal the rules loaded from config')
    assert.equal(fallback.title.lineRe, contract.title.lineRe)
    assert.equal(fallback.title.dailyMetaRe, contract.title.dailyMetaRe)
    assert.equal(fallback.title.researchMetaRe, contract.title.researchMetaRe)
    assert.deepEqual(fallback.items, contract.items)
    assert.deepEqual(fallback.lead.prefixes, contract.lead.prefixes)
    assert.deepEqual(fallback.sections.researchRequired, contract.sections.researchRequired)
    assert.deepEqual(fallback.source, contract.source)
    assert.deepEqual(fallback.emoji, contract.emoji)
    assert.ok(fallback.lead.lineRe.includes('今日判断'), 'the lead regex is generated from prefixes')
    assert.match('> 核心判断：结论', new RegExp(fallback.lead.lineRe, 'm'))
    assert.doesNotMatch('正文提到今日判断：只是转述', new RegExp(fallback.lead.lineRe, 'm'))
  } finally { rmSync(workspace, { recursive: true, force: true }) }
})

test('changing a TS-only contract field does not alter the linter rules', () => {
  const workspace = mkdtempSync(join(tmpdir(), 'dti-contract-ts-only-'))
  try {
    const tools = join(workspace, 'tools')
    mkdirSync(tools)
    for (const script of ['verify_candidates.py', 'build_analysis.py', 'lint_report.py', 'scan_ai_flavor.py']) {
      copyFileSync(join(ROOT, 'pipeline', script), join(tools, script))
    }
    const contract = JSON.parse(readFileSync(join(ROOT, 'config', 'report-contract.json'), 'utf8'))
    const changed = structuredClone(contract)
    changed.title.allowedLeadingEmoji = ['📰', '🧪']
    changed.sections.labels = ['事件链', '仅 TS 使用的新标签']
    changed.secondary = { 影响: 'impact', 旁注: 'note', 只读: 'ignored' }
    const modified = join(workspace, 'changed-contract.json')
    writeFileSync(modified, JSON.stringify(changed), 'utf8')
    const modifiedEnv = { ...process.env, DTI_REPORT_CONTRACT: modified }
    const baselineEnv = { ...process.env }
    delete baselineEnv.DTI_REPORT_CONTRACT
    const changedRules = JSON.parse(execFileSync('python3', [join(tools, 'lint_report.py'), '--dump-contract'], {
      cwd: workspace, env: modifiedEnv, encoding: 'utf8',
    }))
    const baseline = JSON.parse(execFileSync('python3', [join(ROOT, 'pipeline', 'lint_report.py'), '--dump-contract'], {
      cwd: ROOT, env: baselineEnv, encoding: 'utf8',
    }))
    assert.deepEqual(changedRules, baseline,
      'fields that only the TypeScript side consumes must not change or break lint rules')
  } finally { rmSync(workspace, { recursive: true, force: true }) }
})
