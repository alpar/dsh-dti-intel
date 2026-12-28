import { type ReportImageProblem } from '../reports/report-images.js';
export type ArtifactVerdict = {
    kind: 'skipped';
    reason: 'not-a-report-category' | 'no-report-root';
} | {
    kind: 'ok';
    file: string;
} | {
    kind: 'missing';
} | {
    kind: 'empty';
    file: string;
} | {
    kind: 'invalid_images';
    file: string;
    problems: ReportImageProblem[];
    images: number;
} | {
    kind: 'name_mismatch';
    file: string;
    expected: string;
};
/**
 * Categories whose run is expected to leave a report behind. `monitor` covers
 * the tender/patent watch template, whose daily cadence must not hide a
 * missing report behind the cadence-derived `daily` check. `pictorial` is the
 * bedtime-story picture card: its images are the deliverable, so a run that
 * left a report with broken inline images is not a success either.
 */
export declare const ARTIFACT_CATEGORIES: readonly string[];
/**
 * A file with no non-whitespace content is a stub, not a report. Size alone is
 * the wrong test: a crashed turn can leave a header, and a legitimate short
 * report can be small. The probe reads only the head of the file.
 */
export declare const ARTIFACT_PROBE_BYTES = 4096;
export declare function inspectArtifact(workspaceRoot: string, startedAtMs: number, category: string, expectedOutput?: unknown): ArtifactVerdict;
/**
 * A task may declare its deliverable path (`reports/{{date}}-patent-monitor.md`).
 * The placeholders are per-run values; the fixed slug around them is the naming
 * convention the board's category inference keys on. Build a matcher from the
 * declared basename: each `{{…}}` hole accepts any dot-free segment, every
 * other character is literal. A declared path without placeholders is taken
 * literally, and an unusable declaration returns undefined so the guard stays
 * silent instead of guessing.
 */
export declare function expectedReportPattern(output: unknown): RegExp | undefined;
/** Message for a report whose inline images failed the audit. */
export declare function invalidImagesMessage(verdict: {
    file: string;
    problems: readonly ReportImageProblem[];
}): string;
