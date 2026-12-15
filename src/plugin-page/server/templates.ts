/**
 * Template discovery and timing parsing for the Templates tab. Templates are
 * plain JSON files or markdown files with frontmatter; both are normalized to
 * the same row shape, and a template is only offered when it declares the
 * fields a task needs.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CATEGORIES as TASK_CATEGORIES } from '../../automation/tasks/task-model.js'

/** The timing union the host schedule service accepts. */
export interface TemplateTiming {
  kind: string
  [key: string]: unknown
}

/** Frontmatter/JSON template metadata. Values stay unknown until narrowed. */
export interface TemplateMeta {
  id?: unknown
  title?: unknown
  summary?: unknown
  category?: unknown
  trigger?: unknown
  timeZone?: unknown
  timezone?: unknown
  prompt?: unknown
  builtin?: unknown
  cadence?: unknown
  time?: unknown
  weekdays?: unknown
  dayOfMonth?: unknown
  output?: unknown
  variables?: unknown
  instruction?: unknown
  version?: unknown
  description?: unknown
  timing?: unknown
  [key: string]: unknown
}

export interface TemplateRow {
  id: string
  version?: number
  title: string
  summary: string
  category: string
  trigger: string
  timeZone: string
  prompt?: string
  builtin: boolean
  cadence?: string
  time?: string
  weekdays?: number[]
  dayOfMonth?: number | 'last'
  output?: string
  variables?: string[]
  instruction?: string
  body?: string
  source?: string
  timing: TemplateTiming
}

export interface ParsedFrontmatter {
  meta: TemplateMeta
  body: string
}

interface TimingWindow {
  time?: unknown
  time_zone?: unknown
  timeZone?: unknown
  weekdays?: unknown
}

interface TimingLike {
  kind?: unknown
  weekly?: TimingWindow | null
  daily?: TimingWindow | null
  time_zone?: unknown
  timeZone?: unknown
}

/**
 * CapGen template order: daily -> weekly -> monthly -> once, then title.
 * Used by both the JSON and markdown template lists so the UI order is stable.
 */
export function compareTemplates(a: TemplateRow | null | undefined, b: TemplateRow | null | undefined): number {
  const order: Record<string, number> = { daily: 0, weekly: 1, monthly: 2, cron: 2, once: 3, at: 3 }
  const cadenceOf = (row: TemplateRow | null | undefined): string => String(row?.cadence ?? row?.timing?.kind ?? '').toLowerCase()
  const ac = order[cadenceOf(a)] ?? 9
  const bc = order[cadenceOf(b)] ?? 9
  if (ac !== bc) return ac - bc
  const title = String(a?.title ?? '').localeCompare(String(b?.title ?? ''))
  if (title !== 0) return title
  return String(a?.id ?? '').localeCompare(String(b?.id ?? ''))
}

/**
 * Templates are plain JSON files under <root>/templates. A template is only
 * offered when it parses and declares a title and a prompt.
 */
export function listTemplates(templateRoot: string): TemplateRow[] {
  if (!existsSync(templateRoot)) return []
  const rows: TemplateRow[] = []
  for (const name of readdirSync(templateRoot)) {
    if (!name.endsWith('.json')) continue
    try {
      const parsed: unknown = JSON.parse(readFileSync(join(templateRoot, name), 'utf8'))
      if (!parsed || typeof parsed !== 'object') continue
      const source = parsed as TemplateMeta
      if (!source.title || !source.prompt) continue
      const timeZone = String(source.timeZone ?? 'Asia/Shanghai')
      // Resolve the timing once and mirror its clock/weekdays onto the row. The
      // template catalog and the task definitions read `row.cadence`/`row.time`,
      // not `row.timing`; a JSON template that only declares cadence+time would
      // otherwise lose its clock and fall back to the default schedule.
      const timing = templateTiming(parsed, timeZone)
      const windows = timing as { kind: string; daily?: { time?: unknown }; weekly?: { time?: unknown; weekdays?: unknown } }
      const window = timing.kind === 'weekly' ? windows.weekly : windows.daily
      const cadence = String(source.cadence ?? timing.kind ?? 'daily')
      const time = String(source.time ?? window?.time ?? '08:00').slice(0, 5)
      const sourceWeekdays = Array.isArray(source.weekdays)
        ? (source.weekdays as unknown[]).map(Number).filter(d => d >= 1 && d <= 7)
        : []
      const timingWeekdays = Array.isArray(windows.weekly?.weekdays)
        ? (windows.weekly!.weekdays as unknown[]).map(Number).filter(d => d >= 1 && d <= 7)
        : []
      rows.push({
        id: name.replace(/\.json$/, ''),
        // A JSON template may declare a revision too; without it every edit
        // looked like version 1 and no task could tell it had gone stale.
        version: Number.isFinite(Number(source.version)) && Number(source.version) > 0 ? Number(source.version) : 1,
        title: String(source.title),
        summary: String(source.summary ?? ''),
        category: taskCategoryKey(source.category, cadence),
        trigger: String(source.trigger ?? ''),
        timeZone,
        cadence,
        time,
        weekdays: sourceWeekdays.length > 0 ? sourceWeekdays : timingWeekdays,
        dayOfMonth: timingDayOfMonth(timing),
        // The deliverable path is a first-class field in both template formats;
        // without it a JSON template's report had no declared destination.
        output: String(source.output ?? ''),
        // The row is only listed when a prompt exists; dropping it here would
        // force the caller to fall back to the one-line summary as the task
        // instruction, which is a different (much weaker) prompt.
        prompt: String(source.prompt),
        builtin: source.builtin === true,
        // A template is only addable when it resolves to a timing the host
        // accepts. Deriving it here (not in the browser) keeps one source of
        // truth and lets the rule be unit-tested without a host.
        timing,
      })
    } catch {
      continue
    }
  }
  // Markdown templates are richer (frontmatter + body), so they win on id clash.
  const merged = new Map<string, TemplateRow>()
  for (const row of rows) merged.set(row.id, row)
  for (const row of listMarkdownTemplates(templateRoot)) merged.set(row.id, row)
  return [...merged.values()].sort((a, b) => {
    if (a.builtin !== b.builtin) return a.builtin ? -1 : 1
    return compareTemplates(a, b)
  })
}

/**
 * Turn a template into the timing union the schedule service accepts.
 * Templates written by hand carry a human "trigger" line, so the clock and the
 * weekday set are parsed back out of it instead of being retyped. Returns null
 * when nothing usable can be derived: the caller then hides the add button
 * rather than sending a rule the host will reject.
 */
/** Read the day-of-month back out of a resolved timing, so a row can carry it. */
export function timingDayOfMonth(timing: unknown): number | 'last' | undefined {
  const t = (timing && typeof timing === 'object' ? timing : {}) as {
    kind?: unknown
    cron?: { expression?: unknown }
  }
  if (t.kind !== 'cron' || !t.cron) return undefined
  const parts = String(t.cron.expression || '').trim().split(/\s+/)
  if (parts.length < 3) return undefined
  const dom = parts[2]
  if (dom === 'L') return 'last'
  const day = Number(dom)
  return Number.isFinite(day) && day >= 1 && day <= 31 ? day : undefined
}

export function templateTiming(parsed: unknown, fallbackZone?: string): TemplateTiming {
  const source = (parsed && typeof parsed === 'object' ? parsed : {}) as TemplateMeta
  const zone = String(source.timeZone || fallbackZone || 'Asia/Shanghai')
  // Explicit structured timing always wins over the display string. A listed
  // row carries this, and re-deriving from it would drop the cadence and fall
  // back to daily — so the resolved value is returned as-is.
  const explicit = source.timing
  if (explicit && typeof explicit === 'object' && (explicit as TemplateTiming).kind) {
    return explicit as TemplateTiming
  }
  // Markdown frontmatter states the rule directly (cadence + time + weekdays);
  // JSON templates only have a human trigger line. Honour the explicit shape
  // first so a monthly template is not flattened into a daily one.
  if (source.cadence) {
    const cadence = String(source.cadence)
    const clockValue = String(source.time || '08:00')
    const clockMatch = /^(\d{1,2}):(\d{2})/.exec(clockValue)
    const clock = clockMatch ? pad2(Number(clockMatch[1])) + ':' + clockMatch[2] + ':00' : '08:00:00'
    if (cadence === 'monthly') {
      const day = Math.min(31, Math.max(1, Number(source.dayOfMonth) || 1))
      // Cron order is minute hour day-of-month.
      const minute = clock.slice(3, 5)
      const hour = String(Number(clock.slice(0, 2)))
      return { kind: 'cron', cron: { expression: minute + ' ' + hour + ' ' + day + ' * *', time_zone: zone } }
    }
    if (cadence === 'weekly') {
      const weekdays = Array.isArray(source.weekdays)
        ? [...new Set((source.weekdays as unknown[]).map(Number).filter(d => d >= 1 && d <= 7))].sort((a, b) => a - b)
        : []
      if (weekdays.length > 0) return { kind: 'weekly', weekly: { time: clock, time_zone: zone, weekdays } }
      return { kind: 'daily', daily: { time: clock, time_zone: zone } }
    }
    return { kind: 'daily', daily: { time: clock, time_zone: zone } }
  }
  const trigger = String(source.trigger || '')
  const clock = /(\d{1,2}):(\d{2})/.exec(trigger)
  const time = clock ? pad2(Number(clock[1])) + ':' + clock[2] : '08:00'
  // Monthly first: "每月1日" also contains a weekday-looking 日, so the monthly
  // test has to run before the weekday parse or it would be read as Sunday.
  const monthlyDay = dayOfMonthFromTrigger(trigger)
  if (monthlyDay !== null) {
    // Cron order is minute hour day-of-month.
    const cronMinute = time.slice(3, 5)
    const cronHour = String(Number(time.slice(0, 2)))
    return { kind: 'cron', cron: { expression: cronMinute + ' ' + cronHour + ' ' + monthlyDay + ' * *', time_zone: zone } }
  }
  const weekdays = weekdaysFromTrigger(trigger)
  if (weekdays.length > 0) return { kind: 'weekly', weekly: { time: time + ':00', time_zone: zone, weekdays } }
  return { kind: 'daily', daily: { time: time + ':00', time_zone: zone } }
}

/**
 * "每月1日 09:00" and "每月 15 号" both name a day of month. Returns null when
 * the text is not monthly, so the weekday and daily paths stay unaffected.
 */
export function dayOfMonthFromTrigger(trigger: unknown): number | null {
  const text = String(trigger || '')
  if (!/每\s*个?\s*月|月\s*\d+\s*[日号]/.test(text)) return null
  const match = /月\s*(\d{1,2})\s*[日号]/.exec(text)
  if (!match) return null
  const day = Number(match[1])
  return day >= 1 && day <= 31 ? day : null
}

const WEEKDAY_TOKENS: Readonly<Record<string, number>> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 7, 天: 7 }

/** "每周一、周三" and "每周一,周三" both yield [1, 3]; "每天" yields []. */
export function weekdaysFromTrigger(trigger: unknown): number[] {
  const text = String(trigger || '')
  if (!/每\s*周|周[一二三四五六日天]/.test(text)) return []
  const found = new Set<number>()
  for (const [, day] of text.matchAll(/周\s*([一二三四五六日天])/g)) {
    const value = WEEKDAY_TOKENS[day]
    if (value) found.add(value)
  }
  return [...found].sort((a, b) => a - b)
}

function pad2(value: number): string {
  const text = String(Number(value) || 0)
  return text.length >= 2 ? text : '0' + text
}

/** Clamp a structured timing to the two shapes this page can edit. */
export function normalizeTiming(timing: unknown, fallbackZone?: string): TemplateTiming {
  // The zone lives inside the kind object ("weekly.time_zone"), not at the top
  // level: reading only the outer field silently replaced an explicit UTC rule
  // with the caller's default.
  const source = timing as TimingLike
  const inner = source?.kind === 'weekly' ? source.weekly : source?.daily
  const zone = String(inner?.time_zone || inner?.timeZone || source?.time_zone || source?.timeZone || fallbackZone || 'Asia/Shanghai')
  if (source.kind === 'weekly') {
    const weekdays = Array.isArray(source.weekly?.weekdays)
      ? [...new Set((source.weekly.weekdays as unknown[]).map(Number).filter(d => d >= 1 && d <= 7))].sort((a, b) => a - b)
      : []
    const time = normalizeClock(source.weekly?.time)
    if (weekdays.length > 0) return { kind: 'weekly', weekly: { time, time_zone: zone, weekdays } }
    return { kind: 'daily', daily: { time, time_zone: zone } }
  }
  return { kind: 'daily', daily: { time: normalizeClock(source.daily?.time), time_zone: zone } }
}

/** Host stores "HH:mm:ss.SSS"; a bare "HH:mm" would be rejected. */
export function normalizeClock(value: unknown): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(value || ''))
  if (!match) return '08:00:00'
  return pad2(Number(match[1])) + ':' + match[2] + ':00'
}

/**
 * Markdown templates carry frontmatter (cadence, output, variables)
 * and a body with {{placeholders}}. They are the richer source, so they win over
 * a JSON template with the same id.
 */
export function listMarkdownTemplates(dir: string): TemplateRow[] {
  if (!existsSync(dir)) return []
  const rows: TemplateRow[] = []
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.md')) continue
    let text = ''
    try { text = readFileSync(join(dir, name), 'utf8') } catch { continue }
    const parsed = parseFrontmatter(text)
    const meta = parsed.meta
    if (!meta.id || !meta.title || !meta.cadence) continue
    rows.push({
      id: String(meta.id),
      // A task is created from a template and records which revision it came
      // from, so a later template edit can be told apart from a stale task.
      version: Number.isFinite(Number(meta.version)) ? Number(meta.version) : 1,
      title: String(meta.title),
      summary: String(meta.description || ''),
      // `category` is the task-category key (daily/weekly/monthly/research/…),
      // not a display label. It reaches the task model, whose whitelist rejects
      // anything else and silently falls back to DEFAULT_CATEGORY — which is how
      // every markdown template ended up painted as "research".
      category: taskCategoryKey(meta.category, meta.cadence),
      trigger: describeCadence(meta),
      timeZone: String(meta.timezone || 'Asia/Shanghai'),
      builtin: true,
      cadence: String(meta.cadence),
      time: String(meta.time || '08:00'),
      weekdays: Array.isArray(meta.weekdays) ? (meta.weekdays as unknown[]).map(Number) : [],
      dayOfMonth: timingDayOfMonth(templateTiming(meta, String(meta.timezone || 'Asia/Shanghai'))),
      output: String(meta.output || ''),
      variables: Array.isArray(meta.variables) ? (meta.variables as unknown[]).map(String) : [],
      // The user-facing order is the authored `instruction` in the frontmatter.
      // The body below is plugin-owned execution scaffolding and must never be
      // promoted to the order: it carries the run header, run_id, the pipeline
      // root and the wave plan, all of which prompt-builder emits itself, so
      // folding it in duplicated the whole prompt and showed the user a run
      // transcript where their own instruction belongs (CapGen keeps the two
      // apart: `instruction` is the order, the runner owns the scaffolding).
      // The body remains the fallback for a template that only has a body.
      instruction: String(meta.instruction || '').trim() || (parsed.body ? parsed.body.trim() : ''),
      body: parsed.body,
      source: 'markdown',
      // The add button is disabled without a usable timing, so the row has to
      // carry one — deriving it here keeps the browser from guessing.
      timing: templateTiming(meta, String(meta.timezone || 'Asia/Shanghai')),
    })
  }
  return rows
}

/**
 * The task-category key a template row carries.
 *
 * Frontmatter may state a category outright; otherwise the cadence is the key.
 * Anything outside the task model's whitelist resolves to 'daily', so the row
 * and the resolved task agree instead of the task silently becoming 'research'.
 */
export function taskCategoryKey(category: unknown, cadence: unknown): string {
  const explicit = String(category || '')
  if (TASK_CATEGORIES.includes(explicit)) return explicit
  const fromCadence = String(cadence || '')
  return TASK_CATEGORIES.includes(fromCadence) ? fromCadence : 'daily'
}

/** Human trigger line rebuilt from cadence fields, never hand-written. */
export function describeCadence(meta: TemplateMeta | null | undefined): string {
  const time = String(meta?.time || '08:00')
  const cadence = String(meta?.cadence || 'daily')
  if (cadence === 'weekly') {
    const names: Record<number, string> = { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '日' }
    const days = Array.isArray(meta?.weekdays) && meta.weekdays.length > 0 ? (meta.weekdays as unknown[]).map(Number) : [1]
    return '每周' + days.map(d => names[d] || '一').join('、') + ' ' + time
  }
  if (cadence === 'monthly') {
    // Read the declared day: a template that fires on the 15th was described as
    // "每月 1 日", so the card contradicted the schedule it actually ran on.
    if (meta?.dayOfMonth === 'last') return '每月月末 ' + time
    const day = String(Number(meta?.dayOfMonth) || 1)
    return '每月 ' + day + ' 日 ' + time
  }
  return '每天 ' + time
}

/** Minimal frontmatter reader: key: value, and [a, b] lists. */
export function parseFrontmatter(text: unknown): ParsedFrontmatter {
  const lines = String(text || '').split(/\r?\n/)
  if (lines[0] !== '---') return { meta: {}, body: String(text || '').trim() }
  let end = -1
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i] === '---') { end = i; break }
  }
  if (end < 0) return { meta: {}, body: String(text || '').trim() }
  const meta: TemplateMeta = {}
  for (const line of lines.slice(1, end)) {
    const at = line.indexOf(':')
    if (at <= 0) continue
    const key = line.slice(0, at).trim()
    const raw = line.slice(at + 1).trim()
    if (raw.startsWith('[') && raw.endsWith(']')) {
      const inner = raw.slice(1, -1).trim()
      meta[key] = inner.length === 0 ? [] : inner.split(',').map(item => item.trim().replace(/^["']|["']$/g, ''))
    } else {
      meta[key] = raw.replace(/^["']|["']$/g, '')
    }
  }
  return { meta, body: lines.slice(end + 1).join('\n').trim() }
}

/** Placeholders still present after rendering. */
export function unresolvedPlaceholders(text: unknown): string[] {
  const found: string[] = []
  const re = /\{\{([a-zA-Z0-9_]+)\}\}/g
  let match: RegExpExecArray | null
  while ((match = re.exec(String(text || ''))) !== null) {
    if (!found.includes(match[1])) found.push(match[1])
  }
  return found
}
