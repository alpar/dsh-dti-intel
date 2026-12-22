/**
 * Entry-page fetch: timeout, retry and error codes.
 *
 * A government portal that drops the first connection must not read as "site is
 * down", so these tests pin the retry policy: transient failures are retried
 * with backoff, permanent ones are not, and every verdict names its cause.
 */
import test from 'node:test'
import assert from 'node:assert/strict'

const { probeEntryPage, isRetryableKind, ENTRY_MAX_ATTEMPTS, ENTRY_TIMEOUT_MS, MIN_ENTRY_TEXT_CHARS } =
  await import('../lib/automation/sources/adapters/entry-fetch.js')

const OK_HTML = '<html><head><title>中国政府采购网·浙江</title></head><body>' + '招标公告 '.repeat(80) + '</body></html>'
const SHELL_HTML = '<html><body><div id="app"></div></body></html>'

function noSleep() { return async () => {} }

test('a transient failure is retried until it succeeds, and the attempt count is kept', async () => {
  let calls = 0
  const got = await probeEntryPage('https://retry.example.com/', {
    fetchImpl: async () => {
      calls += 1
      if (calls < 3) throw new Error('ECONNRESET')
      return new Response(OK_HTML, { status: 200 })
    },
    lookupHost: async () => ['93.184.216.34'],
    sleep: noSleep(),
  })
  assert.equal(got.status, 'ok')
  assert.equal(calls, 3, 'it kept trying until the site answered')
  assert.equal(got.attempts, 3, 'the verdict reports how many attempts it took')
})

test('a permanent failure is not retried', async () => {
  let calls = 0
  const got = await probeEntryPage('https://blocked.example.com/', {
    fetchImpl: async () => { calls += 1; return new Response('nope', { status: 412 }) },
    lookupHost: async () => ['93.184.216.34'],
    sleep: noSleep(),
  })
  assert.equal(got.status, 'fail')
  assert.equal(got.kind, 'blocked', '412 is reported as an anti-bot block, not a generic error')
  assert.equal(calls, 1, 'retrying a 412 would only make the check slower')
})

test('retries stop at the configured maximum and keep the last error code', async () => {
  let calls = 0
  const got = await probeEntryPage('https://dead.example.com/', {
    fetchImpl: async () => { calls += 1; throw new Error('ECONNRESET') },
    lookupHost: async () => ['93.184.216.34'],
    sleep: noSleep(),
  })
  assert.equal(got.status, 'fail')
  assert.equal(got.kind, 'network')
  assert.equal(calls, ENTRY_MAX_ATTEMPTS, 'it stops at the attempt cap')
  assert.equal(got.attempts, ENTRY_MAX_ATTEMPTS)
  assert.match(got.detail, /已重试/)
})

test('a 200 without readable text is not a pass even after rendering', async () => {
  const got = await probeEntryPage('https://shell.example.com/', {
    fetchImpl: async () => new Response(SHELL_HTML, { status: 200 }),
    lookupHost: async () => ['93.184.216.34'],
    sleep: noSleep(),
    // Rendering ran and produced nothing either: the page really is empty.
    renderImpl: async () => ({ ok: true, text: '', title: null }),
  })
  assert.equal(got.status, 'empty')
  assert.equal(got.kind, 'empty')
  assert.ok(got.chars < MIN_ENTRY_TEXT_CHARS)
  assert.match(got.detail, /渲染后正文仅/)
})

test('an anti-bot challenge page is reported as blocked, not as content', async () => {
  const got = await probeEntryPage('https://captcha.example.com/', {
    fetchImpl: async () => new Response('<html><body>请输入验证码' + 'x'.repeat(400) + '</body></html>', { status: 200 }),
    lookupHost: async () => ['93.184.216.34'],
    sleep: noSleep(),
  })
  assert.equal(got.status, 'fail')
  assert.equal(got.kind, 'blocked')
})

test('a malformed address fails without touching the network', async () => {
  let calls = 0
  const got = await probeEntryPage('www.ccgp.gov.cn', {
    fetchImpl: async () => { calls += 1; return new Response(OK_HTML, { status: 200 }) },
    sleep: noSleep(),
  })
  assert.equal(got.status, 'fail')
  assert.equal(got.kind, 'config')
  assert.equal(calls, 0)
})

test('the retry policy separates transient classes from permanent ones', () => {
  for (const kind of ['network', 'timeout', 'rate_limited', 'bad_response']) {
    assert.equal(isRetryableKind(kind), true, kind + ' is worth retrying')
  }
  for (const kind of ['auth', 'blocked', 'not_found', 'config', 'empty', null]) {
    assert.equal(isRetryableKind(kind), false, String(kind) + ' would answer the same again')
  }
})

test('the timeout is long enough for a slow government portal', () => {
  // The old 15s budget was the reason slow portals read as failures.
  assert.ok(ENTRY_TIMEOUT_MS >= 30_000, 'per-attempt timeout is at least 30s')
  assert.ok(ENTRY_MAX_ATTEMPTS >= 3 && ENTRY_MAX_ATTEMPTS <= 5, 'attempts stay in the 3-5 range')
})


test('a client-rendered page is fetched through the browser and counts as content', async () => {
  const got = await probeEntryPage('https://spa.example.com/', {
    fetchImpl: async () => new Response('<html><body><div id="app"></div></body></html>', { status: 200 }),
    lookupHost: async () => ['93.184.216.34'],
    sleep: noSleep(),
    renderImpl: async () => ({ ok: true, text: '福建省政府采购网 '.repeat(60), title: '福建省政府采购网' }),
  })
  assert.equal(got.status, 'ok', 'rendered text makes the page usable')
  assert.equal(got.mode, 'render', 'it says the text came from a render')
  assert.ok(got.chars > 200)
  assert.match(got.detail, /渲染取正文/)
})

test('a rendered WAF block page is still a failure, however long it is', async () => {
  const wall = '405- Method Not Allowed 规则ID :1797922 访问域名 : www.example.gov.cn 该网站已接入中国电信•网站安全防护服务'.repeat(3)
  const got = await probeEntryPage('https://waf.example.com/', {
    fetchImpl: async () => new Response('<html><body><div id="app"></div></body></html>', { status: 200 }),
    lookupHost: async () => ['93.184.216.34'],
    sleep: noSleep(),
    renderImpl: async () => ({ ok: true, text: wall, title: 'blocked' }),
  })
  // The wall text is over 200 chars, so only the marker check can catch it.
  assert.ok(wall.length > MIN_ENTRY_TEXT_CHARS)
  assert.equal(got.status, 'empty', 'a WAF page is not announcement content')
  assert.match(got.detail, /拦截页/)
})

test('without a browser the verdict stays a plain HTTP result and says why', async () => {
  const got = await probeEntryPage('https://spa2.example.com/', {
    fetchImpl: async () => new Response('<html><body><div id="app"></div></body></html>', { status: 200 }),
    lookupHost: async () => ['93.184.216.34'],
    sleep: noSleep(),
    renderImpl: async () => ({ ok: false, text: '', reason: 'unavailable', message: '未安装 Playwright，仅用 HTTP 抓取' }),
  })
  assert.equal(got.status, 'empty')
  assert.match(got.detail, /未安装 Playwright/, 'the reason is reported, not hidden')
})

test('a render failure is reported as a render failure', async () => {
  const got = await probeEntryPage('https://spa3.example.com/', {
    fetchImpl: async () => new Response('<html><body><div id="app"></div></body></html>', { status: 200 }),
    lookupHost: async () => ['93.184.216.34'],
    sleep: noSleep(),
    renderImpl: async () => ({ ok: false, text: '', reason: 'timeout', message: 'page.goto: Timeout 30000ms exceeded' }),
  })
  assert.equal(got.status, 'empty')
  assert.match(got.detail, /渲染失败/)
})


test('a TLS/socket failure falls back to rendering, since a browser may connect', async () => {
  // Node refused the handshake (legacy renegotiation) while Chrome loaded the
  // site fine, so a hard HTTP failure must still try one render.
  const got = await probeEntryPage('https://legacy-tls.example.com/', {
    fetchImpl: async () => { throw new Error('write EPROTO unsafe legacy renegotiation disabled') },
    lookupHost: async () => ['93.184.216.34'],
    sleep: noSleep(),
    maxAttempts: 2,
    renderImpl: async () => ({ ok: true, text: '江西省公共资源交易平台 '.repeat(40), title: '江西省公共资源交易平台' }),
  })
  assert.equal(got.status, 'ok', 'the browser reached what Node could not')
  assert.equal(got.mode, 'render')
  assert.match(got.detail, /HTTP 直连失败/)
})

test('when the render also fails on a network error, the verdict stays a failure', async () => {
  const got = await probeEntryPage('https://dead2.example.com/', {
    fetchImpl: async () => { throw new Error('ECONNRESET') },
    lookupHost: async () => ['93.184.216.34'],
    sleep: noSleep(),
    maxAttempts: 1,
    renderImpl: async () => ({ ok: false, text: '', reason: 'error', message: 'net::ERR_CONNECTION_RESET' }),
  })
  assert.equal(got.status, 'fail')
  assert.match(got.detail, /渲染失败/)
})
