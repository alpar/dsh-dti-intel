/**
 * One-shot settings heal for the `webfetch` source grants.
 *
 * The verifier-only default shipped by early registry revisions cut collectors
 * off from the only raw-fetch channel the gateway offers: a stored row kept
 * `roles: ['dti-verifier']`, so `dti-collector-cn/en` calls answered
 * `role_not_granted` while the host web_fetch tool's backend answered 404 for
 * several sites (patents.google.com, toutiao, 36kr) and the session sandbox has
 * no network egress. This heal unions the retrieval roles into the stored grant
 * through the plugin's own migration path — never a terminal edit of
 * `~/.dsh/storages/*.json` — and bumps the settings revision so cached
 * gateway state re-reads.
 *
 * Idempotent by inspection: an already-granted or missing row is a no-op.
 */
import { copyFileSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { isRecord } from '../../shared/guards.js'
import { storagesDir } from './json-domain.js'

/** Roles that must be able to call the webfetch source. Mirrors registry RETRIEVAL_ROLES. */
export const WEBFETCH_RETRIEVAL_ROLES: readonly string[] = [
  'dti-collector-cn',
  'dti-collector-en',
  'dti-verifier',
]

export interface WebfetchGrantHealResult {
  changed: boolean
  /** Roles added to the stored grant (empty when nothing changed). */
  added: string[]
  /** `absent` (fresh install or no stored row), `already_granted` or `done`. */
  reason: 'absent' | 'already_granted' | 'done'
}

function stamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-')
}

/**
 * 把存量 webfetch 授权补齐到检索角色。只补缺口（并集），不收回任何已授权
 * 角色；写前留备份、原子替换，与 builtin-id 迁移同一套安全写法。
 */
export function healWebfetchGrantInFile(file: string, at: string = new Date().toISOString()): WebfetchGrantHealResult {
  const result: WebfetchGrantHealResult = { changed: false, added: [], reason: 'absent' }
  let doc: unknown
  try {
    doc = JSON.parse(readFileSync(file, 'utf8')) as unknown
  } catch {
    return result
  }
  if (!isRecord(doc) || !isRecord(doc.tables)) return result
  const settings = doc.tables.source_settings
  if (!isRecord(settings) || !isRecord(settings.webfetch)) return result
  const row = settings.webfetch
  const roles = Array.isArray(row.roles) ? row.roles.filter((r): r is string => typeof r === 'string') : []
  if (roles.length === 0) return result
  const missing = WEBFETCH_RETRIEVAL_ROLES.filter(role => !roles.includes(role))
  if (missing.length === 0) {
    result.reason = 'already_granted'
    return result
  }
  row.roles = [...roles, ...missing]
  row.updatedAt = at
  // Cached gateway state keys off the revision; bump it so the next
  // dti_source_state shows the healed grant instead of a stale snapshot.
  const meta = isRecord(doc.tables.source_meta) ? doc.tables.source_meta.main : undefined
  if (isRecord(meta) && typeof meta.revision === 'number' && Number.isFinite(meta.revision)) {
    meta.revision = meta.revision + 1
  }
  result.changed = true
  result.added = missing
  result.reason = 'done'
  const backup = file + '.bak-webfetch-grant-' + stamp()
  copyFileSync(file, backup)
  const tmp = file + '.tmp'
  writeFileSync(tmp, JSON.stringify(doc, null, 2), 'utf8')
  renameSync(tmp, file)
  return result
}

export function healWebfetchGrant(domainName: string, dir: string = storagesDir()): WebfetchGrantHealResult {
  return healWebfetchGrantInFile(join(dir, domainName + '.json'))
}
