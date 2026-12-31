import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readLastTurnEndFromLog, readAutoResumeEvidence, readTurnSegmentsFromLog, scanAutoResume, scanTurnSpans, sessionsRootFor } from '../lib/automation/runs/session-log.js'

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

test('scanAutoResume recognises a failed turn continued by a retry or a re-delivered run prompt', () => {
  const events = [
    { type: 'turn/start', seq: 1 },
    { type: 'turn/end', seq: 2, data: { reason: { kind: 'error' } } },
    { type: 'user/message', seq: 3, data: {
      source: { kind: 'retry' }, role: 'user', content: [],
    } },
    { type: 'turn/start', seq: 4 },
    { type: 'turn/end', seq: 5, data: { reason: { kind: 'completed' } } },
  ]
  const retryText = events.map(event => JSON.stringify(event)).join('\n') + '\n'
  assert.deepEqual(scanAutoResume(retryText), { resumed: true, completed: true })

  const redelivered = [
    { type: 'turn/start', seq: 1 },
    { type: 'turn/end', seq: 2, data: { reason: { kind: 'error' } } },
    { type: 'user/message', seq: 3, data: {
      source: { kind: 'user', rpcId: 'rpc-2' }, role: 'user',
      content: [{ type: 'text', text: '【DTi 私人情报站 · 自动任务】\n运行: run-redelivered\n任务: 日报' }],
    } },
    { type: 'turn/start', seq: 4 },
    { type: 'turn/end', seq: 5, data: { reason: { kind: 'completed' } } },
  ]
  const redeliveredText = redelivered.map(event => JSON.stringify(event)).join('\n') + '\n'
  assert.deepEqual(scanAutoResume(redeliveredText, 'run-redelivered'), { resumed: true, completed: true })
  // A different run's prompt in the same session is not this run's continuation.
  assert.equal(scanAutoResume(redeliveredText, 'run-other').resumed, false)
  // The first delivery of the prompt before any failed turn is not a resume.
  const firstDelivery = [
    { type: 'user/message', seq: 1, data: {
      source: { kind: 'user', rpcId: 'rpc-1' }, role: 'user',
      content: [{ type: 'text', text: '运行: run-first' }],
    } },
    { type: 'turn/start', seq: 2 },
    { type: 'turn/end', seq: 3, data: { reason: { kind: 'completed' } } },
  ].map(event => JSON.stringify(event)).join('\n') + '\n'
  assert.equal(scanAutoResume(firstDelivery, 'run-first').resumed, false)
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

test('scanTurnSpans pairs each turn/start with its turn/end and closes a trailing open turn', () => {
  const text = [
    { type: 'turn/start', time: 1000 },
    { type: 'turn/end', time: 2000 },
    { type: 'step/start', time: 2500 },
    { type: 'turn/start', time: 3000 },
    { type: 'turn/end', time: 3500 },
    { type: 'turn/start', time: 5000 },
    { type: 'step/start', time: 6000 },
  ].map(event => JSON.stringify(event)).join('\n') + '\n'
  assert.deepEqual(scanTurnSpans(text), [
    { startedAt: new Date(1000).toISOString(), finishedAt: new Date(2000).toISOString() },
    { startedAt: new Date(3000).toISOString(), finishedAt: new Date(3500).toISOString() },
    { startedAt: new Date(5000).toISOString(), finishedAt: new Date(6000).toISOString() },
  ], 'multi-turn sessions yield one span per turn; an unfinished turn closes at the last event')
})

test('readTurnSegmentsFromLog reads the compressed log and stays silent on missing sessions', (t) => {
  const probe = spawnSync('zstd', ['--version'], { encoding: 'utf8' })
  if (probe.status !== 0) { t.skip('zstd is not installed here'); return }
  const dir = mkdtempSync(join(tmpdir(), 'dti-session-turns-'))
  try {
    const sessions = join(dir, 'sessions')
    const target = join(sessions, 'project-a', 'session-t')
    mkdirSync(target, { recursive: true })
    const plain = join(dir, 'turns.jsonl')
    writeFileSync(plain, [
      { type: 'turn/start', time: 1000 },
      { type: 'turn/end', time: 2000 },
      { type: 'turn/start', time: 3000 },
      { type: 'turn/end', time: 5000 },
    ].map(event => JSON.stringify(event)).join('\n') + '\n')
    const packed = spawnSync('zstd', ['-q', '-f', plain, '-o', join(target, 'session.v4.jsonl.zstd')], { encoding: 'utf8' })
    if (packed.status !== 0) { t.skip('could not build the fixture'); return }
    assert.deepEqual(readTurnSegmentsFromLog(sessions, 'session-t'), [
      { startedAt: new Date(1000).toISOString(), finishedAt: new Date(2000).toISOString() },
      { startedAt: new Date(3000).toISOString(), finishedAt: new Date(5000).toISOString() },
    ])
    assert.deepEqual(readTurnSegmentsFromLog(sessions, 'session-missing'), [])
    assert.deepEqual(readTurnSegmentsFromLog('', 'session-t'), [])
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
