/**
 * Derived report fields: title, item count and card summary.
 *
 * Reading and parsing the whole body is the expensive part of listing reports,
 * so the three derivations live here next to the cache that avoids repeating
 * them. Pure functions over text, so they stay testable without a host.
 */
import { readFileSync } from 'node:fs'
import { TITLE_EMOJI, reportHeading, reportKindOf } from '../../automation/reports/report-contract.js'

/**
 * Title from the report's opening heading, falling back to the file name.
 *
 * The emoji that opens a document title ("📰 行业情报 …") is decoration, not
 * part of the title: strip it so a page <title>, a card header and a list row all
 * show the same words whether the writer put it first or last. The heading rule
 * itself lives in the report contract — the Feishu card reads the same text,
 * only without stripping the emoji — so the two surfaces cannot disagree about
 * what the report is called. `levels: 'any'` keeps the board's older tolerance
 * for a report that only ever carried a `###` opening line.
 */
export function reportTitle(text: unknown, fallback: string): string {
  const heading = reportHeading(text, { levels: 'any' })
  if (heading === undefined) return fallback
  const trimmed = TITLE_EMOJI.reduce((acc, emoji) => acc.split(emoji).join(''), heading.text)
  return trimmed.replace(/\s+/g, ' ').trim() || fallback
}

/**
 * Item count from the "共 N 条" summary line. Monitor reports use numbered
 * `### 1. 名称` entries and need not carry that phrase, so fall back to the
 * numbered entry headings; 0 when neither signal exists.
 */
export function reportItemCount(text: unknown): number {
  const value = String(text || '')
  const match = /共\s*(\d+)\s*条/.exec(value)
  if (match) return Number(match[1])
  return value.match(/^###\s+\d+[.、]\s+/gm)?.length ?? 0
}

/**
 * Category id for the card icon/chip. Inferred from the file name so a renamed
 * or hand-added report still lands in a sane bucket; unknown stays generic.
 */
export function reportCategory(file: unknown): string {
  const name = String(file || '').toLowerCase()
  // The contract owns the four report kinds; monitor/pictorial stay here as
  // page-only display categories. `newspaper` and `pictorial` are both task
  // categories and layout selectors: the newspaper template names its report
  // *-newspaper.md, the pictorial family (bedtime stories and other picture
  // cards) carries the pictorial slug or a story/画报 word in its name.
  if (/monitor|监控|核验/.test(name)) return 'monitor'
  if (/newspaper|报纸/.test(name)) return 'newspaper'
  if (/pictorial|画报|bedtime|story|睡前|故事/.test(name)) return 'pictorial'
  return reportKindOf(file)
}

/**
 * Card digest, 150–200 characters: enough to read as a summary instead of a
 * teaser. Prefers the report's 当日要点 bullets, joined at sentence boundary;
 * falls back to the first body paragraphs. Skips headings, quotes, tables and
 * metadata lines such as "来源 / 链接 / 共 N 条". No raw markdown survives.
 */
export function reportSummary(text: unknown, limit = 190): string {
  const lines = String(text || '').split('\n')
  const tidy = (line: unknown): string => String(line)
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const eligible = (line: unknown): boolean => {
    const raw = String(line || '').trim()
    if (!raw || raw.startsWith('#') || raw.startsWith('>') || raw.startsWith('|')) return false
    const clean = tidy(raw).replace(/^[-*•]\s*/, '')
    if (/^(共\s*\d+\s*条|生成时间|数据来源|日期[:：]|今日五条主线)/.test(clean)) return false
    if (/^(来源|链接|共)\s*[:：]/.test(clean)) return false
    if (/^[-*]{2,}$/.test(clean)) return false
    return clean.length >= 12
  }
  const proseOf = (line: unknown): string => tidy(line).replace(/^[-*•]\s*/, '')
  const cut = (parts: string[]): string => {
    const joined = parts.join(' ')
    if (joined.length <= limit) return joined
    const head = joined.slice(0, limit)
    const stop = Math.max(head.lastIndexOf('。'), head.lastIndexOf('；'), head.lastIndexOf('，'))
    return (stop >= limit * 0.6 ? head.slice(0, stop + 1) : head) + '…'
  }
  // The report's own conclusion opens the document, before the first item
  // heading. Prefer it: the first item's prose is not a summary of the report.
  const firstItemAt = lines.findIndex(line => /^###\s/.test(String(line).trim()))
  const leadEnd = firstItemAt < 0 ? lines.length : firstItemAt
  for (const line of lines.slice(0, leadEnd)) {
    const raw = String(line).trim()
    if (!raw.startsWith('>')) continue
    const body = raw.replace(/^>\s*/, '')
    // Skip the data/coverage line; the lead is the prose one.
    if (/^(共\s*\d+|数据源|\d{4}-\d{2})/.test(body) || /共\s*\d+\s*(条|个主题)/.test(body)) continue
    // A pictorial signs off with an illustration credit ("插画：DSH 画报组 · 日期")
    // or still carries a `插画位：…` placeholder. Both are production notes, not
    // the report's conclusion — reading one as the lead hid the story itself.
    if (/^(?:插画师|插画位|插画|插图|画师|图片|配图)\s*[:：]/.test(body)) continue
    const clean = tidy(body)
    if (clean.length >= 12) return cut([clean])
  }
  const highlightsAt = lines.findIndex(line => /^#{2,3}\s*当日要点/.test(String(line).trim()))
  if (highlightsAt >= 0) {
    const parts: string[] = []
    for (const line of lines.slice(highlightsAt + 1)) {
      if (/^#{2,3}\s/.test(String(line).trim())) break
      if (!eligible(line)) continue
      parts.push(proseOf(line))
      if (parts.join(' ').length >= 150) break
    }
    if (parts.length > 0) return cut(parts)
  }
  const parts: string[] = []
  for (const line of lines) {
    if (!eligible(line)) continue
    parts.push(proseOf(line))
    if (parts.join(' ').length >= 150) break
  }
  return cut(parts)
}

/**
 * Derived fields are expensive (the whole body is read and parsed), and this
 * list runs on every board and reports request. Cache them against the file's
 * mtime and size, which is exactly the signal that the content changed.
 */
interface ReportDerived {
  title: string
  items: number
  summary: string
}
const DERIVED_CACHE = new Map<string, { mtimeMs: number; size: number; value: ReportDerived }>()

export function derivedFor(full: string, _name: string, period: string, mtimeMs: number, size: number): ReportDerived | undefined {
  const key = full
  const hit = DERIVED_CACHE.get(key)
  if (hit !== undefined && hit.mtimeMs === mtimeMs && hit.size === size) return hit.value
  let text = ''
  try {
    text = readFileSync(full, 'utf8')
  } catch {
    return undefined
  }
  const value: ReportDerived = {
    title: reportTitle(text, period),
    items: reportItemCount(text),
    summary: reportSummary(text),
  }
  // Bound the cache: a long-lived process must not grow it without limit.
  if (DERIVED_CACHE.size > 2_000) DERIVED_CACHE.clear()
  DERIVED_CACHE.set(key, { mtimeMs, size, value })
  return value
}
