import { isRecord } from '../../shared/guards.js'
/**
 * DTI task model. Pure functions, no DSH imports.
 *
 * Structure follows CapGen's three-layer schema idea (wire / stored / resolved),
 * adapted to DTI's reality: the host `schedule` service owns the trigger and
 * execution carrier, while DTI keeps the richer task metadata in a sidecar.
 *
 * A stored task therefore splits in two:
 *   - carrier  : host schedule entry (id/title/prompt/timing/target/status)
 *   - metadata : DTI sidecar record (origin/state/category/limits/overrides...)
 * `resolveTask` merges them into the single shape the page and prompt builder use.
 */

/** DTI task classes. These select the generic output guidance in prompt-builder. */
export const CATEGORIES: readonly string[] = ['daily', 'pictorial', 'weekly', 'monthly', 'research', 'monitor', 'newspaper']
export const DEFAULT_CATEGORY = 'research'

export const ORIGINS: readonly string[] = ['builtin', 'custom']
export const STATES: readonly string[] = ['dormant', 'active', 'paused']

/** Every DTI-owned title carries this prefix; it is the plugin's only title marker. */
export const TASK_PREFIX = '[DTI] '

/** One numeric limits block; every field is required after normalization. */
export interface TaskLimits {
  runTimeoutMinutes: number
  idleTimeoutMinutes: number
  maxSteps: number
  maxToolCalls: number
}

export type LimitKey = keyof TaskLimits

/** Wire limits bounds (CapGen parity). */
export const LIMIT_BOUNDS: Readonly<Record<LimitKey, readonly [number, number]>> = {
  runTimeoutMinutes: [5, 120],
  idleTimeoutMinutes: [1, 30],
  maxSteps: [100, 2000],
  maxToolCalls: [100, 5000],
}

/** Code defaults; a task whose limits equal these does not persist them. */
export const LIMIT_DEFAULTS: Readonly<TaskLimits> = {
  runTimeoutMinutes: 60,
  idleTimeoutMinutes: 5,
  maxSteps: 300,
  maxToolCalls: 1200,
}

// `feishu` is a switch, not a target: the webhook comes from plugin config so a
// task record never holds the credential.
export const NOTIFICATION_DEFAULTS: Readonly<NotificationSettings> = { inApp: true, onFailure: true, onSuccess: true, feishu: true }

export const TITLE_MAX = 120
export const DESCRIPTION_MAX = 500
export const INSTRUCTION_MAX = 12000

/** Notification switches stored per task. */
export interface NotificationSettings {
  inApp: boolean
  onFailure: boolean
  onSuccess: boolean
  feishu: boolean
  [key: string]: unknown
}

export type TriggerCadence = 'daily' | 'weekly' | 'monthly' | 'once'

/** Trigger shape accepted by the host schedule and the template loader. */
export interface TaskTrigger {
  cadence: TriggerCadence
  time: string
  timeZone: string
  weekdays?: number[]
  dayOfMonth?: number | 'last'
  /** `once` only: the calendar day it fires on, `YYYY-MM-DD`. */
  date?: string
}


/** Settings card values may shift the inherited limit defaults. */
export type TaskSettings = Record<string, unknown>

export type TaskOrigin = 'builtin' | 'custom'
export type TaskState = 'dormant' | 'active' | 'paused'

/** The resolved shape used by the page and prompt builder. */
export interface ResolvedTask {
  id: string
  origin: TaskOrigin
  /**
   * The builtin definition this task came from; absent for a custom task.
   *
   * Optional rather than `string | undefined` on purpose: the property must not
   * be present at all when there is no source, or serialising the row for a tool
   * result fails the lossless-JSON check. See `resolveTask`.
   */
  sourceBuiltinId?: string
  state: TaskState
  category: string
  title: string
  description: string
  workspace: string
  workspaceTitle: string
  mode: string
  trigger: TaskTrigger
  instruction: string
  /** The deliverable path the template declares, placeholders unresolved. */
  output?: string
  /** Pinned limits, absent when the task inherits the card defaults. */
  limits?: TaskLimits
  effectiveLimits: TaskLimits
  notifications: NotificationSettings
  createdAt: string
  updatedAt: string
  context?: string
  templateVersion?: number
}

/** Base config returned for a brand-new custom task. */
export interface DefaultCustomConfig {
  origin: 'custom'
  state: 'active'
  category: string
  title: string
  description: string
  instruction: string
  workspace: string
  workspaceTitle: string
  mode: string
  trigger: TaskTrigger
  limits: undefined
  notifications: NotificationSettings
}

/** Stored sidecar patch: builtin edits land in `overrides`, custom in `custom`. */
export interface StoredPatch {
  overrides?: Record<string, unknown>
  custom?: Record<string, unknown>
}

/** Source shape accepted by `copyAsMine`; `resolveTask` returns a superset. */
export interface CopySource {
  id?: unknown
  sourceBuiltinId?: unknown
  category?: unknown
  title?: unknown
  description?: unknown
  instruction?: unknown
  /** Plugin-owned scaffolding carried as the background section. */
  context?: unknown
  /** The template's declared deliverable path, placeholders unresolved. */
  output?: unknown
  workspace?: unknown
  workspaceTitle?: unknown
  mode?: unknown
  trigger?: unknown
  limits?: unknown
  notifications?: unknown
}

export interface CopyTask {
  id: string
  origin: 'custom'
  sourceBuiltinId: string
  state: 'paused'
  custom: {
    category: unknown
    title: string
    description: unknown
    instruction: unknown
    context?: unknown
    output?: unknown
    workspace: unknown
    workspaceTitle: unknown
    mode: unknown
    trigger: unknown
    limits: unknown
    notifications: unknown
  }
  trigger?: TaskTrigger
  ownSchedule?: boolean
  category?: string
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.trunc(n)))
}

/** Normalize a wire limits block. Null/empty means "inherit" (undefined). */
export function normalizeLimits(input?: unknown, settings: TaskSettings = {}): TaskLimits {
  const base: TaskLimits = { ...LIMIT_DEFAULTS }
  // Settings card can shift defaults; a task following the card omits limits.
  for (const key of Object.keys(LIMIT_DEFAULTS) as LimitKey[]) {
    if (settings[key] !== undefined) {
      const [min, max] = LIMIT_BOUNDS[key]
      base[key] = clamp(settings[key], min, max, LIMIT_DEFAULTS[key])
    }
  }
  if (input === undefined || input === null) return base
  if (!isRecord(input)) return base
  const out = {} as TaskLimits
  for (const key of Object.keys(LIMIT_DEFAULTS) as LimitKey[]) {
    const [min, max] = LIMIT_BOUNDS[key]
    out[key] = clamp(input[key], min, max, base[key])
  }
  return out
}

/** True when a limits block equals the inherited defaults -> do not persist. */
export function limitsAreDefault(limits?: unknown, settings: TaskSettings = {}): boolean {
  if (limits === undefined || limits === null) return true
  const effective = normalizeLimits(settings, settings)
  const value = isRecord(limits) ? limits : {}
  return (Object.keys(LIMIT_DEFAULTS) as LimitKey[]).every(key => Number(value[key]) === effective[key])
}

/**
 * Trigger shape accepted by the host schedule. Cadence is the DTI-level class;
 * `timing` is the concrete host rule. We keep both so the model can render the
 * guidance and the carrier can be created without re-deriving the rule.
 */
export function normalizeTrigger(input?: unknown): TaskTrigger {
  const t: Record<string, unknown> = isRecord(input) ? input : {}
  const cadenceValue = t.cadence
  // `once` is a real cadence here: `schedule-calc` derives its next fire from
  // `date`, so demoting it to `daily` turned a one-shot task into a daily one.
  const cadence: TriggerCadence = cadenceValue === 'daily' || cadenceValue === 'weekly'
    || cadenceValue === 'monthly' || cadenceValue === 'once'
    ? cadenceValue
    : 'daily'
  const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t.time || '')) ? String(t.time) : '08:00'
  const timeZone = typeof t.timeZone === 'string' && t.timeZone.length > 0 ? t.timeZone : 'Asia/Shanghai'
  const out: TaskTrigger = { cadence, time, timeZone }
  if (cadence === 'weekly') {
    const days = Array.isArray(t.weekdays) ? t.weekdays.map(Number).filter(d => d >= 1 && d <= 7) : []
    out.weekdays = days.length > 0 ? [...new Set(days)].sort((a, b) => a - b) : [1]
  }
  if (cadence === 'monthly') {
    const dom = t.dayOfMonth
    out.dayOfMonth = dom === 'last' ? 'last'
      : (Number.isFinite(Number(dom)) ? clamp(dom, 1, 31, 1) : 1)
  }
  if (cadence === 'once') {
    // A one-shot trigger without a valid day has nothing to fire on; keep the
    // field only when it parses, so the caller can tell "unset" from "today".
    const date = String(t.date || '')
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) out.date = date
  }
  return out
}

/** Minimal validation for the wire layer. Returns a field->message map. */
export function validateWire(input?: unknown): Record<string, string> {
  const issues: Record<string, string> = {}
  const value: Record<string, unknown> = isRecord(input) ? input : {}
  const title = String(value.title ?? '').trim()
  if (title.length === 0) issues.title = '标题不能为空'
  else if (title.length > TITLE_MAX) issues.title = `标题最多 ${TITLE_MAX} 字`

  const instruction = String(value.instruction ?? '').trim()
  if (instruction.length === 0) issues.instruction = '任务指令不能为空'
  else if (instruction.length > INSTRUCTION_MAX) issues.instruction = `任务指令最多 ${INSTRUCTION_MAX} 字`

  const description = String(value.description ?? '')
  if (description.length > DESCRIPTION_MAX) issues.description = `任务说明最多 ${DESCRIPTION_MAX} 字`

  const category = String(value.category ?? '')
  if (!CATEGORIES.includes(category)) issues.category = '未知任务分类'
  if (value.workspace !== undefined && String(value.workspace).length > 500) issues.workspace = '工作区标识过长'
  if (value.workspaceTitle !== undefined && String(value.workspaceTitle).length > 200) issues.workspaceTitle = '工作区名称过长'
  if (value.mode !== undefined && String(value.mode).length > 120) issues.mode = '模式标识过长'

  const origin = String(value.origin ?? 'custom')
  if (!ORIGINS.includes(origin)) issues.origin = '未知任务来源'
  return issues
}

/** Base config for a brand-new custom task. */
export function defaultCustomConfig(_settings: TaskSettings = {}): DefaultCustomConfig {
  return {
    origin: 'custom',
    state: 'active',
    category: DEFAULT_CATEGORY,
    title: '新建任务',
    description: '',
    instruction: '按任务说明完成一次情报研究并给出可核查的结论。',
    workspace: '',
    workspaceTitle: '',
    mode: 'dsh-dti-intel',
    trigger: normalizeTrigger({ cadence: 'daily', time: '09:00', timeZone: 'Asia/Shanghai' }),
    limits: undefined,
    notifications: clone(NOTIFICATION_DEFAULTS),
  }
}

/**
 * Resolve a stored task into the shape used by the page and prompt builder.
 * Precedence: base (custom config or builtin definition) -> overrides -> runtime.
 */
export function resolveTask(stored?: unknown, definition?: unknown, settings: TaskSettings = {}): ResolvedTask {
  const s: Record<string, unknown> = isRecord(stored) ? stored : {}
  const origin: TaskOrigin = ORIGINS.includes(String(s.origin)) && s.origin === 'builtin' ? 'builtin' : 'custom'
  const base: Record<string, unknown> = origin === 'builtin' && isRecord(definition)
    ? definition
    : (isRecord(s.custom) ? s.custom : s)
  const overrides: Record<string, unknown> = isRecord(s.overrides) ? s.overrides : {}
  const pick = (key: string): unknown => (overrides[key] !== undefined ? overrides[key] : base[key])

  const state: TaskState = s.state === 'dormant' || s.state === 'active' || s.state === 'paused' ? s.state : 'active'
  const limits = normalizeLimits(pick('limits'), settings)
  // A task equal to the inherited defaults does not pin a limits block.
  const pinnedLimits = limitsAreDefault(overrides.limits !== undefined ? overrides.limits : base.limits, settings)
    ? undefined
    : limits
  const rawNotifications = pick('notifications')
  const notifySetting = (settings as Record<string, unknown>).notifyInApp
  const notifications: NotificationSettings = {
    ...NOTIFICATION_DEFAULTS,
    ...(notifySetting !== undefined ? { inApp: notifySetting === true || notifySetting === 'true' } : {}),
    ...(isRecord(rawNotifications) ? rawNotifications : {}),
  } as NotificationSettings

  const rawCategory = pick('category')
  // Retired keys map on read so an existing task keeps its class instead of
  // silently becoming research; no stored-data migration is needed. `review`
  // became `newspaper` when the front-page layout shipped, `market` became
  // `pictorial` when the market slug was reused for the picture-card family.
  const categoryKey = rawCategory === 'review'
    ? 'newspaper'
    : rawCategory === 'market' ? 'pictorial' : rawCategory
  return {
    id: String(s.id ?? ''),
    origin,
    // A custom task has no source definition, and an explicit `undefined` is
    // not lossless JSON: `dti_task_list` serialises these rows, so a property
    // whose value is undefined makes the whole tool call fail with
    // INVALID_TOOL_OUTPUT as soon as one custom task exists. Leave the key out
    // instead — same shape as `output` and `context` below.
    ...(s.sourceBuiltinId === undefined ? {} : { sourceBuiltinId: String(s.sourceBuiltinId) }),
    state,
    category: typeof categoryKey === 'string' && CATEGORIES.includes(categoryKey) ? categoryKey : DEFAULT_CATEGORY,
    title: String(pick('title') ?? ''),
    description: String(pick('description') ?? ''),
    workspace: String(pick('workspace') ?? ''),
    workspaceTitle: String(pick('workspaceTitle') ?? ''),
    mode: String(pick('mode') ?? 'dsh-dti-intel'),
    trigger: normalizeTrigger(pick('trigger')),
    instruction: String(pick('instruction') ?? ''),
    ...(typeof pick('output') === 'string' && String(pick('output')).trim()
      ? { output: String(pick('output')).trim() }
      : {}),
    // Absent, not undefined: a task that inherits the card defaults pins no
    // limits block, and an explicit undefined makes the row non-lossless JSON,
    // which fails every `dti_task_list` call. Readers already treat a missing
    // `limits` as "inherit" (`session-runner` guards with isObjectLike).
    ...(pinnedLimits === undefined ? {} : { limits: pinnedLimits }),
    effectiveLimits: limits,
    notifications,
    createdAt: String(s.createdAt ?? ''),
    updatedAt: String(s.updatedAt ?? ''),
    // The background section belongs to the same precedence chain as every
    // other field: a definition carries the template's scaffolding, an override
    // can replace it, and neither is the order.
    ...(typeof pick('context') === 'string' && String(pick('context')).trim().length > 0
      ? { context: String(pick('context')) }
      : {}),
  }
}

/**
 * Build a sidecar patch from a wire edit. For builtin tasks only changed fields
 * go into overrides; custom tasks merge into `custom`. Limits equal to defaults
 * are dropped so the task keeps following the settings card.
 */
export function buildStoredPatch(wire?: unknown, origin?: unknown, settings: TaskSettings = {}, current?: unknown): StoredPatch {
  const w: Record<string, unknown> = isRecord(wire) ? wire : {}
  // `context` is the background section: plugin-owned scaffolding kept apart
  // from the order. Without it here, a template body written through the patch
  // path would silently vanish.
  const fields = ['category', 'title', 'description', 'instruction', 'workspace', 'workspaceTitle', 'mode', 'trigger', 'notifications', 'context', 'output']
  const patch: Record<string, unknown> = {}
  for (const key of fields) {
    if (w[key] !== undefined) patch[key] = key === 'trigger' ? normalizeTrigger(w[key]) : clone(w[key])
  }
  if (w.limits !== undefined) {
    const limits = normalizeLimits(w.limits, settings)
    patch.limits = limitsAreDefault(w.limits, settings) ? null : limits
  }
  // A builtin task stores only what the user actually changed. Writing the whole
  // definition back as an override freezes it: a later template fix would never
  // reach the task, because every field already shadowed the definition. This is
  // what CapGen's migrateBuiltinRecord prunes; doing it at write time is cheaper
  // and keeps the row honest from the first save.
  if (origin === 'builtin' && isRecord(current)) {
    for (const key of Object.keys(patch)) {
      if (isDeepEqual(patch[key], current[key])) delete patch[key]
    }
    return { overrides: patch }
  }
  return origin === 'builtin' ? { overrides: patch } : { custom: patch }
}

/** Structural equality for plain JSON values; overrides are always JSON. */
export function isDeepEqual(left: unknown, right: unknown): boolean {
  if (left === right) return true
  if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') return false
  if (Array.isArray(left) !== Array.isArray(right)) return false
  const a = left as Record<string, unknown>
  const b = right as Record<string, unknown>
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const key of keys) if (!isDeepEqual(a[key], b[key])) return false
  return true
}

/** Copy a builtin into an editable custom task (CapGen copy-as-mine parity). */
export function copyAsMine(resolved: CopySource, id?: unknown): CopyTask {
  return {
    id: String(id ?? ''),
    origin: 'custom',
    sourceBuiltinId: String(resolved.sourceBuiltinId || resolved.id || ''),
    state: 'paused',
    custom: {
      category: resolved.category,
      title: String(resolved.title ?? '').slice(0, TITLE_MAX) + '（副本）',
      description: resolved.description,
      instruction: resolved.instruction,
      // A copy is a first-class task with no definition behind it, so the
      // scaffolding and the deliverable path have to travel with it. Dropping
      // them gave the copy an empty background section and no report path.
      ...(typeof resolved.context === 'string' && resolved.context.trim() ? { context: resolved.context } : {}),
      ...(typeof resolved.output === 'string' && resolved.output.trim() ? { output: resolved.output } : {}),
      workspace: resolved.workspace || '',
      workspaceTitle: resolved.workspaceTitle || '',
      mode: resolved.mode || 'dsh-dti-intel',
      trigger: clone(resolved.trigger),
      limits: resolved.limits,
      notifications: clone(resolved.notifications),
    },
  }
}
