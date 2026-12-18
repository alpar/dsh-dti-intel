import type { PluginContext } from './types.js';
/** Workspace root for the calling session (the host records it at creation). */
export declare function workspaceRootOf(exec: unknown): string;
/** Register the three host-only tools. Mounted only on the preset rows that need them. */
export declare function registerRunTools(ctx: PluginContext): void;
