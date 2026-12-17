import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SCRIPT = join(REPO_ROOT, 'scripts', 'backfill-run-errors.mjs')

test('the retired backfill entry fails closed and never rewrites legacy runs.jsonl', () => {
  const home = mkdtempSync(join(tmpdir(), 'dti-backfill-retired-'))
  try {
    const runRoot = join(home, '.dsh', 'automation', 'digital-twin-intel-pipeline', 'runs')
    mkdirSync(runRoot, { recursive: true })
    const legacy = join(runRoot, 'runs.jsonl')
    const original = JSON.stringify({ runId: 'run-old', status: 'succeeded', errorCount: 0, errors: [] }) + '\n'
    writeFileSync(legacy, original, 'utf8')

    const result = spawnSync(process.execPath, [SCRIPT, '--dry'], {
      cwd: REPO_ROOT,
      env: { ...process.env, HOME: home },
      encoding: 'utf8',
    })
    assert.notEqual(result.status, 0, 'the retired command must fail instead of pretending to repair current records')
    assert.match(result.stderr + result.stdout, /retired/i)
    assert.match(result.stderr + result.stdout, /storageDomain/)
    assert.equal(readFileSync(legacy, 'utf8'), original, 'the obsolete JSONL must stay byte-for-byte untouched')
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})
