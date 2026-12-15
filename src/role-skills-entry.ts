/**
 * Preset entry for the role-scoped skill provider.
 *
 * Mounted once per role preset with `config.role`, the way CapGen mounts
 * `capital-selected-skills` in each of its presets. Registration happens in
 * the preset's own scope at composition time, so it needs no `agent/created`
 * listener and cannot race the first prompt.
 */

import { createRoleSkillProvider, loadShippedSkills, ROLE_SKILLS, shippedSkillsRoot, type ShippedSkill } from './automation/roles/role-skills.js'

export const name = 'dti-role-skills'

/**
 * Read the registry only through an injected capability.
 *
 * Touching `ctx.skills` without declaring the dependency throws
 * `cannot get property "skills" without inject`, and because this row lives in
 * a role preset that failure aborts the whole preset — every role session then
 * fails to start. Declaring the inject makes Cordis mount this row only once
 * the registry exists (the group provides it a row earlier).
 */
export const inject = ['skills']

export interface RoleSkillsConfig {
  role?: unknown
}

interface SkillRegistryLike {
  registerProvider?: (create: (control: { signal: AbortSignal; invalidate: () => void }) => unknown) => unknown
}

interface EntryContext {
  skills?: SkillRegistryLike
  get?: (name: string) => unknown
  effect?: (fn: () => unknown, label?: string) => unknown
  logger?: { warn?: (message: string) => void }
}

let cache: ShippedSkill[] | undefined

function skills(ctx: EntryContext): ShippedSkill[] {
  if (cache === undefined) {
    cache = loadShippedSkills(shippedSkillsRoot())
    if (cache.length === 0) ctx.logger?.warn?.('dti-role-skills: 没有读到 DTi skill，角色目录将为空')
  }
  return cache
}

export function apply(ctx: EntryContext, config: RoleSkillsConfig = {}): void {
  // A failure here must never abort the preset: this row sits inside a role
  // preset, and a thrown apply() fails the whole composition, which stops every
  // session of that role. Worst acceptable outcome is "this role sees no skills".
  try {
    applyRoleSkills(ctx, config)
  } catch (error) {
    ctx.logger?.warn?.(`dti-role-skills: 注册异常，角色将退回宿主目录：${error instanceof Error ? error.message : String(error)}`)
  }
}

function applyRoleSkills(ctx: EntryContext, config: RoleSkillsConfig): void {
  const role = typeof config.role === 'string' ? config.role : ''
  if (role === '' || ROLE_SKILLS[role as keyof typeof ROLE_SKILLS] === undefined) {
    ctx.logger?.warn?.(`dti-role-skills: 未知角色 "${role}"，不注册任何 skill`)
    return
  }
  // `get()` is the inject-free accessor; the property is the fallback.
  const registry = (ctx.get?.('skills') ?? ctx.skills) as SkillRegistryLike | undefined
  const registerProvider = registry?.registerProvider
  if (typeof registerProvider !== 'function') {
    ctx.logger?.warn?.(`dti-role-skills: ${role} 没有 skill registry，跳过`)
    return
  }
  const register = (): (() => void) | undefined => {
    try {
      const dispose = registerProvider.call(registry, () => createRoleSkillProvider(role, skills(ctx), ctx.logger) as never)
      return typeof dispose === 'function' ? (dispose as () => void) : undefined
    } catch (error) {
      ctx.logger?.warn?.(`dti-role-skills: ${role} 注册失败：${error instanceof Error ? error.message : String(error)}`)
      return undefined
    }
  }
  if (typeof ctx.effect === 'function') {
    ctx.effect(() => register() ?? (() => {}), 'dti-role-skills')
    return
  }
  register()
}
