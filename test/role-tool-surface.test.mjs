import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DTI_ROLE_PRESET_IDS,
  DTI_ROLE_ALLOW_KEYS,
  ROLE_TOOL_ALLOW,
  ROOT_TOOL_ALLOW,
  restrictRoleAgentTools,
  restrictRootAgentTools,
  registerRoleToolSurface,
  roleToolSurfaceProbes,
  resetRoleToolSurfaceProbes,
} from '../lib/automation/roles/role-tool-surface.js'

/** A fake agent whose tools service records every restrict() call. */
function agentWith(restrictableNames, opts = {}) {
  const calls = []
  const tools = {
    restrict(filter) {
      if (opts.throwsOnRestrict) throw new Error('restrict rejected')
      calls.push(filter)
      return () => {}
    },
    view() {
      if (restrictableNames === undefined) return undefined
      return { restrictableNames: new Set(restrictableNames) }
    },
  }
  return { agent: { ctx: { tools }, session: { id: opts.sessionId ?? 's1' } }, calls }
}

test('every role has an allow list and every preset id is covered', () => {
  assert.equal(DTI_ROLE_ALLOW_KEYS.length, 7)
  for (const role of DTI_ROLE_PRESET_IDS) {
    const allow = ROLE_TOOL_ALLOW[role]
    assert.ok(Array.isArray(allow) && allow.length > 0, `${role} must declare an allow list`)
    // The messaging pair is what keeps a leaf role able to report at all.
    for (const name of ['send_message', 'skill']) {
      assert.ok(allow.includes(name), `${role} must keep ${name}`)
    }
    // Read-only file access plus host-side run tools; no bash and no write/edit.
    for (const name of ['read', 'readImage', 'dti_artifact_write', 'dti_script_run']) {
      assert.ok(allow.includes(name), `${role} must keep ${name}`)
    }
    for (const name of ['bash', 'write', 'edit', 'apply_patch']) {
      assert.ok(!allow.includes(name), `${role} must not keep ${name}`)
    }
  }
})

test('no allow list names a host-global integration tool', () => {
  const forbidden = ['workbuddy_draw_image', 'trae_draw_image', 'codebuddy_ask', 'publish_artifact']
  for (const role of DTI_ROLE_PRESET_IDS) {
    for (const name of ROLE_TOOL_ALLOW[role]) {
      assert.ok(!forbidden.includes(name), `${role} must not keep ${name}`)
      assert.ok(!name.startsWith('mcp__'), `${role} must not keep MCP tool ${name}`)
      assert.ok(!name.startsWith('github_'), `${role} must not keep GitHub tool ${name}`)
      assert.ok(!name.startsWith('dream_'), `${role} must not keep dream tool ${name}`)
      assert.ok(!name.startsWith('mcp_connector_'), `${role} must not keep connector admin tool ${name}`)
    }
  }
})

test('only retrieval roles keep web tools; the analyst is forbidden to fetch', () => {
  const collectorWeb = ['web_search', 'web_fetch', 'advanced_search', 'multi_search', 'platform_search', 'domain_search', 'research']
  const verifierWeb = ['web_search', 'web_fetch', 'advanced_search', 'domain_search', 'research']
  for (const role of ['dti-collector-cn', 'dti-collector-en']) {
    for (const name of collectorWeb) {
      assert.ok(ROLE_TOOL_ALLOW[role].includes(name), `${role} should keep ${name}`)
    }
  }
  // The verifier re-checks sources; it does not run broad multi-engine aggregation.
  for (const name of verifierWeb) {
    assert.ok(ROLE_TOOL_ALLOW['dti-verifier'].includes(name), `dti-verifier should keep ${name}`)
  }
  for (const name of ['multi_search', 'platform_search']) {
    assert.ok(!ROLE_TOOL_ALLOW['dti-verifier'].includes(name), `dti-verifier should not keep ${name}`)
  }
  for (const role of ['dti-analyst', 'dti-daily-writer', 'dti-research-writer']) {
    for (const name of collectorWeb) {
      assert.ok(!ROLE_TOOL_ALLOW[role].includes(name), `${role} must not keep ${name}`)
    }
  }
})

test('restrict keeps only the allowed globals and reports what it removed', () => {
  const { agent, calls } = agentWith(['workbuddy_draw_image', 'bash', 'read', 'send_message', 'mcp_connector_status'])
  const result = restrictRoleAgentTools(agent, ROLE_TOOL_ALLOW['dti-analyst'])
  assert.equal(result.outcome, 'restricted')
  assert.equal(result.allowFailed, false)
  assert.deepEqual(result.allowedGlobals, ['read', 'send_message'])
  assert.deepEqual(result.removedGlobals, ['bash', 'mcp_connector_status', 'workbuddy_draw_image'])
  assert.equal(calls.length, 1)
  assert.deepEqual([...calls[0].allow].sort(), ['read', 'send_message'])
})

test('an empty intersection is expressed as deny, because restrict rejects an empty allow', () => {
  const { agent, calls } = agentWith(['workbuddy_draw_image', 'mcp_connector_status'])
  const result = restrictRoleAgentTools(agent, ROLE_TOOL_ALLOW['dti-daily-writer'])
  assert.equal(result.outcome, 'restricted')
  assert.deepEqual(result.allowedGlobals, [])
  assert.equal(calls.length, 1)
  assert.equal(calls[0].allow, undefined)
  assert.deepEqual([...calls[0].deny].sort(), ['mcp_connector_status', 'workbuddy_draw_image'])
})

test('a missing pre-restriction view fails open instead of hiding scoped tools', () => {
  const { agent, calls } = agentWith(undefined)
  const result = restrictRoleAgentTools(agent, ROLE_TOOL_ALLOW['dti-collector-cn'])
  assert.equal(result.allowFailed, true)
  assert.equal(calls.length, 0, 'must not restrict without knowing which names are global')
})

test('a host without the restrict face reports unavailable and changes nothing', () => {
  const result = restrictRoleAgentTools({ ctx: { tools: {} }, session: { id: 's1' } }, ROLE_TOOL_ALLOW['dti-analyst'])
  assert.equal(result.outcome, 'unavailable')
})

test('no restrictable names means nothing to do', () => {
  const { agent, calls } = agentWith([])
  const result = restrictRoleAgentTools(agent, ROLE_TOOL_ALLOW['dti-analyst'])
  assert.equal(result.outcome, 'skipped')
  assert.equal(calls.length, 0)
})

test('a thrown restrict is reported as a failed allow-list, not a crash', () => {
  const { agent } = agentWith(['workbuddy_draw_image'], { throwsOnRestrict: true })
  const result = restrictRoleAgentTools(agent, ROLE_TOOL_ALLOW['dti-analyst'])
  assert.equal(result.allowFailed, true)
})

function eventCtx(claimFor) {
  const handlers = new Map()
  const ctx = {
    on(event, fn) {
      handlers.set(event, fn)
      return () => handlers.delete(event)
    },
    get: () => ({ composedPreset: () => claimFor() }),
    effect: fn => fn(),
  }
  return { ctx, handlers }
}

test('register converges a role session on agent/created and dedupes by session id', () => {
  resetRoleToolSurfaceProbes()
  const { ctx, handlers } = eventCtx(() => 'dti-analyst')
  assert.equal(registerRoleToolSurface(ctx), true)
  const created = handlers.get('agent/created')
  assert.equal(typeof created, 'function')

  const { agent, calls } = agentWith(['workbuddy_draw_image', 'mcp_connector_status'], { sessionId: 'role-1' })
  created({ agent })
  created({ agent })
  assert.equal(calls.length, 1, 'the same session must converge once')
  assert.equal(roleToolSurfaceProbes().length, 1)
  assert.equal(roleToolSurfaceProbes()[0].presetId, 'dti-analyst')
})

test('a session on another preset is never restricted', () => {
  resetRoleToolSurfaceProbes()
  const { ctx, handlers } = eventCtx(() => 'other-preset')
  registerRoleToolSurface(ctx)
  const { agent, calls } = agentWith(['workbuddy_draw_image'], { sessionId: 'root-1' })
  handlers.get('agent/created')({ agent })
  assert.equal(calls.length, 0)
  assert.equal(roleToolSurfaceProbes().length, 0)
})

test('the lead preset converges its inherited layer to the lead allow-list', () => {
  resetRoleToolSurfaceProbes()
  const { ctx, handlers } = eventCtx(() => 'dsh-dti-intel')
  registerRoleToolSurface(ctx)
  const { agent, calls } = agentWith(['workbuddy_draw_image', 'bash', 'send_message', 'wait_agent', 'todo_write'], { sessionId: 'root-2' })
  handlers.get('agent/created')({ agent })
  assert.equal(calls.length, 1, 'the root must converge once')
  assert.deepEqual(calls[0], { allow: ['bash', 'send_message', 'todo_write', 'wait_agent'] })
  const probe = roleToolSurfaceProbes()[0]
  assert.equal(probe.presetId, 'dsh-dti-intel')
  assert.deepEqual(probe.removedGlobals, ['workbuddy_draw_image'])
})

test('root allow-list keeps lead orchestration tools and drops unrelated globals', () => {
  for (const name of ['bash', 'read', 'write', 'edit', 'send_message', 'skill', 'wait_agent', 'list_agents', 'todo_write']) {
    assert.ok(ROOT_TOOL_ALLOW.includes(name), `lead must keep ${name}`)
  }
  for (const name of ['workbuddy_draw_image', 'codebuddy_ask', 'publish_artifact', 'mcp_anything']) {
    assert.equal(ROOT_TOOL_ALLOW.includes(name), false, `lead must not keep ${name}`)
  }
})

test('root convergence fails open when the pre-restriction view is missing', () => {
  const { agent } = agentWith(undefined, { sessionId: 'root-3' })
  const result = restrictRootAgentTools(agent)
  assert.equal(result.allowFailed, true)
  assert.deepEqual(result.removedGlobals, [])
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

test('registerRoleToolSurface installs on a Cordis 4 context whose root is not readable', () => {
  resetRoleToolSurfaceProbes()
  const { ctx } = eventCtx(() => 'dti-analyst')
  const proxied = cordis4Ctx(ctx)
  assert.equal(registerRoleToolSurface(proxied), true)
  assert.equal(registerRoleToolSurface(proxied), false, 'one listener set per application scope')
})
