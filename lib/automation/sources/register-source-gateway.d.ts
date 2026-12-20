/**
 * One-call wiring for the source gateway: adapter, credential probe, tools.
 * Keeps the automation entry (and its line-count guard) small.
 */
import type { PluginContext } from '../tools/types.js';
import type { SourceStore } from './source-store.js';
export declare function registerSourceGatewayForRuntime(store: SourceStore, ctx: PluginContext): void;
