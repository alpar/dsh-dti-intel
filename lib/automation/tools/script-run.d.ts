/** Scripts a subagent may invoke through the tool. */
export declare const ALLOWED_SCRIPTS: readonly ["verify_candidates", "build_analysis", "lint_report", "scan_ai_flavor", "collect_github"];
export type AllowedScript = (typeof ALLOWED_SCRIPTS)[number];
/** Scripts that write files as a side effect (must run inside a real run). */
export declare const WRITING_SCRIPTS: readonly AllowedScript[];
/** Per-script flags accepted from the model. Each flag is `--name` or `--name=value`; values must be plain. */
export declare const SCRIPT_FLAGS: Readonly<Record<AllowedScript, readonly string[]>>;
export interface ScriptRunInput {
    readonly workspaceRoot: string;
    readonly script: string;
    readonly args?: readonly string[];
    readonly timeoutMs?: number;
}
export interface ScriptRunResult {
    readonly ok: boolean;
    readonly script: string;
    readonly exitCode: number;
    readonly stdout: string;
    readonly stderr: string;
    readonly stdoutJson?: unknown;
    readonly artifacts: readonly string[];
}
/** Validate model arguments into `--flag value` / `--flag` argv tokens. */
export declare function scriptArgv(script: AllowedScript, raw: readonly string[] | undefined): string[];
/** Run one whitelisted script in the workspace. */
export declare function runScript(input: ScriptRunInput): Promise<ScriptRunResult>;
