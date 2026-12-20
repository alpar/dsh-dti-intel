/**
 * Legacy source_health normalization (Phase 1).
 *
 * Real data is messy: two document shapes, three source-name fields, and a
 * 'partial' status outside the old ok/fail/skip enum. Everything here is pure
 * and total — unknown input maps to a conservative bucket, never a throw.
 */
import { resolveSourceId } from './registry.js'
import type { ObservationErrorKind, ObservationOutcome, SourceErrorKind } from './types.js'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export type SourceHealthShape = 'standalone-sources' | 'candidates-source_health' | 'none'

export interface NormalizedHealthEntry {
  /** Resolved source id, or 'unmapped' when no alias matched. */
  sourceId: string
  rawName: string
  outcome: ObservationOutcome
  errorKind?: ObservationErrorKind
  count: number
  message: string
  rawStatus: string
}

export interface NormalizedSourceHealth {
  shape: SourceHealthShape
  entries: NormalizedHealthEntry[]
}

export interface OutcomeCounts {
  ok: number
  fail: number
  skip: number
  partial: number
}

/** Text -> error kind for legacy failure messages. Order matters. */
export function classifyHealthError(text: unknown): SourceErrorKind {
  const t = String(text ?? '').toLowerCase()
  if (t.trim().length === 0) return 'unknown'
  if (/too many requests|rate[ _-]?limit|\b429\b|限流|频控/.test(t)) return 'rate_limited'
  if (/unauthor|\b401\b|invalid token|bad credentials|令牌|token.{0,12}(invalid|expired|失效)/.test(t)) return 'auth'
  if (/quota|额度|积分|exhaust/.test(t)) return 'quota'
  if (/captcha|验证码|login wall|登录墙|blocked|封禁/.test(t)) return 'blocked'
  if (/timed? ?out|timeout|超时/.test(t)) return 'timeout'
  if (/econn|enotfound|fetch failed|network|网络|socket|eai_again/.test(t)) return 'network'
  if (/parse|invalid json|bad response|解析失败|unexpected token/.test(t)) return 'bad_response'
  if (/api[ _-]?key|missing credential|未配置|no key/.test(t)) return 'config'
  if (/\b404\b|not found|不存在/.test(t)) return 'not_found'
  return 'unknown'
}

export interface StatusNormalization {
  outcome: ObservationOutcome
  errorKind?: ObservationErrorKind
  recognized: boolean
}

/** Map a raw status to the observation outcome. Unknown statuses are conservative fails. */
export function normalizeHealthStatus(rawStatus: unknown, message: string): StatusNormalization {
  const status = typeof rawStatus === 'string' ? rawStatus.trim().toLowerCase() : ''
  switch (status) {
    case 'ok': return { outcome: 'ok', recognized: true }
    case 'skip': return { outcome: 'skip', recognized: true }
    case 'partial': return { outcome: 'partial', errorKind: 'partial', recognized: true }
    case 'fail': return { outcome: 'fail', errorKind: classifyHealthError(message), recognized: true }
    default: return { outcome: 'fail', errorKind: 'unknown', recognized: false }
  }
}

function firstString(record: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim().length > 0) return value.trim()
  }
  return ''
}

function finiteCount(value: unknown): number {
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.floor(n)
}

function messageOf(record: Record<string, unknown>): string {
  const parts: string[] = []
  for (const key of ['error', 'note']) {
    const value = record[key]
    if (typeof value === 'string' && value.trim().length > 0) parts.push(value.trim())
  }
  return parts.join(' — ').slice(0, 400)
}

/**
 * Normalize one candidates document or one standalone source_health.json.
 * Precedence: doc.sources (standalone) first, then doc.source_health
 * (candidates). Never both — reading both would double count.
 */
export function normalizeSourceHealthDocument(doc: unknown): NormalizedSourceHealth {
  const record = isRecord(doc) ? doc : undefined
  let raw: readonly unknown[] | undefined
  let shape: SourceHealthShape = 'none'
  if (record !== undefined && Array.isArray(record.sources)) {
    raw = record.sources
    shape = 'standalone-sources'
  } else if (record !== undefined && Array.isArray(record.source_health)) {
    raw = record.source_health
    shape = 'candidates-source_health'
  }
  if (raw === undefined) return { shape, entries: [] }

  const entries: NormalizedHealthEntry[] = []
  for (const item of raw) {
    if (!isRecord(item)) continue
    const rawName = firstString(item, ['source', 'name', 'channel'])
    const message = messageOf(item)
    const rawStatus = typeof item.status === 'string' ? item.status : ''
    const status = normalizeHealthStatus(rawStatus, message)
    const sourceId = resolveSourceId(rawName) ?? 'unmapped'
    entries.push({
      sourceId,
      rawName,
      outcome: status.outcome,
      ...(status.errorKind === undefined ? {} : { errorKind: status.errorKind }),
      count: finiteCount(item.count),
      message,
      rawStatus,
    })
  }
  return { shape, entries }
}

export function countOutcomes(entries: readonly Pick<NormalizedHealthEntry, 'outcome'>[]): OutcomeCounts {
  const c: OutcomeCounts = { ok: 0, fail: 0, skip: 0, partial: 0 }
  for (const entry of entries) c[entry.outcome] += 1
  return c
}

/** successRate = ok / (ok + fail + partial). skip is excluded; no data -> null. */
export function successRateOf(counts: Pick<OutcomeCounts, 'ok' | 'fail' | 'partial'>): number | null {
  const denom = counts.ok + counts.fail + counts.partial
  if (denom <= 0) return null
  return counts.ok / denom
}
