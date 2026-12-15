/**
 * Three-layer run recording for DTI (refactor S5).
 *
 * A run is recorded at three granularities so the page can show a single run
 * row, its per-wave progress, and the per-agent detail inside a wave without
 * re-reading the whole history:
 *
 *   run   : the domain `runs` table, one row per runId
 *   wave  : the `waves` array inside that row, one entry per wave
 *   agent : the `agents` array inside that row, one entry per role/agent
 *
 * The domain table is the single store. There is no JSONL file and no per-run
 * directory: the layers are arrays on the row, so one read yields the whole run.
 * The single-writer rule (only the runner calls these) is what prevents two
 * terminal states for one runId — see the risk register "波次状态写入竞态".
 */
import { invalidInput } from '../errors.js'

/** Dynamic row accepted by the writers; known fields are normalized below. */
export interface RunRecordInput {
  [key: string]: unknown
  runId?: unknown
  taskId?: unknown
  status?: unknown
  startedAt?: unknown
  finishedAt?: unknown
  durationMs?: unknown
  errorCount?: unknown
}

export interface RunRow extends RunRecordInput {
  runId: string
  taskId: string
  status: string
  startedAt: string
  finishedAt: string
  durationMs: number
  errorCount: number
}

export interface WaveRecordInput {
  [key: string]: unknown
  wave?: unknown
  status?: unknown
}

export interface WaveRow extends WaveRecordInput {
  runId: string
  wave: number
  status: string
}

export interface AgentRecordInput {
  [key: string]: unknown
  wave?: unknown
  role?: unknown
  id?: unknown
  status?: unknown
}

export interface AgentRow extends AgentRecordInput {
  runId: string
  wave: number
  role: string
  status: string
}

const trim = (value: unknown): string => String(value ?? '').trim()

/**
 * Where run records live: the host's storage domain.
 *
 * A run record is persistent data — it must survive a workspace being cleaned,
 * moved, or replaced, so it cannot live in the task workspace. It lives in the
 * `runs` table beside the task table instead, one record per run id (updated in
 * place as the run progresses). The wave and agent layers ride inside that
 * record: they are small and always read together with it.
 *
 * A string root is still accepted so a test can point at a scratch directory;
 * that path is only ever a test fixture, never a production location.
 */
export interface RunTable {
  get(key: string): unknown
  put(key: string, value: unknown): Promise<void>
  delete(key: string): Promise<void>
  entries(): IterableIterator<[string, unknown]>
}

/** True when the value is a host table (the only accepted record store). */
export function isRunTable(value: unknown): value is RunTable {
  return value !== null && typeof value === 'object'
    && typeof (value as { get?: unknown }).get === 'function'
    && typeof (value as { put?: unknown }).put === 'function'
}

/** The table is the only record store; anything else is a caller bug. */
function requireTable(value: unknown): RunTable {
  if (!isRunTable(value)) throw invalidInput('run-record: a runs table is required')
  return value
}

/** Merge one record into the domain row for a run, keeping its nested layers. */
async function mergeRunRow(table: RunTable, runId: string, patch: Record<string, unknown>): Promise<Record<string, unknown>> {
  const previous = (table.get(runId) as Record<string, unknown> | undefined) ?? {}
  const next = { ...previous, ...patch, runId }
  await table.put(runId, next)
  return next
}


/* ── writers ─────────────────────────────────────────────────────────────── */

/** Merge one run-level record into the domain row for a run. */
export async function writeRun(runRoot: unknown, record: RunRecordInput = {}): Promise<RunRow> {
  const table = requireTable(runRoot)
  const source: RunRecordInput = record && typeof record === 'object' ? record : {}
  const runId = trim(source.runId)
  if (!runId) throw invalidInput('run-record: run.runId is required')
  const row: RunRow = {
    ...source,
    runId,
    taskId: String(source.taskId ?? ''),
    status: String(source.status ?? 'unknown'),
    startedAt: String(source.startedAt ?? ''),
    finishedAt: String(source.finishedAt ?? ''),
    durationMs: Number(source.durationMs ?? 0),
    errorCount: Number(source.errorCount ?? 0),
  }
  await mergeRunRow(table, runId, row as unknown as Record<string, unknown>)
  return row
}

/** Append one wave-level record to the run's `waves` array. */
export async function writeWave(runRoot: unknown, runId: unknown, wave: WaveRecordInput = {}): Promise<WaveRow> {
  const table = requireTable(runRoot)
  const id = trim(runId)
  if (!id) throw invalidInput('run-record: runId is required')
  const source: WaveRecordInput = wave && typeof wave === 'object' ? wave : {}
  const row: WaveRow = {
    ...source,
    runId: id,
    wave: Number(source.wave ?? 1),
    status: String(source.status ?? 'unknown'),
  }
  const current = (table.get(id) as Record<string, unknown> | undefined) ?? {}
  const waves = Array.isArray(current.waves) ? current.waves.slice() : []
  waves.push(row)
  await table.put(id, { ...current, runId: id, waves })
  return row
}

/** Append one agent/role-level record to the run's `agents` array. */
export async function writeAgent(runRoot: unknown, runId: unknown, agent: AgentRecordInput = {}): Promise<AgentRow> {
  const table = requireTable(runRoot)
  const id = trim(runId)
  if (!id) throw invalidInput('run-record: runId is required')
  const source: AgentRecordInput = agent && typeof agent === 'object' ? agent : {}
  const row: AgentRow = {
    ...source,
    runId: id,
    wave: Number(source.wave ?? 1),
    role: String(source.role ?? source.id ?? ''),
    status: String(source.status ?? 'unknown'),
  }
  const current = (table.get(id) as Record<string, unknown> | undefined) ?? {}
  const agents = Array.isArray(current.agents) ? current.agents.slice() : []
  agents.push(row)
  await table.put(id, { ...current, runId: id, agents })
  return row
}
