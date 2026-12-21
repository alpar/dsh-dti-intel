/**
 * Newspaper layout renderer for DTi reports.
 *
 * The plugin owns report HTML: a writer produces one markdown file and this
 * module turns it into the front-page layout (masthead, edition line, named
 * columns, sourced stories). Kept out of `reports.ts` so the shared renderer
 * stays under the source-size budget and the single-column view is untouched.
 *
 * Pure functions, no DSH imports.
 */

import { DOMAIN_CATEGORIES, EMOJI_CLASS } from '../../automation/reports/report-contract.js'

export interface NewspaperInput {
  title?: unknown
  markdown?: unknown
  date?: unknown
  /**
   * The issue number the reader should see, counted by the caller from what the
   * task already published. A writer may have copied a stale number (or none),
   * so the rendered edition line is corrected from this value rather than trusted
   * from the markdown.
   */
  issue?: unknown
}

interface NewspaperArticle {
  title: string
  body: string[]
  bullets: string[]
  cites: string[]
}

interface NewspaperSection {
  name: string
  /** Prose written directly under the section heading, before any article. */
  body: string[]
  articles: NewspaperArticle[]
}

export interface NewspaperDoc {
  title: string
  meta: string
  sections: NewspaperSection[]
}

const HEADING = /^(#{1,4})\s+(.*)$/

/**
 * Tags a `>` line that lands in a column's own prose instead of a story.
 *
 * Every `>` line is a sourced note, and a story renders those into its `.cite`
 * line. A column has no story to hang that line on, so the note used to be
 * pushed into `section.body` with its `>` still attached; `inline()` then
 * escaped that character and the page printed a literal `&gt;`. The marker
 * keeps the "this is a sourced note, not prose" fact through to the renderer,
 * which prints it with the same `.cite` rule a story uses. A control character
 * is used because any `>` left in the text is data and must be escaped.
 */
const QUOTE_MARK = '\u0000quote\u0000'

/**
 * The front-page columns for the default (digital-twin) taxonomy, in reading
 * order. Other domains bring their own four categories, so the mapping is
 * derived from the report contract instead of hardcoding one domain's emoji.
 */
const NEWSPAPER_COLUMNS: ReadonlyArray<readonly [string, string]> = [
  ['🏭', '今日头条'],
  ['🤖', '人工智能'],
  ['🌍', '开源世界'],
  ['🔗', '深度阅读'],
]

/** Strip variation selectors so "⚖️" and "⚖" resolve to the same key. */
function baseEmoji(text: string): string {
  return text.replace(/[\uFE0F\u200D]/gu, '')
}

const EMOJI_MATCH = new RegExp(EMOJI_CLASS + '+', 'u')

/** Column a story belongs to, from every domain's category emoji. */
const COLUMN_OF_EMOJI: Readonly<Record<string, string>> = (() => {
  const map: Record<string, string> = {}
  for (const [emoji, label] of NEWSPAPER_COLUMNS) map[baseEmoji(emoji)] = label
  for (const categories of Object.values(DOMAIN_CATEGORIES)) {
    for (const category of categories) {
      const key = baseEmoji(category.emoji)
      if (!(key in map)) map[key] = category.label
    }
  }
  return map
})()

/** Canonical column order: the default four first, then each domain's own. */
const COLUMN_ORDER: readonly string[] = (() => {
  const order: string[] = []
  const push = (label: string): void => { if (!order.includes(label)) order.push(label) }
  for (const [, label] of NEWSPAPER_COLUMNS) push(label)
  for (const categories of Object.values(DOMAIN_CATEGORIES)) for (const category of categories) push(category.label)
  return order
})()

/** Stories whose emoji maps to no known category still need a column. */
const FALLBACK_COLUMN = '要闻'

/** Split a report markdown into the pieces the front page lays out. */
export function parseNewspaper(markdown: unknown): NewspaperDoc {
  const lines = String(markdown || '').split(/\r?\n/)
  const doc: NewspaperDoc = { title: '', meta: '', sections: [] }
  let section: NewspaperSection | null = null
  let article: NewspaperArticle | null = null
  let numberedArticle = false
  let seenHeading = false
  const pooled: NewspaperArticle[] = []
  const poolIntro: string[] = []
  const addArticle = (item: NewspaperArticle): void => {
    if (section !== null) section.articles.push(item)
    else pooled.push(item)
  }
  for (const raw of lines) {
    const line = raw.trim()
    if (!line || /^---+$/.test(line)) continue
    const heading = HEADING.exec(line)
    if (heading) {
      const level = heading[1].length
      const text = heading[2].trim()
      if (!seenHeading) {
        seenHeading = true
        doc.title = text
        continue
      }
      if (level === 2) {
        section = { name: text, body: [], articles: [] }
        doc.sections.push(section)
        article = null
        numberedArticle = false
        continue
      }
      const numbered = /^\d+[.、)]\s+/.test(text)
      if (level === 3 && !numbered) {
        // A monthly deep dive uses `###` for its columns and `####` for topics.
        section = { name: text, body: [], articles: [] }
        doc.sections.push(section)
        article = null
        numberedArticle = false
        continue
      }
      if (level === 4 && numberedArticle && article !== null) {
        // Weekly `####` lines (事件链 / 影响判断 / …) label a part of the story.
        article.body.push('@@' + text)
        continue
      }
      article = { title: text.replace(/^\d+[.、)]\s*/, ''), body: [], bullets: [], cites: [] }
      numberedArticle = numbered
      addArticle(article)
      continue
    }
    if (/^>\s?/.test(line)) {
      const quote = line.replace(/^>\s?/, '').trim()
      if (!seenHeading) continue
      if (article !== null) article.cites.push(quote.replace(/^来源[:：]\s*/, ''))
      else if (section !== null) section.body.push(QUOTE_MARK + quote)
      else if (doc.meta === '') doc.meta = quote
      else poolIntro.push(QUOTE_MARK + quote)
      continue
    }
    if (/^[-*+]\s+/.test(line)) {
      if (article !== null) article.bullets.push(line.replace(/^[-*+]\s+/, '').trim())
      else if (section !== null) section.body.push(line)
      continue
    }
    if (article !== null) article.body.push(line)
    else if (section !== null) section.body.push(line)
    else poolIntro.push(line)
  }
  // Flat daily lists carry a category emoji on each item instead of authored
  // columns. Group the pooled items into the four front-page columns and put
  // them ahead of any explicitly authored trailing section.
  if (pooled.length > 0) {
    const groups = new Map<string, NewspaperArticle[]>()
    for (const item of pooled) {
      const emoji = baseEmoji(item.title.match(EMOJI_MATCH)?.[0] || '')
      const name = COLUMN_OF_EMOJI[emoji] || FALLBACK_COLUMN
      const bucket = groups.get(name) || []
      bucket.push(item)
      groups.set(name, bucket)
    }
    const ordered = [
      ...COLUMN_ORDER.filter(name => groups.has(name)),
      ...[...groups.keys()].filter(name => !COLUMN_ORDER.includes(name)),
    ]
    const grouped = ordered.map((name, index) => ({
      name,
      body: index === 0 ? poolIntro : [],
      articles: groups.get(name) || [],
    }))
    doc.sections = [...grouped, ...doc.sections]
  }
  return doc
}

function escapeHtml(text: unknown): string {
  return String(text || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** Inline markdown on an already-escaped line: emphasis, code and http links. */
function inline(text: unknown): string {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_all, label: string, href: string) =>
      '<a href="' + href.replace(/"/g, '&quot;') + '" target="_blank" rel="noreferrer">' + label + '</a>')
}

/**
 * Front-page stylesheet. Paper tones, a Songti masthead with a double rule and
 * flowing newspaper columns, matching the reference. CSS columns balance the
 * stories across the width, so a short trailing section cannot stretch a row
 * into a page-sized blank; narrow screens collapse to one column.
 */
export const NEWSPAPER_HTML_STYLE = [
  ':root{--paper:#f7f3e8;--ink:#1b1b1b;--ink-2:#4a463f;--muted:#7d786e;--rule:#2a2a2a;--accent:#8c2f22;--serif:"Songti SC","Noto Serif CJK SC","SimSun",serif}',
  '*{box-sizing:border-box}',
  'body{margin:0;background:#e9e4d7;color:var(--ink);font:15px/1.8 var(--serif)}',
  '.paper{max-width:1280px;margin:0 auto;padding:28px 42px 48px;background:var(--paper);min-height:100vh}',
  '.masthead{text-align:center;border-bottom:5px double var(--rule);padding-bottom:14px;margin-bottom:16px}',
  '.masthead h1{margin:0;font-size:52px;line-height:1.15;letter-spacing:.08em;font-weight:900}',
  '.tagline{margin:6px 0 8px;color:var(--ink-2);font-size:14px;letter-spacing:.24em}',
  '.edition{font:13px/1.5 var(--serif);color:var(--muted);letter-spacing:.05em}',
  // Flowing columns, not a grid: a grid row is as tall as its longest cell,
  // so a short trailing section leaves a page-sized blank. CSS columns balance
  // the content across the available width instead.
  '.paper-columns{columns:3 300px;column-gap:26px;column-rule:1px solid var(--rule)}',
  '.paper-col{break-inside:auto}',
  '.paper-col h2{margin:0 0 12px;padding:4px 0;border-bottom:2px solid var(--rule);color:var(--accent);font-size:20px;letter-spacing:.16em;font-weight:800;break-after:avoid}',
  '.section-note{margin:6px 0 14px;text-indent:2em;text-align:justify;font-size:14px}',
  '.story{break-inside:avoid;margin:0 0 18px;padding-bottom:14px;border-bottom:1px solid rgba(42,42,42,.18)}',
  '.story:last-child{border-bottom:0}',
  '.story h3{margin:0 0 6px;font-size:17px;line-height:1.45;font-weight:800;text-align:justify}',
  '.story .story-label{margin:10px 0 4px;font-size:13px;color:var(--accent);letter-spacing:.05em}',
  '.story p{margin:6px 0;text-align:justify;text-indent:2em;font-size:14px}',
  '.story ul{margin:6px 0;padding-left:18px;font-size:13px;color:var(--ink-2)}',
  // A sourced note prints the same whether it closes a story or ends a column.
  // `p` is part of both selectors so they outrank `.story p` and `.section-note`
  // by specificity instead of by source order — a bare `.cite` loses to
  // `.story p` (0,1,1) and the two kinds of note drift apart.
  '.story p.cite,.paper-col p.cite{text-indent:0;color:var(--muted);font-size:12px;line-height:1.6;border-top:1px dotted rgba(42,42,42,.25);padding-top:5px;margin:6px 0}',
  'a{color:var(--accent);text-decoration:underline}',
  'strong{color:var(--accent)}',
  'code{background:rgba(42,42,42,.06);padding:1px 4px;border-radius:3px}',
  '.paper-foot{margin-top:22px;border-top:5px double var(--rule);padding-top:10px;text-align:center;color:var(--muted);font-size:12px;letter-spacing:.1em}',
  '@media(max-width:760px){.masthead h1{font-size:34px}.paper{padding:18px}.paper-columns{columns:1}}',
  '@media print{body{background:#fff}.paper{max-width:none;padding:0}}',
].join('')

/**
 * Rewrite the issue segment of an edition line to the counted number.
 *
 * The writer owns the line's wording (date, subscription label), but not the
 * issue number: that is a publication count only the caller can compute. A line
 * with no issue segment gets one appended; a line that is empty becomes the
 * issue segment alone.
 */
const ISSUE_SEGMENT = /第\s*[0-9０-９]+\s*期/

function withIssue(line: string, issue: string): string {
  if (issue.length === 0) return line
  // A printed edition line aligns its numbers, so a count is padded to three
  // digits: 第 004 期, not 第 4 期. A caller that already padded it is unchanged.
  const padded = /^\d+$/.test(issue) ? issue.padStart(3, '0') : issue
  const segment = '第 ' + padded + ' 期'
  if (ISSUE_SEGMENT.test(line)) return line.replace(ISSUE_SEGMENT, segment)
  const trimmed = line.trim()
  if (trimmed.length === 0) return segment
  return trimmed + ' · ' + segment
}

/** A self-contained newspaper front page for one report. */
export function renderNewspaperHtml({ title, markdown, date, issue }: NewspaperInput = {}): string {
  const doc = parseNewspaper(markdown)
  const masthead = escapeHtml(doc.title || title || date || '新闻报纸')
  // A caller that knows the issue count owns the number; the markdown only
  // supplies the rest of the line. Without a count the authored line stands.
  const counted = String(issue ?? '').trim()
  const edition = counted.length > 0
    ? escapeHtml(withIssue(doc.meta || String(date || ''), counted))
    : escapeHtml(doc.meta || date || '')
  const columns = doc.sections.map(section => {
    const intro = section.body.map(paragraph => paragraph.startsWith(QUOTE_MARK)
      ? '<p class="cite">' + inline(paragraph.slice(QUOTE_MARK.length)) + '</p>'
      : '<p class="section-note">' + inline(paragraph) + '</p>').join('')
    const stories = section.articles.map(article => {
      const body = article.body.map(paragraph => paragraph.startsWith('@@')
        ? '<h4 class="story-label">' + inline(paragraph.slice(2)) + '</h4>'
        : '<p>' + inline(paragraph) + '</p>').join('')
      const bullets = article.bullets.length
        ? '<ul>' + article.bullets.map(item => '<li>' + inline(item) + '</li>').join('') + '</ul>'
        : ''
      const cites = article.cites.length
        ? '<p class="cite">' + article.cites.map(cite => inline(cite)).join(' · ') + '</p>'
        : ''
      return '<article class="story"><h3>' + inline(article.title) + '</h3>' + body + bullets + cites + '</article>'
    }).join('')
    return '<section class="paper-col"><h2>' + inline(section.name) + '</h2>' + intro + stories + '</section>'
  }).join('')
  return '<!doctype html><html lang="zh"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>' + masthead + '</title><style>' + NEWSPAPER_HTML_STYLE + '</style></head><body>'
    + '<article class="paper"><header class="masthead"><h1>' + masthead + '</h1>'
    + '<p class="tagline">一份只为你而存在的报纸</p>'
    + '<div class="edition">' + edition + '</div></header>'
    + '<main class="paper-columns">' + columns + '</main>'
    + '<footer class="paper-foot">DTi 新闻情报站 · 自动生成 · 来源见各条链接</footer>'
    + '</article></body></html>'
}
