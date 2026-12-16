/**
 * The report format contract: one definition of what a DTI report looks like.
 *
 * Before this module the same rules lived in three places — the acceptance gate,
 * the HTML renderer and the writing skill — and they drifted (the skill said a
 * research topic has five sections while the persona said four). Any surface that
 * needs to know the shape of a report imports it from here, so changing a rule is
 * one edit instead of three or four.
 *
 * Pure data and pure functions: no DSH imports, no I/O.
 *
 * The values that both this module and the Python linter must agree on come from
 * `config/report-contract.json` rather than being written twice. They had already
 * drifted: this file listed five research section labels while
 * `pipeline/lint_report.py` required four, and the 15/25 daily bounds existed only
 * here. Importing the shared file is the same pattern `automation/i18n.ts` uses
 * for `locale/*.json`.
 */
import contract from '../../../config/report-contract.json' with { type: 'json' }

/** One of the four categories a daily report must cover. */
export interface ReportCategory {
  /** Stable key used by the analysis JSON. */
  key: string
  /** The emoji that marks an entry of this category. */
  emoji: string
  /** The Chinese label shown in prose and in the UI. */
  label: string
}

/** The four categories, in the order a report should present them. */
export const REPORT_CATEGORIES: readonly ReportCategory[] = [
  { key: 'digital-twin', emoji: '🏭', label: '数字孪生' },
  { key: 'physical-ai', emoji: '🤖', label: '物理 AI' },
  { key: 'world-model', emoji: '🌍', label: '世界模型' },
  { key: 'cross', emoji: '🔗', label: '跨主题' },
]

/** The default domain: the built-in digital-twin templates and their taxonomy. */
export const DEFAULT_DOMAIN = 'digital-twin'

/**
 * Per-domain daily-report categories for the other built-in domain templates.
 * Each domain keeps its own taxonomy so a policy or health report is not judged
 * against the digital-twin categories. Unknown domains fall back to
 * REPORT_CATEGORIES via categoriesForDomain().
 */
export const DOMAIN_CATEGORIES: Readonly<Record<string, readonly ReportCategory[]>> = {
  policy: [
    { key: 'regulation', emoji: '📋', label: '监管动态' },
    { key: 'legislature', emoji: '⚖️', label: '立法司法' },
    { key: 'industrial-policy', emoji: '🏛️', label: '产业政策' },
    { key: 'local', emoji: '🏙️', label: '地方治理' },
  ],
  tech: [
    { key: 'ai', emoji: '🤖', label: '人工智能' },
    { key: 'chip', emoji: '🔧', label: '半导体' },
    { key: 'software', emoji: '☁️', label: '软件互联网' },
    { key: 'device', emoji: '📱', label: '硬件终端' },
  ],
  health: [
    { key: 'drug', emoji: '💊', label: '新药研发' },
    { key: 'medical-device', emoji: '🩺', label: '医疗器械' },
    { key: 'public-health', emoji: '🦠', label: '公共卫生' },
    { key: 'care', emoji: '🏥', label: '医疗服务' },
  ],
}

/** The categories a daily report of a given domain should draw from. */
export function categoriesForDomain(domain: unknown): readonly ReportCategory[] {
  const key = String(domain || '').trim()
  return DOMAIN_CATEGORIES[key] || REPORT_CATEGORIES
}

/** Which domain a report filename belongs to; unknown names default to digital-twin. */
export function domainOfReportFile(file: unknown): string {
  const name = String(file || '').toLowerCase()
  if (name.includes('policy')) return 'policy'
  if (name.includes('tech')) return 'tech'
  if (name.includes('health')) return 'health'
  return DEFAULT_DOMAIN
}

/** Daily report entry bounds. */
export const DAILY_MIN_ITEMS: number = contract.items.dailyMin
export const DAILY_MAX_ITEMS: number = contract.items.dailyMax

/** Report kinds, matching the filename families the page lists. */
export type ReportKind = 'daily' | 'weekly' | 'monthly' | 'research'

/** The emoji a document title may open with; kept beside the templates. */
export const TITLE_EMOJI: readonly string[] = contract.title.allowedLeadingEmoji

/** The emoji that opens every report title and every Feishu card title. */
export const REPORT_TITLE_EMOJI: string = contract.title.emoji

/**
 * ISO week token for a calendar date: `YYYY-Www`, with the ISO week-year.
 *
 * The week-year is not the calendar year: 2027-01-01 belongs to 2026-W53. Using
 * the calendar year produced a token that no reader could reconcile, and the
 * earlier `ceil((day + 3) / 7)` was week-of-month, which restarts every month —
 * 2026-12-09 came out as W02 instead of W50. Every caller that formats a week
 * token goes through here so there is one answer.
 */
export function isoWeekToken(year: number, month: number, day: number): string {
  const date = new Date(Date.UTC(year, month - 1, day))
  const weekday = date.getUTCDay() || 7
  // Shift to the Thursday of this ISO week: its year is the week-year.
  date.setUTCDate(date.getUTCDate() + 4 - weekday)
  const weekYear = date.getUTCFullYear()
  const yearStart = new Date(Date.UTC(weekYear, 0, 1))
  const week = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
  return weekYear + '-W' + String(week).padStart(2, '0')
}

/** The period token a report title carries: daily YYYY-MM-DD, weekly YYYY-Www, monthly YYYY-MM. */
export function reportTitlePeriod(cadence: unknown, year: number, month: number, day: number): string {
  const cad = String(cadence || 'daily')
  const mm = String(month).padStart(2, '0')
  if (cad === 'monthly') return year + '-' + mm
  if (cad === 'weekly') return isoWeekToken(year, month, day)
  return year + '-' + mm + '-' + String(day).padStart(2, '0')
}

/** One report title everywhere: emoji + task name + period, the same as the Feishu card. */
export function buildReportTitle(name: unknown, period: string, emoji: string = REPORT_TITLE_EMOJI): string {
  const taskName = String(name ?? '').trim()
  return (emoji + ' ' + taskName + (period ? ' ' + period : '')).trim()
}

/**
 * Prefixes a writer may still put on a conclusion. They are stripped before
 * rendering, because the position of the paragraph already says it is the lead.
 */
export const LEAD_PREFIXES: readonly string[] = contract.lead.prefixes

/** The quote prefixes that select a secondary block. */
export const SECONDARY_PREFIXES: Readonly<Record<string, string>> = contract.secondary

/**
 * The research section labels a topic may carry (事件链 / 影响判断 / …).
 *
 * Two render shapes depend on them: an h4 whose text is one of these labels is
 * a quiet section marker, while any other h4 (趋势1、转折点2、上期 T1…) carries
 * the item's own title weight. A body paragraph that opens with one of these
 * labels plus a colon is promoted to that same section marker at render time,
 * so a monthly writer that writes 「影响判断（置信度 medium）：…」 as prose still
 * lands in the same ladder as one that wrote a real h4.
 */
export const SECTION_LABELS: readonly string[] = contract.sections.labels

/** Whether an h4 text is a section label rather than a content heading. */
export function isSectionLabel(text: unknown): boolean {
  const body = String(text ?? '').trim()
  return SECTION_LABELS.some(label => body.startsWith(label))
}

/**
 * Split a prefixed paragraph into its section label and body. The label may
 * carry a short parenthetical note (「影响判断（推断，置信度 medium）」); the
 * colon is consumed. Returns undefined when the paragraph is not prefixed.
 */
export function splitSectionPrefix(text: unknown): { label: string; rest: string } | undefined {
  const body = String(text ?? '').trim()
  for (const label of SECTION_LABELS) {
    const re = new RegExp('^(' + label + '\\s*(?:（[^）]{0,60}）)?)\\s*[:：]\\s*(.*)$', 'u')
    const m = re.exec(body)
    if (m) return { label: m[1].trim(), rest: m[2].trim() }
  }
  return undefined
}

/** The emoji character class shared by every heading parser. */
export const EMOJI_CLASS = '[\\u{1F300}-\\u{1FAFF}\\u{2600}-\\u{27BF}\\u{FE0F}\\u{200D}]'

/**
 * Which report kind a filename belongs to. Mirrors the filename families the
 * page lists, so a rule change lands in one place.
 */
export function reportKindOf(file: unknown): ReportKind {
  const name = String(file || '').toLowerCase()
  // Scan the whole name, not just a leading `2026-W50-`: a period-last file
  // (`policy-daily-2026-W50.md`) was read as `daily`, and the gate then failed
  // a weekly report for having too few entries.
  if (/\d{4}-w\d{2}|week|周报|weekly/.test(name)) return 'weekly'
  if (/month|月报|deepdive|monthly/.test(name)) return 'monthly'
  if (/research|研究|brief/.test(name)) return 'research'
  return 'daily'
}

/** Strip a leading conclusion prefix, leaving the sentence itself. */
export function stripLeadPrefix(text: unknown): string {
  const body = String(text ?? '').trim()
  for (const prefix of LEAD_PREFIXES) {
    const re = new RegExp('^' + prefix + '\\s*[:：]\\s*')
    if (re.test(body)) return body.replace(re, '').trim()
  }
  return body
}

/** Whether a heading line still carries a prefix that should have been dropped. */
export function hasLeadPrefix(text: unknown): boolean {
  const body = String(text ?? '').trim()
  return LEAD_PREFIXES.some(prefix => new RegExp('^>\\s*' + prefix + '\\s*[:：]').test(body))
}

/**
 * One report's opening heading, as text plus where it came from.
 *
 * Two readers need this and used to parse it separately: the board renders a
 * list row's title, and the Feishu card puts the same words in its header.
 * They want different *levels* (a `###` body entry is a title for nobody, but
 * an older report may only carry one) and different decoration (the board
 * strips the 📰, the card keeps it), so the rule is one parser with a level
 * choice rather than two regexes that drift.
 */
export interface ReportHeading {
  /** Heading text with markup, tags and entities removed. */
  text: string
  /** Where it was written: a markdown `#` line or an html `h1`/`h2` tag. */
  kind: 'markdown' | 'html'
  /** Leading `#` count (markdown only); 1–6. */
  level: number
  /** Character offset in the body the heading was found at. */
  index: number
}

/** A YAML frontmatter block: skipped so its dashes cannot hide the heading. */
const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---\r?\n/

/**
 * Read the first document heading of a report.
 * @param content - the report body (markdown or html).
 * @param options - `levels` limits which markdown levels count; `'any'` accepts
 *   a `###` body entry, which only the board's oldest reports need. HTML is
 *   always h1/h2: a report's `h3` is a section.
 * @returns the heading, or undefined when the body opens without one.
 */
export function reportHeading(content: unknown, options: { levels?: readonly number[] | 'any' } = {}): ReportHeading | undefined {
  const body = String(content ?? '').replace(FRONTMATTER, '')
  const levels = options.levels ?? [1, 2]
  const allowed = levels === 'any' ? undefined : new Set<number>(levels)
  const markdown = /^[ \t]{0,3}(#{1,6})[ \t]+(.+)$/gm
  let best: ReportHeading | undefined
  for (let match = markdown.exec(body); match !== null; match = markdown.exec(body)) {
    const level = match[1].length
    if (allowed !== undefined && !allowed.has(level)) continue
    best = { text: cleanHeadingText(match[2]), kind: 'markdown', level, index: match.index }
    break
  }
  const html = /<h([12])[^>]*>([\s\S]*?)<\/h\1>/i.exec(body)
  if (html && (best === undefined || html.index < best.index)) {
    best = { text: cleanHeadingText(html[2]), kind: 'html', level: Number(html[1]), index: html.index }
  }
  return best !== undefined && best.text.length > 0 ? best : undefined
}

/** Heading text as a reader would see it: no tags, entities, emphasis or runs of space. */
function cleanHeadingText(raw: unknown): string {
  return String(raw ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:nbsp|#160);/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/\*\*|__|`/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^#+\s*/, '')
    .trim()
}

/** Reports whose period is written before the name: `2026-12-11-*.md`, `2026-W50-*`. */
const PERIOD_PREFIX = /^(\d{4}-\d{2}-\d{2}|\d{4}-W\d{2}|\d{4}-\d{2})-.+\.md$/
/** Reports that name their period last: `policy-daily-2026-W50.md`. */
const PERIOD_SUFFIX = /^.+-?(\d{4}-\d{2}-\d{2}|\d{4}-W\d{2}|\d{4}-\d{2})\.md$/
/** A backup is never a report, whatever period its name carries. */
const BACKUP_FILE = /\.bak[-.]|~$/i

/**
 * The period token a report filename declares: `2026-12-11`, `2026-W50`, `2026-12`.
 *
 * The card derives its fallback title and the board sorts rows by this same
 * token, so the grammar lives here instead of in either reader.
 * @param file - report filename, with or without a directory.
 * @returns the token, or undefined for a backup / a name with no period.
 */
export function reportPeriodToken(file: unknown): string | undefined {
  const name = String(file ?? '')
  const base = name.split(/[\\/]/).pop() || name
  if (base.length === 0 || BACKUP_FILE.test(base)) return undefined
  const prefix = PERIOD_PREFIX.exec(base)
  if (prefix !== null) return prefix[1]
  const suffix = PERIOD_SUFFIX.exec(base)
  return suffix === null ? undefined : suffix[1]
}

/**
 * The series a report belongs to: its filename with the period token removed.
 *
 * `2026-12-11-newspaper.md` and `policy-daily-2026-W50.md` yield `newspaper` and
 * `policy-daily`. Two reports share a series exactly when the same task would
 * have written both, so the series is the key an issue number counts along.
 * Deriving it from the name (rather than from a task id) is what makes the count
 * survive a reindex: the report index is rebuilt by scanning the workspaces, and
 * a file on disk carries no task id.
 * @param file - report filename, with or without a directory.
 * @returns the series slug, or undefined for a backup / a name with no period.
 */
export function reportSeries(file: unknown): string | undefined {
  const name = String(file ?? '')
  const base = name.split(/[\\/]/).pop() || name
  const period = reportPeriodToken(base)
  if (period === undefined) return undefined
  const slug = base
    .slice(0, -'.md'.length)
    // A copy carries a `--label` suffix (consolidation writes one when the same
    // period already exists). It is a copy, not a new series: keeping the suffix
    // gave the same edition two different issue numbers.
    .replace(/--[a-z0-9-]+$/i, '')
    .replace(period, '')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
  return slug.length > 0 ? slug : undefined
}

/** One published report, as far as the issue count cares. */
export interface IssueSource {
  /** Report filename (with or without a directory). */
  file: string
  /** Period token the report declares, e.g. `2026-12-11` / `2026-W50` / `2026-12`. */
  date?: string
}

/**
 * The issue number a report being written right now should carry.
 *
 * Counting rule: within one series, every already-published period at or before
 * the current one counts once, and the new report is one more. Consequences that
 * are deliberate:
 * - Re-running the same period is idempotent: the period it is about is already
 *   counted, so a retry keeps the same number instead of skipping one.
 * - The count never resets at a year boundary, so `第 038 期` keeps reading as a
 *   publication count rather than a calendar counter.
 * - Backups and files without a period token never count.
 *
 * @param rows - already-published reports (any order, any workspace).
 * @param series - series slug from {@link reportSeries}; the report's own.
 * @param period - the period this report covers, from {@link reportTitlePeriod}.
 * @returns the 1-based issue number; 1 when nothing in the series was published yet.
 */
export function issueNoFor(rows: readonly IssueSource[], series: string, period: string): number {
  const want = String(series || '').trim()
  const current = String(period || '').trim()
  if (want.length === 0 || current.length === 0) return 1
  const periods = new Set<string>()
  for (const row of rows) {
    const file = String(row?.file || '')
    if (reportSeries(file) !== want) continue
    const at = String(row?.date || reportPeriodToken(file) || '').trim()
    if (at.length === 0 || at > current) continue
    periods.add(at)
  }
  // The current period itself may or may not be among them; either way it is one
  // of the issues this report will be, so it counts exactly once.
  periods.add(current)
  return periods.size
}
