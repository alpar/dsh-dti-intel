import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { decodeFrames, decodeLog, extractFacts, parseEvents, resolveLogPath } from '../scripts/session-log.mjs'

// The real host shape (verified against a live session log): there is no
// `model/selection` unless the user overrode the model; the model lives on the
// request events and on each assistant message's `source`. Tool results carry
// the flag under `data.message.isError` and link back by `toolCallId`.
const EVENTS = [
  { type: 'session', version: 4, id: 'session-abc', cwd: '/w/one', agentPreset: 'dsh-dti-intel' },
  { type: 'request/header', data: { header: { config: { provider: 'magpie', model: 'auto/deepseek-v4.1-flash' } } } },
  { type: 'request/context', data: { provider: 'magpie', model: 'auto/deepseek-v4.1-flash', contextWindow: 1000000 } },
  { type: 'user/message', data: { content: [{ type: 'text', text: '只回复 pong' }] } },
  { type: 'assistant/message', data: { message: { role: 'assistant', source: { kind: 'model', provider: 'magpie', model: 'auto/deepseek-v4.1-flash' }, content: [{ type: 'reasoning', text: 'think' }, { type: 'text', text: 'pong' }] } } },
  { type: 'tool/call', data: { callId: 'call-1', name: 'bash' } },
  { type: 'tool/result', data: { message: { role: 'tool', isError: true, toolCallId: 'call-1', content: [{ type: 'text', text: 'boom' }] } } },
  { type: 'turn/end', data: { reason: { kind: 'completed' } } },
]

function jsonl(events) {
  return events.map(event => JSON.stringify(event)).join('\n') + '\n'
}

test('extractFacts pulls the model, reply and terminal state out of a session log', () => {
  const { events, bad } = parseEvents(jsonl(EVENTS))
  assert.equal(bad, 0)
  const facts = extractFacts(events)
  assert.equal(facts.session.id, 'session-abc')
  assert.equal(facts.model.provider, 'magpie')
  assert.equal(facts.model.model, 'auto/deepseek-v4.1-flash')
  assert.equal(facts.lastAssistantText, 'pong')
  assert.deepEqual(facts.lastTurnEnd, { kind: 'completed' })
  assert.equal(facts.assistantMessages, 1)
  assert.equal(facts.userMessages, 1)
  assert.equal(facts.toolCalls, 1)
  assert.equal(facts.toolErrors.length, 1)
})

test('a torn tail line does not hide the events before it', () => {
  const { events, bad } = parseEvents(jsonl(EVENTS) + '{"type":"assistant/message","data":')
  assert.equal(bad, 1)
  assert.equal(extractFacts(events).lastAssistantText, 'pong')
})

test('decodeFrames decodes every frame, not only the first', async () => {
  const probe = spawnSync('zstd', ['--version'], { encoding: 'utf8' })
  if (probe.status !== 0) return
  if (typeof (await import('node:zlib')).zstdDecompressSync !== 'function') return
  const dir = mkdtempSync(join(tmpdir(), 'dti-frames-'))
  try {
    // Two frames concatenated, the shape a host log grows into.
    const files = []
    for (let index = 0; index < 2; index += 1) {
      const plain = join(dir, `part-${index}.jsonl`)
      writeFileSync(plain, JSON.stringify(EVENTS[index]) + '\n')
      const packed = join(dir, `part-${index}.zstd`)
      const out = spawnSync('zstd', ['-q', '-f', plain, '-o', packed], { encoding: 'utf8' })
      assert.equal(out.status, 0)
      files.push(packed)
    }
    const buf = Buffer.concat(files.map(file => readFileSync(file)))
    const { text, frames, failed } = decodeFrames(buf)
    assert.equal(failed, 0)
    assert.ok(frames >= 2, 'both frames were walked')
    const { events } = parseEvents(text)
    assert.equal(events.length, 2, 'all frames are present, not just the first')
    assert.equal(events[0].type, 'session')
    assert.equal(events[1].type, 'request/header')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('resolveLogPath accepts a file, a session directory and a session id', () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-sessions-'))
  try {
    const target = join(root, 'project-a', 'session-x')
    mkdirSync(target, { recursive: true })
    const file = join(target, 'session.v4.jsonl.zstd')
    writeFileSync(file, '')
    assert.equal(resolveLogPath(file, root), file, 'a direct file path')
    assert.equal(resolveLogPath(target, root), file, 'a session directory')
    assert.equal(resolveLogPath('session-x', root), file, 'a session id under the root')
    assert.equal(resolveLogPath('missing', root), undefined)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('the CLI reads a session log by id and prints the extracted facts as JSON', () => {
  const probe = spawnSync('zstd', ['--version'], { encoding: 'utf8' })
  if (probe.status !== 0) return
  const root = mkdtempSync(join(tmpdir(), 'dti-cli-sessions-'))
  try {
    const target = join(root, 'project-a', 'session-cli')
    mkdirSync(target, { recursive: true })
    const plain = join(root, 'plain.jsonl')
    writeFileSync(plain, jsonl(EVENTS))
    const packed = spawnSync('zstd', ['-q', '-f', plain, '-o', join(target, 'session.v4.jsonl.zstd')], { encoding: 'utf8' })
    assert.equal(packed.status, 0)
    const out = spawnSync(process.execPath, ['scripts/session-log.mjs', 'session-cli', '--root', root, '--json'], {
      cwd: join(import.meta.dirname, '..'), encoding: 'utf8',
    })
    assert.equal(out.status, 0, out.stderr)
    const facts = JSON.parse(out.stdout)
    assert.equal(facts.model.model, 'auto/deepseek-v4.1-flash')
    assert.equal(facts.lastAssistantText, 'pong')
    assert.equal(facts.events, EVENTS.length)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('the model comes from request/assistant events when no model/selection exists', () => {
  // A real preset session logs no `model/selection`; the previous extractor
  // only read that event and reported `model: none` on every live log.
  const facts = extractFacts([
    { type: 'request/context', data: { provider: 'magpie', model: 'auto/deepseek-v4.1-flash' } },
    { type: 'assistant/message', data: { message: { role: 'assistant', source: { kind: 'model', provider: 'magpie', model: 'auto/deepseek-v4.1-flash' }, content: [{ type: 'text', text: 'pong' }] } } },
  ])
  assert.equal(facts.model.provider, 'magpie')
  assert.equal(facts.model.model, 'auto/deepseek-v4.1-flash')
  assert.ok(facts.models.some(model => model.from === 'assistant/message.source'))
})

test('an explicit model/selection still overrides the request-derived model', () => {
  const facts = extractFacts([
    { type: 'request/context', data: { provider: 'magpie', model: 'auto/deepseek-v4.1-flash' } },
    { type: 'model/selection', data: { provider: 'other', model: 'chosen-model' } },
  ])
  assert.equal(facts.model.model, 'chosen-model')
})

test('a failed tool result is read from data.message.isError and linked to its call name', () => {
  const facts = extractFacts([
    { type: 'tool/call', data: { callId: 'call-9', name: 'bash', arguments: '{}' } },
    { type: 'tool/result', data: { message: { role: 'tool', isError: true, toolCallId: 'call-9', content: [{ type: 'text', text: 'exit code 1' }] } } },
  ])
  assert.equal(facts.toolCalls, 1)
  assert.equal(facts.toolErrors.length, 1)
  assert.equal(facts.toolErrors[0].name, 'bash')
  assert.ok(facts.toolErrors[0].error.includes('exit code 1'))
})

test('a successful tool result is not counted as an error', () => {
  const facts = extractFacts([
    { type: 'tool/call', data: { callId: 'call-1', name: 'dti_template_list' } },
    { type: 'tool/result', data: { message: { role: 'tool', isError: false, toolCallId: 'call-1', content: [{ type: 'text', text: 'ok' }] } } },
  ])
  assert.equal(facts.toolCalls, 1)
  assert.equal(facts.toolErrors.length, 0)
})

test('decodeLog and the CLI accept plain JSONL fixtures without zstd compression', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-plain-jsonl-'))
  try {
    const file = join(dir, 'fixture.jsonl')
    writeFileSync(file, jsonl(EVENTS))
    const decoded = decodeLog(file)
    assert.equal(decoded.source, 'plain-jsonl')
    assert.equal(parseEvents(decoded.text).events.length, EVENTS.length)

    const out = spawnSync(process.execPath, ['scripts/session-log.mjs', file, '--json'], {
      cwd: join(import.meta.dirname, '..'), encoding: 'utf8',
    })
    assert.equal(out.status, 0, out.stderr)
    const report = JSON.parse(out.stdout)
    assert.equal(report.decodedBy, 'plain-jsonl')
    assert.equal(report.events, EVENTS.length)
    assert.equal(report.lastAssistantText, 'pong')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('non-zstd, non-JSONL input fails with exit 1 instead of silently reporting 0 events', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-bad-input-'))
  try {
    const file = join(dir, 'garbage.bin')
    writeFileSync(file, 'this is not jsonl and not zstd\nsecond line\n')
    const out = spawnSync(process.execPath, ['scripts/session-log.mjs', file, '--json'], {
      cwd: join(import.meta.dirname, '..'), encoding: 'utf8',
    })
    assert.equal(out.status, 1)
    assert.match(out.stderr, /neither a zstd log nor a non-empty JSONL/)
    assert.equal(out.stdout, '')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
