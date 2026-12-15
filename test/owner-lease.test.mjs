import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createOwnerLease } from '../lib/automation/scheduling/owner-lease.js'

test('only one process owns the schedule, and an expired lease can be taken over', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-owner-'))
  let clock = 1_000
  const now = () => clock
  try {
    const a = createOwnerLease({ directory: dir, ownerId: 'owner-a', leaseMs: 100, now })
    const b = createOwnerLease({ directory: dir, ownerId: 'owner-b', leaseMs: 100, now })

    assert.equal(await a.acquire(), true, 'the first claim wins')
    assert.equal(await b.acquire(), false, 'a live lease keeps the second process on standby')
    assert.equal((await b.holder())?.ownerId, 'owner-a')

    // Still inside the TTL: the owner can renew, the other still cannot claim.
    clock += 50
    assert.equal(await a.renew(), true)
    assert.equal(await b.acquire(), false)

    // Let the lease lapse: the standby takes over with a higher fencing token.
    clock += 100
    assert.equal(await b.acquire(), true)
    const holder = await b.holder()
    assert.equal(holder?.ownerId, 'owner-b')
    assert.ok(Number(holder?.fencingToken) >= 2, 'a takeover raises the fencing token')

    // The previous owner must not be able to renew a lease it lost.
    assert.equal(await a.renew(), false, 'a stale owner cannot renew')

    // Releasing hands the schedule back immediately.
    await b.release()
    assert.equal(await a.acquire(), true)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
