/**
 * SSRF-safe HTTP text fetch for source adapters (Phase 3).
 *
 * Every URL (including each redirect target) is validated: https only,
 * hostname inside the source's allowedHosts, and its resolved addresses are
 * public (private / loopback / link-local / CGNAT are refused). Redirects are
 * followed manually for at most 3 hops.
 */
import { lookup as dnsLookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import type { SourceErrorKind } from '../types.js'

export interface FetchTextDeps {
  fetchImpl?: typeof fetch
  lookupHost?: (hostname: string) => Promise<readonly string[]>
  timeoutMs?: number
  maxChars?: number
}

export interface FetchTextOptions {
  allowedHosts: readonly string[]
  headers?: Record<string, string>
  /** Defaults to GET. POST is for JSON search APIs (websearch). */
  method?: 'GET' | 'POST'
  body?: string
  signal?: AbortSignal
  timeoutMs?: number
  maxChars?: number
}

export type FetchTextResult =
  | { ok: true; text: string; status: number; url: string; setCookie?: readonly string[] }
  | { ok: false; kind: SourceErrorKind; message: string }

export function hostAllowed(hostname: string, allowedHosts: readonly string[]): boolean {
  // '*' is the webfetch source's deliberate "any public host" gate; the
  // https-only and DNS/private-address checks in checkHost still apply.
  if (allowedHosts.includes('*')) return true
  const host = hostname.toLowerCase().replace(/\.$/, '')
  for (const a of allowedHosts) {
    const allowed = a.toLowerCase().replace(/\.$/, '')
    if (allowed.length === 0) continue
    if (host === allowed) return true
    if (host.endsWith('.' + allowed)) return true
  }
  return false
}

function isPrivateV4(address: string): boolean {
  const p = address.split('.').map(Number)
  if (p.length !== 4 || p.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return true
  if (p[0] === 10 || p[0] === 127 || p[0] === 0) return true
  if (p[0] === 169 && p[1] === 254) return true
  if (p[0] === 192 && p[1] === 168) return true
  if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true
  if (p[0] === 100 && p[1] >= 64 && p[1] <= 127) return true
  return false
}

export function isPrivateAddress(address: string): boolean {
  const a = address.trim().toLowerCase().replace(/^\[|\]$/g, '')
  if (a.length === 0) return true
  if (a === 'localhost' || a.endsWith('.local') || a.endsWith('.internal')) return true
  if (isIP(a) === 4) return isPrivateV4(a)
  if (isIP(a) === 6) {
    if (a === '::' || a === '::1') return true
    if (a.startsWith('fc') || a.startsWith('fd') || a.startsWith('fe80')) return true
    if (a.startsWith('::ffff:')) return isPrivateV4(a.slice(7))
    return false
  }
  return false
}

async function defaultLookup(hostname: string): Promise<readonly string[]> {
  const rows = await dnsLookup(hostname, { all: true })
  return rows.map(r => r.address)
}

async function checkHost(url: URL, allowedHosts: readonly string[], lookupHost: (h: string) => Promise<readonly string[]>): Promise<{ ok: true } | { ok: false; kind: SourceErrorKind; message: string }> {
  if (url.protocol !== 'https:') return { ok: false, kind: 'blocked', message: 'only https URLs are allowed' }
  if (!hostAllowed(url.hostname, allowedHosts)) return { ok: false, kind: 'blocked', message: 'host not in allowedHosts: ' + url.hostname }
  if (isPrivateAddress(url.hostname)) return { ok: false, kind: 'blocked', message: 'private/loopback host: ' + url.hostname }
  if (isIP(url.hostname) === 0) {
    try {
      const addresses = await lookupHost(url.hostname)
      if (addresses.length === 0) return { ok: false, kind: 'network', message: 'DNS returned no address: ' + url.hostname }
      if (addresses.some(a => isPrivateAddress(a))) return { ok: false, kind: 'blocked', message: 'DNS resolved to a private address: ' + url.hostname }
    } catch {
      return { ok: false, kind: 'network', message: 'DNS lookup failed: ' + url.hostname }
    }
  }
  return { ok: true }
}

export async function fetchText(urlString: string, options: FetchTextOptions, deps: FetchTextDeps = {}): Promise<FetchTextResult> {
  const fetchImpl = deps.fetchImpl ?? fetch
  const lookupHost = deps.lookupHost ?? defaultLookup
  const timeoutMs = options.timeoutMs ?? deps.timeoutMs ?? 10_000
  const maxChars = options.maxChars ?? deps.maxChars ?? 2_000_000
  if (options.signal?.aborted === true) return { ok: false, kind: 'timeout', message: 'request aborted' }

  let current = urlString
  for (let hop = 0; hop <= 3; hop += 1) {
    let url: URL
    try { url = new URL(current) } catch { return { ok: false, kind: 'invalid_args', message: 'invalid URL' } }
    const allowed = await checkHost(url, options.allowedHosts, lookupHost)
    if (!allowed.ok) return allowed

    const controller = new AbortController()
    let timedOut = false
    const timer = setTimeout(() => { timedOut = true; controller.abort() }, timeoutMs)
    const onAbort = (): void => controller.abort()
    options.signal?.addEventListener('abort', onAbort, { once: true })
    let response: Response
    try {
      response = await fetchImpl(url.toString(), {
        method: options.method ?? 'GET',
        redirect: 'manual',
        headers: options.headers,
        ...(options.body === undefined ? {} : { body: options.body }),
        signal: controller.signal,
      })
    } catch (error) {
      clearTimeout(timer)
      options.signal?.removeEventListener('abort', onAbort)
      return { ok: false, kind: timedOut ? 'timeout' : 'network', message: error instanceof Error ? error.message : String(error) }
    }
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', onAbort)

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get('location')
      if (location === null) return { ok: false, kind: 'bad_response', message: 'redirect without location' }
      current = new URL(location, url).toString()
      continue
    }
    if (!response.ok) {
      const kind: SourceErrorKind = response.status === 429 ? 'rate_limited' : response.status === 404 ? 'not_found' : response.status === 401 || response.status === 403 ? 'auth' : 'bad_response'
      return { ok: false, kind, message: 'HTTP ' + String(response.status) }
    }
    let text: string
    try { text = await response.text() } catch (error) { return { ok: false, kind: 'network', message: error instanceof Error ? error.message : String(error) } }
    if (text.length > maxChars) return { ok: false, kind: 'bad_response', message: 'response too large (' + String(text.length) + ' chars)' }
    const hs = response.headers as Headers & { getSetCookie?: () => string[] }
    const setCookie = typeof hs.getSetCookie === 'function' ? hs.getSetCookie() : undefined
    return { ok: true, text, status: response.status, url: current, ...(setCookie === undefined ? {} : { setCookie }) }
  }
  return { ok: false, kind: 'bad_response', message: 'too many redirects' }
}
