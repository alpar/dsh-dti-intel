/**
 * Error-text handling, in the one place that decides what a failure message may
 * carry across a boundary.
 *
 * Three surfaces handle failure text and they are NOT the same job, which is why
 * this module does not try to unify them into one function:
 *
 *  1. `sanitizeRunMessage` — text crossing the STORAGE boundary, into a run row
 *     that outlives the process. Redacts credentials, control bytes and host
 *     paths, then compacts and caps. Lives here.
 *  2. `digestLongMessage` — compaction only, no redaction. Used by (1) and
 *     re-exported here because it is part of the same concern.
 *  3. `errorResponse` in `plugin-page/errors.ts` — a thrown error turned into an
 *     HTTP body, rendered in the user's own browser on the same machine. It is
 *     deliberately NOT redacted and NOT routed through here: redacting it would
 *     hide the user's own mistyped path from the user, which is the opposite of
 *     helpful. A test pins that it stays unredacted.
 *
 * Order is semantics, not style: redact BEFORE compacting (see
 * `sanitizeRunMessage`). Compacting first would hand the digest already-split
 * lines, and `HOST_PATH_PATTERN` could miss a path that spans them.
 */
/** How much of a failure message is kept; CapGen keeps 2000, so long stack traces survive. */
export declare const MAX_ERROR_MESSAGE_CHARS = 2000;
/** Bodies longer than this are compacted instead of stored whole. */
export declare const ERROR_DIGEST_TRIGGER = 400;
/**
 * Compact a long failure body to its locating facts. A body with no explicit
 * error line keeps its opening lines so the source still shows.
 *
 * The digest opens with the first failure line itself: the runs page folds it
 * to a single line, so a summary header or a section label there would be the
 * only thing the reader sees. Counts and exit codes stay out for that reason —
 * the exit marker is a failure line already, and the row carries the code.
 */
export declare function digestLongMessage(text: string): string;
/**
 * Strip what must not persist: control bytes, credentials and host paths.
 *
 * Exposed separately from `sanitizeRunMessage` so a caller that only wants
 * redaction (and will do its own compaction, or none) is not forced to inherit
 * the digest. Redaction must run first whenever both happen.
 */
export declare function sanitizeForStorage(value: unknown, options?: {
    max?: number;
}): string;
/**
 * Error text crossing the storage boundary. Keep the readable cause, drop
 * credentials, control bytes and host paths. A short message tells the reader
 * nothing about what the run actually did, so the cap is generous.
 *
 * Redaction happens BEFORE compaction, on purpose: the digest may split a body
 * into lines, and a host path spanning a split would slip past the path pattern.
 */
export declare function sanitizeRunMessage(value: unknown): string;
/** The message of any thrown value, without redaction or truncation. */
export declare function errorMessageOf(value: unknown): string;
