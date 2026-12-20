/**
 * Regression for the missing gateway trio in subagent tool surfaces.
 *
 * The lead preset mounts dti-automation (where dti_source_* are registered) but
 * subagent presets never do. ROLE_TOOL_ALLOW naming the tools was not enough:
 * a preset cannot surface a tool that is only registered in another preset's
 * scope. These tests pin the preset wiring and the standalone gateway entry.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMAIN_NAME, domainSpec } from '../lib/automation/storage/storage-domain.js'
import { openMemoryDomain } from '../lib/automation/storage/memory-domain.js'
import { createSourceStore } from '../lib/automation/sources/source-store.js'
import { ROLE_TOOL_ALLOW } from '../lib/automation/roles/role-tool-surface.js'
import { apply as applySourceGateway } from '../lib/source-gateway-entry.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PATCH = join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml')
const GATEWAY_NAME = "'@alpar/dsh-dti-intel/source-gateway'"
const RETRIEVAL = ['dti-collector-cn', 'dti-collector-en', 'dti-verifier']
const NON_RETRIEVAL = ['dti-analyst', 'dti-daily-writer', 'dti-research-writer', 'dti-painter']

function blockFor(text, id) {
  const start = text.indexOf('        id: ' + id)
  assert.ok(start >= 0, 'missing preset block ' + id)
  const next = text.indexOf('\n    - id: preset-', start)
  return next < 0 ? text.slice(start) : text.slice(start, next)
}

test('only the three retrieval presets mount the source-gateway entry', () => {
  const text = readFileSync(PATCH, 'utf8')
  for (const id of RETRIEVAL) {
    const block = blockFor(text, id)
    assert.ok(block.includes(GATEWAY_NAME), id + ' must mount the source gateway entry')
    for (const name of ['dti_source_state', 'dti_source_call', 'dti_source_call_batch']) {
      assert.ok(ROLE_TOOL_ALLOW[id].includes(name), id + ' allow-list must keep ' + name)
    }
  }
  for (const id of NON_RETRIEVAL) {
    assert.equal(blockFor(text, id).includes(GATEWAY_NAME), false, id + ' must not mount the gateway entry')
  }
  assert.equal(text.split(GATEWAY_NAME).length - 1, 3, 'exactly three gateway mounts')
})

test('the preset gateway entry registers the trio and reads the shared source store', async () => {
  const domain = openMemoryDomain(DOMAIN_NAME, Object.keys(domainSpec.tables))
  const store = createSourceStore({ table: name => domain.table(name) })
  await store.ensureSeeded()
  await store.updateSettings('github', { enabled: false })
  const registered = new Map()
  const warnings = []
  const ctx = {
    tools: { register: tool => { registered.set(tool.name, tool); return () => {} } },
    credentials: { describe: async () => ({ configured: true }), set: async () => {}, unset: async () => {} },
    get: name => name === 'storageDomain'
      ? { open: async () => domain }
      : name === 'agentPresets' ? { composedPreset: () => 'dti-collector-en' } : undefined,
    logger: { warn: message => warnings.push(String(message)) },
  }
  applySourceGateway(ctx)
  assert.deepEqual([...registered.keys()].sort(), ['dti_source_call', 'dti_source_call_batch', 'dti_source_state'])
  assert.equal(warnings.some(message => message.includes('dti-source-gateway')), false,
    'the entry must not report a registration failure')

  // The entry opens the shared domain asynchronously (runMigrations also logs
  // warnings on a fresh CI machine, so warnings cannot be asserted empty).
  // Poll gateway.state until the open settles instead of sleeping a fixed time.
  const agent = { ctx: {}, session: { id: 'gw-preset-sess', header: { cwd: '/tmp/ws/runs/run-preset-1' } } }
  let view
  for (let attempt = 0; attempt < 200 && view === undefined; attempt += 1) {
    try { view = await registered.get('dti_source_state').execute({}, { agent }) }
    catch { await new Promise(resolve => setTimeout(resolve, 5)) }
  }
  assert.ok(view, 'gateway state must resolve once the shared domain has opened')
  assert.equal(view.role, 'dti-collector-en')
  assert.ok(view.blocked.some(x => x.id === 'github' && x.reason === 'disabled'))

  await store.updateSettings('github', { enabled: true })
  await store.updateSettings('github', { roles: ['dti-collector-cn'] })
  const view2 = await registered.get('dti_source_state').execute({}, { agent })
  assert.ok(view2.blocked.some(x => x.id === 'github' && x.reason === 'role_not_granted'))
})
