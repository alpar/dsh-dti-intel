import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  DTI_ROLE_PRESET_IDS,
  ROLE_SKILLS,
  createRoleSkillProvider,
  loadShippedSkills,
  parseSkillDocument,
  shippedSkillsRoot,
} from '../lib/automation/roles/role-skills.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SKILLS_DIR = join(ROOT, 'preset/dsh-dti-intel/skills')

test('every role declares a non-empty skill list', () => {
  assert.equal(Object.keys(ROLE_SKILLS).length, 8)
  for (const role of DTI_ROLE_PRESET_IDS) {
    assert.ok(Array.isArray(ROLE_SKILLS[role]) && ROLE_SKILLS[role].length > 0, `${role} must declare skills`)
  }
  assert.ok(Array.isArray(ROLE_SKILLS['dsh-dti-intel']), 'the main preset needs its own list')
})

test('every declared skill exists on disk', () => {
  for (const [role, names] of Object.entries(ROLE_SKILLS)) {
    for (const name of names) {
      assert.ok(existsSync(join(SKILLS_DIR, name, 'SKILL.md')), `${role} names a missing skill: ${name}`)
    }
  }
})

test('no shipped skill is orphaned from every role', () => {
  const shipped = readdirSync(SKILLS_DIR).filter(entry => existsSync(join(SKILLS_DIR, entry, 'SKILL.md')))
  const assigned = new Set(Object.values(ROLE_SKILLS).flat())
  for (const name of shipped) {
    assert.ok(assigned.has(name), `shipped skill ${name} is assigned to no role, so it can never load`)
  }
})

test('skills follow duty: collectors do not get report templates, writers do not get the collection protocol', () => {
  for (const role of ['dti-collector-cn', 'dti-collector-en']) {
    assert.ok(ROLE_SKILLS[role].includes('dti-news-protocol'))
    assert.equal(ROLE_SKILLS[role].includes('dti-report-templates'), false, `${role} must not carry report templates`)
    assert.equal(ROLE_SKILLS[role].includes('dti-deslop'), false, `${role} must not carry the writing voice skill`)
  }
  for (const role of ['dti-daily-writer', 'dti-research-writer']) {
    assert.ok(ROLE_SKILLS[role].includes('dti-deslop'))
    assert.equal(ROLE_SKILLS[role].includes('dti-news-protocol'), false, `${role} must not carry the collection protocol`)
  }
  // The analyst is forbidden to fetch, so it never needs the collection protocol.
  assert.equal(ROLE_SKILLS['dti-analyst'].includes('dti-news-protocol'), false)
})

test('the two writers split by genre instead of loading both formats', () => {
  assert.ok(ROLE_SKILLS['dti-daily-writer'].includes('dti-report-daily'))
  assert.equal(ROLE_SKILLS['dti-daily-writer'].includes('dti-report-research'), false)
  assert.ok(ROLE_SKILLS['dti-research-writer'].includes('dti-report-research'))
  assert.equal(ROLE_SKILLS['dti-research-writer'].includes('dti-report-daily'), false)
})

// Every skill a preset's own text names must be loadable by that preset. The
// run line once told the lead to follow dti-news-protocol and dti-toolchain,
// which the main preset hides, so the run hit "unknown or no longer available"
// and read the protocol off disk instead.
test('no preset names a skill its own allow-list hides', () => {
  const text = readFileSync(join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml'), 'utf8')
  const shipped = new Set(loadShippedSkills(shippedSkillsRoot()).map(skill => skill.name))
  const blocks = text.split(/\n\s*- id: preset-/).slice(1)
  assert.ok(blocks.length >= 7, 'expected one block per preset')
  let checked = 0
  for (const block of blocks) {
    const matched = /role:\s*([a-z0-9-]+)/.exec(block)
    if (matched === null) continue
    const role = matched[1]
    if (ROLE_SKILLS[role] === undefined) continue
    const allowed = new Set(ROLE_SKILLS[role])
    for (const name of block.match(/dti-[a-z0-9-]+/g) ?? []) {
      if (!shipped.has(name)) continue
      assert.ok(allowed.has(name), role + ' names ' + name + ', which its allow-list hides')
      checked += 1
    }
  }
  assert.ok(checked >= 7, 'the scan must find the shipped skill references')
})

test('parseSkillDocument reads the shipped frontmatter', () => {
  const parsed = parseSkillDocument('---\nname: demo\ndescription: 一句话\n---\n# Body\n', '/tmp/demo')
  assert.deepEqual(parsed, { name: 'demo', description: '一句话', body: '# Body\n', dir: '/tmp/demo' })
  assert.equal(parseSkillDocument('no frontmatter', '/tmp'), undefined)
})

test('the provider lists only the role allow-list and gates get() on the same set', async () => {
  const all = loadShippedSkills(shippedSkillsRoot())
  assert.ok(all.length >= 7, 'the shipped skills must be readable from the package')
  const provider = createRoleSkillProvider('dti-collector-cn', all)
  const listed = await provider.list({})
  const names = listed.map(item => item.name).sort()
  assert.deepEqual(names, ['dti-news-protocol', 'dti-pipeline-roots'])
  // A name outside the role's list must not be loadable even if asked directly.
  const denied = await provider.get({ name: 'dti-report-templates' })
  assert.equal(denied, undefined)
  const allowed = await provider.get({ name: 'dti-news-protocol' })
  assert.ok(allowed !== undefined && allowed.content.length > 0)
})

test('the preset entry registers a provider only for a known role', async () => {
  const { apply } = await import('../lib/role-skills-entry.js')
  const calls = []
  const ctx = {
    skills: { registerProvider: (create) => { calls.push(create) ; return () => {} } },
  }
  apply(ctx, { role: 'dti-collector-cn' })
  assert.equal(calls.length, 1)
  const provider = calls[0]({ signal: new AbortController().signal, invalidate: () => {} })
  const listed = await provider.list({})
  assert.deepEqual(listed.map(item => item.name).sort(), ['dti-news-protocol', 'dti-pipeline-roots'])
})

test('the preset entry refuses an unknown role instead of serving everything', async () => {
  const { apply } = await import('../lib/role-skills-entry.js')
  let registered = 0
  apply({ skills: { registerProvider: () => { registered += 1; return () => {} } } }, { role: 'not-a-role' })
  assert.equal(registered, 0)
})

test('the preset entry declares the skills dependency', async () => {
  const entry = await import('../lib/role-skills-entry.js')
  // Without this the host refuses `ctx.skills`, and because the row lives in a
  // role preset the failure aborts the whole preset — every role session dies.
  assert.deepEqual(entry.inject, ['skills'])
})

test('the shipped skills provenance manifest covers exactly the skill directories', async () => {
  const { readdirSync } = await import('node:fs')
  const skillsRoot = shippedSkillsRoot()
  const dirs = readdirSync(skillsRoot, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort()
  const manifest = JSON.parse(readFileSync(join(skillsRoot, 'provenance.json'), 'utf8'))
  assert.equal(manifest.schemaVersion, 1)
  assert.ok(manifest.owner && manifest.license, 'owner and license must be declared')
  assert.deepEqual(Object.keys(manifest.skills).sort(), dirs,
    'every shipped skill must have a provenance entry and no entry may name a missing skill')
  for (const [name, entry] of Object.entries(manifest.skills)) {
    assert.ok(entry.origin, `${name} must declare its origin`)
    assert.ok(entry.source, `${name} must declare its source path`)
  }
})
