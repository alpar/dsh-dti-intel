import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { QA_MODEL, isolatedProfileYaml, probe, qaPaths, sliceEntry } from '../scripts/qa-env.mjs'

const SAMPLE = [
  '- id: llm-pi-ai',
  '  config:',
  '    providers:',
  '      magpie:',
  '        models:',
  '          - id: auto/deepseek-v4.1-flash',
  '- id: other-entry',
  '  config:',
  '    provider: magpie',
  '    model: "workbuddy/deepseek-v4.1-flash"',
  '',
].join('\n')

test('sliceEntry extracts one top-level entry by id', () => {
  const block = sliceEntry(SAMPLE, 'llm-pi-ai')
  assert.ok(block.startsWith('- id: llm-pi-ai'))
  assert.ok(block.includes('auto/deepseek-v4.1-flash'))
  assert.equal(block.includes('other-entry'), false)
  assert.equal(sliceEntry(SAMPLE, 'missing'), undefined)
})

test('isolatedProfileYaml pins provider magpie and model auto/deepseek-v4.1-flash', () => {
  const yaml = isolatedProfileYaml(SAMPLE)
  assert.ok(yaml.includes('id: llm-pi-ai'))
  assert.match(yaml, /provider: magpie/)
  assert.match(yaml, /model: "auto\/deepseek-v4\.1-flash"/)
  assert.equal(yaml.includes('workbuddy/deepseek-v4.1-flash'), false, 'must not keep the unregistered default model')
  assert.equal(QA_MODEL.provider, 'magpie')
  assert.equal(QA_MODEL.model, 'auto/deepseek-v4.1-flash')
})

test('isolatedProfileYaml returns undefined when the provider entry is absent', () => {
  assert.equal(isolatedProfileYaml('- id: something-else\n'), undefined)
})

test('prepare builds an isolated home with a pinned profile and 0600 credentials', () => {
  const id = 'unit-env-test'
  // Build a synthetic source profile and credentials so the test is hermetic:
  // CI has no ~/.dsh/profiles/dti-web and no real credentials, and a test that
  // depends on them fails there while passing on a developer machine.
  const srcRoot = mkdtempSync(join(tmpdir(), 'qa-env-src-'))
  const srcProfile = join(srcRoot, 'profile')
  const fakeHome = join(srcRoot, 'home')
  const fakeDsh = join(fakeHome, '.dsh')
  mkdirSync(srcProfile, { recursive: true })
  mkdirSync(fakeDsh, { recursive: true })
  writeFileSync(join(srcProfile, 'cordis.patch.yml'), [
    '- id: llm-pi-ai',
    '  name: "@deepseek-ai/dsh-llm-pi-ai"',
    '  config:',
    '    providers:',
    '      magpie:',
    '        apiKeyEnv: MAGPIE_GATEWAY_KEY',
    '        models:',
    '          - id: auto/deepseek-v4.1-flash',
    '          - id: other/model',
    '- id: agent-default-model',
    '  config:',
    '    provider: magpie',
    '    model: "workbuddy/deepseek-v4.1-flash"',
    '',
  ].join('\n'))
  writeFileSync(join(fakeDsh, '.credentials.yaml'), 'version: 1\nrefs:\n  MAGPIE_GATEWAY_KEY: test-placeholder\n')
  try {
    const facts = qaPaths(id)
    const out = execFileSync(process.execPath, [join(import.meta.dirname, '..', 'scripts', 'qa-env.mjs'), 'prepare', '--id', id, '--source', srcProfile, '--home', fakeHome], { encoding: 'utf8', stdio: 'pipe' })
    const prepared = JSON.parse(out)
    const profile = readFileSync(join(facts.profile, 'cordis.patch.yml'), 'utf8')
    assert.ok(profile.includes('provider: magpie'))
    assert.ok(profile.includes('model: "auto/deepseek-v4.1-flash"'))
    assert.ok(profile.includes('id: auto/deepseek-v4.1-flash'), 'provider catalog must list the pinned model')
    assert.equal(profile.includes('model: "workbuddy/deepseek-v4.1-flash"'), false, 'the unregistered default model must be replaced')
    const cred = join(facts.home, '.credentials.yaml')
    assert.ok(existsSync(cred))
    const mode = statSync(cred).mode & 0o777
    assert.equal(mode & 0o077, 0, 'credentials copy must not be group/world readable')
    assert.ok(prepared.start.startsWith('HOME=' + facts.home), 'start command must isolate HOME too')
    assert.ok(prepared.start.includes('DSH_HOME=' + facts.home))
    assert.ok(prepared.isolation.includes('HOME'))
  } finally {
    try { rmSync(qaPaths(id).base, { recursive: true, force: true }) } catch { /* ignore */ }
    rmSync(srcRoot, { recursive: true, force: true })
  }
})

test('probe returns ok=false instead of throwing when the gateway is unreachable', () => {
  const id = 'probe-unreachable-test'
  const srcRoot = mkdtempSync(join(tmpdir(), 'qa-env-src2-'))
  const srcProfile = join(srcRoot, 'profile')
  const fakeHome = join(srcRoot, 'home')
  mkdirSync(srcProfile, { recursive: true })
  mkdirSync(join(fakeHome, '.dsh'), { recursive: true })
  writeFileSync(join(srcProfile, 'cordis.patch.yml'), '- id: llm-pi-ai\n  config:\n    providers:\n      magpie:\n        models:\n          - id: auto/deepseek-v4.1-flash\n')
  writeFileSync(join(fakeHome, '.dsh', '.credentials.yaml'), 'version: 1\nrefs:\n  MAGPIE_GATEWAY_KEY: test-placeholder\n')
  try {
    execFileSync(process.execPath, [join(import.meta.dirname, '..', 'scripts', 'qa-env.mjs'), 'prepare', '--id', id, '--source', srcProfile, '--home', fakeHome], { stdio: 'pipe' })
    const result = probe(id, 'http://127.0.0.1:1/v1')
    assert.equal(result.ok, false)
  } finally {
    try { rmSync(qaPaths(id).base, { recursive: true, force: true }) } catch { /* ignore */ }
    rmSync(srcRoot, { recursive: true, force: true })
  }
})

test('qaPaths rejects ids with path separators', () => {
  assert.throws(() => qaPaths('../escape'), /invalid --id/)
})
