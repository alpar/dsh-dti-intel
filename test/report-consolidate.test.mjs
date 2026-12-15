import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { consolidateReports, legacyReportSources } from '../lib/automation/reports/report-consolidate.js'

function sandbox() {
  const home = mkdtempSync(join(tmpdir(), 'dti-consolidate-'))
  const target = join(home, '.dsh', '.dsh-dti-intel_workspace')
  const legacy = join(home, '.dsh', 'automation', 'digital-twin-intel-pipeline', 'reports')
  const bot = join(home, '.dsh', 'bot', 'workspace', 'reports')
  for (const dir of [join(target, 'reports'), legacy, bot]) mkdirSync(dir, { recursive: true })
  return { home, target, legacy, bot, done: () => rmSync(home, { recursive: true, force: true }) }
}

test('an identical report is not copied twice', () => {
  const s = sandbox()
  try {
    writeFileSync(join(s.target, 'reports', '2026-12-04-a.md'), '# same\n', 'utf8')
    writeFileSync(join(s.legacy, '2026-12-04-a.md'), '# same\n', 'utf8')
    const result = consolidateReports(s.target, legacyReportSources(join(s.home, '.dsh')))
    assert.deepEqual(result, { copied: 0, renamed: 0, identical: 1, skipped: 0 })
    assert.deepEqual(readdirSync(join(s.target, 'reports')).sort(), ['2026-12-04-a.md'])
  } finally { s.done() }
})

test('a different body is kept under a labelled name', () => {
  const s = sandbox()
  try {
    writeFileSync(join(s.target, 'reports', '2026-12-deepdive.md'), '# new\n', 'utf8')
    writeFileSync(join(s.legacy, '2026-12-deepdive.md'), '# old and longer\n', 'utf8')
    const result = consolidateReports(s.target, legacyReportSources(join(s.home, '.dsh')))
    assert.equal(result.renamed, 1)
    const names = readdirSync(join(s.target, 'reports')).sort()
    assert.deepEqual(names, ['2026-12-deepdive--legacy-pipeline.md', '2026-12-deepdive.md'])
    assert.match(readFileSync(join(s.target, 'reports', '2026-12-deepdive--legacy-pipeline.md'), 'utf8'), /old and longer/)
  } finally { s.done() }
})

test('a missing target report is copied under its own name', () => {
  const s = sandbox()
  try {
    writeFileSync(join(s.bot, '2026-12-05-b.md'), '# only here\n', 'utf8')
    const result = consolidateReports(s.target, legacyReportSources(join(s.home, '.dsh')))
    assert.equal(result.copied, 1)
    assert.deepEqual(readdirSync(join(s.target, 'reports')), ['2026-12-05-b.md'])
  } finally { s.done() }
})

test('logs and backups are never treated as reports', () => {
  const s = sandbox()
  try {
    writeFileSync(join(s.legacy, 'operation-log.md'), '# log\n', 'utf8')
    writeFileSync(join(s.legacy, '2026-W02-research-brief.bak-20261207-0600.md'), '# backup\n', 'utf8')
    const result = consolidateReports(s.target, legacyReportSources(join(s.home, '.dsh')))
    assert.deepEqual(result, { copied: 0, renamed: 0, identical: 0, skipped: 2 })
    assert.deepEqual(readdirSync(join(s.target, 'reports')), [])
  } finally { s.done() }
})

test('a second run is a no-op', () => {
  const s = sandbox()
  try {
    writeFileSync(join(s.target, 'reports', '2026-12-deepdive.md'), '# new\n', 'utf8')
    writeFileSync(join(s.legacy, '2026-12-deepdive.md'), '# old\n', 'utf8')
    const sources = legacyReportSources(join(s.home, '.dsh'))
    const first = consolidateReports(s.target, sources)
    assert.equal(first.renamed, 1)
    const before = readdirSync(join(s.target, 'reports')).sort()
    const again = consolidateReports(s.target, sources)
    // The labelled copy now exists, so the source reads as already present:
    // no new file, which is what idempotent means here.
    assert.equal(again.copied, 0)
    assert.equal(again.renamed, 0)
    assert.deepEqual(readdirSync(join(s.target, 'reports')).sort(), before)
  } finally { s.done() }
})
