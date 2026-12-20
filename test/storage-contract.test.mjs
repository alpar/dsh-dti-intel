/**
 * The storage contract, run against all three backends.
 *
 * Why this file exists: the plugin reads its tables through one interface but
 * three different implementations, and the two that were untested are the ones
 * that broke. `tables.runs` read off a host domain silently answered `undefined`
 * and the runs list reported zero records while the file held them; the
 * in-memory backend behind `assembly.ts` could not be constructed from a test at
 * all. A shape that only one backend is checked against is not a contract.
 *
 * The same assertions run against each backend, so a divergence fails here
 * rather than in the page.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { openDomainAccess } from '../lib/automation/storage/domain-access.js'
import { openMemoryDomain } from '../lib/automation/storage/memory-domain.js'
import { openJsonDomain } from '../lib/automation/storage/json-domain.js'

// The real domainSpec table names (storage-domain.ts). 'scheduler', not
// 'schedules' — the minimal-host test caught that the hard way.
const TABLES = [
  'tasks', 'runs', 'scheduler',
  'source_settings', 'source_meta', 'source_probes', 'source_observations', 'source_state', 'source_state_log',
]

/**
 * Restore an env var without ever assigning `undefined`.
 *
 * `process.env.X = undefined` writes the STRING "undefined", not an unset var.
 * `storagesDir()` then returns it as a real path, and a later migration resolves
 * `join("undefined", ...)` relative to the cwd — which created a stray
 * `undefined/` directory inside the repo and broke the layout guard. Delete
 * instead when there was nothing to restore.
 */
function restoreEnv(name, previous) {
  if (previous === undefined) delete process.env[name]
  else process.env[name] = previous
}


/** The host's `storageDomain` service, in the two shapes it has been seen in. */
function fakeHostService(handle) {
  return { open: async () => handle }
}

/**
 * Each entry yields a fresh `DomainAccess` plus a `dispose` for whatever it left
 * behind. The three differ only in how the domain is produced — every assertion
 * below is backend-independent, which is the point.
 */
const backends = {
  'host domain via table()': async () => {
    const scratch = await mkdtemp(join(tmpdir(), 'dti-contract-host-'))
    const service = fakeHostService(openMemoryDomain('contract-host', TABLES))
    const access = openDomainAccess({ get: () => service })
    await access.ready()
    return { access, cleanup: async () => { await access.dispose(); await rm(scratch, { recursive: true, force: true }) } }
  },
  'host domain via tables{}': async () => {
    // The shape that caused the zero-records bug: a host exposing `tables` as a
    // plain record rather than a `table()` method.
    const tables = {}
    for (const name of TABLES) tables[name] = openMemoryDomain('x', [name]).table(name)
    const service = fakeHostService({ name: 'contract-legacy', tables, close: async () => {} })
    const access = openDomainAccess({ get: () => service })
    await access.ready()
    return { access, cleanup: async () => { await access.dispose() } }
  },
  'JSON fallback': async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dti-contract-json-'))
    const previous = process.env.DTI_STORAGE_DIR
    process.env.DTI_STORAGE_DIR = dir
    const handle = await openJsonDomain('contract-json', 1, TABLES)
    restoreEnv('DTI_STORAGE_DIR', previous)
    const access = openDomainAccess({ get: () => fakeHostService(handle) })
    await access.ready()
    return { access, cleanup: async () => { await access.dispose(); await rm(dir, { recursive: true, force: true }) } }
  },
}

for (const [label, build] of Object.entries(backends)) {
  test('storage contract: ' + label, async () => {
    const { access, cleanup } = await build()
    try {
      // 1. Every declared table is reachable and has the four methods.
      for (const name of TABLES) {
        const table = access.tableOrUndefined(name)
        assert.ok(table, `${label}: table '${name}' must be reachable`)
        for (const method of ['get', 'put', 'delete', 'entries']) {
          assert.equal(typeof table[method], 'function', `${label}: '${name}'.${method} must be a function`)
        }
      }

      // 2. Round-trip through one table: this is what "the record is there"
      //    means, and what the zero-records bug violated.
      const runs = access.tableOrUndefined('runs')
      assert.equal(runs.get('r1'), undefined, `${label}: an unknown key reads as undefined`)
      await runs.put('r1', { id: 'r1', status: 'succeeded' })
      assert.deepEqual(runs.get('r1'), { id: 'r1', status: 'succeeded' }, `${label}: put then get returns the row`)

      const keys = [...runs.entries()].map(([key]) => key)
      assert.deepEqual(keys, ['r1'], `${label}: entries() lists exactly what was written`)

      await runs.put('r2', { id: 'r2' })
      assert.equal([...runs.entries()].length, 2, `${label}: a second write is added, not replacing`)
      assert.equal(runs.get('r1').status, 'succeeded', `${label}: the first row survives the second write`)

      await runs.delete('r1')
      assert.equal(runs.get('r1'), undefined, `${label}: delete removes the row`)
      assert.deepEqual([...runs.entries()].map(([key]) => key), ['r2'], `${label}: delete leaves the others`)

      // 3. Tables are distinct: a key in one must not appear in another.
      const tasks = access.tableOrUndefined('tasks')
      assert.equal(tasks.get('r1'), undefined, `${label}: tables do not share a namespace`)
    } finally {
      await cleanup()
    }
  })
}

test('storage contract: an unopened domain answers undefined instead of throwing', () => {
  // The historical failure: reading a table off a handle that never opened threw
  // or silently answered undefined in a way callers did not handle, and the page
  // reported zero records rather than an error. `tableOrUndefined` is documented to
  // return undefined; this pins it, because callers rely on the difference
  // between "no domain" and "empty domain".
  const access = openDomainAccess({ get: () => undefined })
  assert.equal(access.served, false, 'a host without the service is not served')
  assert.equal(access.available, false, 'and is not available yet')
  assert.equal(access.tableOrUndefined('runs'), undefined, 'tableOrUndefined answers undefined before the open settles')
})

test('storage contract: minimal host falls back to the JSON backend and behaves the same', async () => {
  // The design called for three backends in the matrix, and this is the third:
  // a host with no `storageDomain` service at all. It still gets real storage —
  // the JSON fallback under `DTI_STORAGE_DIR` — so the same four methods must
  // behave identically. Testing only "tableOrUndefined answers undefined here"
  // would miss the case where the fallback opened but wrote to the wrong place.
  const dir = await mkdtemp(join(tmpdir(), 'dti-contract-minimal-'))
  const previous = process.env.DTI_STORAGE_DIR
  process.env.DTI_STORAGE_DIR = dir
  const access = openDomainAccess({ get: () => undefined })
  try {
    assert.equal(access.served, false, 'a host without the service is not served')
    await access.ready()
    assert.equal(access.available, true, 'the JSON fallback still provides storage')

    // The same four assertions the other two backends get.
    for (const name of TABLES) {
      const table = access.tableOrUndefined(name)
      assert.ok(table, `minimal host: table '${name}' must be reachable`)
      for (const method of ['get', 'put', 'delete', 'entries']) {
        assert.equal(typeof table[method], 'function', `minimal host: '${name}'.${method} must be a function`)
      }
    }
    const runs = access.tableOrUndefined('runs')
    await runs.put('m1', { id: 'm1', status: 'succeeded' })
    assert.deepEqual(runs.get('m1'), { id: 'm1', status: 'succeeded' })
    assert.deepEqual([...runs.entries()].map(([key]) => key), ['m1'])
    await runs.delete('m1')
    assert.equal(runs.get('m1'), undefined)
  } finally {
    await access.dispose()
    restoreEnv('DTI_STORAGE_DIR', previous)
    await rm(dir, { recursive: true, force: true })
  }
})

test('storage contract: the JSON backend reads what the previous instance wrote', async () => {
  // Durability is the one thing the in-memory backend cannot demonstrate, and it
  // is the reason the JSON fallback exists at all. Reopening the same directory
  // must surface the earlier write.
  const dir = await mkdtemp(join(tmpdir(), 'dti-contract-persist-'))
  const previous = process.env.DTI_STORAGE_DIR
  try {
    process.env.DTI_STORAGE_DIR = dir
    const first = await openJsonDomain('persist-domain', 1, TABLES)
    // The JSON backend exposes `tables{}`; the host exposes `table()`. Reading
    // the wrong one here is what the contract test above exists to catch.
    await first.tables.runs.put('kept', { id: 'kept' })
    await first.close()

    const second = await openJsonDomain('persist-domain', 1, TABLES)
    assert.deepEqual(second.tables.runs.get('kept'), { id: 'kept' }, 'a reopened domain still has the row')
    await second.close()
  } finally {
    restoreEnv('DTI_STORAGE_DIR', previous)
    await rm(dir, { recursive: true, force: true })
  }
})

test('the contract tables are the real ones the domain declares', async () => {
  // This file used to say `schedules` instead of `scheduler`, and nothing
  // failed: the first two backends took their table names from the test itself,
  // so a typo invented a table instead of exposing one. The minimal-host backend
  // opens the real domainSpec, which is what caught it. Assert the list against
  // the declaration so the next rename cannot slip through the same way.
  const { domainSpec } = await import('../lib/automation/storage/storage-domain.js')
  const declared = Object.keys(domainSpec.tables).sort()
  assert.deepEqual(
    [...TABLES].sort(),
    declared.filter(name => name !== 'reports'),
    'the contract must exercise the run-path tables the domain really declares',
  )
})

test('every domain table name is legal for the host storageDomain (lower snake_case)', async () => {
  const { domainSpec } = await import('../lib/automation/storage/storage-domain.js')
  const bad = Object.keys(domainSpec.tables).filter(name => !/^[a-z][a-z0-9_]*$/.test(name))
  assert.deepEqual(bad, [], 'host storageDomain UNIT_NAME_RE rejects: ' + bad.join(', '))
})
