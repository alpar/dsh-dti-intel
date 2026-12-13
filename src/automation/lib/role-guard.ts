/**
 * DTI role tool guard. Fail-open by identity, fail-closed on match.
 *
 * CapGen uses a 690-line policy layer tied to its own family-row tools. DTI
 * needs only the portable core: six subagent roles declared in the preset patch
 * each mount `tool-subagent-control` (welding `interrupt_agent`/`list_agents`)
 * and `tool-fs` with write/edit. Persona says "subagent, no downstream, no report
 * writing" but that is a soft constraint. This guard makes the two dangerous
 * capabilities a hard boundary, matching CapGen's `roleSiblingGuardReasonFor`.
 *
 * Identity has two sources, resolved in order:
 *   1. `agentPresets.composedPreset(agent.ctx)` — the composed preset name.
 *   2. the runtime activation name from `ctx.subagents.namesOf(agent).self`.
 * If neither source can be read, the guard returns undefined (allow) so it
 * never breaks an unrecognized session.
 */

/**
 * DTI subagent role preset ids. Kept in sync with `src/index.ts#INTERNAL_ROLE_PRESET_IDS`
 * by test/role-guard.test.mjs (both must list the same six roles).
 */
import { hasAutomationSession } from './automation-sessions.js'

export const DTI_ROLE_PRESET_IDS = [
  'dti-collector-cn',
  'dti-collector-en',
  'dti-verifier',
  'dti-analyst',
  'dti-daily-writer',
  'dti-research-writer',
] as const

export type DtiRolePresetId = (typeof DTI_ROLE_PRESET_IDS)[number]

/** Tools welded by `tool-subagent-control` that a subagent must not use on peers. */
export const SIBLING_DENIED_TOOLS = ['interrupt_agent', 'list_agents'] as const
/** Filesystem write verbs a subagent report role must not call; it returns JSON via messages. */
export const SUBAGENT_WRITE_DENIED_TOOLS = ['write', 'edit'] as const

/** Tools an unattended run may not call at all: nobody is there to answer. */
export const UNATTENDED_BLOCKED_TOOLS = ['ask_user_question'] as const
/** Shell-family tools whose escalation arguments are refused unattended. */
export const UNATTENDED_SHELL_TOOLS = ['bash', 'pwsh', 'run_code'] as const

const ROLE_SET: ReadonlySet<string> = new Set(DTI_ROLE_PRESET_IDS)
const installedRoots = new WeakSet<object>()

interface RecordLike {
  [key: string]: unknown
}

interface AgentLike {
  ctx?: unknown
}

export interface ToolExecutionLike {
  name?: unknown
  agent?: unknown
  /** Tool arguments, used to spot a sandbox-escalation request. */
  arguments?: unknown
}

type GuardReason = (execution: ToolExecutionLike) => string | undefined

interface PresetServiceLike {
  composedPreset?: (ctx: unknown) => unknown
}

interface SubagentServiceLike {
  namesOf?: (agent: unknown) => unknown
}

interface ToolGuardServiceLike {
  guard?: (reason: GuardReason) => unknown
}

export interface GuardContextLike {
  root?: unknown
  get?: (name: string) => unknown
  tools?: unknown
  effect?: (fn: () => unknown, label?: string) => unknown
}

function isRecord(value: unknown): value is RecordLike {
  return typeof value === 'object' && value !== null
}

/**
 * Shared key for the "install once per application" registrations.
 *
 * Cordis 3 exposed `ctx.root` as a plain accessor; Cordis 4 (DSH 0.3) moved the
 * root context to the `Context.root` symbol. On the newer host a plain property
 * read goes through the context proxy and throws
 * `cannot get property "root" without inject`, which aborted the whole plugin
 * apply. Read it defensively and fall back to a service object that every mount
 * of this package shares, so the once-per-application intent survives either
 * shape.
 */
export function installScopeOf(ctx: unknown, shared?: unknown): object | undefined {
  if (!isRecord(ctx)) return undefined
  try {
    const root = (ctx as { root?: unknown }).root
    if (isRecord(root)) return root
  } catch {
    // Cordis 4: `root` is a symbol key, not a readable property.
  }
  return isRecord(shared) ? shared : ctx
}

function presetClaim(ctx: GuardContextLike | undefined, agent: unknown): string | undefined {
  let presets: unknown
  try {
    presets = ctx?.get?.('agentPresets')
  } catch {
    return undefined
  }
  if (!isRecord(presets) || typeof presets.composedPreset !== 'function') return undefined
  try {
    const claim = (presets as PresetServiceLike).composedPreset!((agent as AgentLike | undefined)?.ctx)
    return typeof claim === 'string' ? claim : undefined
  } catch {
    return undefined
  }
}

/** Last path segment of a model-facing agent address (`lead/<role>` -> `<role>`). */
function addressSegment(address: unknown): string | undefined {
  if (typeof address !== 'string' || address.length === 0) return undefined
  const slash = address.lastIndexOf('/')
  return slash === -1 ? address : address.slice(slash + 1)
}

/**
 * Runtime activation name of a subagent, from `ctx.subagents.namesOf(agent).self`.
 * Guarded: a missing service, a non-agent, or a throwing lookup yields undefined
 * so the guard fails open rather than crashing a session.
 */
function activationClaim(ctx: GuardContextLike | undefined, agent: unknown): string | undefined {
  let subagents: unknown
  try {
    subagents = ctx?.get?.('subagents')
  } catch {
    return undefined
  }
  if (!isRecord(subagents) || typeof subagents.namesOf !== 'function') return undefined
  let names: unknown
  try {
    names = (subagents as SubagentServiceLike).namesOf!(agent)
  } catch {
    return undefined
  }
  const self = isRecord(names) ? names.self : names
  return addressSegment(self)
}

/**
 * Resolve the subagent role claim from either identity source; only a known role wins.
 * Exported so the create-time tool-surface policy reuses exactly one identity
 * resolver — two resolvers would drift and converge different sessions.
 */
export function roleClaimOf(ctx: GuardContextLike | undefined, agent: unknown): string | undefined {
  const viaPreset = presetClaim(ctx, agent)
  if (viaPreset !== undefined && ROLE_SET.has(viaPreset)) return viaPreset
  const viaActivation = activationClaim(ctx, agent)
  if (viaActivation !== undefined && ROLE_SET.has(viaActivation)) return viaActivation
  return undefined
}

/** Session id behind a tool call, when the host exposes one. */
function sessionIdOf(agent: unknown): string | undefined {
  const session = isRecord(agent) ? agent.session : undefined
  const id = isRecord(session) ? session.id : undefined
  return typeof id === 'string' && id.length > 0 ? id : undefined
}

/**
 * Unattended policy, CapGen's `policy.js` trimmed to DTI's business.
 *
 * A scheduled run has no one to answer a question and no business escalating its
 * own sandbox: both would stall or over-reach silently. Writing files is NOT
 * blocked here — the lead writes the report — which is where this deliberately
 * departs from CapGen, whose reports are assembled by the service instead.
 */
export function unattendedGuardReasonFor(execution: ToolExecutionLike): string | undefined {
  const name = execution?.name
  if (typeof name !== 'string') return undefined
  if (!hasAutomationSession(sessionIdOf(execution?.agent))) return undefined
  if ((UNATTENDED_BLOCKED_TOOLS as readonly string[]).includes(name)) {
    return '无人值守运行不能向用户提问：请基于现有信息采用保守口径继续，'
      + '并在最终答复开头写明「需要用户确认」的缺口。'
  }
  if ((UNATTENDED_SHELL_TOOLS as readonly string[]).includes(name)) {
    const args = isRecord(execution?.arguments) ? execution.arguments : undefined
    if (args?.sandbox_permissions !== undefined || args?.justification !== undefined) {
      return '无人值守运行不能申请沙箱提权：请只读执行，缺文件或权限时如实说明。'
    }
  }
  return undefined
}

/** Pure decision function, exported for tests. Returns a denial string or undefined. */
export function roleGuardReasonFor(ctx: GuardContextLike | undefined): GuardReason {
  return (execution: ToolExecutionLike) => {
    const name = execution?.name
    if (typeof name !== 'string') return undefined
    // Unattended rules come first: they apply to every session of a run,
    // including the lead, which carries an ordinary preset.
    const unattended = unattendedGuardReasonFor(execution)
    if (unattended !== undefined) return unattended
    const claim = roleClaimOf(ctx, execution?.agent)
    if (claim === undefined) return undefined
    if ((SIBLING_DENIED_TOOLS as readonly string[]).includes(name)) {
      return `${name} 不对人设 ${claim} 开放：子 Agent 名单与打断兄弟会话归主 Agent；`
        + '按邻接表直接 send_message 回告主 Agent，不要自己换工具硬做。'
    }
    if ((SUBAGENT_WRITE_DENIED_TOOLS as readonly string[]).includes(name)) {
      return `${name} 不对子 Agent ${claim} 开放：本角色只产出结果并通过 send_message 回传，`
        + '不写工作区文件；报告由主会话统一落盘。'
    }
    return undefined
  }
}

/** Install the guard once per application scope. Uses ctx.effect for cleanup when available. */
export function registerRoleGuard(ctx: GuardContextLike | undefined): boolean {
  let tools: unknown
  try {
    tools = ctx?.get?.('tools') ?? ctx?.tools
  } catch {
    return false
  }
  const scope = installScopeOf(ctx, tools)
  if (!scope || installedRoots.has(scope)) return false
  if (!isRecord(tools) || typeof tools.guard !== 'function') return false
  const reason = roleGuardReasonFor(ctx)
  const install = (): (() => void) | undefined => {
    try {
      const dispose = (tools as ToolGuardServiceLike).guard!(execution => reason(execution as ToolExecutionLike))
      return typeof dispose === 'function' ? (dispose as () => void) : undefined
    } catch {
      return undefined
    }
  }
  installedRoots.add(scope)
  if (typeof ctx?.effect === 'function') {
    ctx.effect(() => {
      const dispose = install() ?? (() => {})
      return () => {
        try {
          dispose()
        } finally {
          installedRoots.delete(scope)
        }
      }
    }, 'dti-role-guard')
    return true
  }
  install()
  return true
}
