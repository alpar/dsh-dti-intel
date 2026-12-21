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
};
/**
 * Categories whose run is expected to leave a report behind. `monitor` covers
 * the tender/patent watch template, whose daily cadence must not hide a
 * missing report behind the cadence-derived `daily` check.
 */
export declare const ARTIFACT_CATEGORIES: readonly string[];
/**
 * A file with no non-whitespace content is a stub, not a report. Size alone is
 * the wrong test: a crashed turn can leave a header, and a legitimate short
 * report can be small. The probe reads only the head of the file.
 */
export declare const ARTIFACT_PROBE_BYTES = 4096;
export declare function inspectArtifact(workspaceRoot: string, startedAtMs: number, category: string): ArtifactVerdict;
