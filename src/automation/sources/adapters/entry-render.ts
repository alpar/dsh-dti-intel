/**
 * Optional headless-browser rendering for entry pages.
 *
 * Some government portals are Vue single-page apps: the server returns a mount
 * point and the browser builds the text. A plain HTTP fetch of those sites is
 * always empty, so the check tries a real browser once and only then decides the
 * page has no content.
 *
 * Playwright is NOT a dependency of this plugin: a host that has never installed
 * it must still load and run. It is discovered at runtime, and when it is absent
 * the caller falls back to HTTP-only and says so. Nothing here throws on a
 * missing module.
 */
import { access, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

export type RenderOutcome =
  | { ok: true; text: string; title: string | null; ms: number }
  | { ok: false; reason: 'unavailable' | 'timeout' | 'error'; message: string; ms: number }

export interface RenderDeps {
  /** Extra module paths to try, highest priority first. */
  modulePaths?: readonly string[]
  timeoutMs?: number
  /** Rendering is skipped entirely when false; used by tests. */
  enabled?: boolean
}

/** How long a page gets to load before the render is abandoned. */
export const RENDER_TIMEOUT_MS = 30_000
/** Extra wait after load, so a client-rendered list has time to appear. */
export const RENDER_SETTLE_MS = 2_500

const BROWSER_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

/** Where a globally installed Playwright usually lives. */
function defaultModulePaths(): string[] {
  const paths: string[] = []
  const env = process.env.DTI_PLAYWRIGHT_PATH
  if (typeof env === 'string' && env.length > 0) paths.push(env)
  // npm prefix -g, common on macOS/Linux setups.
  const home = process.env.HOME
  if (typeof home === 'string') {
    paths.push(join(home, '.openclaw', 'tools', 'node-v22.22.0', 'lib', 'node_modules', 'playwright'))
    paths.push(join(home, '.npm-global', 'lib', 'node_modules', 'playwright'))
    paths.push(join(home, '.local', 'lib', 'node_modules', 'playwright'))
    paths.push(join(home, 'Library', 'pnpm', 'global', '5', 'node_modules', 'playwright'))
  }
  for (const prefix of ['/opt/homebrew/lib/node_modules', '/usr/local/lib/node_modules', '/usr/lib/node_modules']) {
    paths.push(join(prefix, 'playwright'))
  }
  return paths
}

async function exists(path: string): Promise<boolean> {
  try { await access(path); return true } catch { return false }
}

type PlaywrightModule = {
  chromium?: { launch(options?: Record<string, unknown>): Promise<BrowserLike> }
}
type BrowserLike = { newPage(): Promise<PageLike>; close(): Promise<void> }
type PageLike = {
  goto(url: string, options?: Record<string, unknown>): Promise<unknown>
  waitForTimeout(ms: number): Promise<void>
  evaluate<T>(fn: () => T): Promise<T>
  title(): Promise<string>
}

let cachedModule: PlaywrightModule | null | undefined

/**
 * Load Playwright from the first location that has it.
 *
 * The result is cached, including the negative answer: a host without
 * Playwright should not pay a filesystem scan on every page check.
 */
export async function loadPlaywright(deps: RenderDeps = {}): Promise<PlaywrightModule | null> {
  if (cachedModule !== undefined) return cachedModule
  const candidates = [...(deps.modulePaths ?? []), ...defaultModulePaths()]
  for (const path of candidates) {
    try {
      // A directory path needs its package entry resolved explicitly.
      const entry = join(path, 'index.mjs')
      const target = (await exists(entry)) ? pathToFileURL(entry).href : pathToFileURL(join(path, 'index.js')).href
      if (!(await exists(entry)) && !(await exists(join(path, 'index.js')))) continue
      const mod = (await import(target)) as PlaywrightModule
      if (typeof mod.chromium?.launch === 'function') {
        cachedModule = mod
        return mod
      }
    } catch { /* try the next location */ }
  }
  // A project-local install resolves through normal node resolution.
  try {
    const require = createRequire(join(dirname(new URL(import.meta.url).pathname), 'noop.js'))
    const mod = require('playwright') as PlaywrightModule
    if (typeof mod.chromium?.launch === 'function') { cachedModule = mod; return mod }
  } catch { /* not installed locally */ }
  cachedModule = null
  return null
}

/** Test seam: forget what was discovered. */
export function resetRendererCache(): void {
  cachedModule = undefined
}

/**
 * Render one URL and return the visible text.
 *
 * `unavailable` means Playwright is not installed — the caller should keep the
 * HTTP-only verdict rather than report a failure. `timeout` and `error` are real
 * failures worth reporting as such.
 */
export async function renderPageText(url: string, deps: RenderDeps = {}): Promise<RenderOutcome> {
  if (deps.enabled === false) return { ok: false, reason: 'unavailable', message: '渲染已禁用', ms: 0 }
  const started = Date.now()
  const mod = await loadPlaywright(deps)
  if (mod === null || mod.chromium === undefined) {
    return { ok: false, reason: 'unavailable', message: '未安装 Playwright，仅用 HTTP 抓取', ms: Math.max(0, Date.now() - started) }
  }
  let browser: BrowserLike | undefined
  try {
    browser = await mod.chromium.launch({ headless: true })
    const page = await browser.newPage()
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: deps.timeoutMs ?? RENDER_TIMEOUT_MS })
    // Client-rendered lists appear after load, so give them a moment.
    await page.waitForTimeout(RENDER_SETTLE_MS)
    const text = await page.evaluate(() => (document.body ? document.body.innerText.replace(/\s+/g, ' ').trim() : ''))
    let title: string | null = null
    try { title = await page.title() } catch { title = null }
    return { ok: true, text, title, ms: Math.max(0, Date.now() - started) }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const timeout = /Timeout|timeout/i.test(message)
    return { ok: false, reason: timeout ? 'timeout' : 'error', message: message.slice(0, 200), ms: Math.max(0, Date.now() - started) }
  } finally {
    if (browser !== undefined) { try { await browser.close() } catch { /* ignore close errors */ } }
  }
}

/** Kept for symmetry with the HTTP path; the user agent a render presents. */
export const RENDER_USER_AGENT = BROWSER_UA

/** Read a Playwright version string when the package is present, else null. */
export async function playwrightVersion(deps: RenderDeps = {}): Promise<string | null> {
  const mod = await loadPlaywright(deps)
  if (mod === null) return null
  const candidates = [...(deps.modulePaths ?? []), ...defaultModulePaths()]
  for (const path of candidates) {
    try {
      const raw = await readFile(join(path, 'package.json'), 'utf8')
      const parsed = JSON.parse(raw) as { version?: unknown }
      if (typeof parsed.version === 'string') return parsed.version
    } catch { /* keep looking */ }
  }
  return 'unknown'
}
