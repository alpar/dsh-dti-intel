/**
 * The migration registry: a watermark that survives a write.
 *
 * The design sketched the watermark as a top-level `migrations` key of the domain
 * document. That design cannot work: `openJsonDomain` rebuilds its in-memory
 * document from exactly `unit`/`global`/`tables`, so the first table write
 * persists a document without the key. The first test below pins that fact, so a
 * future "simplification" back to one file fails loudly instead of silently
 * re-running every migration on every boot.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  MIGRATIONS,
  migrationIds,
  readWatermark,
  runMigrations,
  watermarkPath,
} from '../lib/automation/storage/migration-registry.js'
import { openJsonDomain } from '../lib/automation/storage/json-domain.js'

function scratch() {
  const dir = mkdtempSync(join(tmpdir(), 'dti-migrate-'))
  return { dir, done: () => rmSync(dir, { recursive: true, force: true }) }
}

/** A migration that records it ran and always succeeds. */
function stub(id, options = {}) {
  const calls = { count: 0 }
  return {
    id,
    version: 1,
    summary: 'stub ' + id,
    calls,
    run: () => {
      calls.count += 1
      if (options.throws) throw new Error('boom ' + id)
      return { changed: options.changed === true }
    },
  }
}

test('the watermark cannot live in the domain document, so it has its own file', async () => {
  // Measured, not assumed. If this ever starts passing with the key intact, the
  // registry could be simplified — but the current json backend drops it.
  const { dir, done } = scratch()
  const previous = process.env.DTI_STORAGE_DIR
  try {
    process.env.DTI_STORAGE_DIR = dir
    writeFileSync(join(dir, 'probe.json'), JSON.stringify({
      unit: { name: 'probe', version: 1 },
      global: null,
      migrations: { applied: ['x'] },
      tables: { runs: {} },
    }, null, 2))
    const domain = await openJsonDomain('probe', 1, ['runs'])
    await domain.tables.runs.put('k', { value: 1 })
    const after = JSON.parse(readFileSync(join(dir, 'probe.json'), 'utf8'))
    assert.deepEqual(Object.keys(after).sort(), ['global', 'tables', 'unit'],
      'a table write rewrites the document without unknown top-level keys')
    assert.equal('migrations' in after, false, 'which is why the watermark is a sibling file')
    assert.equal(watermarkPath(dir), join(dir, 'migrations.json'))
  } finally {
    process.env.DTI_STORAGE_DIR = previous
    done()
  }
})

test('every registered migration is well formed and the order is stable', () => {
  const seen = new Set()
  for (const migration of MIGRATIONS) {
    assert.match(migration.id, /^\d+-[a-z0-9-]+$/, 'id must be `N-kebab-case`: ' + migration.id)
    assert.equal(seen.has(migration.id), false, 'duplicate id: ' + migration.id)
    seen.add(migration.id)
    assert.ok(Number.isInteger(migration.version) && migration.version > 0, 'version must be a positive integer')
    assert.ok(migration.summary.trim().length > 0, 'summary must say what it does')
  }
  // Order is a contract: the namespace rename must precede anything that reads
  // the renamed document.
  assert.deepEqual(migrationIds(), ['1-ddi-to-dti', '1-strip-builtin-prefix', '1-rename-lock-dir'])
})

test('the first pass runs everything and records it', () => {
  const { dir, done } = scratch()
  try {
    const outcome = runMigrations(dir)
    assert.deepEqual(outcome.failed, [], 'nothing should fail against an empty directory')
    assert.deepEqual(outcome.ran, migrationIds(), 'every migration runs once')
    assert.deepEqual(outcome.skipped, [])
    const watermark = readWatermark(dir)
    assert.deepEqual(watermark.applied, migrationIds(), 'the watermark records all of them')
    for (const id of migrationIds()) {
      assert.match(watermark.ranAt[id], /^\d{4}-\d{2}-\d{2}T/, 'ranAt carries a timestamp for ' + id)
    }
    assert.ok(existsSync(watermarkPath(dir)), 'the file is actually written')
  } finally { done() }
})

test('the second pass is a no-op', () => {
  const { dir, done } = scratch()
  try {
    runMigrations(dir)
    const before = readFileSync(watermarkPath(dir), 'utf8')
    const outcome = runMigrations(dir)
    assert.deepEqual(outcome.ran, [], 'nothing runs again')
    assert.deepEqual(outcome.skipped, migrationIds(), 'all of them are recognised as applied')
    assert.equal(readFileSync(watermarkPath(dir), 'utf8'), before, 'and the watermark is not rewritten')
  } finally { done() }
})

test('a failing migration is retried and never advances the watermark', () => {
  const { dir, done } = scratch()
  try {
    const bad = stub('1-bad', { throws: true })
    const good = stub('2-good')

    const first = runMigrations(dir, undefined, [bad, good])
    assert.deepEqual(first.failed, ['1-bad'], 'the throw is reported, not swallowed')
    assert.deepEqual(first.ran, ['2-good'], 'a later migration still runs')
    assert.deepEqual(readWatermark(dir).applied, ['2-good'], 'the failure is not recorded as applied')
    assert.equal(bad.calls.count, 1)

    // Next boot: the failed one retries, the succeeded one is skipped.
    const second = runMigrations(dir, undefined, [bad, good])
    assert.deepEqual(second.failed, ['1-bad'], 'still failing, still retried')
    assert.equal(bad.calls.count, 2, 'it was actually attempted again')
    assert.equal(good.calls.count, 1, 'the applied one was not re-run')

    // And once it can succeed, it is recorded.
    bad.run = () => ({ changed: true })
    const third = runMigrations(dir, undefined, [bad, good])
    assert.deepEqual(third.ran, ['1-bad'])
    assert.deepEqual(readWatermark(dir).applied, ['2-good', '1-bad'])
  } finally { done() }
})

test('a successful migration that changed nothing still advances the watermark', () => {
  // "finished, nothing to do" and "did something" are different facts. Conflating
  // them would re-run every check on every start, which is the cost the registry
  // exists to remove.
  const { dir, done } = scratch()
  try {
    const noop = stub('1-noop', { changed: false })
    runMigrations(dir, undefined, [noop])
    assert.deepEqual(readWatermark(dir).applied, ['1-noop'])
    const second = runMigrations(dir, undefined, [noop])
    assert.deepEqual(second.skipped, ['1-noop'], 'a no-op migration is not re-run')
    assert.equal(noop.calls.count, 1)
  } finally { done() }
})

test('a corrupt watermark reads as "nothing applied" instead of throwing', () => {
  const { dir, done } = scratch()
  try {
    writeFileSync(watermarkPath(dir), '{ this is not json')
    assert.deepEqual(readWatermark(dir), { applied: [], ranAt: {} })

    // And an unreadable watermark costs a re-run, never a crash.
    const outcome = runMigrations(dir, undefined, [stub('1-x')])
    assert.deepEqual(outcome.ran, ['1-x'])
    assert.deepEqual(readWatermark(dir).applied, ['1-x'], 'and is repaired on the next write')

    // A structurally wrong shape is tolerated too.
    writeFileSync(watermarkPath(dir), JSON.stringify({ applied: 'not-an-array', ranAt: 7 }))
    assert.deepEqual(readWatermark(dir), { applied: [], ranAt: {} })
  } finally { done() }
})

test('runMigrations never throws, even if the directory is unusable', () => {
  // A storage migration that cannot run must leave the plugin working on what is
  // already there. This is the contract `domain-access.ts` relies on.
  const outcome = runMigrations('/dev/null/not-a-directory', undefined, [])
  assert.deepEqual(outcome, { ran: [], failed: [], skipped: [] })
})

test('carrierId is never written with a non-empty value', async () => {
  // Precondition for removing `carrierId` in a later release: the registry makes
  // the removal safe, but only once nothing writes a real value. This guards the
  // fact rather than the plan.
  const source = readFileSync(new URL('../src/automation/tasks/task-model.ts', import.meta.url), 'utf8')
  // Object-literal writes only: `carrierId: <expr>` inside a `{` block. A bare
  // `carrierId: string` is a type declaration and says nothing about values.
  const writes = [...source.matchAll(/\{\s*[\s\S]{0,400}?carrierId\s*:\s*([^,\n}]+)/g)].map(match => match[1].trim())
  assert.ok(writes.length > 0, 'expected to find the carrierId write sites at all')
  for (const value of writes) {
    // An interface member is followed by a newline and no expression punctuation;
    // skip those rather than asserting on a declaration.
    if (/^(string|number|boolean|unknown)$/.test(value)) continue
    assert.ok(
      value === "''" || value.startsWith('String('),
      'carrierId must only be written empty or preserved, never invented: ' + value,
    )
  }
})
