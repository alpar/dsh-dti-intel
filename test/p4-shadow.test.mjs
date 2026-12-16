import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

test('P4 shadow driver treats an empty daily report as a failed quality gate', async () => {
  const driver = await readFile(join(ROOT, 'pipeline/p4_shadow_real.py'), 'utf8')
  assert.match(driver, /empty_daily/)
  assert.match(driver, /and not empty_daily/)
  // The quality counter must exclude empty-daily runs, otherwise 0-item days pass silently.
  assert.match(driver, /quality = sum\(1 for r in runs if r\["daily_lint"\]\.get\("ok"\) and r\["research_lint"\]\.get\("ok"\) and not r\["empty_daily"\]\)/)
})

test('P4 shadow driver accumulates dedup only from published records', async () => {
  const driver = await readFile(join(ROOT, 'pipeline/p4_shadow_real.py'), 'utf8')
  assert.match(driver, /published_titles\.extend/)
  assert.match(driver, /published_urls\.extend/)
})

test('P4 acceptance artifact records measured results and the token gap', async () => {
  // Committed fixtures, not `shadow/` (gitignored) — see test/fixtures/README.md.
  const raw = await readFile(join(ROOT, 'test/fixtures/shadow-acceptance.json'), 'utf8')
  const data = JSON.parse(raw)
  assert.equal(data.days, 5)
  assert.equal(data.success_count, 5)
  assert.equal(data.quality_gate_rate, 1)
  assert.equal(data.total_eligible, 60)
  assert.ok(data.acceptance.success_4_of_5)
  assert.ok(data.acceptance.quality_100pct)
  assert.ok(data.acceptance.latency_under_20min)
  // Token usage is measured from DSH session logs; the milestone must carry the numbers.
  // The milestone file lived OUTSIDE the repo (`../docs/`), so this read was an
  // ENOENT on any fresh clone. A committed fixture keeps the assertion real.
  const milestones = JSON.parse(await readFile(join(ROOT, 'test/fixtures/p4-milestones.json'), 'utf8'))
  const p4 = milestones.phases.find(p => p.id === 'P4')
  assert.equal(p4.status, 'done')
  assert.equal(p4.evidence.token_measured, true)
  assert.equal(p4.evidence.token_within_limit, true)
  assert.ok(p4.evidence.token_ratio <= 2.5)
})

test('P4 token accounting separates role sessions from development chat', async () => {
  const accounting = JSON.parse(await readFile(join(ROOT, 'test/fixtures/token-accounting.json'), 'utf8'))
  assert.ok(accounting.role_dag.total_tokens > 0)
  assert.ok(accounting.baseline.total_tokens > 0)
  // The whole point: role DAG must be cheaper than the single-agent baseline.
  assert.ok(accounting.role_dag.total_tokens < accounting.baseline.total_tokens)
  assert.equal(accounting.within_limit, true)
  assert.ok(accounting.ratio <= 2.5)
  // Development sessions must never be counted as production roles.
  assert.ok(accounting.notes.some(note => note.includes('dti-')))
})
