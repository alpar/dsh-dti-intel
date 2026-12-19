/**
 * DTi role tool surfaces — the create-time half of the role boundary.
 *
 * Ported from CapGen `src/agents/role-tool-policy.ts`. Its claim is the one this
 * module keeps: a role preset's own rows register scoped tools, while host-global
 * tools are intersected with an explicit allow-list, so a newly installed host
 * tool cannot leak into a leaf role and inflate every request's tool schema.
 *
 * `tools.restrict({ allow })` only governs inherited (global / ancestor) layers;
 * registrations made in the role's own scope stay visible. That is why the allow
 * list may name both scoped and global tools: `restrictableNames` filters it down
 * to the global subset, and a scoped name is simply absent from that set.
 *
 * Identity is the preset id, resolved through `role-guard.ts#roleClaimOf`. Two
 * moments converge it:
 *   - `agent/created`: the session was created with its preset already composed;
 *   - `agent-preset/selected`: a session switched preset after creation.
 *
 * Failure posture: fail open. A host without the `restrict` face, or without the
 * pre-restriction `view`, keeps the full surface and records why, so a missing
 * optimization never breaks an unattended run.
 */

import {
  DTI_ROLE_PRESET_IDS,
  DTI_ROOT_PRESET_ID,
  installScopeOf,
  roleClaimOf,
  surfacePresetOf,
  type DtiRolePresetId,
  type GuardContextLike,
} from './role-guard.js'
import { isObjectLike } from '../../shared/guards.js'

export { DTI_ROLE_PRESET_IDS } from './role-guard.js'

/** Read-only file access every role keeps; writes go through the host tools. */
const READ_TOOLS = ['read', 'readImage'] as const
/** Full file capabilities of the lead (root); subagents never get bash or write/edit. */
const LEAD_FILE_TOOLS = ['bash', 'read', 'write', 'edit'] as const
/** Host-side run tools replacing subagent file writes and shell script calls. */
const RUN_TOOLS = ['dti_artifact_write', 'dti_script_run', 'dti_report_publish'] as const
const MESSAGING_TOOLS = ['send_message', 'skill'] as const
/** Retrieval capabilities: only roles whose duty includes collecting or checking sources. */
const RETRIEVAL_TOOLS = [
  'web_search',
  'web_fetch',
  'advanced_search',
  'multi_search',
  'platform_search',
  'domain_search',
  'research',
] as const

/**
 * Intended surface per role, derived from each persona's DUTIES section:
 *   - collectors gather candidates from both language pools;
 *   - the verifier re-checks sources, so it keeps retrieval but not the broad aggregators;
 *   - the analyst is forbidden from fetching data ("不得取数"), so it gets no web tool;
 *   - both writers only compose from `analysis.json` / `verified_items.json`.
 *   - the painter only draws pictures for a finished pictorial and reports back, so
 *     it gets the file+message face without retrieval, like the writers.
 */
export const ROLE_TOOL_ALLOW: Readonly<Record<DtiRolePresetId, readonly string[]>> = Object.freeze({
  'dti-collector-cn': Object.freeze([...READ_TOOLS, ...RUN_TOOLS, ...MESSAGING_TOOLS, ...RETRIEVAL_TOOLS]),
  'dti-collector-en': Object.freeze([...READ_TOOLS, ...RUN_TOOLS, ...MESSAGING_TOOLS, ...RETRIEVAL_TOOLS]),
  'dti-verifier': Object.freeze([
    ...READ_TOOLS,
    ...RUN_TOOLS,
    ...MESSAGING_TOOLS,
    'web_search',
    'web_fetch',
    'advanced_search',
    'domain_search',
    'research',
  ]),
  'dti-analyst': Object.freeze([...READ_TOOLS, ...RUN_TOOLS, ...MESSAGING_TOOLS]),
  'dti-daily-writer': Object.freeze([...READ_TOOLS, ...RUN_TOOLS, ...MESSAGING_TOOLS]),
  'dti-research-writer': Object.freeze([...READ_TOOLS, ...RUN_TOOLS, ...MESSAGING_TOOLS]),
  'dti-painter': Object.freeze([...READ_TOOLS, ...RUN_TOOLS, ...MESSAGING_TOOLS]),
})

/**
 * Tools the lead (root) keeps from the host-global layer.
 *
 * The lead orchestrates, reviews and delivers: it needs the messaging pair, the
 * spawn tools, file tools for merging writer output, search-free review tools,
 * the todo board, and the automation tools it mounts itself. Everything else a
 * profile-wide plugin adds (MCP integrations, image generators, other team
 * boards) is denied. Scoped rows registered by the preset are not affected —
 * `restrictableNames` only covers inherited layers.
 */
export const ROOT_TOOL_ALLOW: readonly string[] = Object.freeze([
  ...LEAD_FILE_TOOLS,
  ...RUN_TOOLS,
  ...MESSAGING_TOOLS,
  'read_image', 'apply_patch',
  'list_agents', 'wait_agent', 'wait_for_agents', 'interrupt_agent',
  'subagent_dti_collector_cn', 'subagent_dti_collector_en', 'subagent_dti_verifier',
  'subagent_dti_analyst', 'subagent_dti_daily_writer', 'subagent_dti_research_writer',
  'subagent_dti_painter',
  'todo_write', 'glob', 'grep', 'ask_user_question',
  'dti_task_create', 'dti_task_list', 'dti_template_list', 'dti_template_preview',
  'dti_secret_status', 'dti_secret_set', 'dti_secret_clear', 'dti_scheduler_migrate',
])

const ROLE_SET: ReadonlySet<string> = new Set(DTI_ROLE_PRESET_IDS)

/** Allow-list keys in declaration order; kept as one export so tests assert coverage. */
export const DTI_ROLE_ALLOW_KEYS: readonly DtiRolePresetId[] =
  Object.keys(ROLE_TOOL_ALLOW) as DtiRolePresetId[]

export interface RoleToolSurfaceResult {
  outcome: 'restricted' | 'unavailable' | 'skipped'
  /** Global tools kept by the allow-list. */
  allowedGlobals: string[]
  /** Global tools hidden by the allow-list. */
  removedGlobals: string[]
  /** True when the allow-list could not be computed (no pre-restriction view). */
  allowFailed: boolean
}

interface ToolRestriction {
  allow?: readonly string[]
  deny?: readonly string[]
}

interface ToolViewLike {
  readonly restrictableNames?: ReadonlySet<string>
}

interface RestrictedToolRuntime {
  restrict?(filter: ToolRestriction): unknown
  view?(scope?: unknown): ToolViewLike | undefined
}

export interface RoleAgentLike {
  ctx?: unknown
  session?: unknown
}

function toolsOf(agent: RoleAgentLike | undefined): RestrictedToolRuntime | undefined {
  const ctx = isObjectLike(agent) ? agent.ctx : undefined
  if (!isObjectLike(ctx)) return undefined
  // `get()` needs no inject; the property getter throws when the host has not
  // declared one, and throwing here would abort the role's whole preset.
  let tools: unknown
  try { tools = typeof ctx.get === 'function' ? (ctx.get as (name: string) => unknown).call(ctx, 'tools') : undefined } catch { tools = undefined }
  if (!isObjectLike(tools)) {
    try { tools = ctx.tools } catch { return undefined }
  }
  return isObjectLike(tools) ? (tools as RestrictedToolRuntime) : undefined
}

function sessionIdOf(agent: RoleAgentLike | undefined): string | undefined {
  const session = isObjectLike(agent) ? agent.session : undefined
  const id = isObjectLike(session) ? session.id : undefined
  return typeof id === 'string' && id.length > 0 ? id : undefined
}

/**
 * Apply one role's allow-list to the agent's inherited tool layers.
 *
 * An empty intersection is expressed as a deny of every restrictable name:
 * `restrict({ allow: [] })` is rejected by the host as an empty filter.
 */
export function restrictRoleAgentTools(
  agent: RoleAgentLike | undefined,
  allowTools: readonly string[],
): RoleToolSurfaceResult {
  const empty: RoleToolSurfaceResult = {
    outcome: 'unavailable',
    allowedGlobals: [],
    removedGlobals: [],
    allowFailed: false,
  }
  const tools = toolsOf(agent)
  if (tools === undefined || typeof tools.restrict !== 'function') return empty

  let restrictable: ReadonlySet<string> | undefined
  try {
    restrictable = tools.view?.(agent)?.restrictableNames
  } catch {
    restrictable = undefined
  }
  // Without the pre-restriction view we cannot tell inherited tools from the
  // role's own scoped rows; an allow-list built from the global view would hide
  // `send_message`. Record the miss and leave the surface untouched.
  if (restrictable === undefined) {
    return { outcome: 'restricted', allowedGlobals: [], removedGlobals: [], allowFailed: true }
  }
  if (restrictable.size === 0) {
    return { outcome: 'skipped', allowedGlobals: [], removedGlobals: [], allowFailed: false }
  }

  const allowedSet = new Set<string>(allowTools)
  const allowedGlobals = [...restrictable].filter(name => allowedSet.has(name)).sort()
  const removedGlobals = [...restrictable].filter(name => !allowedSet.has(name)).sort()

  try {
    if (allowedGlobals.length === 0) tools.restrict({ deny: [...restrictable] })
    else tools.restrict({ allow: allowedGlobals })
  } catch {
    return { outcome: 'restricted', allowedGlobals, removedGlobals, allowFailed: true }
  }
  return { outcome: 'restricted', allowedGlobals, removedGlobals, allowFailed: false }
}

/**
 * Converge the root (lead) session's inherited tool layer to the lead allow-list.
 * Same shape as the role path: an allow-list over `restrictableNames`, scoped
 * rows untouched, and a missing view/restrict face fails open with `allowFailed`.
 */
export function restrictRootAgentTools(agent: RoleAgentLike | undefined): RoleToolSurfaceResult {
  return restrictRoleAgentTools(agent, ROOT_TOOL_ALLOW)
}

/** One convergence is recorded per session so tests and logs can assert what happened. */
export interface RoleToolSurfaceProbe extends RoleToolSurfaceResult {
  agentId: string | undefined
  presetId: string
}

const probes: RoleToolSurfaceProbe[] = []
const MAX_PROBES = 12
const handled = new Set<string>()
const installedRoots = new WeakSet<object>()

export function roleToolSurfaceProbes(): RoleToolSurfaceProbe[] {
  return probes.map(probe => ({
    ...probe,
    allowedGlobals: [...probe.allowedGlobals],
    removedGlobals: [...probe.removedGlobals],
  }))
}

/** Test-only: clears the readout and the per-session dedupe table. */
export function resetRoleToolSurfaceProbes(): void {
  probes.length = 0
  handled.clear()
}

export interface SurfaceContextLike extends GuardContextLike {
  on?: (...args: unknown[]) => unknown
  logger?: { warn?: (message: string) => void }
}

/** Root preset id, or a delegated role id. Both converge their inherited layer. */
type SurfacePresetId = DtiRolePresetId | typeof DTI_ROOT_PRESET_ID

function presetIdOf(ctx: SurfaceContextLike | undefined, agent: RoleAgentLike | undefined): SurfacePresetId | undefined {
  try {
    const claim = surfacePresetOf(ctx, agent) ?? roleClaimOf(ctx, agent)
    if (claim !== undefined && ROLE_SET.has(claim)) return claim as DtiRolePresetId
    if (claim === DTI_ROOT_PRESET_ID) return DTI_ROOT_PRESET_ID
  } catch {
    return undefined
  }
  return undefined
}

function converge(ctx: SurfaceContextLike, agent: RoleAgentLike | undefined, presetId: SurfacePresetId): void {
  const id = sessionIdOf(agent)
  if (id !== undefined && handled.has(id)) return
  const result = presetId === DTI_ROOT_PRESET_ID
    ? restrictRootAgentTools(agent)
    : restrictRoleAgentTools(agent, ROLE_TOOL_ALLOW[presetId])
  if (id !== undefined) handled.add(id)
  probes.push({ agentId: id, presetId, ...result })
  if (probes.length > MAX_PROBES) probes.shift()
  if (result.allowFailed) {
    ctx.logger?.warn?.(
      `dti-role-tool-surface: ${presetId === DTI_ROOT_PRESET_ID ? '主预设' : '角色 ' + presetId} 的全局工具白名单没装上（restrict/view 面不可用），该会话仍带完整工具面`,
    )
  }
}

/**
 * Install the role tool-surface policy once per application scope.
 *
 * Returns true when a listener set is installed, false when the host offers no
 * `on` or the same scope was already handled.
 */
export function registerRoleToolSurface(ctx: SurfaceContextLike | undefined): boolean {
  let events: unknown
  try {
    events = (ctx as { events?: unknown } | undefined)?.events
  } catch {
    events = undefined
  }
  const scope = installScopeOf(ctx, events)
  if (!scope || installedRoots.has(scope)) return false
  if (typeof ctx?.on !== 'function') return false
  installedRoots.add(scope)

  const install = (): (() => void) => {
    const seen = new Map<string, RoleAgentLike>()
    const onAny = ctx.on as unknown as (event: string, listener: (...args: unknown[]) => void) => unknown

    const stopCreated = onAny('agent/created', (...args: unknown[]) => {
      const payload = isObjectLike(args[0]) ? args[0] : undefined
      const agent = payload?.agent as RoleAgentLike | undefined
      const id = sessionIdOf(agent)
      if (id !== undefined && agent !== undefined) seen.set(id, agent)
      const presetId = presetIdOf(ctx, agent)
      if (presetId === undefined) return
      try {
        converge(ctx, agent, presetId)
      } catch (error) {
        ctx.logger?.warn?.(`dti-role-tool-surface: 创建期收敛异常：${error instanceof Error ? error.message : String(error)}`)
      }
    })

    // Manually opened role presets are selected after `agent/created`; this is
    // the only point where a switched session's role identity is known.
    const stopSelected = onAny('agent-preset/selected', (...args: unknown[]) => {
      const sessionId = typeof args[0] === 'string' ? args[0] : undefined
      const presetId = typeof args[1] === 'string' ? args[1] : undefined
      if (sessionId === undefined || presetId === undefined) return
      if (!ROLE_SET.has(presetId) && presetId !== DTI_ROOT_PRESET_ID) return
      try {
        const agents = ctx.get?.('agents') as { get?: (id: string) => RoleAgentLike | undefined } | undefined
        const agent = seen.get(sessionId) ?? agents?.get?.(sessionId)
        if (agent === undefined) return
        converge(ctx, agent, presetId as SurfacePresetId)
      } catch (error) {
        ctx.logger?.warn?.(`dti-role-tool-surface: preset 切换后收敛异常：${error instanceof Error ? error.message : String(error)}`)
      }
    })

    const stopDisposed = onAny('agent/disposed', (...args: unknown[]) => {
      const payload = isObjectLike(args[0]) ? args[0] : undefined
      const agent = payload?.agent as RoleAgentLike | undefined
      const id = sessionIdOf(agent)
      if (id === undefined) return
      handled.delete(id)
      seen.delete(id)
    })

    return () => {
      try { if (typeof stopCreated === 'function') stopCreated() } catch { /* ignore */ }
      try { if (typeof stopSelected === 'function') stopSelected() } catch { /* ignore */ }
      try { if (typeof stopDisposed === 'function') stopDisposed() } catch { /* ignore */ }
    }
  }

  if (typeof ctx.effect === 'function') {
    ctx.effect(() => {
      const dispose = install()
      return () => {
        try { dispose() } finally { installedRoots.delete(scope) }
      }
    }, 'dti-role-tool-surface')
    return true
  }
  install()
  return true
}
