/**
 * Credential tab service: write-only secrets behind the settings page.
 *
 * The settings card cannot call a host tool, so the "credentials" tab talks to
 * these routes instead. A value goes to the host credentials service (the same
 * encrypted record store `dti_secret_set` writes) and never comes back out: a
 * read answers `configured` plus a mask, exactly like `dti_secret_status`.
 *
 * Why a tab instead of environment variables: an anonymous collector shares the
 * 60-requests-per-hour ceiling of the whole egress IP, which is what turned every
 * GitHub call into 403. Encrypted storage keeps the token out of argv, out of
 * logs and out of the workspace.
 */
import { ERROR_CODES } from '../contract.js'
import { PageError } from '../errors.js'
import type { CredentialServiceLike, PageContext, PageHandlers } from './context.js'

/** One credential row the settings page may manage. */
export interface CredentialField {
  /** Host credential reference (`GITHUB_TOKEN`). */
  ref: string
  /** What reads it, so the page can say what breaks without it. */
  purpose: string
  /** true when the feature degrades rather than fails without the key. */
  optional: boolean
  /** Human label for the settings row; the ref stays visible beside it. */
  label: string
  /** Human label for the settings row; the ref stays visible beside it. */
}

/**
 * Every credential this plugin resolves on its own.
 *
 * GITHUB_TOKEN is DTi's own. The three search keys belonged to dsh-free-search;
 * that plugin is being removed after this round, so the Data Sources tab takes
 * over their write path before the old settings UI is gone. Other plugins'
 * secrets (Feishu, MCP, Wind/Fuyao, Magpie) stay out of this list.
 */
export const CREDENTIAL_FIELDS: readonly CredentialField[] = Object.freeze([
  { ref: 'GITHUB_TOKEN', label: 'GitHub access token', purpose: 'runs the GitHub releases collector (5000 req/h instead of 60)', optional: true },
  { ref: 'ANYSEARCH_API_KEY', label: 'AnySearch API key', purpose: 'websearch · AnySearch engine', optional: true },
  { ref: 'TAVILY_API_KEY', label: 'Tavily API key', purpose: 'websearch · Tavily engine', optional: true },
  { ref: 'EXA_API_KEY', label: 'Exa API key', purpose: 'websearch · Exa engine', optional: true },
])

/** The ref the requested row names, or a 400 when the page asked for a stranger. */
function fieldOf(raw: unknown): CredentialField {
  const wanted = String(raw ?? '').trim()
  if (wanted === '') {
    throw new PageError(ERROR_CODES.invalidRequest, 'ref_required', { status: 400, reason: 'ref_required' })
  }
  const found = CREDENTIAL_FIELDS.find(row => row.ref === wanted)
  if (found === undefined) {
    throw new PageError(ERROR_CODES.invalidRequest, 'unknown_credential', { status: 400, reason: 'unknown_credential' })
  }
  return found
}

/**
 * Validate a secret before it is stored.
 *
 * Same bounds as `dti_secret_set` (8-256, no whitespace): a pasted token often
 * carries a trailing newline, and storing that would fail later at request time
 * where the cause is much harder to read.
 */
function valueOf(raw: unknown): string {
  const value = String(raw ?? '').trim()
  if (value.length < 8 || value.length > 256 || /\s/.test(value)) {
    throw new PageError(ERROR_CODES.invalidRequest, 'invalid_secret', { status: 400, reason: 'invalid_secret' })
  }
  return value
}

/** The host credentials service, or a 503 when this profile has none. */
function serviceOf(ctx: PageContext): CredentialServiceLike {
  const service = ctx.getCredentials()
  if (service === undefined) {
    throw new PageError(ERROR_CODES.actionFailed, 'credentials_unavailable', { status: 503, reason: 'credentials_unavailable' })
  }
  return service
}

/** One row as the page renders it: status and mask only, never the value. */
async function rowOf(ctx: PageContext, field: CredentialField): Promise<{
  ref: string; purpose: string; optional: boolean; configured: boolean; writable: boolean; mask: string
}> {
  const service = ctx.getCredentials()
  if (service === undefined) {
    return { ref: field.ref, purpose: field.purpose, optional: field.optional, configured: false, writable: false, mask: '' }
  }
  let info: Record<string, unknown> = {}
  try {
    info = (await service.describe(field.ref) || {}) as Record<string, unknown>
  } catch {
    info = {}
  }
  return {
    ref: field.ref,
    purpose: field.purpose,
    optional: field.optional,
    configured: info.configured === true,
    writable: info.writable !== false,
    mask: String(info.masked ?? info.mask ?? ''),
  }
}

export function createCredentialHandlers(ctx: PageContext): PageHandlers {
  return {
    'credentials.list': async request => {
      const rows = []
      for (const field of CREDENTIAL_FIELDS) rows.push(await rowOf(ctx, field))
      request.json(200, { ok: true, rows })
    },
    'credentials.set': async request => {
      const body = await request.body()
      const field = fieldOf(body.ref)
      const value = valueOf(body.value)
      const service = serviceOf(ctx)
      await service.set(field.ref, value)
      request.json(200, { ok: true, row: await rowOf(ctx, field) })
    },
    'credentials.clear': async request => {
      const body = await request.body()
      const field = fieldOf(body.ref)
      const service = serviceOf(ctx)
      await service.unset(field.ref)
      request.json(200, { ok: true, row: await rowOf(ctx, field) })
    },
  }
}
