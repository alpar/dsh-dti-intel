import test from 'node:test'
import assert from 'node:assert/strict'
import { DOMAIN_NAME, domainSpec } from '../lib/automation/storage/storage-domain.js'
import { openMemoryDomain } from '../lib/automation/storage/memory-domain.js'
import { SOURCES, sourceById, resolveSourceId } from '../lib/automation/sources/registry.js'
import {
  normalizeSourceHealthDocument, countOutcomes, successRateOf, normalizeHealthStatus,
  classifyHealthError,
} from '../lib/automation/sources/source-health.js'
import {
  createUnknownSourceState, reduceSourceState, canStartHalfOpen, FAIL_COOLDOWN_MS,
  HALF_OPEN_LEASE_MS, MAX_COOLDOWN_MS,
} from '../lib/automation/sources/source-state.js'
import {
  createSourceStore, observationKey, SOURCE_TABLES,
} from '../lib/automation/sources/source-store.js'

const T0 = '2026-12-20T01:00:00.000Z'
const at = ms => new Date(Date.parse(T0) + ms).toISOString()

test('registry: all sources use retrieval need and defaultRoles stay inside grantableRoles', () => {
  // Auto sources are the ones the plugin can fetch itself; manual channels are
  // real sites registered so they can be switched and annotated per channel.
  const auto = SOURCES.filter(def => def.access === 'auto')
  const manual = SOURCES.filter(def => def.access === 'manual')
  assert.equal(auto.length, 12, 'the auto-fetched catalog')
  assert.ok(manual.length > 0, 'the tender channels are registered')
  for (const def of manual) {
    assert.equal(def.adapter.kind, 'none', def.id + ' is manual, so it has no adapter')
    // A manual channel must never be probed through the adapter — there is no
    // endpoint to call. It is judged by its entry-page list instead, and saying
    // that explicitly keeps a new manual row from falling through to a network
    // probe that could only fail.
    assert.equal(def.probe?.via, 'entries', def.id + ' is probed by its entry list, not an adapter')
    assert.equal(def.group, 'tender', def.id + ' is a tender channel')
  }
  for (const def of SOURCES) {
    assert.equal(def.need, 'retrieval', def.id)
    for (const role of def.defaultRoles) assert.ok(def.grantableRoles.includes(role), def.id + ' default role outside grantable: ' + role)
    assert.ok(!def.grantableRoles.includes('dti-analyst'), def.id)
  }
  assert.deepEqual(sourceById('wechat').grantableRoles, ['dti-collector-cn', 'dti-collector-en'])
  assert.deepEqual(sourceById('bilibili').grantableRoles, ['dti-collector-cn', 'dti-collector-en'])
  assert.deepEqual(sourceById('tender-cn').grantableRoles, ['dti-collector-cn', 'dti-collector-en', 'dti-verifier'])
  assert.equal(sourceById('tender-cn').kind, 'tender')
  assert.equal(sourceById('tender-cn').group, 'tender')
  assert.deepEqual(sourceById('tender-cn').defaultRoles, ['dti-collector-cn'])
  assert.equal(sourceById('patent').kind, 'patent')
  assert.equal(sourceById('patent').group, 'patent')
  assert.deepEqual(sourceById('patent').defaultRoles, ['dti-collector-cn', 'dti-collector-en'])
  assert.deepEqual(sourceById('patent').grantableRoles, ['dti-collector-cn', 'dti-collector-en', 'dti-verifier'])
  assert.equal(sourceById('weibo'), undefined, 'weibo was removed from the source list')
  assert.equal(sourceById('reddit'), undefined, 'reddit was removed from the source list')
  assert.equal(sourceById('websearch'), undefined, 'websearch is no longer a gateway source: host web_search is a tool now')
})

test('registry: every source belongs to exactly one purpose group', () => {
  // The settings console groups by purpose; a missing or invented group would
  // show a source under no button at all.
  const groups = new Set(['news', 'tender', 'patent'])
  for (const def of SOURCES) {
    assert.ok(groups.has(def.group), def.id + ' has an unknown group: ' + String(def.group))
  }
  // tender-cn is the one automated tender source; the rest are manual channels.
  assert.deepEqual(SOURCES.filter(def => def.group === 'tender' && def.access === 'auto').map(def => def.id), ['tender-cn'])
  assert.ok(SOURCES.filter(def => def.group === 'tender' && def.access === 'manual').length > 0, 'manual tender channels exist')
  assert.deepEqual(SOURCES.filter(def => def.group === 'patent').map(def => def.id), ['patent'])
  // Everything else feeds the news reports, so it must not land in a monitor group.
  for (const id of ['googlenews', 'bingnews', 'toutiao', 'wechat', 'sogou']) {
    assert.equal(sourceById(id).group, 'news', id + ' is a news source')
  }
})

test('registry: aliases resolve legacy source_health names including GitHub topics', () => {
  assert.equal(resolveSourceId('GitHub topic world-model'), 'github')
  assert.equal(resolveSourceId('GitHub owner/repo'), 'github')
  assert.equal(resolveSourceId('Google News EN RSS'), 'googlenews')
  assert.equal(resolveSourceId('综合中文网页检索 magpie web_search'), null)
  assert.equal(resolveSourceId('B 站 视频'), 'bilibili')
  assert.equal(resolveSourceId('csrc.gov.cn（证监会）'), null)
  assert.equal(resolveSourceId(''), null)
})

test('health: standalone sources[] wins over candidates, partial is its own outcome and counts as fail', () => {
  const doc = {
    tooling_note: 'not a source row',
    sources: [
      { source: 'GitHub topic world-model', status: 'ok', count: 3 },
      { name: 'Google News EN RSS', status: 'partial', count: 2, error: '首查有标题无日期' },
      { channel: 'Bing News RSS', status: 'fail', count: 1, error: 'HTTP 429 rate limit exceeded' },
      { source: 'Reddit', status: 'skip', count: 0 },
      { source: 'some mystery', status: 'weird', count: 1 },
    ],
    source_health: [{ source: 'Reddit', status: 'ok', count: 99 }],
  }
  const out = normalizeSourceHealthDocument(doc)
  assert.equal(out.shape, 'standalone-sources')
  assert.equal(out.entries.length, 5, 'must not also read source_health')
  assert.deepEqual(out.entries.map(e => e.sourceId), ['github', 'googlenews', 'bingnews', 'unmapped', 'unmapped'])
  assert.equal(out.entries[0].outcome, 'ok')
  assert.equal(out.entries[1].outcome, 'partial')
  assert.equal(out.entries[1].errorKind, 'partial')
  assert.equal(out.entries[2].errorKind, 'rate_limited')
  assert.equal(out.entries[3].outcome, 'skip')
  assert.equal(out.entries[4].outcome, 'fail')
  assert.equal(out.entries[4].errorKind, 'unknown')
  const c = countOutcomes(out.entries)
  assert.deepEqual(c, { ok: 1, fail: 2, skip: 1, partial: 1 })
  assert.equal(successRateOf(c), 0.25, 'partial enters the denominator as fail')
  assert.equal(successRateOf({ ok: 0, fail: 0, partial: 0 }), null)
})

test('health: candidates source_health[] shape and status normalizer', () => {
  const out = normalizeSourceHealthDocument({ source_health: [{ name: 'arXiv API', status: 'ok', count: 4 }] })
  assert.equal(out.shape, 'candidates-source_health')
  assert.equal(out.entries[0].sourceId, 'arxiv')
  assert.equal(normalizeHealthStatus('partial', '').outcome, 'partial')
  assert.equal(normalizeHealthStatus('skip', '').outcome, 'skip')
  assert.equal(normalizeHealthStatus('nope', '').outcome, 'fail')
  assert.equal(normalizeHealthStatus('nope', '').recognized, false)
  assert.equal(classifyHealthError('HTTP 429 rate limit'), 'rate_limited')
  assert.equal(classifyHealthError('login wall / 验证码'), 'blocked')
  assert.equal(classifyHealthError(''), 'unknown')
  assert.equal(normalizeSourceHealthDocument(null).shape, 'none')
})

test('state: first probe failure enters fail with cooldown; half-open failure doubles cooldown', () => {
  let s = createUnknownSourceState('github', T0)
  s = reduceSourceState(s, { type: 'probe', at: T0, ok: false })
  assert.equal(s.state, 'fail')
  assert.equal(s.consecutiveOk, 0)
  assert.equal(s.cooldownUntil, at(FAIL_COOLDOWN_MS))
  assert.equal(canStartHalfOpen(s, at(FAIL_COOLDOWN_MS - 1)), false)
  assert.equal(canStartHalfOpen(s, at(FAIL_COOLDOWN_MS)), true)

  const started = reduceSourceState(s, { type: 'half-open-start', at: at(FAIL_COOLDOWN_MS) })
  assert.equal(started.halfOpenInFlight, true)
  assert.equal(started.halfOpenLeaseUntil, at(FAIL_COOLDOWN_MS + HALF_OPEN_LEASE_MS))
  assert.equal(canStartHalfOpen(started, at(FAIL_COOLDOWN_MS + 1)), false, 'only one in-flight')
  assert.equal(reduceSourceState(started, { type: 'half-open-start', at: at(FAIL_COOLDOWN_MS + 1) }), started)

  const failed = reduceSourceState(started, { type: 'half-open-result', at: at(FAIL_COOLDOWN_MS + 1000), ok: false })
  assert.equal(failed.state, 'fail')
  assert.equal(failed.halfOpenInFlight, false)
  assert.equal(failed.cooldownMs, FAIL_COOLDOWN_MS * 2)
  assert.equal(failed.cooldownUntil, at(FAIL_COOLDOWN_MS + 1000 + FAIL_COOLDOWN_MS * 2))
  assert.equal(MAX_COOLDOWN_MS, 6 * 60 * 60 * 1000)
})

test('state: half-open success -> degraded -> two ok observations -> ok; probe success recovers with recovering flag', () => {
  let s = createUnknownSourceState('github', T0)
  s = reduceSourceState(s, { type: 'probe', at: T0, ok: false })
  s = reduceSourceState(s, { type: 'half-open-start', at: at(FAIL_COOLDOWN_MS) })
  s = reduceSourceState(s, { type: 'half-open-result', at: at(FAIL_COOLDOWN_MS + 10), ok: true })
  assert.equal(s.state, 'degraded')
  assert.equal(s.consecutiveOk, 1)
  assert.equal(s.halfOpenInFlight, false)
  s = reduceSourceState(s, { type: 'observation', at: at(FAIL_COOLDOWN_MS + 1000), outcome: 'ok', rate: 0.6 })
  assert.equal(s.state, 'ok', 'second consecutive ok lifts degraded')
  assert.equal(s.lastTransition.to, 'ok')

  let p = createUnknownSourceState('bingnews', T0)
  p = reduceSourceState(p, { type: 'probe', at: T0, ok: true })
  assert.equal(p.state, 'ok')
  assert.equal(p.recovering, true)
  assert.equal(p.consecutiveOk, 1)
  p = reduceSourceState(p, { type: 'observation', at: at(1000), outcome: 'fail', rate: 0.9 })
  assert.equal(p.state, 'degraded', 'first failure after recovery only degrades')
  assert.equal(p.recovering, false)
  p = reduceSourceState(p, { type: 'observation', at: at(2000), outcome: 'fail', rate: 0.9 })
  assert.equal(p.state, 'fail', 'second consecutive failure re-enters fail')
})

test('state: degraded needs two consecutive ok; skip does not move; expired half-open lease counts as failure', () => {
  let s = createUnknownSourceState('reddit', T0)
  s = reduceSourceState(s, { type: 'observation', at: T0, outcome: 'fail', rate: 0.6 })
  assert.equal(s.state, 'degraded')
  const skipped = reduceSourceState(s, { type: 'observation', at: at(1000), outcome: 'skip', rate: 0.6 })
  assert.equal(skipped, s, 'skip must not change state')
  s = reduceSourceState(s, { type: 'observation', at: at(1000), outcome: 'ok', rate: 0.6 })
  assert.equal(s.state, 'degraded')
  s = reduceSourceState(s, { type: 'observation', at: at(2000), outcome: 'ok', rate: 0.6 })
  assert.equal(s.state, 'ok')
  s = reduceSourceState(s, { type: 'observation', at: at(3000), outcome: 'fail', rate: 0.6 })
  assert.equal(s.state, 'degraded')

  let f = createUnknownSourceState('wechat', T0)
  f = reduceSourceState(f, { type: 'probe', at: T0, ok: false })
  f = reduceSourceState(f, { type: 'half-open-start', at: at(FAIL_COOLDOWN_MS) })
  const expired = reduceSourceState(f, { type: 'half-open-expire', at: at(FAIL_COOLDOWN_MS + HALF_OPEN_LEASE_MS) })
  assert.equal(expired.halfOpenInFlight, false)
  assert.equal(expired.cooldownMs, FAIL_COOLDOWN_MS * 2)
  assert.equal(expired.state, 'fail')
})

test('state: reducer output validates against the storage-domain schema (nullable halfOpenOwner)', () => {
  const schema = domainSpec.tables.source_state.valueSchema
  const expectValid = (label, s) => {
    const r = schema.safeParse(s)
    assert.equal(r.success, true, label + ': ' + JSON.stringify(r.error?.issues ?? []).slice(0, 300))
  }
  let s = createUnknownSourceState('github', T0)
  expectValid('initial', s)
  s = reduceSourceState(s, { type: 'probe', at: T0, ok: false })
  expectValid('probe-fail', s)
  s = reduceSourceState(s, { type: 'half-open-start', at: at(FAIL_COOLDOWN_MS) })
  expectValid('half-open-start', s)
  s = reduceSourceState(s, { type: 'half-open-result', at: at(FAIL_COOLDOWN_MS + 10), ok: true })
  expectValid('half-open-ok', s)
  s = reduceSourceState(s, { type: 'observation', at: at(FAIL_COOLDOWN_MS + 1000), outcome: 'ok', rate: 0.6 })
  expectValid('observation-ok', s)
  // The 2026-12-20 outage shape: probe wrote halfOpenOwner:null, and the next
  // domain open rejected the whole domain (invalid-record) → all pages read 0.
  expectValid('null owner', { ...createUnknownSourceState('websearch', T0), halfOpenOwner: null })
})

function memoryDomain() {
  return openMemoryDomain(DOMAIN_NAME, Object.keys(domainSpec.tables))
}

function storeWith(domain, clock = { now: T0 }) {
  return createSourceStore({ table: name => domain.table(name), now: () => clock.now })
}

test('store: six source tables are declared and open in a domain', async () => {
  for (const name of SOURCE_TABLES) assert.ok(domainSpec.tables[name], 'domainSpec must declare ' + name)
  const domain = memoryDomain()
  for (const name of SOURCE_TABLES) assert.ok(domain.table(name), 'missing table ' + name)
  const store = storeWith(domain)
  await store.ensureSeeded()
  await store.ensureSeeded()
  assert.equal(store.listSettings().length, SOURCES.length, 'seed is idempotent')
  assert.equal(store.getMeta().revision, 0)
  assert.equal(store.getSettings('github').enabled, true)
  assert.deepEqual(store.getSettings('wechat').roles, ['dti-collector-cn'])
})

test('store: updateSettings validates roles/budget and concurrent writes never lose revision', async () => {
  const domain = memoryDomain()
  const store = storeWith(domain)
  await store.ensureSeeded()
  await assert.rejects(store.updateSettings('github', { roles: ['dti-analyst'] }), /role not grantable/)
  await assert.rejects(store.updateSettings('github', { budget: 0 }), /budget/)
  await assert.rejects(store.updateSettings('github', { budget: 21 }), /budget/)
  await assert.rejects(store.updateSettings('ghost', { enabled: false }), /unknown source/)
  const results = await Promise.all([1, 2, 3, 4, 5].map(i => store.updateSettings('github', { budget: i })))
  const revisions = results.map(r => r.revision).sort((a, b) => a - b)
  assert.deepEqual(revisions, [1, 2, 3, 4, 5])
  assert.equal(store.getMeta().revision, 5)
  assert.equal(store.getSettings('github').budget, results[results.length - 1].settings.budget)
  const roles = await store.updateSettings('wechat', { roles: ['dti-collector-en'] })
  assert.deepEqual(roles.settings.roles, ['dti-collector-en'])
  assert.equal(roles.revision, 6)
})

test('store: observations merge per key atomically and stay separate by role/revision', async () => {
  const domain = memoryDomain()
  const store = storeWith(domain)
  await store.ensureSeeded()
  const key = observationKey('run-1', 'github', 'dti-collector-en', 3)
  assert.equal(key, 'run-1::github::dti-collector-en::3')
  await Promise.all([
    store.recordObservation({ runId: 'run-1', sourceId: 'github', role: 'dti-collector-en', settingsRevision: 3, outcome: 'ok', count: 2, ms: 10 }),
    store.recordObservation({ runId: 'run-1', sourceId: 'github', role: 'dti-collector-en', settingsRevision: 3, outcome: 'fail', errorKind: 'rate_limited', message: 'HTTP 429 token=secret', ms: 20 }),
    store.recordObservation({ runId: 'run-1', sourceId: 'github', role: 'dti-collector-en', settingsRevision: 3, outcome: 'skip' }),
  ])
  const rows = store.listObservations()
  assert.equal(rows.length, 1)
  assert.equal(rows[0].ok, 1)
  assert.equal(rows[0].fail, 1)
  assert.equal(rows[0].skip, 1)
  assert.equal(rows[0].calls, 3)
  assert.equal(rows[0].count, 2)
  assert.equal(rows[0].msTotal, 30)
  assert.equal(rows[0].errorKinds.rate_limited, 1)
  assert.ok(!rows[0].lastError.message.includes('secret'), 'query tokens are redacted')
  await store.recordObservation({ runId: 'run-1', sourceId: 'github', role: 'dti-verifier', settingsRevision: 3, outcome: 'ok' })
  await store.recordObservation({ runId: 'run-1', sourceId: 'github', role: 'dti-collector-en', settingsRevision: 4, outcome: 'ok' })
  assert.equal(store.listObservations().length, 3)
})

test('store: legacy import is idempotent, keeps origin=legacy and never moves live state', async () => {
  const domain = memoryDomain()
  const store = storeWith(domain)
  await store.ensureSeeded()
  const doc = { sources: [
    { source: 'GitHub topic x', status: 'ok', count: 2 },
    { channel: 'Bing News RSS', status: 'fail', count: 0, error: 'HTTP 429 rate limit' },
  ] }
  const first = await store.importLegacyRun({ runId: 'old-1', doc, at: T0 })
  assert.deepEqual(first, { imported: 2, skipped: false })
  const second = await store.importLegacyRun({ runId: 'old-1', doc, at: T0 })
  assert.deepEqual(second, { imported: 0, skipped: true })
  assert.equal(store.listObservations().filter(o => o.origin === 'legacy').length, 2)
  assert.equal(store.getState('github'), undefined, 'legacy history must not seed live state')
  assert.equal(store.getSettings('github') && store.getMeta().revision, 0)
})

test('store: probe is separate from observations; state events persist with a transition log', async () => {
  const domain = memoryDomain()
  const store = storeWith(domain)
  await store.ensureSeeded()
  const probe = { at: T0, ok: false, ms: 120, detail: 'HTTP 429' }
  await store.putProbe('github', probe)
  assert.equal(store.getProbe('github').last.ok, false)
  assert.equal(store.listObservations().length, 0, 'probe must not enter observations')
  const r = await store.applyStateEvent('github', { type: 'probe', at: T0, ok: false })
  assert.equal(r.state.state, 'fail')
  assert.equal(r.changed, true)
  assert.equal(store.listStateLog('github').length, 1)
  assert.equal(store.listStateLog('github')[0].to, 'fail')
  const skipped = await store.applyStateEvent('github', { type: 'observation', at: at(1000), outcome: 'skip', rate: null })
  assert.equal(skipped.changed, false)
  await store.applyStateEvent('github', { type: 'probe', at: at(2000), ok: true })
  assert.equal(store.getState('github').state, 'ok')
  assert.equal(store.listStateLog('github').length, 2)
})
