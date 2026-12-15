import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readLastTurnEndFromLog, sessionsRootFor } from '../lib/automation/runs/session-log.js'

test('the sessions root is resolved from the DSH home, not by walking up a data path', () => {
  assert.equal(sessionsRootFor({ DSH_HOME: '/home/u/.dsh' }), '/home/u/.dsh/sessions')
  // A home is always derivable (the host user's), so the reader never silently
  // points at a directory that does not exist.
  assert.ok(sessionsRootFor({}).endsWith('/.dsh/sessions'))
})

test('the log reader returns the last turn end, not the first', (t) => {
  const probe = spawnSync('zstd', ['--version'], { encoding: 'utf8' })
  if (probe.status !== 0) { t.skip('zstd is not installed here'); return }

  const dir = mkdtempSync(join(tmpdir(), 'dti-session-log-'))
  try {
    const sessions = join(dir, 'sessions')
    const target = join(sessions, 'project-a', 'session-x')
    mkdirSync(target, { recursive: true })
    const plain = join(dir, 'sample.jsonl')
    writeFileSync(plain, [
      JSON.stringify({ type: 'turn/end', data: { reason: { kind: 'aborted' } } }),
      JSON.stringify({ type: 'turn/end', data: { reason: { kind: 'completed' } } }),
    ].join('\n') + '\n')
    const packed = spawnSync('zstd', ['-q', '-f', plain, '-o', join(target, 'session.v4.jsonl.zstd')], { encoding: 'utf8' })
    if (packed.status !== 0) { t.skip('could not build the fixture'); return }

    assert.deepEqual(readLastTurnEndFromLog(sessions, 'session-x'), { kind: 'completed' })
    assert.equal(readLastTurnEndFromLog(sessions, 'session-missing'), undefined)
    assert.equal(readLastTurnEndFromLog(join(dir, 'nope'), 'session-x'), undefined)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
