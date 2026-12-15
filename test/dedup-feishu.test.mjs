import test from 'node:test'
import assert from 'node:assert/strict'
import { NOTIFICATION_DEFAULTS } from '../lib/automation/tasks/task-model.js'

/**
 * The Feishu push switch defaults.
 *
 * The dedup half of this file went away with `automation/lib/dedup.ts`: nothing
 * ever wrote its store, so `stats()` read a file that could not exist and the
 * board showed a permanent zero. Cross-run deduplication belongs in the report
 * index (CapGen derives `firstSeenAt` from its run records the same way), not in
 * a file nothing fills.
 */

test('the feishu switch is on by default and holds no credential', () => {
  assert.equal(NOTIFICATION_DEFAULTS.feishu, true, 'push is on unless a task turns it off')
  // The switch is a boolean, never a token: credentials live with the IM plugin.
  assert.equal(typeof NOTIFICATION_DEFAULTS.feishu, 'boolean')
  assert.deepEqual(
    Object.keys(NOTIFICATION_DEFAULTS).sort(),
    ['feishu', 'inApp', 'onFailure', 'onSuccess'],
    'no credential field may appear in the per-task switches',
  )
})
