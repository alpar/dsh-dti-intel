import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply, getRuntimeConfig } from '../lib/config/index.js'
import { buildRunPrompt, PUSH_GATE_LINE } from '../lib/automation/roles/prompt-builder.js'
import { resolveTask } from '../lib/automation/tasks/task-model.js'
import { tmpdir as _tmp } from 'node:os'
import { join as _join } from 'node:path'
process.env.DTI_STORAGE_DIR = _join(_tmp(), 'dti-test-storages-' + process.pid)

function tempRoot() {
  return mkdtempSync(join(tmpdir(), 'dti-config-'))
}

test('config.apply publishes the settings snapshot for execution consumers', () => {
  const provided = []
  const ctx = { provide: (name, value) => provided.push({ name, value }) }
  apply(ctx, { feishuHomeChatId: 'oc_test123', pushEnabled: false })
  const effective = getRuntimeConfig()
  assert.equal(effective.feishuHomeChatId, 'oc_test123')
  assert.equal(effective.pushEnabled, false)
  assert.equal(provided.length, 1)
  assert.equal(provided[0].name, 'dtiConfig')
  assert.equal(provided[0].value.feishuHomeChatId, 'oc_test123')
  apply(undefined, {})
})

test('config.apply unwraps volatile references before publishing', () => {
  const chat = { get: () => 'oc_test456' }
  const gate = { get: () => false }
  apply(undefined, { feishuHomeChatId: chat, pushEnabled: gate })
  const effective = getRuntimeConfig()
  assert.equal(effective.feishuHomeChatId, 'oc_test456')
  assert.equal(effective.pushEnabled, false)
  apply(undefined, {})
})

test('only the configured fields reach the runtime snapshot', () => {
  apply(undefined, {})
  assert.deepEqual(Object.keys(getRuntimeConfig()).sort(), ['defaultWorkspace', 'feishuHomeChatId', 'idleTimeoutMinutes', 'inAppNotify', 'maxSteps', 'maxToolCalls', 'pushEnabled', 'runTimeoutMinutes'])
  apply(undefined, {})
})

test('a task that never touched its switches is not told its push switch is off', () => {
  // `resolveTask` fills the defaults, so a row with no stored `notifications`
  // resolves to feishu: true. The scheduler used to read the raw field and fall
  // back to `{}`, which made `feishu === true` false — the run was told
  // "任务开关=关闭" while the switch was on.
  const resolved = resolveTask(
    { id: 'x', origin: 'builtin', sourceBuiltinId: 't', state: 'active', overrides: {} },
    { id: 't', title: 'T', instruction: 'i', category: 'weekly' },
    {},
  )
  assert.equal(resolved.notifications?.feishu, true, 'the default is on')
  const prompt = buildRunPrompt({
    id: 't', title: 'T', instruction: 'i', workspaceRoot: '/ws',
    pushEnabled: true, feishuEnabled: resolved.notifications?.feishu === true,
  })
  assert.ok(prompt.includes(PUSH_GATE_LINE(true)), 'the gate must authorize delivery')
  assert.equal(prompt.includes('任务开关=关闭'), false, 'it must not claim the task switch is off')
})
