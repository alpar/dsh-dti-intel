import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { memoryRunTable, memorySchedulerTable } from './helpers/memory-run-table.mjs'
import { runTaskInNewSession, taskRunState } from '../lib/automation/runs/session-runner.js'

function fakeContext(overrides = {}) {
  const calls = { create: [], prompt: [], promptSignals: [], rename: [] }
  const listeners = []
  const emit = (session, event) => { for (const handler of listeners) handler(session, event) }
  const workspace = { id: 'ws-1', title: '投研工作区', path: '/tmp/dti-workspace' }
  const completed = [{ type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } }]
  const agent = {
    id: 'session-1',
    session: { seq: 1, snapshotEvents: () => completed },
    whenIdle: async () => {},
  }
  const services = {
    workspaceRegistry: { list: () => [workspace], get: id => (id === 'ws-1' ? workspace : undefined) },
    sessionController: {
      create: async request => { calls.create.push(request); return { sessionId: 'session-1' } },
      rename: async request => { calls.rename.push(request); return { title: request.title, seq: 1 } },
      resolveAgent: async () => ({ agent }),
      prompt: async (request, signal) => {
        // Mirror the Host Remote implementation: this is the exact first line
        // that produced "Cannot read properties of undefined (reading
        // 'throwIfAborted')" when the runner forgot the second argument.
        signal.throwIfAborted()
        calls.prompt.push(request)
        calls.promptSignals.push(signal)
        return { accepted: true }
      },
    },
    subagents: undefined,
    sessions: undefined,
  }
  return {
    calls,
    emit,
    ctx: {
      get: key => services[key],
      on: (type, handler) => {
        if (type === 'session/event') listeners.push(handler)
        return () => {}
      },
      ...overrides,
    },
  }
}

test('the scheduler task view carries the notification switches through to the runner', async () => {
  const { schedulerTaskView } = await import('../lib/automation/runs/session-runner-support.js')
  const view = schedulerTaskView({
    id: 'builtin_t', title: 'T', state: 'active',
    notifications: { inApp: true, onFailure: true, onSuccess: false, feishu: false },
  }, '2026-12-16T12:00:00Z')
  assert.equal(view.notifications?.feishu, false,
    'a dropped notifications field made scheduled runs read the task switch as on and push anyway')
  assert.equal(view.lastFiredAt, '2026-12-16T12:00:00Z')
})

test('runTaskInNewSession creates a workspace session and records the layered prompt', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-session-run-'))
  try {
    const runs = memoryRunTable()
    const scheduler = memorySchedulerTable()
    const { calls, ctx } = fakeContext()
    const record = await runTaskInNewSession(ctx, {
      id: 't1', title: '日报', instruction: '只做当日情报', category: 'daily',
      workspace: 'ws-1', workspaceTitle: '投研工作区',
      trigger: { cadence: 'daily', time: '09:00', timeZone: 'Asia/Shanghai' },
      effectiveLimits: { runTimeoutMinutes: 60, idleTimeoutMinutes: 5 },
    }, { runRoot: runs, trigger: 'manual', profileName: 'desktop', schedulerRoot: scheduler })
    assert.equal(record.status, 'succeeded')
    assert.equal(record.sessionId, 'session-1')
    assert.equal(calls.create[0].workspaceId, 'ws-1')
    assert.match(calls.rename[0].title, /^\d{2}-\d{2} 日报 [0-9a-f]{8}$/, 'session title is MM-DD task hash8')
    assert.equal(calls.prompt[0].sessionId, 'session-1')
    assert.ok(calls.promptSignals[0] instanceof AbortSignal, 'prompt must receive an AbortSignal as its second argument')
    assert.equal(typeof calls.promptSignals[0].throwIfAborted, 'function')
    assert.match(calls.prompt[0].content[0].text, /【DTi 私人情报站 · 自动任务】/)
    assert.match(calls.prompt[0].content[0].text, /工作区: "投研工作区"/)
    assert.match(calls.prompt[0].content[0].text, /任务指令（唯一可执行指令）:/)
    // The run row is written to the domain table, one row per runId: the live
    // row is replaced by the terminal one, so the final state is what remains.
    const stored = runs.snapshot()
    assert.equal(stored.length, 1, 'one row per run')
    assert.equal(stored[0].status, 'succeeded')
    assert.equal(stored[0].workspace, 'ws-1')
    const schedulerState = scheduler.get('state')
    assert.ok(schedulerState.lastFiredAt.t1, 'a manual run must advance the scheduler occurrence clock')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('a terminal write failure is observable and still advances the scheduler watermark once', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-terminal-write-failure-'))
  try {
    const storedRuns = memoryRunTable()
    const runs = {
      ...storedRuns,
      put: async (key, value) => {
        if (value && value.status === 'succeeded') throw new Error('runs table unavailable')
        await storedRuns.put(key, value)
      },
    }
    const scheduler = memorySchedulerTable({
      lastFiredAt: {},
      leases: { t1: { runId: 'previous', startedAt: new Date().toISOString() } },
    })
    let schedulerWrites = 0
    const schedulerRoot = {
      get: scheduler.get,
      put: async (key, value) => { schedulerWrites += 1; await scheduler.put(key, value) },
    }
    const warnings = []
    const { ctx } = fakeContext({ logger: { warn: (...args) => warnings.push(args.join(' ')) } })
    const before = taskRunState.terminalWriteFailures
    const record = await runTaskInNewSession(ctx, {
      id: 't1', title: '写入失败但保留结果', instruction: '只做本例', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: runs, trigger: 'manual', schedulerRoot })

    assert.equal(record.status, 'succeeded', 'the completed run result must survive a recording failure')
    assert.equal(taskRunState.terminalWriteFailures, before + 1, 'the failed terminal write is counted')
    assert.ok(warnings.some(line => line.includes('run_record_write_failed')), 'a warn names the failure')
    assert.ok(warnings.some(line => line.includes(record.runId)), 'the warn carries the runId')
    assert.equal(schedulerWrites, 1, 'markSchedulerFired runs exactly once despite the failed run write')
    assert.equal(scheduler.get('state').lastFiredAt.t1, record.finishedAt, 'the watermark still advances')
    assert.equal(scheduler.get('state').leases.t1, undefined, 'the lease is still cleared')
    assert.equal(runs.snapshot().some(row => row.runId === record.runId && row.status === 'succeeded'), false)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('runTaskInNewSession records per-role wall time from session events', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-session-roles-'))
  try {
    const runs = memoryRunTable()
    const scheduler = memorySchedulerTable()
    const { ctx, emit } = fakeContext()
    const baseGet = ctx.get
    ctx.get = key => {
      const service = baseGet(key)
      if (key !== 'sessionController') return service
      return {
        ...service,
        prompt: async (request, signal) => {
          signal.throwIfAborted()
          const main = { id: 'session-1', header: { agentPreset: 'dsh-dti-intel' } }
          const verifier = { id: 'sub-1', header: { parentSession: 'session-1', agentPreset: 'dti-verifier' } }
          emit(main, { type: 'turn/start', time: 900 })
          emit(main, { type: 'step/start', time: 1000 })
          emit(main, { type: 'tool/call', time: 1500, data: { callId: 'c1', name: 'bash' } })
          emit(main, { type: 'turn/end', time: 1600 })
          emit(verifier, { type: 'turn/start', time: 2000 })
          emit(verifier, { type: 'step/start', time: 2000 })
          emit(verifier, { type: 'tool/call', time: 3000, data: { callId: 'c2', name: 'bash' } })
          emit(verifier, { type: 'turn/end', time: 5000, data: { reason: { kind: 'completed' } } })
          return { accepted: true }
        },
      }
    }
    const record = await runTaskInNewSession(ctx, {
      id: 't-roles', title: '角色耗时', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: runs, trigger: 'manual', schedulerRoot: scheduler })
    assert.ok(Array.isArray(record.roleMetrics), 'run record must carry roleMetrics')
    const verifier = record.roleMetrics.find(metric => metric.role === 'dti-verifier')
    assert.ok(verifier, 'verifier subagent must be present')
    assert.equal(verifier.wallMs, 3000)
    assert.equal(verifier.activeMs, 3000)
    assert.equal(verifier.turns, 1)
    assert.equal(verifier.steps, 1)
    assert.equal(verifier.toolCalls, 1)
    assert.deepEqual(verifier.segments, [{ startedAt: new Date(2000).toISOString(), finishedAt: new Date(5000).toISOString() }], 'each turn is recorded as its own span')
    // Top-level counters aggregate every role, so the row no longer prints 0.
    assert.equal(record.steps, 2)
    assert.equal(record.toolCalls, 2)
    const stored = runs.snapshot()
    assert.equal(stored[0].roleMetrics.find(metric => metric.role === 'dti-verifier').wallMs, 3000)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('run limits stop the session tree when aggregate step or tool-call counts exceed the cap', async t => {
  for (const kind of ['steps', 'toolCalls']) {
    await t.test(kind, async () => {
      const root = mkdtempSync(join(tmpdir(), 'dti-run-limit-'))
      try {
        const { ctx, emit } = fakeContext()
        const cancelled = []
        const drained = []
        const baseGet = ctx.get
        ctx.get = key => {
          if (key === 'agents') return { get: () => ({ cancel: cause => cancelled.push(cause.kind) }) }
          if (key === 'subagents') return { drainDescendants: async agents => { drained.push(agents.length) } }
          if (key !== 'sessionController') return baseGet(key)
          const service = baseGet(key)
          return {
            ...service,
            prompt: async (request, signal) => {
              signal.throwIfAborted()
              const session = { id: 'session-1', header: { agentPreset: 'dsh-dti-intel' } }
              const type = kind === 'steps' ? 'step/start' : 'tool/call'
              emit(session, { type, time: 1000, data: { callId: 'c1', name: 'test' } })
              emit(session, { type, time: 2000, data: { callId: 'c2', name: 'test' } })
              signal.throwIfAborted()
              return { accepted: true }
            },
          }
        }
        const limits = { runTimeoutMinutes: 60, idleTimeoutMinutes: 5, maxSteps: 1, maxToolCalls: 1 }
        const record = await runTaskInNewSession(ctx, {
          id: 'limit-' + kind, title: '限额任务', instruction: 'x', category: 'daily',
          workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' }, effectiveLimits: limits,
        }, { runRoot: memoryRunTable(), trigger: 'manual' })
        assert.equal(record.status, 'failed')
        assert.ok(record.errors.some(error => error.code === (kind === 'steps' ? 'RUN_STEP_LIMIT' : 'RUN_TOOL_CALL_LIMIT')))
        assert.deepEqual(cancelled, ['limit'])
        assert.deepEqual(drained, [1])
      } finally { rmSync(root, { recursive: true, force: true }) }
    })
  }
})

test('subagent steps no longer consume the lead step cap, but tree tool calls still do', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-run-limit-child-'))
  try {
    const { ctx, emit } = fakeContext()
    const baseGet = ctx.get
    let sawLimit = false
    ctx.get = key => {
      if (key === 'agents') return { get: () => ({ cancel: () => { sawLimit = true } }) }
      if (key === 'subagents') return { drainDescendants: async () => {} }
      if (key !== 'sessionController') return baseGet(key)
      const service = baseGet(key)
      return {
        ...service,
        prompt: async (request, signal) => {
          signal.throwIfAborted()
          const main = { id: 'session-1', header: { agentPreset: 'dsh-dti-intel' } }
          const child = { id: 'sub-1', header: { parentSession: 'session-1', agentPreset: 'dti-verifier' } }
          emit(main, { type: 'step/start', time: 1000 })
          // A child that burns many steps must not trip the lead's cap.
          for (let i = 0; i < 5; i += 1) emit(child, { type: 'step/start', time: 1100 + i })
          emit(main, { type: 'tool/call', time: 2000, data: { callId: 'c1', name: 'bash' } })
          signal.throwIfAborted()
          return { accepted: true }
        },
      }
    }
    const limits = { runTimeoutMinutes: 60, idleTimeoutMinutes: 5, maxSteps: 3, maxToolCalls: 20 }
    const record = await runTaskInNewSession(ctx, {
      id: 'limit-child-steps', title: '子代理步数', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' }, effectiveLimits: limits,
    }, { runRoot: memoryRunTable(), trigger: 'manual' })
    assert.equal(sawLimit, false, 'child steps alone must not trigger RUN_STEP_LIMIT')
    assert.ok(!(record.errors || []).some(error => error.code === 'RUN_STEP_LIMIT'))
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('runTaskInNewSession settles a user-cancelled turn as canceled, never succeeded', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-session-cancel-'))
  try {
    const { ctx } = fakeContext()
    const aborted = [{ type: 'turn/end', data: { turn: 1, reason: { kind: 'aborted', reason: { kind: 'user' } } } }]
    ctx.get = key => key === 'sessionController'
      ? {
          create: async () => ({ sessionId: 'session-cancel' }),
          rename: async () => {},
          resolveAgent: async () => ({ agent: {
            id: 'session-cancel',
            session: { seq: 1, snapshotEvents: () => aborted },
            whenIdle: async () => {},
          } }),
          prompt: async (_request, signal) => { signal.throwIfAborted(); return { accepted: true } },
        }
      : key === 'workspaceRegistry' ? { list: () => [{ id: 'ws-1', title: 'W', path: '/tmp/w' }] } : undefined
    const record = await runTaskInNewSession(ctx, {
      id: 't-cancel', title: '取消任务', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: root, trigger: 'manual' })
    assert.equal(record.status, 'canceled')
    assert.match(record.message, /运行已取消/)
    assert.equal(record.errorCount, 0)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('runTaskInNewSession rejects a second run of the same task while one is live', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-session-singleflight-'))
  try {
    let release
    const gate = new Promise(resolve => { release = resolve })
    const { ctx } = fakeContext()
    ctx.get = key => key === 'sessionController'
      ? {
          create: async () => ({ sessionId: 'session-busy' }),
          rename: async () => {},
          resolveAgent: async () => ({ agent: {
            id: 'session-busy',
            session: { seq: 1, snapshotEvents: () => [{ type: 'turn/end', data: { reason: { kind: 'completed' } } }] },
            whenIdle: async () => { await gate },
          } }),
          prompt: async (_request, signal) => { signal.throwIfAborted(); return { accepted: true } },
        }
      : key === 'workspaceRegistry' ? { list: () => [{ id: 'ws-1', title: 'W', path: '/tmp/w' }] } : undefined
    const task = { id: 't-busy', title: '占用任务', instruction: 'x', category: 'daily', workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' } }
    const first = runTaskInNewSession(ctx, task, { runRoot: root, trigger: 'manual' })
    await new Promise(resolve => setTimeout(resolve, 10))
    await assert.rejects(
      () => runTaskInNewSession(ctx, task, { runRoot: root, trigger: 'scheduled' }),
      /task is already running: t-busy/,
    )
    release()
    const record = await first
    assert.equal(record.status, 'succeeded')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('runTaskInNewSession records a failed run when prompt admission fails', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-session-fail-'))
  try {
    const { ctx } = fakeContext()
    ctx.get = key => key === 'sessionController'
      ? {
          create: async () => ({ sessionId: 'session-2' }),
          rename: async () => {},
          resolveAgent: async () => ({ agent: {
            id: 'session-2',
            session: { seq: 1, snapshotEvents: () => [{ type: 'turn/end', data: { reason: { kind: 'completed' } } }] },
            whenIdle: async () => {},
          } }),
          prompt: async (request, signal) => {
            assert.ok(signal instanceof AbortSignal, 'the Remote prompt contract requires an AbortSignal')
            assert.equal(typeof signal.throwIfAborted, 'function')
            throw new Error('prompt rejected')
          },
        }
      : key === 'workspaceRegistry' ? { list: () => [{ id: 'ws-1', title: 'W', path: '/tmp/w' }] } : undefined
    const record = await runTaskInNewSession(ctx, {
      id: 't2', title: '失败任务', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: root })
    assert.equal(record.status, 'failed')
    assert.match(record.message, /prompt rejected/)
  } finally { rmSync(root, { recursive: true, force: true }) }
})


test('runs in the task workspace and leaves the report there', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-session-root-'))
  const workspaceRoot = join(root, 'pipeline')
  const userWorkspace = join(root, 'user-workspace')
  mkdirSync(join(userWorkspace, 'reports'), { recursive: true })
  mkdirSync(workspaceRoot, { recursive: true })
  writeFileSync(join(userWorkspace, 'reports', '2026-12-04-digital-twin-intel.md'), '# report\n', 'utf8')
  // The old design copied this file out to the pipeline root after the turn.
  // Now the workspace IS the destination: nothing may be written elsewhere.
  try {
    const selected = { id: 'ws-user', title: '用户工作区', path: userWorkspace }
    const calls = { create: [], prompt: [] }
    const agent = { id: 'session-p', session: { seq: 1, snapshotEvents: () => [{ type: 'turn/end', data: { reason: { kind: 'completed' } } }] }, whenIdle: async () => {} }
    const ctx = {
      get: key => key === 'workspaceRegistry'
        ? { list: () => [selected], get: () => selected }
        : key === 'sessionController'
          ? {
              create: async request => { calls.create.push(request); return { sessionId: 'session-p' } },
              rename: async () => {},
              resolveAgent: async () => ({ agent }),
              prompt: async (request, signal) => { signal.throwIfAborted(); calls.prompt.push(request); return { accepted: true } },
            }
          : undefined,
      on: () => () => {},
    }
    const record = await runTaskInNewSession(ctx, {
      id: 't-workspace', title: '工作区任务', instruction: 'x', category: 'daily',
      workspace: 'ws-user', trigger: { timeZone: 'Asia/Shanghai' },
      // A stored order from an older build may carry that build's fixed root;
      // the run rewrites it onto this run's workspace.
      context: '流水线根目录：/home/u/.dsh/automation/digital-twin-intel-pipeline',
    }, { trigger: 'manual', runRoot: memoryRunTable() })
    assert.equal(record.status, 'succeeded')
    assert.equal(calls.create[0].workspaceId, 'ws-user', 'the task workspace must own the session')
    assert.equal(record.workspacePath, userWorkspace)
    assert.ok(calls.prompt[0].content[0].text.includes(userWorkspace))
    // Nothing was copied to the separate root: it must not even exist there.
    assert.equal(existsSync(join(workspaceRoot, 'reports')), false, 'no artifact copy to a pipeline root')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('uses the current title when the selected workspace was renamed', async () => {
  const { calls, ctx } = fakeContext({
    get: key => key === 'workspaceRegistry'
      ? {
          list: () => [{ id: 'ws-1', title: '改名后的投研区', path: '/tmp/dti-workspace' }],
          get: id => (id === 'ws-1' ? { id: 'ws-1', title: '改名后的投研区', path: '/tmp/dti-workspace' } : undefined),
        }
      : key === 'sessionController'
        ? {
            create: async request => { calls.create.push(request); return { sessionId: 'session-1' } },
            rename: async () => {},
            resolveAgent: async () => ({ agent: { id: 'session-1', session: { seq: 1, snapshotEvents: () => [{ type: 'turn/end', data: { reason: { kind: 'completed' } } }] }, whenIdle: async () => {} } }),
            prompt: async (_request, signal) => { signal.throwIfAborted(); return { accepted: true } },
          }
        : undefined,
  })
  const root = mkdtempSync(join(tmpdir(), 'dti-renamed-ws-'))
  try {
    const record = await runTaskInNewSession(ctx, {
      id: 't-renamed', title: '改名任务', instruction: 'x', category: 'daily',
      workspace: 'ws-1', workspaceTitle: '旧名字', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: root, trigger: 'manual' })
    assert.equal(record.status, 'succeeded')
    assert.equal(calls.create[0].workspaceId, 'ws-1')
    assert.equal(record.workspaceTitle, '改名后的投研区')
  } finally { rmSync(root, { recursive: true, force: true }) }
})


test('subagent tree waiting keeps the service receiver', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-session-tree-'))
  try {
    const { ctx } = fakeContext()
    const baseGet = ctx.get
    let waited = 0
    const subagents = {
      manager: {
        waitForTreeWork: async () => { waited += 1; return false },
      },
      async waitForTreeWork() {
        if (!this.manager) throw new Error("Cannot read properties of undefined (reading 'manager')")
        return await this.manager.waitForTreeWork()
      },
    }
    ctx.get = key => (key === 'subagents' ? subagents : baseGet(key))
    const record = await runTaskInNewSession(ctx, {
      id: 't-tree', title: '树等待', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: root, trigger: 'manual' })
    assert.equal(record.status, 'succeeded')
    assert.equal(waited, 1)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('run records tool failures from subagent sessions with CapGen-shaped entries', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-session-tool-errors-'))
  try {
    const { ctx } = fakeContext()
    const listeners = new Map()
    ctx.on = (event, handler) => { listeners.set(event, handler); return () => {} }
    const originalGet = ctx.get
    const controller = originalGet('sessionController')
    controller.prompt = async (_request, signal) => {
      signal.throwIfAborted()
      const child = { id: 'child-1', header: { id: 'child-1', parentSession: 'session-1' } }
      const emit = (type, data) => listeners.get('session/event')(child, { type, data })
      // The host serialises `arguments` as a JSON string; a summary must parse it.
      emit('tool/call', { callId: 'call-1', name: 'advanced_search', arguments: JSON.stringify({ query: 'world model video generation', engine: 'bing', maxResults: 10 }) })
      emit('tool/result', {
        message: { isError: true, toolCallId: 'call-1', content: [{ type: 'text', text: 'provider timeout' }] },
        error: { name: 'advanced_search', code: 'SEARCH_TIMEOUT', reason: 'provider timeout' },
      })
      emit('tool/call', { callId: 'call-2', name: 'platform_search', arguments: JSON.stringify({ platform: 'reddit', query: 'humanoid robots world model' }) })
      emit('tool/result', {
        message: { isError: true, toolCallId: 'call-2', content: [{ type: 'text', text: 'Reddit API error (HTTP 404)' }] },
        error: { code: 'tool_error' },
      })
      return { accepted: true }
    }
    const record = await runTaskInNewSession(ctx, {
      id: 't-tool-errors', title: '工具失败', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: root, trigger: 'manual' })
    assert.equal(record.status, 'succeeded')
    assert.equal(record.errorCount, 2)
    const first = record.errors.find(item => item.callId === 'call-1')
    const second = record.errors.find(item => item.callId === 'call-2')
    assert.ok(first && second, 'both failures are recorded')
    assert.equal(first.phase, 'tool')
    assert.equal(first.severity, 'error')
    assert.equal(first.code, 'SEARCH_TIMEOUT')
    assert.equal(first.message, 'provider timeout')
    assert.equal(first.tool, 'advanced_search')
    assert.equal(typeof first.at, 'string')
    // Context survives: the reader sees WHAT the failing call asked for.
    assert.match(first.call, /world model video generation/)
    assert.match(second.call, /humanoid robots world model/)
    assert.match(second.call, /reddit/)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('tool errors are recorded but a completed report run stays succeeded', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-session-tool-success-'))
  try {
    const { ctx } = fakeContext()
    const listeners = new Map()
    ctx.on = (event, handler) => { listeners.set(event, handler); return () => {} }
    const originalGet = ctx.get
    const controller = originalGet('sessionController')
    controller.prompt = async (_request, signal) => {
      signal.throwIfAborted()
      const main = { id: 'session-1', header: { id: 'session-1' } }
      listeners.get('session/event')(main, { type: 'tool/call', data: { callId: 'call-1', name: 'web_search' } })
      listeners.get('session/event')(main, {
        type: 'tool/result',
        data: {
          message: { isError: true, toolCallId: 'call-1', content: [{ type: 'text', text: 'web_search failed' }] },
          error: { name: 'web_search', code: 'SEARCH_FAILED', reason: 'web_search failed' },
        },
      })
      return { accepted: true }
    }
    const record = await runTaskInNewSession(ctx, {
      id: 't-tool-success', title: '正常日报', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: root, trigger: 'manual' })
    assert.equal(record.status, 'succeeded', 'a completed turn must not be downgraded by tool errors')
    assert.equal(record.errorCount, 1)
    assert.equal(record.errors[0].message, 'web_search failed')
    assert.equal(record.errors[0].code, 'SEARCH_FAILED')
    assert.equal(record.errors[0].phase, 'tool')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('a bash failure returned without isError is still captured', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-session-bash-fail-'))
  try {
    const { ctx } = fakeContext()
    const listeners = new Map()
    ctx.on = (event, handler) => { listeners.set(event, handler); return () => {} }
    const controller = ctx.get('sessionController')
    controller.prompt = async (_request, signal) => {
      signal.throwIfAborted()
      const main = { id: 'session-1', header: { id: 'session-1' } }
      listeners.get('session/event')(main, { type: 'tool/call', data: { callId: 'b1', name: 'bash' } })
      listeners.get('session/event')(main, {
        type: 'tool/result',
        data: { message: { isError: false, toolCallId: 'b1', content: [{ type: 'text', text: 'cat: nope.md: No such file or directory\n[exit code: 1]' }] } },
      })
      return { accepted: true }
    }
    const record = await runTaskInNewSession(ctx, {
      id: 't-bash-fail', title: '日报', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: root, trigger: 'manual' })
    assert.equal(record.errorCount, 1, 'a non-isError bash failure must be recorded')
    assert.equal(record.errors[0].tool, 'bash')
    assert.equal(record.errors[0].code, 'COMMAND_FAILED')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('a subagent whose header is flattened still reports its tool failures', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-subagent-flat-'))
  try {
    const { ctx } = fakeContext()
    const listeners = new Map()
    ctx.on = (event, handler) => { listeners.set(event, handler); return () => {} }
    const controller = ctx.get('sessionController')
    controller.prompt = async (_request, signal) => {
      signal.throwIfAborted()
      // The durable header is flattened onto the session object, as the host
      // actually delivers it; `.header` is absent.
      const child = { id: 'child-flat', parentSession: 'session-1', origin: 'subagent' }
      listeners.get('session/event')(child, { type: 'tool/call', data: { callId: 'c9', name: 'web_fetch' } })
      listeners.get('session/event')(child, {
        type: 'tool/result',
        data: { message: { isError: true, toolCallId: 'c9', content: [{ type: 'text', text: 'SSRF blocked: resolves to private address' }] } },
      })
      return { accepted: true }
    }
    const record = await runTaskInNewSession(ctx, {
      id: 't-flat', title: '扁平 header', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: root, trigger: 'manual' })
    assert.equal(record.errorCount, 1, 'a subagent failure must reach the run record')
    assert.equal(record.errors[0].tool, 'web_fetch')
    assert.match(record.errors[0].message, /SSRF blocked/)
    assert.equal(record.status, 'succeeded', 'a recorded tool failure does not fail the run')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('a failure keeps the call target, the reason and the cause, compacting the bulk', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-rich-error-'))
  try {
    const { ctx } = fakeContext()
    const listeners = new Map()
    ctx.on = (event, handler) => { listeners.set(event, handler); return () => {} }
    const controller = ctx.get('sessionController')
    controller.prompt = async (_request, signal) => {
      signal.throwIfAborted()
      const main = { id: 'session-1' }
      listeners.get('session/event')(main, {
        type: 'tool/call',
        data: { callId: 'c1', name: 'web_fetch', arguments: { url: 'https://36kr.com/p/1' } },
      })
      const long = 'Error: SSRF blocked: 36kr.com resolves to private address 198.18.6.237\n' + 'x'.repeat(900)
      listeners.get('session/event')(main, {
        type: 'tool/result',
        data: {
          message: { isError: true, toolCallId: 'c1', content: [{ type: 'text', text: long }] },
          error: { name: 'web_fetch', reason: 'upstream refused before the request left the host' },
        },
      })
      return { accepted: true }
    }
    const record = await runTaskInNewSession(ctx, {
      id: 't-rich', title: '富信息', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: root, trigger: 'manual' })
    const err = record.errors[0]
    assert.equal(err.tool, 'web_fetch')
    assert.equal(err.call, 'https://36kr.com/p/1', 'the call target must be recorded')
    assert.ok(err.message.length <= 600, 'a bulk failure body is compacted to a locating digest, not kept whole')
    assert.ok(err.message.includes('SSRF blocked'), 'the failure cause is kept')
    assert.ok(err.message.includes('upstream refused'), 'the transport reason is kept')
    assert.ok(err.message.includes('198.18.6.237'), 'the cause survives')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('subscribes to session/event globally so a scheduled run sees its session tree', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-session-global-'))
  try {
    const { ctx } = fakeContext()
    let seenOptions
    ctx.on = (event, handler, options) => { if (event === 'session/event') seenOptions = options; return () => {} }
    const record = await runTaskInNewSession(ctx, {
      id: 't-global', title: '定时日报', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: root, trigger: 'scheduled' })
    assert.equal(record.status, 'succeeded')
    assert.deepEqual(seenOptions, { global: true }, 'the listener must opt into global dispatch or a scheduled run misses subagent events')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('matches a subagent whose parentSession omits the session- prefix', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-session-prefix-'))
  try {
    const { ctx } = fakeContext()
    const listeners = new Map()
    ctx.on = (event, handler) => { listeners.set(event, handler); return () => {} }
    const controller = ctx.get('sessionController')
    // The created id carries the prefix, but this host reports lineage without it.
    controller.create = async () => ({ sessionId: 'session-9' })
    controller.prompt = async (_request, signal) => {
      signal.throwIfAborted()
      const child = { id: 'kid-1', header: { id: 'kid-1', parentSession: '9' } }
      listeners.get('session/event')(child, { type: 'tool/call', data: { callId: 'k1', name: 'web_fetch', arguments: JSON.stringify({ url: 'https://x.test/a' }) } })
      listeners.get('session/event')(child, { type: 'tool/result', data: { message: { isError: true, toolCallId: 'k1', content: [{ type: 'text', text: 'fetch exploded' }] } } })
      return { accepted: true }
    }
    const record = await runTaskInNewSession(ctx, {
      id: 't-prefix', title: '前缀', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: root, trigger: 'scheduled' })
    assert.equal(record.errorCount, 1, 'a lineage without the session- prefix must still match its run')
    assert.equal(record.errors[0].tool, 'web_fetch')
    assert.match(record.errors[0].call, /x\.test/)
  } finally { rmSync(root, { recursive: true, force: true }) }
})


test('subagent-role recorded failures are reconciled into the run record', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-run-rec-'))
  const wsDir = mkdtempSync(join(tmpdir(), 'dti-ws-'))
  const errDir = join(wsDir, '.dsh-run-errors')
  mkdirSync(errDir, { recursive: true })
  writeFileSync(join(errDir, 'kid-1.jsonl'), JSON.stringify({ phase: 'tool', severity: 'error', code: 'SSRF_BLOCKED', message: 'SSRF blocked: a.b', tool: 'web_fetch' }) + '\n')
  try {
    const { ctx } = fakeContext()
    const controller = ctx.get('sessionController')
    controller.list = async () => [{ sessionId: 'session-1' }, { sessionId: 'kid-1', parentSessionId: 'session-1' }]
    const reg = ctx.get('workspaceRegistry')
    reg.list = () => [{ id: 'ws-1', title: 'w', path: wsDir }]
    reg.get = id => (id === 'ws-1' ? { id: 'ws-1', title: 'w', path: wsDir } : undefined)
    const record = await runTaskInNewSession(ctx, {
      id: 't-rec', title: '周报', instruction: 'x', category: 'weekly',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: root, trigger: 'manual' })
    assert.ok(record.errors && record.errors.some(e => e.code === 'SSRF_BLOCKED'), 'subagent failure must be merged')
    assert.equal(existsSync(join(errDir, 'kid-1.jsonl')), false, 'merged error file is consumed')
  } finally { rmSync(root, { recursive: true, force: true }); rmSync(wsDir, { recursive: true, force: true }) }
})

test('a lead blocked waiting on a subagent is not counted as an idle run', async () => {
  // Regression: arming the idle deadline only at turn boundaries counted a
  // healthy delegation as a hang. The lead sits inside `wait_agent()` while its
  // children work, so a run whose child events are the only sign of progress
  // was sealed as idle_timeout, truncating the recorded roles.
  const root = mkdtempSync(join(tmpdir(), 'dti-idle-delegation-'))
  const wsDir = mkdtempSync(join(tmpdir(), 'dti-idle-ws-'))
  mkdirSync(join(wsDir, 'reports'), { recursive: true })
  writeFileSync(join(wsDir, 'reports', '2026-12-15-daily.md'), '# report\n', 'utf8')
  let ticker
  try {
    const { ctx, emit } = fakeContext()
    const completed = [{ type: 'turn/end', data: { reason: { kind: 'completed' } } }]
    const services = {
      sessionController: {
        create: async () => ({ sessionId: 'session-lead' }),
        rename: async () => {},
        resolveAgent: async () => ({ agent: {
          id: 'session-lead',
          session: { seq: 1, snapshotEvents: () => completed },
          // The lead is "blocked in wait_agent": nothing it does for 1.5s.
          whenIdle: async () => { await new Promise(resolve => setTimeout(resolve, 2000)) },
        } }),
        prompt: async (_request, signal) => { signal.throwIfAborted(); return { accepted: true } },
      },
      workspaceRegistry: {
        list: () => [{ id: 'ws-1', title: 'W', path: wsDir }],
        get: () => ({ id: 'ws-1', title: 'W', path: wsDir }),
      },
    }
    ctx.get = key => services[key]
    // A 0.01-minute idle deadline (600ms) is shorter than the lead's 2s of
    // silence, so only the child's events can keep the run alive.
    const childSession = { id: 'kid-1', parentSession: 'session-lead', agentPreset: 'dti-verifier' }
    ticker = setInterval(() => { emit(childSession, { type: 'step/start', time: Date.now() }) }, 150)
    const record = await runTaskInNewSession(ctx, {
      id: 't-idle', title: '委派任务', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
      limits: { runTimeoutMinutes: 60, idleTimeoutMinutes: 0.01 },
    }, { runRoot: root, trigger: 'manual' })
    assert.notEqual(record.status, 'failed', 'child progress must keep the run alive')
    assert.doesNotMatch(String(record.message || ''), /空闲超时/)
    assert.ok(!(record.errors || []).some(item => item.code === 'IDLE_TIMEOUT'), 'no idle timeout may be recorded')
  } finally {
    if (ticker !== undefined) clearInterval(ticker)
    rmSync(root, { recursive: true, force: true })
    rmSync(wsDir, { recursive: true, force: true })
  }
})

test('session-tree progress keeps a run alive after its event subscription goes quiet', async () => {
  // Regression: a live run lost `session/event` delivery while its sessions
  // kept appending to the session log. With only the delivered events to
  // re-arm the idle deadline, the runner sealed a healthy run as idle_timeout.
  // The poller reads the newest persisted event from the session tree and must
  // keep the idle deadline alive even when no event is delivered.
  const root = mkdtempSync(join(tmpdir(), 'dti-idle-tree-progress-'))
  const wsDir = mkdtempSync(join(tmpdir(), 'dti-idle-tree-ws-'))
  mkdirSync(join(wsDir, 'reports'), { recursive: true })
  let ticker
  try {
    const { ctx } = fakeContext()
    let lastEventAt = Date.now()
    const session = {
      id: 'session-1',
      snapshotEvents: () => [
        { type: 'turn/start', time: lastEventAt - 1000 },
        { type: 'step/start', time: lastEventAt },
        { type: 'turn/end', time: lastEventAt + 1, data: { reason: { kind: 'completed' } } },
      ],
    }
    const services = {
      sessionController: {
        create: async () => ({ sessionId: 'session-1' }),
        rename: async () => {},
        resolveAgent: async () => ({ agent: {
          id: 'session-1',
          session,
          whenIdle: async () => {
            await new Promise(resolve => setTimeout(resolve, 1800))
            writeFileSync(join(wsDir, 'reports', '2026-12-16-daily.md'), '# report\n', 'utf8')
          },
        } }),
        prompt: async (_request, signal) => { signal.throwIfAborted(); return { accepted: true } },
      },
      workspaceRegistry: {
        list: () => [{ id: 'ws-1', title: 'W', path: wsDir }],
        get: () => ({ id: 'ws-1', title: 'W', path: wsDir }),
      },
      sessions: {
        list: async () => [{ sessionId: 'session-1' }],
        get: id => (id === 'session-1' ? session : undefined),
      },
    }
    ctx.get = key => services[key]
    // Simulate the lost subscription: no `emit` calls at all. The session log
    // keeps moving, visible only through `sessions.list/get`.
    ticker = setInterval(() => { lastEventAt = Date.now() }, 100)
    const record = await runTaskInNewSession(ctx, {
      id: 't-tree-idle', title: '委派任务', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
      limits: { runTimeoutMinutes: 60, idleTimeoutMinutes: 0.01 },
    }, { runRoot: root, trigger: 'manual' })
    assert.notEqual(record.status, 'failed', 'persisted session progress must keep the run alive')
    assert.doesNotMatch(String(record.message || ''), /空闲超时/)
    assert.ok(!(record.errors || []).some(item => item.code === 'IDLE_TIMEOUT'), 'no idle timeout may be recorded')
  } finally {
    if (ticker !== undefined) clearInterval(ticker)
    rmSync(root, { recursive: true, force: true })
    rmSync(wsDir, { recursive: true, force: true })
  }
})

test('roles whose events land after the run settles are backfilled from the session tree', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-role-backfill-'))
  try {
    const { ctx } = fakeContext()
    const completed = [{ type: 'turn/end', data: { reason: { kind: 'completed' } } }]
    // The lead's own listener never sees the child's events: they are only
    // discoverable through the session index, which is the post-settle path.
    const child = {
      id: 'kid-late',
      agentPreset: 'dti-verifier',
      snapshotEvents: () => [
        { type: 'turn/start', time: 1_000 },
        { type: 'step/start', time: 1_100 },
        { type: 'tool/call', time: 1_200 },
        { type: 'turn/end', time: 1_500 },
      ],
    }
    const services = {
      sessionController: {
        create: async () => ({ sessionId: 'session-lead' }),
        rename: async () => {},
        resolveAgent: async () => ({ agent: {
          id: 'session-lead',
          session: { seq: 1, snapshotEvents: () => completed },
          whenIdle: async () => {},
        } }),
        prompt: async (_request, signal) => { signal.throwIfAborted(); return { accepted: true } },
      },
      workspaceRegistry: {
        list: () => [{ id: 'ws-1', title: 'W', path: '/tmp/w' }],
        get: () => ({ id: 'ws-1', title: 'W', path: '/tmp/w' }),
      },
      sessions: {
        list: async () => [{ sessionId: 'session-lead' }, { sessionId: 'kid-late', parentSessionId: 'session-lead' }],
        get: id => (id === 'kid-late' ? child : { id: 'session-lead', snapshotEvents: () => completed }),
      },
    }
    ctx.get = key => services[key]
    const record = await runTaskInNewSession(ctx, {
      id: 't-backfill', title: '补全任务', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
    }, { runRoot: root, trigger: 'manual' })
    const roles = (record.roleMetrics || []).map(row => row.role)
    assert.ok(roles.includes('dti-verifier'), 'a role that only appears in the tree must still be recorded')
    const verifier = record.roleMetrics.find(row => row.role === 'dti-verifier')
    assert.equal(verifier.steps, 1)
    assert.equal(verifier.toolCalls, 1)
    assert.ok(verifier.wallMs > 0)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('exceeding the longest runtime steers the lead to hurry instead of failing', async () => {
  // Product rule: 最长运行时间 is a budget, not a verdict. A run that overshoots
  // the wall-clock limit but then finishes its turn and writes its report must
  // still be recorded as succeeded, with the overrun kept as a warning entry.
  const root = mkdtempSync(join(tmpdir(), 'dti-wall-overrun-'))
  const wsDir = mkdtempSync(join(tmpdir(), 'dti-wall-ws-'))
  mkdirSync(join(wsDir, 'reports'), { recursive: true })
  try {
    const { ctx } = fakeContext()
    const completed = [{ type: 'turn/end', time: 2000, data: { reason: { kind: 'completed' } } }]
    const requests = []
    const services = {
      sessionController: {
        create: async () => ({ sessionId: 'session-1' }),
        rename: async () => {},
        resolveAgent: async () => ({ agent: {
          id: 'session-1',
          session: { seq: 1, snapshotEvents: () => completed },
          whenIdle: async () => {
            await new Promise(resolve => setTimeout(resolve, 1500))
            writeFileSync(join(wsDir, 'reports', '2026-12-16-daily.md'), '# report\n', 'utf8')
          },
        } }),
        prompt: async (request, signal) => { signal.throwIfAborted(); requests.push(request); return { accepted: true } },
      },
      workspaceRegistry: {
        list: () => [{ id: 'ws-1', title: 'W', path: wsDir }],
        get: () => ({ id: 'ws-1', title: 'W', path: wsDir }),
      },
      sessions: undefined,
    }
    ctx.get = key => services[key]
    const record = await runTaskInNewSession(ctx, {
      id: 't-overrun', title: '长任务', instruction: 'x', category: 'daily',
      workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
      // 0.01 minute = 600ms, shorter than the 1.5s turn; the wall-clock deadline
      // fires first and must not cut the turn short.
      limits: { runTimeoutMinutes: 0.01, idleTimeoutMinutes: 1 },
    }, { runRoot: root, trigger: 'manual' })
    assert.equal(record.status, 'succeeded', 'a late but completed turn with its report is still a success')
    const nudge = requests.find(request => request.mode === 'steer')
    assert.ok(nudge, 'the overrun must steer the main session instead of stopping the run')
    const nudgeText = nudge.content.map(part => part.text || '').join('')
    assert.match(nudgeText, /最长运行时间/, 'the nudge names the exceeded budget')
    assert.match(nudgeText, /催办/, 'the nudge asks the lead to chase its subagents')
    assert.match(nudgeText, /send_message/, 'the nudge says how to chase them')
    assert.equal(requests.length, 2, 'initial prompt plus one nudge')
    const overrun = (record.errors || []).find(item => item.code === 'RUN_TIMEOUT')
    assert.ok(overrun, 'the overrun must still be recorded')
    assert.equal(overrun.severity, 'warn', 'the overrun is a warning, not a failure')
    assert.ok(!(record.errors || []).some(item => item.code === 'NO_ARTIFACT'))
  } finally {
    rmSync(root, { recursive: true, force: true })
    rmSync(wsDir, { recursive: true, force: true })
  }
})

test('a live subagent tree re-arms the idle deadline instead of being sealed as failed', async () => {
  // The production bug: the progress poll wedged on a hung `sessions` call and
  // every re-arm path died while a painter subagent kept producing events; the
  // idle watchdog fired 138 ms after the painter had finished and the run was
  // recorded as failed even though both sessions completed. The idle fire must
  // therefore re-check the session tree first: a live tree is re-armed, and
  // only a tree silent for the whole window ends the run.
  const root = mkdtempSync(join(tmpdir(), 'dti-idle-recheck-run-'))
  const wsDir = mkdtempSync(join(tmpdir(), 'dti-idle-recheck-rws-'))
  const never = new Promise(() => {})
  const idleMs = 600
  const quietAfter = Date.now() + 900
  let listCalls = 0
  const rows = [{ sessionId: 'painter-1', parentSession: 'session-1' }]
  const byId = {
    'session-1': { id: 'session-1', snapshotEvents: () => [{ type: 'turn/end', time: 2000, data: { reason: { kind: 'completed' } } }] },
    'painter-1': { id: 'painter-1', snapshotEvents: () => [
      { type: 'tool/call', time: Date.now() < quietAfter ? Date.now() : 1000 },
    ] },
  }
  try {
    const { ctx } = fakeContext()
    const services = {
      sessionController: {
        create: async () => ({ sessionId: 'session-1' }),
        rename: async () => {},
        resolveAgent: async () => ({ agent: {
          id: 'session-1',
          session: { seq: 1, snapshotEvents: () => [{ type: 'turn/end', time: 2000, data: { reason: { kind: 'completed' } } }] },
          whenIdle: () => never,
        } }),
        prompt: async (_request, signal) => { signal.throwIfAborted(); return { accepted: true } },
      },
      workspaceRegistry: {
        list: () => [{ id: 'ws-1', title: 'W', path: wsDir }],
        get: () => ({ id: 'ws-1', title: 'W', path: wsDir }),
      },
      sessions: {
        // The first list call wedges forever: that is the wedged progress poll
        // from the bug. Later calls (the recheck probes) answer normally.
        list: async () => {
          listCalls += 1
          if (listCalls === 1) return new Promise(() => {})
          return { value: rows }
        },
        get: async id => ({ value: byId[id] ?? byId['session-' + id] }),
      },
    }
    ctx.get = key => services[key]
    const record = await Promise.race([
      runTaskInNewSession(ctx, {
        id: 't-recheck', title: '复查任务', instruction: 'x', category: 'daily',
        workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
        limits: { runTimeoutMinutes: 0, idleTimeoutMinutes: 0.01 },
      }, { runRoot: root, trigger: 'manual' }),
      new Promise(resolve => setTimeout(() => resolve('HUNG'), 5000)),
    ])
    assert.notEqual(record, 'HUNG', 'a silent tree must still end the run')
    assert.equal(record.status, 'failed')
    assert.ok((record.errors || []).some(item => item.code === 'IDLE_TIMEOUT'),
      'a tree silent for the whole window is a genuine idle timeout')
    assert.ok(record.durationMs >= idleMs * 2 - 150,
      `the first idle fire must have been re-armed by the live tree (durationMs=${record.durationMs})`)
  } finally {
    rmSync(root, { recursive: true, force: true })
    rmSync(wsDir, { recursive: true, force: true })
  }
})

test('the idle watchdog still ends a hung run after the wall-clock overrun fires', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-wall-then-idle-'))
  const wsDir = mkdtempSync(join(tmpdir(), 'dti-wall-idle-ws-'))
  const never = new Promise(() => {})
  try {
    const { ctx } = fakeContext()
    const completed = [{ type: 'turn/end', time: 2000, data: { reason: { kind: 'completed' } } }]
    const services = {
      sessionController: {
        create: async () => ({ sessionId: 'session-1' }),
        rename: async () => {},
        resolveAgent: async () => ({ agent: {
          id: 'session-1',
          session: { seq: 1, snapshotEvents: () => completed },
          whenIdle: () => never,
        } }),
        prompt: async (_request, signal) => { signal.throwIfAborted(); return { accepted: true } },
      },
      workspaceRegistry: {
        list: () => [{ id: 'ws-1', title: 'W', path: wsDir }],
        get: () => ({ id: 'ws-1', title: 'W', path: wsDir }),
      },
      sessions: undefined,
    }
    ctx.get = key => services[key]
    const record = await Promise.race([
      runTaskInNewSession(ctx, {
        id: 't-hung', title: '挂死任务', instruction: 'x', category: 'daily',
        workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
        // The wall-clock deadline (300ms) fires before the idle deadline (600ms).
        limits: { runTimeoutMinutes: 0.005, idleTimeoutMinutes: 0.01 },
      }, { runRoot: root, trigger: 'manual' }),
      new Promise(resolve => setTimeout(() => resolve('HUNG'), 5000)),
    ])
    assert.notEqual(record, 'HUNG', 'the idle watchdog must still fire after a wall-clock overrun')
    assert.equal(record.status, 'failed')
    assert.ok((record.errors || []).some(item => item.code === 'IDLE_TIMEOUT'), 'idle timeout must end the hung run')
    assert.ok((record.errors || []).some(item => item.code === 'RUN_TIMEOUT' && item.severity === 'warn'))
  } finally {
    rmSync(root, { recursive: true, force: true })
    rmSync(wsDir, { recursive: true, force: true })
  }
})

test('a long model stream with no durable event keeps the run alive', async () => {
  // Regression: 2027-01-02 bedtime-story run. The model streamed reasoning for
  // 210 s (11k chunks) but the assistant message is appended only after the
  // stream settles, so the session log stayed silent and the idle watchdog
  // sealed the run as IDLE_TIMEOUT. `agent/assistant-stream` chunks from the
  // run's own session must count as progress.
  const root = mkdtempSync(join(tmpdir(), 'dti-idle-stream-'))
  const wsDir = mkdtempSync(join(tmpdir(), 'dti-idle-stream-ws-'))
  mkdirSync(join(wsDir, 'reports'), { recursive: true })
  writeFileSync(join(wsDir, 'reports', '2026-12-16-daily.md'), '# report\n', 'utf8')
  let ticker
  try {
    const { ctx } = fakeContext()
    const oldAt = Date.now() - 10_000
    const completed = [{ type: 'turn/end', time: oldAt, data: { turn: 1, reason: { kind: 'completed' } } }]
    const session = {
      id: 'session-1',
      snapshotEvents: () => [
        { type: 'turn/start', time: oldAt },
        { type: 'step/start', time: oldAt },
        { type: 'request/header', time: oldAt },
        { type: 'turn/end', time: oldAt, data: { turn: 1, reason: { kind: 'completed' } } },
      ],
    }
    const agent = {
      id: 'session-1',
      session,
      whenIdle: async () => { await new Promise(resolve => setTimeout(resolve, 1500)) },
    }
    const services = {
      sessionController: {
        create: async () => ({ sessionId: 'session-1' }),
        rename: async () => {},
        resolveAgent: async () => ({ agent }),
        prompt: async (_request, signal) => { signal.throwIfAborted(); return { accepted: true } },
      },
      workspaceRegistry: {
        list: () => [{ id: 'ws-1', title: 'W', path: wsDir }],
        get: () => ({ id: 'ws-1', title: 'W', path: wsDir }),
      },
      sessions: {
        list: async () => [{ sessionId: 'session-1' }],
        get: id => (id === 'session-1' || id === 'session-session-1' ? session : undefined),
      },
    }
    const streamHandlers = []
    ctx.get = key => services[key]
    ctx.on = (type, handler) => {
      if (type === 'agent/assistant-stream') streamHandlers.push(handler)
      return () => {}
    }
    // 0.01 min = 600 ms idle deadline; the stream lasts 1500 ms, longer than
    // the deadline, so only stream chunks can keep the run alive.
    ticker = setInterval(() => {
      for (const handler of streamHandlers) {
        handler({ agent, frame: { type: 'chunk', attemptId: 'a1', index: 1, time: Date.now(), chunk: { type: 'reasoning-delta', text: 'x' } } })
      }
    }, 100)
    const record = await Promise.race([
      runTaskInNewSession(ctx, {
        id: 't-stream', title: '流式任务', instruction: 'x', category: 'daily',
        workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
        limits: { runTimeoutMinutes: 60, idleTimeoutMinutes: 0.01 },
      }, { runRoot: root, trigger: 'manual' }),
      new Promise(resolve => setTimeout(() => resolve('HUNG'), 6000)),
    ])
    assert.notEqual(record, 'HUNG', 'a streaming model must not be sealed as idle')
    assert.equal(record.status, 'succeeded', 'stream chunks from the run session are progress')
    assert.ok(!(record.errors || []).some(item => item.code === 'IDLE_TIMEOUT'), 'no idle timeout may be recorded')
  } finally {
    if (ticker !== undefined) clearInterval(ticker)
    rmSync(root, { recursive: true, force: true })
    rmSync(wsDir, { recursive: true, force: true })
  }
})

test('a model stream from another session does not keep this run alive', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-idle-other-stream-'))
  const wsDir = mkdtempSync(join(tmpdir(), 'dti-idle-other-stream-ws-'))
  mkdirSync(join(wsDir, 'reports'), { recursive: true })
  let ticker
  try {
    const { ctx } = fakeContext()
    const oldAt = Date.now() - 10_000
    const session = {
      id: 'session-1',
      snapshotEvents: () => [
        { type: 'turn/start', time: oldAt },
        { type: 'request/header', time: oldAt },
        { type: 'turn/end', time: oldAt, data: { turn: 1, reason: { kind: 'completed' } } },
      ],
    }
    const agent = {
      id: 'session-1',
      session,
      whenIdle: () => new Promise(() => {}),
    }
    const services = {
      sessionController: {
        create: async () => ({ sessionId: 'session-1' }),
        rename: async () => {},
        resolveAgent: async () => ({ agent }),
        prompt: async (_request, signal) => { signal.throwIfAborted(); return { accepted: true } },
      },
      workspaceRegistry: {
        list: () => [{ id: 'ws-1', title: 'W', path: wsDir }],
        get: () => ({ id: 'ws-1', title: 'W', path: wsDir }),
      },
      sessions: {
        list: async () => [{ sessionId: 'session-1' }],
        get: id => (id === 'session-1' || id === 'session-session-1' ? session : undefined),
      },
    }
    const streamHandlers = []
    ctx.get = key => services[key]
    ctx.on = (type, handler) => {
      if (type === 'agent/assistant-stream') streamHandlers.push(handler)
      return () => {}
    }
    ticker = setInterval(() => {
      for (const handler of streamHandlers) {
        handler({ agent: { id: 'session-other', session: { id: 'session-other' } }, frame: { type: 'chunk', attemptId: 'a2', index: 1, time: Date.now(), chunk: {} } })
      }
    }, 100)
    const record = await Promise.race([
      runTaskInNewSession(ctx, {
        id: 't-other-stream', title: '他人流式任务', instruction: 'x', category: 'daily',
        workspace: 'ws-1', trigger: { timeZone: 'Asia/Shanghai' },
        limits: { runTimeoutMinutes: 0, idleTimeoutMinutes: 0.01 },
      }, { runRoot: root, trigger: 'manual' }),
      new Promise(resolve => setTimeout(() => resolve('HUNG'), 6000)),
    ])
    assert.notEqual(record, 'HUNG', 'an unrelated stream must not delay the timeout forever')
    assert.equal(record.status, 'failed')
    assert.ok((record.errors || []).some(item => item.code === 'IDLE_TIMEOUT'), 'the run must still time out')
  } finally {
    if (ticker !== undefined) clearInterval(ticker)
    rmSync(root, { recursive: true, force: true })
    rmSync(wsDir, { recursive: true, force: true })
  }
})
