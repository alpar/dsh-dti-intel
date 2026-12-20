import type { AgentLike } from './session-runner-support.js';
interface SessionTreeContext {
    get?: (name: string) => unknown;
    logger?: {
        info?: (message: string) => unknown;
    };
}
/** Stop a session and drain its descendants so late child results cannot wake the tree. */
export declare function stopSessionTree(ctx: SessionTreeContext, sessionId: string, knownAgent?: AgentLike, reason?: string): Promise<boolean>;
export {};
