import type { AgentLike } from './session-runner-support.js';
interface SessionTreeContext {
    get?: (name: string) => unknown;
    logger?: {
        info?: (message: string) => unknown;
    };
}
/** Signals a drained tree, so callers can tell "still running" from "stopped". */
export interface StopTreeResult {
    /** A live Agent was found for this id. */
    found: boolean;
    /** Its `cancel` was actually delivered while it was running. */
    canceled: boolean;
    /** The Agent's lifecycle state when the request was read. */
    status: string;
}
/**
 * Stop a session and drain its descendants so late child results cannot wake the tree.
 *
 * `cancel` is not a request the Agent queues: the host itself only calls it when
 * `status === 'running'`, because an idle Agent has no turn to interrupt. Calling
 * it anyway returned without error, so this used to report a successful cancel
 * while the run carried on to `succeeded` — the worst possible answer, since the
 * user stops trusting the button and the run keeps spending tokens. The result
 * now says what actually happened instead of what was attempted.
 */
export declare function stopSessionTree(ctx: SessionTreeContext, sessionId: string, knownAgent?: AgentLike, reason?: string): Promise<StopTreeResult>;
export {};
