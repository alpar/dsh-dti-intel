/**
 * Runtime type guards shared by the automation and page layers.
 *
 * These were duplicated in a dozen modules with two different meanings, so a
 * change to "what counts as a record" had to be repeated everywhere. Two names
 * are kept on purpose — they are not the same predicate:
 *
 * - `isRecord` excludes arrays: a JSON array is not a record even though
 *   `typeof` reports "object", and code that reads properties off it wants that.
 * - `isObjectLike` accepts arrays: it only answers "can this be read as an
 *   object at all", for callers that never index into it.
 *
 * Do not collapse one into the other: that is a behaviour change.
 */
/** A plain record: non-null object, not an array. */
export declare function isRecord(value: unknown): value is Record<string, unknown>;
/** A non-null object, arrays included. */
export declare function isObjectLike(value: unknown): value is Record<string, unknown>;
/** The message of a thrown value, or its string form when it has none. */
export declare function messageOf(error: unknown): string;
