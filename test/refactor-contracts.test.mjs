import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { TASK_PREFIX } from '../lib/automation/tasks/task-model.js'
import { ARTIFACT_CATEGORIES } from '../lib/automation/runs/run-artifact.js'
import { DTI_ROLE_PRESET_IDS, ROLE_SKILLS, createRoleSkillProvider, isRoleSkillKey, loadShippedSkills, shippedSkillsRoot } from '../lib/automation/roles/role-skills.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

test('one task prefix and one artifact-category symbol survive the mechanical cleanup', () => {
  assert.equal(TASK_PREFIX, '[DTI] ')
  assert.deepEqual(ARTIFACT_CATEGORIES, ['daily', 'weekly', 'monthly', 'monitor', 'pictorial'])
  assert.equal(existsSync(join(ROOT, 'src/automation/reports/error-digest.ts')), false,
    'the empty error-digest forwarding module is gone')
  const files = [
    'src/automation/tasks/task-model.ts',
    'src/automation/tasks/task-service.ts',
    'src/automation/tools/template.ts',
    'src/automation/runs/session-runner.ts',
    'src/plugin-page/server/tasks.ts',
  ]
  const definitions = files.filter(file => /export const TASK_PREFIX\s*=/.test(readFileSync(join(ROOT, file), 'utf8')))
  assert.deepEqual(definitions, ['src/automation/tasks/task-model.ts'], 'the prefix has exactly one owner')
  for (const file of files.slice(2)) {
    const source = readFileSync(join(ROOT, file), 'utf8')
    assert.match(source, /import \{ TASK_PREFIX \} from ['"][^'"]*task-model\.js['"]/, file + ' imports the owner')
    assert.equal(source.includes("'[DTI] '"), false, file + ' must not carry the literal prefix')
    assert.equal(/['"]\[['"]\s*\+\s*['"]DTI\] ['"]/.test(source), false, file + ' must not split the literal')
  }
})

test('role skill keys are narrowed by a real guard instead of a cast', async () => {
  assert.ok(isRoleSkillKey('dsh-dti-intel'))
  for (const role of DTI_ROLE_PRESET_IDS) assert.ok(isRoleSkillKey(role), role + ' must be a known skill key')
  for (const bad of ['', 'unknown-role', null, undefined, 42]) assert.equal(isRoleSkillKey(bad), false)
  assert.equal(Object.keys(ROLE_SKILLS).length, 8)
  const all = loadShippedSkills(shippedSkillsRoot())
  const provider = createRoleSkillProvider('not-a-role', all)
  assert.deepEqual(await provider.list({}), [])
})
