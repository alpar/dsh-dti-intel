import test from 'node:test'
import assert from 'node:assert/strict'
import { nextFireAt, previousFireAt, isDue } from '../lib/automation/scheduling/schedule-calc.js'
import * as scheduleCalc from '../lib/automation/scheduling/schedule-calc.js'

/**
 * All expectations are absolute UTC instants computed by hand, so the suite
 * passes regardless of the machine's local timezone.
 *
 * DST anchors (America/New_York, 2026):
 *   - spring forward: 2026-03-08T07:00:00Z (02:00 EST -> 03:00 EDT; 02:xx nonexistent)
 *   - fall back:      2026-11-01T06:00:00Z (02:00 EDT -> 01:00 EST; 01:xx ambiguous)
 * Asia/Shanghai has no DST and is a fixed +08:00 offset all year.
 */

const sh = { timeZone: 'Asia/Shanghai' }
const ny = { timeZone: 'America/New_York' }

const iso = (d) => d.toISOString()
const at = (s) => new Date(s)

test('module surface is exactly the three documented functions', () => {
  assert.deepEqual(Object.keys(scheduleCalc).sort(), ['isDue', 'nextFireAt', 'previousFireAt'])
})

/* ── daily ──────────────────────────────────────────────────────────────── */

test('daily: same-day fire when the time has not passed yet', () => {
  const t = { cadence: 'daily', time: '08:00', ...sh }
  // 2026-12-04 04:30 local (before 08:00) -> today 08:00 (+08) = 00:00Z
  assert.equal(iso(nextFireAt(t, at('2026-12-03T20:30:00Z'))), '2026-12-04T00:00:00.000Z')
})

test('daily: rolls to tomorrow after the time passed (跨日)', () => {
  const t = { cadence: 'daily', time: '08:00', ...sh }
  // 2026-12-04 10:00 local -> 2026-12-05 08:00 local
  assert.equal(iso(nextFireAt(t, at('2026-12-04T02:00:00Z'))), '2026-12-05T00:00:00.000Z')
})

test('daily: the fire instant itself is strictly after `from`', () => {
  const t = { cadence: 'daily', time: '08:00', ...sh }
  assert.equal(iso(nextFireAt(t, at('2026-12-04T00:00:00Z'))), '2026-12-05T00:00:00.000Z')
})

test('daily: crosses the year boundary (跨年)', () => {
  const t = { cadence: 'daily', time: '08:00', ...sh }
  // 2026-12-31 10:00 local -> 2027-01-01 08:00 local
  assert.equal(iso(nextFireAt(t, at('2026-12-31T02:00:00Z'))), '2027-01-01T00:00:00.000Z')
})

test('daily: accepts template-style keys and HH:MM:SS clock', () => {
  const t = { cadence: 'daily', time: '08:30:30', timezone: 'Asia/Shanghai', weekdays: [] }
  assert.equal(iso(nextFireAt(t, at('2026-12-04T00:00:00Z'))), '2026-12-04T00:30:30.000Z')
})

/* ── weekly ─────────────────────────────────────────────────────────────── */

test('weekly: fires on the next matching weekday (跨周)', () => {
  const t = { cadence: 'weekly', time: '09:00', weekdays: [1], ...sh }
  // 2026-12-04 is a Friday -> next Monday 2026-12-07 09:00 local
  assert.equal(iso(nextFireAt(t, at('2026-12-04T05:00:00Z'))), '2026-12-07T01:00:00.000Z')
})

test('weekly: same day later time still counts today, then +7 days', () => {
  const t = { cadence: 'weekly', time: '09:00', weekdays: [1], ...sh }
  // Monday 2026-12-07 10:00 local -> next Monday 2026-12-14 09:00 local
  assert.equal(iso(nextFireAt(t, at('2026-12-07T02:00:00Z'))), '2026-12-14T01:00:00.000Z')
})

test('weekly: multiple weekdays pick the earliest next match', () => {
  const t = { cadence: 'weekly', time: '09:00', weekdays: [1, 3, 5], ...sh }
  // Wednesday 2026-12-09 10:00 local -> Friday 2026-12-11 09:00
  assert.equal(iso(nextFireAt(t, at('2026-12-09T02:00:00Z'))), '2026-12-11T01:00:00.000Z')
})

test('weekly: empty weekdays default to Monday', () => {
  const a = { cadence: 'weekly', time: '09:00', weekdays: [], ...sh }
  const b = { cadence: 'weekly', time: '09:00', weekdays: [1], ...sh }
  assert.equal(iso(nextFireAt(a, at('2026-12-04T05:00:00Z'))), iso(nextFireAt(b, at('2026-12-04T05:00:00Z'))))
})

test('weekly: JS-getDay 0 (Sunday) maps to ISO 7', () => {
  const t = { cadence: 'weekly', time: '09:00', weekdays: [0], ...sh }
  // Friday 2026-12-04 -> Sunday 2026-12-06 09:00 local
  assert.equal(iso(nextFireAt(t, at('2026-12-04T02:00:00Z'))), '2026-12-06T01:00:00.000Z')
})

test('weekly: crosses the year boundary (跨周跨年)', () => {
  const t = { cadence: 'weekly', time: '09:00', weekdays: [1], ...sh }
  // Monday 2026-12-28 10:00 local -> Monday 2027-01-04 09:00 local
  assert.equal(iso(nextFireAt(t, at('2026-12-28T02:00:00Z'))), '2027-01-04T01:00:00.000Z')
})

/* ── monthly ────────────────────────────────────────────────────────────── */

test('monthly: day-of-month rolls to next month (跨月跨年)', () => {
  const t = { cadence: 'monthly', time: '10:00', dayOfMonth: 1, ...sh }
  // 2026-12-04 -> 2027-01-01 10:00 local
  assert.equal(iso(nextFireAt(t, at('2026-12-04T00:00:00Z'))), '2027-01-01T02:00:00.000Z')
})

test('monthly: the fire instant itself is strictly after `from`', () => {
  const t = { cadence: 'monthly', time: '10:00', dayOfMonth: 1, ...sh }
  assert.equal(iso(nextFireAt(t, at('2027-01-01T02:00:00Z'))), '2027-02-01T02:00:00.000Z')
})

test('monthly: months without the day are skipped (day 31 vs February)', () => {
  const t = { cadence: 'monthly', time: '10:00', dayOfMonth: 31, ...sh }
  // fired 2027-01-31 11:00 local -> February has no 31 -> 2027-03-31
  assert.equal(iso(nextFireAt(t, at('2027-01-31T03:00:00Z'))), '2027-03-31T02:00:00.000Z')
})

test("monthly: 'last' maps to the month's final day", () => {
  const t = { cadence: 'monthly', time: '10:00', dayOfMonth: 'last', ...sh }
  assert.equal(iso(nextFireAt(t, at('2026-12-04T00:00:00Z'))), '2026-12-31T02:00:00.000Z')
  // 2027 is not a leap year: the last day of February is the 28th
  assert.equal(iso(nextFireAt(t, at('2027-01-31T03:00:00Z'))), '2027-02-28T02:00:00.000Z')
})

test('monthly: previous fire walks back months', () => {
  const t = { cadence: 'monthly', time: '10:00', dayOfMonth: 1, ...sh }
  // 2026-12-04 -> latest fire at-or-before is 2026-12-01 10:00 local
  assert.equal(iso(previousFireAt(t, at('2026-12-04T00:00:00Z'))), '2026-12-01T02:00:00.000Z')
  assert.equal(iso(previousFireAt(t, at('2026-12-01T02:00:00Z'))), '2026-12-01T02:00:00.000Z')
})

/* ── once ───────────────────────────────────────────────────────────────── */

test('once: future date resolves to that instant', () => {
  const t = { cadence: 'once', date: '2026-12-10', time: '08:00', ...sh }
  assert.equal(iso(nextFireAt(t, at('2026-12-04T00:00:00Z'))), '2026-12-10T00:00:00.000Z')
})

test('once: past date never fires again', () => {
  const t = { cadence: 'once', date: '2026-12-10', time: '08:00', ...sh }
  assert.equal(nextFireAt(t, at('2026-12-10T00:30:00Z')), null)
  assert.equal(iso(previousFireAt(t, at('2026-12-11T00:00:00Z'))), '2026-12-10T00:00:00.000Z')
  assert.equal(previousFireAt(t, at('2026-12-09T00:00:00Z')), null)
})

test('once: isDue treats an un-fired past date as one catch-up fire', () => {
  const t = { cadence: 'once', date: '2026-12-10', time: '08:00', ...sh }
  const now = at('2026-12-11T00:00:00Z')
  assert.equal(isDue(t, null, now), true)
  assert.equal(isDue(t, undefined, now), true)
  assert.equal(isDue(t, at('2026-12-10T00:00:00.000Z'), now), false)
  assert.equal(isDue(t, '2026-12-10T00:00:00.000Z', now), false)
})

/* ── previousFireAt / window consistency ────────────────────────────────── */

test('previousFireAt is inclusive, nextFireAt exclusive, and they bracket `from`', () => {
  const t = { cadence: 'daily', time: '08:00', ...sh }
  const from = at('2026-12-04T02:30:00Z')
  const prev = previousFireAt(t, from)
  const next = nextFireAt(t, from)
  assert.equal(iso(prev), '2026-12-04T00:00:00.000Z')
  assert.equal(iso(next), '2026-12-05T00:00:00.000Z')
  assert.ok(prev.getTime() <= from.getTime())
  assert.ok(next.getTime() > from.getTime())
})

test('previousFireAt walks back to the previous matching weekday before today\u2019s fire', () => {
  const t = { cadence: 'weekly', time: '09:00', weekdays: [1], ...sh }
  // Monday 2026-12-07 08:00 local: today's 09:00 has not happened yet, so the
  // latest fire at-or-before is LAST Monday 2026-11-30 09:00 local.
  assert.equal(iso(previousFireAt(t, at('2026-12-07T00:00:00Z'))), '2026-11-30T01:00:00.000Z')
  // one minute later today's fire has happened
  assert.equal(iso(previousFireAt(t, at('2026-12-07T01:00:00Z'))), '2026-12-07T01:00:00.000Z')
})

/* ── isDue window semantics ─────────────────────────────────────────────── */

test('isDue: never-fired recurring trigger whose occurrence passed is due (catch-up)', () => {
  const t = { cadence: 'daily', time: '08:00', ...sh }
  const now = at('2026-12-04T01:00:00Z') // 09:00 local: today's 08:00 already passed
  assert.equal(isDue(t, null, now), true)
})

test('isDue: false once the latest fire is recorded, true again after a new one', () => {
  const t = { cadence: 'daily', time: '08:00', ...sh }
  const now = at('2026-12-04T01:00:00Z')
  assert.equal(isDue(t, at('2026-12-04T00:00:00Z'), now), false) // today recorded
  assert.equal(isDue(t, at('2026-12-03T00:00:00Z'), now), true) // only yesterday recorded
  assert.equal(isDue(t, '2026-12-04T00:00:00.000Z', now), false) // ISO string accepted
  assert.equal(isDue(t, 1796428800000, now), false) // epoch ms: 2026-12-04T00:00:00Z
})

test('isDue: boundary at the fire instant itself is inclusive of `now`', () => {
  const t = { cadence: 'daily', time: '08:00', ...sh }
  const now = at('2026-12-04T00:00:00Z') // exactly 08:00 local
  assert.equal(isDue(t, null, now), true)
  assert.equal(isDue(t, now, now), false)
})

/* ── DST: spring forward (gap) ──────────────────────────────────────────── */

test('DST gap: normal day before the transition fires at wall time', () => {
  const t = { cadence: 'daily', time: '02:30', ...ny }
  // 2026-03-07 02:30 EST = 07:30Z
  assert.equal(iso(nextFireAt(t, at('2026-03-06T12:00:00Z'))), '2026-03-07T07:30:00.000Z')
})

test('DST gap: nonexistent 02:30 resolves to the first valid instant (03:00)', () => {
  const t = { cadence: 'daily', time: '02:30', ...ny }
  // On 2026-03-08 the 02:00-03:00 wall hour does not exist; the fire clamps
  // to the transition instant 03:00 EDT = 07:00Z.
  assert.equal(iso(nextFireAt(t, at('2026-03-07T08:00:00Z'))), '2026-03-08T07:00:00.000Z')
})

test('DST gap: the clamped fire counts as that day\'s occurrence afterwards', () => {
  const t = { cadence: 'daily', time: '02:30', ...ny }
  assert.equal(iso(previousFireAt(t, at('2026-03-08T07:30:00Z'))), '2026-03-08T07:00:00.000Z')
  assert.equal(iso(previousFireAt(t, at('2026-03-08T06:59:59Z'))), '2026-03-07T07:30:00.000Z')
})

test('DST gap: the day after returns to wall time on the new offset', () => {
  const t = { cadence: 'daily', time: '02:30', ...ny }
  // From the clamped fire itself, strictly-after pushes to 2026-03-09 02:30 EDT = 06:30Z
  assert.equal(iso(nextFireAt(t, at('2026-03-08T07:00:00Z'))), '2026-03-09T06:30:00.000Z')
})

/* ── DST: fall back (ambiguity) ─────────────────────────────────────────── */

test('DST fall-back: ambiguous wall time picks the earlier occurrence', () => {
  const t = { cadence: 'daily', time: '01:30', ...ny }
  // 2026-11-01 01:30 exists twice: 05:30Z (EDT) and 06:30Z (EST). We take 05:30Z.
  assert.equal(iso(nextFireAt(t, at('2026-10-31T12:00:00Z'))), '2026-11-01T05:30:00.000Z')
  assert.equal(iso(nextFireAt(t, at('2026-11-01T04:30:00Z'))), '2026-11-01T05:30:00.000Z')
})

test('DST fall-back: the local time fires once, not twice', () => {
  const t = { cadence: 'daily', time: '01:30', ...ny }
  // From between the two duplicates (06:00Z), the next fire is the next day's
  // 01:30 EST = 2026-11-02T06:30Z, not the second 2026-11-01 duplicate.
  assert.equal(iso(nextFireAt(t, at('2026-11-01T06:00:00Z'))), '2026-11-02T06:30:00.000Z')
})

test('DST fall-back: the earlier duplicate is the fire previousFireAt reports', () => {
  const t = { cadence: 'daily', time: '01:30', ...ny }
  assert.equal(iso(previousFireAt(t, at('2026-11-01T05:31:00Z'))), '2026-11-01T05:30:00.000Z')
  // even well after the second duplicate, the day's fire is still the earlier one
  assert.equal(iso(previousFireAt(t, at('2026-11-01T09:00:00Z'))), '2026-11-01T05:30:00.000Z')
})

/* ── invalid input ──────────────────────────────────────────────────────── */

const assertInvalid = (fn, detail) => {
  let caught = null
  try { fn() } catch (error) { caught = error }
  assert.ok(caught, 'expected a throw: ' + detail)
  assert.equal(caught.code, 'INVALID_INPUT', detail + ' -> ' + caught.message)
}

test('invalid cadence is rejected', () => {
  assertInvalid(() => nextFireAt({ cadence: 'hourly', time: '08:00', ...sh }, at('2026-12-04T00:00:00Z')), 'cadence')
  assertInvalid(() => nextFireAt({}, at('2026-12-04T00:00:00Z')), 'missing cadence')
})

test('invalid clock is rejected', () => {
  assertInvalid(() => nextFireAt({ cadence: 'daily', time: '25:00', ...sh }, at('2026-12-04T00:00:00Z')), 'time')
  assertInvalid(() => nextFireAt({ cadence: 'daily', time: '8:5', ...sh }, at('2026-12-04T00:00:00Z')), 'time')
})

test('invalid time zone is rejected with INVALID_INPUT, not a raw RangeError', () => {
  assertInvalid(() => nextFireAt({ cadence: 'daily', time: '08:00', timeZone: 'Mars/Olympus' }, at('2026-12-04T00:00:00Z')), 'timeZone')
})

test('once requires a real calendar date', () => {
  assertInvalid(() => nextFireAt({ cadence: 'once', time: '08:00', ...sh }, at('2026-12-04T00:00:00Z')), 'missing date')
  assertInvalid(() => nextFireAt({ cadence: 'once', date: '2026-02-30', time: '08:00', ...sh }, at('2026-12-04T00:00:00Z')), 'feb 30')
})

test('isDue rejects an unparseable lastFiredAt', () => {
  assertInvalid(() => isDue({ cadence: 'daily', time: '08:00', ...sh }, 'not-a-date', at('2026-12-04T01:00:00Z')), 'lastFiredAt')
})
