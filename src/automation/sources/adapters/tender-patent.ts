/**
 * Tender and patent source adapters.
 *
 * `tender-cn` uses the public search endpoint of the national public-resource
 * trading platform (POST form, JSON records). `patent` uses the public Google
 * Patents XHR query (JSON, publication-date filtered). Both are read-only and
 * credential-free. They live apart from the news/social adapters so each file
 * keeps one reason to change.
 */
import type { SourceAdapterResult, SourceCallInput } from '../source-gateway.js'
import type { SourceDef, SourceItem } from '../types.js'
import { fetchText, type FetchTextDeps } from './http.js'

export interface TenderPatentDeps {
  fetchImpl?: typeof fetch
  lookupHost?: FetchTextDeps['lookupHost']
  timeoutMs?: number
  maxChars?: number
}

const BROWSER_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

function fail(kind: NonNullable<SourceAdapterResult['error']>['kind'], message: string): SourceAdapterResult {
  return { ok: false, error: { kind, message } }
}

function objectOf(v: unknown): Record<string, unknown> | undefined {
  return typeof v === 'object' && v !== null && !Array.isArray(v) ? v as Record<string, unknown> : undefined
}

function jsonSafe(text: string): unknown {
  try { return JSON.parse(text) as unknown } catch { return undefined }
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&nbsp;/gi, ' ')
    .replace(/&hellip;/gi, '…')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
}

function htmlToText(html: string): string {
  return decodeHtmlEntities(html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    // Google Patents wraps matched keywords in <b>…</b>. Dropping the tag
    // without a space keeps Chinese titles readable ("数字孪生平台", not
    // "数字孪生 平台").
    .replace(/<\/?(?:b|strong|em|i|mark)\b[^>]*>/gi, '')
    .replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

/** First YYYY-MM-DD of an ISO-ish input, preserving the caller's written day. */
function isoDay(value: unknown): string | undefined {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(String(value ?? '').trim())
  return match === null ? undefined : match[1]
}

/** Day arithmetic on YYYY-MM-DD, returned as YYYYMMDD for Google Patents. */
function shiftedDay(day: string, deltaDays: number): string {
  const at = Date.parse(day + 'T00:00:00Z')
  return new Date(at + deltaDays * 86_400_000).toISOString().slice(0, 10).replace(/-/g, '')
}

/** Date-only sources are compared at day granularity so midnight never drops "today". */
function withinDayWindow(items: SourceItem[], since?: string, until?: string): SourceItem[] {
  const lo = isoDay(since)
  const hi = isoDay(until)
  return items.filter(item => {
    const day = String(item.publishedAt ?? '').slice(0, 10)
    if (day.length === 0) return true
    if (lo !== undefined && day < lo) return false
    if (hi !== undefined && day > hi) return false
    return true
  })
}

function fetchOptions(deps: TenderPatentDeps) {
  return {
    ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
    ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
    ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
    ...(deps.maxChars === undefined ? {} : { maxChars: deps.maxChars }),
  }
}

/**
 * Search public tender / award notices on www.ggzy.gov.cn.
 *
 * The endpoint rejects GET (400) and only applies a time filter when both
 * TIMEBEGIN and TIMEEND are sent. Without a full range we ask for its recent
 * window (DEAL_TIME=05) and filter returned days locally. `DEAL_STAGE` is not
 * set: callers search by keyword and classify notice types from the title /
 * summary (e.g. 采购公告 / 中标公告 / 合同 / 结果公示).
 */
/** Results per page on Google Patents; its `page` parameter starts at 0. */
const PATENT_PAGE_SIZE = 10
/** Upper bound on pages per call: the endpoint 503s on sustained bursts. */
const PATENT_MAX_PAGES = 3

/** Notices per page on the ggzy endpoint; a short page means the last page. */
const TENDER_PAGE_SIZE = 20

export async function fetchTenderCn(def: SourceDef, input: SourceCallInput, deps: TenderPatentDeps): Promise<SourceAdapterResult> {
  const q = String(input.query ?? '').trim()
  if (q.length === 0) return fail('invalid_args', 'tender-cn requires query')
  const form = new URLSearchParams()
  form.set('SOURCE_TYPE', '1')
  const since = isoDay(input.since)
  const until = isoDay(input.until)
  if (since !== undefined && until !== undefined) {
    form.set('DEAL_TIME', '06')
    form.set('TIMEBEGIN', since)
    form.set('TIMEEND', until)
  } else {
    form.set('DEAL_TIME', '05')
  }
  form.set('FINDTXT', q)
  // The endpoint pages at 20 notices. Read page by page until the caller's
  // limit is met or the upstream runs out: one keyword can have hundreds of
  // notices upstream, and stopping at page 1 was the whole reason a weekly run
  // reported a couple dozen candidates for a 600-notice keyword.
  const wanted = Math.max(1, Math.min(input.limit ?? 5, 60))
  const records: unknown[] = []
  const maxPages = Math.ceil(wanted / TENDER_PAGE_SIZE) + 1
  for (let page = 1; page <= maxPages && records.length < wanted; page += 1) {
    form.set('PAGENUMBER', String(page))
    const got = await fetchText('https://www.ggzy.gov.cn/information/pubTradingInfo/getTradList', {
      allowedHosts: def.allowedHosts,
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        'user-agent': BROWSER_UA,
        referer: 'https://www.ggzy.gov.cn/deal/dealList.html',
        origin: 'https://www.ggzy.gov.cn',
      },
      body: form.toString(),
    }, fetchOptions(deps))
    if (!got.ok) return { ok: false, error: { kind: got.kind, message: got.message } }
    const parsed = jsonSafe(got.text) as { code?: unknown; message?: unknown; data?: { records?: unknown } } | undefined
    if (parsed === undefined || typeof parsed !== 'object') return fail('bad_response', 'tender-cn response is not JSON')
    const code = Number(parsed.code)
    if (code === 800) return fail('rate_limited', String(parsed.message ?? 'tender-cn rate limited'))
    if (code === 829) return fail('blocked', 'tender-cn requires captcha verification')
    if (code !== 200) return fail('bad_response', 'tender-cn code ' + String(parsed.code) + ': ' + String(parsed.message ?? ''))
    const pageRecords = parsed.data !== undefined && Array.isArray(parsed.data.records) ? parsed.data.records : []
    // A short page is the last page: stop instead of asking for another one.
    if (pageRecords.length === 0) break
    records.push(...pageRecords)
    if (pageRecords.length < TENDER_PAGE_SIZE) break
  }
  const items: SourceItem[] = []
  for (const raw of records) {
    const rec = objectOf(raw)
    if (rec === undefined) continue
    const title = htmlToText(typeof rec.title === 'string' ? rec.title : '')
    const path = typeof rec.url === 'string' ? rec.url : ''
    if (title.length === 0 || path.length === 0) continue
    let url: string
    try { url = new URL(path, 'https://www.ggzy.gov.cn').toString() } catch { continue }
    const publish = typeof rec.publishTime === 'string' ? rec.publishTime.trim() : ''
    const publishedAt = /^\d{4}-\d{2}-\d{2}$/.test(publish) ? publish + 'T00:00:00+08:00' : undefined
    const typeText = typeof rec.informationTypeText === 'string' ? rec.informationTypeText : ''
    const province = typeof rec.provinceText === 'string' ? rec.provinceText : ''
    const city = typeof rec.cityText === 'string' ? rec.cityText : ''
    const platform = typeof rec.transactionSourcesPlatformText === 'string' ? rec.transactionSourcesPlatformText : ''
    const parts = [typeText, province, city, platform].filter(s => s.length > 0)
    items.push({
      title, url, source: 'tender-cn',
      ...(publishedAt === undefined ? {} : { publishedAt }),
      ...(parts.length > 0 ? { summary: parts.join(' · ') } : {}),
      ...(typeText.length > 0 ? { noticeType: typeText } : {}),
      ...(typeof rec.informationType === 'string' && rec.informationType.length > 0 ? { noticeTypeCode: rec.informationType } : {}),
      ...(province.length > 0 ? { province } : {}),
      ...(city.length > 0 ? { city } : {}),
      ...(platform.length > 0 ? { platform } : {}),
      lang: 'zh', tier: 'official',
    })
  }
  return { ok: true, items: withinDayWindow(items, input.since, input.until).slice(0, wanted) }
}

/**
 * Search Google Patents (covering CNIPA / USPTO / EPO / WIPO publications).
 *
 * `after` / `before` on `publication:` are exclusive; we shift by one day so
 * the caller's `since` / `until` are inclusive. The endpoint throttles bursts
 * with HTTP 503, which fetchText maps to `rate_limited`.
 */
export async function fetchPatent(def: SourceDef, input: SourceCallInput, deps: TenderPatentDeps): Promise<SourceAdapterResult> {
  const q = String(input.query ?? '').trim()
  if (q.length === 0) return fail('invalid_args', 'patent requires query')
  const inner = ['q=' + encodeURIComponent(q)]
  const since = isoDay(input.since)
  const until = isoDay(input.until)
  if (since !== undefined) inner.push('after=publication:' + shiftedDay(since, -1))
  if (until !== undefined) inner.push('before=publication:' + shiftedDay(until, 1))
  // Google Patents pages at 10 per request and reports a five-figure total for
  // a common keyword, so one request left most of the result set unread. Page
  // until the caller's limit is met or a page stops advancing.
  const wanted = Math.max(1, Math.min(input.limit ?? 5, 60))
  const collected: unknown[] = []
  // Track ids across pages: an endpoint that ignores `page` would otherwise
  // return the same rows forever and we would spend the whole call on repeats.
  const seenIds = new Set<string>()
  // Google throttles bursts with HTTP 503, so cap the crawl instead of letting
  // a large limit fan out into many back-to-back requests.
  const maxPages = Math.min(PATENT_MAX_PAGES, Math.ceil(wanted / PATENT_PAGE_SIZE) + 1)
  for (let page = 0; page < maxPages && collected.length < wanted; page += 1) {
    const pageInner = [...inner]
    if (page > 0) pageInner.push('page=' + String(page))
    const url = 'https://patents.google.com/xhr/query?url=' + encodeURIComponent(pageInner.join('&')) + '&exp='
    const got = await fetchText(url, {
      allowedHosts: def.allowedHosts,
      headers: {
        'user-agent': BROWSER_UA,
        accept: 'application/json',
        referer: 'https://patents.google.com/',
      },
    }, fetchOptions(deps))
    if (!got.ok) return { ok: false, error: { kind: got.kind, message: got.message } }
    const parsed = jsonSafe(got.text) as { results?: { cluster?: unknown } } | undefined
    if (parsed === undefined || parsed.results === undefined) return fail('bad_response', 'patent response is not JSON')
    const clusters = Array.isArray(parsed.results.cluster) ? parsed.results.cluster : []
    let added = 0
    for (const rawCluster of clusters) {
      const cluster = objectOf(rawCluster)
      const list = cluster !== undefined && Array.isArray(cluster.result) ? cluster.result : []
      for (const raw of list) {
        const row = objectOf(raw)
        const id = row === undefined ? '' : String(row.id ?? '')
        if (id.length > 0) {
          if (seenIds.has(id)) continue
          seenIds.add(id)
        }
        collected.push(raw)
        added += 1
      }
    }
    // A page that adds nothing means the result set ended: stop asking.
    if (added === 0) break
  }
  const items: SourceItem[] = []
  {
    for (const raw of collected) {
      const row = objectOf(raw)
      const patent = row === undefined ? undefined : objectOf(row.patent)
      if (patent === undefined) continue
      const number = typeof patent.publication_number === 'string' ? patent.publication_number : ''
      const lang = typeof patent.language === 'string' ? patent.language : ''
      const id = typeof row?.id === 'string' ? row.id : (number.length > 0 ? 'patent/' + number + '/' + (lang || 'en') : '')
      if (id.length === 0) continue
      const title = htmlToText(typeof patent.title === 'string' ? patent.title : '')
      if (title.length === 0) continue
      const pubDate = typeof patent.publication_date === 'string' ? patent.publication_date : ''
      const publishedAt = /^\d{4}-\d{2}-\d{2}$/.test(pubDate) ? pubDate + 'T00:00:00Z' : undefined
      const assignee = typeof patent.assignee === 'string' ? patent.assignee.trim() : ''
      const inventor = typeof patent.inventor === 'string' ? patent.inventor.trim() : ''
      const filing = typeof patent.filing_date === 'string' ? patent.filing_date : ''
      const snippet = htmlToText(typeof patent.snippet === 'string' ? patent.snippet : '')
      const meta = [
        number,
        assignee,
        inventor,
        filing.length > 0 ? '申请日 ' + filing : '',
        snippet.slice(0, 200),
      ].filter(s => s.length > 0)
      items.push({
        title,
        url: 'https://patents.google.com/' + id.replace(/^\/+/, ''),
        source: 'patent',
        ...(publishedAt === undefined ? {} : { publishedAt }),
        ...(meta.length > 0 ? { summary: meta.join(' · ') } : {}),
        ...(assignee.length > 0 ? { author: assignee } : {}),
        lang: lang || 'en', tier: 'official',
      })
    }
  }
  const limit = input.limit ?? 5
  return { ok: true, items: withinDayWindow(items, input.since, input.until).slice(0, limit) }
}
