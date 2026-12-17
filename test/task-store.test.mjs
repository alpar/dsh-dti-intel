import test from 'node:test'
import { tmpdir as _tmp } from 'node:os'
import { join as _join } from 'node:path'
process.env.DTI_STORAGE_DIR = _join(_tmp(), 'dti-test-storages-' + process.pid)
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createTaskStore } from '../lib/automation/tasks/task-store.js'
import { memoryTaskTable } from './helpers/memory-task-table.mjs'

/** A store over an isolated in-memory table, plus an optional legacy file. */
function scratch() {
  const dir = ''
  return { dir, table: memoryTaskTable() }
}

test('store persists tasks and round-trips them', async () => {
  const { table } = scratch()
  let clock = Date.parse('2026-12-03T00:00:00Z')
  const store = createTaskStore({ table: () => table, now: () => clock })
  await store.put({ id: 't1', origin: 'custom', state: 'active', category: 'daily', title: 'A' })
  clock += 1000
  await store.put({ id: 't2', origin: 'builtin', state: 'dormant', category: 'weekly', title: 'B' })
  const rows = await store.list()
  assert.deepEqual(rows.map(r => r.id), ['t1', 't2'])
  assert.equal(rows[1].createdAt, '2026-12-03T00:00:01.000Z')
  // The host table holds both rows; nothing is written to a file of our own.
  assert.equal(table.snapshot().length, 2)
  assert.equal(table.snapshot()[0].schemaVersion, 1)
})

test('patch preserves identity and bumps updatedAt; remove deletes', async () => {
  const { table } = scratch()
  let clock = 1000
  const store = createTaskStore({ table: () => table, now: () => clock })
  await store.put({ id: 't1', origin: 'custom', state: 'active', category: 'daily', title: 'A' })
  clock += 500
  const patched = await store.patch('t1', row => ({ ...row, category: 'monthly' }))
  assert.equal(patched.category, 'monthly')
  assert.equal(patched.createdAt, '1970-01-01T00:00:01.000Z')
  assert.equal(patched.updatedAt, '1970-01-01T00:00:01.500Z')
  assert.equal(await store.patch('missing', row => row), undefined)
  assert.equal(await store.remove('t1'), true)
  assert.equal(await store.remove('t1'), false)
  assert.equal((await store.list()).length, 0)
})

test('serialize prevents interleaved writes', async () => {
  const { table } = scratch()
  const store = createTaskStore({ table: () => table })
  await Promise.all([
    store.put({ id: 'a', origin: 'custom', state: 'active', category: 'daily', title: 'A' }),
    store.put({ id: 'b', origin: 'custom', state: 'active', category: 'daily', title: 'B' }),
    store.put({ id: 'c', origin: 'custom', state: 'active', category: 'daily', title: 'C' }),
  ])
  assert.deepEqual(table.snapshot().map(t => t.id).sort(), ['a', 'b', 'c'])
})

test('repair clamps stored limits on read instead of failing the table', async () => {
  const { table } = scratch()
  table.put('ok', { id: 'ok', origin: 'custom', state: 'active', category: 'daily', title: 'OK' })
  table.put('bad', { id: 'bad', origin: 'weird', state: '??', category: 'daily', title: 'BAD',
    limits: { runTimeoutMinutes: 9999, idleTimeoutMinutes: -5 } })
  const store = createTaskStore({ table: () => table })
  const rows = await store.list()
  assert.equal(rows.length, 2)
  const bad = rows.find(r => r.id === 'bad')
  assert.equal(bad.origin, 'custom')
  assert.equal(bad.state, 'active')
  assert.equal(bad.limits.runTimeoutMinutes, 120)
  assert.equal(bad.limits.idleTimeoutMinutes, 1)
})

test('a fresh store with no file starts empty', async () => {
  const { table } = scratch()
  const store = createTaskStore({ table: () => table })
  assert.deepEqual(await store.list(), [])
  assert.equal(await store.get('missing'), undefined)
})

test('two stores over one table read each other’s writes', async () => {
  const { table } = scratch()
  const storeA = createTaskStore({ table: () => table })
  const storeB = createTaskStore({ table: () => table })
  await storeA.put({ id: 't1', origin: 'custom', state: 'active', category: 'daily', title: 'A' })

  assert.equal((await storeA.list())[0].state, 'active')
  await storeB.patch('t1', row => ({ ...row, state: 'paused' }))
  assert.equal((await storeA.list())[0].state, 'paused', 'the first store must not return a stale cached row')
  assert.equal((await storeA.get('t1')).state, 'paused')
})

test('concurrent first reads and a failed ready do not poison later reads', async () => {
  const { table } = scratch()
  table.put('t1', { id: 't1', origin: 'custom', state: 'active', category: 'daily', title: 'A' })
  let release
  const gate = new Promise(resolve => { release = resolve })
  const store = createTaskStore({ table: () => table, ready: () => gate })
  const pending = Promise.all([store.list(), store.list()])
  release()
  const [first, second] = await pending
  assert.equal(first[0].id, 't1')
  assert.equal(second[0].id, 't1')

  let attempts = 0
  const retrying = createTaskStore({
    table: () => table,
    ready: async () => {
      attempts += 1
      if (attempts === 1) throw new Error('domain is not open yet')
    },
  })
  await assert.rejects(() => retrying.list(), /not open yet/)
  assert.equal((await retrying.list())[0].id, 't1', 'a failed ready attempt must not permanently poison the store')
})

test('an older tasks.json is imported once, explicitly', async () => {
  // Repair-on-read fixes values; a migration fixes shape. The import is the one
  // path that still reads a file, and it must be idempotent: a second run cannot
  // clobber a row edited after the first.
  const dir = await mkdtemp(join(tmpdir(), 'dti-store-'))
  try {
    const file = join(dir, 'tasks.json')
    await writeFile(file, JSON.stringify({
      schemaVersion: 1,
      tasks: [{
        id: 'legacy-1', origin: 'custom', state: 'active', category: 'daily',
        title: '旧记录', keepMe: 'forward-compatible',
      }],
    }), 'utf8')

    const table = memoryTaskTable()
    const store = createTaskStore({ table: () => table, legacyFile: file })
    assert.equal(await store.importLegacy(), 1, 'one row imported')
    const rows = await store.list()
    assert.equal(rows[0].schemaVersion, 1, 'a legacy row is stamped on import')
    assert.equal(rows[0].keepMe, 'forward-compatible', 'unknown fields survive')
    assert.equal(rows[0].title, '旧记录')

    // Idempotent: an edit survives a second import.
    await store.patch('legacy-1', row => ({ ...row, title: '改过' }))
    assert.equal(await store.importLegacy(), 0, 'nothing re-imported')
    assert.equal((await store.get('legacy-1')).title, '改过')
  } finally { await rm(dir, { recursive: true, force: true }) }
})
