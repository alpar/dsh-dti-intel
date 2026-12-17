/**
 * Report acceptance gate. Pure functions, no DSH imports.
 *
 * The split this module encodes: anything the plugin can *observe* is enforced
 * here, and only the rest is left to the template. A template sentence is a
 * request; a gate is a fact. Counts, required sections, forbidden markup and
 * source links are all observable in the produced file, so they must not be
 * trusted to the prompt.
 */

import {
  DAILY_MAX_ITEMS,
  DAILY_MIN_ITEMS,
  EMOJI_CLASS,
  REPORT_CATEGORIES,
  hasLeadPrefix,
} from './report-contract.js'
import type { ReportCategory } from './report-contract.js'

/**
 * The gate reads the shared contract; these aliases keep the historical export
 * names so callers and tests do not have to change.
 */
export { DAILY_MIN_ITEMS, DAILY_MAX_ITEMS }

export const DAILY_CATEGORIES: readonly ReportCategory[] = REPORT_CATEGORIES

/**
 * A daily report must span at least this many categories to stay broad. The
 * taxonomy is multi-domain, so requiring every category every day would be
 * unrealistic; a minimum spread keeps the report from collapsing into one beat.
 */
export const MIN_DAILY_CATEGORIES = 3

interface MarkupRule {
  name: string
  test: (text: string) => boolean
  reason: string
}

/** A markdown table or a horizontal rule means the writer used the wrong shape. */
const FORBIDDEN_MARKUP: readonly MarkupRule[] = [
  { name: 'table', test: text => /^\s*\|.*\|\s*$/m.test(text), reason: '报告不得使用表格' },
  { name: 'rule', test: text => /^\s*---+\s*$/m.test(text.replace(/^---[\s\S]*?---/, '')), reason: '报告不得使用 --- 分隔线' },
]

/**
 * A trailing category emoji ("### 1. 标题 🏭") is the natural writing habit and
 * the renderer normalises it, but the md should be right on its own: catching it
 * here means the writer learns the rule instead of relying on the fallback.
 */
function trailingEmojiHeadings(text: string): string[] {
  const re = new RegExp('^#{2,4}\\s+\\d+[.、]\\s+.*\\s+' + EMOJI_CLASS + '+\\s*$', 'u')
  return text.split('\n').filter(line => re.test(line)).map(line => line.trim().slice(0, 80))
}

/** A lead prefix ("核心判断：") is no longer part of the format; it is stripped. */
function leadPrefixedQuotes(text: string): string[] {
  return text.split('\n')
    .filter(line => hasLeadPrefix(line))
    .map(line => line.trim().slice(0, 80))
}

export interface ReportFailure {
  code: string
  detail: string
  samples?: string[]
}

export interface ReportVerdict {
  ok: boolean
  entries: number
  categories: string[]
  failures: ReportFailure[]
  warnings: string[]
}

export interface ReportGateOptions {
  min?: unknown
  max?: unknown
  /** Report kind: `daily` enforces the news-list bounds; others do not. */
  kind?: unknown
  /** Category set to check against; defaults to the digital-twin taxonomy. */
  categories?: readonly ReportCategory[]
}

export interface NumberedEntryBlock {
  heading: string
  text: string
}

/**
 * Numbered headings are the structured report shape used by the DTI templates:
 * `### 12. title` followed by source and link bullets. Return each entry block
 * so the gate can validate the block as a unit instead of mistaking every
 * `- **来源：**` line for an unsourced bullet.
 */
function numberedEntryBlocks(markdown: unknown): NumberedEntryBlock[] {
  const lines = String(markdown || '').split('\n')
  const entries: NumberedEntryBlock[] = []
  for (let index = 0; index < lines.length; index += 1) {
    if (!/^#{2,4}\s+\d+[.、]\s+/.test(lines[index])) continue
    let end = lines.length
    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      if (/^#{2,4}\s+\d+[.、]\s+/.test(lines[cursor])) { end = cursor; break }
      if (/^##\s+/.test(lines[cursor])) { end = cursor; break }
    }
    entries.push({ heading: lines[index].replace(/^#+\s*/, '').slice(0, 80), text: lines.slice(index, end).join('\n') })
    index = end - 1
  }
  return entries
}

/** Count entries: numbered headings first, then inline-linked bullets. */
export function countEntries(markdown: unknown): number {
  const text = String(markdown || '')
  const structured = numberedEntryBlocks(text)
  if (structured.length > 0) return structured.length
  let count = 0
  for (const line of text.split('\n')) {
    if (/^\s*(?:[-*+]|\d+\.)\s+/.test(line) && /\[[^\]]+\]\(https?:\/\/[^)]+\)/.test(line)) count += 1
  }
  return count
}

/** Entries that carry no dated source link cannot be verified later. */
export function entriesMissingSource(markdown: unknown): string[] {
  const text = String(markdown || '')
  const structured = numberedEntryBlocks(text)
  if (structured.length > 0) {
    return structured
      .filter(entry => !/\[[^\]]+\]\(https?:\/\/[^)]+\)/.test(entry.text))
      .map(entry => entry.heading)
  }
  const missing: string[] = []
  for (const line of text.split('\n')) {
    if (!/^\s*(?:[-*+]|\d+\.)\s+/.test(line)) continue
    if (!/\[[^\]]+\]\(https?:\/\/[^)]+\)/.test(line)) missing.push(line.trim().slice(0, 80))
  }
  return missing
}

/**
 * Strip only Markdown structure that can precede a category marker: heading
 * hashes, list bullets and their ordinal. A category mentioned later in prose
 * is deliberately not reachable after this step.
 */
function structuralLineStart(line: string): string {
  let content = line.replace(/^\uFEFF/, '').trimStart().replace(/^#{1,6}\s+/, '')
  for (let pass = 0; pass < 2; pass += 1) {
    const next = content.replace(/^(?:[-*+]\s+|\d+[.、)]\s*)/, '')
    if (next === content) break
    content = next
  }
  return content
}

/** Which of the given categories actually appear at a structural line start. */
export function categoriesPresent(markdown: unknown, categories: readonly ReportCategory[] = DAILY_CATEGORIES): string[] {
  const text = String(markdown || '')
  const starts = text.split(/\r?\n/).map(structuralLineStart).filter(line => line.length > 0)
  const present = new Set<string>()
  for (const line of starts) {
    for (const cat of categories) {
      if (present.has(cat.key)) continue
      const rest = line.slice(cat.label.length)
      const byEmoji = line.startsWith(cat.emoji)
      const byLabel = line.startsWith(cat.label)
        && (rest.length === 0 || /^[\s:：·—–\-|｜/、（(]/.test(rest))
      if (byEmoji || byLabel) present.add(cat.key)
    }
  }
  return categories.filter(cat => present.has(cat.key)).map(cat => cat.key)
}

/**
 * Run every observable check. Returns a verdict the page and the pipeline both
 * read, so "the report passed" means one thing everywhere.
 */
export function checkDailyReport(markdown: unknown, options: ReportGateOptions = {}): ReportVerdict {
  const min = Number(options.min) || DAILY_MIN_ITEMS
  const max = Number(options.max) || DAILY_MAX_ITEMS
  const text = String(markdown || '')
  const failures: ReportFailure[] = []
  const warnings: string[] = []

  // A research or monthly brief carries a handful of topics, not a news list, so
  // the daily entry bounds and the four-category rule do not apply to it. The
  // shape check (sections, citations, markup) still does.
  const kind = String(options.kind || 'daily')
  const isTopicReport = kind !== 'daily'

  const entries = countEntries(text)
  if (!isTopicReport) {
    if (entries < min) failures.push({ code: 'too_few_entries', detail: `条目 ${entries} 少于 ${min}` })
    if (entries > max) failures.push({ code: 'too_many_entries', detail: `条目 ${entries} 多于 ${max}` })
  }

  const missing = entriesMissingSource(text)
  if (missing.length > 0) failures.push({ code: 'missing_source', detail: `${missing.length} 条缺来源链接`, samples: missing.slice(0, 3) })

  const present = categoriesPresent(text, options.categories && options.categories.length ? options.categories : DAILY_CATEGORIES)
  if (!isTopicReport && present.length < MIN_DAILY_CATEGORIES) {
    failures.push({
      code: 'missing_category',
      detail: `分类覆盖不足：仅 ${present.length} 类，至少 ${MIN_DAILY_CATEGORIES} 类`,
    })
  }

  for (const rule of FORBIDDEN_MARKUP) {
    if (rule.test(text)) failures.push({ code: 'forbidden_markup', detail: rule.reason })
  }

  // Layout rules the renderer would silently repair: report them as warnings so
  // the writer fixes the md, without rejecting an otherwise valid report.
  const trailing = trailingEmojiHeadings(text)
  if (trailing.length > 0) {
    warnings.push(`${trailing.length} 个条目的 emoji 在标题末尾，应放在序号之后`)
  }
  const prefixed = leadPrefixedQuotes(text)
  if (prefixed.length > 0) {
    warnings.push(`${prefixed.length} 处引用仍带「判断」前缀，应直接写结论正文`)
  }

  return {
    ok: failures.length === 0,
    entries,
    categories: present,
    failures,
    warnings,
  }
}
