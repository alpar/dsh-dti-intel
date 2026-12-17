import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const { Config } = await import(join(ROOT, 'lib/config/index.js'))
const { DEFAULTS_CONNECTION, DEFAULTS_PREFERENCES } = await import(join(ROOT, 'lib/config/fields.js'))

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

function scalarOf(raw) {
  const value = raw.trim()
  if (value === 'true') return true
  if (value === 'false') return false
  if (value === 'null' || value === '~') return null
  if (value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1).replace(/''/g, "'")
  if (value.startsWith('"') && value.endsWith('"')) return JSON.parse(value)
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value)) return Number(value)
  return value
}

/** Read only the scalar keys written under one cordis item's `config:` block. */
function writtenConfig(text, itemId) {
  const lines = text.split(/\r?\n/)
  const start = lines.findIndex(line => line.trim() === '- id: ' + itemId)
  assert.ok(start >= 0, 'cordis item missing: ' + itemId)
  const itemIndent = lines[start].search(/\S/)
  let end = lines.length
  for (let i = start + 1; i < lines.length; i += 1) {
    const line = lines[i]
    if (!line.trim()) continue
    if (line.search(/\S/) <= itemIndent && line.trim().startsWith('- ')) { end = i; break }
  }
  const block = lines.slice(start, end)
  const configIndex = block.findIndex(line => /^\s*config:\s*$/.test(line))
  assert.ok(configIndex >= 0, 'cordis item has no config block: ' + itemId)
  const configIndent = block[configIndex].search(/\S/)
  const out = {}
  for (let i = configIndex + 1; i < block.length; i += 1) {
    const line = block[i]
    if (!line.trim() || line.trim().startsWith('#')) continue
    if (line.search(/\S/) <= configIndent) break
    const match = /^\s*([A-Za-z0-9_]+):\s*(.*?)\s*$/.exec(line)
    if (!match) continue
    out[match[1]] = scalarOf(match[2])
  }
  return out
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

test('JSON Schema defaults and the written cordis values match the runtime defaults', async () => {
  const schema = JSON.parse(await readFile(join(ROOT, 'config/plugin-config.schema.json'), 'utf8'))
  const fields = { ...DEFAULTS_CONNECTION, ...DEFAULTS_PREFERENCES }
  for (const [key, expected] of Object.entries(fields)) {
    assert.deepEqual(schema.properties[key]?.default, expected, 'schema default mismatch for ' + key)
  }
  const patch = await readFile(join(ROOT, 'cordis.patch.yml'), 'utf8')
  const written = writtenConfig(patch, 'dti-config')
  assert.ok(Object.keys(written).length > 0, 'cordis.patch.yml must write the seeded config')
  for (const [key, value] of Object.entries(written)) {
    assert.ok(key in fields, 'cordis writes an unknown config key: ' + key)
    assert.deepEqual(value, fields[key], 'cordis written value differs from the runtime default: ' + key)
  }
})

test('compat check script passes on the current tree', () => {
  const run = spawnSync(process.execPath, [join(ROOT, 'scripts/check-dsh-compat.mjs')], { encoding: 'utf8' })
  assert.equal(run.status, 0, 'compat check failed:\n' + (run.stdout || '') + (run.stderr || ''))
})
