import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, rmSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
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
  try {
    const facts = qaPaths(id)
    const out = execFileSync(process.execPath, [join(import.meta.dirname, '..', 'scripts', 'qa-env.mjs'), 'prepare', '--id', id], { encoding: 'utf8', stdio: 'pipe' })
    const prepared = JSON.parse(out)
    const profile = readFileSync(join(facts.profile, 'cordis.patch.yml'), 'utf8')
    assert.ok(profile.includes('provider: magpie'))
    assert.ok(profile.includes('model: "auto/deepseek-v4.1-flash"'))
    assert.ok(profile.includes('id: auto/deepseek-v4.1-flash'), 'provider catalog must list the pinned model')
    assert.equal(profile.includes('workbuddy/deepseek-v4.1-flash'), false)
    const cred = join(facts.home, '.credentials.yaml')
    assert.ok(existsSync(cred))
    const mode = statSync(cred).mode & 0o777
    assert.equal(mode & 0o077, 0, 'credentials copy must not be group/world readable')
    assert.ok(prepared.start.startsWith('HOME=' + facts.home), 'start command must isolate HOME too')
    assert.ok(prepared.start.includes('DSH_HOME=' + facts.home))
    assert.ok(prepared.isolation.includes('HOME'))
    // probe is best-effort here: it must never throw, only return ok true/false
    const result = probe(id)
    assert.equal(typeof result.ok, 'boolean')
  } finally {
    try { rmSync(qaPaths(id).base, { recursive: true, force: true }) } catch { /* ignore */ }
  }
})

test('qaPaths rejects ids with path separators', () => {
  assert.throws(() => qaPaths('../escape'), /invalid --id/)
})
