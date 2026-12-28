/**
 * Parsing and derived data for monitor reports (the v4 "画报系列" renderer).
 *
 * Kept apart from report-monitor.ts so the renderer file stays focused on HTML:
 * this module owns the Markdown field-line contract, grouped view models,
 * amount/date/deadline helpers and the source/quality panel parsers.
 */
export interface MonitorInput {
  title?: unknown
  markdown?: unknown
  date?: unknown
  issue?: unknown
}

export type GroupKey = 'tender' | 'award' | 'mixed' | 'correction' | 'patent' | 'other'
export type FieldKey =
  | 'code' | 'buyer' | 'winner' | 'region' | 'amount' | 'published' | 'deadline'
  | 'summary' | 'link' | 'pub' | 'applicant' | 'inventor' | 'filing' | 'pubdate'
  | 'ptype' | 'domain' | 'platform' | 'project'

export interface MonitorLink { label: string; href: string }

export interface MonitorEntry {
  /** Position in the file, used as a stable tiebreaker when sorting by amount. */
  index: number
  title: string
  code: string
  region: string
  fields: Partial<Record<FieldKey, string>>
  links: MonitorLink[]
  /** Unrecognised prose lines of the entry block (legacy narrative body). */
  body: string
  legacy: boolean
}

export interface MonitorSection {
  heading: string
  kind: 'group' | 'source' | 'quality' | 'other'
  group: GroupKey
  lines: string[]
  entries: MonitorEntry[]
}

export interface MonitorDocument {
  rawTitle: string
  preamble: string[]
  sections: MonitorSection[]
  isPatent: boolean
}

export interface GroupView {
  key: GroupKey
  heading: string
  entries: MonitorEntry[]
}

/** Normalise a field label: drop markdown/spaces, fold the full-width slash. */
export function normLabel(label: string): string {
  return label
    .replace(/\*\*/g, '')
    .replace(/[ \t\u3000]+/g, '')
    .replace(/／/g, '/')
    .replace(/[：:]$/g, '')
    .trim()
}

export const FIELD_ALIASES: Readonly<Record<string, FieldKey>> = {
  '项目编号': 'code', '项目编码': 'code', '招标编号': 'code', '招标项目编号': 'code',
  '采购编号': 'code', '采购项目编号': 'code', '编号': 'code', '项目名称': 'project',
  '采购人': 'buyer', '招标人': 'buyer', '采购人/招标人': 'buyer', '招标人/采购人': 'buyer',
  '采购单位': 'buyer', '招标单位': 'buyer', '采购人/招标代理': 'buyer',
  '中标人': 'winner', '中标单位': 'winner', '中标供应商': 'winner', '成交供应商': 'winner',
  '中标人/成交供应商': 'winner', '中标人/供应商': 'winner', '供应商': 'winner',
  '所在地': 'region', '地区': 'region', '区域': 'region', '省份': 'region', '省市区': 'region',
  '预算': 'amount', '控制价': 'amount', '预算/控制价': 'amount', '预算/最高限价': 'amount',
  '最高限价': 'amount', '中标金额': 'amount', '中标价': 'amount', '成交金额': 'amount',
  '合同金额': 'amount', '金额': 'amount', '投资估算': 'amount', '中标(成交)金额': 'amount',
  '发布日期': 'published', '发布时间': 'published', '公告日期': 'published',
  '公告发布日期': 'published', '中标日期': 'published', '中标公告日': 'published',
  '结果公告日': 'published', '中标结果公告日': 'published', '成交公告日': 'published',
  '更正日期': 'published', '发布日': 'published',
  '截止时间': 'deadline', '投标截止': 'deadline', '投标截止时间': 'deadline',
  '响应截止': 'deadline', '响应截止时间': 'deadline', '报价截止': 'deadline',
  '报价截止时间': 'deadline', '截止日期': 'deadline', '开标时间': 'deadline',
  '摘要': 'summary', '内容摘要': 'summary', '摘要要点': 'summary', '建设内容': 'summary',
  '数字孪生相关建设内容': 'summary', '技术要点': 'summary', '关联点': 'summary',
  '更正内容': 'summary', '更正/延期内容': 'summary', '更正/澄清内容': 'summary',
  '变更内容': 'summary', '主要内容': 'summary', '内容': 'summary', '要点': 'summary',
  '原文': 'link', '原文链接': 'link', '来源': 'link', '来源链接': 'link', '原文地址': 'link',
  '公开号': 'pub', '公开(公告)号': 'pub', '公开（公告）号': 'pub', '专利号': 'pub',
  '公告号': 'pub', '公开号/公告号': 'pub', '专利公开号': 'pub',
  '申请人': 'applicant', '申请人/权利人': 'applicant', '专利权人': 'applicant', '申请人/发明人': 'applicant',
  '发明人': 'inventor', '发明人/设计人': 'inventor',
  '申请日': 'filing', '申请日期': 'filing',
  '公开日': 'pubdate', '公开日期': 'pubdate', '授权公告日': 'pubdate',
  '公开(公告)日': 'pubdate', '公开（公告）日': 'pubdate', '公开/公告日': 'pubdate',
  '公开日/公告日': 'pubdate', '公告日': 'pubdate', '公开公告日': 'pubdate',
  '类型': 'ptype', '公开类型': 'ptype', '阶段': 'ptype', '专利类型': 'ptype',
  '领域': 'domain', '覆盖领域': 'domain', '主领域': 'domain',
  '来源平台': 'platform', '来源平台名': 'platform', '平台': 'platform',
}

export function escapeHtml(text: unknown): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

export function plainText(text: unknown): string {
  return String(text ?? '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Tiny Markdown inline renderer: only **bold** and http(s) links. */
export function inline(text: unknown): string {
  let out = escapeHtml(String(text ?? '').replace(/\r?\n+/g, ' '))
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_whole, label: string, encoded: string) => {
    const href = encoded.replace(/&amp;/g, '&')
    if (!/^https?:\/\//i.test(href)) return label
    return '<a href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>'
  })
  return out
}

export function findLinks(text: string): MonitorLink[] {
  const links: MonitorLink[] = []
  const seen = new Set<string>()
  const re = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g
  let match: RegExpExecArray | null
  while ((match = re.exec(text)) !== null) {
    const href = match[2].replace(/&amp;/g, '&')
    if (seen.has(href)) continue
    seen.add(href)
    links.push({ label: plainText(match[1]).replace(/^来源[:：]\s*/, '') || '原文', href })
  }
  if (links.length === 0) {
    const bare = /https?:\/\/[^\s)）]+/.exec(text)
    if (bare !== null) links.push({ label: '原文', href: bare[0].replace(/[.,，。;；]+$/, '') })
  }
  return links
}

export function parseFieldLine(line: string): { key: FieldKey; value: string } | undefined {
  let text = line.trim()
  if (!text) return undefined
  text = text.replace(/^[-*+]\s+/, '').trim()
  let label = ''
  let value = ''
  const bold = /^\*\*(.+?)\*\*\s*(.*)$/.exec(text)
  if (bold !== null) {
    label = bold[1]
    value = bold[2].trim()
    if (/^[：:]/.test(value)) value = value.replace(/^[：:]\s*/, '')
    label = label.replace(/[：:]\s*$/, '')
  } else {
    const m = /^([^：:]{1,28})[：:]\s*(.*)$/.exec(text)
    if (m === null) return undefined
    label = m[1]
    value = m[2].trim()
  }
  const key = FIELD_ALIASES[normLabel(label)]
  if (key === undefined) return undefined
  return { key, value }
}

export function dateToken(raw: unknown): string {
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(String(raw ?? ''))
  return m === null ? '' : m[1] + '-' + m[2] + '-' + m[3]
}

export function extractLegacyFields(text: string): Partial<Record<FieldKey, string>> {
  const out: Partial<Record<FieldKey, string>> = {}
  const plain = text.replace(/\*\*/g, '')
  const bold = /\*\*([^*]+)\*\*/g
  let m: RegExpExecArray | null
  while ((m = bold.exec(text)) !== null) {
    if (/[0-9]/.test(m[1]) && /(?:亿元|万元|元|美元|英镑|USD|GBP)/.test(m[1])) {
      out.amount = m[1].trim()
      break
    }
  }
  if (out.amount === undefined) {
    const a = /([0-9][0-9,.]*\s*(?:亿|万)?元)/.exec(plain)
    if (a !== null) out.amount = a[1]
  }
  const pub = /(?:发布日期|发布时间|公告发布日期|中标结果公告日|结果公告日|成交公告日|中标公告日|公告日期|发布日|公开日(?:期)?|授权公告日)\s*[：:为]?\s*(\d{4}-\d{2}-\d{2})/.exec(plain)
  if (pub !== null) out.published = pub[1]
  const deadline = /(?:投标截止(?:时间|日)?|响应截止(?:时间|日)?|报价截止(?:时间|日)?|截止时间|开标时间)\s*[：:为]?\s*(\d{4}-\d{2}-\d{2}(?:\s+\d{1,2}:\d{2})?)/.exec(plain)
  if (deadline !== null) out.deadline = deadline[1]
  return out
}

export function stripNumberPrefix(heading: string): string {
  return heading.replace(/^\d+[.、)]\s*/, '').trim()
}

export function extractParenthesisedCode(title: string): string {
  const m = /[（(]([A-Za-z0-9][A-Za-z0-9\-_\[\]]{4,})[）)]\s*$/.exec(title)
  return m === null ? '' : m[1]
}

export function parseEntry(
  rawHeading: string,
  lines: readonly string[],
  index: number,
  patentDoc: boolean,
  sectionHeading: string,
): MonitorEntry {
  const stripped = stripNumberPrefix(rawHeading)
  let title = stripped
  let legacyRegion = ''
  const dot = title.lastIndexOf(' · ')
  if (dot > 0) {
    legacyRegion = title.slice(dot + 3).trim()
    title = title.slice(0, dot).trim()
  }

  const fields: Partial<Record<FieldKey, string>> = {}
  const bodyLines: string[] = []
  for (const line of lines) {
    if (!line.trim()) continue
    const field = parseFieldLine(line)
    if (field !== undefined) {
      if (fields[field.key] === undefined) fields[field.key] = field.value
    } else {
      bodyLines.push(line.trim())
    }
  }

  const allText = lines.join('\n')
  const legacy = extractLegacyFields(allText)
  // Fill holes from the prose for both legacy and partially-structured entries.
  for (const key of ['amount', 'published', 'deadline'] as const) {
    if (fields[key] === undefined && legacy[key] !== undefined) fields[key] = legacy[key]
  }

  // Legacy patent headings: CN115688286B｜北京航空航天大学｜授权(B)｜CN/CNIPA｜2026-12-15
  const parts = stripped.split(/[｜|]/).map(part => part.trim()).filter(Boolean)
  const patentHeading = patentDoc && parts.length >= 3 && /^[A-Za-z]{2}[A-Za-z0-9]*\d/.test(parts[0])
  if (patentHeading) {
    if (fields.pub === undefined) fields.pub = parts[0]
    if (fields.applicant === undefined && parts[1]) fields.applicant = parts[1]
    if (fields.ptype === undefined && parts[2]) fields.ptype = parts[2]
    if (fields.pubdate === undefined) {
      const day = dateToken(parts.join(' '))
      if (day) fields.pubdate = day
    }
    if (fields.domain === undefined) fields.domain = sectionHeading
    const quoted = /「([^」]+)」/.exec(allText) ?? /“([^”]+)”/.exec(allText)
    title = quoted === null ? parts[0] : quoted[1]
  }

  if (fields.summary === undefined && bodyLines.length > 0) fields.summary = bodyLines.join(' ')
  if (fields.ptype === undefined && patentDoc) {
    const guess = fields.pub ?? ''
    if (/^WO/i.test(guess)) fields.ptype = 'PCT 国际申请'
    else if (/B\d*$/i.test(guess)) fields.ptype = '授权公告'
    else if (/A\d*$/i.test(guess)) fields.ptype = '发明申请'
  }

  const links = fields.link !== undefined ? findLinks(fields.link) : []
  const allLinks = findLinks(allText)
  for (const link of allLinks) if (!links.some(existing => existing.href === link.href)) links.push(link)

  const region = fields.region !== undefined && fields.region.trim() ? fields.region.trim() : legacyRegion
  return {
    index,
    title: title || rawHeading,
    code: (fields.code ?? fields.pub ?? (patentHeading ? parts[0] : '')) || extractParenthesisedCode(title),
    region,
    fields,
    links,
    body: bodyLines.join('\n'),
    legacy: Object.keys(fields).length === 0,
  }
}

export function classifyGroup(heading: string, patentDoc: boolean): GroupKey {
  if (patentDoc) return 'patent'
  if (/更正|澄清|答疑|延期|变更/.test(heading)) return 'correction'
  if (/综合/.test(heading)) return 'mixed'
  if (/中标|成交|候选人|合同|结果/.test(heading)) return 'award'
  if (/招标|采购|磋商|谈判|询比|意向/.test(heading)) return 'tender'
  return 'other'
}

export function classifySection(sec: { heading: string; entries: MonitorEntry[] }): MonitorSection['kind'] {
  if (sec.entries.length > 0) return 'group'
  if (/采集渠道|检索关键词|检索范围|关键词|渠道/.test(sec.heading)) return 'source'
  if (/完整性|缺口|口径|说明|统计|覆盖|备注|风险|限制/.test(sec.heading)) return 'quality'
  return 'other'
}

/** Split a Markdown report into title, preamble and sections (H2 → H3 entries). */
export function parseMonitorReport(markdown: unknown): MonitorDocument {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n')
  let rawTitle = ''
  const preamble: string[] = []
  const sections: MonitorSection[] = []
  let current: { heading: string; lines: string[]; entries: Array<{ heading: string; lines: string[] }> } | null = null
  let entry: { heading: string; lines: string[] } | null = null
  const rawSections: Array<{ heading: string; lines: string[]; entries: Array<{ heading: string; lines: string[] }> }> = []

  for (const line of lines) {
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line.trim())
    if (headingMatch !== null) {
      const level = headingMatch[1].length
      if (level <= 2 && rawTitle === '' && rawSections.length === 0) {
        rawTitle = headingMatch[2].trim()
        continue
      }
      if (level === 2) {
        current = { heading: headingMatch[2].trim(), lines: [], entries: [] }
        rawSections.push(current)
        entry = null
        continue
      }
      if (level === 3 && current !== null) {
        entry = { heading: headingMatch[2].trim(), lines: [] }
        current.entries.push(entry)
        continue
      }
    }
    if (current === null) {
      if (line.trim()) preamble.push(line.trim())
    } else if (entry !== null) {
      entry.lines.push(line)
    } else {
      current.lines.push(line)
    }
  }

  const isPatent = /专利/.test(rawTitle)
    || /(?:^|\n)\s*[-*]?\s*(?:公开号|专利号|申请人)\s*[：:]/.test(String(markdown ?? ''))
    || /^##\s.*(?:公开\s*\/\s*授权|专利)/m.test(String(markdown ?? ''))
  let entryIndex = 0
  for (const raw of rawSections) {
    const entries: MonitorEntry[] = raw.entries.map(item => {
      const parsed = parseEntry(item.heading, item.lines, entryIndex, isPatent, raw.heading)
      entryIndex += 1
      return parsed
    })
    const kind = classifySection({ heading: raw.heading, entries })
    sections.push({
      heading: raw.heading,
      kind,
      group: entries.length > 0 ? classifyGroup(raw.heading, isPatent) : (isPatent ? 'patent' : 'other'),
      lines: raw.lines,
      entries,
    })
  }
  return { rawTitle, preamble, sections, isPatent }
}

/**
 * Whether a body has the watch-list shape, whatever its file is called.
 *
 * The board infers a report's layout from its file name, so a monitor report
 * whose name drifted (an older build shipped no output convention) would fall
 * to the newspaper front page while its body is a watch list. Entries carry
 * the decision: only watch-list entries parse into whitelisted field rows
 * (`公开号：`, `项目编号：`, …), a numbered daily digest does not, so a
 * floor of three structured entries separates the two without a category.
 */
export function monitorShaped(markdown: unknown): boolean {
  const doc = parseMonitorReport(markdown)
  let structured = 0
  for (const section of doc.sections) {
    for (const entry of section.entries) {
      // The summary field is backfilled from the prose for every entry, so it
      // cannot separate a watch list from a digest; the declared field rows do.
      const declared = Object.keys(entry.fields).filter(key => key !== 'summary').length
      if (declared >= 2) structured += 1
    }
  }
  return structured >= 3
}

export const GROUP_META: Readonly<Record<GroupKey, {
  label: string; foot: string; letter: string; color: string
  kpiClass: string; dotClass: string; groupClass: string
}>> = {
  tender: { label: '招投标 / 采购', foot: '公开招标 / 磋商 / 谈判 / 询比', letter: 'A', color: '#4a5f94', kpiClass: 'kpi--tender', dotClass: 'dot--tender', groupClass: 'group--tender' },
  award: { label: '中标 / 成交', foot: '结果公告 / 候选人公示', letter: 'B', color: '#2d7a78', kpiClass: 'kpi--award', dotClass: 'dot--award', groupClass: 'group--award' },
  mixed: { label: '综合类项目', foot: '整体项目含数字孪生模块', letter: 'C', color: '#b8862f', kpiClass: 'kpi--mixed', dotClass: 'dot--mixed', groupClass: 'group--mixed' },
  correction: { label: '更正 / 澄清', foot: '答疑 / 延期 / 变更', letter: 'D', color: '#d8705a', kpiClass: 'kpi--corr', dotClass: 'dot--corr', groupClass: 'group--corr' },
  patent: { label: '专利', foot: '公开与授权公告', letter: 'P', color: '#2b3766', kpiClass: 'kpi--patent', dotClass: 'dot--patent', groupClass: 'group--patent' },
  other: { label: '其他公告', foot: '其他监测条目', letter: '·', color: '#8a6a4e', kpiClass: 'kpi--tender', dotClass: 'dot--tender', groupClass: 'group--tender' },
}

export const GROUP_ORDER: readonly GroupKey[] = ['tender', 'award', 'mixed', 'correction', 'patent', 'other']

export function groupsOf(doc: MonitorDocument): GroupView[] {
  const map = new Map<GroupKey, { heading: string; entries: MonitorEntry[] }>()
  for (const section of doc.sections) {
    if (section.kind !== 'group') continue
    const existing = map.get(section.group)
    if (existing === undefined) map.set(section.group, { heading: section.heading, entries: [...section.entries] })
    else existing.entries.push(...section.entries)
  }
  return GROUP_ORDER.filter(key => map.has(key)).map(key => {
    const found = map.get(key)!
    const sorted = key === 'patent'
      ? found.entries
      : found.entries.map(entry => ({ entry, value: amountOf(entry)?.value ?? -1 })).sort((a, b) => b.value - a.value || a.entry.index - b.entry.index).map(item => item.entry)
    return { key, heading: key === 'patent' ? '公开 / 授权专利' : found.heading, entries: sorted }
  })
}

export interface AmountInfo { value: number | null; num: string; unit: string; note: string; raw: string }

export const AMOUNT_RE = /([0-9][0-9,]*(?:\.[0-9]+)?)\s*(亿元|万元|元)/

export function amountOf(entry: MonitorEntry): AmountInfo | undefined {
  const raw = entry.fields.amount
  if (raw === undefined || raw.trim() === '') return undefined
  const text = raw.replace(/\*\*/g, '').trim()
  const match = AMOUNT_RE.exec(text)
  if (match === null) return { value: null, num: '', unit: '', note: text, raw: text }
  const n = Number(match[1].replace(/,/g, ''))
  const factor = match[2] === '亿元' ? 1e8 : match[2] === '万元' ? 1e4 : 1
  const value = Number.isFinite(n) ? n * factor : null
  let note = ''
  const parentheses = /[（(]([^）)]+)[）)]/.exec(text)
  if (parentheses !== null) note = parentheses[1].trim()
  else {
    const after = text.slice(match.index + match[0].length).replace(/^[；;，,\s]+/, '').trim()
    if (after.length > 0) note = after
  }
  if (value === null) return { value: null, num: '', unit: '', note, raw: text }
  let num: string
  let unit: string
  if (value >= 1e8) { num = String(Number((value / 1e8).toFixed(4))); unit = '亿元' }
  else if (value >= 1e4) { num = String(Number((value / 1e4).toFixed(4))); unit = '万元' }
  else { num = String(Number(value.toFixed(2))); unit = '元' }
  return { value, num, unit, note, raw: text }
}

export function dateOnly(raw: unknown): string {
  const text = plainText(raw)
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(text)
  return m === null ? text : m[1] + '-' + m[2] + '-' + m[3]
}

export function shortDate(raw: unknown): string {
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(String(raw ?? ''))
  return m === null ? '' : m[2] + '-' + m[3]
}

export interface Deadline {
  entry: MonitorEntry
  days: number
  label: string
  time: string
  weekday: string
}

export function deadlineOf(entry: MonitorEntry, reportDate: string): { days: number; label: string; time: string; weekday: string } | undefined {
  const raw = entry.fields.deadline
  if (raw === undefined) return undefined
  const m = /(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/.exec(raw)
  const ref = /^(\d{4})-(\d{2})-(\d{2})$/.exec(reportDate)
  if (m === null || ref === null) return undefined
  const at = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  const base = Date.UTC(Number(ref[1]), Number(ref[2]) - 1, Number(ref[3]))
  const days = Math.round((at - base) / 86_400_000)
  if (!Number.isFinite(days) || days < 0 || days > 30) return undefined
  const weekday = '日一二三四五六'[new Date(at).getUTCDay()]
  const time = m[4] !== undefined && m[5] !== undefined
    ? String(Number(m[4])).padStart(2, '0') + ':' + m[5]
    : ''
  return { days, label: m[2] + '-' + m[3], time, weekday }
}

export function deadlinesOf(doc: MonitorDocument, groups: GroupView[], reportDate: string): Deadline[] {
  const out: Deadline[] = []
  for (const group of groups) {
    if (doc.isPatent || group.key === 'correction') continue
    for (const entry of group.entries) {
      const deadline = deadlineOf(entry, reportDate)
      if (deadline !== undefined) out.push({ entry, ...deadline })
    }
  }
  return out.sort((a, b) => a.days - b.days || a.entry.index - b.entry.index).slice(0, 8)
}

export function patentCategory(entry: MonitorEntry): 'app' | 'grant' | 'pct' | 'other' {
  const type = entry.fields.ptype ?? ''
  const pub = (entry.fields.pub ?? entry.code ?? '').toUpperCase()
  if (/PCT|国际申请|^WO/i.test(type) || /^WO/.test(pub)) return 'pct'
  if (/授权|grant/i.test(type)) return 'grant'
  if (/申请|公开|application/i.test(type)) return 'app'
  if (/B\d*$/.test(pub)) return 'grant'
  if (/A\d*$/.test(pub)) return 'app'
  return 'other'
}

export function bulletItems(lines: readonly string[]): string[] {
  const items: string[] = []
  let current = ''
  const flush = (): void => { if (current.trim()) items.push(current.trim()); current = '' }
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (/^[-*+]\s+/.test(line)) { flush(); current = line.replace(/^[-*+]\s+/, '').trim() }
    else if (current) current += ' ' + line
    else current = line
  }
  flush()
  return items
}

export function splitList(text: string): string[] {
  const out: string[] = []
  let depth = 0
  let buf = ''
  for (const ch of text) {
    if (ch === '（' || ch === '(' || ch === '【' || ch === '[') depth += 1
    if (ch === '）' || ch === ')' || ch === '】' || ch === ']') depth = Math.max(0, depth - 1)
    if (depth === 0 && /[、；;]/.test(ch)) { if (buf.trim()) out.push(buf.trim()); buf = ''; continue }
    buf += ch
  }
  if (buf.trim()) out.push(buf.trim())
  return out
}

export interface SourcePanel { channels: string[]; keywordRows: Array<{ label: string; values: string[] }>; notes: string[] }

export function sourcePanelsOf(doc: MonitorDocument): SourcePanel {
  const panel: SourcePanel = { channels: [], keywordRows: [], notes: [] }
  for (const section of doc.sections) {
    if (section.kind !== 'source') continue
    for (const item of bulletItems(section.lines)) {
      const match = /^\*{0,2}([^：:*]{1,24})\*{0,2}[：:]\s*(.+)$/.exec(item)
      if (match === null) { panel.notes.push(item); continue }
      const label = match[1].replace(/\s+/g, ' ').trim()
      const value = match[2].trim()
      if (/采集渠道|渠道|来源/.test(label)) panel.channels.push(...splitList(value))
      else if (/时间|窗口|过滤|freshness/i.test(label)) panel.notes.push(label + '：' + value)
      else if (/关键词|核心词|同义|变体|交叉词|类型词|领域词|检索词/.test(label)) panel.keywordRows.push({ label, values: splitList(value) })
      else panel.notes.push(label + '：' + value)
    }
  }
  return panel
}

export interface QualityNotes { items: string[]; heading: string }

export function qualityOf(doc: MonitorDocument): QualityNotes {
  const items: string[] = []
  let heading = '完整性说明'
  let found = false
  for (const section of doc.sections) {
    if (section.kind !== 'quality' && section.kind !== 'other') continue
    const list = bulletItems(section.lines)
    if (list.length === 0) continue
    if (!found) { heading = section.heading || heading; found = true }
    items.push(...list)
  }
  return { items, heading }
}
