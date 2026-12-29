/**
 * DTI role tool guard. Fail-open by identity, fail-closed on match.
 *
 * CapGen uses a 690-line policy layer tied to its own family-row tools. DTI
 * needs only the portable core: the subagent roles declared in the preset patch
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
 * by test/role-guard.test.mjs (both must list the same roles).
 */
import { isAbsolute, relative, resolve } from 'node:path'
import { hasAutomationSession } from '../runs/automation-sessions.js'
import { isObjectLike } from '../../shared/guards.js'

export const DTI_ROLE_PRESET_IDS = [
  'dti-collector-cn',
  'dti-collector-en',
  'dti-verifier',
  'dti-analyst',
  'dti-daily-writer',
  'dti-research-writer',
  'dti-painter',
] as const

export type DtiRolePresetId = (typeof DTI_ROLE_PRESET_IDS)[number]

/** The user-facing DTi preset; the only root that gets the lead tool surface. */
export const DTI_ROOT_PRESET_ID = 'dsh-dti-intel'

/** Tools welded by `tool-subagent-control` that a subagent must not use on peers. */
export const SIBLING_DENIED_TOOLS = ['interrupt_agent', 'list_agents'] as const
/** Filesystem write verbs a subagent must not call; it returns refs via messages. */
export const SUBAGENT_WRITE_DENIED_TOOLS = ['write', 'edit', 'apply_patch'] as const
/** Shell tools a subagent must not call at all: its artifacts go through host tools. */
export const SUBAGENT_SHELL_DENIED_TOOLS = ['bash', 'pwsh', 'run_code'] as const

/**
 * PTC program tool mounted by the host computer-use plugin into the calling
 * agent's own scope. `tools.restrict()` never filters it (the same reason
 * `run_code` is exempted from the allow-list), so only the execution guard can
 * deny it. It runs arbitrary Node with workspace filesystem access, which let
 * verifier/analyst re-read plugin source and historical runs step after step.
 */
export const SUBAGENT_PTC_DENIED_TOOLS = ['cua_run_code'] as const
/** Roles whose job is bounded to the current run's artifacts: no PTC program tool. */
export const SCRIPT_ONLY_ROLES: readonly DtiRolePresetId[] = ['dti-verifier', 'dti-analyst'] as const
/** Roles that may only read inside the session workspace (no plugin source or old runs). */
export const WORKSPACE_READ_ROLES: readonly DtiRolePresetId[] = ['dti-verifier', 'dti-analyst'] as const
const WORKSPACE_READ_TOOLS = ['read', 'read_image'] as const

/** Tools an unattended run may not call at all: nobody is there to answer. */
export const UNATTENDED_BLOCKED_TOOLS = ['ask_user_question'] as const
/** Shell-family tools whose escalation arguments are refused unattended. */
export const UNATTENDED_SHELL_TOOLS = ['bash', 'pwsh', 'run_code'] as const

const ROLE_SET: ReadonlySet<string> = new Set(DTI_ROLE_PRESET_IDS)
const installedRoots = new WeakSet<object>()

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
  if (!isObjectLike(ctx)) return undefined
  try {
    const root = (ctx as { root?: unknown }).root
    if (isObjectLike(root)) return root
  } catch {
    // Cordis 4: `root` is a symbol key, not a readable property.
  }
  return isObjectLike(shared) ? shared : ctx
}

function presetClaim(ctx: GuardContextLike | undefined, agent: unknown): string | undefined {
  let presets: unknown
  try {
    presets = ctx?.get?.('agentPresets')
  } catch {
    return undefined
  }
  if (!isObjectLike(presets) || typeof presets.composedPreset !== 'function') return undefined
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
  if (!isObjectLike(subagents) || typeof subagents.namesOf !== 'function') return undefined
  let names: unknown
  try {
    names = (subagents as SubagentServiceLike).namesOf!(agent)
  } catch {
    return undefined
  }
  const self = isObjectLike(names) ? names.self : names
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

/**
 * Resolve either the root preset or a delegated role for tool-surface convergence.
 * Kept separate from `roleClaimOf` so the call-level role guard stays scoped to
 * delegated roles (the lead must keep its file/ask-user tools).
 */
export function surfacePresetOf(ctx: GuardContextLike | undefined, agent: unknown): string | undefined {
  const viaPreset = presetClaim(ctx, agent)
  if (viaPreset !== undefined && (ROLE_SET.has(viaPreset) || viaPreset === DTI_ROOT_PRESET_ID)) return viaPreset
  const viaActivation = activationClaim(ctx, agent)
  if (viaActivation !== undefined && ROLE_SET.has(viaActivation)) return viaActivation
  return undefined
}

/** Session id behind a tool call, when the host exposes one. */
function sessionIdOf(agent: unknown): string | undefined {
  const session = isObjectLike(agent) ? agent.session : undefined
  const id = isObjectLike(session) ? session.id : undefined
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
    const args = isObjectLike(execution?.arguments) ? execution.arguments : undefined
    if (args?.sandbox_permissions !== undefined || args?.justification !== undefined) {
      return '无人值守运行不能申请沙箱提权：请只读执行，缺文件或权限时如实说明。'
    }
  }
  return undefined
}

/** Session workspace root recorded on the agent's session header, when readable. */
function sessionWorkspaceOf(agent: unknown): string | undefined {
  const session = isObjectLike(agent) ? (agent as { session?: unknown }).session : undefined
  const header = isObjectLike(session) ? (session as { header?: unknown }).header : undefined
  const cwd = isObjectLike(header) ? (header as { cwd?: unknown }).cwd : undefined
  return typeof cwd === 'string' && cwd.length > 0 ? resolve(cwd) : undefined
}

/**
 * Script-only roles read only the current run's artifacts under runs/. Reading
 * plugin source or historical runs was what ballooned verifier/analyst step
 * counts; restricting the read tool keeps the boundary even when the model
 * ignores the persona. An unknown workspace or non-path argument fails open.
 */
function scriptRoleReadReasonFor(claim: string, name: string, execution: ToolExecutionLike): string | undefined {
  if (!(WORKSPACE_READ_ROLES as readonly string[]).includes(claim)) return undefined
  if (!(WORKSPACE_READ_TOOLS as readonly string[]).includes(name)) return undefined
  const args = isObjectLike(execution?.arguments) ? execution.arguments : undefined
  const raw = args?.file_path ?? args?.path
  if (typeof raw !== 'string' || raw.length === 0) return undefined
  const root = sessionWorkspaceOf(execution.agent)
  if (root === undefined) return undefined
  const target = isAbsolute(raw) ? resolve(raw) : resolve(root, raw)
  const rel = relative(root, target)
  const insideWorkspace = rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
  const insideRuns = insideWorkspace && (rel === 'runs' || rel.startsWith('runs/'))
  if (insideRuns) return undefined
  return `${name} 不对人设 ${claim} 开放本轮 run 产物之外的路径（${raw}）：只读 runs/<run_id>/ 下的候选、核验、分析与账本文件，`
    + '不要翻插件源码、历史 run 或 reports/；脚本用法读 dti-toolchain 技能。'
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
    if ((SUBAGENT_SHELL_DENIED_TOOLS as readonly string[]).includes(name)) {
      return `${name} 不对子 Agent ${claim} 开放：子 Agent 用 dti_script_run 跑规范脚本、`
        + '用 dti_artifact_write 写运行产物，再用 send_message 回传引用。'
    }
    if ((SUBAGENT_PTC_DENIED_TOOLS as readonly string[]).includes(name) && (SCRIPT_ONLY_ROLES as readonly string[]).includes(claim)) {
      return `${name} 不对人设 ${claim} 开放：本角色只跑规范脚本（dti_script_run）、用 dti_artifact_write 写本轮产物，`
        + '不写临时 Node 程序，也不翻插件源码或历史 run。'
    }
    const readDenial = scriptRoleReadReasonFor(claim, name, execution)
    if (readDenial !== undefined) return readDenial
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
  if (!isObjectLike(tools) || typeof tools.guard !== 'function') return false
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
