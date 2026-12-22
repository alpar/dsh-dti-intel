import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { memoryRunTable } from './helpers/memory-run-table.mjs'
import { runWorkspaceFor } from '../lib/automation/runs/session-runner-support.js'
import { runTaskInNewSession } from '../lib/automation/runs/session-runner.js'
import { apply as applyRuntimeConfig } from '../lib/config/index.js'

/**
 * The plugin config page's default workspace (`defaultWorkspace`, an id) is the
 * one a custom task that names no workspace must use. Before this the runner
 * fell through to the first registered workspace, and with none registered to
 * process.cwd() — reports landed in the repository root.
 */

const FIRST = { id: 'ws-first', title: '第一个工作区', path: '/tmp/dti-ws-first' }
const DEFAULT = { id: 'ws-default', title: '默认工作区', path: '/tmp/dti-ws-default' }

function registryContext(workspaces) {
  return {
    get(name) {
      if (name !== 'workspaceRegistry') return undefined
      return {
        list: () => workspaces,
        get: id => workspaces.find(row => String(row.id) === String(id)),
      }
    },
  }
}

function withConfig(values, run) {
  const previous = applyRuntimeConfig(undefined, {})
  try {
    applyRuntimeConfig(undefined, values)
    return run()
  } finally {
    applyRuntimeConfig(undefined, previous)
  }
}

test('a task with no workspace follows the default workspace from the plugin config', async () => {
  await withConfig({ defaultWorkspace: DEFAULT.id }, async () => {
    const got = await runWorkspaceFor(registryContext([FIRST, DEFAULT]), { id: 't', workspace: '' }, '/fallback')
    assert.deepEqual(got, { id: DEFAULT.id, title: DEFAULT.title, path: DEFAULT.path },
      'the configured default must win over the first registered workspace')
  })
})

test('an explicit task workspace still wins over the configured default', async () => {
  await withConfig({ defaultWorkspace: DEFAULT.id }, async () => {
    const got = await runWorkspaceFor(registryContext([FIRST, DEFAULT]), { id: 't', workspace: FIRST.id }, '/fallback')
    assert.equal(got.id, FIRST.id)
  })
})

test('a blank configured default keeps the old fallback chain', async () => {
  await withConfig({ defaultWorkspace: '' }, async () => {
    const got = await runWorkspaceFor(registryContext([FIRST, DEFAULT]), { id: 't', workspace: '' }, '/fallback')
    assert.equal(got.id, FIRST.id, 'no configured default: first registered workspace, as before')
    const none = await runWorkspaceFor(registryContext([]), { id: 't', workspace: '' }, '/fallback')
    assert.equal(none.path, '/fallback')
  })
})

test('a configured default that no longer exists falls back instead of using cwd', async () => {
  await withConfig({ defaultWorkspace: 'ws-deleted' }, async () => {
    const got = await runWorkspaceFor(registryContext([FIRST]), { id: 't', workspace: '' }, '/fallback')
    assert.equal(got.id, FIRST.id)
  })
})

test('runTaskInNewSession creates the session in the configured default workspace', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dti-ws-default-run-'))
  try {
    const created = []
    const agent = {
      id: 'session-1',
      session: { seq: 1, snapshotEvents: () => [{ type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } }] },
      whenIdle: async () => {},
    }
    const ctx = {
      get: name => {
        if (name === 'workspaceRegistry') {
          return {
            list: () => [FIRST, DEFAULT],
            get: id => [FIRST, DEFAULT].find(row => row.id === id),
          }
        }
        if (name === 'sessionController') {
          return {
            create: async request => { created.push(request); return { sessionId: 'session-1' } },
            rename: async () => ({}),
            resolveAgent: async () => ({ agent }),
            prompt: async (_request, signal) => { signal.throwIfAborted(); return { accepted: true } },
          }
        }
        return undefined
      },
      on: () => () => {},
    }
    const record = await withConfig({ defaultWorkspace: DEFAULT.id }, () =>
      runTaskInNewSession(ctx, {
        id: 't-default-ws', title: '默认工作区任务', instruction: 'x', category: 'daily',
        workspace: '', trigger: { timeZone: 'Asia/Shanghai' },
      }, { runRoot: memoryRunTable(), trigger: 'manual' }))
    assert.equal(created[0].workspaceId, DEFAULT.id, 'the session is created in the configured default workspace')
    assert.equal(record.workspace, DEFAULT.id)
    assert.equal(record.workspaceTitle, DEFAULT.title)
    assert.equal(record.workspacePath, DEFAULT.path)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
