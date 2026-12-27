import test from 'node:test'
import assert from 'node:assert/strict'
import { createRunWatchdog } from '../lib/automation/runs/run-watchdog.js'

test('a re-arm after an idle fire lets the next expiry reach onTimeout again', async () => {
  // The recheck re-arms a spared run; without clearing the fired flag the
  // second expiry was swallowed and a run the recheck chose to spare could
  // never be ended later.
  const fires = []
  const wd = createRunWatchdog({
    runTimeoutMinutes: 0,
    idleTimeoutMinutes: 0.002, // 120 ms
    onTimeout: reason => fires.push(reason),
  })
  // The idle deadline starts armed, like the runner does after the prompt.
  wd.armIdle()
  await new Promise(resolve => setTimeout(resolve, 300))
  assert.deepEqual(fires, ['idle_timeout'], 'the first expiry fires')
  wd.armIdle()
  await new Promise(resolve => setTimeout(resolve, 300))
  assert.deepEqual(fires, ['idle_timeout', 'idle_timeout'],
    'a re-armed idle deadline fires again when the tree stays silent')
  wd.clear()
})

test('a re-arm does not revive an already-fired wall-clock deadline', async () => {
  const fires = []
  const wd = createRunWatchdog({
    runTimeoutMinutes: 0.002, // 120 ms
    idleTimeoutMinutes: 0,   // disabled, armed by hand
    onTimeout: reason => fires.push(reason),
  })
  await new Promise(resolve => setTimeout(resolve, 300))
  assert.deepEqual(fires, ['run_timeout'])
  wd.armIdle()
  await new Promise(resolve => setTimeout(resolve, 300))
  assert.deepEqual(fires, ['run_timeout'], 'the wall-clock verdict stays advisory and fires once')
  wd.clear()
})
