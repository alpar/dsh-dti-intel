#!/usr/bin/env node
/**
 * Decode a DSH session log quickly and pull out the facts a QA run needs.
 *
 * `session.v4.jsonl.zstd` is a concatenation of zstd frames, one per append.
 * Node's `zstdDecompressSync` (and the streaming API) stop after the first
 * frame — on a real 179-frame log that returned 212 bytes of 1.6 MB. The `zstd`
 * CLI (`zstd -dc`) decodes every frame, so this script shells out to it and
 * falls back to per-frame `zstdDecompressSync` when the CLI is not installed.
 * Plain `.jsonl` fixtures are read directly; non-zstd, non-JSONL input fails
 * with exit code 1 instead of silently reporting 0 events.
 *
 * Usage:
 *   node scripts/session-log.mjs <file|session-dir|session-id> [options]
 *
 * Options:
 *   --json          print the extracted facts as JSON (default: readable text)
 *   --full          include every assistant text instead of only the last
 *   --session <id>  look the session id up under the sessions root
 *   --root <dir>    sessions root (default: $DSH_HOME/sessions or ~/.dsh/sessions)
 *   --events        print all decoded event lines instead of the extracted facts
 *   --limit <n>     cap the number of events/texts printed (default: 0 = no cap)
 *
 * Exit codes: 0 ok, 1 unreadable/empty log, 2 usage error.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as zlib from 'node:zlib'

const LOG_NAME = 'session.v4.jsonl.zstd'
const MAGIC = Buffer.from([0x28, 0xb5, 0x2f, 0xfd])
// `zstdDecompressSync` only exists on Node 22+. Importing it by name made the
// whole script fail to load on Node 20; probe the namespace instead so the CLI
// path still works there.
const zstdDecompressSync = typeof zlib.zstdDecompressSync === 'function' ? zlib.zstdDecompressSync : undefined

/** Sessions root: $DSH_HOME/sessions, else ~/.dsh/sessions. */
export function sessionsRoot(env = process.env) {
  const explicit = String(env.DSH_HOME || '').trim()
  const home = explicit.length > 0 ? explicit : join(homedir(), '.dsh')
  return join(home, 'sessions')
}

/** Decode a zstd buffer made of several concatenated frames, without the CLI. */
export function decodeFrames(buf) {
  if (zstdDecompressSync === undefined) {
    throw new Error('this Node runtime has no zstd decompressor; use Node 22+ or install the zstd CLI (zstd -dc)')
  }
  const out = []
  let pos = 0
  let failed = 0
  while (pos < buf.length) {
    const next = buf.indexOf(MAGIC, pos + 4)
    const end = next < 0 ? buf.length : next
    try {
      out.push(zstdDecompressSync(buf.subarray(pos, end)))
    } catch {
      failed += 1
      // A damaged frame must not hide the rest: skip it and keep going.
    }
    if (next < 0) break
    pos = next
  }
  return { text: Buffer.concat(out).toString('utf8'), frames: out.length, failed }
}

/** Decode the whole log. Prefer the zstd CLI, which handles every frame. */
export function decodeLog(file) {
  const buf = readFileSync(file)
  // Plain JSONL fixture (no zstd frame magic anywhere): parse it as-is rather
  // than returning an empty result with exit 0 after failed frame walks.
  if (buf.indexOf(MAGIC) !== 0) {
    const text = buf.toString('utf8')
    const { events } = parseEvents(text)
    if (events.length === 0) {
      return { text: '', source: 'unavailable', error: 'input is neither a zstd log nor a non-empty JSONL event log' }
    }
    return { text, source: 'plain-jsonl' }
  }
  try {
    const text = execFileSync('zstd', ['-dc', file], {
      encoding: 'utf8',
      maxBuffer: 1024 * 1024 * 1024,
      timeout: 60_000,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    if (typeof text === 'string' && text.length > 0) return { text, source: 'zstd-cli' }
  } catch { /* fall through to the pure-JS frame walk */ }
  try {
    const decoded = decodeFrames(buf)
    return { text: decoded.text, source: 'node-zstd', failedFrames: decoded.failed }
  } catch (error) {
    return { text: '', source: 'unavailable', error: String(error.message || error) }
  }
}

/** Parse jsonl lines, skipping blank lines and torn tails. */
export function parseEvents(text) {
  const events = []
  let bad = 0
  for (const line of String(text || '').split('\n')) {
    if (!line.trim()) continue
    try { events.push(JSON.parse(line)) } catch { bad += 1 }
  }
  return { events, bad }
}

function contentParts(content) {
  if (typeof content === 'string') return [{ type: 'text', text: content }]
  if (!Array.isArray(content)) return []
  return content.filter(part => part && typeof part === 'object')
}

/** Facts a QA run reads out of a session log. */
export function extractFacts(events, { full = false } = {}) {
  let session
  const models = []
  const ends = []
  const texts = []
  const toolCallNames = new Map()
  let toolCalls = 0
  const toolErrors = []
  let userMessages = 0
  let assistantMessages = 0
  for (const event of events) {
    if (!event || typeof event !== 'object') continue
    const data = event.data && typeof event.data === 'object' ? event.data : {}
    switch (event.type) {
      // The session header carries id/cwd/preset at the top level, not in data.
      case 'session': session = { id: event.id, createdAt: event.createdAt, cwd: event.cwd, agentPreset: event.agentPreset }; break
      // A real log has no `model/selection` unless the user overrode the model.
      // The model actually used sits in the request events and on each assistant
      // message's `source`; prefer an explicit selection when one exists.
      case 'model/selection':
        models.push({ provider: data.provider, model: data.model, reasoningEffort: data.reasoningEffort, from: 'model/selection' })
        break
      case 'request/header': {
        const config = data.header && typeof data.header === 'object' ? data.header.config : undefined
        if (config && typeof config === 'object' && (config.provider || config.model)) {
          models.push({ provider: config.provider, model: config.model, from: 'request/header' })
        }
        break
      }
      case 'request/context': {
        if (data.provider || data.model) {
          models.push({ provider: data.provider, model: data.model, from: 'request/context' })
        }
        break
      }
      case 'turn/end': ends.push(data.reason && typeof data.reason === 'object' ? data.reason : { kind: data.reason }); break
      case 'user/message': userMessages += 1; break
      case 'assistant/message': {
        assistantMessages += 1
        const message = data.message && typeof data.message === 'object' ? data.message : {}
        const source = message.source && typeof message.source === 'object' ? message.source : undefined
        if (source && source.kind === 'model' && (source.provider || source.model)) {
          models.push({ provider: source.provider, model: source.model, from: 'assistant/message.source' })
        }
        for (const part of contentParts(message.content)) {
          if (part.type === 'text' && typeof part.text === 'string' && part.text.trim().length > 0) texts.push(part.text)
        }
        break
      }
      case 'tool/call': {
        toolCalls += 1
        if (typeof data.callId === 'string') toolCallNames.set(data.callId, data.name || data.tool || '')
        break
      }
      case 'tool/result': {
        // Real logs put the flag and the text on `data.message`; older/synthetic
        // shapes put them at the top of `data`. Accept both.
        const message = data.message && typeof data.message === 'object' ? data.message : {}
        const isError = data.isError === true || message.isError === true
        if (!isError) break
        const callId = message.toolCallId || data.callId
        const name = data.name || data.tool || toolCallNames.get(callId) || ''
        const content = contentParts(message.content).map(part => String(part.text || '')).join('')
        const error = String(data.error || message.error || content || data.message || '').slice(0, 200)
        toolErrors.push({ name, error })
        break
      }
      default: break
    }
  }
  // The last model fact wins; an explicit `model/selection` overrides the
  // request-derived ones because it is the one the user asked for.
  const explicit = models.filter(model => model.from === 'model/selection')
  const chosen = explicit.length > 0 ? explicit[explicit.length - 1] : models.length > 0 ? models[models.length - 1] : undefined
  return {
    session,
    model: chosen,
    models,
    turnEnds: ends,
    lastTurnEnd: ends.length > 0 ? ends[ends.length - 1] : undefined,
    assistantMessages,
    userMessages,
    toolCalls,
    toolErrors,
    lastAssistantText: texts.length > 0 ? texts[texts.length - 1] : undefined,
    assistantTexts: full ? texts : undefined,
  }
}

/** Resolve a CLI target to the actual `.zstd` file. */
export function resolveLogPath(target, root = sessionsRoot()) {
  if (!target) return undefined
  const asFile = resolve(target)
  if (existsSync(asFile) && statSync(asFile).isFile()) return asFile
  if (existsSync(asFile) && statSync(asFile).isDirectory()) {
    const direct = join(asFile, LOG_NAME)
    if (existsSync(direct)) return direct
    const nested = readdirSync(asFile).map(name => join(asFile, name, LOG_NAME)).find(existsSync)
    if (nested) return nested
  }
  // Treat it as a session id under the sessions root.
  for (const project of readdirSync(root)) {
    const candidate = join(root, project, target, LOG_NAME)
    if (existsSync(candidate)) return candidate
  }
  return undefined
}

function usage() {
  return 'usage: node scripts/session-log.mjs <file|session-dir|session-id> [--json] [--full] [--events] [--limit <n>] [--session <id>] [--root <dir>]'
}

export function main(argv = process.argv.slice(2)) {
  const flag = name => argv.includes('--' + name)
  const arg = name => {
    const at = argv.indexOf('--' + name)
    return at >= 0 ? argv[at + 1] : undefined
  }
  const positional = argv.filter((value, index) => !value.startsWith('--')
    && !['--json', '--full', '--events', '--limit', '--session', '--root'].includes(argv[index - 1]))
  const target = arg('session') || positional[0]
  const root = arg('root') || sessionsRoot()
  if (!target) {
    process.stderr.write(usage() + '\n')
    return 2
  }
  let file
  try { file = resolveLogPath(target, root) } catch { file = undefined }
  if (!file) {
    process.stderr.write(`session-log: cannot find ${LOG_NAME} for ${target}\n`)
    return 1
  }
  const decoded = decodeLog(file)
  if (decoded.error !== undefined) {
    process.stderr.write(`session-log: ${decoded.error}\n`)
    return 1
  }
  const { events, bad } = parseEvents(decoded.text)
  if (events.length === 0) {
    process.stderr.write(`session-log: decoded 0 events from ${file}\n`)
    return 1
  }
  if (flag('events')) {
    const limit = Number(arg('limit') || 0)
    for (const event of (limit > 0 ? events.slice(0, limit) : events)) process.stdout.write(JSON.stringify(event) + '\n')
    return 0
  }
  const facts = extractFacts(events, { full: flag('full') })
  const report = { file, decodedBy: decoded.source, events: events.length, badLines: bad, ...facts }
  if (flag('json')) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n')
    return 0
  }
  const lines = [
    `file: ${report.file}`,
    `decodedBy: ${report.decodedBy}  events: ${report.events}  badLines: ${report.badLines}`,
    `session: ${report.session?.id || '?'}  cwd: ${report.session?.cwd || '?'}  preset: ${report.session?.agentPreset || '?'}`,
    `model: ${report.model ? report.model.provider + '/' + report.model.model : 'none'}`,
    `turnEnd: ${report.lastTurnEnd ? JSON.stringify(report.lastTurnEnd) : 'none'}`,
    `messages: user=${report.userMessages} assistant=${report.assistantMessages} toolCalls=${report.toolCalls} toolErrors=${report.toolErrors.length}`,
    `lastAssistantText:\n${report.lastAssistantText || '(none)'}`,
  ]
  if (flag('full') && report.assistantTexts) {
    lines.push('', 'allAssistantTexts:')
    report.assistantTexts.forEach((text, index) => lines.push(`--- [${index + 1}] ---\n${text}`))
  }
  process.stdout.write(lines.join('\n') + '\n')
  return 0
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main()
}
