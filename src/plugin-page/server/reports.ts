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
  REPORT_CATEGORIES,
  SECONDARY_PREFIXES,
  TITLE_EMOJI,
  hasLeadPrefix,
  isSectionLabel,
  reportKindOf,
  reportPeriodToken,
  splitSectionPrefix,
  stripLeadPrefix,
} from '../../automation/lib/report-contract.js'
import { reportTitle, reportItemCount, reportSummary, reportCategory, derivedFor } from './report-derived.js'
import { renderNewspaperHtml } from './report-newspaper.js'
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

/**
 * Reports across every workspace that owns some.
 *
 * Runs write into their own workspace, so there is no single directory that
 * holds them all. Duplicates (a copy left behind by an older build) resolve to
 * the newest file for a given key, which is the one the run actually produced.
 * @param roots - workspace roots to scan; missing or unreadable ones are skipped.
 * @returns every report, newest first.
 */
export function listReportsAcross(roots: readonly string[]): ReportRow[] {
  const byKey = new Map<string, ReportRow>()
  for (const root of roots) {
    if (!root) continue
    for (const row of listReports(root)) {
      const previous = byKey.get(row.key)
      if (previous === undefined) { byKey.set(row.key, row); continue }
      if (Date.parse(row.createdAt) > Date.parse(previous.createdAt)) byKey.set(row.key, row)
    }
  }
  return [...byKey.values()].sort((a, b) => {
    const byCreated = Date.parse(b.createdAt) - Date.parse(a.createdAt)
    if (Number.isFinite(byCreated) && byCreated !== 0) return byCreated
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

function escapeHtml(text: unknown): string {
  return String(text || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** Inline markdown (bold, code, links) on an already-escaped line. */
function inlineMd(text: unknown): string {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (whole, label, href) =>
      '<a href="' + href.replace(/"/g, '&quot;') + '" target="_blank" rel="noreferrer">' + label + '</a>')
}

/**
 * Classify a blockquote so the stylesheet can keep the hierarchy honest:
 * a whole-report conclusion leads, an impact/note is secondary, and a data line
 * is meta. Everything shares one element, so the visual weight must come from
 * here.
 */
/**
 * Strip a leading role label such as "核心判断：" / "结论先行：". The block's
 * position already says what it is, so the label is redundant chrome.
 */
function stripLeadLabel(text: string): string {
  return stripLeadPrefix(text)
}

function quoteKind(text: string, beforeFirstItem: boolean, inTopicLead = false): string {
  const body = text.trim()
  // Only the report-level lead earns the card. A per-topic "结论先行" is the
  // topic's own first paragraph, so it renders as ordinary prose instead of a
  // second highlighted block competing with the lead.
  // Prefixes are optional: writers drop "核心判断：" / "结论先行：" in the md,
  // so a bare lead sentence must still be recognised by its position.
  if (/^(今日判断|核心判断)[:：]/.test(body)) return 'lead'
  if (/^(结论先行|一句话结论)[:：]/.test(body)) return 'topic-lead'
  for (const [prefix, kind] of Object.entries(SECONDARY_PREFIXES)) {
    if (new RegExp('^' + prefix + '[:：]').test(body)) return kind
  }
  if (/^数据(?:说明)?[:：]/.test(body) || /数据源[:：]/.test(body) || /共\s*\d+\s*(条|个主题)/.test(body)) return 'meta'
  // A leading date/count line ("2026-W49 · 共 5 个主题 · 覆盖 …") is meta too,
  // even without the word 数据源.
  if (/^\d{4}-\d{2}(?:-\d{2})?\b/.test(body) && /[·|]/.test(body)) return 'meta'
  // A bare quote directly under a topic heading is that topic's main line: the
  // contract wants it as plain prose, so the renderer repairs the shape instead
  // of demoting the report's core statement to a grey quote.
  if (inTopicLead) return 'topic-lead'
  // The md no longer carries a prefix, so position decides: a quote that opens
  // the report, before any item heading, is that report's own conclusion.
  if (beforeFirstItem) return 'lead'
  return 'quote'
}

/**
 * Writers are told to put the category emoji before the title text, but a
 * trailing emoji is the natural habit and it silently changes the look. Fix the
 * position at render time so a mis-written heading cannot regress the layout.
 */
/**
 * A document title's emoji belongs at the front ("📰 行业情报 …"), the same rule
 * entries follow. A trailing one is the natural habit, so move it instead of
 * rejecting the report.
 */
function normaliseTitleEmoji(text: string): string {
  let out = text.trim()
  for (const emoji of TITLE_EMOJI) {
    if (out.startsWith(emoji)) return out
    if (out.endsWith(emoji)) {
      out = (emoji + ' ' + out.slice(0, -emoji.length).trim()).trim()
      return out
    }
  }
  return out
}

function normaliseHeading(text: string): string {
  const m = new RegExp('^(\\d+)\\.\\s+(.*?)\\s+(' + EMOJI_CLASS + '+)\\s*$', 'u').exec(text)
  if (!m) return text
  return m[1] + '. ' + m[3] + ' ' + m[2].trim()
}

/** Minimal markdown → HTML for the report subset (headings, quote, list, links). */
export function markdownToHtml(markdown: unknown): string {
  const lines = String(markdown || '').split('\n')
  const out: string[] = []
  let listOpen = false
  // True from an item heading until its first h4: every paragraph in that span
  // belongs to the item's main content, so all of them indent and size up.
  let inItemLead = false
  let seenItemHeading = false
  // Content under an h4 (事件链 / 影响判断 / 反例 / 观察指标) is nested one
  // level deeper than the item's own title and lead, so it is wrapped in a
  // section container instead of being indented line by line.
  let sectionOpen = false
  const closeList = (): void => { if (listOpen) { out.push('</ul>'); listOpen = false } }
  const closeSection = (): void => { if (sectionOpen) { out.push('</div>'); sectionOpen = false } }
  const openSection = (): void => { if (!sectionOpen) { out.push('<div class="item-section">'); sectionOpen = true } }
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '')
    if (!line.trim()) { closeList(); continue }
    const m = /^(#{1,4})\s+(.*)$/.exec(line)
    if (m) {
      closeList()
      const lvl = m[1].length
      // Any heading closes the previous section; a label h4 opens a new one.
      closeSection()
      if (lvl === 3) { inItemLead = true; seenItemHeading = true }
      else if (lvl === 4) {
        // A label h4 (事件链 / 影响判断 / …) is a section marker. Any other h4
        // (趋势1、转折点2、上期 T1…) carries the item's own title weight, so the
        // prose under it reads as main content instead of sinking into a
        // small-type section block.
        if (isSectionLabel(m[2])) { inItemLead = false; openSection() }
        else { inItemLead = true }
      }
      else { inItemLead = false }
      const headingText = lvl <= 2 ? normaliseTitleEmoji(m[2]) : normaliseHeading(m[2])
      out.push('<h' + lvl + '>' + inlineMd(headingText) + '</h' + lvl + '>')
      continue
    }
    if (/^>\s?/.test(line)) {
      closeList()
      const body = line.replace(/^>\s?/, '')
      const kind = quoteKind(body, !seenItemHeading, inItemLead && seenItemHeading)
      const shown = kind === 'lead' || kind === 'topic-lead' ? stripLeadLabel(body) : body
      // A topic's own conclusion is prose, not a callout: same element as an
      // item paragraph so it inherits the item-body size.
      if (kind === 'topic-lead') {
        out.push('<p class="item-body">' + inlineMd(shown) + '</p>')
        continue
      }
      // The item's main line ("影响：…") is prose too: indented, larger than the
      // section text, and never wrapped in a quote box. Only 旁注 stays a quote.
      if (kind === 'impact') {
        out.push('<p class="item-body">' + inlineMd(shown.replace(/^影响[:：]\s*/, '')) + '</p>')
        continue
      }
      out.push('<blockquote class="q-' + kind + '">' + inlineMd(shown) + '</blockquote>')
      continue
    }
    if (/^[-*]\s+/.test(line)) {
      if (sectionOpen) { /* stays inside the current section */ }
      const item = line.replace(/^[-*]\s+/, '').trim()
      // A bullet whose body is empty or a lone dash is generation noise, not content.
      if (!item || /^[-—–]+$/.test(item)) continue
      if (!listOpen) { out.push('<ul>'); listOpen = true }
      out.push('<li>' + inlineMd(item) + '</li>'); continue
    }
    if (/^-{3,}$/.test(line)) { closeList(); out.push('<hr>'); continue }
    closeList()
    // A paragraph that opens with a section label plus a colon (「影响判断
    // （推断，置信度 medium）：…」) earns the section ladder even though the
    // writer never emitted a real h4: the prefix becomes the quiet label, the
    // rest becomes the section's first paragraph.
    const section = splitSectionPrefix(line)
    if (section) {
      inItemLead = false
      closeSection()
      openSection()
      out.push('<h4>' + inlineMd(section.label) + '</h4>')
      if (section.rest) out.push('<p>' + inlineMd(section.rest) + '</p>')
      continue
    }
    // Every paragraph that belongs to the item (not to an h4 section) is the
    // item's own prose: same indent and size, however many paragraphs it has.
    out.push('<p' + (inItemLead ? ' class="item-body"' : '') + '>' + inlineMd(line) + '</p>')
  }
  closeList()
  closeSection()
  return out.join('\n')
}

/**
 * Report stylesheet. Token names, the type scale and the muted greys mirror
 * answer-me-with-html so a DTI report and an am page read as one product:
 * label 11 / small 12 / text 13 / body 14 / heading 15 / title 24, ink-1..3
 * for emphasis levels, and one accent per semantic role.
 */
const REPORT_HTML_STYLE = [
  ':root{',
  'color-scheme:light dark;',
  '--r-ink-1:#1f2328;--r-ink-2:#4b5260;--r-ink-3:#8b929e;',
  '--r-line:#e5e7eb;--r-line-2:#eff1f3;--r-fill:#f7f8fa;--r-paper:#ffffff;',
  '--r-accent:#2563eb;--r-accent-bg:#eff6ff;--r-warn:#a8620a;--r-warn-bg:#fdf6ec;--r-ok:#2e6a3b;--r-err:#c62828;',
  '--r-fs-label:11px;--r-fs-small:12px;--r-fs-text:13px;--r-fs-body:14px;--r-fs-heading:15px;--r-fs-title:24px;',
  /* One step above body: an item's own title and its prose. Section labels keep the smaller sizes. */
  '--r-fs-item-title:17px;--r-fs-item-body:15px;--r-fs-lead:17px;',
  '--r-font-sans:-apple-system,"Segoe UI",Roboto,"PingFang SC",sans-serif;',
  '--r-font-mono:ui-monospace,SFMono-Regular,Menlo,monospace;',
  '}',
  '*{box-sizing:border-box}',
  'body{margin:0;background:var(--r-fill);color:var(--r-ink-1);font:var(--r-fs-body)/1.75 var(--r-font-sans)}',
  /* Embedded in the board panel: keep the chrome tight so text uses the width. */
  /* A 60rem cap keeps a full-width line to roughly 60 Chinese characters. */
  'article.report{width:100%;max-width:60rem;margin:0 auto;padding:14px 12px 32px;background:var(--r-paper);min-height:100vh}',
  /* Title block: the document title carries the hierarchy, nothing above it. */
  'h2{font-size:var(--r-fs-title);font-weight:700;margin:0 0 18px;letter-spacing:.1px;line-height:1.35}',
  /* No marker: the emoji already opens each item, so any extra glyph is noise. */
  'h3{font-size:var(--r-fs-item-title);font-weight:650;margin:36px 0 10px;line-height:1.5}',
  /* A content h4 (趋势1、转折点2、上期 T1…) is a real subheading, one step
     under the h3: title-size ink so long monthly sections get an anchor. */
  'h4{font-size:var(--r-fs-heading);font-weight:650;margin:22px 0 8px;color:var(--r-ink-1);letter-spacing:.01em;padding:0}',
  /* A label h4 (事件链 / 影响判断 / …) stays a quiet section marker. */
  '.item-section h4{font-size:var(--r-fs-text);font-weight:600;margin:18px 0 6px;color:var(--r-ink-3);letter-spacing:.08em}',
  /* Section body sits one level in from the item title and lead. */
  /* Secondary content uses the same indent level as a daily item's note (16px),
     so a weekly topic and a daily entry read at the same depth. */
  '.item-section{margin-left:16px;padding-left:14px;border-left:1px solid var(--r-line-2)}',
  '.item-section h4:first-child{margin-top:14px}',
  /* Inside a nested block the text is secondary: calmer leading and a wider
     gap between long paragraphs so stacked prose stays scannable. */
  '.item-section p{line-height:1.7;margin:8px 0}',
  '.item-section blockquote.q-note{margin-left:0}',
  '.item-section li{line-height:1.6;margin:4px 0}',
  '.item-section ul{margin:6px 0}',
  /* Chinese report convention: body paragraphs open with a two-character
     indent. Quotes, list items and headings are exempt by construction. */
  'p{margin:9px 0;text-indent:2em}',
  /* The prose that belongs to one item: a step above body, still plain text. */
  /* Item prose sits one level in from its heading, so the heading stays the anchor. */
  'p.item-body{font-size:var(--r-fs-item-body);line-height:1.8;margin:10px 0 10px 16px}',
  /* Conclusion: the only quote that earns a filled card. */
  /* The report's own conclusion: the only card, and clearly larger than prose. */
  'blockquote.q-lead{margin:0 0 20px;padding:14px 17px;background:var(--r-accent-bg);border-left:3px solid var(--r-accent);border-radius:8px;color:var(--r-ink-1);font-size:var(--r-fs-lead);line-height:1.75;font-weight:500}',
  /* Impact: one muted line, no fill, smaller than body. */
  /* Legacy: an older md may still carry 影响 in a quote; it renders as prose now. */
  'blockquote.q-impact{margin:0 0 8px 16px;padding:0 0 0 10px;border-left:2px solid var(--r-line);color:var(--r-ink-2);font-size:var(--r-fs-item-body);line-height:1.75}',
  /* Note: dimmer again, dotted rule, smallest reading size. */
  /* The note is subordinate to the item prose, so it starts where the prose does. */
  'blockquote.q-note{margin:8px 0 0 16px;padding:0 0 0 10px;border-left:2px dotted var(--r-line);color:var(--r-ink-3);font-size:var(--r-fs-small);line-height:1.6}',
  /* Meta: am-colophon parity — 11px mono, ink-3, no box. */
  'blockquote.q-meta{margin:0 0 16px;padding:0;border:0;color:var(--r-ink-3);font:var(--r-fs-label)/1.55 var(--r-font-mono)}',
  'blockquote.q-quote{margin:0 0 14px;padding:2px 12px;border-left:3px solid var(--r-line);color:var(--r-ink-2);font-size:var(--r-fs-text)}',
  'ul{margin:8px 0;padding-left:20px}',
  'li{margin:5px 0}',
  'a{color:var(--r-accent);text-decoration:none}a:hover{text-decoration:underline}',
  /* Key facts the writer bolded (counts, percentages, risk words) read as the
     report's highlighted layer: accent colour instead of same-ink bold. */
  'strong{color:var(--r-accent);font-weight:700}',
  'code{background:var(--r-fill);padding:1px 5px;border-radius:4px;font-size:.9em;font-family:var(--r-font-mono)}',
  'hr{border:0;border-top:1px solid var(--r-line-2);margin:22px 0}',
  '@media (prefers-color-scheme:dark){',
  ':root{--r-ink-1:#e6e6e6;--r-ink-2:#a9b1bc;--r-ink-3:#7f8894;--r-line:#2c323c;--r-line-2:#22272f;--r-fill:#16181d;--r-paper:#12141a;--r-accent:#6ea8ff;--r-accent-bg:#172554;--r-warn:#e3b866;--r-warn-bg:#2a2214;--r-ok:#8cc79a;--r-err:#f0928a}',
  '}',
].join('')

/**
 * The single report HTML generator. Every report opens as a newspaper front
 * page, whatever category or task produced it. `layout` is accepted only so
 * older callers keep compiling; it no longer changes the output.
 */
export function renderReportHtml(input: ReportHtmlInput = {}): string {
  return renderNewspaperHtml(input)
}

/**
 * The retired single-column reading view. Kept solely so the markdown-to-HTML
 * detail tests can keep checking their parsing rules; no production path calls
 * it. New report HTML must go through renderReportHtml.
 */
export function renderLegacyReportHtml({ title, markdown, date, kind }: ReportHtmlInput = {}): string {
  const heading = escapeHtml(title || date || '报告')
  // The date and report kind are already in the title and the document's own
  // data line; a third copy above the title only pushed the content down.
  return '<!doctype html><html lang="zh"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>' + heading + '</title><style>' + REPORT_HTML_STYLE + '</style></head><body>'
    + '<article class="report">'
    + markdownToHtml(markdown)
    + '</article></body></html>'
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
