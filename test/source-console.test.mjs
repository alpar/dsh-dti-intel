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
  // Entry pages go through their own hook, mirroring the host: the page owns
  // the fetch, the service only persists. A test without one exercises the
  // "probe unavailable" path, not the fetch.
  const probeEntries = overrides.probeEntries
  const handler = createPageHandler({ workspaceRoot: dir, sourceStore: store, probeSource, ...(probeEntries === undefined ? {} : { probeEntries }) })
  return { domain, store, dir, handler, probeCalls: () => probeCalls }
}

/**
 * Poll a manual channel's detail until its check stops running.
 *
 * The probe route answers immediately (the fetches take a while), so the only
 * way to read a verdict is to wait for `entryRun.running` to go false.
 */
// The failing case below retries with backoff (0.8s + 1.6s + 3.2s), so a real
// network fetch plus three waits sits close to ten seconds on a slow run. The
// budget is generous on purpose: a flaky gate teaches people to skip the hook.
async function waitForRun(h, id, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    const body = (await call(h.handler, 'GET', '/dti-page/sources/detail?id=' + id)).body
    if (body.entryRun === null || body.entryRun.running !== true) return body
    if (Date.now() > deadline) throw new Error('entry run did not finish in time')
    await new Promise(resolve => setTimeout(resolve, 20))
  }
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

test('sources list + detail return every registered row with counts, stats and detail fields', async () => {
  const h = setup()
  try {
    await h.store.ensureSeeded()
    let r = await call(h.handler, 'GET', '/dti-page/sources')
    assert.equal(r.status, 200)
    assert.equal(r.body.ok, true)
    const { SOURCES } = await import('../lib/automation/sources/registry.js')
    assert.equal(r.body.rows.length, SOURCES.length)
    assert.equal(r.body.counts.all, SOURCES.length)
    assert.equal(r.body.revision, 0)
    // Purpose grouping travels with every row so the console can filter on it.
    assert.equal(r.body.counts.tender, SOURCES.filter(d => d.group === 'tender').length)
    assert.equal(r.body.counts.patent, SOURCES.filter(d => d.group === 'patent').length)
    assert.equal(r.body.counts.news, SOURCES.filter(d => d.group === 'news').length)
    // The manual channels are visible as rows with their own access flag.
    const manual = r.body.rows.filter(row => row.access === 'manual')
    assert.ok(manual.length > 0, 'manual tender channels are listed')
    // A manual channel is probed by a local entry-list check, so it does carry
    // a probe and can show a real state instead of "untested".
    assert.equal(manual.every(row => row.hasProbe === true), true, 'manual rows carry an entry-list probe')
    assert.equal(manual.every(row => SOURCES.find(d => d.id === row.id).probe?.via === 'entries'), true, 'the probe fetches the entry pages')
    // Nothing has been fetched yet, so a manual row reports "untested" rather
    // than claiming health it has not measured.
    assert.equal(manual.every(row => row.tone === 'unknown'), true, 'an unfetched manual row reads as untested')
    assert.equal(manual.every(row => Array.isArray(row.entries)), true, 'every manual row lists its entry states')
    assert.equal(r.body.rows.find(x => x.id === 'tender-cn').group, 'tender')
    assert.equal(r.body.rows.find(x => x.id === 'patent').group, 'patent')
    assert.equal(r.body.rows.find(x => x.id === 'googlenews').group, 'news')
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
  // probe-all now fetches the manual channel's entry pages for real, so the test
  // supplies a fake fetcher: a unit test must not depend on external sites.
  const h = setup({
    probeEntries: async (sourceId) => ({
      probe: { at: new Date().toISOString(), ok: true, ms: 1, detail: '1/1 个入口页取到正文' },
      entries: {},
      entriesAt: new Date().toISOString(),
    }),
    ...{},
  })
  try {
    await h.store.ensureSeeded()
    const r = await call(h.handler, 'POST', '/dti-page/sources/probe-all', {})
    assert.equal(r.status, 200)
    assert.equal(r.body.ok, true)
    const { SOURCES } = await import('../lib/automation/sources/registry.js')
    const autoSources = SOURCES.filter(def => def.probe !== null)
    assert.equal(r.body.summary.total, autoSources.length, 'every probe-capable source is checked')
    assert.equal(r.body.results.length, r.body.summary.total)
    assert.equal(r.body.summary.ok, r.body.summary.total)
    // A manual channel is probed too (its check is local), so nothing is
    // reported as skipped any more — the summary must not claim otherwise.
    assert.equal(r.body.summary.skipped, 0, 'no enabled source lacks a probe channel')
    const manualIds = SOURCES.filter(def => def.access === 'manual').map(def => def.id)
    for (const id of manualIds) assert.ok(r.body.results.some(x => x.id === id), id + ' is checked by its entry list')
    const probedIds = r.body.results.map(x => x.id).sort()
    for (const id of ['hackernews', 'wechat', 'bilibili', 'sogou', 'toutiao', 'webfetch', 'tender-cn', 'patent']) assert.ok(probedIds.includes(id), 'probe-all must cover ' + id)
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

test('config-ui labels the tender and patent source kinds instead of raw keys', async () => {
  const { readFile } = await import('node:fs/promises')
  const src = await readFile(new URL('../config-ui/src/source-console.js', import.meta.url), 'utf8')
  const line = src.split('\n').find(text => text.includes('const SOURCE_KIND_COPY ='))
  assert.ok(line, 'the source kind copy map must exist in config-ui')
  assert.match(line, /tender:\s*'招投标'/)
  assert.match(line, /patent:\s*'专利'/)
  // The config-ui list is fed by /dti-page/sources, which lists the registry:
  // both new sources must show up after the host reloads the plugin.
  const { SOURCES } = await import('../lib/automation/sources/registry.js')
  assert.deepEqual(SOURCES.filter(s => s.id === 'tender-cn' || s.id === 'patent').map(s => s.kind).sort(), ['patent', 'tender'])
})

test('config-ui separates news sources from monitoring sources', async () => {
  const { readFile } = await import('node:fs/promises')
  const src = await readFile(new URL('../config-ui/src/source-console.js', import.meta.url), 'utf8')
  // The purpose buttons read their labels from the copy table, so both locales
  // must name the three groups.
  for (const marker of ['groupNews', 'groupTender', 'groupPatent']) {
    assert.ok(src.includes(marker + ':'), 'missing copy key ' + marker)
  }
  assert.match(src, /groupNews: '新闻通用'/)
  assert.match(src, /groupTender: '招投标'/)
  assert.match(src, /groupPatent: '专利'/)
  // The filter composes purpose and health instead of replacing one with the other.
  assert.ok(src.includes("const [group, setGroup] = React.useState('all')"), 'the console keeps a group filter')
  const shownStart = src.indexOf('const shown = rows.filter')
  const shown = src.slice(shownStart, src.indexOf('const current =', shownStart))
  assert.ok(shown.includes("group !== 'all' && String(r.group || '') !== group"), 'purpose narrows the list')
  assert.ok(shown.includes("filter === 'bad'"), 'the health filter still applies')
})

test('manual tender channels are probed by fetching each entry page for real', async () => {
  const { createSourceProber } = await import('../lib/automation/sources/source-probe.js')
  // A page only passes when it returns readable text: these fake responses give
  // one real page, one 200-with-no-article shell, and one network failure, so the
  // test covers the three verdicts instead of a stub that answers "ok".
  const longText = '招标公告 '.repeat(80)
  const fakeFetch = async (url) => {
    if (String(url).includes('dead')) throw new Error('ECONNRESET')
    if (String(url).includes('shell')) return new Response('<html><body><div id="app"></div></body></html>', { status: 200 })
    return new Response('<html><head><title>中国政府采购网·浙江</title></head><body>' + longText + '</body></html>', { status: 200 })
  }
  // `probeEntries` runs later, so it reads the handle through this cell instead
  // of the binding that is still undefined while setup() runs.
  const cell = {}
  const h = setup({
    probeEntries: async (sourceId) => {
      const { sourceById } = await import('../lib/automation/sources/registry.js')
      const { probeEntryList } = await import('../lib/automation/sources/source-probe.js')
      const def = sourceById(sourceId)
      if (def === undefined) return undefined
      const urls = (cell.h.store.listSettings().find(row => row.sourceId === sourceId) || { entryUrls: [] }).entryUrls
      return probeEntryList(sourceId, urls, {
        readEntryUrls: () => urls,
        readEntryNames: () => ({ ...(def.entryNames ?? {}) }),
        fetchEntryDeps: {
          fetchImpl: fakeFetch,
          lookupHost: async () => ['93.184.216.34'],
          // Rendering is disabled here on purpose: the "shell" case below is a
          // client-rendered page, and on a machine that happens to have
          // Playwright installed the fallback would launch a browser and spend
          // far longer than this test's wait budget. Rendering has its own test.
          renderEnabled: false,
          // The "dead" case retries with real backoff (0.8s + 1.6s + 3.2s). The
          // retry logic itself is covered elsewhere; here it only has to fail,
          // so the wait is collapsed instead of adding six seconds of nothing.
          sleep: async () => {},
        },
      })
    },
  })
  cell.h = h
  try {
    await h.store.ensureSeeded()
    const r = await call(h.handler, 'GET', '/dti-page/sources')
    const urls = r.body.rows.find(row => row.id === 'tender-urls')
    assert.ok(urls, 'the 采集 row is registered')
    assert.equal(urls.name, '招投标URL采集')
    assert.equal(urls.group, 'tender')
    assert.equal(urls.access, 'manual', 'the console can tell it is read through web_fetch')
    assert.equal(urls.hasProbe, true, 'a manual channel carries a fetch probe')
    assert.equal(urls.enabled, true, 'seeded enabled so it can be managed like any source')
    assert.equal(Array.isArray(urls.entryUrls) && urls.entryUrls.length > 0, true, 'it seeds a starting list')
    // Before any fetch there is no evidence, so the row must not claim health.
    assert.equal(urls.tone, 'unknown', 'nothing has been fetched yet')
    assert.equal(urls.entries.every(e => e.status === 'pending'), true, 'each entry starts pending')
    // Every row carries a site name, not just a host.
    assert.equal(urls.entries.every(e => typeof e.name === 'string' && e.name.length > 0), true, 'entries show a site name')
    assert.equal(urls.entries.some(e => e.name === '中国政府采购网'), true, 'the curated site name is used')
    assert.equal(r.body.rows.some(row => row.id === 'ccgp'), false, 'per-portal rows are gone')

    // Switching it off is an ordinary settings write: no special path.
    const off = await call(h.handler, 'POST', '/dti-page/sources/set', { id: 'tender-urls', enabled: false })
    assert.equal(off.status, 200)
    assert.equal(off.body.row.enabled, false)
    assert.equal(off.body.row.tone, 'off', 'the switch outranks the fetch state')

    // A three-address list exercises ok / empty / fail in one probe.
    await call(h.handler, 'POST', '/dti-page/sources/set', { id: 'tender-urls', enabled: true })
    await call(h.handler, 'POST', '/dti-page/sources/set', {
      id: 'tender-urls',
      entryUrls: ['https://ok.example.com/', 'https://shell.example.com/', 'https://dead.example.com/'],
    })
    // The route starts the check and answers at once, so the verdict is read by
    // polling the detail until the run stops reporting itself as running.
    const probe = await call(h.handler, 'POST', '/dti-page/sources/probe', { id: 'tender-urls' })
    assert.equal(probe.status, 200)
    assert.equal(probe.body.started, true, 'a slow entry check starts in the background')
    assert.equal(probe.body.run.total, 3)
    const settled = await waitForRun(h, 'tender-urls')
    assert.equal(settled.entryRun.running, false, 'the run reports when it finishes')
    assert.equal(settled.entryRun.done, 3, 'progress reaches the full count')
    const byUrl = Object.fromEntries(settled.entries.map(e => [e.url, e]))
    assert.equal(byUrl['https://ok.example.com/'].status, 'ok', 'a page with text passes')
    assert.ok(byUrl['https://ok.example.com/'].chars > 200, 'it records how much text came back')
    assert.equal(byUrl['https://shell.example.com/'].status, 'empty', 'a 200 with no article is not a pass')
    assert.equal(byUrl['https://dead.example.com/'].status, 'fail', 'a network error is a failure')
    assert.equal(byUrl['https://dead.example.com/'].kind, 'network', 'the failure carries an error code')
    const row = (await call(h.handler, 'GET', '/dti-page/sources')).body.rows.find(r => r.id === 'tender-urls')
    assert.equal(row.tone, 'degraded', 'partial coverage degrades the row')

    // A list where nothing is fetchable is a failure, not a pass.
    await call(h.handler, 'POST', '/dti-page/sources/set', { id: 'tender-urls', entryUrls: ['https://dead.example.com/'] })
    await call(h.handler, 'POST', '/dti-page/sources/probe', { id: 'tender-urls' })
    await waitForRun(h, 'tender-urls')
    const allFail = (await call(h.handler, 'GET', '/dti-page/sources/detail?id=tender-urls')).body
    assert.equal(allFail.entries.every(e => e.status === 'fail'), true, 'nothing fetchable must fail')

    // An empty list is a real defect: the collector would have nowhere to go.
    await call(h.handler, 'POST', '/dti-page/sources/set', { id: 'tender-urls', entryUrls: [] })
    const broken = await call(h.handler, 'GET', '/dti-page/sources')
    assert.equal(broken.body.rows.find(row => row.id === 'tender-urls').tone, 'fail')
    await call(h.handler, 'POST', '/dti-page/sources/set', { id: 'tender-urls', entryUrls: ['http://www.ccgp.gov.cn/'] })
    const detail = await call(h.handler, 'GET', '/dti-page/sources/detail?id=tender-urls')
    assert.equal(detail.body.source.access, 'manual')
    assert.equal(Array.isArray(detail.body.entries), true, 'the detail lists per-entry state')
  } finally { rmSync(h.dir, { recursive: true, force: true }) }
})

test('entry pages are per-channel settings that reject non-http(s) values', async () => {
  const h = setup()
  try {
    await h.store.ensureSeeded()
    // A manual channel starts with an empty list, not a missing field.
    let detail = await call(h.handler, 'GET', '/dti-page/sources/detail?id=tender-urls')
    assert.ok(detail.body.settings.entryUrls.length > 0, 'the row opens with a starting list')

    // Adding entry points is an ordinary settings write.
    const saved = await call(h.handler, 'POST', '/dti-page/sources/set', {
      id: 'tender-urls',
      entryUrls: ['http://www.ccgp.gov.cn/', 'https://www.ccgp-shanghai.gov.cn/list.html'],
    })
    assert.equal(saved.status, 200)
    assert.deepEqual(saved.body.row.entryUrls, ['http://www.ccgp.gov.cn/', 'https://www.ccgp-shanghai.gov.cn/list.html'])

    // Every other channel's list is untouched.
    const other = await call(h.handler, 'GET', '/dti-page/sources/detail?id=tender-cn')
    assert.deepEqual(other.body.settings.entryUrls, [], 'the search source keeps its own empty list')

    // A scheme-less or non-http value never reaches the fetcher.
    for (const bad of [['www.ccgp.gov.cn'], ['javascript:alert(1)'], ['file:///etc/passwd']]) {
      const rejected = await call(h.handler, 'POST', '/dti-page/sources/set', { id: 'tender-urls', entryUrls: bad })
      assert.equal(rejected.status, 400, 'rejects ' + bad[0])
    }

    // Removing everything is a legal edit and comes back as an empty list.
    const cleared = await call(h.handler, 'POST', '/dti-page/sources/set', { id: 'tender-urls', entryUrls: [] })
    assert.equal(cleared.status, 200)
    assert.deepEqual(cleared.body.row.entryUrls, [])
  } finally { rmSync(h.dir, { recursive: true, force: true }) }
})

test('entry page edits save immediately instead of living in a local draft', async () => {
  const { readFile } = await import('node:fs/promises')
  const src = await readFile(new URL('../config-ui/src/source-console.js', import.meta.url), 'utf8')
  // Deleting used to only mutate `entryDraft`, so the change vanished when the
  // drawer closed and the button read as broken. Both edits must go through the
  // committing helper, which posts /sources/set right away.
  assert.ok(src.includes('const commitEntries = async function'), 'entry edits share one committing helper')
  const removeFn = src.slice(src.indexOf('const removeEntry = function'), src.indexOf('const openDetail = function'))
  assert.ok(removeFn.includes('commitEntries'), 'removing an entry persists it immediately')
  const addFn = src.slice(src.indexOf('const addEntry = function'), src.indexOf('const removeEntry = function'))
  assert.ok(addFn.includes('commitEntries'), 'adding an entry persists it immediately')
  // The outcome must render inside the drawer: the console-level notice sits
  // behind it, which is why the save appeared to do nothing.
  assert.ok(src.includes('entryNotice'), 'the drawer shows its own save feedback')
  const noticeAt = src.indexOf("className: 'dti-src-entry-notice'")
  const drawerAt = src.indexOf("className: 'dti-src-entries'")
  assert.ok(noticeAt > drawerAt, 'the feedback lives inside the entry card')
})

test('a running entry check reports progress, and each row carries its error code', async () => {
  const { readFile } = await import('node:fs/promises')
  const svc = await readFile(new URL('../src/plugin-page/service/sources.ts', import.meta.url), 'utf8')
  // The check runs in the background so the drawer can show a bar; a synchronous
  // request would leave the UI blank for a minute.
  assert.ok(svc.includes('startEntryRun'), 'entry checks run in the background')
  assert.ok(svc.includes('entryRunView'), 'the detail exposes the live run')
  assert.ok(/ctx\.probeEntries\(id, \(entry, done, total\)/.test(svc), 'per-page completions update the counters')
  assert.ok(/ENTRY_RUN_WAIT_MS/.test(svc), 'a synchronous caller still has a bounded wait')

  const consoleSrc = await readFile(new URL('../config-ui/src/source-console.js', import.meta.url), 'utf8')
  // Progress must render where the user is looking, and a failure must name its
  // cause rather than only turning red.
  assert.ok(consoleSrc.includes('dti-src-entry-progress'), 'the drawer draws a progress bar')
  assert.ok(consoleSrc.includes('entryRun'), 'the drawer reads the run record')
  assert.ok(consoleSrc.includes('sourceErrLabel'), 'error codes are shown as readable labels')
  assert.ok(/SOURCE_ERR_COPY/.test(consoleSrc), 'the code table exists')
  for (const code of ['empty', 'network', 'timeout', 'blocked']) {
    assert.ok(consoleSrc.includes(code + ': ['), 'the label table covers ' + code)
  }
})

test('a running check reports live counts and per-row results instead of the previous verdict', async () => {
  const { readFile } = await import('node:fs/promises')
  const svc = await readFile(new URL('../src/plugin-page/service/sources.ts', import.meta.url), 'utf8')
  // The run must keep settled entries so the drawer can update rows mid-check.
  assert.ok(/live: Record<string, EntryProbeRecord>/.test(svc), 'the run keeps live entries')
  assert.ok(svc.includes('run.live[entry.url] = entry'), 'each settled page is recorded live')
  assert.ok(svc.includes('probeForView'), 'the detail prefers live results while running')

  const consoleSrc = await readFile(new URL('../config-ui/src/source-console.js', import.meta.url), 'utf8')
  // Header counts used to show the previous 13/13 next to a live 2/13 bar.
  assert.ok(consoleSrc.includes('const liveOk = running'), 'header counts follow the run')
  assert.ok(consoleSrc.includes('rowFromLive'), 'rows use the live entry when present')
  assert.ok(consoleSrc.includes("running ? sct('probeRunning') : sourceToneLabel(tone)"), 'the state pill says it is checking')
})

test('the purpose and state filters render as a segmented control with a visible selection', async () => {
  const { readFile } = await import('node:fs/promises')
  const src = await readFile(new URL('../config-ui/src/source-console.js', import.meta.url), 'utf8')
  // The selected item used to be marked with `is-on`, but no CSS defined it, so
  // the chosen filter looked identical to the rest.
  assert.ok(/\.dti-src-seg \.dti-btn\.is-on\{/.test(src), 'the selected segment has its own style')
  assert.ok(src.includes('dti-src-seg-count'), 'counts render as a separate badge')
  assert.ok(src.includes('opacity:.72'), 'unselected items are visibly muted')
  assert.ok(src.includes("className: 'dti-src-seg'"), 'both groups sit in a segmented container')
  // Both groups share one button renderer, so `aria-pressed` appears once there.
  assert.ok(src.includes("'aria-pressed': active ? 'true' : 'false'"), 'pressed state is exposed')
  assert.ok(src.includes('function segButton'), 'one renderer serves both groups')
  for (const key of ["'all'", "'news'", "'tender'", "'patent'", "'bad'", "'degraded'", "'off'"]) {
    assert.ok(src.includes(key), 'filter button exists for ' + key)
  }
})

test('the skill and tool description explain the manual channel and rendering', async () => {
  const { readFile } = await import('node:fs/promises')
  const skill = await readFile(new URL('../preset/dsh-dti-intel/skills/dti-news-protocol/SKILL.md', import.meta.url), 'utf8')
  // The agent acts on the skill, so it must name the row, the manual_access
  // verdict and how to read a client-rendered portal.
  assert.ok(skill.includes('tender-urls'), 'the skill names the coverage row')
  assert.ok(skill.includes('manual_access'), 'it says the no-channel verdict is by design')
  assert.ok(skill.includes('渲染'), 'it explains that some portals need rendering')
  assert.ok(skill.includes('完整性说明'), 'it forbids writing a failed fetch as "no new items"')

  const tools = await readFile(new URL('../src/automation/sources/source-gateway-tools.ts', import.meta.url), 'utf8')
  assert.ok(tools.includes('manual_access'), 'the tool description explains the verdict')

  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8')
  assert.ok(readme.includes('tender-urls'), 'the README documents the manual source')
  assert.ok(readme.includes('13 个数据源'), 'the README states the real source count')
  assert.ok(readme.includes('Playwright'), 'the README notes the optional renderer')
})

test('the collector prompt tells the agent not to call web_fetch-only channels', async () => {
  const { readFile } = await import('node:fs/promises')
  const { TASK_GUIDANCE } = await import('../lib/automation/roles/prompt-builder.js')
  const monitor = TASK_GUIDANCE.monitor
  assert.ok(monitor.includes('招投标URL采集'), 'the guidance names the coverage row')
  assert.ok(monitor.includes('不要当检索源调用'), 'the guidance forbids calling it as a search source')
  assert.ok(monitor.includes('入口页'), 'the guidance points at the editable entry list')
  assert.ok(monitor.includes('web_fetch'), 'it says what to use instead')
  // The console labels the same concept, so the two surfaces cannot drift apart.
  const src = await readFile(new URL('../config-ui/src/source-console.js', import.meta.url), 'utf8')
  assert.match(src, /accessManual: '仅 web_fetch 取证'/)
})

test('the records table headers and notices come from the locale tables', async () => {
  const { readFile } = await import('node:fs/promises')
  const src = await readFile(new URL('../config-ui/src/source-console.js', import.meta.url), 'utf8')
  // The four records-table headers were hard-coded Chinese, so the English UI
  // showed 时间/结果/条数/说明. They must be read through sct() and exist in both
  // locale tables.
  for (const key of ['recordsTime', 'recordsResult', 'recordsCount', 'recordsNote']) {
    assert.ok(src.includes("sct('" + key + "')"), 'records header must read copy key ' + key)
    assert.ok(src.includes(key + ": '"), 'zh copy missing ' + key)
  }
  assert.equal(src.includes("h('th', null, '时间')"), false, 'no hard-coded Chinese table header')
  for (const marker of ["recordsTime: '时间'", "recordsTime: 'Time'", "recordsNote: '说明'", "recordsNote: 'Note'"]) {
    assert.ok(src.includes(marker), 'missing zh/en copy: ' + marker)
  }
})

test('the source console follows host theme tokens instead of hard-coded light surfaces', async () => {
  const { readFile } = await import('node:fs/promises')
  const src = await readFile(new URL('../config-ui/src/source-console.js', import.meta.url), 'utf8')
  const start = src.indexOf('function ensureSourceConsoleStyle')
  const end = src.indexOf('async function sourceApi')
  assert.ok(start > 0 && end > start, 'style block must exist')
  const style = src.slice(start, end)
  // Light-only literals made the drawer/toolbar/rows stay white under the host's
  // dark palette. Host alias tokens flip with body[data-ds-dark-theme].
  for (const literal of ['#fff', '#f7f9fc', '#f2f4f8', '#eef2f8', '#f1f3f7', '#fcfcfd', '#fafbfc', '#eef1f6', '#eef7f1', '#c8d0db', '#1f7a52', '#1c2434']) {
    assert.equal(style.includes(literal), false, 'hard-coded light colour ' + literal + ' breaks dark theme')
  }
  for (const token of ['var(--dsw-alias-bg-base)', 'var(--dsw-alias-bg-module-platform)', 'var(--dsw-alias-interactive-bg-hover)', 'var(--dsw-alias-tooltip-bg)']) {
    assert.ok(style.includes(token), 'style must use ' + token)
  }
})
