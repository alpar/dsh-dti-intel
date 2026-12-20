/**
 * Minimal, dependency-free RSS / Atom parsing for source adapters.
 * Only the handful of fields the source gateway returns are extracted.
 */

export interface ParsedFeedItem {
  title: string
  link: string
  publishedAt?: string
  summary?: string
  sourceName?: string
}

function decodeXml(value: string): string {
  const cdata = value.match(/<!\[CDATA\[([\s\S]*?)\]\]>/)
  let text = cdata === null ? value : cdata[1]
  text = text.replace(/<[^>]+>/g, ' ')
  text = text
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_m, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  return text.replace(/\s+/g, ' ').trim()
}

function tag(block: string, name: string): string {
  const m = new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>', 'i').exec(block)
  return m === null ? '' : decodeXml(m[1])
}

export function toIsoDate(value: string | undefined): string | undefined {
  if (value === undefined || value.trim().length === 0) return undefined
  const t = Date.parse(value)
  return Number.isFinite(t) ? new Date(t).toISOString() : undefined
}

export function parseRssItems(xml: string): ParsedFeedItem[] {
  const rows: ParsedFeedItem[] = []
  const re = /<item\b[^>]*>([\s\S]*?)<\/item>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(xml)) !== null) {
    const block = m[1]
    const title = tag(block, 'title')
    const link = tag(block, 'link') || tag(block, 'guid')
    if (title.length === 0 || link.length === 0) continue
    const date = policyDate(tag(block, 'pubDate') || tag(block, 'published') || tag(block, 'updated'))
    const summary = tag(block, 'description') || tag(block, 'summary')
    const sourceName = tag(block, 'source')
    rows.push({
      title, link,
      ...(date === undefined ? {} : { publishedAt: date }),
      ...(summary.length === 0 ? {} : { summary }),
      ...(sourceName.length === 0 ? {} : { sourceName }),
    })
  }
  return rows
}

function policyDate(raw: string): string | undefined {
  return toIsoDate(raw)
}

export function parseAtomEntries(xml: string): ParsedFeedItem[] {
  const rows: ParsedFeedItem[] = []
  const re = /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(xml)) !== null) {
    const block = m[1]
    const title = tag(block, 'title')
    const id = tag(block, 'id')
    const hrefMatch = /<link\b[^>]*href=["']([^"']+)["']/i.exec(block)
    const link = hrefMatch === null ? id : decodeXml(hrefMatch[1])
    if (title.length === 0 || link.length === 0) continue
    const date = toIsoDate(tag(block, 'published') || tag(block, 'updated'))
    const summary = tag(block, 'summary')
    rows.push({
      title, link,
      ...(date === undefined ? {} : { publishedAt: date }),
      ...(summary.length === 0 ? {} : { summary }),
    })
  }
  return rows
}
