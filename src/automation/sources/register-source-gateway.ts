/**
 * One-call wiring for the source gateway: adapter, credential probe, tools.
 * Keeps the automation entry (and its line-count guard) small.
 */
import type { PluginContext } from '../tools/types.js'
import { asResolver, resolveSecret } from '../tools/collector-credentials.js'
import { createSourceGateway } from './source-gateway.js'
import { registerSourceGatewayTools } from './source-gateway-tools.js'
import { createSourceAdapters, hostWebSearchOf } from './adapters/index.js'
import type { SourceStore } from './source-store.js'

export function registerSourceGatewayForRuntime(store: SourceStore, ctx: PluginContext): void {
  registerSourceGatewayTools(ctx, createSourceGateway({
    store,
    callAdapter: createSourceAdapters({
      getSecret: async (ref: string) => resolveSecret(asResolver(ctx.credentials), ref),
      hostSearch: hostWebSearchOf(ctx),
    }),
    hasCredential: async (refs: readonly string[]) => {
      for (const ref of refs) {
        try {
          const info = await ctx.credentials.describe(ref) as Record<string, unknown> | undefined
          if (info !== undefined && info !== null && info.configured === true) return true
        } catch { /* unreadable credential = not configured */ }
      }
      return false
    },
  }))
}
