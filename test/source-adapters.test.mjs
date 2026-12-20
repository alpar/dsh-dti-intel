import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { fetchText, hostAllowed, isPrivateAddress } from '../lib/automation/sources/adapters/http.js'
import { parseRssItems, parseAtomEntries } from '../lib/automation/sources/adapters/feed.js'
import { createSourceAdapters, hostWebSearchOf } from '../lib/automation/sources/adapters/index.js'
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

test('removed sources are gone; the preset no longer mounts tool-web', async () => {
  assert.equal(sourceById('weibo'), undefined)
  assert.equal(sourceById('reddit'), undefined)

  const here = dirname(fileURLToPath(import.meta.url))
  const patch = readFileSync(join(here, '..', 'preset', 'dsh-dti-intel', 'agent.patch.yml'), 'utf8')
  assert.equal(patch.includes('tool-web'), false, 'collector presets must no longer mount dsh-tool-web')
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

test('websearch prefers the host ctx.web.search result and normalizes its sources', async () => {
  const calls = []
  const hostSearch = async (req, signal) => { calls.push(req); return { sources: [{ url: 'https://a.example/x', title: 'Host hit', snippet: 'hello' }] } }
  const a = createSourceAdapters({ hostSearch })
  const res = await a(sourceById('websearch'), { source: 'websearch', action: 'search', query: 'AI', limit: 3 }, {})
  assert.equal(res.ok, true)
  assert.equal(res.items[0].title, 'Host hit')
  assert.equal(res.items[0].url, 'https://a.example/x')
  assert.equal(res.items[0].summary, 'hello')
  assert.deepEqual(calls[0], { query: 'AI', maxResults: 3 })
})

test('websearch falls back to AnySearch then Tavily over HTTPS POST', async () => {
  const calls = []
  const okFetch = async (url, init) => {
    calls.push({ url: String(url), init })
    return resp(JSON.stringify({ code: 0, data: { results: [{ url: 'https://any.example', title: 'Any hit', snippet: 'as' }] } }))
  }
  const a = createSourceAdapters({ fetchImpl: okFetch, lookupHost, getSecret: async () => 'k' })
  let res = await a(sourceById('websearch'), { source: 'websearch', action: 'search', query: 'AI', limit: 3 }, {})
  assert.equal(res.ok, true)
  assert.equal(res.items[0].title, 'Any hit')
  assert.equal(calls[0].init.method, 'POST')
  assert.equal(calls[0].init.headers.authorization, 'Bearer k')
  assert.ok(calls[0].body === undefined || JSON.parse(calls[0].init.body).query === 'AI')

  const tavilyFetch = async (url) => String(url).includes('anysearch')
    ? resp('{"code":401}', { status: 403 })
    : resp(JSON.stringify({ results: [{ url: 'https://tav.example', title: 'Tav hit', content: 'tc' }] }))
  const b = createSourceAdapters({ fetchImpl: tavilyFetch, lookupHost, getSecret: async () => 'k' })
  res = await b(sourceById('websearch'), { source: 'websearch', action: 'search', query: 'AI', limit: 3 }, {})
  assert.equal(res.ok, true)
  assert.equal(res.items[0].title, 'Tav hit')
  assert.equal(res.items[0].summary, 'tc')
})

test('websearch reports every provider failure when host search is missing and direct APIs fail', async () => {
  const a = createSourceAdapters({ fetchImpl: async () => resp('nope', { status: 403 }), lookupHost, getSecret: async () => 'k' })
  const res = await a(sourceById('websearch'), { source: 'websearch', action: 'search', query: 'AI' }, {})
  assert.equal(res.ok, false)
  assert.match(res.error.message, /anysearch/)
  assert.match(res.error.message, /tavily/)
  const invalid = await a(sourceById('websearch'), { source: 'websearch', action: 'search' }, {})
  assert.equal(invalid.error.kind, 'invalid_args')
})

test('hostWebSearchOf reads ctx.web.search and returns undefined without the service', async () => {
  const web = { search: async (req, signal) => ({ sources: [{ url: 'https://x.example', title: 'x' }] }) }
  const host = hostWebSearchOf({ get: name => name === 'web' ? web : undefined })
  assert.equal(typeof host, 'function')
  const got = await host({ query: 'q', maxResults: 2 })
  assert.equal(got.sources[0].url, 'https://x.example')
  assert.equal(hostWebSearchOf({ get: () => undefined }), undefined)
})
