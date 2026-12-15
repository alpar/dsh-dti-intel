import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clearAutomationSessions, hasAutomationSession, markAutomationSession, unmarkAutomationSession,
} from '../lib/automation/runs/automation-sessions.js'
import { unattendedGuardReasonFor } from '../lib/automation/roles/role-guard.js'

const call = (name, args, sessionId = 'session-run-1') => ({
  name, arguments: args, agent: { session: { id: sessionId } },
})

test('a run cannot ask the user, because nobody is there to answer', () => {
  clearAutomationSessions()
  markAutomationSession('session-run-1')
  const reason = unattendedGuardReasonFor(call('ask_user_question', {}))
  assert.ok(reason && reason.includes('无人值守'), 'asking must be refused')
})

test('a run cannot escalate its own sandbox', () => {
  clearAutomationSessions()
  markAutomationSession('session-run-1')
  assert.ok(unattendedGuardReasonFor(call('bash', { command: 'ls', sandbox_permissions: 'danger-full-access' })))
  assert.ok(unattendedGuardReasonFor(call('bash', { command: 'ls', justification: '需要 root' })))
  assert.equal(unattendedGuardReasonFor(call('bash', { command: 'ls' })), undefined,
    'an ordinary shell call stays allowed')
})

test('writing files stays allowed: the lead has to write the report', () => {
  clearAutomationSessions()
  markAutomationSession('session-run-1')
  // The deliberate departure from CapGen, whose service assembles the report.
  assert.equal(unattendedGuardReasonFor(call('write', { path: 'reports/x.md' })), undefined)
  assert.equal(unattendedGuardReasonFor(call('edit', { path: 'reports/x.md' })), undefined)
})

test('sessions outside a run and settled runs are untouched', () => {
  clearAutomationSessions()
  assert.equal(unattendedGuardReasonFor(call('ask_user_question', {})), undefined,
    'a person chatting may still be asked')
  markAutomationSession('session-run-1')
  assert.equal(hasAutomationSession('run-1'), true, 'the session- prefix is optional')
  unmarkAutomationSession('run-1')
  assert.equal(unattendedGuardReasonFor(call('ask_user_question', {})), undefined,
    'a finished run stops being unattended')
})
