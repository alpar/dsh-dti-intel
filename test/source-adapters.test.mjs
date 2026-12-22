import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { fetchText, hostAllowed, isPrivateAddress } from '../lib/automation/sources/adapters/http.js'
import { parseRssItems, parseAtomEntries } from '../lib/automation/sources/adapters/feed.js'
import { createSourceAdapters } from '../lib/automation/sources/adapters/index.js'
import { createSourceProber } from '../lib/automation/sources/source-probe.js'
import { sourceById } from '../lib/automation/sources/registry.js'

const PUBLIC_IP = ['93.184.216.34']
const lookupHost = async () => PUBLIC_IP

function resp(text, opts = {}) {
  const status = opts.status ?? 200
  return { ok: status >= 200 && status < 300, status, headers: new Headers(opts.headers ?? {}), text: async () => text }
}
function mock(handler) {
  const calls = []
  const fetchImpl = async (url, init) => { calls.push({ url: String(url), init }); return handler(String(url), init) }
  return { calls, fetchImpl }
}

const RSS = '<rss xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>'
  + '<item><title><![CDATA[T1 &amp; stuff]]></title><link>https://example.com/a</link><pubDate>Fri, 19 Dec 2026 00:00:00 GMT</pubDate><description><![CDATA[<b>Hello</b> world]]></description><source url="https://bloomberg.com">Bloomberg</source></item>'
  + '<item><title>T2</title><link>https://example.com/b</link><pubDate>Thu, 18 Dec 2026 00:00:00 GMT</pubDate></item>'
  + '</channel></rss>'

const ATOM = '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>A paper</title><id>http://arxiv.org/abs/1234.5678v1</id><published>2026-12-19T10:00:00Z</published><summary>Abstract text</summary><link rel="alternate" href="http://arxiv.org/abs/1234.5678v1"/><author><name>Ada</name></author></entry></feed>'

test('fetchText blocks disallowed hosts, http and private DNS without calling fetch', async () => {
  let called = 0
  let r = await fetchText('https://evil.example/x', { allowedHosts: ['news.google.com'] }, { fetchImpl: async () => { called += 1; return resp('x') }, lookupHost })
  assert.equal(r.ok, false)
  assert.equal(r.kind, 'blocked')
  assert.equal(called, 0)

  r = await fetchText('http://news.google.com/x', { allowedHosts: ['news.google.com'] }, { fetchImpl: async () => { called += 1; return resp('x') }, lookupHost })
  assert.equal(r.kind, 'blocked')
  r = await fetchText('https://news.google.com/x', { allowedHosts: ['news.google.com'] }, { fetchImpl: async () => { called += 1; return resp('x') }, lookupHost: async () => ['127.0.0.1'] })
  assert.equal(r.kind, 'blocked')
  assert.equal(called, 0)
  assert.equal(hostAllowed('sub.news.google.com', ['news.google.com']), true)
  assert.equal(hostAllowed('news.google.com.evil.com', ['news.google.com']), false)
  assert.equal(isPrivateAddress('10.0.0.1'), true)
  assert.equal(isPrivateAddress('8.8.8.8'), false)
})

test('fetchText follows validated redirects, rejects foreign redirect, enforces size, and times out', async () => {
  let n = 0
  const { fetchImpl, calls } = mock(() => (n++ === 0 ? resp('', { status: 302, headers: { location: '/new' } }) : resp('hello')))
  let r = await fetchText('https://news.google.com/x', { allowedHosts: ['news.google.com'] }, { fetchImpl, lookupHost })
  assert.equal(r.ok, true)
  assert.equal(r.url, 'https://news.google.com/new')
  assert.equal(calls.length, 2)

  const foreign = mock(() => resp('', { status: 302, headers: { location: 'https://evil.example/x' } }))
  r = await fetchText('https://news.google.com/x', { allowedHosts: ['news.google.com'] }, { fetchImpl: foreign.fetchImpl, lookupHost })
  assert.equal(r.kind, 'blocked')
  assert.equal(foreign.calls.length, 1)

  const big = mock(() => resp('1234567890'))
  r = await fetchText('https://news.google.com/x', { allowedHosts: ['news.google.com'], maxChars: 5 }, { fetchImpl: big.fetchImpl, lookupHost })
  assert.equal(r.kind, 'bad_response')

  const slow = async (_url, init) => new Promise((_resolve, reject) => { init.signal.addEventListener('abort', () => reject(new Error('aborted'))) })
  r = await fetchText('https://news.google.com/x', { allowedHosts: ['news.google.com'], timeoutMs: 10 }, { fetchImpl: slow, lookupHost })
  assert.equal(r.ok, false)
  assert.equal(r.kind, 'timeout')
})

test('fetchText cancels an oversized streaming body before buffering it all', async () => {
  let cancelled = false
  const body = new ReadableStream({
    pull(controller) { controller.enqueue(new Uint8Array(64)) },
    cancel() { cancelled = true },
  })
  const r = await fetchText('https://news.google.com/x', { allowedHosts: ['news.google.com'], maxChars: 5 }, {
    fetchImpl: async () => new Response(body), lookupHost,
  })
  assert.equal(r.ok, false)
  assert.equal(r.kind, 'bad_response')
  assert.equal(cancelled, true)
})

test('fetchText removes custom headers across origins and rejects malformed redirects', async () => {
  const seen = []
  const fetchImpl = async (url, init) => {
    seen.push({ url, headers: init.headers })
    return seen.length === 1
      ? resp('', { status: 302, headers: { location: 'https://child.example.com/private' } })
      : resp('ok')
  }
  const result = await fetchText('https://example.com/start', {
    allowedHosts: ['example.com'], headers: { authorization: 'Bearer sample' },
  }, { fetchImpl, lookupHost })
  assert.equal(result.ok, true)
  assert.equal(seen[0].headers.authorization, 'Bearer sample')
  assert.equal(seen[1].headers, undefined)

  const malformed = await fetchText('https://example.com/start', { allowedHosts: ['example.com'] }, {
    fetchImpl: async () => resp('', { status: 302, headers: { location: 'https://[broken' } }), lookupHost,
  })
  assert.equal(malformed.ok, false)
  assert.equal(malformed.kind, 'invalid_args')
})

test('fetchText treats caller cancellation as a timeout while the response body is pending', async () => {
  const abort = new AbortController()
  let requestSignal
  let requestStarted
  const started = new Promise(resolve => { requestStarted = resolve })
  const fetchImpl = async (_url, init) => {
    requestSignal = init.signal
    requestStarted()
    return new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(new Error('request aborted')), { once: true })
    })
  }
  const pending = fetchText('https://news.google.com/x', {
    allowedHosts: ['news.google.com'], signal: abort.signal,
  }, { fetchImpl, lookupHost })
  await started
  abort.abort()
  const result = await pending
  assert.equal(requestSignal.aborted, true)
  assert.equal(result.ok, false)
  assert.equal(result.kind, 'timeout')
})

test('fetchText forwards a POST form body, drops it on redirect, and maps 503 to rate_limited', async () => {
  const seen = []
  const fetchImpl = async (url, init) => {
    seen.push({ url: String(url), init })
    return seen.length === 1
      ? resp('', { status: 302, headers: { location: '/next' } })
      : resp('{"ok":true}')
  }
  const r = await fetchText('https://example.com/search', {
    allowedHosts: ['example.com'], method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'q=test&page=1',
  }, { fetchImpl, lookupHost })
  assert.equal(r.ok, true)
  assert.equal(seen[0].init.method, 'POST')
  assert.equal(seen[0].init.body, 'q=test&page=1')
  assert.equal(seen[1].init.method, 'GET')
  assert.equal(seen[1].init.body, undefined)

  const busy = await fetchText('https://example.com/search', { allowedHosts: ['example.com'] }, {
    fetchImpl: async () => resp('busy', { status: 503 }), lookupHost,
  })
  assert.equal(busy.ok, false)
  assert.equal(busy.kind, 'rate_limited')
})

test('parseRssItems and parseAtomEntries decode CDATA/entities, dates and source names', () => {
  const rows = parseRssItems(RSS)
  assert.equal(rows.length, 2)
  assert.equal(rows[0].title, 'T1 & stuff')
  assert.equal(rows[0].link, 'https://example.com/a')
  assert.equal(rows[0].publishedAt, '2026-12-19T00:00:00.000Z')
  assert.ok(rows[0].summary.includes('Hello world'))
  assert.equal(rows[0].sourceName, 'Bloomberg')
  const atom = parseAtomEntries(ATOM)
  assert.equal(atom.length, 1)
  assert.equal(atom[0].title, 'A paper')
  assert.ok(atom[0].link.includes('arxiv.org/abs/1234.5678v1'))
  assert.equal(atom[0].publishedAt, '2026-12-19T10:00:00.000Z')
})

test('Google News + wechat adapters build the RSS query and return normalized items', async () => {
  const { fetchImpl, calls } = mock(() => resp(RSS))
  const adapter = createSourceAdapters({ fetchImpl, lookupHost })
  const res = await adapter(sourceById('googlenews'), { source: 'googlenews', action: 'search', query: 'AI', limit: 1 }, {})
  assert.equal(res.ok, true)
  assert.equal(res.items.length, 1)
  assert.equal(res.items[0].source, 'googlenews')
  assert.ok(calls[0].url.startsWith('https://news.google.com/rss/search?q=AI'))
  assert.ok(calls[0].url.includes('hl=en-US'))

  const w = await adapter(sourceById('wechat'), { source: 'wechat', action: 'search', query: '大模型', limit: 2 }, {})
  assert.equal(w.ok, true)
  assert.ok(calls[1].url.includes('site%3Amp.weixin.qq.com'))
  assert.ok(calls[1].url.includes('hl=zh-CN'))
})

test('Bing News, Hacker News, and arXiv adapters parse their payloads', async () => {
  const bing = mock(() => resp(RSS))
  const b = createSourceAdapters({ fetchImpl: bing.fetchImpl, lookupHost })
  let res = await b(sourceById('bingnews'), { source: 'bingnews', action: 'search', query: 'AI', limit: 5 }, {})
  assert.equal(res.ok, true)
  assert.ok(bing.calls[0].url.includes('www.bing.com/news/search?q=AI'))
  assert.ok(bing.calls[0].url.includes('format=rss'))
  assert.ok(bing.calls[0].url.includes('setlang=en-us'))

  const hn = mock(() => resp(JSON.stringify({ hits: [{ objectID: '1', title: 'HN story', url: null, created_at: '2026-12-19T00:00:00.000Z', author: 'bob', points: 10, num_comments: 2 }] })))
  const h = createSourceAdapters({ fetchImpl: hn.fetchImpl, lookupHost })
  res = await h(sourceById('hackernews'), { source: 'hackernews', action: 'search', query: 'AI', limit: 5 }, {})
  assert.equal(res.ok, true)
  assert.equal(res.items[0].url, 'https://news.ycombinator.com/item?id=1')
  assert.equal(res.items[0].author, 'bob')
  assert.ok(hn.calls[0].url.includes('hn.algolia.com/api/v1/search_by_date'))

  const ax = mock(() => resp(ATOM))
  const a = createSourceAdapters({ fetchImpl: ax.fetchImpl, lookupHost })
  res = await a(sourceById('arxiv'), { source: 'arxiv', action: 'search', query: 'agents', limit: 5 }, {})
  assert.equal(res.ok, true)
  assert.equal(res.items[0].title, 'A paper')
  assert.ok(res.items[0].url.startsWith('https://arxiv.org'))
  assert.ok(ax.calls[0].url.includes('export.arxiv.org/api/query'))
})

test('GitHub adapter sends the token header and maps search repositories to SourceItems', async () => {
  const gh = mock(() => resp(JSON.stringify({ items: [{ full_name: 'alpar/dsh-dti-intel', html_url: 'https://github.com/alpar/dsh-dti-intel', updated_at: '2026-12-19T01:00:00.000Z', description: 'DTi', owner: { login: 'alpar' } }] })))
  const secrets = []
  const a = createSourceAdapters({ fetchImpl: gh.fetchImpl, lookupHost, getSecret: async ref => { secrets.push(ref); return 'tok-123' } })
  const res = await a(sourceById('github'), { source: 'github', action: 'latest', query: 'dti', limit: 1 }, {})
  assert.equal(res.ok, true)
  assert.equal(res.items[0].title, 'alpar/dsh-dti-intel')
  assert.equal(res.items[0].author, 'alpar')
  assert.equal(gh.calls[0].init.headers.authorization, 'Bearer tok-123')
  assert.deepEqual(secrets, ['GITHUB_TOKEN'])
  assert.ok(gh.calls[0].url.includes('api.github.com/search/repositories'))
})

test('removed sources are gone', async () => {
  assert.equal(sourceById('weibo'), undefined)
  assert.equal(sourceById('reddit'), undefined)
  assert.equal(sourceById('websearch'), undefined, 'websearch is a host tool now, not a gateway source')
})

test('bilibili adapter primes buvid3 cookie from homepage, calls search API and parses video items', async () => {
  const calls = []
  const fetchImpl = async (url, init) => {
    calls.push({ url: String(url), init })
    if (String(url) === 'https://www.bilibili.com/') {
      return { ok: true, status: 200, headers: new Headers({ 'set-cookie': 'buvid3=testcookie; Path=/' }), text: async () => '<html>' }
    }
    return resp(JSON.stringify({ code: 0, message: 'OK', data: { result: [{
      bvid: 'BV1xyz', title: '<em class="keyword">AI</em> title', description: 'desc', pubdate: 1700000000, author: 'up',
    }] } }))
  }
  const adapter = createSourceAdapters({ fetchImpl, lookupHost })
  const res = await adapter(sourceById('bilibili'), { source: 'bilibili', action: 'search', query: 'AI', limit: 3 }, {})
  assert.equal(res.ok, true)
  assert.equal(res.items[0].title, 'AI title')
  assert.equal(res.items[0].url, 'https://www.bilibili.com/video/BV1xyz')
  assert.equal(res.items[0].author, 'up')
  assert.equal(res.items[0].publishedAt, new Date(1700000000 * 1000).toISOString())
  assert.ok(calls[1].url.includes('api.bilibili.com/x/web-interface/search/type'))
  assert.ok(String(calls[1].init.headers.cookie).includes('buvid3=testcookie'))
  assert.equal(calls[1].init.headers.referer, 'https://search.bilibili.com/')

  const blocked = createSourceAdapters({ fetchImpl: async url => String(url) === 'https://www.bilibili.com/'
    ? { ok: true, status: 200, headers: new Headers(), text: async () => '' }
    : resp(JSON.stringify({ code: -412, message: 'request was banned' })), lookupHost })
  const bad = await blocked(sourceById('bilibili'), { source: 'bilibili', action: 'search', query: 'AI' }, {})
  assert.equal(bad.ok, false)
  assert.equal(bad.error.kind, 'blocked')
})

test('sogou adapter parses vrwrap results, skips ads, and reports captcha as blocked', async () => {
  const html = '<html><body>'
    + '<div class="vrwrap" id="s1"><h3 class="vr-title"><a href="/link?url=abc">新闻 <em>AI</em></a></h3></div>'
    + '<div class="vrwrap ad_result"><h3 class="vr-title"><a href="https://ad.example/">广告</a></h3></div>'
    + '<div class="vrwrap"><h3 class="vr-title"><a href="https://mp.weixin.qq.com/s/xyz">微信文章</a></h3></div>'
    + '</body></html>'
  const m = mock(() => resp(html))
  const a = createSourceAdapters({ fetchImpl: m.fetchImpl, lookupHost })
  const got = await a(sourceById('sogou'), { source: 'sogou', action: 'search', query: 'AI', limit: 5 }, {})
  assert.equal(got.ok, true)
  assert.equal(got.items.length, 2)
  assert.equal(got.items[0].title, '新闻 AI')
  assert.equal(got.items[0].url, 'https://www.sogou.com/link?url=abc')
  assert.equal(got.items[1].url, 'https://mp.weixin.qq.com/s/xyz')
  assert.ok(m.calls[0].url.includes('sogou.com/web?query=AI'))
  assert.ok(String(m.calls[0].init.headers['user-agent']).includes('Chrome'))
  const cap = createSourceAdapters({ fetchImpl: async () => resp('<html><title>验证码</title></html>'), lookupHost })
  const b = await cap(sourceById('sogou'), { source: 'sogou', action: 'search', query: 'AI' }, {})
  assert.equal(b.ok, false)
  assert.equal(b.error.kind, 'blocked')
})

test('toutiao adapter builds article urls from cr-params and skips video cards', async () => {
  const cp = obj => 'cr-params="' + JSON.stringify(obj).replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '"'
  const html = '<html><body>'
    + '<div ' + cp({ gid: '7720245128112734746', title: '<em>AI</em> 新进展', vendor: 0, cell_type: 'undefined' }) + '></div>'
    + '<div ' + cp({ gid: '148244454', title: 'AI -视频', vendor: 1, cell_type: '26' }) + '></div>'
    + '<div ' + cp({ gid: '7720245128112734746', title: 'duplicate', vendor: 0 }) + '></div>'
    + '</body></html>'
  const m = mock(() => resp(html))
  const a = createSourceAdapters({ fetchImpl: m.fetchImpl, lookupHost })
  const got = await a(sourceById('toutiao'), { source: 'toutiao', action: 'search', query: 'AI', limit: 5 }, {})
  assert.equal(got.ok, true)
  assert.equal(got.items.length, 1)
  assert.equal(got.items[0].title, 'AI 新进展')
  assert.equal(got.items[0].url, 'https://www.toutiao.com/article/7720245128112734746/')
})

test('webfetch adapter fetches a url and returns its title and text; wildcard host allows a public host', async () => {
  const html = '<html><head><title>Example page</title><style>p{}</style></head><body><script>secret()</script><p>Hello <b>world</b></p></body></html>'
  const m = mock(() => resp(html))
  const a = createSourceAdapters({ fetchImpl: m.fetchImpl, lookupHost })
  const got = await a(sourceById('webfetch'), { source: 'webfetch', action: 'fetch', url: 'https://news.example.com/a' }, {})
  assert.equal(got.ok, true)
  assert.equal(got.items[0].title, 'Example page')
  assert.ok(got.items[0].summary.includes('Hello world'))
  assert.equal(got.items[0].summary.includes('secret'), false)
  assert.equal(got.items[0].url, 'https://news.example.com/a')
  assert.equal(hostAllowed('any.example.com', ['*']), true)
  const noUrl = await a(sourceById('webfetch'), { source: 'webfetch', action: 'fetch' }, {})
  assert.equal(noUrl.ok, false)
  assert.equal(noUrl.error.kind, 'invalid_args')
})

test('source prober passes a fetch source probe url to the adapter', async () => {
  const seen = []
  const prober = createSourceProber(async (def, input) => { seen.push({ id: def.id, input }); return { ok: true, items: [{ title: 't', url: 'https://example.com/' }], ms: 1 } })
  const res = await prober(sourceById('webfetch'))
  assert.equal(res.ok, true)
  assert.equal(seen[0].input.action, 'fetch')
  assert.equal(seen[0].input.url, 'https://example.com/')
  await prober(sourceById('sogou'))
  assert.equal(seen[1].input.query, 'AI')
})

test('tender-cn adapter posts the search form and maps notice records to SourceItems', async () => {
  const payload = { code: 200, message: 'success', data: { total: 2, current: 1, pages: 1, records: [
    { title: '<em>数字孪生</em>平台采购公告', publishTime: '2026-12-18', informationTypeText: '采购公告', provinceText: '上海市', cityText: '浦东新区', transactionSourcesPlatformText: '上海公共资源交易平台', url: '/information/deal/html/a/310000/0201/20261218/x.html' },
    { title: '某项目中标结果公告', publishTime: '2026-12-17', informationTypeText: '中标公告', provinceText: '江苏省', cityText: '', transactionSourcesPlatformText: '江苏公共资源交易平台', url: 'https://www.ggzy.gov.cn/information/deal/html/a/320000/0202/y.html' },
  ] } }
  const m = mock(() => resp(JSON.stringify(payload)))
  const a = createSourceAdapters({ fetchImpl: m.fetchImpl, lookupHost })
  const got = await a(sourceById('tender-cn'), { source: 'tender-cn', action: 'search', query: '数字孪生', since: '2026-12-14', until: '2026-12-21', limit: 5 }, {})
  assert.equal(got.ok, true)
  assert.equal(got.items.length, 2)
  assert.equal(got.items[0].title, '数字孪生平台采购公告')
  assert.equal(got.items[0].url, 'https://www.ggzy.gov.cn/information/deal/html/a/310000/0201/20261218/x.html')
  assert.equal(got.items[0].publishedAt, '2026-12-18T00:00:00+08:00')
  assert.ok(got.items[0].summary.includes('采购公告'))
  assert.ok(got.items[0].summary.includes('上海市'))
  assert.equal(got.items[0].source, 'tender-cn')
  assert.equal(got.items[0].tier, 'official')
  assert.equal(got.items[0].noticeType, '采购公告')
  assert.equal(got.items[0].province, '上海市')
  assert.equal(got.items[0].city, '浦东新区')
  assert.equal(got.items[0].platform, '上海公共资源交易平台')
  assert.equal(got.items[1].url, 'https://www.ggzy.gov.cn/information/deal/html/a/320000/0202/y.html')
  assert.equal(m.calls.length, 1)
  assert.equal(m.calls[0].url, 'https://www.ggzy.gov.cn/information/pubTradingInfo/getTradList')
  assert.equal(m.calls[0].init.method, 'POST')
  const body = new URLSearchParams(m.calls[0].init.body)
  assert.equal(body.get('FINDTXT'), '数字孪生')
  assert.equal(body.get('DEAL_TIME'), '06')
  assert.equal(body.get('TIMEBEGIN'), '2026-12-14')
  assert.equal(body.get('TIMEEND'), '2026-12-21')
  assert.equal(body.get('PAGENUMBER'), '1')
  assert.equal(m.calls[0].init.headers['content-type'], 'application/x-www-form-urlencoded')
})

test('tender-cn adapter filters locally without a full range and maps API codes to gateway errors', async () => {
  const payload = { code: 200, message: 'success', data: { records: [
    { title: '旧公告', publishTime: '2026-12-01', informationTypeText: '采购公告', url: '/old.html' },
    { title: '窗口内公告', publishTime: '2026-12-18', informationTypeText: '中标公告', url: '/new.html' },
  ] } }
  const m = mock(() => resp(JSON.stringify(payload)))
  const a = createSourceAdapters({ fetchImpl: m.fetchImpl, lookupHost })
  const got = await a(sourceById('tender-cn'), { source: 'tender-cn', action: 'search', query: '数字孪生', since: '2026-12-14', until: '2026-12-21' }, {})
  assert.equal(got.ok, true)
  assert.equal(got.items.length, 1)
  assert.equal(got.items[0].title, '窗口内公告')
  // With only `since`, the endpoint ignores a half range: ask for its recent window instead.
  await a(sourceById('tender-cn'), { source: 'tender-cn', action: 'search', query: '数字孪生', since: '2026-12-14' }, {})
  const body = new URLSearchParams(m.calls[1].init.body)
  assert.equal(body.get('DEAL_TIME'), '05')
  assert.equal(body.get('TIMEBEGIN'), null)
  // Missing query is rejected before any request.
  const noQuery = await a(sourceById('tender-cn'), { source: 'tender-cn', action: 'search' }, {})
  assert.equal(noQuery.ok, false)
  assert.equal(noQuery.error.kind, 'invalid_args')
  // Rate-limit and captcha responses are not "no results".
  const limited = createSourceAdapters({ fetchImpl: async () => resp(JSON.stringify({ code: 800, message: '操作过于频繁' })), lookupHost })
  let bad = await limited(sourceById('tender-cn'), { source: 'tender-cn', action: 'search', query: '数字孪生' }, {})
  assert.equal(bad.ok, false)
  assert.equal(bad.error.kind, 'rate_limited')
  const captcha = createSourceAdapters({ fetchImpl: async () => resp(JSON.stringify({ code: 829, message: '请完成验证码' })), lookupHost })
  bad = await captcha(sourceById('tender-cn'), { source: 'tender-cn', action: 'search', query: '数字孪生' }, {})
  assert.equal(bad.ok, false)
  assert.equal(bad.error.kind, 'blocked')
})

test('patent adapter queries Google Patents by publication date and maps patent records', async () => {
  const payload = { results: { total_num_results: 1, cluster: [{ result: [{
    id: 'patent/CN123296730A/zh',
    patent: {
      publication_number: 'CN123296730A', publication_date: '2026-12-15', language: 'zh',
      title: '一种多类型矿山的<b>数字孪生</b>统一基座构建方法',
      assignee: '某科技有限公司', inventor: '张三', filing_date: '2025-01-02',
      snippet: '公开了一种<b>数字孪生</b>基座&hellip;',
    },
  }] }] } }
  const m = mock(() => resp(JSON.stringify(payload)))
  const a = createSourceAdapters({ fetchImpl: m.fetchImpl, lookupHost })
  const got = await a(sourceById('patent'), { source: 'patent', action: 'search', query: '数字孪生', since: '2026-12-14', until: '2026-12-21', limit: 5 }, {})
  assert.equal(got.ok, true)
  assert.equal(got.items.length, 1)
  assert.equal(got.items[0].title, '一种多类型矿山的数字孪生统一基座构建方法')
  assert.equal(got.items[0].url, 'https://patents.google.com/patent/CN123296730A/zh')
  assert.equal(got.items[0].publishedAt, '2026-12-15T00:00:00Z')
  assert.equal(got.items[0].author, '某科技有限公司')
  assert.equal(got.items[0].source, 'patent')
  assert.equal(got.items[0].lang, 'zh')
  assert.equal(got.items[0].tier, 'official')
  assert.ok(got.items[0].summary.includes('CN123296730A'))
  assert.ok(got.items[0].summary.includes('申请日 2025-01-02'))
  // The XHR `url` parameter is encoded twice: once for the inner query string
  // and once for the outer query string.
  const callUrl = decodeURIComponent(decodeURIComponent(m.calls[0].url))
  assert.ok(callUrl.startsWith('https://patents.google.com/xhr/query?url='))
  // after/before are exclusive on Google Patents: widen by one day for inclusive bounds.
  assert.ok(callUrl.includes('after=publication:20261213'))
  assert.ok(callUrl.includes('before=publication:20261222'))
  assert.ok(callUrl.includes('q=数字孪生'))
  assert.equal(m.calls[0].init.headers.accept, 'application/json')
})

test('patent adapter maps throttling and bad payloads to gateway errors, and enforces limit', async () => {
  const throttled = createSourceAdapters({ fetchImpl: async () => resp('Sorry...', { status: 503 }), lookupHost })
  let bad = await throttled(sourceById('patent'), { source: 'patent', action: 'search', query: 'digital twin' }, {})
  assert.equal(bad.ok, false)
  assert.equal(bad.error.kind, 'rate_limited')
  const html = createSourceAdapters({ fetchImpl: async () => resp('<html>Sorry...</html>'), lookupHost })
  bad = await html(sourceById('patent'), { source: 'patent', action: 'search', query: 'digital twin' }, {})
  assert.equal(bad.ok, false)
  assert.equal(bad.error.kind, 'bad_response')
  const noQuery = await html(sourceById('patent'), { source: 'patent', action: 'search' }, {})
  assert.equal(noQuery.ok, false)
  assert.equal(noQuery.error.kind, 'invalid_args')
  const many = { results: { cluster: [{ result: Array.from({ length: 4 }, (_, i) => ({ id: 'patent/CN' + i + '/zh', patent: { publication_number: 'CN' + i, publication_date: '2026-12-15', language: 'zh', title: '专利' + i } })) }] } }
  const a = createSourceAdapters({ fetchImpl: async () => resp(JSON.stringify(many)), lookupHost })
  const limited = await a(sourceById('patent'), { source: 'patent', action: 'search', query: '数字孪生', limit: 2 }, {})
  assert.equal(limited.ok, true)
  assert.equal(limited.items.length, 2)
})

test('tender-cn adapter pages through ggzy instead of stopping at the first 20', async () => {
  // One keyword had hundreds of notices upstream while a run reported a couple
  // dozen candidates: the endpoint pages at 20, so a single request was the cap.
  const page1 = Array.from({ length: 20 }, (_, i) => ({ title: '第1页公告' + i, publishTime: '2026-12-18', informationTypeText: '采购公告', url: '/p1-' + i + '.html' }))
  const page2 = Array.from({ length: 20 }, (_, i) => ({ title: '第2页公告' + i, publishTime: '2026-12-18', informationTypeText: '中标公告', url: '/p2-' + i + '.html' }))
  const calls = []
  const a = createSourceAdapters({
    fetchImpl: async (url, init) => {
      const page = new URLSearchParams(String(init.body)).get('PAGENUMBER')
      calls.push(page)
      return resp(JSON.stringify({ code: 200, data: { records: page === '1' ? page1 : page2 } }))
    },
    lookupHost,
  })
  const got = await a(sourceById('tender-cn'), { source: 'tender-cn', action: 'search', query: '数字孪生', limit: 35 }, {})
  assert.equal(got.ok, true)
  assert.equal(got.items.length, 35, 'the caller gets the number it asked for')
  assert.deepEqual(calls, ['1', '2'], 'the adapter walks pages in order')
  assert.equal(new Set(got.items.map(item => item.url)).size, 35, 'no repeated notice across pages')
})

test('patent adapter dedupes and stops when a page adds nothing', async () => {
  // An endpoint that ignores `page` would otherwise return the same rows
  // forever; the crawl must stop on a page with no new ids.
  const same = Array.from({ length: 10 }, (_, i) => ({ id: 'patent/CN' + i + '/zh', patent: { publication_number: 'CN' + i, publication_date: '2026-12-15', language: 'zh', title: '专利' + i } }))
  let requestCount = 0
  const a = createSourceAdapters({
    fetchImpl: async () => { requestCount += 1; return resp(JSON.stringify({ results: { cluster: [{ result: same }] } })) },
    lookupHost,
  })
  const got = await a(sourceById('patent'), { source: 'patent', action: 'search', query: '数字孪生', limit: 30 }, {})
  assert.equal(got.ok, true)
  assert.equal(got.items.length, 10, 'the repeated page contributes nothing new')
  assert.equal(new Set(got.items.map(item => item.url)).size, 10)
  assert.equal(requestCount, 2, 'the second page adds nothing, so the crawl stops there')
})
