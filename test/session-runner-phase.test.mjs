import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { memoryRunTable } from './helpers/memory-run-table.mjs'
import { runTaskInNewSession, taskRunState, isTaskRunning } from '../lib/automation/runs/session-runner.js'
import { dispatchPhaseOf } from '../lib/automation/errors.js'

/**
 * Batch-2 structure guards for `session-runner.ts`.
 *
 * These do not re-test run behaviour — `session-runner.test.mjs` owns that.
 * They only pin the *shape* the split was for: one exported orchestrator whose
 * body stays short, three named phases behind it, and a terminal record that
 * still lands when the supervised phase throws. Without these, the 481-line
 * function can silently grow back and nothing notices.
 */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(ROOT, 'src/automation/runs/session-runner.ts')

/** The text of one top-level function declaration, from `function` to its column-0 brace. */
function functionBody(text, name) {
  const start = text.indexOf(`function ${name}(`)
  assert.ok(start >= 0, `${name} declaration missing`)
  const end = text.indexOf('\n}', start)
  assert.ok(end > start, `${name} has no top-level closing brace`)
  return text.slice(start, end + 2)
}

test('runTaskInNewSession is an orchestrator, not the run itself', async () => {
  const text = readFileSync(SOURCE, 'utf8')
  const body = functionBody(text, 'runTaskInNewSession')
  const lines = body.split('\n').length
  assert.ok(lines <= 30, `runTaskInNewSession is ${lines} lines; it must stay a thin orchestrator`)
  for (const phase of ['prepareRun(', 'superviseRun(', 'finalizeRun(']) {
    assert.ok(body.includes(phase), `runTaskInNewSession must call ${phase}`)
  }
  assert.ok(
    body.includes('taskRunState.active.delete(context.taskKey)'),
    'only this function owns the single-flight release',
  )
})

test('the three phases exist with the contract the split promised', async () => {
  const text = readFileSync(SOURCE, 'utf8')
  assert.match(text, /async function prepareRun\(\s*ctx: DshContext,/)
  assert.match(text, /async function superviseRun\(context: RunContext\): Promise<void>/)
  assert.match(text, /async function finalizeRun\(context: RunContext\): Promise<SessionRunRecord>/)
  // The mutable state a run carries across phases lives on the context, not in
  // per-phase closures.
  for (const field of ['readonly aborted: Promise<void>', 'readonly watchdog: RunWatchdog']) {
    assert.ok(text.includes(field), `RunContext must carry ${field}`)
  }
})

test('observability responsibilities live in their own module, not in the orchestrator', async () => {
  const runner = readFileSync(SOURCE, 'utf8')
  assert.match(runner, /from '\.\/run-observability\.js'/)
  for (const owned of ['function subscribeRunEvents(', 'interface RoleSessionAccumulator', 'function callSummaryOf(']) {
    assert.equal(runner.includes(owned), false, 'session-runner must not regain ' + owned)
  }
  const observability = readFileSync(join(ROOT, 'src/automation/runs/run-observability.ts'), 'utf8')
  for (const exported of ['subscribeRunEvents', 'roleMetricsOf', 'normalizeSessionId', 'warnTerminalWriteFailed']) {
    assert.ok(observability.includes('export function ' + exported), 'run-observability must own ' + exported)
  }
})

/**
 * The contract that makes the split safe: `superviseRun` records a run-level
 * failure instead of throwing, so `finalizeRun` still produces a terminal
 * `failed` record with the error attached. This is the pre-split behaviour of
 * the catch at the end of the execution block.
 */
test('a failure inside the supervised phase still yields a terminal failed record', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-phase-contract-'))
  try {
    const runs = memoryRunTable()
    const ctx = {
      get: key => {
        if (key === 'sessionController') {
          return {
            create: async () => ({ sessionId: 'session-1' }),
            rename: async () => ({}),
            resolveAgent: async () => ({ agent: { id: 'session-1', session: { seq: 1, snapshotEvents: () => [] }, whenIdle: async () => {} } }),
            // Admission fails, exactly like the prompt-rejection test.
            prompt: async () => { throw new Error('prompt rejected') },
          }
        }
        if (key === 'workspaceRegistry') return { list: () => [{ id: 'ws-1', title: 'W', path: root }] }
        return undefined
      },
      on: () => () => {},
    }
    const record = await runTaskInNewSession(ctx, {
      id: 't-phase', title: '阶段契约', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: runs, trigger: 'manual' })
    assert.equal(record.status, 'failed')
    assert.match(record.message, /prompt rejected/)
    assert.ok(Array.isArray(record.errors) && record.errors.length > 0, 'the failure must be attached to the record')
    // The single-flight slot is released even on the failure path.
    assert.equal(taskRunState.active.has('t-phase'), false)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('a failed prepareRun releases the single-flight claim instead of pinning the task', async () => {
  // `prepareRun` claims the task slot BEFORE it resolves the workspace and
  // runRoot (deliberately: a second concurrent call must be rejected at once).
  // If it then throws — no runRoot, bad ctx — and nothing releases the claim,
  // `isTaskRunning(task.id)` answers true forever and every later run of that
  // task fails with "task is already running". That was the behaviour before
  // this guard: reproduced as `runTaskInNewSession(ctx, task, {})` with no
  // runRoot throwing, and `isTaskRunning` still true.
  const ctx = {
    get: name => (name === 'sessionController'
      ? { create: async () => ({}), prompt: async () => ({}) }
      : undefined),
    logger: { warn() {}, error() {} },
  }
  const task = { id: 'claim-release-probe', title: 'probe', status: 'active' }

  let rejected
  await assert.rejects(
    async () => {
      try {
        await runTaskInNewSession(ctx, task, { fallbackCwd: process.cwd() })
      } catch (error) {
        rejected = error
        throw error
      }
    },
    /runRoot/,
    'a missing runRoot must still be reported',
  )
  assert.equal(dispatchPhaseOf(rejected), 'prepare', 'only the pre-Session failure is marked retryable')
  assert.equal(isTaskRunning(task.id), false, 'the claim must be released after the failure')

  // And the task must be runnable again: the second attempt fails for the same
  // configuration reason, not because the task looks busy.
  await assert.rejects(
    () => runTaskInNewSession(ctx, task, { fallbackCwd: process.cwd() }),
    error => /runRoot/.test(String(error.message)) && !/already running/.test(String(error.message)),
    'the task must not be pinned as running by the earlier failure',
  )
})
