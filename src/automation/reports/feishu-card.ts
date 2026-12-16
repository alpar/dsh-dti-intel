/**
 * The Feishu card's one definition: header, subtitle, note, and the argument
 * list every caller hands to the delivery script.
 *
 * The card used to be assembled inside the send script alone. The
 * settings page's "send test" button ran that script, so it showed the plugin's
 * current card — but an unattended run copied whatever script it found in an
 * older run's `_work/` directory and ran that, and the two cards drifted: the
 * same report arrived with a task-derived title and a date-less subtitle. One
 * component, imported by the script and by every caller that composes a
 * delivery, is the fix: a real run and the test button now differ only in
 * `--dry-run`.
 *
 * Pure functions over given values — no file system, no host imports — so the
 * page service, the prompt builder and the CLI can all use them, and tests can
 * pin the card without touching a report file.
 */
import {
  REPORT_TITLE_EMOJI,
  buildReportTitle,
  reportHeading,
  reportPeriodToken,
} from './report-contract.js'

/** The scheduling facts a card needs; a `TaskTrigger` satisfies this shape. */
export interface CardSchedule {
  cadence?: unknown
  time?: unknown
  weekdays?: unknown
  dayOfMonth?: unknown
  timeZone?: unknown
}

/** Weekday names indexed the way the trigger stores them (0 = Sunday). */
const WEEKDAY_NAMES = ['日', '一', '二', '三', '四', '五', '六']

/** The fixed lead of every card subtitle. */
export const CARD_SUBTITLE_PREFIX = 'DSH 自动生成'

/** The footer line every DTI card carries; names the plugin as it ships today. */
export const CARD_NOTE = '本条由 DTi 新闻情报站自动化任务发送'

/**
 * One card line. Header text is plain_text and multi-part cards append "（i/N）",
 * so a long heading is cut here rather than wrapping into two rows.
 */
export const CARD_TITLE_MAX = 100

/** Where the card title came from, for logging and tests. */
export type CardTitleSource = 'override' | 'heading' | 'task'

/**
 * The schedule in card words: `每日 08:00`, `每周一 09:00`, `每月 1 日 10:00`,
 * `每月末 10:00`.
 *
 * The card keeps this compact form (no time zone, no raw cron) because the
 * subtitle is one line beside the generation stamp; the tasks page uses
 * `describeTrigger` for the fuller form with the zone and unknown kinds.
 * @param schedule - the task trigger, or nothing for an unscheduled delivery.
 * @returns the label, or '' when the trigger names no cadence.
 */
export function triggerLabel(schedule: CardSchedule | null | undefined): string {
  const trigger = schedule && typeof schedule === 'object' ? schedule : {}
  const time = String(trigger.time || '').trim()
  const cadence = String(trigger.cadence || '').trim()
  if (cadence === 'daily') return time ? '每日 ' + time : '每日'
  if (cadence === 'weekly') {
    const days = Array.isArray(trigger.weekdays)
      ? (trigger.weekdays as unknown[]).map(Number).filter(day => day >= 1 && day <= 7)
      : []
    const first = days.length > 0 ? Math.min(...days) : 1
    const name = WEEKDAY_NAMES[first % 7]
    return time ? '每周' + name + ' ' + time : '每周' + name
  }
  if (cadence === 'monthly') {
    const declared = trigger.dayOfMonth
    const day = declared === 'last'
      ? '每月末'
      : (typeof declared === 'number' && declared >= 1 ? '每月 ' + declared + ' 日' : '每月 1 日')
    return time ? day + ' ' + time : day
  }
  return time
}

/**
 * A local wall-clock stamp: `YYYY-MM-DD HH:mm`.
 *
 * en-CA with `hourCycle: 'h23'` is the only locale-independent way to get
 * zero-padded 24-hour parts; `zh-CN` renders midnight as 24:00.
 * @param date - the instant to stamp.
 * @param timeZone - IANA zone of the task; an unusable zone falls back to the host's.
 */
export function stampText(date: Date | number | string, timeZone?: unknown): string {
  const instant = date instanceof Date ? date : new Date(date)
  const at = Number.isNaN(instant.getTime()) ? new Date() : instant
  const zone = String(timeZone || '').trim()
  const parts = formatParts(at, zone)
  const pick = (type: string): string => (parts.find(part => part.type === type) || {}).value || ''
  return pick('year') + '-' + pick('month') + '-' + pick('day') + ' ' + pick('hour') + ':' + pick('minute')
}

/** Date parts, falling back to the host zone when the declared zone is unusable. */
function formatParts(at: Date, zone: string): Intl.DateTimeFormatPart[] {
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }
  try {
    return new Intl.DateTimeFormat('en-CA', zone ? { ...options, timeZone: zone } : options).formatToParts(at)
  } catch {
    // A stored task may name a zone this runtime no longer knows. The card still
    // has to say when the report was written, so the stamp degrades instead of
    // throwing the whole delivery away.
    return new Intl.DateTimeFormat('en-CA', options).formatToParts(at)
  }
}

/**
 * The card title: the report's own opening heading, verbatim.
 *
 * Card and page must show the same words. The task-derived form
 * (`📰 <task name> <period>`) argued with the report whenever the task table was
 * unreadable — the header said `DTi情报站` while the report said
 * `数字孪生日报 2026-12-10`. It survives only as the fallback for a body with no
 * h1/h2, which no template produces.
 * @param content - the report body.
 * @param fallback - the task-derived title, used when the body has no heading.
 */
export function titleFromReport(content: unknown, fallback: string): { title: string; source: CardTitleSource } {
  const heading = reportHeading(content)
  if (heading === undefined) return { title: fallback, source: 'task' }
  const text = heading.text.length > CARD_TITLE_MAX
    ? heading.text.slice(0, CARD_TITLE_MAX - 1).trimEnd() + '…'
    : heading.text
  return { title: text, source: 'heading' }
}

/**
 * The task-derived title, for a report whose body opens without a heading.
 * @param reportName - the report filename (or path); its period token is kept.
 * @param taskName - the task's own name; `DTi情报站` when unknown.
 */
export function taskTitle(reportName: unknown, taskName: unknown): string {
  const name = String(taskName || '').trim() || 'DTi情报站'
  const period = reportPeriodToken(reportName) || ''
  return buildReportTitle(name, period, REPORT_TITLE_EMOJI)
}

/**
 * The subtitle: `DSH 自动生成 · <schedule> · <when the report was written>`.
 *
 * The stamp is the report file's mtime, not the send time: a card re-sent the
 * next morning still says when the report was actually produced. The schedule
 * label is dropped when the caller knows no trigger, so a manual send from an
 * unknown task reads `DSH 自动生成 · 2026-12-11 09:41` instead of guessing.
 * @param input.reportMtime - the report file's modification time.
 * @param input.schedule - the task trigger, when known.
 * @param input.scheduleLabel - an already-formatted label; wins over `schedule`
 *   so the CLI can pass what the prompt builder composed.
 * @param input.timeZone - stamp zone; wins over the trigger's own zone.
 * @param input.override - an explicit subtitle; used verbatim, no parts added.
 */
export function subtitleText(input: {
  reportMtime: Date | number | string
  schedule?: CardSchedule | null
  scheduleLabel?: string
  timeZone?: string
  override?: string
}): string {
  const override = String(input.override || '').trim()
  if (override) return override
  const schedule = input.schedule && typeof input.schedule === 'object' ? input.schedule : null
  const zone = String(input.timeZone || schedule?.timeZone || '').trim()
  // Order: prefix, frequency, then the report's own time. The frequency answers
  // "how often does this arrive", which a reader asks before "when was this one
  // written"; putting the stamp last also keeps the timestamp at the end, where
  // a fixed-width date reads as the closing fact of the line.
  const label = String(input.scheduleLabel || '').trim() || triggerLabel(schedule)
  const parts = [CARD_SUBTITLE_PREFIX]
  if (label) parts.push(label)
  parts.push(stampText(input.reportMtime, zone))
  return parts.join(' · ')
}

/** What the card says; the script and the page both read only this. */
export interface CardMeta {
  title: string
  subtitle: string
  note: string
  titleSource: CardTitleSource
}

/**
 * Compose the whole card header from one report and one task.
 * @param input.content - the report body.
 * @param input.reportName - filename, for the fallback title's period.
 * @param input.reportMtime - the report file's modification time.
 * @param input.schedule - the task trigger, when known.
 * @param input.scheduleLabel - an already-formatted schedule label.
 * @param input.timeZone - the stamp zone, when the caller knows it directly.
 * @param input.titleOverride - an explicit title; used verbatim.
 * @param input.subtitleOverride - an explicit subtitle; used verbatim.
 * @param input.note - footer text; defaults to the standard note.
 */
export function cardMeta(input: {
  content?: unknown
  reportName?: unknown
  reportMtime: Date | number | string
  schedule?: CardSchedule | null
  scheduleLabel?: string
  timeZone?: string
  taskName?: unknown
  titleOverride?: unknown
  subtitleOverride?: unknown
  note?: unknown
}): CardMeta {
  const fallback = taskTitle(input.reportName, input.taskName)
  const fromReport = titleFromReport(input.content, fallback)
  const override = String(input.titleOverride || '').trim()
  const title = override || fromReport.title
  return {
    title,
    subtitle: subtitleText({
      reportMtime: input.reportMtime,
      schedule: input.schedule,
      scheduleLabel: input.scheduleLabel,
      timeZone: input.timeZone,
      override: typeof input.subtitleOverride === 'string' ? input.subtitleOverride : '',
    }),
    note: String(input.note || '').trim() || CARD_NOTE,
    titleSource: override ? 'override' : fromReport.source,
  }
}

/** Everything a delivery needs; the card is composed from it by the script. */
export interface DeliveryInput {
  /** Absolute path to the shipped script. */
  scriptPath: string
  /** Report file to deliver. */
  reportPath: string
  /** The task trigger, for the subtitle's schedule label. */
  schedule?: CardSchedule | null
  /** Delivery target chat id; the script falls back to its own state. */
  chat?: string
  /** Compose but do not send. */
  dryRun?: boolean
}

/**
 * The argument list for one delivery, in a stable order.
 *
 * Both callers build their command through this: the page's test push and the
 * run prompt. A test that compares them therefore proves the two paths send the
 * same card instead of describing it twice. The trigger travels as facts
 * (`--schedule` label, `--time-zone`) because the script is a standalone
 * process: it cannot read the task table, which lives in the host's storage
 * domain.
 * @param input - the delivery facts.
 * @returns argv entries, already split, so no shell quoting is involved.
 */
export function deliveryArgs(input: DeliveryInput): string[] {
  const args = ['--report', input.reportPath]
  const label = triggerLabel(input.schedule)
  if (label) args.push('--schedule', label)
  const zone = String(input.schedule?.timeZone || '').trim()
  if (zone) args.push('--time-zone', zone)
  if (input.chat) args.push('--chat', input.chat)
  if (input.dryRun) args.push('--dry-run')
  return args
}

/** Quote one argv entry the way a reader (or an agent's shell) needs it. */
function quoteArg(value: string): string {
  return /[\s"'$`\\]/.test(value) ? '"' + value.replace(/(["\\])/g, '\\$1') + '"' : value
}

/**
 * The delivery command as one line a caller can copy verbatim.
 * @param input - the delivery facts.
 * @returns `node "<script>" --report …`.
 */
export function deliveryCommandLine(input: DeliveryInput): string {
  return [quoteArg('node'), quoteArg(input.scriptPath), ...deliveryArgs(input).map(quoteArg)].join(' ')
}
