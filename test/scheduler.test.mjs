import test from 'node:test'
import assert from 'node:assert/strict'
import { createScheduler, MODE_DUAL_WRITE, MODE_OWN } from '../lib/automation/scheduling/scheduler.js'
import { markDispatchPhase } from '../lib/automation/errors.js'
import { nextFireAt, isDue } from '../lib/automation/scheduling/schedule-calc.js'

/**
 * C7: the S6 scheduler. The suite exercises the behaviours the dev plan §6-C7
 * and risk register name — tick, re-entrancy guard, dual-write comparison, and
 * a trigger_mismatch that can actually be triggered — against the REAL
 * schedule-calc functions, so the expected instants are not hand-faked.
 *
 * Timeline anchors used throughout (Asia/Shanghai is a fixed +08:00, no DST):
 *   lastFired 2026-12-04T00:00:00Z = 2026-12-04 08:00 local (a daily 08:00 fire)
 *   its next fire                 = 2026-12-05T00:00:00Z (computed, not typed)
 *   now       2026-12-04T09:00:00Z = 2026-12-04 17:00 local (after today's fire)
 */

const trigger = { cadence: 'daily', time: '08:00', timeZone: 'Asia/Shanghai' }
const LAST_FIRED = '2026-12-04T00:00:00.000Z'
const NOW = '2026-12-04T09:00:00.000Z'
const NOW_MS = Date.parse(NOW)
const EXPECTED_NEXT = nextFireAt(trigger, new Date(LAST_FIRED)).toISOString()

function fixedNow() {
  return new Date(NOW_MS)
}

function captureLog() {
  const entries = []
  const log = (level, message, detail) => entries.push({ level, message, detail })
  return { entries, log }
}

function deferred() {
  let resolve
  const promise = new Promise((res) => { resolve = res })
  return { promise, resolve }
}

const baseCarrier = (scheduledAt) => [{ id: 'car1', scheduledAt }]
const flush = () => new Promise(resolve => setImmediate(resolve))

/* ── tick surface + defaults ─────────────────────────────────────────────── */

test('defaults to dual-write and exposes { tick, status, start, stop }', () => {
  const scheduler = createScheduler({
    listTasks: async () => [],
    listCarriers: async () => [],
    nextFireAt,
    isDue,
  })
  assert.equal(scheduler.mode, MODE_DUAL_WRITE)
  assert.equal(typeof scheduler.tick, 'function')
  assert.equal(typeof scheduler.status, 'function')
  assert.equal(typeof scheduler.start, 'function')
  assert.equal(typeof scheduler.stop, 'function')
  assert.equal(MODE_OWN, 'own')
})

test('tick scans the task table and reports a summary', async () => {
  const { log } = captureLog()
  const scheduler = createScheduler({
    listTasks: async () => [
      { id: 't1', trigger, carrierId: 'car1', lastFiredAt: LAST_FIRED },
      { id: 't2', trigger, carrierId: 'car2', lastFiredAt: LAST_FIRED },
    ],
    listCarriers: async () => [
      { id: 'car1', scheduledAt: EXPECTED_NEXT },
      { id: 'car2', scheduledAt: EXPECTED_NEXT },
    ],
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
  })
  const summary = await scheduler.tick()
  assert.equal(summary.skipped, false)
  assert.equal(summary.scanned, 2)
  assert.equal(summary.compared, 2)
  assert.equal(summary.matched, 2)
  assert.equal(summary.mismatched, 0)
  assert.equal(typeof summary.durationMs, 'number')
})

/* ── dual-write comparison ───────────────────────────────────────────────── */

test('dual-write: an identical next-fire produces no trigger_mismatch', async () => {
  const { entries, log } = captureLog()
  const scheduler = createScheduler({
    listTasks: async () => [{ id: 't1', trigger, carrierId: 'car1', lastFiredAt: LAST_FIRED }],
    listCarriers: async () => baseCarrier(EXPECTED_NEXT),
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
  })
  const summary = await scheduler.tick()
  assert.equal(summary.matched, 1)
  assert.equal(summary.mismatched, 0)
  assert.equal(entries.filter((e) => e.message === 'trigger_mismatch').length, 0)
  assert.equal(scheduler.status().counters.mismatches, 0)
})

test('dual-write: a diverging scheduledAt is logged as trigger_mismatch', async () => {
  const { entries, log } = captureLog()
  const wrongNext = '2026-12-06T00:00:00.000Z' // one day off the true next fire
  const scheduler = createScheduler({
    listTasks: async () => [{ id: 't1', trigger, carrierId: 'car1', lastFiredAt: LAST_FIRED }],
    listCarriers: async () => baseCarrier(wrongNext),
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
  })
  const summary = await scheduler.tick()
  assert.equal(summary.mismatched, 1)
  assert.equal(summary.matched, 0)
  const mismatch = entries.find((e) => e.message === 'trigger_mismatch')
  assert.ok(mismatch, 'expected a trigger_mismatch log line')
  assert.equal(mismatch.level, 'warn')
  assert.equal(mismatch.detail.taskId, 't1')
  assert.equal(mismatch.detail.carrierId, 'car1')
  assert.equal(mismatch.detail.mine, EXPECTED_NEXT)
  assert.equal(mismatch.detail.theirs, wrongNext)
  assert.equal(scheduler.status().counters.mismatches, 1)
})

test('dual-write never fires, even when a task is due', async () => {
  const { entries, log } = captureLog()
  let runCalls = 0
  const scheduler = createScheduler({
    mode: MODE_DUAL_WRITE,
    listTasks: async () => [{ id: 't1', trigger, carrierId: 'car1', lastFiredAt: '2026-12-02T00:00:00.000Z' }],
    listCarriers: async () => baseCarrier(EXPECTED_NEXT),
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
    runTask: async () => { runCalls += 1; return { runId: 'r' } },
  })
  const summary = await scheduler.tick()
  assert.equal(summary.due, 1)
  assert.equal(summary.fired, 0)
  assert.equal(runCalls, 0, 'dual-write must not run the task itself')
  assert.equal(entries.filter((e) => e.message === 'trigger_due_observed').length, 1)
})

/* ── re-entrancy guard 1: a concurrent tick is skipped ───────────────────── */

test('tick is not re-entrant: a second tick while one is running is skipped', async () => {
  const { log } = captureLog()
  const gate = deferred()
  let listCalls = 0
  const scheduler = createScheduler({
    listTasks: async () => { listCalls += 1; await gate.promise; return [] },
    listCarriers: async () => [],
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
  })

  const first = scheduler.tick()          // enters, blocks on the gate
  const second = await scheduler.tick()   // must be rejected by the guard
  assert.equal(second.skipped, true)
  assert.equal(second.reason, 'tick_in_progress')

  gate.resolve()
  const firstResult = await first
  assert.equal(firstResult.skipped, false)
  assert.equal(listCalls, 1, 'the guarded tick must not have scanned again')
  assert.equal(scheduler.status().counters.skipped, 1)
  assert.equal(scheduler.status().ticking, false)
})

/* ── own mode firing + re-entrancy guard 2: the run lease ────────────────── */

test('own mode fires a due task, advances lastFiredAt and persists state', async () => {
  const { log } = captureLog()
  const snapshots = []
  let runCalls = 0
  const scheduler = createScheduler({
    mode: MODE_OWN,
    listTasks: async () => [{ id: 't1', trigger, carrierId: 'car1', lastFiredAt: '2026-12-02T00:00:00.000Z' }],
    listCarriers: async () => baseCarrier(EXPECTED_NEXT),
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
    runTask: async () => { runCalls += 1; return { runId: 'run-1' } },
    onStateChange: async (state) => snapshots.push(JSON.parse(JSON.stringify(state))),
  })
  const first = await scheduler.tick()
  assert.equal(first.fired, 1)
  assert.equal(runCalls, 1)
  const after = scheduler.status()
  assert.equal(after.counters.fired, 1)
  assert.equal(after.runningTaskIds.length, 0, 'lease cleared after the run settles')
  assert.ok(snapshots.length >= 1, 'state must be persisted')

  // The very next tick must NOT re-fire the same occurrence (lastFiredAt moved).
  const second = await scheduler.tick()
  assert.equal(second.fired, 0)
  assert.equal(runCalls, 1)
})

test('own mode will not fire a task that already holds a live run lease', async () => {
  const { log } = captureLog()
  let runCalls = 0
  const scheduler = createScheduler({
    mode: MODE_OWN,
    listTasks: async () => [{ id: 't1', trigger, carrierId: 'car1', lastFiredAt: '2026-12-02T00:00:00.000Z' }],
    listCarriers: async () => baseCarrier(EXPECTED_NEXT),
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
    runTask: async () => { runCalls += 1; return { runId: 'run-x' } },
    state: {
      lastFiredAt: {},
      leases: { t1: { runId: 'run-inflight', startedAt: '2026-12-04T08:59:00.000Z' } },
    },
  })
  const summary = await scheduler.tick()
  assert.equal(summary.due, 1)
  assert.equal(summary.skippedRunning, 1)
  assert.equal(summary.fired, 0)
  assert.equal(runCalls, 0, 'a live lease must block a duplicate fire')
  assert.deepEqual(scheduler.status().runningTaskIds, ['t1'])
})

test('tick does not wait for a run: a long run must not stall later tasks', async () => {
  // Awaiting runTask inside the tick loop held `state.ticking` for the whole
  // run, so every later tick was skipped and the other tasks in the batch
  // missed their fire instant. Dispatch must return as soon as the run starts.
  const { log } = captureLog()
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const started = []
  const scheduler = createScheduler({
    mode: MODE_OWN,
    listTasks: async () => [{ id: 't1', trigger, carrierId: 'car1', lastFiredAt: '2026-12-02T00:00:00.000Z' }],
    listCarriers: async () => baseCarrier(EXPECTED_NEXT),
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
    runTask: (task) => { started.push(task.id); return gate.then(() => ({ runId: 'run-slow' })) },
  })
  const summary = await scheduler.tick()
  assert.equal(summary.fired, 1)
  assert.deepEqual(started, ['t1'], 'the run started')
  // The run has not settled yet, so the lease must still guard the task.
  assert.deepEqual(scheduler.status().runningTaskIds, ['t1'], 'the in-flight run keeps its lease')
  assert.equal(scheduler.status().ticking, false, 'the tick is already finished')
  release()
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.deepEqual(scheduler.status().runningTaskIds, [], 'the lease clears once the run settles')
})

test('own mode reclaims a stale lease and fires the task', async () => {
  const { entries, log } = captureLog()
  let runCalls = 0
  const scheduler = createScheduler({
    mode: MODE_OWN,
    listTasks: async () => [{ id: 't1', trigger, carrierId: 'car1', lastFiredAt: '2026-12-02T00:00:00.000Z' }],
    listCarriers: async () => baseCarrier(EXPECTED_NEXT),
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
    runTask: async () => { runCalls += 1; return { runId: 'run-2' } },
    state: {
      lastFiredAt: {},
      leases: { t1: { runId: 'run-dead', startedAt: '2026-11-01T00:00:00.000Z' } },
    },
  })
  const summary = await scheduler.tick()
  assert.equal(summary.fired, 1)
  assert.equal(runCalls, 1)
  assert.equal(entries.filter((e) => e.message === 'stale_lease_reclaimed').length, 1)
})

/* ── isolation / robustness ──────────────────────────────────────────────── */

test('paused tasks and tasks without a trigger are not compared', async () => {
  const { log } = captureLog()
  const scheduler = createScheduler({
    listTasks: async () => [
      { id: 'paused', trigger, carrierId: 'car1', lastFiredAt: LAST_FIRED, state: 'paused' },
      { id: 'no-trigger', carrierId: 'car1', lastFiredAt: LAST_FIRED },
    ],
    listCarriers: async () => baseCarrier(EXPECTED_NEXT),
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
  })
  const summary = await scheduler.tick()
  assert.equal(summary.scanned, 2)
  assert.equal(summary.compared, 0)
  assert.equal(summary.uncomparable, 1)
})

test('a bad trigger is isolated: tick records the error and keeps going', async () => {
  const { entries, log } = captureLog()
  const scheduler = createScheduler({
    listTasks: async () => [
      { id: 'bad', trigger: { cadence: 'bogus', time: '99:99' }, carrierId: 'car1', lastFiredAt: LAST_FIRED },
      { id: 'good', trigger, carrierId: 'car2', lastFiredAt: LAST_FIRED },
    ],
    listCarriers: async () => [
      { id: 'car1', scheduledAt: EXPECTED_NEXT },
      { id: 'car2', scheduledAt: EXPECTED_NEXT },
    ],
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
  })
  const summary = await scheduler.tick()
  assert.equal(summary.scanned, 2)
  assert.equal(summary.errors, 1)
  assert.equal(summary.matched, 1, 'the healthy task is still compared')
  assert.equal(entries.filter((e) => e.message === 'trigger_calc_failed').length, 1)
})

test('status reflects mode, counters and the last tick', async () => {
  const { log } = captureLog()
  const scheduler = createScheduler({
    listTasks: async () => [{ id: 't1', trigger, carrierId: 'car1', lastFiredAt: LAST_FIRED }],
    listCarriers: async () => baseCarrier(EXPECTED_NEXT),
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
  })
  await scheduler.tick()
  const status = scheduler.status()
  assert.equal(status.mode, MODE_DUAL_WRITE)
  assert.equal(status.ticking, false)
  assert.equal(status.counters.ticks, 1)
  assert.ok(status.lastTick && status.lastTick.scanned === 1)
})

/* ── timer lifecycle ─────────────────────────────────────────────────────── */

test('start is idempotent and stop clears the timer', () => {
  const { log } = captureLog()
  const scheduler = createScheduler({
    listTasks: async () => [],
    listCarriers: async () => [],
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
  })
  const firstStart = scheduler.start({ intervalMs: 1_000_000 })
  const secondStart = scheduler.start({ intervalMs: 10 })
  assert.equal(firstStart.intervalMs, 1_000_000)
  assert.equal(secondStart.intervalMs, 1_000_000, 'a second start must not re-arm the timer')
  scheduler.stop()
  const stopped = scheduler.stop()
  assert.equal(stopped.ticking, false)
})

test('shouldStop stands the scheduler down on the first tick after disable', async () => {
  // A preset-scope fiber survives the plugin manager's enable switch, so the
  // timer it started would otherwise renew the owner lease forever behind a
  // removed UI row. The probe runs before anything is claimed.
  let disabled = false
  const released = []
  const { entries, log } = captureLog()
  const ownership = {
    ownerId: 'owner-1',
    acquire: async () => true,
    renew: async () => true,
    release: async () => { released.push(Date.now()) },
  }
  const scheduler = createScheduler({
    mode: MODE_OWN,
    listTasks: async () => [{ id: 't1', title: 'x', trigger, lastFiredAt: LAST_FIRED }],
    listCarriers: async () => [],
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
    ownership,
    runTask: async () => ({ runId: 'run-1' }),
    shouldStop: () => disabled,
  })
  scheduler.start({ intervalMs: 1_000_000 })

  const active = await scheduler.tick()
  assert.equal(active.skipped, false, 'an enabled plugin keeps ticking')

  disabled = true
  const summary = await scheduler.tick()
  assert.equal(summary.skipped, true)
  assert.equal(summary.reason, 'disabled')
  assert.equal(released.length, 1, 'standing down must release the owner lease')
  assert.equal(entries.filter(entry => entry.message === 'scheduler_stopped_disabled').length, 1)
  assert.equal(scheduler.status().ownerActive, false)
})

test('a probe that cannot tell keeps the scheduler running', async () => {
  const scheduler = createScheduler({
    mode: MODE_OWN,
    listTasks: async () => [],
    listCarriers: async () => [],
    nextFireAt,
    isDue,
    now: fixedNow,
    shouldStop: () => undefined,
  })
  const summary = await scheduler.tick()
  assert.equal(summary.skipped, false, 'unknown must not be read as disabled')
})

test('own mode skips a due task already owned by another execution surface', async () => {
  const { entries, log } = captureLog()
  let runCalls = 0
  const scheduler = createScheduler({
    mode: MODE_OWN,
    listTasks: async () => [{ id: 't1', trigger, carrierId: 'car1', lastFiredAt: '2026-12-02T00:00:00.000Z' }],
    listCarriers: async () => baseCarrier(EXPECTED_NEXT),
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
    isTaskBlocked: task => task.id === 't1',
    runTask: async () => { runCalls += 1; return { runId: 'run-1' } },
  })
  const summary = await scheduler.tick()
  assert.equal(summary.due, 1)
  assert.equal(summary.fired, 0)
  assert.equal(summary.skippedRunning, 1)
  assert.equal(runCalls, 0, 'a task busy in the page runner must not be fired twice')
  assert.equal(entries.filter((e) => e.message === 'task_skipped_external').length, 1)
})

test('a standby process does not fire runs', async () => {
  // Cross-process single writer: without the lease a tick must stand down
  // instead of racing the real owner.
  let held = false
  const ownership = {
    ownerId: 'owner-test',
    acquire: async () => held,
    renew: async () => held,
    release: async () => { held = false },
  }
  const scheduler = createScheduler({
    listTasks: async () => [{ id: 't1', title: 'x', trigger, createdAt: LAST_FIRED }],
    listCarriers: async () => [],
    nextFireAt,
    isDue,
    now: fixedNow,
    ownership,
  })

  const standby = await scheduler.tick()
  assert.equal(standby.skipped, true)
  assert.equal(standby.reason, 'not_owner')
  assert.equal(scheduler.status().ownerActive, false)
  assert.equal(scheduler.status().ownerId, 'owner-test')

  held = true
  const owning = await scheduler.tick()
  assert.equal(owning.skipped, false, 'the owner ticks normally')
  assert.equal(scheduler.status().ownerActive, true)
})

test('one scheduled instant fires once, even if the fired timestamp is lost', async () => {
  // Claim-first: the occurrence key is persisted before the run, so a crash
  // between firing and recording cannot re-fire the same instant on the next
  // tick. Here the lost `lastFiredAt` stands in for that crash.
  let fired = 0
  const state = { lastFiredAt: {}, leases: {}, lastHandled: {} }
  const scheduler = createScheduler({
    listTasks: async () => [{ id: 't1', title: 'x', trigger, createdAt: LAST_FIRED }],
    listCarriers: async () => [],
    nextFireAt,
    isDue,
    now: fixedNow,
    mode: MODE_OWN,
    state,
    runTask: async () => { fired += 1; return { runId: 'r1' } },
  })

  await scheduler.tick()
  assert.equal(fired, 1)
  state.lastFiredAt = {}
  await scheduler.tick()
  assert.equal(fired, 1, 'the same occurrence must not fire twice')
  assert.ok(
    Object.values(state.lastHandled).some(key => String(key).includes('t1')),
    'the occurrence key is recorded',
  )
})

test('a blocked occurrence is reported so the gap can be explained', async () => {
  const skipped = []
  const scheduler = createScheduler({
    listTasks: async () => [{ id: 't2', title: 'y', trigger, createdAt: LAST_FIRED }],
    listCarriers: async () => [],
    nextFireAt,
    isDue,
    now: fixedNow,
    mode: MODE_OWN,
    isTaskBlocked: () => true,
    onSkipped: async (task, info) => { skipped.push(info) },
    runTask: async () => { throw new Error('must not run while blocked') },
  })
  const summary = await scheduler.tick()
  assert.equal(summary.fired, 0)
  assert.equal(skipped.length, 1, 'the skip is reported once')
  assert.equal(skipped[0].reason, 'skipped_overlap')
  assert.ok(String(skipped[0].occurrenceKey).includes('t2'))
  assert.ok(skipped[0].scheduledFor, 'the skipped instant is named')
})

test('an occurrence is not claimed while the host is not ready', async () => {
  // Claim-first means a failed start would consume the instant forever, so the
  // readiness gate has to run before the claim, not after.
  let ready = false
  let fired = 0
  const state = { lastFiredAt: {}, leases: {}, lastHandled: {} }
  const scheduler = createScheduler({
    listTasks: async () => [{ id: 't3', title: 'z', trigger, createdAt: LAST_FIRED }],
    listCarriers: async () => [],
    nextFireAt,
    isDue,
    now: fixedNow,
    mode: MODE_OWN,
    state,
    isReady: () => ready,
    runTask: async () => { fired += 1; return { runId: 'r3' } },
  })

  await scheduler.tick()
  assert.equal(fired, 0, 'nothing runs before the host is ready')
  assert.equal(Object.keys(state.lastHandled).length, 0, 'the instant stays unclaimed, so it can retry')

  ready = true
  await scheduler.tick()
  assert.equal(fired, 1, 'the same occurrence fires once the host is up')
})

test('a prepare failure releases the claim once and the same occurrence retries', async () => {
  const state = { lastFiredAt: {}, leases: {}, lastHandled: {} }
  let calls = 0
  const scheduler = createScheduler({
    listTasks: async () => [{ id: 't-retry', title: 'retry', trigger, createdAt: LAST_FIRED }],
    listCarriers: async () => [],
    nextFireAt,
    isDue,
    now: fixedNow,
    mode: MODE_OWN,
    state,
    runTask: async (_task, context) => {
      calls += 1
      if (calls === 1) throw markDispatchPhase(new Error('workspace unavailable'), 'prepare')
      return { runId: context.runId }
    },
  })

  const first = await scheduler.tick()
  await flush()
  assert.equal(first.fired, 1, 'fired counts dispatch attempts, not successes')
  assert.equal(calls, 1)
  assert.equal(state.lastHandled['t-retry'], undefined, 'a retryable prepare failure releases the claim')
  const failed = state.dispatchFailures['t-retry']
  assert.equal(failed.attempts, 1)
  assert.ok(failed.occurrenceKey)
  assert.match(failed.lastError, /workspace unavailable/)
  assert.deepEqual(scheduler.status().runningTaskIds, [])
  assert.equal(scheduler.status().counters.dispatchFailed, 0)

  const second = await scheduler.tick()
  await flush()
  assert.equal(second.fired, 1)
  assert.equal(calls, 2, 'the next tick retries the same occurrence exactly once')
  assert.equal(state.dispatchFailures['t-retry'], undefined, 'success clears the pending failure')
  assert.ok(state.lastFiredAt['t-retry'], 'success advances the watermark')
  assert.ok(Object.values(state.lastHandled).some(key => key.includes('t-retry')))
  assert.equal(scheduler.status().counters.dispatchFailed, 0)
})

test('three prepare failures stop retries, keep the claim, and expose a failed dispatch', async () => {
  const { entries, log } = captureLog()
  const state = { lastFiredAt: {}, leases: {}, lastHandled: {} }
  let calls = 0
  const contexts = []
  const failedCallbacks = []
  const scheduler = createScheduler({
    listTasks: async () => [{ id: 't-exhaust', title: 'exhaust', trigger, createdAt: LAST_FIRED }],
    listCarriers: async () => [],
    nextFireAt,
    isDue,
    log,
    now: fixedNow,
    mode: MODE_OWN,
    state,
    runTask: async (_task, context) => {
      calls += 1
      contexts.push(context)
      throw markDispatchPhase(new Error('prepare ' + calls), 'prepare')
    },
    onDispatchFailed: async (_task, info) => { failedCallbacks.push(info) },
  })

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const summary = await scheduler.tick()
    await flush()
    assert.equal(summary.fired, 1)
    assert.equal(summary.dispatchFailed, attempt === 3 ? 1 : 0)
    assert.equal(calls, attempt)
    assert.equal(state.dispatchFailures['t-exhaust'].attempts, attempt)
    if (attempt < 3) {
      assert.equal(state.lastHandled['t-exhaust'], undefined, 'only attempts before the limit release the claim')
    } else {
      assert.equal(state.lastHandled['t-exhaust'], state.dispatchFailures['t-exhaust'].occurrenceKey)
    }
    assert.deepEqual(scheduler.status().runningTaskIds, [])
  }
  assert.equal(failedCallbacks.length, 1)
  assert.equal(failedCallbacks[0].attempts, 3)
  assert.equal(failedCallbacks[0].runId, contexts[2].runId, 'the reported runId is the third lease id')
  assert.equal(failedCallbacks[0].occurrenceKey, state.dispatchFailures['t-exhaust'].occurrenceKey)
  assert.equal('sessionId' in failedCallbacks[0], false, 'a prepare failure never invents a Session')
  assert.equal(scheduler.status().counters.dispatchFailed, 1)
  assert.ok(entries.some(entry => entry.message === 'task_dispatch_retry'))
  assert.ok(entries.some(entry => entry.message === 'task_dispatch_exhausted'))

  const afterLimit = await scheduler.tick()
  await flush()
  assert.equal(afterLimit.fired, 0)
  assert.equal(calls, 3, 'the retained claim prevents a fourth dispatch')
  assert.equal(failedCallbacks.length, 1)
})

test('an unmarked failure after prepare keeps the claim and is never retried', async () => {
  const state = { lastFiredAt: {}, leases: {}, lastHandled: {} }
  let calls = 0
  let failedCallbacks = 0
  const scheduler = createScheduler({
    listTasks: async () => [{ id: 't-session', title: 'session', trigger, createdAt: LAST_FIRED }],
    listCarriers: async () => [],
    nextFireAt,
    isDue,
    now: fixedNow,
    mode: MODE_OWN,
    state,
    runTask: async () => {
      calls += 1
      throw new Error('prompt failed after the Session was created')
    },
    onDispatchFailed: () => { failedCallbacks += 1 },
  })

  await scheduler.tick()
  await flush()
  assert.equal(calls, 1)
  assert.ok(state.lastHandled['t-session'], 'a post-prepare failure must not release the claim')
  assert.deepEqual(state.dispatchFailures, {})
  await scheduler.tick()
  await flush()
  assert.equal(calls, 1, 'the same occurrence is never dispatched again')
  assert.equal(failedCallbacks, 0)
  assert.equal(state.lastFiredAt['t-session'], undefined)
})
