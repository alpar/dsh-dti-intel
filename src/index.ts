/**
 * Hide the six delegated roles from the new-session preset picker.
 *
 * The host registry keeps every declaration so a delegation row can resolve its
 * `agentPreset` pointer, and its roster export returns them all. There is no
 * `hidden` flag on the preset schema, so the roster method is wrapped here and
 * the internal ids are filtered out of the response. Verified against CapGen
 * (`lib/agents/preset-roster.js`), which does exactly this.
 *
 * The wrapper is installed through `ctx.effect` so it is removed when the plugin
 * unloads. Unknown result shapes pass through untouched, so a future host that
 * changes the roster contract degrades to "roles visible" rather than breaking.
 */

import { DTI_ROLE_PRESET_IDS, registerRoleGuard } from './automation/roles/role-guard.js'
import { registerRoleToolSurface } from './automation/roles/role-tool-surface.js'
import { isObjectLike } from './shared/guards.js'

/** Presets reachable only through the main preset's spawn tools. The list is
 *  single-sourced in role-guard.ts so the roster filter and the tool guard can
 *  never drift apart. */
export const INTERNAL_ROLE_PRESET_IDS: readonly string[] = DTI_ROLE_PRESET_IDS

const INTERNAL: ReadonlySet<string> = new Set(INTERNAL_ROLE_PRESET_IDS)

/** A future host may serve the roster straight from `list`; prefer the dedicated export. */
const ROSTER_METHODS = ['remoteExportList', 'list'] as const

type RecordLike = Record<string, unknown>

interface RosterServiceLike extends RecordLike {
  remoteExportList?: (...args: unknown[]) => unknown
  list?: (...args: unknown[]) => unknown
}

interface EffectContextLike {
  effect?: (fn: () => unknown, label?: string) => unknown
  inject?: (deps: string[], fn: (injected: unknown) => void) => unknown
}

function isInternalRow(row: unknown): boolean {
  return isObjectLike(row) && typeof row.id === 'string' && INTERNAL.has(row.id)
}

/** Drop internal rows without mutating the caller's array; unknown shapes pass through. */
export function filterPresetRoster(value: unknown): unknown {
  try {
    if (Array.isArray(value)) return value.filter(row => !isInternalRow(row))
    if (!isObjectLike(value) || !Array.isArray(value.presets)) return value
    return { ...value, presets: value.presets.filter(row => !isInternalRow(row)) }
  } catch {
    return value
  }
}

export function installPresetRosterFilter(service: unknown, ctx: EffectContextLike | undefined): boolean {
  if (!isObjectLike(service)) return false
  const method = ROSTER_METHODS.find(name => typeof (service as RosterServiceLike)[name] === 'function')
  if (method === undefined) return false
  const target = service as RosterServiceLike
  const original = target[method] as (...args: unknown[]) => unknown
  const previous = Object.getOwnPropertyDescriptor(service, method)
  const wrapper = (...args: unknown[]): unknown => {
    const result = original.apply(service, args)
    try {
      if (isObjectLike(result) && typeof result.then === 'function') {
        return (result as unknown as Promise<unknown>).then(value => filterPresetRoster(value))
      }
      return filterPresetRoster(result)
    } catch {
      return result
    }
  }
  const restore = (): void => {
    if (target[method] !== wrapper) return
    try {
      if (previous === undefined) delete target[method]
      else Object.defineProperty(service, method, previous)
    } catch {
      /* best-effort restore */
    }
  }
  try {
    Object.defineProperty(service, method, {
      configurable: true,
      enumerable: previous?.enumerable ?? false,
      writable: true,
      value: wrapper,
    })
  } catch {
    return false
  }
  if (typeof ctx?.effect === 'function') ctx.effect(() => restore, 'dti-preset-roster-filter')
  return true
}

export function registerPresetRosterFilter(ctx: EffectContextLike | undefined): void {
  if (typeof ctx?.inject !== 'function') return
  ctx.inject(['agentPresets'], injected => {
    if (!isObjectLike(injected)) return
    installPresetRosterFilter(injected.agentPresets, injected as EffectContextLike)
  })
}

export const name = 'dsh-dti-intel'

export function apply(ctx: EffectContextLike): void {
  registerPresetRosterFilter(ctx)
  // Turn the subagent-role "no siblings / no workspace writes" persona rule into a
  // hard boundary. Fail-open when identity is unknown, so the main session and
  // non-DTI presets are untouched.
  registerRoleGuard(ctx)
  // Cut each role's inherited tool surface down to what its duties need. This is
  // the create-time half of the same identity boundary: the guard above denies
  // individual calls, while this stops the schema of every host-global tool from
  // riding along in every request of every leaf role. Fail-open on a host without
  // `tools.restrict`.
  registerRoleToolSurface(ctx)
}
