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
  assert.deepEqual(migrationIds(), ['1-ddi-to-dti', '1-strip-builtin-prefix', '1-rename-lock-dir', '2-webfetch-retrieval-grant'])
})

test('the webfetch grant heal unions retrieval roles into a stored verifier-only row', async () => {
  const { dir, done } = scratch()
  try {
    writeFileSync(join(dir, 'dti_automation.json'), JSON.stringify({
      unit: { name: 'dti_automation', version: 1 },
      global: null,
      tables: {
        source_settings: {
          webfetch: { sourceId: 'webfetch', enabled: true, roles: ['dti-verifier'], budget: 8, updatedAt: '2026-12-20T04:09:25.542Z' },
        },
        source_meta: { main: { revision: 16, legacyImportedRunIds: [], updatedAt: '2026-12-20T04:09:25.542Z' } },
      },
    }, null, 2))
    const outcome = runMigrations(dir)
    assert.deepEqual(outcome.failed, [], 'the heal must not fail on a real-shaped document')
    const doc = JSON.parse(readFileSync(join(dir, 'dti_automation.json'), 'utf8'))
    const row = doc.tables.source_settings.webfetch
    for (const role of ['dti-collector-cn', 'dti-collector-en', 'dti-verifier']) {
      assert.ok(row.roles.includes(role), 'grant includes ' + role)
    }
    assert.equal(doc.tables.source_meta.main.revision, 17, 'the settings revision advances so cached gateway state re-reads')
    assert.ok(existsSync(watermarkPath(dir)), 'the watermark records the heal')
    const second = runMigrations(dir)
    assert.deepEqual(second.skipped, migrationIds(), 'the heal runs once (watermark), so it never re-writes')
  } finally { done() }
})

test('the webfetch grant heal is a no-op for fresh installs and complete grants', async () => {
  // Fresh install: no stored row yet; ensureSeeded creates it from the new
  // RETRIEVAL_ROLES default, so there is nothing to heal.
  const { dir, done } = scratch()
  try {
    const outcome = runMigrations(dir)
    assert.ok(outcome.ran.includes('2-webfetch-retrieval-grant'))
    assert.equal(readWatermark(dir).applied.includes('2-webfetch-retrieval-grant'), true)
  } finally { done() }
  // Already-complete grant: the row must not be rewritten.
  const second = scratch()
  try {
    const row = { sourceId: 'webfetch', enabled: true, roles: ['dti-collector-cn', 'dti-collector-en', 'dti-verifier'], budget: 8, updatedAt: '2026-12-20T04:09:25.542Z' }
    writeFileSync(join(second.dir, 'dti_automation.json'), JSON.stringify({
      unit: { name: 'dti_automation', version: 1 }, global: null,
      tables: { source_settings: { webfetch: row }, source_meta: { main: { revision: 3, legacyImportedRunIds: [], updatedAt: 'x' } } },
    }, null, 2))
    const before = readFileSync(join(second.dir, 'dti_automation.json'), 'utf8')
    runMigrations(second.dir)
    assert.equal(readFileSync(join(second.dir, 'dti_automation.json'), 'utf8'), before, 'a complete grant is left byte-identical')
    assert.equal(JSON.parse(before).tables.source_meta.main.revision, 3, 'and the revision stays put')
  } finally { second.done() }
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

test('the retired carrier pointer has no production reader or writer', () => {
  // The real-install audit found zero non-empty carrierId rows in the active
  // domain (16 tasks) and the legacy domain plus backup (13 each), and every
  // profile uses the repository link with no explicit rollback config. Removing
  // the read/write path is therefore safe; this guard keeps it gone.
  const files = [
    'src/automation/tasks/task-model.ts',
    'src/automation/tasks/task-service.ts',
    'src/automation/tasks/task-store.ts',
    'src/automation/scheduling/scheduler.ts',
    'src/automation/assembly.ts',
    'src/automation/runs/session-runner-support.ts',
  ]
  for (const relative of files) {
    const source = readFileSync(new URL('../' + relative, import.meta.url), 'utf8')
    assert.equal(source.includes('carrierId'), false, relative + ' must not read or write carrierId')
  }
})
