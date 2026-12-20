import type { PluginContext } from '../tools/types.js';
import type { SourceGateway } from './source-gateway.js';
/** Caller role comes from the session preset, never from a tool argument. */
export declare function sourceGatewayRoleOf(ctx: PluginContext, exec: unknown): string | undefined;
/** Runs live under <workspace>/runs/<runId>; fall back to a shared adhoc id. */
export declare function sourceRunIdOf(exec: unknown): string;
export declare function registerSourceGatewayTools(ctx: PluginContext, gateway: SourceGateway): void;
