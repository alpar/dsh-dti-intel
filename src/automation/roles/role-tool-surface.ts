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
 * Failure posture: fail closed before the first model request. The `agent/pre-step`
 * waterfall rejects a DTI-preset step unless that session converged cleanly
 * (host `tools.restrict` + `view` present). A host without the restrict face is
 * refused instead of silently keeping the full inherited surface.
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

/** Read-only file access every role keeps; writes go through the host tools. The
 * host row is named `read_image` — the old camelCase spelling never matched a
 * visible tool, so the allow-list quietly kept no image reader at all. */
const READ_TOOLS = ['read', 'read_image'] as const
/** Full file capabilities of the lead (root); subagents never get bash or write/edit. */
const LEAD_FILE_TOOLS = ['bash', 'read', 'write', 'edit'] as const
/** Host-side run tools replacing subagent file writes and shell script calls. */
const RUN_TOOLS = ['dti_artifact_write', 'dti_script_run', 'dti_report_publish'] as const
const MESSAGING_TOOLS = ['send_message', 'skill'] as const
/** Retrieval capability is the Source Gateway trio. */
export const SOURCE_GATEWAY_TOOLS = ['dti_source_state', 'dti_source_call', 'dti_source_call_batch'] as const
/** Host web search (dsh-tool-web) is given directly to retrieval roles, not via the gateway. */
export const HOST_WEB_TOOLS = ['web_search'] as const
/** collector-cn also gets the host web_fetch tool (dsh-tool-web fetch:true on its preset). */
export const HOST_WEB_FETCH_TOOLS = ['web_fetch'] as const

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
  'dti-collector-cn': Object.freeze([...READ_TOOLS, ...RUN_TOOLS, ...MESSAGING_TOOLS, ...HOST_WEB_TOOLS, ...HOST_WEB_FETCH_TOOLS, ...SOURCE_GATEWAY_TOOLS]),
  'dti-collector-en': Object.freeze([...READ_TOOLS, ...RUN_TOOLS, ...MESSAGING_TOOLS, ...HOST_WEB_TOOLS, ...SOURCE_GATEWAY_TOOLS]),
  'dti-verifier': Object.freeze([
    ...READ_TOOLS,
    ...RUN_TOOLS,
    ...MESSAGING_TOOLS,
    ...HOST_WEB_TOOLS,
    ...SOURCE_GATEWAY_TOOLS,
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
  /** DSH 0.3.0-rc.4 removed view(); the public replacement is getAll(scope). */
  getAll?(scope?: unknown): readonly unknown[]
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
 * Legacy hosts with view() use an allow/deny intersection; DSH 0.3 uses
 * getAll(agent) and denies every visible name outside the allow-list. Any
 * missing/error face returns allowFailed and the pre-step gate rejects the step.
 */
export function restrictRoleAgentTools(
  agent: RoleAgentLike | undefined,
  allowTools: readonly string[],
  onRelease?: (release: () => void) => void,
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
  // DSH 0.3.0-rc.4 has no view(agent).restrictableNames; it exposes getAll(agent).
  // That list includes the role's own scoped rows, but restrict() only affects
  // inherited rows and deny accepts any name — so denying (visible - allow) is
  // correct and needs no guess about which names are inherited.
  let visibleNames: string[] | undefined
  if (restrictable === undefined && typeof tools.getAll === 'function') {
    try {
      const entries = tools.getAll(agent)
      if (Array.isArray(entries)) {
        visibleNames = entries
          .map(entry => (isObjectLike(entry) && typeof entry.name === 'string' ? entry.name : ''))
          .filter((name): name is string => name.length > 0)
        restrictable = new Set(visibleNames)
      }
    } catch {
      restrictable = undefined
    }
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
  // run_code cannot be named by restrict(); the root registry handles it.
  const removedGlobals = [...restrictable].filter(name => !allowedSet.has(name) && name !== 'run_code').sort()

  try {
    let release: unknown
    if (visibleNames !== undefined) {
      if (removedGlobals.length === 0) return { outcome: 'skipped', allowedGlobals, removedGlobals, allowFailed: false }
      release = tools.restrict({ deny: removedGlobals })
    } else if (allowedGlobals.length === 0) {
      release = tools.restrict({ deny: [...restrictable] })
    } else {
      release = tools.restrict({ allow: allowedGlobals })
    }
    if (typeof release === 'function') {
      try { onRelease?.(release as () => void) } catch { /* a listener error must not undo a good restriction */ }
    }
  } catch {
    return { outcome: 'restricted', allowedGlobals, removedGlobals, allowFailed: true }
  }
  return { outcome: 'restricted', allowedGlobals, removedGlobals, allowFailed: false }
}

/**
 * Converge the root (lead) session's inherited tool layer to the lead allow-list.
 * Same path as a role; a missing restrict/view/getAll face sets allowFailed so
 * the pre-step gate refuses the step instead of running with the full surface.
 */
export function restrictRootAgentTools(
  agent: RoleAgentLike | undefined,
  onRelease?: (release: () => void) => void,
): RoleToolSurfaceResult {
  return restrictRoleAgentTools(agent, ROOT_TOOL_ALLOW, onRelease)
}

/** One convergence is recorded per session so tests and logs can assert what happened. */
export interface RoleToolSurfaceProbe extends RoleToolSurfaceResult {
  agentId: string | undefined
  presetId: string
}

const probes: RoleToolSurfaceProbe[] = []
const MAX_PROBES = 12
const handled = new Set<string>()
/** Sessions whose inherited surface converged cleanly; the pre-step gate allows these only. */
const surfaceSafe = new Set<string>()
/** Exact disposers returned by tools.restrict, so a preset switch can lift the old filter. */
const surfaceReleases = new Map<string, () => void>()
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
  surfaceSafe.clear()
  surfaceReleases.clear()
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

function releaseSurface(id: string): void {
  const release = surfaceReleases.get(id)
  if (release !== undefined) {
    surfaceReleases.delete(id)
    try { release() } catch { /* best effort */ }
  }
  surfaceSafe.delete(id)
}

function converge(ctx: SurfaceContextLike, agent: RoleAgentLike | undefined, presetId: SurfacePresetId, force = false): void {
  const id = sessionIdOf(agent)
  if (force && id !== undefined) {
    releaseSurface(id)
    handled.delete(id)
  } else if (id !== undefined && handled.has(id)) return
  let release: (() => void) | undefined
  const onRelease = (fn: () => void): void => { release = fn }
  const result = presetId === DTI_ROOT_PRESET_ID
    ? restrictRootAgentTools(agent, onRelease)
    : restrictRoleAgentTools(agent, ROLE_TOOL_ALLOW[presetId], onRelease)
  if (id !== undefined) {
    handled.add(id)
    if (release !== undefined) surfaceReleases.set(id, release)
    if (!result.allowFailed && result.outcome !== 'unavailable') surfaceSafe.add(id)
    else surfaceSafe.delete(id)
  }
  probes.push({ agentId: id, presetId, ...result })
  if (probes.length > MAX_PROBES) probes.shift()
  if (result.allowFailed) {
    ctx.logger?.warn?.(
      `dti-role-tool-surface: ${presetId === DTI_ROOT_PRESET_ID ? '主预设' : '角色 ' + presetId} 的全局工具白名单没装上（restrict/view 面不可用），拒绝该会话的模型请求`,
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
      if (!ROLE_SET.has(presetId) && presetId !== DTI_ROOT_PRESET_ID) {
        // Switched away from a DTI preset: lift our filter and stop guarding this session.
        releaseSurface(sessionId)
        handled.delete(sessionId)
        seen.delete(sessionId)
        return
      }
      try {
        const agents = ctx.get?.('agents') as { get?: (id: string) => RoleAgentLike | undefined } | undefined
        const agent = seen.get(sessionId) ?? agents?.get?.(sessionId)
        if (agent === undefined) {
          releaseSurface(sessionId)
          handled.delete(sessionId)
          return
        }
        converge(ctx, agent, presetId as SurfacePresetId, true)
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
      releaseSurface(id)
      seen.delete(id)
    })

    // Request gate: a DTI-preset step may only proceed when its inherited surface
    // converged. The loop treats `{ kind: "reject" }` as `blocked` without a request.
    const stopPreStep = onAny('agent/pre-step', (payload: unknown, next: unknown) => {
      const agent = isObjectLike(payload) ? payload.agent as RoleAgentLike | undefined : undefined
      const presetId = presetIdOf(ctx, agent)
      if (presetId === undefined) return typeof next === 'function' ? (next as () => unknown)() : undefined
      const id = sessionIdOf(agent)
      if (id !== undefined && surfaceSafe.has(id)) return typeof next === 'function' ? (next as () => unknown)() : undefined
      ctx.logger?.warn?.(`dti-role-tool-surface: 拒绝 ${presetId} 的模型请求：工具白名单未收敛`)
      return Promise.resolve({ kind: 'reject' as const })
    })

    return () => {
      try { if (typeof stopCreated === 'function') stopCreated() } catch { /* ignore */ }
      try { if (typeof stopSelected === 'function') stopSelected() } catch { /* ignore */ }
      try { if (typeof stopDisposed === 'function') stopDisposed() } catch { /* ignore */ }
      try { if (typeof stopPreStep === 'function') stopPreStep() } catch { /* ignore */ }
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
