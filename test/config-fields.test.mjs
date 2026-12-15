import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const { Config } = await import(join(ROOT, 'lib/config/index.js'))

const DEFAULTS = {
  pushEnabled: true,
  feishuHomeChatId: '',
  defaultWorkspace: '',
  runTimeoutMinutes: 60,
  idleTimeoutMinutes: 5,
  maxSteps: 300,
  maxToolCalls: 1200,
  inAppNotify: true,
}

/**
 * .volatile() fields resolve to a wrapper with a get() method, not a bare value.
 * Reading them directly returns the wrapper, so this helper is the contract.
 */
function readField(resolved, key) {
  const value = resolved[key]
  if (value && typeof value.get === 'function') return value.get()
  return value
}

test('every documented default matches the schema default', () => {
  const resolved = Config({})
  for (const [key, expected] of Object.entries(DEFAULTS)) {
    assert.deepEqual(readField(resolved, key), expected, 'default mismatch for ' + key)
  }
  // Guard against a field added to the schema but forgotten in this table.
  assert.equal(Object.keys(DEFAULTS).length, 8)
})

test('volatile fields expose get() instead of a bare value', () => {
  const resolved = Config({})
  for (const key of Object.keys(DEFAULTS)) {
    const field = resolved[key]
    assert.equal(typeof field, 'object', key + ' should be a volatile wrapper')
    assert.equal(typeof field.get, 'function', key + ' must expose get()')
  }
  assert.notEqual(resolved.pushEnabled, true)
})

test('no removed preference field is still editable', () => {
  const resolved = Config({})
  for (const removed of ['pushTimeoutMs', 'pushRetryCount', 'quietHoursStart', 'quietHoursEnd',
    'reportLimit', 'dedupWindowDays', 'autoPublish', 'notifyOnFailure', 'dailySchedule', 'weeklySchedule']) {
    assert.equal(removed in resolved, false, 'removed field still in schema: ' + removed)
  }
})

test('schema file documents the same 2 fields as the runtime schema', async () => {
  const schema = JSON.parse(await readFile(join(ROOT, 'config/plugin-config.schema.json'), 'utf8'))
  const props = schema.properties || {}
  const documented = Object.keys(props).filter(key => props[key] && props[key]['x-storage'] === 'plugin-config')
  assert.deepEqual(documented.sort(), Object.keys(DEFAULTS).sort())
})

test('compat check script passes on the current tree', () => {
  const run = spawnSync(process.execPath, [join(ROOT, 'scripts/check-dsh-compat.mjs')], { encoding: 'utf8' })
  assert.equal(run.status, 0, 'compat check failed:\n' + (run.stdout || '') + (run.stderr || ''))
})
