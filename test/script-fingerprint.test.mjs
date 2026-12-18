import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  CANONICAL_SCRIPTS,
  MIN_PYTHON_VERSION,
  compareVersions,
  parsePythonVersion,
  pythonMeetsMinimum,
  scriptFingerprints,
  scriptRuntimeFacts,
} from '../lib/automation/runs/script-fingerprint.js'

test('the packaged pipeline carries all four canonical scripts with stable digests', () => {
  const facts = scriptFingerprints()
  const names = facts.scripts.map(s => s.script).sort()
  assert.deepEqual(names, [...CANONICAL_SCRIPTS].sort())
  for (const entry of facts.scripts) {
    assert.match(entry.sha256, /^[0-9a-f]{64}$/, `${entry.script} must have a sha256 digest`)
    assert.ok(entry.bytes > 0, `${entry.script} must report its size`)
  }
  assert.match(facts.digest, /^[0-9a-f]{64}$/)
  // Same bytes, same fingerprint: a second call must not drift.
  assert.deepEqual(scriptFingerprints(), facts)
})

test('editing a script byte changes its digest and the set digest', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dti-script-fp-'))
  const file = join(dir, 'verify_candidates.py')
  await writeFile(file, 'print("v1")\n', 'utf8')
  const before = scriptFingerprints(dir)
  await writeFile(file, 'print("v2")\n', 'utf8')
  const after = scriptFingerprints(dir)
  assert.notEqual(before.scripts[0].sha256, after.scripts[0].sha256)
  assert.notEqual(before.digest, after.digest)
})

test('missing scripts are skipped, never thrown', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dti-script-fp-empty-'))
  const facts = scriptFingerprints(dir)
  assert.deepEqual(facts.scripts, [])
  assert.equal(facts.digest, '')
})

test('scriptRuntimeFacts carries the script set and optional python version', async () => {
  const prev = process.env.DTI_PYTHON_VERSION
  try {
    process.env.DTI_PYTHON_VERSION = '3.12.7'
    const facts = scriptRuntimeFacts()
    assert.equal(facts.python, '3.12.7')
    assert.equal(facts.scripts.scripts.length, CANONICAL_SCRIPTS.length)
  } finally {
    if (prev === undefined) delete process.env.DTI_PYTHON_VERSION
    else process.env.DTI_PYTHON_VERSION = prev
  }
})

test('the packaged script files are what the toolchain skill names', async () => {
  const skill = await readFile(new URL('../preset/dsh-dti-intel/skills/dti-toolchain/SKILL.md', import.meta.url), 'utf8')
  for (const script of CANONICAL_SCRIPTS) assert.ok(skill.includes(script), `skill must name ${script}`)
})

test('parsePythonVersion reads the version token from python --version output', () => {
  assert.equal(parsePythonVersion('Python 3.12.7\n'), '3.12.7')
  assert.equal(parsePythonVersion('Python 3.13'), '3.13')
  assert.equal(parsePythonVersion('3.11.4'), '3.11.4')
  assert.equal(parsePythonVersion('command not found'), undefined)
})

test('scriptRuntimeFacts probes the host python when no pin is set', () => {
  const prev = process.env.DTI_PYTHON_VERSION
  try {
    delete process.env.DTI_PYTHON_VERSION
    const facts = scriptRuntimeFacts()
    // On a machine without python3 this is undefined; with it, a version token.
    if (facts.python !== undefined) assert.match(facts.python, /^\d+\.\d+/)
  } finally {
    if (prev !== undefined) process.env.DTI_PYTHON_VERSION = prev
  }
})

test('python version comparison orders dotted versions numerically', () => {
  assert.equal(compareVersions('3.8', '3.8'), 0)
  assert.equal(compareVersions('3.9', '3.8'), 1)
  assert.equal(compareVersions('3.10', '3.9'), 1, '3.10 must sort above 3.9, not lexically below')
  assert.equal(compareVersions('3.7.9', '3.8'), -1)
})

test('pythonMeetsMinimum enforces the declared floor', () => {
  assert.equal(MIN_PYTHON_VERSION, '3.8')
  assert.equal(pythonMeetsMinimum('3.8.0'), true)
  assert.equal(pythonMeetsMinimum('3.14.3'), true)
  assert.equal(pythonMeetsMinimum('3.7.9'), false)
})

test('scriptRuntimeFacts flags a pinned python older than the minimum', () => {
  const prev = process.env.DTI_PYTHON_VERSION
  try {
    process.env.DTI_PYTHON_VERSION = '3.7.9'
    const facts = scriptRuntimeFacts()
    assert.equal(facts.python, '3.7.9')
    assert.equal(facts.pythonTooOld, true)
    process.env.DTI_PYTHON_VERSION = '3.12.0'
    assert.equal(scriptRuntimeFacts().pythonTooOld, undefined)
  } finally {
    if (prev === undefined) delete process.env.DTI_PYTHON_VERSION
    else process.env.DTI_PYTHON_VERSION = prev
  }
})
