import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expectedReportPattern, inspectArtifact } from '../lib/automation/runs/run-artifact.js'

test('expectedReportPattern matches the declared slug around per-run holes', () => {
  const pattern = expectedReportPattern('reports/{{date}}-patent-monitor.md')
  assert.ok(pattern !== undefined, 'a templated path yields a matcher')
  assert.ok(pattern.test('2026-12-28-patent-monitor.md'), 'the run date fills the hole')
  assert.equal(pattern.test('patent-daily-2026-12-28.md'), false, 'a drifted name does not match')
  assert.equal(pattern.test('2026-12-28-patent-monitor.html'), false, 'the extension stays literal')
})

test('expectedReportPattern takes a literal name and stays silent without one', () => {
  const literal = expectedReportPattern('reports/daily-brief.md')
  assert.ok(literal !== undefined)
  assert.ok(literal.test('daily-brief.md'))
  assert.equal(literal.test('other.md'), false)
  assert.equal(expectedReportPattern(''), undefined, 'an empty declaration guards nothing')
  assert.equal(expectedReportPattern(undefined), undefined, 'a missing declaration guards nothing')
})

test('inspectArtifact flags a drifted report name without failing the run', () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-name-guard-'))
  try {
    const started = Date.now() - 1000
    mkdirSync(join(root, 'reports'))
    const driftedName = 'patent-daily-2026-12-28.md'
    writeFileSync(join(root, 'reports', driftedName), '## 📰 专利监测 2026-12-28\n\n> 口径：按公开日归入。\n')
    const drifted = inspectArtifact(root, started, 'monitor', 'reports/{{date}}-patent-monitor.md')
    assert.equal(drifted.kind, 'name_mismatch', 'the drifted name is recorded')
    assert.equal(drifted.file, join(root, 'reports', driftedName))

    const declaredName = '2026-12-29-patent-monitor.md'
    writeFileSync(join(root, 'reports', declaredName), '## 📰 专利监测 2026-12-29\n\n> 口径：按公开日归入。\n')
    const declared = inspectArtifact(root, started, 'monitor', 'reports/{{date}}-patent-monitor.md')
    assert.equal(declared.kind, 'ok', 'the freshest file matching the declaration passes')

    const unguarded = inspectArtifact(root, started, 'monitor')
    assert.equal(unguarded.kind, 'ok', 'no declared output keeps the old semantics')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
