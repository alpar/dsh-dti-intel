import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DTI_ROLE_PRESET_IDS } from '../lib/automation/roles/role-skills.js'
import { ROLE_LINE } from '../lib/automation/roles/prompt-builder.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

test('README states the real role count and no longer chases the test count', () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8')
  assert.ok(readme.includes('主会话编排七个子 Agent'))
  assert.ok(readme.includes('dti-painter'), 'painter is part of the shipped role list')
  assert.ok(readme.includes('七个专用 spawn 工具'))
  assert.ok(readme.includes('七个角色都是子 Agent'))
  assert.equal(readme.includes('836 项测试'), false)
  assert.equal(/npm test\s+#\s*\d+\s*项测试/.test(readme), false, 'test counts go stale; README describes the command only')
})

test('role comments and prompts reflect eleven skills and seven delegated roles', () => {
  const skills = readdirSync(join(ROOT, 'preset/dsh-dti-intel/skills'))
    .filter(name => existsSync(join(ROOT, 'preset/dsh-dti-intel/skills', name, 'SKILL.md')))
  assert.equal(skills.length, 11)
  assert.equal(DTI_ROLE_PRESET_IDS.length, 7)
  const source = readFileSync(join(ROOT, 'src/automation/roles/role-skills.ts'), 'utf8')
  assert.ok(source.includes('eleven skills shipped'))
  assert.ok(source.includes('seven delegated\n * roles'))
  assert.ok(ROLE_LINE.includes('dti-painter'), 'the run line names the painter role')
  assert.ok(ROLE_LINE.includes('dti-report-pictorial'), 'the delegated skills include pictorial reports')
})
