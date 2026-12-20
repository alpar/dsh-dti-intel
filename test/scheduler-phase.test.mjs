import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createScheduler, MODE_OWN } from '../lib/automation/scheduling/scheduler.js'
import { nextFireAt, previousFireAt, isDue } from '../lib/automation/scheduling/schedule-calc.js'

/**
 * Batch-2 structure guards for `scheduler.ts`.
 *
 * `scheduler.test.mjs` owns the behaviour; this file pins the two properties
 * the split had to preserve but behaviour alone cannot show: `tick()` stays a
 * thin gate-and-sequence, and the readiness gate still runs *before* an
 * occurrence is claimed. The second matters because a claimed occurrence is
 * never retried — reshuffling those two lines turns a cold host into a
 * permanently missed fire.
 */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(ROOT, 'src/automation/scheduling/scheduler.ts')

const trigger = { cadence: 'daily', time: '08:00', timeZone: 'Asia/Shanghai' }
const LAST_FIRED = '2026-12-04T00:00:00.000Z'
const NOW_MS = Date.parse('2026-12-04T09:00:00.000Z')

/** The text of one indented function declaration, up to its closing brace. */
function functionBody(text, name) {
  const start = text.indexOf(`function ${name}(`)
  assert.ok(start >= 0, `${name} declaration missing`)
  const end = text.indexOf('\n  }', start)
  assert.ok(end > start, `${name} has no closing brace`)
  return text.slice(start, end + 4)
}

test('tick() is a gate-and-sequence, with the phases named behind it', () => {
  const text = readFileSync(SOURCE, 'utf8')
  const body = functionBody(text, 'tick')
  const lines = body.split('\n').length
  assert.ok(lines <= 40, `tick() is ${lines} lines; it must stay a thin sequence`)
  for (const phase of ['enterDisabledGate(', 'enterOwnership(', 'makeTickSummary(', 'evaluateTask(', 'fireDueTask(', 'finishTick(']) {
    assert.ok(body.includes(phase), `tick() must call ${phase}`)
  }
  // The re-entrancy guard must be read before the ownership gate and before the
  // flag is claimed. The ownership gate legitimately awaits in between (it did
  // before the split too); what must not move is the ordering, and that gate
  // stays behind `ownership !== undefined` so the no-ownership path claims
  // `state.ticking` without yielding — which is what makes a second
  // synchronous tick lose the race. That race is covered in scheduler.test.mjs.
  //
  // Anchor each needle at the start of its line: these tokens also appear
  // inside comments in this file, and a bare `indexOf` would match the prose.
  const guard = body.indexOf('\n    if (state.ticking)')
  const ownership = body.indexOf('\n    if (ownership !== undefined)')
  const set = body.indexOf('\n    state.ticking = true')
  assert.ok(guard >= 0, 'the re-entrancy guard must be a statement in tick()')
  assert.ok(set > guard, 'tick() must keep the re-entrancy guard before it claims state.ticking')
  assert.ok(ownership > guard && ownership < set, 'the ownership gate must sit between the two')
  assert.ok(
    body.includes('await enterOwnership('),
    'the ownership gate must go through the named phase',
  )
})

test('the readiness gate runs before the occurrence is claimed', async () => {
  // The caller-owned state is inspected from inside `isReady`: at that instant
  // the occurrence must still be unclaimed, and `runTask` must stay untouched.
  //
  // The task carries no `lastFiredAt`, so `isDue` sees an occurrence that has
  // never fired and returns true — the readiness gate is then the only thing
  // standing between the scan and the claim, which is what this test is about.
  const state = { lastFiredAt: {}, leases: {}, lastHandled: {} }
  const reached = []
  const scheduler = createScheduler({
    mode: MODE_OWN,
    state,
    listTasks: async () => [{ id: 't1', trigger, carrierId: 'car1', createdAt: LAST_FIRED }],
    listCarriers: async () => [{ id: 'car1', scheduledAt: nextFireAt(trigger, new Date(LAST_FIRED)).toISOString() }],
    previousFireAt,
    isDue,
    now: () => new Date(NOW_MS),
    runTask: async () => { reached.push('runTask'); return { runId: 'run-1' } },
    isReady: async () => {
      reached.push('isReady')
      assert.deepEqual(Object.keys(state.lastHandled), [], 'the instant was claimed before the readiness gate ran')
      return false
    },
  })
  const summary = await scheduler.tick()
  assert.equal(summary.fired, 0, 'a not-ready host must not fire')
  assert.equal(summary.due, 1, 'the task was due, so the gate is what stopped it')
  assert.deepEqual(reached, ['isReady'], 'a not-ready host must never reach runTask')
  assert.deepEqual(Object.keys(state.lastHandled), [], 'the unclaimed instant must remain retryable')
})
