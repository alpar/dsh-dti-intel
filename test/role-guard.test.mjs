import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  DTI_ROLE_PRESET_IDS, SIBLING_DENIED_TOOLS, SUBAGENT_WRITE_DENIED_TOOLS,
  roleGuardReasonFor, registerRoleGuard,
} from '../lib/automation/roles/role-guard.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function ctxFor(claim, opts = {}) {
  const presets = opts.noRegistry
    ? undefined
    : {
        composedPreset: c => {
          if (opts.throws) throw new Error('boom')
          return claim
        },
      }
  return {
    get: key => (key === 'agentPresets' ? presets : undefined),
  }
}

test('role ids have one source shared by the roster filter and the guard', async () => {
  const lib = await readFile(join(ROOT, 'lib/index.js'), 'utf8')
  // The roster filter must consume the shared list, not keep its own copy.
  assert.ok(lib.includes('DTI_ROLE_PRESET_IDS'), 'roster filter must import the shared role ids')
  assert.ok(lib.includes('role-guard.js'), 'the shared list lives in role-guard.js')
  assert.equal(DTI_ROLE_PRESET_IDS.length, 7)
})

test('subagent roles are denied sibling-control and workspace-write tools', () => {
  for (const role of DTI_ROLE_PRESET_IDS) {
    const reason = roleGuardReasonFor(ctxFor(role))
    for (const tool of SIBLING_DENIED_TOOLS) {
      const denial = reason({ name: tool, agent: { ctx: {} } })
      assert.ok(typeof denial === 'string' && denial.includes(role), `${role}/${tool} must be denied with identity`)
    }
    for (const tool of SUBAGENT_WRITE_DENIED_TOOLS) {
      const denial = reason({ name: tool, agent: { ctx: {} } })
      assert.ok(typeof denial === 'string' && denial.includes(role), `${role}/${tool} must be denied`)
    }
  }
})

test('non-subagent tools stay allowed for a role', () => {
  const reason = roleGuardReasonFor(ctxFor('dti-collector-cn'))
  assert.equal(reason({ name: 'send_message', agent: { ctx: {} } }), undefined)
  assert.equal(reason({ name: 'skill', agent: { ctx: {} } }), undefined)
})

test('main preset and unknown identity fail open', () => {
  for (const claim of ['dsh-dti-intel', undefined, 'other-preset']) {
    const reason = roleGuardReasonFor(ctxFor(claim))
    assert.equal(reason({ name: 'interrupt_agent', agent: { ctx: {} } }), undefined)
  }
})

test('missing registry or a throwing claim fails open', () => {
  assert.equal(roleGuardReasonFor(ctxFor('dti-verifier', { noRegistry: true }))({ name: 'write', agent: {} }), undefined)
  assert.equal(roleGuardReasonFor(ctxFor('dti-verifier', { throws: true }))({ name: 'list_agents', agent: {} }), undefined)
})

test('no tool name means no decision', () => {
  const reason = roleGuardReasonFor(ctxFor('dti-analyst'))
  assert.equal(reason({ agent: { ctx: {} } }), undefined)
})

test('registerRoleGuard installs once and returns false without a guard surface', () => {
  const root = {}
  const noGuard = { root, get: () => ({}) }
  assert.equal(registerRoleGuard(noGuard), false)
  const guarded = {
    root: {},
    get: key => (key === 'tools' ? { guard: () => () => {} } : undefined),
  }
  assert.equal(registerRoleGuard(guarded), true)
  assert.equal(registerRoleGuard(guarded), false, 'second install on the same root is a no-op')
})

/** A Cordis 4 (DSH 0.3) context: `root` is a symbol key, so the property read throws. */
function cordis4Ctx(target) {
  return new Proxy(target, {
    get(obj, prop, receiver) {
      if (prop === 'root') throw new Error('cannot get property "root" without inject')
      return Reflect.get(obj, prop, receiver)
    },
  })
}

test('registerRoleGuard installs on a Cordis 4 context whose root is not readable', () => {
  const tools = { guard: () => () => {} }
  let installed = 0
  const ctx = cordis4Ctx({
    get: key => (key === 'tools' ? tools : undefined),
    effect: fn => { installed += 1; fn() },
  })
  assert.equal(registerRoleGuard(ctx), true, 'a root-less context must still install the guard')
  assert.equal(installed, 1)
  assert.equal(registerRoleGuard(ctx), false, 'the shared tools service is the dedupe key')
  assert.equal(installed, 1)
})
