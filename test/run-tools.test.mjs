import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  ARTIFACT_MAX_BYTES,
  SUBAGENT_ARTIFACT_KINDS,
  artifactPath,
  writeArtifact,
} from '../lib/automation/tools/artifact-write.js'
import { containedPath, readArtifact } from '../lib/automation/tools/artifact-read.js'
import { ALLOWED_SCRIPTS, SCRIPT_FLAGS, scriptArgv } from '../lib/automation/tools/script-run.js'

function ws() {
  return mkdtempSync(join(tmpdir(), 'dti-artifact-'))
}

test('artifactPath puts fixed kinds under runs/<runId>/ and rejects escapes', () => {
  const root = ws()
  try {
    const p = artifactPath({ workspaceRoot: root, runId: 'run-1', kind: 'verified_items', content: {} })
    assert.equal(p.endsWith('/runs/run-1/verified_items.json'), true)
    assert.equal(artifactPath({ workspaceRoot: root, runId: 'run-1', kind: 'analysis', content: {} }).endsWith('/runs/run-1/analysis.json'), true)
    assert.equal(artifactPath({ workspaceRoot: root, runId: 'run-1', kind: 'verification_report', content: 'x' }).endsWith('/runs/run-1/verification_report.md'), true)
    assert.equal(artifactPath({ workspaceRoot: root, runId: 'run-1', kind: 'work', name: 'patch.py', content: 'x' }).endsWith('/runs/run-1/_work/patch.py'), true)
    assert.equal(artifactPath({ workspaceRoot: root, runId: 'run-1', kind: 'svg', name: 'fig-1', content: '<svg/>' }).endsWith('/runs/run-1/_work/fig-1.svg'), true)
    assert.throws(() => artifactPath({ workspaceRoot: root, runId: 'run-1', kind: 'work', name: '../escape', content: 'x' }), /artifact_path_invalid/)
    assert.throws(() => artifactPath({ workspaceRoot: root, runId: 'run-1', kind: 'work', name: 'a/b', content: 'x' }), /artifact_path_invalid/)
    assert.throws(() => artifactPath({ workspaceRoot: root, runId: '../x', kind: 'analysis', content: {} }), /artifact_run_mismatch/)
    assert.throws(() => artifactPath({ workspaceRoot: root, runId: 'run-1', kind: 'report', name: 'x', content: 'x' }), /artifact_kind_invalid/)
    assert.throws(() => artifactPath({ workspaceRoot: root, runId: 'run-1', kind: 'bogus', content: {} }), /artifact_kind_invalid/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('writeArtifact writes JSON and returns a small reference with sha256', () => {
  const root = ws()
  try {
    const ref = writeArtifact({ workspaceRoot: root, runId: 'run-1', kind: 'analysis', content: { ok: true, clusters: [] } })
    assert.equal(ref.path, 'runs/run-1/analysis.json')
    assert.match(ref.sha256, /^[0-9a-f]{64}$/)
    assert.ok(ref.bytes > 0)
    const saved = JSON.parse(readFileSync(join(root, ref.path), 'utf8'))
    assert.deepEqual(saved, { ok: true, clusters: [] })
    const back = readArtifact(root, ref.path)
    assert.equal(back.sha256, ref.sha256)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('writeArtifact rejects content over the size limit', () => {
  const root = ws()
  try {
    const big = 'x'.repeat(ARTIFACT_MAX_BYTES.svg + 1)
    assert.throws(() => writeArtifact({ workspaceRoot: root, runId: 'run-1', kind: 'svg', name: 'big', content: big }), /artifact_too_large/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('writeArtifact writes an image data URL as a real bitmap file', () => {
  const root = ws()
  try {
    const png = Buffer.from('89504e470d0a1a0a', 'hex')
    const ref = writeArtifact({
      workspaceRoot: root,
      runId: 'run-1',
      kind: 'image',
      name: '2026-12-19-scene',
      content: 'data:image/png;base64,' + png.toString('base64'),
    })
    assert.equal(ref.path, 'runs/run-1/_work/2026-12-19-scene.png')
    assert.equal(ref.bytes, png.length)
    assert.deepEqual(readFileSync(join(root, ref.path)), png, 'the file is the decoded bitmap, not the data URL text')
    assert.throws(
      () => writeArtifact({ workspaceRoot: root, runId: 'run-1', kind: 'image', name: 'bad', content: 'not-an-image' }),
      /artifact_kind_invalid/,
    )
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('subagent kinds do not include the lead-only report kind', () => {
  assert.equal(SUBAGENT_ARTIFACT_KINDS.includes('report'), false)
  assert.ok(SUBAGENT_ARTIFACT_KINDS.includes('candidates_cn'))
  assert.ok(SUBAGENT_ARTIFACT_KINDS.includes('verified_items'))
  assert.ok(SUBAGENT_ARTIFACT_KINDS.includes('analysis'))
  assert.ok(SUBAGENT_ARTIFACT_KINDS.includes('image'))
})

test('containedPath refuses absolute, backslash and parent paths', () => {
  const root = ws()
  try {
    assert.equal(containedPath(root, 'runs/x/a.json').endsWith('/runs/x/a.json'), true)
    assert.throws(() => containedPath(root, '../outside'), /artifact_path_invalid/)
    assert.throws(() => containedPath(root, '/etc/passwd'), /artifact_path_invalid/)
    assert.throws(() => containedPath(root, 'a\\b'), /artifact_path_invalid/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('scriptArgv accepts only whitelisted flags for each script', () => {
  assert.deepEqual(scriptArgv('build_analysis', ['--verified', 'runs/1/v.json', '--out=analysis.json']),
    ['--verified', 'runs/1/v.json', '--out', 'analysis.json'])
  assert.throws(() => scriptArgv('build_analysis', ['--run-dir', 'x']), /script_args_invalid/)
  assert.throws(() => scriptArgv('verify_candidates', ['rm -rf /']), /script_args_invalid/)
  assert.throws(() => scriptArgv('verify_candidates', ['--run-dir', 'a\nb']), /script_args_invalid/)
  assert.throws(() => scriptArgv('verify_candidates', []), /script_args_invalid/)
  assert.equal(ALLOWED_SCRIPTS.includes('verify_candidates'), true)
  assert.equal(ALLOWED_SCRIPTS.includes('evil'), false)
  assert.ok(SCRIPT_FLAGS.verify_candidates.includes('candidates'))
})
