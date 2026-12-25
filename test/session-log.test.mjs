import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readLastTurnEndFromLog, readAutoResumeEvidence, scanAutoResume, sessionsRootFor } from '../lib/automation/runs/session-log.js'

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

function autoResumeLog() {
  return [
    { type: 'turn/start', seq: 5, time: 1000 },
    { type: 'turn/end', seq: 10, time: 2000, data: { reason: { kind: 'aborted', reason: { kind: 'disposed' } } } },
    { type: 'agent/inbox/spliced', seq: 12, time: 3000, data: {
      inserted: [{ content: [{ type: 'text', text: 'continue' }], source: { kind: 'session-auto-resume' }, role: 'user' }],
    } },
    { type: 'turn/start', seq: 13, time: 3001 },
    { type: 'user/message', seq: 14, time: 3002, data: {
      content: [{ type: 'text', text: 'continue' }], source: { kind: 'session-auto-resume' }, role: 'user',
    } },
    { type: 'turn/end', seq: 50, time: 4000, data: { reason: { kind: 'completed' } } },
  ]
}

test('scanAutoResume needs the host continuation message and a turn that follows it', () => {
  const text = autoResumeLog().map(event => JSON.stringify(event)).join('\n') + '\n'
  assert.deepEqual(scanAutoResume(text), { resumed: true, completed: true })
  // An ordinary user message that merely mentions the phrase is not the host's.
  const ordinary = JSON.stringify({ type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'session-auto-resume' }] } })
  assert.equal(scanAutoResume(ordinary + '\n').resumed, false)
  // A queued continuation with no turn after it was never actually resumed.
  const queued = JSON.stringify({ type: 'agent/inbox/spliced', data: { inserted: [{ source: { kind: 'session-auto-resume' } }] } })
  assert.equal(scanAutoResume(queued + '\n').resumed, false)
})

test('readAutoResumeEvidence reads the compressed log and stays silent on missing sessions', (t) => {
  const probe = spawnSync('zstd', ['--version'], { encoding: 'utf8' })
  if (probe.status !== 0) { t.skip('zstd is not installed here'); return }
  const dir = mkdtempSync(join(tmpdir(), 'dti-session-resume-'))
  try {
    const sessions = join(dir, 'sessions')
    const target = join(sessions, 'project-a', 'session-r')
    mkdirSync(target, { recursive: true })
    const plain = join(dir, 'resume.jsonl')
    writeFileSync(plain, autoResumeLog().map(event => JSON.stringify(event)).join('\n') + '\n')
    const packed = spawnSync('zstd', ['-q', '-f', plain, '-o', join(target, 'session.v4.jsonl.zstd')], { encoding: 'utf8' })
    if (packed.status !== 0) { t.skip('could not build the fixture'); return }
    assert.deepEqual(readAutoResumeEvidence(sessions, 'session-r'), { resumed: true, completed: true })
    assert.equal(readAutoResumeEvidence(sessions, 'session-missing'), undefined)
    assert.equal(readAutoResumeEvidence('', 'session-r'), undefined)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
