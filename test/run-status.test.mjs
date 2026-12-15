import test from 'node:test'
import assert from 'node:assert/strict'
import { ACTIVE, TERMINAL, isActive, isTerminal, outcomeOf } from '../lib/automation/runs/run-status.js'

test('status sets are disjoint and complete', () => {
  assert.deepEqual(ACTIVE, ['queued', 'starting', 'running'])
  assert.ok(TERMINAL.includes('succeeded'))
  assert.ok(TERMINAL.includes('unknown_after_restart'))
  assert.equal(isActive('running'), true)
  assert.equal(isTerminal('running'), false)
  assert.equal(isTerminal('succeeded'), true)
})

test('outcomeOf maps every observed signal to a terminal status', () => {
  assert.equal(outcomeOf({ kind: 'completed', hasTurnBoundary: true }), 'succeeded')
  assert.equal(outcomeOf({ kind: 'error', hasTurnBoundary: true }), 'failed')
  assert.equal(outcomeOf({ kind: 'max-tokens', hasTurnBoundary: true }), 'failed')
  assert.equal(outcomeOf({ kind: 'blocked', hasTurnBoundary: true }), 'blocked_requires_user')
  assert.equal(outcomeOf({ blocked: true, hasTurnBoundary: true }), 'blocked_requires_user')
  assert.equal(outcomeOf({ kind: 'aborted', timeout: true, hasTurnBoundary: true }), 'timed_out')
  assert.equal(outcomeOf({ kind: 'aborted', hasTurnBoundary: true }), 'canceled')
  assert.equal(outcomeOf({ kind: 'interrupted', hasTurnBoundary: true }), 'unknown_after_restart')
})

test('a missing turn boundary is unknown, never a guess', () => {
  assert.equal(outcomeOf({ kind: 'completed' }), 'unknown_after_restart')
  assert.equal(outcomeOf({}), 'unknown_after_restart')
})

