/**
 * Entry-page fetch for manual channels (the tender URL coverage list).
 *
 * These sites expose no callable search API, so the only honest way to say an
 * entry page "works" is to fetch it and find text. A 200 with an empty body is
 * a failure here, not a pass: a captcha wall or a JS-only shell answers 200 and
 * still gives the collector nothing to read.
 *
 * Most government tender portals publish on plain http, so this path allows
 * http as well as https. The SSRF guard still rejects private addresses.
 */
import type { FetchTextDeps } from './http.js'
import { fetchText } from './http.js'
import { renderPageText } from './entry-render.js'

export type EntryStatus = 'ok' | 'empty' | 'fail'

export interface EntryProbeResult {
  url: string
  status: EntryStatus
  at: string
  httpStatus: number | null
  ms: number
  /** Visible text characters after scripts/styles/tags are stripped. */
  chars: number
  /** Page title when the response carries one. */
  title: string | null
  /** Error class when status is fail (network/blocked/timeout/bad_response). */
  kind: string | null
  detail: string
  /** How many HTTP attempts this verdict took (1 when it worked first time). */
  attempts?: number
  /**
   * How the text was obtained. `http` is a plain fetch; `render` means the page
   * is client-rendered and a headless browser supplied the text.
   */
  mode?: 'http' | 'render'
}

/** Below this the page has no article text worth handing to the collector. */
export const MIN_ENTRY_TEXT_CHARS = 200

/**
 * Fetch budget for one entry page.
 *
 * Government portals answer slowly and drop the first connection often enough
 * that a single attempt reads as "site is down" when it is merely busy, so each
 * page gets a longer timeout and a few backed-off retries.
 */
export const ENTRY_TIMEOUT_MS = 30_000
export const ENTRY_MAX_ATTEMPTS = 4
/** Base delay between attempts; doubles each time (0.8s, 1.6s, 3.2s). */
export const ENTRY_RETRY_BASE_MS = 800

/**
 * Failures worth another attempt.
 *
 * Network blips, timeouts and 5xx/429 responses can clear on their own. A 412
 * anti-bot wall, a certificate error or a 404 will answer the same way every
 * time, so retrying them only makes the check slower without changing the
 * verdict.
 */
export function isRetryableKind(kind: string | null): boolean {
  if (kind === null) return false
  return kind === 'network' || kind === 'timeout' || kind === 'rate_limited' || kind === 'bad_response'
}

const BROWSER_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

/**
 * Anti-bot walls.
 *
 * A WAF page can be long enough to pass a length check while carrying no
 * notice at all ("405 Method Not Allowed … 网站安全防护服务" runs to 200+ chars),
 * so these markers are checked before length decides anything.
 */
const CHALLENGE_PATTERN = /验证码|访问过于频繁|请输入验证码|安全验证|captcha|antispider|Access Denied|请求过于频繁|Method Not Allowed|网站安全防护|安全防护服务|规则ID|intercept|Access blocked/i

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
}

/** Visible text of an HTML page: enough to judge whether there is content. */
export function visibleText(html: string): string {
  return decodeEntities(html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

export function pageTitle(html: string): string | null {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)
  if (m === null) return null
  const title = decodeEntities(m[1]).replace(/\s+/g, ' ').trim()
  return title.length === 0 ? null : title.slice(0, 120)
}

/** Trailing site name most Chinese portals append after a separator. */
function trimSiteSuffix(title: string): string {
  return title
    .replace(/[_\-|｜—–]+\s*[^_\-|｜—–]{0,30}$/u, '')
    .trim() || title
}

export interface EntryProbeDeps extends FetchTextDeps {
  /**
   * Render settings, kept separate from the HTTP deps: both sides have a
   * `timeoutMs`, and sharing the name made the two budgets ambiguous.
   */
  renderEnabled?: boolean
  renderTimeoutMs?: number
  renderModulePaths?: readonly string[]
  /** Per-attempt timeout; defaults to {@link ENTRY_TIMEOUT_MS}. */
  timeoutMs?: number
  /** Total attempts including the first; defaults to {@link ENTRY_MAX_ATTEMPTS}. */
  maxAttempts?: number
  /** Injectable sleep so tests do not wait out the real backoff. */
  sleep?: (ms: number) => Promise<void>
  /** Replace the browser renderer in tests. */
  renderImpl?: (url: string) => Promise<{ ok: boolean; text: string; title?: string | null; reason?: string; message?: string }>
  now?: () => string
}

/**
 * Fetch one entry page and report what actually came back.
 *
 * `ok` requires real text, not merely a 200: an empty or challenge page is
 * reported as such so the console can show which addresses are worth fetching.
 */
export async function probeEntryPage(url: string, deps: EntryProbeDeps = {}): Promise<EntryProbeResult> {
  const started = Date.now()
  const at = (): string => (deps.now === undefined ? new Date().toISOString() : deps.now())
  const target = String(url || '').trim()
  const base = { url: target, chars: 0, title: null as string | null, kind: null as string | null }
  if (!/^https?:\/\/[^\s]+$/.test(target)) {
    return { ...base, status: 'fail', at: at(), httpStatus: null, ms: 0, kind: 'config', detail: '不是合法的 http(s) 地址' }
  }
  const timeoutMs = deps.timeoutMs ?? ENTRY_TIMEOUT_MS
  const maxAttempts = Math.max(1, deps.maxAttempts ?? ENTRY_MAX_ATTEMPTS)
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)))
  let attempts = 0
  let got: Awaited<ReturnType<typeof fetchText>> | undefined
  let lastKind: string | null = null
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    attempts = attempt
    got = await fetchText(target, {
      allowedHosts: ['*'],
      allowHttp: true,
      headers: { 'user-agent': BROWSER_UA, accept: 'text/html,application/xhtml+xml,*/*' },
      timeoutMs,
      maxChars: 3_000_000,
    }, {
      ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
      ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
    })
    if (got.ok) break
    lastKind = got.kind
    if (!isRetryableKind(got.kind) || attempt === maxAttempts) break
    // Back off before the next attempt: the common failure is a portal that
    // dropped the connection, and retrying instantly would just drop it again.
    if (got.kind !== undefined) await sleep(ENTRY_RETRY_BASE_MS * Math.pow(2, attempt - 1))
  }
  const ms = Math.max(0, Date.now() - started)
  if (got === undefined || !got.ok) {
    const kind = lastKind ?? 'unknown'
    const message = got === undefined || got.ok ? '' : got.message
    // A TLS handshake or socket error is often Node's stack refusing what a real
    // browser accepts (legacy renegotiation, older ciphers). One render attempt
    // decides whether the site is reachable at all before calling it failed.
    if (kind === 'network' || kind === 'timeout') {
      const rendered = deps.renderImpl !== undefined
        ? await deps.renderImpl(target)
        : await renderPageText(target, {
            ...(deps.renderEnabled === false ? { enabled: false } : {}),
            ...(deps.renderTimeoutMs === undefined ? {} : { timeoutMs: deps.renderTimeoutMs }),
            ...(deps.renderModulePaths === undefined ? {} : { modulePaths: deps.renderModulePaths }),
          })
      const totalMs = Math.max(0, Date.now() - started)
      const blocked = rendered.ok && CHALLENGE_PATTERN.test(rendered.text.slice(0, 4000))
      if (rendered.ok && !blocked && rendered.text.length >= MIN_ENTRY_TEXT_CHARS) {
        return {
          ...base, status: 'ok', at: at(), httpStatus: null, ms: totalMs,
          chars: rendered.text.length, title: rendered.title ?? null, attempts, mode: 'render',
          detail: 'HTTP 直连失败（' + kind + '），渲染取正文 ' + String(rendered.text.length) + ' 字',
        }
      }
      const why = rendered.ok
        ? (blocked ? '渲染后是拦截页' : '渲染后正文仅 ' + String(rendered.text.length) + ' 字')
        : (rendered.reason === 'unavailable' ? rendered.message : '渲染失败：' + rendered.message)
      return {
        ...base, status: 'fail', at: at(), httpStatus: null, ms: totalMs, kind, attempts,
        detail: kind + ': ' + message + '；' + why + (attempts > 1 ? '（已重试 ' + String(attempts) + ' 次）' : ''),
      }
    }
    return {
      ...base, status: 'fail', at: at(), httpStatus: null, ms, kind, attempts,
      detail: kind + ': ' + message + (attempts > 1 ? '（已重试 ' + String(attempts) + ' 次）' : ''),
    }
  }
  const text = visibleText(got.text)
  const title = pageTitle(got.text)
  if (CHALLENGE_PATTERN.test(got.text.slice(0, 6000))) {
    return { ...base, status: 'fail', at: at(), httpStatus: got.status, ms, chars: text.length, title, kind: 'blocked', attempts, detail: '返回拦截/验证页，没有可读正文' }
  }
  if (text.length < MIN_ENTRY_TEXT_CHARS) {
    // A client-rendered portal returns a 200 with an empty mount point. Render
    // it before calling the page empty, since the text only exists after JS runs.
    const rendered = deps.renderImpl !== undefined
      ? await deps.renderImpl(target)
      : await renderPageText(target, {
          ...(deps.renderEnabled === false ? { enabled: false } : {}),
          ...(deps.renderTimeoutMs === undefined ? {} : { timeoutMs: deps.renderTimeoutMs }),
          ...(deps.renderModulePaths === undefined ? {} : { modulePaths: deps.renderModulePaths }),
        })
    const totalMs = Math.max(0, Date.now() - started)
    // A rendered page can be a WAF block page too: judge the text, not just its size.
    const renderedBlocked = rendered.ok && CHALLENGE_PATTERN.test(rendered.text.slice(0, 4000))
    if (rendered.ok && !renderedBlocked && rendered.text.length >= MIN_ENTRY_TEXT_CHARS) {
      return {
        ...base, status: 'ok', at: at(), httpStatus: got.status, ms: totalMs,
        chars: rendered.text.length, title: rendered.title ?? title, attempts, mode: 'render',
        detail: '渲染取正文 ' + String(rendered.text.length) + ' 字（HTTP 原文仅 ' + String(text.length) + ' 字）',
      }
    }
    // Rendering was possible but gave nothing either: the page is genuinely
    // empty. When Playwright is absent the verdict stays a plain HTTP result and
    // the detail says why, so nobody hunts a phantom bug.
    const why = rendered.ok
      ? (renderedBlocked ? '渲染后仍是拦截页（' + String(rendered.text.length) + ' 字）' : '渲染后正文仅 ' + String(rendered.text.length) + ' 字')
      : (rendered.reason === 'unavailable' ? rendered.message : '渲染失败：' + rendered.message)
    return {
      ...base, status: 'empty', at: at(), httpStatus: got.status, ms: totalMs, chars: text.length, title, kind: 'empty', attempts, mode: 'http',
      detail: 'HTTP ' + String(got.status) + ' 正文 ' + String(text.length) + ' 字，' + why,
    }
  }
  return {
    ...base, status: 'ok', at: at(), httpStatus: got.status, ms, chars: text.length, title, attempts, mode: 'http',
    detail: 'HTTP ' + String(got.status) + ' · 正文 ' + String(text.length) + ' 字' + (attempts > 1 ? '（第 ' + String(attempts) + ' 次尝试）' : ''),
  }
}

/** Readable site name: stored label, else the page title, else the host. */
export function siteNameFor(url: string, title: string | null, storedName?: string): string {
  const stored = typeof storedName === 'string' ? storedName.trim() : ''
  if (stored.length > 0) return stored
  const fromTitle = title === null ? '' : trimSiteSuffix(title)
  if (fromTitle.length > 0) return fromTitle
  try { return new URL(url).host } catch { return url }
}
