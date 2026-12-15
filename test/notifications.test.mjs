import test from 'node:test'
import assert from 'node:assert/strict'
import { buildNotices } from '../lib/plugin-page/server/index.js'

const failRun = { taskId: 't1', status: 'failed', startedAt: '2026-12-03T08:00:00Z', errorCount: 2 }
const okRun = { taskId: 't1', status: 'succeeded', startedAt: '2026-12-03T08:00:00Z', errorCount: 0 }
const task = notifications => ({ id: 't1', title: 'T', status: 'active', notifications })

test('inApp off suppresses every notice for that task', () => {
  const out = buildNotices([failRun], [task({ inApp: false, onFailure: true, onSuccess: false, feishu: false })], { now: '2026-12-03T09:00:00Z' })
  assert.equal(out.filter(n => n.taskId === 't1').length, 0)
})

test('onFailure off suppresses the failure notice', () => {
  const out = buildNotices([failRun], [task({ inApp: true, onFailure: false, onSuccess: false, feishu: false })], { now: '2026-12-03T09:00:00Z' })
  assert.equal(out.filter(n => n.kind === 'failed').length, 0)
})

test('onSuccess true adds a success notice', () => {
  const out = buildNotices([okRun], [task({ inApp: true, onFailure: true, onSuccess: true, feishu: false })], { now: '2026-12-03T09:00:00Z' })
  assert.equal(out.filter(n => n.kind === 'succeeded').length, 1)
})

test('a success notice carries the moment it finished', () => {
  const run = { ...okRun, finishedAt: '2026-12-03T08:12:00Z' }
  const out = buildNotices([run], [task({ inApp: true, onFailure: true, onSuccess: true, feishu: false })], { now: '2026-12-03T18:00:00Z' })
  const hit = out.find(n => n.kind === 'succeeded')
  assert.ok(hit)
  assert.equal(hit.completedAt, '2026-12-03T08:12:00Z')
  assert.equal(hit.runAt, '2026-12-03T08:12:00Z')
})

test('a failure notice carries the moment its last run ended', () => {
  const run = { ...failRun, finishedAt: '2026-12-03T08:05:00Z' }
  const out = buildNotices([run], [task({ inApp: true, onFailure: true, onSuccess: false, feishu: false })], { now: '2026-12-03T09:00:00Z' })
  const hit = out.find(n => n.kind === 'failed')
  assert.ok(hit)
  assert.equal(hit.runAt, '2026-12-03T08:05:00Z')
})

test('a success notice falls back to the start time when no finish was recorded', () => {
  const out = buildNotices([okRun], [task({ inApp: true, onFailure: true, onSuccess: true, feishu: false })], { now: '2026-12-03T09:00:00Z' })
  const hit = out.find(n => n.kind === 'succeeded')
  assert.equal(hit.completedAt, '2026-12-03T08:00:00Z')
  assert.equal(hit.runAt, '2026-12-03T08:00:00Z')
})

test('a successful run is silent unless onSuccess is on', () => {
  const out = buildNotices([okRun], [task({ inApp: true, onFailure: true, onSuccess: false, feishu: false })], { now: '2026-12-03T09:00:00Z' })
  assert.equal(out.filter(n => n.kind === 'succeeded').length, 0)
})
