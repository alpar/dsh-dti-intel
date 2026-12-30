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
/** One report-publish call and the content the session log recorded for it. */
export interface PublishedReportCall {
    readonly callId: string;
    readonly name: string;
    readonly content: string;
    readonly at: string;
}
/**
 * The report-publish calls a finished session actually made, with the content
 * that was submitted.
 *
 * Used by the after-the-fact image audit: once the bad report has been
 * replaced, the file on disk is sound and the run record would never learn
 * that a truncated version had been published. The session log is the durable
 * evidence of what the tool was called with.
 *
 * Returns [] when the log cannot be read (no zstd, missing file): a repair
 * helper that cannot prove anything must stay silent.
 */
export declare function readPublishedReportCalls(sessionsRoot: string, sessionId: string): PublishedReportCall[];
/** What a session log proves about a continuation after the first turn ended. */
export interface AutoResumeEvidence {
    /**
     * The host auto-resumed the session, retried its failed turn, or the same
     * run's DTI task prompt was delivered again to the same session.
     */
    readonly resumed: boolean;
    /** The latest turn after the continuation ended `completed`. */
    readonly completed: boolean;
}
/**
 * Scan decoded session-log text for a continuation of a failed or interrupted turn.
 *
 * The host writes a user message with `source.kind: 'session-auto-resume'`
 * (and may also splice the same message into the inbox) when it continues a
 * turn that a restart interrupted. A failed turn can also be continued by the
 * host's `retry` message, or by re-delivering the same run's DTI task prompt
 * (for example via edit-and-resend) after the earlier turn ended unfinished.
 * "Resumed" needs more than the message: a turn must actually start or end
 * after it, otherwise a queued-but-never-run continuation would still be
 * labelled as resumed.
 */
export declare function scanAutoResume(text: string, runId?: string): AutoResumeEvidence;
/**
 * Read the host auto-resume evidence for one session, or undefined when its
 * log cannot be read. The decoded result is cached against `mtime + size` so a
 * runs list does not re-decompress every log on every request.
 */
export declare function readAutoResumeEvidence(sessionsRoot: string, sessionId: string, runId?: string): AutoResumeEvidence | undefined;
/** One turn's span inside a session log. */
export interface TurnSpan {
    startedAt: string;
    finishedAt: string;
}
/**
 * Scan decoded session-log text for turn boundaries.
 *
 * A `turn/start` opens a span and the matching `turn/end` closes it. An
 * unfinished turn is closed at the log's last event time so a crashed run
 * still shows how far it got instead of losing the whole bar.
 */
export declare function scanTurnSpans(text: string): TurnSpan[];
/** Find one session's durable log file under the sessions root, or undefined. */
export declare function findSessionLogFile(sessionsRoot: string, sessionId: string): string | undefined;
/**
 * Per-turn spans for one session, read from its durable log.
 *
 * Historical run records predate `roleMetrics.segments`; their session logs
 * still hold every turn boundary, so the runs page joins them at read time
 * instead of rewriting stored records. Cached against mtime + size so a page
 * load does not re-decompress the same log twice.
 */
export declare function readTurnSegmentsFromLog(sessionsRoot: string, sessionId: string): TurnSpan[];
