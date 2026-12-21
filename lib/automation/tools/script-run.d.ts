/** Scripts a subagent may invoke through the tool. */
export declare const ALLOWED_SCRIPTS: readonly ["verify_candidates", "build_analysis", "build_monitor_index", "lint_report", "scan_ai_flavor"];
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
    /**
     * One line handed to the child on stdin, then closed.
     *
     * The token channel: argv is visible in `ps` and a temp file survives crashes
     * and backups, so the secret is neither. The script reads it once and the
     * pipe is gone when the process exits.
     */
    readonly stdin?: string;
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
