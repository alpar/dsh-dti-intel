import type { PluginContext } from './types.js';
export interface WaitInboxLike {
    readonly nextTurn?: readonly unknown[];
    readonly nextStep?: readonly unknown[];
}
export interface WaitAgentLike {
    readonly session?: {
        readonly id?: string;
        readonly header?: {
            readonly parentSession?: string;
            readonly origin?: 'subagent';
        };
    };
    readonly inbox?: WaitInboxLike;
    readonly status?: 'idle' | 'running';
}
export interface WaitDescendantLike {
    readonly kind?: string;
    readonly id?: string;
    readonly label?: string;
    readonly activity?: string;
}
export interface WaitSubagentsLike {
    waitForTreeWork?(root: WaitAgentLike): Promise<boolean>;
    waitForChildren?(parent: WaitAgentLike): Promise<boolean>;
    listDescendants?(rootSessionId: string, signal?: AbortSignal): Promise<readonly WaitDescendantLike[]>;
}
interface AgentsLike {
    get?(id: string): {
        readonly status?: 'idle' | 'running';
    } | undefined;
}
interface EventContextLike {
    on?(event: string, listener: (...args: unknown[]) => void): unknown;
}
export type WaitForAgentsStatus = 'all_settled' | 'message' | 'user_input' | 'timeout';
export interface WaitForAgentsReceipt {
    readonly status: WaitForAgentsStatus;
    readonly waited_ms: number;
    readonly pending_messages: number;
    readonly running: Array<{
        readonly id: string;
        readonly label?: string;
    }>;
    readonly hint: string;
}
export interface WaitForAgentsOptions {
    /** Bounded slice; the model cannot extend it. */
    readonly waitSliceMs?: number;
    readonly now?: () => number;
}
export interface WaitForAgentsDeps extends WaitForAgentsOptions {
    subagents: () => WaitSubagentsLike | undefined;
    events?: EventContextLike;
    agents?: () => AgentsLike | undefined;
}
export declare const DEFAULT_WAIT_SLICE_MS = 90000;
export declare const MAX_WAIT_SLICE_MS = 180000;
/**
 * Pure tool definition factory. Tests build it with fake services; production
 * wires it through `registerWaitForAgentsTool`.
 */
export declare function waitForAgentsToolDefinition(deps: WaitForAgentsDeps): {
    name: string;
    description: string;
    parameters: {};
    output: {
        render: (_args: unknown, value: unknown) => Array<{
            type: string;
            text: string;
        }>;
        schema: {
            type: string;
            additionalProperties: boolean;
            properties: {
                status: {
                    type: string;
                    required: boolean;
                    enum: string[];
                };
                waited_ms: {
                    type: string;
                    required: boolean;
                };
                pending_messages: {
                    type: string;
                    required: boolean;
                };
                running: {
                    type: string;
                    required: boolean;
                    items: {
                        type: string;
                        additionalProperties: boolean;
                        properties: {
                            id: {
                                type: string;
                                required: boolean;
                            };
                            label: {
                                type: string;
                            };
                        };
                    };
                };
                hint: {
                    type: string;
                    required: boolean;
                };
            };
        };
    };
    execute(_args: Record<string, unknown>, rawExec: unknown): Promise<WaitForAgentsReceipt>;
};
/**
 * Register the root-only wait tool. Subagent presets never mount this module;
 * the tool still rejects a delegated caller at call time as a second fence.
 */
export declare function registerWaitForAgentsTool(ctx: PluginContext, options?: WaitForAgentsOptions): void;
export {};
