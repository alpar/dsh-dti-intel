/** Canonical scripts documented by `dti-toolchain` §3. */
export declare const CANONICAL_SCRIPTS: readonly ["verify_candidates.py", "build_analysis.py", "build_monitor_index.py", "lint_report.py", "scan_ai_flavor.py"];
export interface ScriptFingerprint {
    /** Script file name, e.g. `verify_candidates.py`. */
    script: string;
    /** Hex sha256 of the file content. */
    sha256: string;
    /** File size in bytes, for a cheap equality pre-check. */
    bytes: number;
}
export interface ScriptFingerprintSet {
    /** Per-script digests, sorted by script name. */
    scripts: ScriptFingerprint[];
    /** Digest over the sorted `script:sha256` pairs, or '' when none were readable. */
    digest: string;
}
/** Absolute `pipeline/` directory inside the installed package. */
export declare function packagedPipelineDir(): string;
/**
 * Compute fingerprints for the canonical scripts present in `dir`.
 * Missing scripts are skipped (the set then says less), never thrown: a run
 * must not fail because a diagnostic could not be read.
 */
export declare function scriptFingerprints(dir?: string): ScriptFingerprintSet;
/** Parse the first version token out of `Python 3.12.7` (or a bare version string). */
export declare function parsePythonVersion(output: string): string | undefined;
/**
 * Lowest Python the pipeline scripts support. They use `from __future__ import
 * annotations` plus builtin generics and no 3.8+ only syntax; a host below this
 * is recorded as `pythonTooOld` instead of failing the run, because the role
 * still gets a clear error from the script itself.
 */
export declare const MIN_PYTHON_VERSION = "3.8";
/** Compare two dotted versions; missing components count as zero. */
export declare function compareVersions(a: string, b: string): number;
/** True when the probed version meets the pipeline's minimum. */
export declare function pythonMeetsMinimum(version: string, minimum?: string): boolean;
/**
 * Runtime block for a run record: the script fingerprint set plus the Python
 * version the host would use. `DTI_PYTHON_VERSION` pins the value for tests or
 * managed environments; otherwise the interpreter is probed once, best-effort
 * (a missing python never fails the run, it just leaves the field absent).
 */
export declare function scriptRuntimeFacts(dir?: string): {
    scripts: ScriptFingerprintSet;
    python?: string;
    pythonTooOld?: boolean;
};
