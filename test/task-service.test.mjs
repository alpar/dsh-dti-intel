import test from 'node:test'
import { tmpdir as _tmp } from 'node:os'
import { join as _join } from 'node:path'
process.env.DTI_STORAGE_DIR = _join(_tmp(), 'dti-test-storages-' + process.pid)
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createTaskStore } from '../lib/automation/tasks/task-store.js'
import { memoryTaskTable } from './helpers/memory-task-table.mjs'
import { createTaskService, displayTitle } from '../lib/automation/tasks/task-service.js'
import { LIMIT_DEFAULTS } from '../lib/automation/tasks/task-model.js'
import { TASK_PREFIX } from '../lib/automation/tasks/task-model.js'
import { apply } from '../lib/config/index.js'

const BUILTIN = {
  'daily-news': {
    category: 'daily', title: '数字孪生情报日报', description: '内置日报',
    instruction: '生成当日日报', trigger: { cadence: 'daily', time: '08:00', timeZone: 'Asia/Shanghai' },
    limits: { ...LIMIT_DEFAULTS }, notifications: { inApp: true, onFailure: true, onSuccess: false },
  },
}

async function harness(options = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'dti-service-'))
  const table = memoryTaskTable()
  const store = createTaskStore({ table: () => table })
  const runCalls = []
  const svc = createTaskService({
    store,
    definitions: new Map(Object.entries(BUILTIN)),
    defaultCwd: '/tmp/work',
    profileName: 'desktop',
    ...(options.withRunner === false ? {} : {
      runTask: async task => {
        runCalls.push(task)
        return { runId: 'run-1', taskId: task.id, status: 'succeeded' }
      },
    }),
  })
  return { svc, store, runCalls, dir }
}

test('create writes a custom task to the local table with a scheduler trigger', async () => {
  const h = await harness()
  const task = await h.svc.create({
    title: '我的任务', instruction: '只做这件事', category: 'research',
    description: '背景', trigger: { cadence: 'daily', time: '09:00', timeZone: 'Asia/Shanghai' },
  })
  assert.equal(task.origin, 'custom')
  assert.equal(task.state, 'active')
  assert.equal(task.category, 'research')
  assert.ok(task.id.startsWith('dti_'))
  const row = await h.store.get(task.id)
  assert.equal(row.carrierId, undefined, 'no host carrier id is written anymore')
  assert.equal(row.ownSchedule, true)
  assert.deepEqual(row.trigger, { cadence: 'daily', time: '09:00', timeZone: 'Asia/Shanghai' })
  assert.equal(displayTitle(task), '我的任务')
  const prompt = await h.svc.promptFor(task)
  assert.ok(prompt.includes('任务指令（唯一可执行指令）'))
  assert.ok(prompt.includes('只做这件事'))
  assert.ok(prompt.includes('任务分类输出要求'))
  await rm(h.dir, { recursive: true, force: true })
})

test('enableTemplate activates a builtin once, without a custom copy', async () => {
  const h = await harness()
  const first = await h.svc.enableTemplate('daily-news')
  assert.equal(first.origin, 'builtin')
  assert.equal(first.state, 'active')
  assert.equal(first.title, '数字孪生情报日报')
  const second = await h.svc.enableTemplate('daily-news')
  assert.equal(second.id, first.id, 're-enable reuses the same record')
  const rows = await h.store.list()
  assert.equal(rows.length, 1)
  assert.deepEqual(rows[0].trigger, { cadence: 'daily', time: '08:00', timeZone: 'Asia/Shanghai' })
  await rm(h.dir, { recursive: true, force: true })
})

test('copy creates a paused custom task with its own trigger', async () => {
  const h = await harness()
  const builtin = await h.svc.enableTemplate('daily-news')
  const copy = await h.svc.copy(builtin.id)
  assert.equal(copy.origin, 'custom')
  assert.equal(copy.state, 'paused')
  assert.ok(copy.title.endsWith('（副本）'))
  assert.equal(copy.instruction, '生成当日日报')
  const row = await h.store.get(copy.id)
  assert.ok(!row.carrierId, 'copy owns no host carrier')
  assert.deepEqual(row.trigger, { cadence: 'daily', time: '08:00', timeZone: 'Asia/Shanghai' })
  assert.equal((await h.store.list()).length, 2)
  await rm(h.dir, { recursive: true, force: true })
})

test('copy rejects a custom task', async () => {
  const h = await harness()
  const custom = await h.svc.create({
    title: 'x', instruction: 'y', category: 'daily',
    trigger: { cadence: 'daily', time: '08:00' },
  })
  await assert.rejects(() => h.svc.copy(custom.id), err => err.code === 'INVALID_ORIGIN')
  await rm(h.dir, { recursive: true, force: true })
})

test('patch writes overrides for builtin and keeps the scheduler trigger in sync', async () => {
  const h = await harness()
  const builtin = await h.svc.enableTemplate('daily-news')
  const patched = await h.svc.patch(builtin.id, {
    instruction: '新指令', title: '改名',
    trigger: { cadence: 'weekly', time: '09:30', timeZone: 'Asia/Shanghai', weekdays: [2, 4] },
  })
  assert.equal(patched.instruction, '新指令')
  assert.equal(patched.title, '改名')
  assert.equal(patched.trigger.cadence, 'weekly')
  const stored = await h.store.get(builtin.id)
  assert.equal(stored.overrides.instruction, '新指令')
  assert.equal(stored.trigger.cadence, 'weekly', 'top-level trigger mirrors the edit for the scheduler')
  assert.deepEqual(stored.trigger.weekdays, [2, 4])
  await rm(h.dir, { recursive: true, force: true })
})

test('patch rejects an empty instruction via validateWire', async () => {
  const h = await harness()
  const builtin = await h.svc.enableTemplate('daily-news')
  await assert.rejects(() => h.svc.patch(builtin.id, { instruction: '   ' }), err => err.code === 'INVALID_INPUT')
  await rm(h.dir, { recursive: true, force: true })
})

test('state transitions and hibernate clear overrides', async () => {
  const h = await harness()
  const builtin = await h.svc.enableTemplate('daily-news')
  await h.svc.patch(builtin.id, { title: '改过的标题' })
  const paused = await h.svc.setState(builtin.id, 'paused')
  assert.equal(paused.state, 'paused')
  assert.equal((await h.store.get(builtin.id)).state, 'paused')
  const active = await h.svc.setState(builtin.id, 'active')
  assert.equal(active.state, 'active')
  const hibernated = await h.svc.hibernate(builtin.id)
  assert.equal(hibernated.state, 'dormant')
  assert.equal(hibernated.title, '数字孪生情报日报', 'hibernate restores the definition')
  assert.equal((await h.svc.list()).length, 0, 'a hibernated builtin is not a task')
  await rm(h.dir, { recursive: true, force: true })
})

test('delete removes the custom row, but refuses builtin', async () => {
  const h = await harness()
  const builtin = await h.svc.enableTemplate('daily-news')
  await assert.rejects(() => h.svc.remove(builtin.id), err => err.code === 'INVALID_ORIGIN')
  const custom = await h.svc.create({
    title: 'x', instruction: 'y', category: 'daily',
    trigger: { cadence: 'daily', time: '08:00' },
  })
  assert.equal(await h.svc.remove(custom.id), true)
  assert.equal(await h.svc.get(custom.id), undefined)
  await rm(h.dir, { recursive: true, force: true })
})

test('list reads the local table without any host carrier', async () => {
  const h = await harness()
  await h.svc.enableTemplate('daily-news')
  await h.svc.create({
    title: 'x', instruction: 'y', category: 'pictorial',
    trigger: { cadence: 'weekly', time: '09:00', weekdays: [1, 3] },
  })
  const rows = await h.svc.list()
  assert.equal(rows.length, 2)
  assert.ok(rows.every(r => r.id && r.createdAt !== undefined))
  assert.ok(rows.some(r => r.category === 'pictorial'))
  assert.ok(rows.some(r => r.origin === 'builtin'))
  await rm(h.dir, { recursive: true, force: true })
})

test('run delegates to the injected runner', async () => {
  const h = await harness()
  const builtin = await h.svc.enableTemplate('daily-news')
  const result = await h.svc.run(builtin.id)
  assert.equal(result.status, 'succeeded')
  assert.equal(h.runCalls.length, 1)
  assert.equal(h.runCalls[0].id, builtin.id)
  await rm(h.dir, { recursive: true, force: true })
})

test('run fails closed when no runner is bound', async () => {
  const h = await harness({ withRunner: false })
  const builtin = await h.svc.enableTemplate('daily-news')
  await assert.rejects(() => h.svc.run(builtin.id), err => err.code === 'UPSTREAM')
  await rm(h.dir, { recursive: true, force: true })
})

test('syncTemplate keeps real edits while re-applying the template and its state', async () => {
  const h = await harness()
  const builtin = await h.svc.enableTemplate('daily-news')
  await h.svc.patch(builtin.id, { title: '改过的标题', instruction: '改过的指令' })
  await h.svc.setState(builtin.id, 'paused')
  const changed = await h.svc.get(builtin.id)
  assert.equal(changed.title, '改过的标题')
  const synced = await h.svc.syncTemplate(builtin.id)
  // A real edit is a decision: syncing used to throw it away and keep only the
  // workspace, so one click silently reverted a rewritten title or order.
  assert.equal(synced.title, '改过的标题', 'a rewritten title survives the sync')
  assert.equal(synced.instruction, '改过的指令', 'a rewritten order survives the sync')
  assert.equal(synced.state, 'paused', 'sync does not change active/dormant state')
  assert.equal((await h.svc.list()).length, 1, 'synced task stays in the task list')
  await rm(h.dir, { recursive: true, force: true })
})

test('syncTemplate drops overrides that only copy the template default', async () => {
  // The point of the sync is that a shipped template fix reaches the task. An
  // override equal to the definition carries no intent, so it must not shadow
  // the new definition; anything actually changed stays.
  const h = await harness()
  const builtin = await h.svc.enableTemplate('daily-news')
  const definition = await h.svc.get(builtin.id)
  await h.svc.patch(builtin.id, {
    title: definition.title,
    description: '自己改过的说明',
  })
  const synced = await h.svc.syncTemplate(builtin.id)
  assert.equal(synced.title, definition.title, 'a copy of the default resolves through the definition')
  assert.equal(synced.description, '自己改过的说明', 'the real edit is kept')
  const overrides = (await h.store.get(builtin.id)).overrides || {}
  assert.equal(overrides.title, undefined, 'a copy of the default is not stored as an override')
  assert.equal(overrides.description, '自己改过的说明')
  await rm(h.dir, { recursive: true, force: true })
})

test('promptFor combines the global gate and the task Feishu switch', async () => {
  const h = await harness()
  const task = await h.svc.create({
    title: '推送闸门测试', instruction: '只做这件事', category: 'daily',
    trigger: { cadence: 'daily', time: '08:00' },
  })
  apply(undefined, { pushEnabled: false, feishuHomeChatId: '' })
  try {
    const off = await h.svc.promptFor(task)
    assert.ok(off.includes('总开关=关闭'), 'global off must win')
  } finally {
    apply(undefined, { pushEnabled: true, feishuHomeChatId: '' })
  }
  const onDefault = await h.svc.promptFor(task)
  assert.ok(onDefault.includes('总开关=开启'), 'the task Feishu switch defaults on, so pushing is allowed when the global gate is on')
  const feishuOff = await h.svc.patch(task.id, { notifications: { inApp: true, onFailure: true, onSuccess: false, feishu: false } })
  const off = await h.svc.promptFor(feishuOff)
  assert.ok(off.includes('任务开关=关闭'), 'turning the task switch off must surface')
  await rm(h.dir, { recursive: true, force: true })
})

test('sync and hibernate keep the workspace choice', async () => {
  const h = await harness()
  const builtin = await h.svc.enableTemplate('daily-news')
  await h.svc.patch(builtin.id, { workspace: 'ws-chosen', workspaceTitle: '我的工作区' })

  const synced = await h.svc.syncTemplate(builtin.id)
  // A template reset replaces the definition copy, not a real user decision.
  // CapGen keeps the workspace for the same reason: it is the one override that
  // is a choice even when it equals the default.
  assert.equal(synced.workspace, 'ws-chosen', 'sync must not reset the workspace')
  assert.equal(synced.workspaceTitle, '我的工作区')

  const hibernated = await h.svc.hibernate(builtin.id)
  assert.equal(hibernated.workspace, 'ws-chosen', 'hibernate must not reset the workspace')
  await rm(h.dir, { recursive: true, force: true })
})

test('a copy carries the background scaffolding and the deliverable path', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dti-copy-'))
  const table = memoryTaskTable()
  const store = createTaskStore({ table: () => table })
  const svc = createTaskService({
    store,
    definitions: new Map([['with-body', {
      category: 'monthly', title: '月度深潜', description: '内置月报',
      instruction: '只做本月深潜。', context: '采集窗口：最近 30 天。',
      output: 'reports/{{month}}-deepdive.md',
      trigger: { cadence: 'monthly', time: '10:00', timeZone: 'Asia/Shanghai', dayOfMonth: 15 },
      limits: { ...LIMIT_DEFAULTS }, notifications: { inApp: true, onFailure: true, onSuccess: false },
    }]]),
    defaultCwd: '/tmp/work',
    profileName: 'desktop',
  })
  const builtin = await svc.enableTemplate('with-body')
  const copied = await svc.copy(builtin.id)
  // A copy has no definition behind it, so anything left out is lost for good.
  assert.equal(copied.context, '采集窗口：最近 30 天。', 'the scaffolding travels with the copy')
  assert.equal(copied.output, 'reports/{{month}}-deepdive.md', 'the deliverable path travels with the copy')
  assert.equal(copied.trigger.dayOfMonth, 15, 'the monthly day travels with the copy')
  await rm(dir, { recursive: true, force: true })
})

test('syncTemplate refuses custom tasks', async () => {
  const h = await harness()
  const custom = await h.svc.create({
    title: 'x', instruction: 'y', category: 'daily',
    trigger: { cadence: 'daily', time: '08:00' },
  })
  await assert.rejects(() => h.svc.syncTemplate(custom.id), err => err.code === 'INVALID_ORIGIN')
  await rm(h.dir, { recursive: true, force: true })
})

test('create drops unknown wire fields instead of storing them', async () => {
  // The create path used to spread the raw wire into `custom`, so any stray key
  // landed in the record and sat there until a later rename made it active.
  const h = await harness()
  const task = await h.svc.create({
    title: '白名单测试', instruction: '只做这件事', category: 'daily',
    trigger: { cadence: 'daily', time: '08:00' },
    bogusField: 'must not persist',
    anotherOne: { nested: true },
  })
  const row = await h.store.get(task.id)
  const custom = row && typeof row === 'object' ? row.custom : undefined
  assert.ok(custom !== undefined, 'a custom task stores its fields')
  assert.equal(custom.bogusField, undefined, 'an unknown key must not be stored')
  assert.equal(custom.anotherOne, undefined, 'nor a nested unknown key')
  assert.equal(custom.title, '白名单测试', 'known fields still land')
  assert.equal(custom.instruction, '只做这件事')
  await rm(h.dir, { recursive: true, force: true })
})
