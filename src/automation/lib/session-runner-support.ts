/**
 * Pure support layer for `session-runner`.
 *
 * Types, durable turn-boundary parsing, workspace resolution, artifact sync,
 * session naming and run-record adapters live here so the runner module only
 * keeps the orchestration state machine. Feishu delivery is NOT here: pushes go
 * through the legacy dsh_feishu_send.mjs script invoked by the task prompt.
 */
import { createHash, randomBytes } from 'node:crypto'
import { cp, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { writeAgent, writeRun, writeWave } from './run-record.js'
import { reportPeriodToken } from './report-contract.js'
import { notConfigured } from './errors.js'
import { digestLongMessage, ERROR_DIGEST_TRIGGER } from './error-digest.js'

const pad = (value: unknown): string => String(value).padStart(2, '0')

/** Minimal shape of the scheduler's persisted state, shared by both surfaces. */
export interface SchedulerStateLike {
  [key: string]: unknown
  lastFiredAt?: Record<string, unknown>
}

/** Process-wide run state shared by every execution surface. */
export interface TaskRunState {
  active: Map<string, string>
  lastFinishedAt: Map<string, string>
  schedulerState: SchedulerStateLike | undefined
}

/** A stored task row; every field is normalized at the point of use. */
export interface TaskRecord {
  [key: string]: unknown
  id?: unknown
  title?: unknown
  instruction?: unknown
  description?: unknown
  category?: unknown
  mode?: unknown
  workspace?: unknown
  workspaceTitle?: unknown
  context?: unknown
  templateVersion?: unknown
  trigger?: unknown
  timeZone?: unknown
  limits?: unknown
  effectiveLimits?: unknown
  notifications?: unknown
}

export interface WorkspaceInfo {
  id: string
  title: string
  path: string
}

export interface SessionLike {
  [key: string]: unknown
  snapshotEvents?: (from: number) => unknown
}

export interface AgentLike {
  [key: string]: unknown
  id?: unknown
  session?: SessionLike
  whenIdle?: () => Promise<unknown>
}

/** Minimal session-controller contract used by this module. */
export interface SessionControllerLike {
  create: (request: Record<string, unknown>) => Promise<unknown>
  prompt: (request: Record<string, unknown>, signal: AbortSignal) => Promise<unknown>
  rename: (request: Record<string, unknown>) => Promise<unknown>
  resolveAgent: (sessionId: string) => Promise<unknown>
  /** Optional: list visible Session summaries (id + parentSessionId + origin). */
  list?: (request: Record<string, unknown>) => Promise<unknown>
}

/** Minimal host context: service lookup plus the one event subscription we need. */
export interface DshContext {
  [key: string]: unknown
  get?: (name: string) => unknown
  /**
   * Subscribe to a host event. `options.global` must be honoured: a scheduled
   * run executes in a different context than a page-triggered one, and without
   * it the `session/event` hook never sees the task session's own events.
   */
  on?: (event: string, handler: (...args: unknown[]) => void, options?: Record<string, unknown>) => unknown
}

export interface RunTaskOptions {
  [key: string]: unknown
  /** The run-record store: the host's `runs` table. */
  runRoot?: unknown
  /** The host's `scheduler` table, where occurrence watermarks live. */
  schedulerRoot?: unknown
  fallbackCwd?: string
  runtime?: RuntimeLike
  trigger?: unknown
  agentPreset?: string
  profileName?: string
  signal?: AbortSignal
}

/** Runtime config snapshot recorded with a run; Feishu delivery is prompt-driven. */
export interface RuntimeLike {
  pushEnabled?: boolean
  feishuHomeChatId?: string
}

export interface RunErrorEntry {
  /** ISO time the failure was observed. */
  at: string
  /** Where the failure happened: turn / tool / timeout / storage / session. */
  phase: string
  severity: 'error' | 'warn'
  code: string
  message: string
  /** Tool name for tool-phase failures. */
  tool?: string
  /** Tool call id for correlating a result with its call. */
  callId?: string
  /** What the failing call was asked to do, so the reader can judge the failure. */
  call?: string
}

export interface RunErrorInput {
  message: unknown
  code?: unknown
  phase?: string
  severity?: 'error' | 'warn'
  tool?: string
  callId?: string
  /** Short summary of the call arguments (never the full payload). */
  call?: string
}

/** CapGen parity: keep the newest 20 distinct failures per run. */
export const MAX_ERRORS_PER_RUN = 20

/** The record shape persisted for a session run (same keys the page reads). */
export interface RoleMetric {
  role: string
  sessionId: string
  startedAt: string
  finishedAt: string
  wallMs: number
  activeMs: number
  events: number
  steps: number
  toolCalls: number
  turns: number
}

export interface SessionRunRecord {
  [key: string]: unknown
  runId: string
  taskId: string
  title: string
  status: string
  trigger: string
  startedAt: string
  finishedAt: string
  durationMs: number
  errorCount: number
  sessionId: string
  workspace: string
  workspaceTitle: string
  workspacePath: string
  roles: Array<Record<string, unknown>>
  waves: Array<Record<string, unknown>>
  roleMetrics?: RoleMetric[]
  runtime: RuntimeLike
  errors?: RunErrorEntry[]
  delivery?: unknown
  message?: string
}

interface TurnEndReason {
  kind?: unknown
  timeout?: unknown
  reason?: { kind?: unknown }
  error?: { message?: unknown; code?: unknown }
}

export interface TurnEndEventLike {
  type?: unknown
  data?: { reason?: TurnEndReason }
}

interface WorkspaceEntity {
  [key: string]: unknown
  id?: unknown
  title?: unknown
  path?: unknown
}

export function isObjectLike(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** Parse one tool call's arguments. The host sends a JSON string on `tool/call`,
 * but some adapters hand over an object; accept either so a summary never dies
 * on the wire format. */
export function toolArgumentsOf(raw: unknown): Record<string, unknown> | undefined {
  if (isObjectLike(raw)) return raw
  if (typeof raw !== 'string' || raw.trim().length === 0) return undefined
  try {
    const parsed: unknown = JSON.parse(raw)
    return isObjectLike(parsed) ? parsed : undefined
  } catch {
    return undefined
  }
}

/** Argument fields that are large prose payloads, never worth showing as context. */
const CALL_BULK_KEYS = new Set(['prompt', 'instruction', 'content', 'body', 'html', 'text', 'markdown', 'messages', 'stack'])

/**
 * One-line summary of what a tool call targeted: which query, url, path, command.
 * The reader must be able to judge a failure ("search timed out") without opening
 * the session, so the context lives on the error record itself.
 */
export function summarizeToolCall(rawArguments: unknown): string {
  const args = toolArgumentsOf(rawArguments)
  if (args === undefined) return ''
  const pick = (key: string): string => {
    const value = args[key]
    if (typeof value === 'string') return value.trim()
    if (Array.isArray(value)) return value.map(item => String(item)).join(', ')
    return ''
  }
  const parts: string[] = []
  for (const key of ['queries', 'query', 'q', 'url', 'path', 'file_path', 'command', 'repo', 'subreddit', 'platform', 'name', 'description']) {
    const value = pick(key)
    if (!value) continue
    parts.push(value.length > 120 ? value.slice(0, 117) + '...' : value)
    if (parts.length >= 2) break
  }
  if (parts.length === 0) {
    // Unknown tool shape: keep a bounded, redacted excerpt so there is still some
    // context instead of a bare error message.
    const small: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(args)) {
      if (!CALL_BULK_KEYS.has(key)) small[key] = value
    }
    let json = ''
    try { json = JSON.stringify(small) } catch { json = '' }
    if (json && json !== '{}') parts.push(json.length > 120 ? json.slice(0, 117) + '...' : json)
  }
  return parts.join(' · ')
}

export function messageOf(error: unknown): string {
  if (isObjectLike(error)) {
    const message = error.message
    if (message) return String(message)
  }
  return String(error)
}

export function codeOf(error: unknown): string {
  if (isObjectLike(error)) {
    const code = error.code
    if (code) return String(code)
  }
  return ''
}

/** Service lookup that also tolerates hosts where `ctx.get` is absent. */
export function serviceOf(ctx: DshContext, name: string): unknown {
  try {
    return typeof ctx.get === 'function' ? ctx.get(name) : undefined
  } catch {
    return undefined
  }
}

/** Last durable turn outcome, used to settle the run from reality. */
export function lastTurnEnd(session: SessionLike | undefined): TurnEndEventLike | undefined {
  try {
    if (typeof session?.snapshotEvents !== 'function') return undefined
    const events = session.snapshotEvents(0)
    if (!Array.isArray(events)) return undefined
    for (let index = events.length - 1; index >= 0; index -= 1) {
      const event = events[index]
      if (isObjectLike(event) && event.type === 'turn/end') return event as TurnEndEventLike
    }
  } catch { /* a missing session log cannot rewrite the run result */ }
  return undefined
}

/**
 * Record the fire in the scheduler's persisted state. A manual run is a real
 * occurrence: without this, the next scheduler tick still sees the task as due
 * and starts a duplicate independent Session after a restart.
 */
export async function markSchedulerFired(
  schedulerTable: unknown,
  taskId: unknown,
  finishedAt: string,
): Promise<void> {
  // Watermarks live in the domain's `scheduler` table as one `state` document.
  // This used to accept only a directory path and silently return for anything
  // else — with the table it was passed, so every manual run skipped the write
  // and the next tick saw the task as still due.
  const table = schedulerTable as { get?: (key: string) => unknown; put?: (key: string, value: unknown) => Promise<void> } | undefined
  if (!table || typeof table.get !== 'function' || typeof table.put !== 'function') return
  try {
    const current = table.get('state')
    const state: Record<string, unknown> = isObjectLike(current) ? { ...current } : {}
    if (!isObjectLike(state.lastFiredAt)) state.lastFiredAt = {}
    if (!isObjectLike(state.leases)) state.leases = {}
    ;(state.lastFiredAt as Record<string, unknown>)[String(taskId)] = finishedAt
    delete (state.leases as Record<string, unknown>)[String(taskId)]
    await table.put('state', state)
  } catch { /* persistence is best-effort; the in-memory merge still holds */ }
}

export function makeRunId(taskId: unknown): string {
  const now = new Date()
  const stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate())
    + '-' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + pad(now.getUTCSeconds())
  const safe = String(taskId || 'task').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 48)
  return 'run-' + safe + '-' + stamp + '-' + randomBytes(2).toString('hex')
}

/**
 * Reports a workspace already holds, in the shape the issue counter reads.
 *
 * Read from the reports directory rather than from the storage-domain index: a
 * run must be able to count before any page has opened, and the index is itself
 * built by scanning these files. Any read failure yields an empty list, which
 * the counter treats as "first issue" instead of failing the run.
 */
export async function publishedReports(workspaceRoot: unknown): Promise<Array<{ file: string; date: string }>> {
  const root = String(workspaceRoot || '').trim()
  if (!root) return []
  const dir = join(root, 'reports')
  let names: string[] = []
  try { names = await readdir(dir) } catch { return [] }
  const rows: Array<{ file: string; date: string }> = []
  for (const name of names) {
    if (!name.endsWith('.md')) continue
    const period = reportPeriodToken(name)
    if (period === undefined) continue
    rows.push({ file: name, date: period })
  }
  return rows
}

function workspaceFor(ctx: DshContext, task: TaskRecord, fallbackPath: string): WorkspaceInfo {
  let registry: unknown
  try { registry = ctx.get?.('workspaceRegistry') } catch { registry = undefined }
  const registryLike = isObjectLike(registry) ? registry : undefined
  const entities = registryLike && typeof registryLike.list === 'function'
    ? (registryLike.list() as WorkspaceEntity[])
    : []
  const wanted = String(task.workspace || '').trim()
  let entity = wanted && registryLike && typeof registryLike.get === 'function'
    ? (registryLike.get(wanted) as WorkspaceEntity | undefined)
    : undefined
  if (!entity && wanted) entity = entities.find(item => String(item.path || '') === wanted)
  // Older task rows may store a display title instead of an id. Resolve that
  // title against the live registry; a renamed workspace keeps its id, so the
  // id lookup above remains the normal path.
  if (!entity && task.workspaceTitle) {
    entity = entities.find(item => String(item.title || '') === String(task.workspaceTitle))
  }
  if (!entity && entities.length > 0 && !wanted) entity = entities[0]
  if (!entity) return { id: '', title: String(task.workspaceTitle || ''), path: fallbackPath }
  return { id: String(entity.id || ''), title: String(entity.title || ''), path: String(entity.path || fallbackPath) }
}

export async function runWorkspaceFor(ctx: DshContext, task: TaskRecord, fallbackPath: string): Promise<WorkspaceInfo> {
  // Keep the task's own workspace. The runner syncs artifacts to the canonical
  // pipeline root after the turn instead of moving the session there.
  return workspaceFor(ctx, task, fallbackPath)
}

/** Copy this run's workspace artifacts to the canonical pipeline root. */
export async function syncRunArtifacts(workspacePath: string, pipelineRoot: string, runId: string, startedAt: Date): Promise<void> {
  const sourceRoot = String(workspacePath || '').trim()
  const targetRoot = String(pipelineRoot || '').trim()
  if (!sourceRoot || !targetRoot || sourceRoot === targetRoot) return
  try {
    const sourceRun = join(sourceRoot, 'runs', runId)
    try {
      const info = await stat(sourceRun)
      if (info.isDirectory()) {
        const targetRun = join(targetRoot, 'runs', runId)
        await mkdir(dirname(targetRun), { recursive: true })
        await cp(sourceRun, targetRun, { recursive: true, force: true })
      }
    } catch { /* no run artifact directory */ }
    const sourceReports = join(sourceRoot, 'reports')
    const targetReports = join(targetRoot, 'reports')
    const names = await readdir(sourceReports).catch(() => [] as string[])
    const cutoff = (startedAt instanceof Date ? startedAt.getTime() : Date.now()) - 60_000
    for (const name of names) {
      if (!name.endsWith('.md')) continue
      const source = join(sourceReports, name)
      try {
        const info = await stat(source)
        if (info.mtimeMs < cutoff) continue
        await mkdir(targetReports, { recursive: true })
        await cp(source, join(targetReports, name), { force: true })
      } catch { /* one report must not fail the run */ }
    }
  } catch { /* artifact sync is best-effort; the run record still writes */ }
}

export function sessionControllerOf(ctx: DshContext): SessionControllerLike {
  const controller = serviceOf(ctx, 'sessionController')
  if (!isObjectLike(controller) || typeof controller.create !== 'function' || typeof controller.prompt !== 'function') {
    throw notConfigured('sessionController.create/prompt is required for task runs')
  }
  return controller as unknown as SessionControllerLike
}

/** MM-DD + task name + a stable 8-hex run hash. */
export function sessionTitle(task: TaskRecord | undefined, startedAt: Date, runId: string): string {
  const trigger = task && isObjectLike(task.trigger) ? task.trigger : undefined
  const timeZone = String(trigger?.timeZone || task?.timeZone || 'Asia/Shanghai')
  let stamp = ''
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone, month: '2-digit', day: '2-digit',
    }).formatToParts(startedAt instanceof Date ? startedAt : new Date(startedAt))
    const value = (type: string): string => parts.find(part => part.type === type)?.value || ''
    stamp = value('month') + '-' + value('day')
  } catch {
    const date = startedAt instanceof Date ? startedAt : new Date(startedAt)
    stamp = String(date.getUTCMonth() + 1).padStart(2, '0') + '-' + String(date.getUTCDate()).padStart(2, '0')
  }
  const name = String(task?.title || task?.id || '任务').replace(/^\[DTI\]\s*/, '').replace(/\s+/g, ' ').trim() || '任务'
  const hash = createHash('sha256').update(String(runId || '')).digest('hex').slice(0, 8)
  return (stamp + ' ' + name + ' ' + hash).slice(0, 120)
}

/** How much of a failure message is kept; CapGen keeps 2000, so long stack traces survive. */
export const MAX_ERROR_MESSAGE_CHARS = 2000

const SECRET_PATTERNS: readonly RegExp[] = [
  /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi,
  /\bsk-[A-Za-z0-9_-]{8,}/g,
  // A bare long token is only redacted when it looks like a key (mixed case and
  // digits); a plain run of one character is more likely test text or padding.
  /\b(?=[A-Za-z0-9_-]{32,}\b)(?=[^\s]*[A-Z])(?=[^\s]*[a-z])(?=[^\s]*\d)[A-Za-z0-9_-]+\b/g,
]

/**
 * Only an absolute path is redacted, and only up to its last separator: a stack
 * trace keeps its file name and line number, which is the useful part. Matching
 * to end-of-line would swallow the rest of the frame.
 */
const HOST_PATH_PATTERN = /(?:[A-Za-z]:\\|\/(?:Users|home|app|var|tmp|opt)\/)[^\s"'`:()]+[\\/][^\s"'`:()]*/g

/**
 * Error text crossing the storage boundary. Keep the readable cause, drop
 * credentials, control bytes and host paths. A short message tells the reader
 * nothing about what the run actually did, so the cap is generous.
 */
export function sanitizeRunMessage(value: unknown): string {
  let text = typeof value === 'string' ? value : String(value ?? '')
  text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
  text = text.replace(/\r\n?/g, '\n')
  for (const pattern of SECRET_PATTERNS) text = text.replace(pattern, '[redacted]')
  text = text.replace(HOST_PATH_PATTERN, '[path]')
  const trimmed = text.trim()
  // Compact long tool dumps before the length cap, so the cap never truncates
  // the cause. Short messages (SSRF, one-line errors) pass through untouched.
  let compact = trimmed
  if (trimmed.length > ERROR_DIGEST_TRIGGER || /\[exit code: [1-9]\d*\]/.test(trimmed)) {
    // Bound the scan first so a multi-megabyte dump does not cost a full pass;
    // the head names the source, the tail holds the crash.
    const scan = trimmed.length > 200000
      ? trimmed.slice(0, 8000) + '\n…\n' + trimmed.slice(-8000)
      : trimmed
    const digest = digestLongMessage(scan)
    if (digest.length < compact.length) compact = digest
  }
  return compact.length > MAX_ERROR_MESSAGE_CHARS
    ? compact.slice(0, MAX_ERROR_MESSAGE_CHARS - 3) + '...'
    : compact
}

/** Push one CapGen-shaped failure entry, deduplicated by phase + code + message. */
export function pushRunError(errors: RunErrorEntry[], input: RunErrorInput): void {
  const message = sanitizeRunMessage(input.message)
  if (message.length === 0) return
  const phase = String(input.phase || 'turn')
  const code = String(input.code || 'automation_error')
  if (errors.some(item => item.phase === phase && item.code === code && item.message === message)) return
  errors.push({
    at: new Date().toISOString(),
    phase,
    severity: input.severity || 'error',
    code,
    message,
    ...(input.tool === undefined ? {} : { tool: input.tool }),
    ...(input.callId === undefined ? {} : { callId: input.callId }),
    ...(input.call === undefined ? {} : { call: input.call }),
  })
  if (errors.length > MAX_ERRORS_PER_RUN) errors.splice(0, errors.length - MAX_ERRORS_PER_RUN)
}

/** Back-compat helper used by turn-level error paths. */
export function appendError(
  errors: RunErrorEntry[],
  message: unknown,
  code: unknown,
  severity: 'error' | 'warn' = 'error',
): void {
  pushRunError(errors, { message, code, severity, phase: 'turn' })
}

/** Flatten a tool result's model-facing content blocks into one readable line. */
/**
 * Infer a failure from a tool result that the host reported as successful.
 * Bash and HTTP probes return `isError: false` even for a non-zero exit or a
 * 4xx/5xx page, so relying on `isError` alone hides most real breakage.
 * Returns a code + severity, or undefined when the text looks clean.
 */
export function inferToolFailure(text: string): { code: string; severity: 'error' | 'warn' } | undefined {
  const body = String(text || '')
  if (body.trim().length === 0) return undefined
  if (/\[exit code: [1-9]\d*\]/.test(body)) return { code: 'COMMAND_FAILED', severity: 'error' }
  if (/SSRF blocked/i.test(body)) return { code: 'SSRF_BLOCKED', severity: 'error' }
  if (/tool call timed out|timed out after \d+/i.test(body)) return { code: 'TOOL_TIMEOUT', severity: 'error' }
  if (/fetch failed|ECONNREFUSED|ENOTFOUND|EAI_AGAIN/i.test(body)) return { code: 'NETWORK_ERROR', severity: 'error' }
  if (/(^|\n)\s*(Error|Traceback|Exception):/.test(body)) return { code: 'tool_error', severity: 'error' }
  if (/No such file or directory|command not found/i.test(body)) return { code: 'PATH_NOT_FOUND', severity: 'warn' }
  if (/Permission denied|not permitted/i.test(body)) return { code: 'PERMISSION_DENIED', severity: 'error' }
  if (/HTTP:?\s*[45]\d\d/.test(body)) return { code: 'HTTP_ERROR', severity: 'warn' }
  return undefined
}

export function toolResultText(content: unknown): string {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  const parts: string[] = []
  for (const block of content) {
    if (typeof block === 'string') {
      parts.push(block)
      continue
    }
    if (!isObjectLike(block)) continue
    const text = block.text ?? block.content
    if (typeof text === 'string' && text.trim().length > 0) parts.push(text)
  }
  return parts.join('\n').trim()
}

/** Deduplicate by phase + code + message, keep insertion order, cap the panel length. */
export function dedupeErrors(errors: readonly RunErrorEntry[]): RunErrorEntry[] {
  const seen = new Set<string>()
  return errors
    .filter(item => {
      const key = item.phase + '\u0000' + item.code + '\u0000' + item.message
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(-MAX_ERRORS_PER_RUN)
}

/** Write the live (running) row plus its wave/agent placeholders. */
export async function writeLiveRun(runRoot: unknown, record: Record<string, unknown>): Promise<void> {
  const runId = String(record.runId || '')
  try {
    await writeRun(runRoot, record)
    await writeWave(runRoot, runId, { wave: 1, status: 'running', roles: ['main'] })
    await writeAgent(runRoot, runId, { wave: 1, role: 'main', status: 'running' })
  } catch { /* live progress is best-effort; the terminal record still writes */ }
}

/** Write the terminal run row plus its final wave/agent rows. */
export async function writeTerminalRun(runRoot: unknown, record: SessionRunRecord): Promise<void> {
  const runId = String(record.runId || '')
  const status = String(record.status || '')
  try {
    await writeRun(runRoot, record)
    await writeWave(runRoot, runId, { wave: 1, status, roles: ['main'] })
    await writeAgent(runRoot, runId, { wave: 1, role: 'main', status })
  } catch { /* a recording failure must not erase the task result */ }
}
