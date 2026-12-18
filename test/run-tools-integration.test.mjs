import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { registerRunTools, workspaceRootOf } from '../lib/automation/tools/run-tools.js'
import { runScript } from '../lib/automation/tools/script-run.js'

function harness() {
  const root = mkdtempSync(join(tmpdir(), 'dti-run-'))
  const tools = new Map()
  const ctx = { tools: { register: tool => { tools.set(tool.name, tool); return () => {} } } }
  registerRunTools(ctx)
  const subagent = { agent: { session: { id: 'child-1', header: { cwd: root, origin: 'subagent' } } }, signal: new AbortController().signal }
  const lead = { agent: { session: { id: 'lead-1', header: { cwd: root } } }, signal: new AbortController().signal }
  return { root, tools, subagent, lead }
}

test('registerRunTools registers the three host tools', () => {
  const { tools } = harness()
  assert.deepEqual([...tools.keys()].sort(), ['dti_artifact_write', 'dti_report_publish', 'dti_script_run'])
})

test('a subagent writes a run artifact through dti_artifact_write and gets a small ref', async () => {
  const { root, tools, subagent } = harness()
  try {
    const ref = await tools.get('dti_artifact_write').execute(
      { runId: 'run-1', kind: 'analysis', content: { ok: true, clusters: [{ id: 'c1' }] } },
      subagent,
    )
    assert.equal(ref.path, 'runs/run-1/analysis.json')
    assert.match(ref.sha256, /^[0-9a-f]{64}$/)
    assert.ok(ref.bytes > 0)
    assert.deepEqual(JSON.parse(readFileSync(join(root, ref.path), 'utf8')), { ok: true, clusters: [{ id: 'c1' }] })
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('a subagent cannot write a report under reports/', async () => {
  const { root, tools, subagent } = harness()
  try {
    await assert.rejects(
      () => tools.get('dti_artifact_write').execute(
        { runId: 'run-1', kind: 'report', name: 'x', content: '# r' }, subagent,
      ),
      /kind|artifact_kind_invalid/,
    )
    await assert.rejects(
      () => tools.get('dti_report_publish').execute(
        { runId: 'run-1', name: 'x', content: '# r' }, subagent,
      ),
      /只对主 Agent 开放/,
    )
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('the lead publishes the final report with dti_report_publish', async () => {
  const { root, tools, lead } = harness()
  try {
    const ref = await tools.get('dti_report_publish').execute(
      { runId: 'run-1', name: '2026-12-19-digital-twin-intel', content: '# Report\n' }, lead,
    )
    assert.equal(ref.path, 'reports/2026-12-19-digital-twin-intel.md')
    assert.equal(readFileSync(join(root, ref.path), 'utf8'), '# Report\n')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('workspaceRootOf refuses a session without a cwd', () => {
  assert.throws(() => workspaceRootOf({ agent: { session: { header: {} } } }), /artifact_path_invalid/)
})

test('dti_script_run runs a whitelisted script in the workspace (scan_ai_flavor)', async () => {
  const { root, tools, subagent } = harness()
  try {
    const file = 'draft.md'
    writeFileSync(join(root, file), '# 标题\n\n这是一段正常的文字。\n', 'utf8')
    const result = await tools.get('dti_script_run').execute(
      { script: 'scan_ai_flavor', args: ['--report', file, '--json'] }, subagent,
    )
    assert.equal(result.script, 'scan_ai_flavor')
    assert.equal(result.exitCode, 0)
    assert.ok(typeof result.stdout === 'string' && result.stdout.length > 0)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('dti_script_run refuses a script outside the whitelist', async () => {
  const { root, tools, subagent } = harness()
  try {
    await assert.rejects(
      () => tools.get('dti_script_run').execute({ script: 'rm_rf', args: ['--x', '1'] }, subagent),
      /script|script_not_allowed/,
    )
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('runScript rejects non-flag argv before spawning', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-run2-'))
  try {
    await assert.rejects(
      () => runScript({ workspaceRoot: root, script: 'verify_candidates', args: ['--run-dir', 'x', ';', 'rm -rf /'] }),
      /script_args_invalid/,
    )
  } finally { rmSync(root, { recursive: true, force: true }) }
})
