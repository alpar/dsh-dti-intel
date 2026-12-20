import { asResolver, resolveSecret } from '../tools/collector-credentials.js';
import { createSourceGateway } from './source-gateway.js';
import { registerSourceGatewayTools } from './source-gateway-tools.js';
import { createSourceAdapters, hostWebSearchOf } from './adapters/index.js';
export function registerSourceGatewayForRuntime(store, ctx) {
    registerSourceGatewayTools(ctx, createSourceGateway({
        store,
        callAdapter: createSourceAdapters({
            getSecret: async (ref) => resolveSecret(asResolver(ctx.credentials), ref),
            hostSearch: hostWebSearchOf(ctx),
        }),
        hasCredential: async (refs) => {
            for (const ref of refs) {
                try {
                    const info = await ctx.credentials.describe(ref);
                    if (info !== undefined && info !== null && info.configured === true)
                        return true;
                }
                catch { /* unreadable credential = not configured */ }
            }
            return false;
        },
    }));
}
