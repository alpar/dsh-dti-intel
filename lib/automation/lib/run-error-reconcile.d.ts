import type { RunErrorEntry, SessionControllerLike } from './session-runner-support.js';
export declare function reconcileRecordedErrors(errors: RunErrorEntry[], workspacePath: string, mainSessionId: string, sinceMs: number, controller: SessionControllerLike | undefined): Promise<void>;
