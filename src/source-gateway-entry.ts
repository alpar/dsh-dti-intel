/**
 * Preset entry for the Source Gateway tools (`dti_source_state`, `dti_source_call`,
 * `dti_source_call_batch`).
 *
 * The gateway trio is registered by dti-automation inside the lead preset's scope.
 * A preset does not inherit another preset's scoped rows, so a role that has the
 * tools on its allow-list (ROLE_TOOL_ALLOW) still saw none of them in its request
 * header. This entry mounts the same gateway in the retrieval roles' own scope,
 * over the same storageDomain tables the config page writes (`source_settings`).
 *
 * Mounted once per retrieval preset (collector-cn, collector-en, verifier), the
 * way run-tools is mounted per preset. Failures warn rather than aborting the
 * preset.
 */
import { openDomainAccess, type DomainTable } from './automation/storage/domain-access.js'
import { createSourceStore } from './automation/sources/source-store.js'
import { registerSourceGatewayForRuntime } from './automation/sources/register-source-gateway.js'
import type { PluginContext } from './automation/tools/types.js'

export const name = 'dti-source-gateway'
export const inject = ['tools', 'credentials', 'storageDomain']

export function apply(ctx: PluginContext): void {
  try {
    const domain = openDomainAccess(ctx as unknown as { get?: (name: string) => unknown })
    const store = createSourceStore({ table: name => domain.tableOrUndefined(name) as DomainTable | undefined })
    void (async () => {
      await domain.ready()
      try { await store.ensureSeeded() } catch { /* source seed is best-effort */ }
    })().catch(() => { /* the gateway answers role_unknown/state unavailable until the store opens */ })
    registerSourceGatewayForRuntime(store, ctx)
  } catch (error) {
    const warn = ctx.logger?.warn
    if (typeof warn === 'function') {
      warn.call(ctx.logger, `dti-source-gateway: 注册异常：${error instanceof Error ? error.message : String(error)}`)
    }
  }
}
