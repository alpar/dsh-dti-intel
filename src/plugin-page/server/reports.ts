/**
 * Report tab data: dated report listing, markdown reading and rendering,
 * digest, and operation-log parsing.
 *
 * Pure functions over the file system, so the page contract can be tested
 * without a running host.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import {
  EMOJI_CLASS,
  reportPeriodToken,
} from '../../automation/reports/report-contract.js'
import { reportTitle, reportSummary, reportCategory, derivedFor } from './report-derived.js'
import { renderNewspaperHtml } from './report-newspaper.js'
import { renderPictorialHtml } from './report-pictorial.js'
import { renderMonitorHtml } from './report-monitor.js'
import { monitorShaped } from './report-monitor-parse.js'
export { reportIssueNo } from './report-issue.js'
export type { IssueRow } from './report-issue.js'
// Re-exported so the server barrel keeps its existing surface.
export { reportTitle, reportItemCount, reportSummary, reportCategory } from './report-derived.js'

// Daily (YYYY-MM-DD-*), weekly (YYYY-Www-*) and monthly (YYYY-MM-*) reports.
// The capture is the display key; each kind keeps its own date grammar.
const REPORT_PATTERN = /^(\d{4}-\d{2}-\d{2}|\d{4}-W\d{2}|\d{4}-\d{2})-.+\.md$/
const REPORT_KEY = /^(\d{4}-\d{2}-\d{2}|\d{4}-W\d{2}|\d{4}-\d{2})/

/**
 * The period token a report filename declares, or undefined for a backup.
 *
 * The grammar lives in the report contract: the Feishu card derives its
 * fallback title from the same token, so a filename rule change is one edit.
 */
export function reportPeriodOf(name: string): string | undefined {
  return reportPeriodToken(name)
}

export interface ReportRow {
  date: string
  key: string
  file: string
  title: string
  items: number
  bytes: number
  createdAt: string
  category: string
  summary: string
  /**
   * Workspace that holds this report's body, for an index row read from the
   * storage domain. Absent on a row derived from a live scan, where the caller
   * already knows the root it scanned.
   */
  workspacePath?: string
}

export interface ReportDigestItem {
  title: string
  source: string
  /** The item's own one-line impact, when the report carries one. */
  impact?: string
  /** A caveat/scope note for the item. */
  note?: string
  /** Event date shown with the source. */
  date?: string
  /** One-step evidence grade: 一手 / 二手 / 聚合 / 转述. */
  grade?: string
  /** The item's body text without its heading, for card rendering. */
  text?: string
}

export interface ReportDigest {
  title: string
  summary: string
  items: ReportDigestItem[]
  /** Meta line under the title (period, count, sources). */
  meta?: string
  /** Report kind label for the card subtitle. */
  kind?: string
}

export interface ReportHtmlInput {
  title?: unknown
  markdown?: unknown
  date?: unknown
  kind?: unknown
  /** `pictorial` selects the picture-card layout; every other value gets the front page. */
  category?: unknown
  /** Issue number for the edition line, counted by the caller from the index. */
  issue?: unknown
  /** Kept for callers that still pass a category; the report generator always uses the front page. */
  layout?: unknown
}

/**
 * Calendar position of a report key as epoch ms, so daily, weekly and monthly
 * keys sort on one axis. Daily uses its date, weekly its ISO week start,
 * monthly the first of the month. Invalid keys sort to the bottom.
 */
export function reportSortKey(key: unknown): number {
  const text = String(key || '')
  // Match the leading period token; a report key carries a trailing slug.
  let match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text)
  if (match) return Date.UTC(+match[1], +match[2] - 1, +match[3])
  match = /^(\d{4})-W(\d{2})/.exec(text)
  if (match) {
    const jan4 = Date.UTC(+match[1], 0, 4)
    const weekMs = 7 * 86400000
    return jan4 + (+match[2] - 1) * weekMs - ((new Date(jan4).getUTCDay() + 6) % 7) * 86400000
  }
  match = /^(\d{4})-(\d{2})(?:-|$)/.exec(text)
  if (match) return Date.UTC(+match[1], +match[2] - 1, 1)
  return -Infinity
}

/** Newest first. Only files that look like a dated report are listed. */
export function listReports(reportRoot: string): ReportRow[] {
  if (!existsSync(reportRoot)) return []
  const rows: ReportRow[] = []
  for (const name of readdirSync(reportRoot)) {
    const period = reportPeriodOf(name)
    if (period === undefined) continue
    const full = join(reportRoot, name)
    let info
    try {
      info = statSync(full)
    } catch {
      continue
    }
    const derived = derivedFor(full, name, period, info.mtimeMs, info.size)
    if (derived === undefined) continue
    rows.push({
      date: period,
      // Full stem is the stable detail key: `2026-W02-research-brief` and
      // `2026-12-deepdive` cannot be opened by their period prefix alone.
      key: name.replace(/\.md$/, ''),
      file: name,
      title: derived.title,
      items: derived.items,
      bytes: info.size,
      createdAt: info.mtime.toISOString(),
      category: reportCategory(name),
      summary: derived.summary,
    })
  }
  return rows.sort((a, b) => {
    // Newest first by actual generation time: this is the same stamp the card
    // shows as a relative time, so the list reads strictly in time order. The
    // filename period is only a tiebreaker — a weekly or monthly brief carries
    // an old period even when it was produced minutes ago.
    const byCreated = Date.parse(b.createdAt) - Date.parse(a.createdAt)
    if (Number.isFinite(byCreated) && byCreated !== 0) return byCreated
    const byPeriod = reportSortKey(b.key) - reportSortKey(a.key)
    if (Number.isFinite(byPeriod) && byPeriod !== 0) return byPeriod
    return a.key < b.key ? 1 : a.key > b.key ? -1 : 0
  })
}

/** The period token of a report key: a date, an ISO week, or a month. */
export function reportPeriod(key: unknown): string {
  const s = String(key || '')
  let m = /^(\d{4}-\d{2}-\d{2})/.exec(s)
  if (m) return m[1]
  m = /^(\d{4}-W\d{2})/.exec(s)
  if (m) return m[1]
  m = /^(\d{4}-\d{2})(?:-|$)/.exec(s)
  if (m) return m[1]
  return ''
}

/**
 * Full markdown for one report. Accepts the stable stem key from listReports
 * (`2026-W02-research-brief`) and the legacy date prefix (`2026-12-03`), so old
 * deep links keep working while weekly/monthly reports become openable.
 */
export function resolveReportPath(reportRoot: string, date: unknown): string | undefined {
  const requested = String(date || '')
  if (!/^[0-9A-Za-z-]+$/.test(requested)) return undefined
  // The exact stem works for any naming shape, including period-last files.
  const exact = join(reportRoot, requested + '.md')
  if (existsSync(exact)) return exact
  if (!REPORT_KEY.test(requested) && !REPORT_PATTERN.test(requested + '-x.md')) return undefined
  try {
    const match = readdirSync(reportRoot)
      .filter(name => name.startsWith(requested + '-') && name.endsWith('.md'))
      .sort()[0]
    if (match) return join(reportRoot, match)
  } catch { /* missing/unreadable directory reads as no report */ }
  return undefined
}

export function readReport(reportRoot: string, date: unknown): string | undefined {
  const file = resolveReportPath(reportRoot, date)
  return file ? readFileSync(file, 'utf8') : undefined
}

/**
 * The report HTML generator. A pictorial report (the picture-card family, e.g.
 * the bedtime story) opens as the long three-band card; a monitor report opens
 * as the DTi 监控报告 watch-list layout; every other report opens as a
 * newspaper front page. `layout` is accepted only so older callers keep
 * compiling; it no longer changes the output.
 *
 * The category travels from the file-name inference, so a monitor report whose
 * name drifted still opens as the watch list: the parsed body, not the name,
 * decides the fallback. Newspaper stays explicit — that class owns the
 * front-page contract and never re-routes.
 */
export function renderReportHtml(input: ReportHtmlInput = {}): string {
  const category = String(input.category ?? '')
  if (category === 'pictorial') return renderPictorialHtml(input)
  if (category === 'monitor') return renderMonitorHtml(input)
  if (category !== 'newspaper' && monitorShaped(input.markdown)) return renderMonitorHtml(input)
  return renderNewspaperHtml(input)
}

/**
 * One scan over an item's block yields everything a consumer needs. Before this
 * helper the digest walked the same block three times (source, quotes, date) and
 * a change to the citation format broke one walk while the others kept working —
 * which is exactly how the Feishu source field silently went empty.
 */
interface ParsedItemBlock {
  title: string
  source: string
  impact: string
  note: string
  date: string
  grade: string
  text: string
}

const INLINE_CITE = /\[\(?([^\]]+)\]\(([^)]+)\)/
const CITE_TAIL = /[（(]\s*\[[^\]]+\]\([^)]+\)\s*[，,]\s*(\d{4}-\d{2}-\d{2})\s*(?:[，,]\s*([^）)]+))?[）)]/
const HEADING_EMOJI = new RegExp(EMOJI_CLASS, 'gu')

function parseItemBlock(lines: string[], headingIndex: number): ParsedItemBlock {
  const heading = /^###\s+(.*)$/.exec(lines[headingIndex].trim())
  const title = (heading ? heading[1] : '')
    .replace(/^[0-9]+[.、)]\s*/, '')
    .replace(HEADING_EMOJI, '')
    .trim()
  const block: ParsedItemBlock = { title, source: '', impact: '', note: '', date: '', grade: '', text: '' }
  const body: string[] = []
  for (let j = headingIndex + 1; j < lines.length; j += 1) {
    const raw = lines[j]
    const line = raw.trim()
    if (/^###\s/.test(line)) break
    body.push(raw)
    const quote = /^>\s*(.+)$/.exec(line)
    if (quote) {
      const content = quote[1].trim()
      if (!block.impact && /^影响[:：]/.test(content)) block.impact = content.replace(/^影响[:：]\s*/, '')
      else if (!block.note && /^旁注[:：]/.test(content)) block.note = content.replace(/^旁注[:：]\s*/, '')
    }
    if (!block.source) {
      const inline = INLINE_CITE.exec(line)
      if (inline) block.source = inline[1].trim()
      else if (/来源/.test(line)) {
        const clean = line.replace(/[*>#]/g, '')
        const idx = clean.indexOf('来源')
        block.source = clean.slice(idx + 2).replace(/^[:：]\s*/, '').split('·')[0].trim()
      }
    }
    if (!block.date) {
      const tail = CITE_TAIL.exec(line)
      if (tail) {
        block.date = tail[1]
        block.grade = (tail[2] || '').trim()
      }
    }
  }
  block.text = body.join('\n').trim()
  return block
}

/** Parse a report markdown into a Feishu digest: summary plus top item titles. */
export function reportDigest(text: unknown): ReportDigest {
  const md = String(text || '')
  const title = reportTitle(md, '')
  const summary = reportSummary(md, 120)
  const lines = md.split('\n')
  const items: ReportDigestItem[] = []
  // The meta line is the quote right under the title that carries the period,
  // count and source list; the lead quote is the conclusion.
  const meta = lines.find(line => /^>\s*/.test(line) && /(共\s*\d+\s*(条|个主题)|数据源)/.test(line))
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^###\s+/.test(lines[i].trim())) continue
    const block = parseItemBlock(lines, i)
    items.push({
      title: block.title,
      source: block.source,
      ...(block.impact ? { impact: block.impact } : {}),
      ...(block.note ? { note: block.note } : {}),
      ...(block.date ? { date: block.date } : {}),
      ...(block.grade ? { grade: block.grade } : {}),
      ...(block.text ? { text: block.text } : {}),
    })
    if (items.length >= 8) break
  }
  return { title, summary, items, ...(meta ? { meta: meta.replace(/^>\s*/, '').trim() } : {}) }
}
