import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CATEGORIES, LIMIT_DEFAULTS, LIMIT_BOUNDS, NOTIFICATION_DEFAULTS,
  clamp, normalizeLimits, limitsAreDefault, normalizeTrigger,
  validateWire, defaultCustomConfig, resolveTask, buildStoredPatch, copyAsMine,
} from '../lib/automation/tasks/task-model.js'

test('categories and bounds mirror DTI classes with CapGen limit ranges', () => {
  assert.deepEqual(CATEGORIES, ['daily', 'pictorial', 'weekly', 'monthly', 'research', 'monitor', 'newspaper'])
  assert.deepEqual(LIMIT_BOUNDS.runTimeoutMinutes, [5, 120])
  assert.deepEqual(LIMIT_BOUNDS.maxToolCalls, [100, 5000])
})

test('retired category keys map on read instead of falling back to research', () => {
  // The stored rows keep their original key; resolveTask re-files them so a
  // rename never silently repaints a task as research.
  const stored = { id: 't', origin: 'custom', category: 'market', title: 'x', instruction: 'y' }
  assert.equal(resolveTask(stored).category, 'pictorial')
  const review = { id: 't2', origin: 'custom', category: 'review', title: 'x', instruction: 'y' }
  assert.equal(resolveTask(review).category, 'newspaper')
})

test('clamp respects bounds and falls back on non-numbers', () => {
  assert.equal(clamp(999, 5, 120, 60), 120)
  assert.equal(clamp(1, 5, 120, 60), 5)
  assert.equal(clamp('abc', 5, 120, 60), 60)
  assert.equal(clamp(45.9, 5, 120, 60), 45)
})

test('normalizeLimits clamps each field and settings shift the inherited default', () => {
  const out = normalizeLimits({ runTimeoutMinutes: 999, idleTimeoutMinutes: 0 }, {})
  assert.equal(out.runTimeoutMinutes, 120)
  assert.equal(out.idleTimeoutMinutes, 1)
  assert.equal(out.maxSteps, LIMIT_DEFAULTS.maxSteps)
  const shifted = normalizeLimits(undefined, { runTimeoutMinutes: 90 })
  assert.equal(shifted.runTimeoutMinutes, 90)
})

test('limits equal to defaults are treated as inherit', () => {
  assert.equal(limitsAreDefault(undefined), true)
  assert.equal(limitsAreDefault(null), true, 'a custom task stores null limits until it pins them')
  assert.equal(limitsAreDefault({ ...LIMIT_DEFAULTS }), true)
  assert.equal(limitsAreDefault({ ...LIMIT_DEFAULTS, runTimeoutMinutes: 90 }), false)
})

test('resolveTask accepts a custom task whose limits are null', () => {
  const resolved = resolveTask({
    id: 'custom-null-limits', origin: 'custom', state: 'active',
    custom: { title: 'x', instruction: 'y', limits: null, trigger: { cadence: 'daily', time: '09:00', timeZone: 'Asia/Shanghai' } },
  }, null, {})
  assert.equal(resolved.effectiveLimits.runTimeoutMinutes, LIMIT_DEFAULTS.runTimeoutMinutes)
  assert.equal(resolved.limits, undefined)
})

test('normalizeTrigger keeps only cadence-relevant fields', () => {
  const daily = normalizeTrigger({ cadence: 'daily', time: '7:5', weekdays: [1, 3] })
  assert.equal(daily.cadence, 'daily')
  assert.equal(daily.time, '08:00', 'invalid HH:mm falls back')
  assert.equal(daily.weekdays, undefined, 'daily must not carry weekdays')
  const weekly = normalizeTrigger({ cadence: 'weekly', time: '09:00', weekdays: [3, 1, 3, 9] })
  assert.deepEqual(weekly.weekdays, [1, 3], 'days are unique, sorted, in-range')
  const monthly = normalizeTrigger({ cadence: 'monthly', time: '10:00', dayOfMonth: 99 })
  assert.equal(monthly.dayOfMonth, 31)
})

test('a once trigger stays once instead of becoming a daily task', () => {
  // `schedule-calc` derives a one-shot fire from `date`; normalizing it to
  // `daily` made the task run every day, which is a silent misfire.
  const once = normalizeTrigger({ cadence: 'once', time: '09:00', date: '2026-12-20' })
  assert.equal(once.cadence, 'once', 'once must survive normalization')
  assert.equal(once.date, '2026-12-20', 'the fire day rides along')
  assert.equal(once.weekdays, undefined, 'once carries no weekly fields')
  // A malformed day is dropped rather than stored as garbage.
  assert.equal(normalizeTrigger({ cadence: 'once', time: '09:00', date: '12/20' }).date, undefined)
  // Unknown cadences still fall back to daily.
  assert.equal(normalizeTrigger({ cadence: 'bogus' }).cadence, 'daily')
})

test('validateWire reports required fields and unknown category', () => {
  const issues = validateWire({ title: '', instruction: '', category: 'bogus' })
  assert.ok(issues.title)
  assert.ok(issues.instruction)
  assert.ok(issues.category)
  assert.deepEqual(validateWire({ title: 'x', instruction: 'y', category: 'daily', origin: 'custom' }), {})
})

test('defaultCustomConfig is active custom research', () => {
  const cfg = defaultCustomConfig()
  assert.equal(cfg.origin, 'custom')
  assert.equal(cfg.state, 'active')
  assert.equal(cfg.category, 'research')
  assert.deepEqual(cfg.notifications, NOTIFICATION_DEFAULTS)
})

test('resolveTask overlays builtin overrides and keeps runtime fields from storage', () => {
  const definition = {
    category: 'daily', title: '日报', description: '内置说明',
    instruction: '内置指令', trigger: { cadence: 'daily', time: '08:00', timeZone: 'Asia/Shanghai' },
    limits: { ...LIMIT_DEFAULTS }, notifications: { ...NOTIFICATION_DEFAULTS },
  }
  const stored = {
    id: 't1', origin: 'builtin', sourceBuiltinId: 'daily-news', state: 'paused',
    overrides: { title: '我的日报' }, carrierId: 'sch-1', createdAt: '2026-01-01',
  }
  const resolved = resolveTask(stored, definition)
  assert.equal(resolved.title, '我的日报')
  assert.equal(resolved.instruction, '内置指令', 'un-overridden fields come from definition')
  assert.equal(resolved.state, 'paused', 'state is runtime, not overridable')
  assert.equal(resolved.origin, 'builtin')
  assert.equal('carrierId' in resolved, false, 'retired carrier pointer is not resolved')
  assert.equal(resolved.limits, undefined, 'default limits stay unpinned')
  assert.equal(resolved.effectiveLimits.runTimeoutMinutes, 60)
})

test('buildStoredPatch writes overrides for builtin and drops default limits', () => {
  const wire = {
    title: '改名', instruction: '新指令', category: 'daily',
    trigger: { cadence: 'weekly', time: '09:00', weekdays: [2, 1, 2] },
    limits: { ...LIMIT_DEFAULTS },
  }
  const patch = buildStoredPatch(wire, 'builtin')
  assert.ok(patch.overrides, 'builtin edit goes to overrides')
  assert.deepEqual(patch.overrides.trigger.weekdays, [1, 2])
  assert.equal(patch.overrides.limits, null, 'default limits are dropped')
  const custom = buildStoredPatch(wire, 'custom')
  assert.ok(custom.custom, 'custom edit goes to custom')
  assert.equal(custom.overrides, undefined)
})

test('copyAsMine produces a paused custom task with a suffixed title', () => {
  const resolved = resolveTask({
    id: 't1', origin: 'builtin', state: 'active',
    category: 'daily', title: '日报', instruction: '指令',
    trigger: { cadence: 'daily', time: '08:00', timeZone: 'Asia/Shanghai' },
  }, null)
  const copy = copyAsMine(resolved, 't2')
  assert.equal(copy.origin, 'custom')
  assert.equal(copy.state, 'paused')
  assert.equal(copy.sourceBuiltinId, 't1')
  assert.ok(copy.custom.title.endsWith('（副本）'))
  assert.equal(copy.custom.instruction, '指令')
})

test('workspace and workspaceTitle round-trip through resolve and stored patch', () => {
  const resolved = resolveTask({
    id: 't', origin: 'custom', state: 'active', category: 'daily',
    custom: { title: '日报', instruction: 'x', category: 'daily', workspace: 'ws-1', workspaceTitle: '投研区', trigger: {} },
  }, null, {})
  assert.equal(resolved.workspace, 'ws-1')
  assert.equal(resolved.workspaceTitle, '投研区')
  const patch = buildStoredPatch({ workspace: 'ws-2', workspaceTitle: '研究区' }, 'custom', {})
  assert.equal(patch.custom.workspace, 'ws-2')
  assert.equal(patch.custom.workspaceTitle, '研究区')
})


test('mode defaults to the DTI preset and round-trips through the stored patch', () => {
  const resolved = resolveTask({ id: 't', origin: 'custom', state: 'active', category: 'daily',
    custom: { title: '日报', instruction: 'x', category: 'daily', trigger: {} } }, null, {})
  assert.equal(resolved.mode, 'dsh-dti-intel')
  const patch = buildStoredPatch({ mode: 'research-mode' }, 'custom', {})
  assert.equal(patch.custom.mode, 'research-mode')
})

test('a custom task resolves to lossless JSON so dti_task_list can serialise it', () => {
  // Regression: `sourceBuiltinId` and `limits` were assigned unconditionally, so
  // every custom task carried those keys with value undefined. The host validates
  // tool output as lossless JSON, where any undefined value fails the whole call
  // with INVALID_TOOL_OUTPUT as soon as the table held one custom task.
  const resolved = resolveTask({
    id: 'custom-json', origin: 'custom', state: 'active',
    custom: { title: '自定义', instruction: 'x', trigger: {} },
  }, null, {})
  assert.equal('sourceBuiltinId' in resolved, false, 'a custom task must not carry the key at all')
  assert.equal('limits' in resolved, false, 'inherited limits are absent, not undefined')
  for (const [key, value] of Object.entries(resolved)) {
    assert.notEqual(value, undefined, `${key} must not hold undefined`)
  }

  // A builtin task with pinned limits keeps both fields.
  const builtin = resolveTask(
    { id: 'b', origin: 'builtin', sourceBuiltinId: 'daily', state: 'active' },
    { title: 't', instruction: 'i' },
    {},
  )
  assert.equal(builtin.sourceBuiltinId, 'daily')

  const pinned = resolveTask({
    id: 'pinned', origin: 'custom', state: 'active',
    custom: { title: 'x', instruction: 'y', limits: { ...LIMIT_DEFAULTS, runTimeoutMinutes: 90 }, trigger: {} },
  }, null, {})
  assert.equal(pinned.limits.runTimeoutMinutes, 90)
})
