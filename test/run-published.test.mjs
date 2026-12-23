import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bindReportIndex, publishedReports } from '../lib/automation/runs/run-published.js'

function workspaceWith(files) {
  const root = mkdtempSync(join(tmpdir(), 'dti-published-'))
  mkdirSync(join(root, 'reports'), { recursive: true })
  for (const name of files) writeFileSync(join(root, 'reports', name), '# r\n')
  return root
}

test('the persisted index wins over a directory scan', async () => {
  // The page counts editions from the index; a run that scanned its own
  // directory disagreed as soon as a task changed workspace.
  const root = workspaceWith(['2026-12-01-newspaper.md'])
  bindReportIndex(async () => [
    { file: '2026-12-01-newspaper.md', date: '2026-12-01', workspacePath: root },
    { file: '2026-12-08-newspaper.md', date: '2026-12-08', workspacePath: root },
    // another workspace's report must not leak into this count
    { file: '2026-12-09-newspaper.md', date: '2026-12-09', workspacePath: '/elsewhere' },
  ])
  try {
    const rows = await publishedReports(root)
    assert.deepEqual(rows.map(r => r.file).sort(), ['2026-12-01-newspaper.md', '2026-12-08-newspaper.md'],
      'only this workspace rows, from the index')
  } finally {
    bindReportIndex(undefined)
    rmSync(root, { recursive: true, force: true })
  }
})

test('without an index reader the workspace scan still answers', async () => {
  const root = workspaceWith(['2026-12-01-newspaper.md', 'notes.txt'])
  bindReportIndex(undefined)
  try {
    const rows = await publishedReports(root)
    assert.deepEqual(rows.map(r => r.file), ['2026-12-01-newspaper.md'], 'non-report files are skipped')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a failing index reader falls back to the scan instead of failing the run', async () => {
  const root = workspaceWith(['2026-12-01-newspaper.md'])
  bindReportIndex(async () => { throw new Error('domain not ready') })
  try {
    const rows = await publishedReports(root)
    assert.deepEqual(rows.map(r => r.file), ['2026-12-01-newspaper.md'], 'the run must not fail on an index hiccup')
  } finally {
    bindReportIndex(undefined)
    rmSync(root, { recursive: true, force: true })
  }
})

test('a copy carries the series of its original, not a new series', async () => {
  // Consolidation writes `--legacy-pipeline` when the same period already
  // exists. Treating that suffix as part of the series gave one edition two
  // different issue numbers.
  const { reportSeries } = await import('../lib/automation/reports/report-contract.js')
  assert.equal(reportSeries('2026-12-11-newspaper.md'), reportSeries('2026-12-11-newspaper--legacy-pipeline.md'),
    'a copy belongs to the same series')
  assert.equal(reportSeries('2026-12-11-newspaper--copy-2.md'), reportSeries('2026-12-11-newspaper.md'),
    'a numbered copy too')
})

test('the report kind is read from the whole filename, not just its prefix', async () => {
  // `policy-daily-2026-W50.md` put the period last; the old prefix-only regex
  // read it as `daily` and the gate then failed a weekly report for too few
  // entries.
  const { reportKindOf } = await import('../lib/automation/reports/report-contract.js')
  assert.equal(reportKindOf('2026-W50-policy-daily.md'), 'weekly')
  assert.equal(reportKindOf('policy-daily-2026-W50.md'), 'weekly', 'period-last naming')
  assert.equal(reportKindOf('2026-12-tech-deepdive.md'), 'monthly')
  assert.equal(reportKindOf('2026-12-11-newspaper.md'), 'daily')
})

test('a workspace named by an alias spelling still counts its published reports', async () => {
  // The task may carry /tmp/x while the index recorded /private/tmp/x for the
  // same directory. A raw string compare finds nothing and restarts the edition.
  const { realpathSync } = await import('node:fs')
  const root = workspaceWith(['2026-12-01-newspaper.md'])
  const real = realpathSync(root)
  const alias = real.startsWith('/private/') ? real.slice('/private'.length) : real
  assert.notEqual(root, real, 'this test needs a workspace whose two spellings differ')
  bindReportIndex(async () => [
    { file: '2026-12-01-newspaper.md', date: '2026-12-01', workspacePath: real },
    { file: '2026-12-08-newspaper.md', date: '2026-12-08', workspacePath: real },
  ])
  try {
    const rows = await publishedReports(alias)
    assert.deepEqual(rows.map(r => r.file).sort(), ['2026-12-01-newspaper.md', '2026-12-08-newspaper.md'],
      'the alias spelling matches the real-path rows')
  } finally {
    bindReportIndex(undefined)
    rmSync(root, { recursive: true, force: true })
  }
})
