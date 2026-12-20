import test from 'node:test'
import assert from 'node:assert/strict'
import { createBundleEnabledProbe } from '../lib/automation/scheduling/bundle-probe.js'
import { createScheduler, MODE_OWN } from '../lib/automation/scheduling/scheduler.js'
import { previousFireAt, isDue } from '../lib/automation/scheduling/schedule-calc.js'

/**
 * The seam that bit us: each half was unit-tested against a hand-written
 * boolean, so a probe whose "true" meant ENABLED could be wired to a gate whose
 * "true" meant STOP and both suites stayed green. This drives the real probe
 * through the real scheduler.
 */
const manifest = bundles => JSON.stringify({ name: 'profile', dsh: { profile: { bundles } } })
const PACKAGE = '@alpar/dsh-dti-intel'

function schedulerWithProbe(bundles) {
  const probe = createBundleEnabledProbe({
    packageName: PACKAGE,
    profileDir: '/profile',
    exists: () => true,
    readFile: () => manifest(bundles),
  })
  const log = []
  const scheduler = createScheduler({
    mode: MODE_OWN,
    listTasks: async () => [],
    listCarriers: async () => [],
    previousFireAt,
    isDue,
    log: (level, message) => log.push(message),
    // Exactly how assembly.ts wires it: stop only when the probe says disabled.
    shouldStop: () => probe() === false,
  })
  return { scheduler, log, probe }
}

test('an enabled bundle keeps the scheduler ticking', async () => {
  const { scheduler, log, probe } = schedulerWithProbe([PACKAGE])
  assert.equal(probe(), true, 'the probe reports enabled')
  const summary = await scheduler.tick()
  assert.equal(summary.skipped, false, 'enabled must not stand down')
  assert.equal(log.includes('scheduler_stopped_disabled'), false)
})

test('removing the bundle stops the scheduler and releases the lease', async () => {
  const { scheduler, log } = schedulerWithProbe([])
  const summary = await scheduler.tick()
  assert.equal(summary.skipped, true)
  assert.equal(summary.reason, 'disabled')
  assert.equal(log.includes('scheduler_stopped_disabled'), true)
})

test('a profile that cannot be read keeps the scheduler ticking', async () => {
  // Desktop may expose the profile directory only through argv, and an
  // unfamiliar layout must not be read as "disabled".
  const probe = createBundleEnabledProbe({
    packageName: PACKAGE,
    profileDir: '',
    exists: () => false,
  })
  const scheduler = createScheduler({
    mode: MODE_OWN,
    listTasks: async () => [],
    listCarriers: async () => [],
    previousFireAt,
    isDue,
    shouldStop: () => probe() === false,
  })
  assert.equal(probe(), undefined)
  const summary = await scheduler.tick()
  assert.equal(summary.skipped, false)
})
