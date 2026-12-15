/**
 * Failure-message digestion for run records.
 *
 * A tool result can be megabytes: a bash probe prints thousands of progress
 * lines, a `cat` prints a whole JSON report. Cutting such a body at a fixed
 * prefix kept the noisy start and dropped the cause, which sat at the end. This
 * module compacts a long body to what locates the failure: the exit code, the
 * lines that name the error, and — for a crash — the tail that prints the cause.
 */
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
