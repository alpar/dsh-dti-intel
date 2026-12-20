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
    for (const name of ['read', 'read_image', 'dti_artifact_write', 'dti_script_run']) {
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

test('web_search is direct on retrieval roles; old extra retrieval tools are gone; gateway trio stays', () => {
  const oldTools = ['advanced_search', 'multi_search', 'platform_search', 'domain_search', 'research']
  const gateway = ['dti_source_state', 'dti_source_call', 'dti_source_call_batch']
  for (const role of ['dti-collector-cn', 'dti-collector-en', 'dti-verifier']) {
    assert.ok(ROLE_TOOL_ALLOW[role].includes('web_search'), role + ' must get host web_search directly')
    for (const name of gateway) assert.ok(ROLE_TOOL_ALLOW[role].includes(name), role + ' must keep ' + name)
    for (const name of oldTools) assert.equal(ROLE_TOOL_ALLOW[role].includes(name), false, role + ' must not keep old ' + name)
  }
  assert.ok(ROLE_TOOL_ALLOW['dti-collector-cn'].includes('web_fetch'), 'collector-cn also gets host web_fetch')
  for (const role of ['dti-collector-en', 'dti-verifier']) assert.equal(ROLE_TOOL_ALLOW[role].includes('web_fetch'), false, role + ' has no host web_fetch')
  for (const role of ['dti-analyst', 'dti-daily-writer', 'dti-research-writer', 'dti-painter']) {
    assert.equal(ROLE_TOOL_ALLOW[role].includes('web_search'), false, role + ' must not keep web_search')
    for (const name of gateway) assert.equal(ROLE_TOOL_ALLOW[role].includes(name), false, role + ' must not keep ' + name)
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

/** Invoke the registered pre-step
 * waterfall with a next() spy; returns { decision, nextCalls }. */
async function runPreStep(handlers, agent) {
  const pre = handlers.get('agent/pre-step')
  assert.equal(typeof pre, 'function', 'the gate must listen on agent/pre-step')
  let nextCalls = 0
  const decision = await pre({ agent }, () => {
    nextCalls += 1
    return Promise.resolve({ kind: 'enter', messages: [] })
  })
  return { decision, nextCalls }
}

test('pre-step lets a DTI role through only after its surface converged', async () => {
  resetRoleToolSurfaceProbes()
  const { ctx, handlers } = eventCtx(() => 'dti-analyst')
  registerRoleToolSurface(ctx)
  const { agent } = agentWith(['workbuddy_draw_image', 'read'], { sessionId: 'ps-1' })

  const before = await runPreStep(handlers, agent)
  assert.deepEqual(before.decision, { kind: 'reject' })
  assert.equal(before.nextCalls, 0, 'an unconverged DTI session must not send a model request')

  handlers.get('agent/created')({ agent })
  const after = await runPreStep(handlers, agent)
  assert.equal(after.decision.kind, 'enter')
  assert.equal(after.nextCalls, 1)
})

test('pre-step rejects a DTI session whose restrict face is missing or throws', async () => {
  for (const scenario of [
    { name: 'no view', agent: agentWith(undefined, { sessionId: 'ps-2' }).agent },
    { name: 'throwing restrict', agent: agentWith(['workbuddy_draw_image'], { sessionId: 'ps-3', throwsOnRestrict: true }).agent },
    { name: 'no tools service', agent: { ctx: { tools: {} }, session: { id: 'ps-4' } } },
  ]) {
    resetRoleToolSurfaceProbes()
    const { ctx, handlers } = eventCtx(() => 'dti-collector-cn')
    registerRoleToolSurface(ctx)
    handlers.get('agent/created')({ agent: scenario.agent })
    const { decision, nextCalls } = await runPreStep(handlers, scenario.agent)
    assert.deepEqual(decision, { kind: 'reject' }, scenario.name)
    assert.equal(nextCalls, 0, scenario.name)
  }
})

test('sessions on non-DTI presets are never gated', async () => {
  resetRoleToolSurfaceProbes()
  const { ctx, handlers } = eventCtx(() => 'other-preset')
  registerRoleToolSurface(ctx)
  const { agent } = agentWith(['bash'], { sessionId: 'ps-5' })
  handlers.get('agent/created')({ agent })
  const { decision, nextCalls } = await runPreStep(handlers, agent)
  assert.equal(decision.kind, 'enter')
  assert.equal(nextCalls, 1)
})

test('preset switch lifts the old restriction and converges the new role', async () => {
  resetRoleToolSurfaceProbes()
  let claim = 'dti-analyst'
  const { ctx, handlers } = eventCtx(() => claim)
  registerRoleToolSurface(ctx)
  const calls = []
  let released = 0
  const tools = {
    view: () => ({ restrictableNames: new Set(['read', 'send_message', 'workbuddy_draw_image', 'bash']) }),
    restrict: filter => { calls.push(filter); return () => { released += 1 } },
  }
  const agent = { ctx: { tools }, session: { id: 'ps-6' } }
  handlers.get('agent/created')({ agent })
  assert.equal(calls.length, 1)
  assert.ok(calls[0].allow.includes('send_message'))

  claim = 'dti-verifier'
  handlers.get('agent-preset/selected')('ps-6', 'dti-verifier')
  assert.equal(released, 1, 'the old role restriction must be lifted first')
  assert.equal(calls.length, 2)
  const { decision, nextCalls } = await runPreStep(handlers, agent)
  assert.equal(decision.kind, 'enter')
  assert.equal(nextCalls, 1)

  claim = 'general'
  handlers.get('agent-preset/selected')('ps-6', 'general')
  assert.equal(released, 2)
  const ungated = await runPreStep(handlers, agent)
  assert.equal(ungated.decision.kind, 'enter')
  assert.equal(ungated.nextCalls, 1)
})

test('DSH 0.3 host without view() uses getAll(agent) and denies every visible non-allowed name', async () => {
  resetRoleToolSurfaceProbes()
  const calls = []
  const visible = ['read', 'send_message', 'dti_script_run', 'read_image', 'bash', 'codebuddy_ask', 'run_code']
  const agent = {
    ctx: {
      tools: {
        getAll: scope => { assert.equal(scope, agent, 'getAll must be called with the viewing agent'); return visible.map(name => ({ name })) },
        restrict: filter => { calls.push(filter); return () => {} },
      },
    },
    session: { id: 'nv-1' },
  }
  const result = restrictRoleAgentTools(agent, ROLE_TOOL_ALLOW['dti-analyst'])
  assert.equal(result.allowFailed, false)
  assert.equal(result.outcome, 'restricted')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].allow, undefined)
  assert.deepEqual([...calls[0].deny].sort(), ['bash', 'codebuddy_ask'])
  assert.equal(calls[0].deny.includes('run_code'), false, 'restrict must never name run_code')

  const { ctx, handlers } = eventCtx(() => 'dti-analyst')
  registerRoleToolSurface(ctx)
  handlers.get('agent/created')({ agent })
  const { decision, nextCalls } = await runPreStep(handlers, agent)
  assert.equal(decision.kind, 'enter', 'a clean getAll-based convergence passes the pre-step gate')
  assert.equal(nextCalls, 1)
})
