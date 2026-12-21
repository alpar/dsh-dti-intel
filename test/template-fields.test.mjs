import test from 'node:test'
import assert from 'node:assert/strict'
import {
  categoryFor, descriptionFor, instructionFor, resolveWorkspace, timingKindOf, titleFor,
} from '../lib/plugin-page/server/template-fields.js'

const template = {
  id: 'daily', title: '日报', summary: '每天汇总', instruction: '生成当日日报', cadence: 'daily',
}

test('the browser override wins, the template fills every absent field', () => {
  assert.equal(titleFor(template, { title: '我的日报' }), '我的日报')
  assert.equal(titleFor(template, {}), '日报')
  assert.equal(instructionFor(template, { instruction: '我的指令' }), '我的指令')
  assert.equal(instructionFor(template, {}), '生成当日日报')
})

test('an instruction falls back through prompt and summary before the title', () => {
  assert.equal(instructionFor({ title: 'T', prompt: 'P' }), 'P')
  assert.equal(instructionFor({ title: 'T', summary: 'S' }), 'S')
  assert.equal(instructionFor({ title: 'T' }), 'T')
})

test('a cleared description is an override, not a missing field', () => {
  // The form can blank the description; that must not silently restore the
  // template summary.
  assert.equal(descriptionFor(template, { description: '' }), '')
  assert.equal(descriptionFor(template, {}), '每天汇总')
})

test('the category keeps the template class, then falls back to cadence', () => {
  // `template.category` is a whitelisted DTI category key, not a display label.
  assert.equal(categoryFor(template, {}, 'daily'), 'daily')
  assert.equal(categoryFor({ cadence: 'weekly' }, {}, 'daily'), 'weekly')
  assert.equal(categoryFor({}, {}, 'monthly'), 'monthly')
  assert.equal(categoryFor({}, {}, ''), 'daily')
  assert.equal(categoryFor(template, { category: 'research' }, 'daily'), 'research')
  // A daily-scheduled monitor must not be downgraded to a daily news digest.
  assert.equal(categoryFor({ category: 'monitor', cadence: 'daily' }, {}, 'daily'), 'monitor')
  assert.equal(categoryFor({ category: 'monitor', cadence: 'daily' }, { category: 'daily' }, 'daily'), 'daily')
  assert.equal(categoryFor({ category: 'not-a-key', cadence: 'weekly' }, {}, 'weekly'), 'weekly')
})

test('a cron timing reads as monthly', () => {
  assert.equal(timingKindOf({ kind: 'cron' }), 'monthly')
  assert.equal(timingKindOf({ kind: 'weekly' }), 'weekly')
  assert.equal(timingKindOf(undefined), '')
})

test('a workspace picked on the template survives the add', () => {
  // The add button sends no workspace; the stored choice must win over the
  // profile default, or every activation silently moved the task.
  const out = resolveWorkspace({
    requested: '', stored: 'ws-picked', fallback: 'ws-default',
    storedTitle: '模板里选的工作区', titleOf: () => 'default-title',
  })
  assert.equal(out.workspace, 'ws-picked')
  assert.equal(out.workspaceTitle, '模板里选的工作区')
})

test('an untouched template lands in the profile default', () => {
  const out = resolveWorkspace({
    requested: '', stored: '', fallback: 'ws-default', titleOf: () => '默认工作区',
  })
  assert.equal(out.workspace, 'ws-default')
  assert.equal(out.workspaceTitle, '默认工作区')
})

test('an explicit request beats both the stored choice and the default', () => {
  const out = resolveWorkspace({
    requested: 'ws-now', requestedTitle: '现在选的', stored: 'ws-picked', fallback: 'ws-default',
    titleOf: () => 'x',
  })
  assert.equal(out.workspace, 'ws-now')
  assert.equal(out.workspaceTitle, '现在选的')
})

test('no workspace anywhere resolves to an empty block', () => {
  const out = resolveWorkspace({ requested: '', stored: '', fallback: '', titleOf: () => '' })
  assert.deepEqual(out, { workspace: '', workspaceTitle: '' })
})
