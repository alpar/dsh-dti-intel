import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { apply } from '../plugin-page/index.js'
import { tmpdir as _tmp } from 'node:os'
import { join as _join } from 'node:path'
process.env.DTI_STORAGE_DIR = _join(_tmp(), 'dti-test-storages-' + process.pid)

/**
 * Cordis throws on direct context-property reads that were not declared with
 * `inject`, e.g. `ctx.credentials`. The page row must probe with `ctx.get()`
 * only; a direct read took the whole row down and left every /dti-page request
 * at 404.
 */
function guardedContext() {
  const touched = []
  const base = {
    get: name => {
      if (name === 'credentials') return undefined
      if (name === 'dtiScheduler') return undefined
      if (name === 'connection') return undefined
      return undefined
    },
    inject: (deps, fn) => {
      assert.deepEqual(deps, ['webServer'])
      return fn({
        effect: fn2 => { fn2(); return () => {} },
        webServer: {
          register: options => {
            assert.equal(options.kind, 'prefix')
            assert.equal(options.path, '/dti-page')
            assert.equal(typeof options.handler, 'function')
            return { dispose() {} }
          },
        },
        get: base.get,
        inject: (d, f) => f({ get: base.get }),
      })
    },
    logger: { info: () => {} },
  }
  return new Proxy(base, {
    get(target, prop, receiver) {
      if (prop === 'credentials' || prop === 'dtiScheduler') {
        touched.push(prop)
        throw new Error(`cannot get property "${String(prop)}" without inject`)
      }
      return Reflect.get(target, prop, receiver)
    },
  })
}

test('apply never reads inject-gated context properties', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-page-apply-'))
  try {
    assert.doesNotThrow(() => apply(guardedContext(), { workspaceRoot: dir }))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('apply registers the /dti-page prefix exactly once', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-page-apply-'))
  let registrations = 0
  const ctx = {
    get: () => undefined,
    inject: (deps, fn) => fn({
      effect: fn2 => { fn2(); return () => {} },
      webServer: { register: () => { registrations += 1; return { dispose() {} } } },
      get: () => undefined,
      inject: (d, f) => f({ get: () => undefined }),
    }),
    logger: { info: () => {} },
  }
  try {
    apply(ctx, { workspaceRoot: dir })
    assert.equal(registrations, 1)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the mode list drops presets the host marked broken', async () => {
  // The host's own picker filters `preset.broken === undefined`; a broken row
  // failed to activate. Listing it here let a task be created against a preset
  // that cannot run, which the run then failed on much later.
  const dir = mkdtempSync(join(tmpdir(), 'dti-page-modes-'))
  let handler
  const presets = [
    { id: 'dsh-dti-intel', name: 'DTi 新闻情报站', description: 'ok' },
    { id: 'standard', name: '标准模式' },
    { id: 'ghost', name: '坏掉的预设', broken: 'mount failed' },
    // Subagent roles and the plugin-authoring mode must not be offered as a task mode.
    { id: 'dti-collector-cn', name: '情报站中文采集' },
    { id: 'dti-daily-writer', name: '日报写作' },
    { id: 'cordis', name: '创造模式' },
  ]
  const ctx = {
    get: name => (name === 'agentPresets'
      ? { list: async () => presets }
      : undefined),
    inject: (deps, fn) => fn({
      effect: fn2 => { fn2(); return () => {} },
      webServer: { register: options => { handler = options.handler; return { dispose() {} } } },
      get: name => (name === 'agentPresets' ? { list: async () => presets } : undefined),
      inject: (d, f) => f({ get: () => undefined }),
    }),
    logger: { info: () => {} },
  }
  try {
    apply(ctx, { workspaceRoot: dir })
    assert.equal(typeof handler, 'function', 'the page handler must be registered')
    const response = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v }, end(body) { this.body = body } }
    await handler({ method: 'GET', url: '/dti-page/modes', headers: {}, on() {} }, response)
    const body = JSON.parse(response.body)
    const ids = body.modes.map(mode => mode.id)
    // The host's own picker lists every activated preset, including cordis, so
    // this list must too; only the plugin's subagent roles are dropped.
    assert.deepEqual(ids, ['dsh-dti-intel', 'standard', 'cordis'], 'the list must mirror the host picker')
    assert.equal(ids.includes('ghost'), false, 'a broken preset must not reach the picker')
    assert.equal(ids.some(id => id.startsWith('dti-')), false, 'subagent roles cannot schedule a task')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a failed storage domain makes task create fail instead of claiming success', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dti-page-domain-down-'))
  let handler
  const storageDomain = { open: async () => { throw new Error('malformed-medium: invalid table name') } }
  const ctx = {
    get: name => (name === 'storageDomain' ? storageDomain : undefined),
    inject: (deps, fn) => fn({
      effect: fn2 => { fn2(); return () => {} },
      webServer: { register: options => { handler = options.handler; return { dispose() {} } } },
      get: name => (name === 'storageDomain' ? storageDomain : undefined),
      inject: (d, f) => f({ get: () => undefined }),
    }),
    logger: { info: () => {} },
  }
  try {
    apply(ctx, { workspaceRoot: dir })
    const payload = JSON.stringify({
      title: 'domain unavailable task', description: '', instruction: '只回复 pong',
      category: 'research', trigger: { cadence: 'daily', time: '09:00', timeZone: 'Asia/Shanghai' },
    })
    const req = {
      method: 'POST', url: '/dti-page/task/create',
      headers: { 'content-length': String(payload.length) },
      on(ev, fn) { if (ev === 'data') fn(Buffer.from(payload)); if (ev === 'end') fn() },
    }
    const response = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v }, end(b) { this.body = b } }
    await handler(req, response)
    const body = response.body ? JSON.parse(response.body) : {}
    assert.notEqual(response.statusCode, 200, 'create must not claim success when the storage domain failed to open')
    assert.equal(body.ok, undefined)
    assert.equal(body.error, 'create_failed')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
