import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DOMAIN_NAME, domainSpec } from '../lib/automation/storage/storage-domain.js'
import { openMemoryDomain } from '../lib/automation/storage/memory-domain.js'
import { createSourceStore } from '../lib/automation/sources/source-store.js'
import { createPageHandler } from '../plugin-page/index.js'
import { createSourceGateway } from '../lib/automation/sources/source-gateway.js'

function setup(overrides = {}) {
  const domain = openMemoryDomain(DOMAIN_NAME, Object.keys(domainSpec.tables))
  const store = createSourceStore({ table: name => domain.table(name) })
  const dir = mkdtempSync(join(tmpdir(), 'dti-source-console-'))
  let probeCalls = 0
  const probeSource = overrides.probeSource ?? (async () => { probeCalls += 1; return { at: new Date().toISOString(), ok: true, ms: 5, detail: 'ok' } })
  const handler = createPageHandler({
    workspaceRoot: dir, sourceStore: store, probeSource,
    ...(typeof overrides.readHostTools === 'function' ? { readHostTools: overrides.readHostTools } : {}),
  })
  return { domain, store, dir, handler, probeCalls: () => probeCalls }
}

async function call(handlerFn, method, url, body) {
  const text = body === undefined ? undefined : JSON.stringify(body)
  const req = {
    method, url,
    headers: text === undefined ? {} : { 'content-length': String(text.length) },
    on(ev, fn) { if (text === undefined) return; if (ev === 'data') fn(Buffer.from(text)); if (ev === 'end') fn() },
  }
  const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v }, end(b) { this.body = b } }
  await handlerFn(req, res)
  return { status: res.statusCode, body: res.body ? JSON.parse(res.body) : null }
}

test('sources list + detail return 10 rows, counts, stats and detail fields', async () => {
  const h = setup()
  try {
    await h.store.ensureSeeded()
    let r = await call(h.handler, 'GET', '/dti-page/sources')
    assert.equal(r.status, 200)
    assert.equal(r.body.ok, true)
    assert.equal(r.body.rows.length, 10)
    assert.equal(r.body.counts.all, 10)
    assert.equal(r.body.revision, 0)
    const gh = r.body.rows.find(x => x.id === 'github')
    assert.equal(gh.name, 'GitHub')
    assert.equal(gh.enabled, true)
    assert.deepEqual(gh.grantableRoles.sort(), ['dti-collector-cn', 'dti-collector-en', 'dti-verifier'])
    assert.equal(gh.tone, 'unknown')

    await h.store.recordObservation({ runId: 'r1', sourceId: 'github', role: 'dti-collector-en', settingsRevision: 0, outcome: 'ok', count: 2, calls: 1, at: new Date().toISOString() })
    const d = await call(h.handler, 'GET', '/dti-page/sources/detail?id=github')
    assert.equal(d.status, 200)
    assert.equal(d.body.source.id, 'github')
    assert.equal(d.body.stats.ok, 1)
    assert.equal(d.body.stats.rate, 100)
    assert.equal(d.body.records.length, 1)
    assert.equal(d.body.records[0].status, 'ok')
    assert.deepEqual(d.body.credentials.map(c => c.ref), ['GITHUB_TOKEN'])
    assert.equal(d.body.credentials[0].configured, false)
    assert.equal(d.body.settings.enabled, true)

    r = await call(h.handler, 'GET', '/dti-page/sources')
    assert.equal(r.body.rows.find(x => x.id === 'github').tone, 'ok')
    assert.equal(r.body.counts.bad, 0)

    const missing = await call(h.handler, 'GET', '/dti-page/sources/detail?id=nope')
    assert.equal(missing.status, 404)
    assert.equal(missing.body.error, 'source_not_found')
  } finally { rmSync(h.dir, { recursive: true, force: true }) }
})

test('sources set and roles mutate settings, bump revision and reject invalid roles', async () => {
  const h = setup()
  try {
    await h.store.ensureSeeded()
    let r = await call(h.handler, 'POST', '/dti-page/sources/set', { id: 'github', enabled: false })
    assert.equal(r.status, 200)
    assert.equal(r.body.row.enabled, false)
    assert.equal(r.body.revision, 1)
    let list = await call(h.handler, 'GET', '/dti-page/sources')
    assert.equal(list.body.rows.find(x => x.id === 'github').tone, 'off')
    assert.equal(list.body.counts.off, 1)

    r = await call(h.handler, 'POST', '/dti-page/sources/roles', { id: 'github', roles: ['dti-collector-cn'] })
    assert.equal(r.status, 200)
    assert.deepEqual(r.body.row.roles, ['dti-collector-cn'])
    assert.equal(r.body.revision, 2)

    r = await call(h.handler, 'POST', '/dti-page/sources/roles', { id: 'github', roles: ['dti-analyst'] })
    assert.equal(r.status, 400)
    assert.equal(r.body.reason, 'invalid_roles')

    r = await call(h.handler, 'POST', '/dti-page/sources/set', { id: 'ghost', enabled: true })
    assert.equal(r.status, 400)
    assert.equal(r.body.reason, 'unknown_source')

    r = await call(h.handler, 'POST', '/dti-page/sources/set', { id: 'github', enabled: 'yes' })
    assert.equal(r.status, 400)
    assert.equal(r.body.reason, 'enabled_required')
  } finally { rmSync(h.dir, { recursive: true, force: true }) }
})

test('probe caches for 10 minutes, records probe/state, and recover forces a retry', async () => {
  const h = setup()
  try {
    await h.store.ensureSeeded()
    let r = await call(h.handler, 'POST', '/dti-page/sources/probe', { id: 'github' })
    assert.equal(r.status, 200)
    assert.equal(r.body.probe.ok, true)
    assert.equal(r.body.cached, false)
    assert.equal(h.probeCalls(), 1)
    assert.equal(h.store.getProbe('github').last.ok, true)
    assert.equal(h.store.getState('github').state, 'ok')
    assert.equal(h.store.getState('github').recovering, true)

    r = await call(h.handler, 'POST', '/dti-page/sources/probe', { id: 'github' })
    assert.equal(r.status, 200)
    assert.equal(r.body.cached, true)
    assert.equal(h.probeCalls(), 1)

    // Turn the state to fail, then recover must ignore the 10-minute cache and probe again.
    await h.store.applyStateEvent('github', { type: 'probe', at: new Date().toISOString(), ok: false })
    assert.equal(h.store.getState('github').state, 'fail')
    r = await call(h.handler, 'POST', '/dti-page/sources/recover', { id: 'github' })
    assert.equal(r.status, 200)
    assert.equal(h.probeCalls(), 2)
    assert.equal(h.store.getState('github').state, 'ok')
    assert.equal(h.store.getState('github').recovering, true)

    const missing = await call(h.handler, 'POST', '/dti-page/sources/probe', { id: 'weibo' })
    assert.equal(missing.status, 400)
    assert.equal(missing.body.reason, 'unknown_source')
  } finally { rmSync(h.dir, { recursive: true, force: true }) }
})

test('probe-all runs enabled probe-capable sources, reports summary, and rate limits a second call', async () => {
  const h = setup()
  try {
    await h.store.ensureSeeded()
    const r = await call(h.handler, 'POST', '/dti-page/sources/probe-all', {})
    assert.equal(r.status, 200)
    assert.equal(r.body.ok, true)
    assert.equal(r.body.summary.total, 10, 'ten gateway sources have a probe after websearch moved to host web_search')
    assert.equal(r.body.results.length, r.body.summary.total)
    assert.equal(r.body.summary.ok, r.body.summary.total)
    assert.equal(r.body.summary.skipped, 0, 'all 10 gateway sources have a probe; removed-source settings must not leak into the count')
    const probedIds = r.body.results.map(x => x.id).sort()
    for (const id of ['hackernews', 'wechat', 'bilibili', 'sogou', 'toutiao', 'webfetch']) assert.ok(probedIds.includes(id), 'probe-all must cover ' + id)
    const again = await call(h.handler, 'POST', '/dti-page/sources/probe-all', {})
    assert.equal(again.status, 429)
    assert.equal(again.body.reason, 'probe_all_rate_limited')
  } finally { rmSync(h.dir, { recursive: true, force: true }) }
})

test('source console config-ui wiring: sources tab first, no credentials panel, flat env block', async () => {
  const { readFile } = await import('node:fs/promises')
  const src = await readFile(new URL('../config-ui/src/client.js', import.meta.url), 'utf8')
  const consoleSrc = await readFile(new URL('../config-ui/src/source-console.js', import.meta.url), 'utf8')
  assert.ok(src.includes("React.useState('sources')"), 'default tab must be sources')
  const opts = src.slice(src.indexOf('const tabOptions = ['), src.indexOf('const panel = ('))
  const order = [...opts.matchAll(/\{ value: '([a-z]+)'/g)].map(m => m[1])
  assert.deepEqual(order, ['sources', 'general', 'components', 'env'])
  assert.equal(src.includes("panel('credentials'"), false)
  assert.ok(src.includes("panel('sources', [h(SourceConsole"), 'sources panel must mount SourceConsole')
  assert.equal(src.includes("className: 'dti-conn-card'"), false, 'env tab must be flat dti-block')
  assert.ok(consoleSrc.includes('dti-src-list'))
  const credentials = await readFile(new URL('../src/plugin-page/service/credentials.ts', import.meta.url), 'utf8')
  for (const ref of ['ANYSEARCH_API_KEY', 'TAVILY_API_KEY', 'EXA_API_KEY']) assert.ok(credentials.includes(ref), 'search key missing from credential fields: ' + ref)
})

test('config-ui source changes are live for the subagent gateway (same store)', async () => {
  const h = setup()
  try {
    await h.store.ensureSeeded()
    const gateway = createSourceGateway({ store: h.store, hasCredential: () => true, callAdapter: async () => ({ ok: true, items: [], ms: 1 }) })
    let r = await gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'ui-e2e' })
    assert.equal(r.ok, true)

    await call(h.handler, 'POST', '/dti-page/sources/set', { id: 'github', enabled: false })
    r = await gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'ui-e2e' })
    assert.equal(r.ok, false)
    assert.equal(r.error.kind, 'disabled')

    await call(h.handler, 'POST', '/dti-page/sources/set', { id: 'github', enabled: true })
    await call(h.handler, 'POST', '/dti-page/sources/roles', { id: 'github', roles: ['dti-collector-cn'] })
    r = await gateway.call('dti-collector-en', { source: 'github', action: 'latest' }, { runId: 'ui-e2e' })
    assert.equal(r.ok, false)
    assert.equal(r.error.kind, 'role_not_granted')

    const view = await gateway.state('dti-collector-en')
    assert.ok(view.blocked.some(b => b.id === 'github' && b.reason === 'role_not_granted'))
    r = await gateway.call('dti-collector-cn', { source: 'github', action: 'latest' }, { runId: 'ui-e2e' })
    assert.equal(r.ok, true)
  } finally { rmSync(h.dir, { recursive: true, force: true }) }
})

test('host web tools: readiness, providers and roles appear in the sources list response', async () => {
  const { readHostWebTools } = await import('../lib/plugin-page/service/host-tools.js')
  const hostTools = await readHostWebTools({
    searchReady: async () => true,
    fetchReady: async () => false,
    listProviders: () => ({ search: [{ id: 'deepseek-search-api' }], fetch: [{ id: 'deepseek-fetch-api' }] }),
  })
  const search = hostTools.find(t => t.id === 'web_search')
  assert.equal(search.available, true)
  assert.deepEqual(search.providers, ['deepseek-search-api'])
  assert.ok(search.roles.includes('dti-collector-cn'))
  const fetchTool = hostTools.find(t => t.id === 'web_fetch')
  assert.equal(fetchTool.available, false)
  assert.deepEqual(fetchTool.roles, ['dti-collector-cn'])
  const none = await readHostWebTools(undefined)
  assert.equal(none[0].available, null)

  const h = setup({ readHostTools: async () => hostTools })
  try {
    await h.store.ensureSeeded()
    const r = await call(h.handler, 'GET', '/dti-page/sources')
    assert.equal(r.status, 200)
    assert.equal(r.body.hostTools.length, 2)
    assert.equal(r.body.hostTools[0].id, 'web_search')
    assert.equal(r.body.hostTools[1].id, 'web_fetch')
  } finally { rmSync(h.dir, { recursive: true, force: true }) }
})

test('source console renders the host tools block for web_search and web_fetch', async () => {
  const { readFile } = await import('node:fs/promises')
  const src = await readFile(new URL('../config-ui/src/source-console.js', import.meta.url), 'utf8')
  assert.ok(src.includes('hostToolsTitle'))
  assert.ok(src.includes('snap.hostTools'))
  assert.ok(src.includes("sct('hostToolProviders')"))
  assert.ok(src.includes("sct('hostToolRoles')"))
})
