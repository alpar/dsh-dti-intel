/**
 * Phase 3 source adapters.
 *
 * First batch: Google News RSS (also backs WeChat via a site: query), Bing News
 * RSS, Hacker News Algolia, arXiv Atom, GitHub Search API.
 * Other sources intentionally return a config error until their adapter lands.
 */
import type { SourceAdapter, SourceAdapterResult, SourceCallInput } from '../source-gateway.js'
import type { SourceDef, SourceItem } from '../types.js'
import { fetchText, type FetchTextDeps } from './http.js'
import { parseAtomEntries, parseRssItems, type ParsedFeedItem } from './feed.js'

export interface AdapterDeps {
  fetchImpl?: typeof fetch
  lookupHost?: FetchTextDeps['lookupHost']
  /** Read one credential value (GITHUB_TOKEN) from the host credential service. */
  getSecret?: (ref: string) => Promise<string>
  timeoutMs?: number
  maxChars?: number
  now?: () => string
}

function fail(kind: NonNullable<SourceAdapterResult['error']>['kind'], message: string): SourceAdapterResult {
  return { ok: false, error: { kind, message: message ?? '' } }
}

function withinWindow(items: SourceItem[], since?: string, until?: string): SourceItem[] {
  const lo = since === undefined ? Number.NEGATIVE_INFINITY : Date.parse(since)
  const hi = until === undefined ? Number.POSITIVE_INFINITY : Date.parse(until)
  if (!Number.isFinite(lo) && !Number.isFinite(hi)) return items
  return items.filter(item => {
    if (item.publishedAt === undefined || item.publishedAt === null) return true
    const t = Date.parse(item.publishedAt)
    if (!Number.isFinite(t)) return true
    return t >= (Number.isFinite(lo) ? lo : Number.NEGATIVE_INFINITY) && t <= (Number.isFinite(hi) ? hi : Number.POSITIVE_INFINITY)
  })
}

function feedToItems(rows: ParsedFeedItem[], source: string, lang?: string): SourceItem[] {
  return rows.map(row => ({
    title: row.title,
    url: row.link,
    source,
    ...(row.publishedAt === undefined ? {} : { publishedAt: row.publishedAt }),
    ...(row.summary === undefined ? {} : { summary: row.summary }),
    ...(lang === undefined ? {} : { lang }),
  }))
}

function googleNewsUrl(q: string): string {
  const zh = /[\u4e00-\u9fff]/.test(q)
  return 'https://news.google.com/rss/search?q=' + encodeURIComponent(q)
    + (zh ? '&hl=zh-CN&gl=CN&ceid=CN:zh-Hans' : '&hl=en-US&gl=US&ceid=US:en')
}

function jsonSafe(text: string): unknown {
  try { return JSON.parse(text) as unknown } catch { return undefined }
}

function objectOf(v: unknown): Record<string, unknown> | undefined {
  return typeof v === 'object' && v !== null && !Array.isArray(v) ? v as Record<string, unknown> : undefined
}

async function fetchRss(def: SourceDef, url: string, input: SourceCallInput, deps: AdapterDeps, source: string, lang?: string): Promise<SourceAdapterResult> {
  const got = await fetchText(url, { allowedHosts: def.allowedHosts, signal: undefined }, {
    ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
    ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
    ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
    ...(deps.maxChars === undefined ? {} : { maxChars: deps.maxChars }),
  })
  if (!got.ok) return { ok: false, error: { kind: got.kind, message: got.message } }
  let items = feedToItems(parseRssItems(got.text), source, lang)
  items = withinWindow(items, input.since, input.until)
  const limit = input.limit ?? 5
  return { ok: true, items: items.slice(0, limit), ms: 0 }
}

export function createSourceAdapters(deps: AdapterDeps = {}): SourceAdapter {
  const startedAt = (): number => Date.now()
  return async (def, input, _context) => {
    const t0 = startedAt()
    const limit = input.limit ?? 5
    const finish = (result: SourceAdapterResult): SourceAdapterResult => ({ ...result, ms: Math.max(0, Date.now() - t0) })

    try {
      if (def.id === 'googlenews') {
        const q = String(input.query ?? '').trim()
        if (q.length === 0) return fail('invalid_args', 'googlenews requires query')
        return finish(await fetchRss(def, googleNewsUrl(q), input, deps, 'googlenews', /[\u4e00-\u9fff]/.test(q) ? 'zh' : 'en'))
      }
      if (def.id === 'wechat') {
        const q = String(input.query ?? '').trim()
        if (q.length === 0) return fail('invalid_args', 'wechat requires query')
        return finish(await fetchRss(def, googleNewsUrl('site:mp.weixin.qq.com ' + q), input, deps, 'wechat', 'zh'))
      }
      if (def.id === 'bingnews') {
        const q = String(input.query ?? '').trim()
        if (q.length === 0) return fail('invalid_args', 'bingnews requires query')
        const url = 'https://www.bing.com/news/search?q=' + encodeURIComponent(q) + '&format=rss&setlang=en-us&cc=US'
        return finish(await fetchRss(def, url, input, deps, 'bingnews', 'en'))
      }
      if (def.id === 'hackernews') {
        const q = String(input.query ?? '').trim()
        const url = 'https://hn.algolia.com/api/v1/search_by_date?query=' + encodeURIComponent(q)
          + '&tags=story&hitsPerPage=' + String(limit)
        const got = await fetchText(url, { allowedHosts: def.allowedHosts }, {
          ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
          ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
          ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
        })
        if (!got.ok) return finish({ ok: false, error: { kind: got.kind, message: got.message } })
        const parsed = jsonSafe(got.text) as { hits?: unknown } | undefined
        if (parsed === undefined || !Array.isArray(parsed.hits)) return fail('bad_response', 'Hacker News response is not JSON')
        const items: SourceItem[] = []
        for (const raw of parsed.hits) {
          const hit = objectOf(raw)
          if (hit === undefined || typeof hit.title !== 'string') continue
          const objectID = hit.objectID === undefined ? '' : String(hit.objectID)
          const url = typeof hit.url === 'string' && hit.url.length > 0 ? hit.url : 'https://news.ycombinator.com/item?id=' + objectID
          items.push({
            title: hit.title, url, source: 'hackernews',
            ...(typeof hit.created_at === 'string' ? { publishedAt: hit.created_at } : {}),
            ...(typeof hit.author === 'string' ? { author: hit.author } : {}),
            summary: 'HN ' + String(hit.points ?? 0) + ' points · ' + String(hit.num_comments ?? 0) + ' comments',
            lang: 'en', tier: 'community',
          })
        }
        const filtered = withinWindow(items, input.since, input.until).slice(0, limit)
        return finish({ ok: true, items: filtered, ms: 0 })
      }
      if (def.id === 'arxiv') {
        const q = String(input.query ?? '').trim()
        const search = q.length === 0 ? 'all:*' : 'all:' + q
        const url = 'https://export.arxiv.org/api/query?search_query=' + encodeURIComponent(search)
          + '&start=0&max_results=' + String(limit) + '&sortBy=submittedDate&sortOrder=descending'
        const got = await fetchText(url, { allowedHosts: def.allowedHosts }, {
          ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
          ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
          ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
        })
        if (!got.ok) return finish({ ok: false, error: { kind: got.kind, message: got.message } })
        let items = feedToItems(parseAtomEntries(got.text), 'arxiv', 'en')
          .map(item => ({ ...item, url: item.url.replace(/^http:/, 'https:') }))
        items = withinWindow(items, input.since, input.until).slice(0, limit)
        return finish({ ok: true, items, ms: 0 })
      }
      if (def.id === 'github') {
        const q = String(input.query ?? '').trim()
        if (q.length === 0) return fail('invalid_args', 'github requires query')
        const url = 'https://api.github.com/search/repositories?q=' + encodeURIComponent(q)
          + '&sort=updated&order=desc&per_page=' + String(limit)
        let token = ''
        try { token = String((await deps.getSecret?.('GITHUB_TOKEN')) ?? '') } catch { token = '' }
        const headers: Record<string, string> = {
          accept: 'application/vnd.github+json',
          'x-github-api-version': '2022-11-28',
          'user-agent': 'dti-intel-source-gateway',
          ...(token.length > 0 ? { authorization: 'Bearer ' + token } : {}),
        }
        const got = await fetchText(url, { allowedHosts: def.allowedHosts, headers }, {
          ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
          ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
        })
        if (!got.ok) return finish({ ok: false, error: { kind: got.kind, message: got.message } })
        const parsed = jsonSafe(got.text) as { items?: unknown } | undefined
        if (parsed === undefined || !Array.isArray(parsed.items)) return fail('bad_response', 'GitHub response is not JSON')
        const items: SourceItem[] = []
        for (const raw of parsed.items) {
          const repo = objectOf(raw)
          if (repo === undefined || typeof repo.full_name !== 'string') continue
          items.push({
            title: repo.full_name, url: typeof repo.html_url === 'string' ? repo.html_url : 'https://github.com/' + repo.full_name,
            source: 'github',
            ...(typeof repo.updated_at === 'string' ? { publishedAt: repo.updated_at } : {}),
            ...(typeof repo.description === 'string' ? { summary: repo.description } : {}),
            ...(typeof (objectOf(repo.owner)?.login) === 'string' ? { author: String(objectOf(repo.owner)?.login) } : {}),
            tier: 'community', lang: 'en',
          })
        }
        return finish({ ok: true, items: withinWindow(items, input.since, input.until).slice(0, limit), ms: 0 })
      }
      return fail('config', 'adapter not implemented for source: ' + def.id)
    } catch (error) {
      return fail('unknown', error instanceof Error ? error.message : String(error))
    }
  }
}
