import test from 'node:test'
import assert from 'node:assert/strict'
import { DOMAIN_NAME, domainSpec } from '../lib/automation/storage/storage-domain.js'
import { openMemoryDomain } from '../lib/automation/storage/memory-domain.js'
import { createSourceStore } from '../lib/automation/sources/source-store.js'
import {
  createSourceGateway, roleHasRetrievalCapability, knownRole,
} from '../lib/automation/sources/source-gateway.js'
import {
  registerSourceGatewayTools, sourceGatewayRoleOf, sourceRunIdOf,
} from '../lib/automation/sources/source-gateway-tools.js'
import { ROLE_TOOL_ALLOW } from '../lib/automation/roles/role-tool-surface.js'
import { FAIL_COOLDOWN_MS } from '../lib/automation/sources/source-state.js'

const T0 = '2026-12-20T01:00:00.000Z'

function harness(overrides = {}) {
  const clock = { now: T0 }
  const domain = openMemoryDomain(DOMAIN_NAME, Object.keys(domainSpec.tables))
  const store = createSourceStore({ table: n => domain.table(n), now: () => clock.now })
  const adapterCalls = []
  const callAdapter = overrides.callAdapter ?? (async (def, input) => {
    adapterCalls.push({ id: def.id, input })
    return { ok: true, items: [{ title: 'item-' + def.id, url: 'https://example.com/' + def.id, source: def.id }], ms: 1 }
  })
  const gateway = createSourceGateway({
    store, now: () => clock.now, callAdapter,
    ...(overrides.hasCredential === undefined ? {} : { hasCredential: overrides.hasCredential }),
    ...(overrides.callTimeoutMs === undefined ? {} : { callTimeoutMs: overrides.callTimeoutMs }),
    ...(overrides.batchDeadlineMs === undefined ? {} : { batchDeadlineMs: overrides.batchDeadlineMs }),
  })
  return { clock, store, gateway, adapterCalls }
}

const addMs = (iso, ms) => new Date(Date.parse(iso) + ms).toISOString()
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

test('gateway gates: role_unknown, unknown_source, action_not_allowed, capability, disabled, role_not_granted, credential_missing', async () => {
  const h = harness()
  await h.store.ensureSeeded()
  let r = await h.gateway.call('', { source: 'github', action: 'latest' }, { runId: 'g1' })
  assert.equal(r.ok, false)
  assert.equal(r.error.kind, 'role_unknown')
  assert.equal(r.error.retryable, false)

  r = await h.gateway.call('dti-collector-en', { source: 'ghost', action: 'latest' }, { runId: 'g1' })
  assert.equal(r.error.kind, 'unknown_source')
  r = await h.gateway.call('dti-collector-en', { source: 'github', action: 'search' }, { runId: 'g1' })
  assert.equal(r.error.kind, 'action_not_allowed')
  r = await h.gateway.call('dti-analyst', { source: 'github', action: 'latest' }, { runId: 'g1' })
  assert.equal(r.error.kind, 'capability_denied')

  await h.store.updateSettings('github', { enabled: false })
  r = await h.gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'g1' })
  assert.equal(r.error.kind, 'disabled')
  await h.store.updateSettings('github', { enabled: true, roles: ['dti-collector-cn'] })
  r = await h.gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'g1' })
  assert.equal(r.error.kind, 'role_not_granted')
  await h.store.updateSettings('github', { roles: ['dti-collector-en'] })

  const h2 = harness({ hasCredential: () => false })
  await h2.store.ensureSeeded()
  r = await h2.gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'g1' })
  assert.equal(r.error.kind, 'credential_missing')

  // invalid limit is a contract error before any gate runs
  r = await h.gateway.call('dti-collector-en', { source: 'github', action: 'latest', limit: 99 }, { runId: 'g1' })
  assert.equal(r.error.kind, 'invalid_args')
})

test('state view lists allowed sources, blocks others and reports revision; capability is checked before role grant', async () => {
  const h = harness()
  await h.store.ensureSeeded()
  let s = await h.gateway.state('dti-collector-en')
  assert.equal(s.role, 'dti-collector-en')
  assert.equal(s.revision, 0)
  assert.ok(s.sources.some(x => x.id === 'github' && x.actions.includes('latest')))
  assert.ok(s.blocked.some(b => b.id === 'wechat' && b.reason === 'role_not_granted'))
  const analyst = await h.gateway.state('dti-analyst')
  assert.equal(analyst.sources.length, 0)
  assert.ok(analyst.blocked.some(b => b.id === 'github' && b.reason === 'capability_denied'))
  await h.store.updateSettings('github', { budget: 5 })
  s = await h.gateway.state('dti-collector-en')
  assert.equal(s.revision, 1)
  assert.equal(s.sources.find(x => x.id === 'github').budget, 5)
})

test('successful call records gateway observation, revision and advances state to ok', async () => {
  const h = harness()
  await h.store.ensureSeeded()
  const r = await h.gateway.call('dti-collector-en', { source: 'github', action: 'latest', limit: 3 }, { runId: 'run-1' })
  assert.equal(r.ok, true)
  assert.equal(r.count, 1)
  assert.equal(r.revision, 0)
  assert.equal(h.adapterCalls.length, 1)
  assert.equal(h.adapterCalls[0].input.limit, 3)

  const obs = h.store.listObservations()
  assert.equal(obs.length, 1)
  assert.equal(obs[0].runId, 'run-1')
  assert.equal(obs[0].role, 'dti-collector-en')
  assert.equal(obs[0].settingsRevision, 0)
  assert.equal(obs[0].ok, 1)
  assert.equal(obs[0].origin, 'gateway')
  assert.equal(h.store.getState('github').state, 'ok')
})

test('adapter failure records fail, returns retryable, and moves state from unknown to fail with cooldown', async () => {
  const h = harness({ callAdapter: async () => ({ ok: false, error: { kind: 'rate_limited', message: 'HTTP 429' } }) })
  await h.store.ensureSeeded()
  const r = await h.gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'run-2' })
  assert.equal(r.ok, false)
  assert.equal(r.error.kind, 'rate_limited')
  assert.equal(r.error.retryable, true)
  const obs = h.store.listObservations()
  assert.equal(obs.length, 1)
  assert.equal(obs[0].fail, 1)
  assert.equal(obs[0].errorKinds.rate_limited, 1)
  assert.equal(h.store.getState('github').state, 'fail')
  assert.equal(h.store.getState('github').cooldownUntil, addMs(T0, FAIL_COOLDOWN_MS))
})

test('budget is per run+source: one attempt consumes 1; exhausted is budget_exhausted and not retryable', async () => {
  const h = harness()
  await h.store.ensureSeeded()
  await h.store.updateSettings('github', { budget: 1 })
  const r1 = await h.gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'run-3' })
  assert.equal(r1.ok, true)
  const r2 = await h.gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'run-3' })
  assert.equal(r2.ok, false)
  assert.equal(r2.error.kind, 'budget_exhausted')
  assert.equal(r2.error.retryable, false)
  h.gateway.resetBudgets('run-3')
  const r3 = await h.gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'run-3' })
  assert.equal(r3.ok, true)
})

test('fail state blocks calls until cooldown; one half-open success moves to degraded and removes block', async () => {
  let mode = 'fail'
  const h = harness({
    callAdapter: async () => mode === 'fail'
      ? { ok: false, error: { kind: 'network', message: 'down' } }
      : { ok: true, items: [{ title: 't', url: 'https://example.com/x', source: 'github' }] },
  })
  await h.store.ensureSeeded()
  let r = await h.gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'run-4' })
  assert.equal(r.error.kind, 'network')
  assert.equal(h.store.getState('github').state, 'fail')

  r = await h.gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'run-4' })
  assert.equal(r.error.kind, 'temporarily_blocked')

  h.clock.now = addMs(T0, FAIL_COOLDOWN_MS + 1000)
  mode = 'ok'
  r = await h.gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'run-4' })
  assert.equal(r.ok, true)
  assert.equal(h.store.getState('github').state, 'degraded')
  assert.equal(h.store.getState('github').halfOpenInFlight, false)
})

test('call timeout returns timeout (retryable) and records a fail observation', async () => {
  const h = harness({ callTimeoutMs: 15, callAdapter: () => sleep(80).then(() => ({ ok: true, items: [] })) })
  await h.store.ensureSeeded()
  const r = await h.gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'run-5' })
  assert.equal(r.ok, false)
  assert.equal(r.error.kind, 'timeout')
  assert.equal(r.error.retryable, true)
  assert.equal(h.store.listObservations()[0].errorKinds.timeout, 1)
})

test('batch dedupes identical calls, preserves input order, sets duplicateOf and counts unique once', async () => {
  const h = harness()
  await h.store.ensureSeeded()
  const a = { source: 'googlenews', action: 'search', query: 'ai', limit: 2 }
  const res = await h.gateway.callBatch('dti-collector-en', {
    calls: [a, { ...a }, { source: 'arxiv', action: 'search', query: 'agents', limit: 2 }],
  }, { runId: 'rb-1' })
  assert.equal(res.ok, true)
  assert.equal(res.results.length, 3)
  assert.equal(res.results[0].index, 0)
  assert.equal(res.results[1].index, 1)
  assert.equal(res.results[1].duplicateOf, 0)
  assert.equal(res.summary.total, 3)
  assert.equal(res.summary.unique, 2)
  assert.equal(res.summary.ok, 3)
  assert.equal(h.adapterCalls.length, 2)
})

test('batch enforces global concurrency 4 and per-source 2; invalid shapes are invalid_args', async () => {
  let active = 0
  let maxActive = 0
  const activeBy = {}
  const maxBy = {}
  const h = harness({ callAdapter: async def => {
    active += 1
    activeBy[def.id] = (activeBy[def.id] || 0) + 1
    maxBy[def.id] = Math.max(maxBy[def.id] || 0, activeBy[def.id])
    maxActive = Math.max(maxActive, active)
    await sleep(12)
    active -= 1
    activeBy[def.id] -= 1
    return { ok: true, items: [{ title: 't', url: 'https://example.com/' + def.id, source: def.id }] }
  } })
  await h.store.ensureSeeded()
  const calls = []
  for (let i = 0; i < 5; i += 1) calls.push({ source: 'googlenews', action: 'search', query: 'q' + i })
  calls.push({ source: 'bingnews', action: 'search', query: 'b1' })
  calls.push({ source: 'bingnews', action: 'search', query: 'b2' })
  const res = await h.gateway.callBatch('dti-collector-en', { calls, concurrency: 4 }, { runId: 'rb-2' })
  assert.equal(res.ok, true)
  assert.equal(res.summary.ok, 7)
  assert.ok(maxActive <= 4, 'global concurrency <= 4, got ' + maxActive)
  assert.ok(maxBy.googlenews <= 2, 'googlenews concurrency <= 2, got ' + maxBy.googlenews)
  assert.ok(maxBy.bingnews <= 2)
  const bad = await h.gateway.callBatch('dti-collector-en', { calls: [] }, { runId: 'rb-2' })
  assert.equal(bad.ok, false)
  assert.equal(bad.error.kind, 'invalid_args')
  const bad2 = await h.gateway.callBatch('dti-collector-en', { calls: [calls[0]], concurrency: 5 }, { runId: 'rb-2' })
  assert.equal(bad2.error.kind, 'invalid_args')
})

test('batch deadline: unresolved calls come back as timeout while completed results stay', async () => {
  const h = harness({ callTimeoutMs: 1000, batchDeadlineMs: 30, callAdapter: (def) => sleep(def.id === 'arxiv' ? 200 : 1).then(() => ({ ok: true, items: [] })) })
  await h.store.ensureSeeded()
  const res = await h.gateway.callBatch('dti-collector-en', {
    calls: [{ source: 'arxiv', action: 'search', query: 'slow' }],
  }, { runId: 'rb-3' })
  assert.equal(res.ok, true)
  assert.equal(res.results[0].ok, false)
  assert.equal(res.results[0].error.kind, 'timeout')
})

test('role capability helpers and gateway names are on retrieval roles only', () => {
  assert.equal(roleHasRetrievalCapability('dti-collector-en'), true)
  assert.equal(roleHasRetrievalCapability('dti-verifier'), true)
  assert.equal(roleHasRetrievalCapability('dti-analyst'), false)
  assert.equal(knownRole('dti-collector-en'), true)
  assert.equal(knownRole('not-a-role'), false)
  for (const name of ['dti_source_state', 'dti_source_call', 'dti_source_call_batch']) {
    assert.ok(ROLE_TOOL_ALLOW['dti-collector-en'].includes(name))
    assert.ok(ROLE_TOOL_ALLOW['dti-verifier'].includes(name))
    assert.equal(ROLE_TOOL_ALLOW['dti-analyst'].includes(name), false)
  }
})

test('gateway tools: registration, role from preset, runId from cwd, and state/call output', async () => {
  const h = harness()
  await h.store.ensureSeeded()
  const registered = new Map()
  const ctx = {
    tools: { register: tool => { registered.set(tool.name, tool); return () => {} } },
    credentials: { describe: async () => ({ configured: true }), set: async () => {}, unset: async () => {} },
    get: name => name === 'agentPresets' ? { composedPreset: () => 'dti-collector-en' } : undefined,
  }
  registerSourceGatewayTools(ctx, h.gateway)
  assert.deepEqual([...registered.keys()].sort(), ['dti_source_call', 'dti_source_call_batch', 'dti_source_state'])

  const agent = { ctx: {}, session: { id: 'sess-9', header: { cwd: '/tmp/ws/runs/run-77' } } }
  assert.equal(sourceGatewayRoleOf(ctx, { agent }), 'dti-collector-en')
  assert.equal(sourceRunIdOf({ agent }), 'run-77')
  assert.equal(sourceRunIdOf({ agent: { session: { header: {} } } }), 'adhoc')

  const s = await registered.get('dti_source_state').execute({}, { agent })
  assert.ok(s.sources.some(x => x.id === 'github'))
  const r = await registered.get('dti_source_call').execute(
    { source: 'github', action: 'latest', limit: 1 }, { agent },
  )
  assert.equal(r.ok, true)
  assert.equal(h.store.listObservations()[0].runId, 'run-77')
})

test('the gateway accepts a limit big enough to page past one upstream page', async () => {
  // ggzy serves 20 notices per page; capping at 20 meant the adapter could never
  // read a second page. The ceiling has to clear one page by a useful margin.
  const h = harness()
  await h.store.ensureSeeded()
  const accepted = await h.gateway.call('dti-collector-cn', { source: 'tender-cn', action: 'search', query: '数字孪生', limit: 60 }, { runId: 'r1' })
  assert.equal(accepted.ok, true, '60 is an accepted limit')
  const tooBig = await h.gateway.call('dti-collector-cn', { source: 'tender-cn', action: 'search', query: '数字孪生', limit: 61 }, { runId: 'r2' })
  assert.equal(tooBig.ok, false)
  assert.equal(tooBig.error.kind, 'invalid_args', 'the ceiling still rejects larger values')
})

test('calling a manual channel records a skip, never a failure or a state change', async () => {
  // Manual channels are real sites with no automated path. They are managed in
  // the console (switch, roles, notes), so a call can still arrive; that call
  // must not make a perfectly good channel look broken.
  const h = harness({ callAdapter: async () => ({ ok: false, error: { kind: 'manual_access', message: 'no automated channel' }, ms: 1 }) })
  await h.store.ensureSeeded()
  for (let i = 1; i <= 3; i += 1) {
    const r = await h.gateway.call('dti-collector-cn', { source: 'tender-urls', action: 'fetch', query: '数字孪生' }, { runId: 'm' + i })
    assert.equal(r.ok, false)
    assert.equal(r.error.kind, 'manual_access')
  }
  const obs = h.store.listObservations('tender-urls')
  assert.equal(obs.reduce((sum, row) => sum + row.skip, 0), 3, 'every call is a skip')
  assert.equal(obs.reduce((sum, row) => sum + row.fail, 0), 0, 'no call is a failure')
  assert.equal(obs.reduce((sum, row) => sum + row.ok, 0), 0, 'and none is a success either')
  assert.equal(h.store.getState('tender-urls'), undefined, 'the health machine is never moved by a manual call')
})

test('a batch counts manual channels as skipped, not failed', async () => {
  const h = harness({ callAdapter: async () => ({ ok: false, error: { kind: 'manual_access', message: 'no automated channel' }, ms: 1 }) })
  await h.store.ensureSeeded()
  const batch = await h.gateway.callBatch('dti-collector-cn', {
    concurrency: 1,
    calls: [
      { source: 'tender-urls', action: 'fetch', query: 'a' },
      { source: 'tender-urls', action: 'fetch', query: 'b' },
    ],
  }, { runId: 'batch1' })
  assert.equal(batch.ok, true)
  assert.equal(batch.summary.skip, 2, 'manual channels are skipped in the summary')
  assert.equal(batch.summary.fail, 0, 'and never counted as failures')
})
