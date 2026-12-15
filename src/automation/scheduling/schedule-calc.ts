/**
 * Pure trigger-fire computation for DTI's own scheduler (refactor S1).
 *
 * The host schedule entry carries no `nextFireAt` (verified by the E0 probe,
 * docs/dti-probe.md), so the S6 scheduler and the S2 runner need a pure,
 * dependency-free way to answer "when does this trigger fire next?" and "is a
 * fire due right now?". Everything here is a pure function over the DTI
 * trigger shape used by task-model.normalizeTrigger and the templates:
 *
 *   { cadence: 'daily' | 'weekly' | 'monthly' | 'once',
 *     time: 'HH:MM' | 'HH:MM:SS',          (default '08:00')
 *     timeZone: 'Area/City',               (default 'Asia/Shanghai'; the
 *                                           template key `timezone` is accepted)
 *     weekdays: number[],                  (weekly only; ISO 1=Mon .. 7=Sun,
 *                                           default [1]; a JS-getDay 0 for
 *                                           Sunday is mapped to 7 so both
 *                                           conventions work unambiguously)
 *     dayOfMonth: number | 'last',         (monthly only, default 1; months
 *                                           without that day are skipped)
 *     date: 'YYYY-MM-DD' }                 (once only, required)
 *
 * Semantics:
 *   - nextFireAt(trigger, from): the earliest fire instant STRICTLY AFTER
 *     `from`. `once` with a past date returns null (never fires again).
 *   - previousFireAt(trigger, before): the latest fire instant AT OR BEFORE
 *     `before`; null when none exists.
 *   - isDue(trigger, lastFiredAt, now): true iff a fire exists in the window
 *     (lastFiredAt, now]. A never-fired recurring trigger whose occurrence
 *     already passed is due (catch-up); a past `once` that never fired is
 *     likewise due exactly once. `lastFiredAt` accepts Date, epoch ms, or an
 *     ISO string; null/undefined means "never fired".
 *   - DST: a nonexistent wall time (spring-forward gap) resolves to the first
 *     valid instant at or after it — a 02:30 daily task fires at 03:00 local
 *     on gap day. An ambiguous wall time (fall-back) resolves to the EARLIER
 *     occurrence; the same local time fires once, not twice.
 *   - All wall-clock math happens in the trigger's own zone via Intl; the
 *     server's local timezone never affects results.
 */
import { invalidInput } from '../errors.js'

const CADENCES: readonly string[] = ['daily', 'weekly', 'monthly', 'once']
const PROBE_MS = 14 * 60 * 60 * 1000
const FORWARD_DAY_LIMIT = 400
const BACKWARD_MONTH_LIMIT = 25

export type ScheduleCadence = 'daily' | 'weekly' | 'monthly' | 'once'

/** Wall-clock components in a trigger's own zone. */
export interface WallClock {
  y: number
  m: number
  d: number
  hh: number
  mm: number
  ss: number
}

interface WallDate {
  y: number
  m: number
  d: number
}

interface Clock {
  hh: number
  mm: number
  ss: number
}

interface NormalizedTrigger {
  cadence: ScheduleCadence
  time: string
  ss: number
  timeZone: string
  clock: Clock
  weekdays?: number[]
  dayOfMonth?: number | 'last'
  date?: WallDate
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const pad = (n: number): string => String(n).padStart(2, '0')
const wallKey = (w: WallClock): string =>
  w.y + '-' + pad(w.m) + '-' + pad(w.d) + 'T' + pad(w.hh) + ':' + pad(w.mm) + ':' + pad(w.ss)
const sameWall = (a: WallClock, b: WallClock): boolean => wallKey(a) === wallKey(b)

/* ── zone wall clock via Intl (cached per zone) ─────────────────────────── */

const formatterCache = new Map<string, Intl.DateTimeFormat>()

function zoneFormatter(timeZone: string): Intl.DateTimeFormat {
  let fmt = formatterCache.get(timeZone)
  if (fmt) return fmt
  try {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
  } catch (error) {
    throw invalidInput('schedule-calc: invalid timeZone', { timeZone, reason: String(error) })
  }
  formatterCache.set(timeZone, fmt)
  return fmt
}

function wallOf(epochMs: number, timeZone: string): WallClock {
  const parts = zoneFormatter(timeZone).formatToParts(new Date(epochMs))
  const get = (type: string): number => Number(parts.find((p) => p.type === type)?.value)
  return { y: get('year'), m: get('month'), d: get('day'), hh: get('hour'), mm: get('minute'), ss: get('second') }
}

const wallToUtcMs = (w: WallClock | WallDate): number =>
  Date.UTC(w.y, w.m - 1, w.d, 'hh' in w ? w.hh : 0, 'mm' in w ? w.mm : 0, 'ss' in w ? w.ss : 0)

/** Zone offset (minutes, east positive) at an instant, derived from wall clocks. */
function offsetMinutesAt(epochMs: number, timeZone: string): number {
  const zone = wallOf(epochMs, timeZone)
  const utc = wallOf(epochMs, 'UTC')
  return Math.round((wallToUtcMs(zone) - wallToUtcMs(utc)) / 60000)
}

export interface EpochOfWall {
  epoch: number
  exists: boolean
  ambiguous: boolean
}

/**
 * Resolve a wall time in a zone to an epoch instant.
 * Returns { epoch, exists, ambiguous }: `exists: false` marks a spring-forward
 * gap, where `epoch` is the first instant whose wall clock is at or after the
 * target (the transition instant itself, e.g. 03:00 for a 02:30 target).
 */
function epochOfWall(wall: WallClock, timeZone: string): EpochOfWall {
  const wallUtc = wallToUtcMs(wall)
  const target = wallKey(wall)
  const offsets = [...new Set([
    offsetMinutesAt(wallUtc - PROBE_MS, timeZone),
    offsetMinutesAt(wallUtc + PROBE_MS, timeZone),
  ])]
  const hits: number[] = []
  for (const offset of offsets) {
    const epoch = wallUtc - offset * 60000
    if (sameWall(wallOf(epoch, timeZone), wall)) hits.push(epoch)
  }
  if (hits.length > 0) {
    return { epoch: Math.min(...hits), exists: true, ambiguous: hits.length > 1 }
  }
  // Spring-forward gap: binary-search the first instant whose wall clock is at
  // or after the target. The ±14h window holds at most one transition, and a
  // gap implies a forward jump, so the wall clock is non-decreasing there.
  let lo = wallUtc - PROBE_MS
  let hi = wallUtc + PROBE_MS
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2)
    if (wallKey(wallOf(mid, timeZone)) >= target) hi = mid
    else lo = mid
  }
  return { epoch: hi, exists: false, ambiguous: false }
}

/* ── trigger normalization ──────────────────────────────────────────────── */

function parseClock(time: unknown): Clock {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(String(time ?? ''))
  if (!match) throw invalidInput('schedule-calc: invalid time', { time: String(time) })
  return { hh: Number(match[1]), mm: Number(match[2]), ss: Number(match[3] ?? 0) }
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

function parseDateParts(date: unknown): WallDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date ?? ''))
  if (!match) throw invalidInput('schedule-calc: once trigger requires date YYYY-MM-DD', { date: String(date) })
  const y = Number(match[1]); const m = Number(match[2]); const d = Number(match[3])
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) {
    throw invalidInput('schedule-calc: once trigger date out of range', { date: String(date) })
  }
  return { y, m, d }
}

function normalize(input: unknown): NormalizedTrigger {
  const t: Record<string, unknown> = isRecord(input) ? input : {}
  const cadenceValue = t.cadence
  const cadence = typeof cadenceValue === 'string' && CADENCES.includes(cadenceValue)
    ? cadenceValue as ScheduleCadence
    : null
  if (!cadence) throw invalidInput('schedule-calc: unsupported cadence', { cadence: t.cadence })
  const clock = parseClock(t.time ?? '08:00')
  const timeZoneRaw = (typeof t.timeZone === 'string' && t.timeZone)
    || (typeof t.timezone === 'string' && t.timezone)
    || 'Asia/Shanghai'
  zoneFormatter(timeZoneRaw) // eagerly validates the zone
  const out: NormalizedTrigger = {
    cadence,
    time: pad(clock.hh) + ':' + pad(clock.mm),
    ss: clock.ss,
    timeZone: timeZoneRaw,
    clock,
  }
  if (cadence === 'weekly') {
    const raw = Array.isArray(t.weekdays) ? t.weekdays : []
    const days = [...new Set(raw.map(Number).map((d) => (d === 0 ? 7 : d)).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))]
    out.weekdays = days.length > 0 ? days.sort((a, b) => a - b) : [1]
  }
  if (cadence === 'monthly') {
    const dom = t.dayOfMonth
    out.dayOfMonth = dom === 'last' ? 'last'
      : (Number.isFinite(Number(dom)) ? Math.min(31, Math.max(1, Math.round(Number(dom)))) : 1)
  }
  if (cadence === 'once') out.date = parseDateParts(t.date)
  return out
}

/** ISO weekday (1=Mon..7=Sun) of a wall date — pure Gregorian, zone-free. */
function isoWeekdayOf(wall: WallClock | WallDate): number {
  const dow = new Date(Date.UTC(wall.y, wall.m - 1, wall.d)).getUTCDay()
  return dow === 0 ? 7 : dow
}

function wallFromDayOffset(wall: WallClock | WallDate, days: number): WallDate {
  const utc = new Date(Date.UTC(wall.y, wall.m - 1, wall.d + days))
  return { y: utc.getUTCFullYear(), m: utc.getUTCMonth() + 1, d: utc.getUTCDate() }
}

function monthFromOffset(wall: WallClock | WallDate, months: number): { y: number; m: number } {
  const y = wall.y + Math.floor((wall.m - 1 + months) / 12)
  const m = ((wall.m - 1 + months) % 12 + 12) % 12 + 1
  return { y, m }
}

function monthlyDay(trigger: NormalizedTrigger, y: number, m: number): number {
  return trigger.dayOfMonth === 'last' ? daysInMonth(y, m) : Number(trigger.dayOfMonth ?? 1)
}

/** Candidate wall (date+time) for day offset `n` from the anchor wall date. */
function candidateWall(trigger: NormalizedTrigger, anchor: WallClock, n: number): WallClock | null {
  if (trigger.cadence === 'monthly') {
    const { y, m } = monthFromOffset(anchor, n)
    const day = monthlyDay(trigger, y, m)
    if (day > daysInMonth(y, m)) return null // e.g. day 31 in February
    return { y, m, d: day, ...trigger.clock }
  }
  const date = wallFromDayOffset(anchor, n)
  return { ...date, ...trigger.clock }
}

function wallMatches(trigger: NormalizedTrigger, wall: WallClock): boolean {
  if (trigger.cadence === 'weekly') return (trigger.weekdays ?? [1]).includes(isoWeekdayOf(wall))
  return true
}

const asMs = (value: unknown): number => {
  if (value === null || value === undefined) return -Infinity
  if (value instanceof Date) return value.getTime()
  if (typeof value === 'number') return value
  const parsed = Date.parse(String(value))
  if (Number.isNaN(parsed)) throw invalidInput('schedule-calc: invalid timestamp', { value: String(value) })
  return parsed
}

/* ── public API ─────────────────────────────────────────────────────────── */

/**
 * Earliest fire instant strictly after `from` (Date | epoch ms | ISO string).
 * Returns null when the trigger never fires again (past `once`).
 */
export function nextFireAt(trigger: unknown, from: unknown = new Date()): Date | null {
  const t = normalize(trigger)
  const fromMs = asMs(from)
  if (t.cadence === 'once') {
    const { epoch } = epochOfWall({ ...t.date!, ...t.clock }, t.timeZone)
    return epoch > fromMs ? new Date(epoch) : null
  }
  const anchor = wallOf(fromMs, t.timeZone)
  if (t.cadence === 'monthly') {
    // Month ladder: same month, then forward, skipping months without the day.
    for (let n = 0; n <= BACKWARD_MONTH_LIMIT; n++) {
      const wall = candidateWall(t, anchor, n)
      if (!wall) continue
      const { epoch } = epochOfWall(wall, t.timeZone)
      if (epoch > fromMs) return new Date(epoch)
    }
  } else {
    for (let n = 0; n <= FORWARD_DAY_LIMIT; n++) {
      const wall = candidateWall(t, anchor, n)
      if (!wall || !wallMatches(t, wall)) continue
      const { epoch } = epochOfWall(wall, t.timeZone)
      if (epoch > fromMs) return new Date(epoch)
    }
  }
  throw invalidInput('schedule-calc: no next fire within search horizon', { trigger })
}

/**
 * Latest fire instant at or before `before` (Date | epoch ms | ISO string).
 * Returns null when none exists.
 */
export function previousFireAt(trigger: unknown, before: unknown = new Date()): Date | null {
  const t = normalize(trigger)
  const beforeMs = asMs(before)
  if (t.cadence === 'once') {
    const { epoch } = epochOfWall({ ...t.date!, ...t.clock }, t.timeZone)
    return epoch <= beforeMs ? new Date(epoch) : null
  }
  const anchor = wallOf(beforeMs, t.timeZone)
  if (t.cadence === 'monthly') {
    for (let n = 0; n >= -BACKWARD_MONTH_LIMIT; n--) {
      const wall = candidateWall(t, anchor, n)
      if (!wall) continue
      const { epoch } = epochOfWall(wall, t.timeZone)
      if (epoch <= beforeMs) return new Date(epoch)
    }
  } else {
    for (let n = 0; n >= -FORWARD_DAY_LIMIT; n--) {
      const wall = candidateWall(t, anchor, n)
      if (!wall || !wallMatches(t, wall)) continue
      const { epoch } = epochOfWall(wall, t.timeZone)
      if (epoch <= beforeMs) return new Date(epoch)
    }
  }
  return null
}

/**
 * True iff a fire exists in (lastFiredAt, now]. See module header for the
 * catch-up semantics of never-fired triggers.
 */
export function isDue(trigger: unknown, lastFiredAt?: unknown, now: unknown = new Date()): boolean {
  const prev = previousFireAt(trigger, now)
  if (!prev) return false
  return prev.getTime() > asMs(lastFiredAt)
}
