import test from 'node:test'
import assert from 'node:assert/strict'
import { memoryTaskTable } from './helpers/memory-task-table.mjs'
import { removeOrphanBuiltinTasks } from '../lib/automation/tasks/orphan-builtin-cleanup.js'

function rowsOf(table) {
  return [...table.entries()].map(([key, value]) => [key, value])
}

test('a builtin row whose template is gone is dropped', async () => {
  const table = memoryTaskTable([
    { id: 'builtin_dti-tender-patent-daily', origin: 'builtin', sourceBuiltinId: 'dti-tender-patent-daily', state: 'dormant' },
  ])
  const logged = []
  const result = await removeOrphanBuiltinTasks({
    tableOrUndefined: () => table,
    templateIds: () => ['dti-tender-daily', 'dti-patent-daily'],
    log: (level, message, detail) => logged.push({ level, message, detail }),
  })
  assert.deepEqual(result.removed, ['builtin_dti-tender-patent-daily'])
  assert.equal(table.snapshot().length, 0, 'the dangling row is gone')
  assert.equal(logged.length, 1, 'the removal is logged')
  assert.equal(logged[0].message, 'orphan_builtin_tasks_removed')
})

test('a builtin row with a live template, and a normal task, both survive', async () => {
  const table = memoryTaskTable([
    { id: 'builtin_dti-patent-daily', origin: 'builtin', sourceBuiltinId: 'dti-patent-daily', state: 'active' },
    { id: 'custom_1', title: '手写任务', state: 'active' },
  ])
  const result = await removeOrphanBuiltinTasks({
    tableOrUndefined: () => table,
    templateIds: () => ['dti-patent-daily'],
    log: () => {},
  })
  assert.deepEqual(result.removed, [])
  const keys = rowsOf(table).map(([key]) => key).sort()
  assert.deepEqual(keys, ['builtin_dti-patent-daily', 'custom_1'])
})

test('the pass is idempotent and tolerates a missing table', async () => {
  const table = memoryTaskTable([
    { id: 'builtin_gone', origin: 'builtin', sourceBuiltinId: 'gone', state: 'dormant' },
  ])
  const options = { tableOrUndefined: () => table, templateIds: () => [], log: () => {} }
  assert.deepEqual((await removeOrphanBuiltinTasks(options)).removed, ['builtin_gone'])
  assert.deepEqual((await removeOrphanBuiltinTasks(options)).removed, [], 'second run does nothing')
  assert.deepEqual((await removeOrphanBuiltinTasks({ ...options, tableOrUndefined: () => undefined })).removed, [])
})

test('a builtin row with no source id at all is treated as dangling', async () => {
  const table = memoryTaskTable([{ id: 'builtin_blank', origin: 'builtin', state: 'dormant' }])
  const result = await removeOrphanBuiltinTasks({
    tableOrUndefined: () => table,
    templateIds: () => ['dti-patent-daily'],
    log: () => {},
  })
  assert.deepEqual(result.removed, ['builtin_blank'])
})
