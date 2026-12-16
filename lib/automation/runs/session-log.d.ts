/** Turn-end reason, the same shape the live path maps with `outcomeOf`. */
export interface TurnEndProof {
    kind?: string;
    timeout?: boolean;
}
/**
 * The host's session log directory.
 *
 * Resolved from the DSH home directly rather than by walking up from a data
 * root: that inversion assumed one fixed directory depth, so any layout change
 * silently pointed the reader at a directory that does not exist and every
 * recovery fell back to "cannot prove".
 * @param env - environment to read `DSH_HOME` from.
 * @returns the sessions directory, or '' when no home can be determined.
 */
export declare function sessionsRootFor(env?: Record<string, string | undefined>): string;
/**
 * Last `turn/end` reason for one session, or undefined when it cannot be read.
 *
 * Never throws: a recovery helper that fails must leave the run "unknown", not
 * break startup.
 */
export declare function readLastTurnEndFromLog(sessionsRoot: string, sessionId: string): TurnEndProof | undefined;
