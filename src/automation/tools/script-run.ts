/**
 * Host-side runner for DTi's canonical Python scripts.
 *
 * Subagents no longer hold bash, so they call this tool instead. Only scripts
 * on the whitelist are runnable, arguments are validated against a per-script
 * allow-list, and the process runs in the calling session's workspace so
 * relative paths stay inside it. The tool never accepts a shell command.
 */
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { invalidInput } from '../errors.js'
import { packagedPipelineDir } from '../runs/script-fingerprint.js'
import { readArtifact } from './artifact-read.js'

/**
 * Run the interpreter with an optional one-line stdin payload.
 *
 * `execFile` cannot write to stdin, and the token channel must not be argv or a
 * file, so this keeps the same timeout/exit-code contract on top of `spawn`.
 */
function runChild(
  file: string,
  argv: readonly string[],
  options: { cwd: string; timeout: number; env: NodeJS.ProcessEnv; stdin?: string },
): Promise<{ stdout: string; stderr: string; exitCode: number; timedOut: boolean }> {
  return new Promise((resolve, reject) => {
    const child = spawn('python3', [file, ...argv], {
      cwd: options.cwd,
      env: options.env,
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    let timedOut = false
    const cap = 16 * 1024 * 1024
    const timer = setTimeout(() => {
      timedOut = true
      child.kill('SIGTERM')
    }, options.timeout)
    child.stdout.on('data', chunk => { if (stdout.length < cap) stdout += String(chunk) })
    child.stderr.on('data', chunk => { if (stderr.length < cap) stderr += String(chunk) })
    child.on('error', error => { clearTimeout(timer); reject(error) })
    child.on('close', code => {
      clearTimeout(timer)
      resolve({ stdout, stderr, exitCode: typeof code === 'number' ? code : 1, timedOut })
    })
    // stdin carries the secret when there is one; closing it immediately tells the
    // script there is nothing to read, so a token-less run never blocks.
    if (options.stdin !== undefined && options.stdin !== '') child.stdin.end(options.stdin + '\n')
    else child.stdin.end()
  })
}

/** Scripts a subagent may invoke through the tool. */
export const ALLOWED_SCRIPTS = [
  'verify_candidates', 'build_analysis', 'build_monitor_index', 'lint_report', 'scan_ai_flavor',
] as const
export type AllowedScript = (typeof ALLOWED_SCRIPTS)[number]

/** Scripts that write files as a side effect (must run inside a real run). */
export const WRITING_SCRIPTS: readonly AllowedScript[] = ['verify_candidates', 'build_analysis', 'build_monitor_index']

/** Per-script flags accepted from the model. Each flag is `--name` or `--name=value`; values must be plain. */
export const SCRIPT_FLAGS: Readonly<Record<AllowedScript, readonly string[]>> = Object.freeze({
  verify_candidates: ['run-dir', 'candidates', 'dedup-db', 'reports-dir', 'window-days', 'today', 'out', 'aliases', 'decisions'],
  build_analysis: ['verified', 'out', 'limit'],
  build_monitor_index: ['run-dir', 'verified', 'candidates', 'out', 'md-out', 'today'],
  lint_report: ['report', 'kind', 'bounds', 'json', 'dump-contract'],
  scan_ai_flavor: ['report', 'text', 'lang', 'threshold', 'strict', 'json'],
})

export interface ScriptRunInput {
  readonly workspaceRoot: string
  readonly script: string
  readonly args?: readonly string[]
  readonly timeoutMs?: number
  /**
   * One line handed to the child on stdin, then closed.
   *
   * The token channel: argv is visible in `ps` and a temp file survives crashes
   * and backups, so the secret is neither. The script reads it once and the
   * pipe is gone when the process exits.
   */
  readonly stdin?: string
}

export interface ScriptRunResult {
  readonly ok: boolean
  readonly script: string
  readonly exitCode: number
  readonly stdout: string
  readonly stderr: string
  readonly stdoutJson?: unknown
  readonly artifacts: readonly string[]
}

const DEFAULT_TIMEOUT_MS = 120_000
const MAX_ARGS = 24
const MAX_ARG_CHARS = 2_048

/** Reject anything that is not a plain flag value. */
function assertSafeArg(value: string): void {
  if (value.length === 0 || value.length > MAX_ARG_CHARS) {
    throw invalidInput('script_args_invalid: argument is empty or too long', { code: 'script_args_invalid' })
  }
  if (/[\u0000\n\r]/.test(value)) {
    throw invalidInput('script_args_invalid: argument contains control characters', { code: 'script_args_invalid' })
  }
}

/** Validate model arguments into `--flag value` / `--flag` argv tokens. */
export function scriptArgv(script: AllowedScript, raw: readonly string[] | undefined): string[] {
  const flags = SCRIPT_FLAGS[script]
  const list = Array.isArray(raw) ? raw : []
  if (list.length > MAX_ARGS) {
    throw invalidInput('script_args_invalid: too many arguments', { code: 'script_args_invalid' })
  }
  const argv: string[] = []
  let consumed = 0
  for (let i = 0; i < list.length; i += 1) {
    const token = String(list[i] ?? '')
    if (typeof token !== 'string' || !token.startsWith('--')) {
      throw invalidInput('script_args_invalid: every argument must be a --flag or --flag=value', { code: 'script_args_invalid' })
    }
    assertSafeArg(token)
    let name: string
    let inline: string | undefined
    const eq = token.indexOf('=')
    if (eq >= 0) {
      name = token.slice(2, eq)
      inline = token.slice(eq + 1)
      if (!flags.includes(name)) {
        throw invalidInput(`script_args_invalid: --${name} is not allowed for ${script}`, { code: 'script_args_invalid' })
      }
      assertSafeArg(inline)
      argv.push('--' + name, inline)
      consumed += 1
      continue
    }
    name = token.slice(2)
    if (!flags.includes(name)) {
      throw invalidInput(`script_args_invalid: --${name} is not allowed for ${script}`, { code: 'script_args_invalid' })
    }
    argv.push('--' + name)
    const next = list[i + 1]
    if (typeof next === 'string' && !next.startsWith('--')) {
      assertSafeArg(next)
      argv.push(next)
      i += 1
    }
    consumed += 1
  }
  if (consumed === 0) {
    throw invalidInput('script_args_invalid: at least one argument is required', { code: 'script_args_invalid' })
  }
  return argv
}

/** Extract the script's JSON result line (last line starting with `{`). */
function jsonOf(stdout: string): unknown {
  const lines = stdout.trim().split('\n').reverse()
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('{')) continue
    try { return JSON.parse(trimmed) } catch { /* keep scanning */ }
  }
  return undefined
}

/** Files a writing script is expected to have produced (relative to the workspace). */
function expectedArtifacts(script: AllowedScript, args: readonly string[]): string[] {
  const find = (flag: string): string | undefined => {
    for (let i = 0; i < args.length; i += 1) {
      if (args[i] === '--' + flag) return args[i + 1]
      if (typeof args[i] === 'string' && args[i].startsWith('--' + flag + '=')) return args[i].slice(flag.length + 3)
    }
    return undefined
  }
  if (script === 'verify_candidates') {
    const out = find('out') || (find('run-dir') ? join(find('run-dir') as string, 'verified_items.json') : undefined)
    return out ? [out, join(dirname(out), 'verification_report.md')] : []
  }
  if (script === 'build_analysis') {
    const out = find('out')
    return out ? [out] : []
  }
  if (script === 'build_monitor_index') {
    const out = find('out') || (find('run-dir') ? join(find('run-dir') as string, 'monitor_index.json') : undefined)
    return out ? [out, find('md-out') || out.replace(/\.json$/, '.md')] : []
  }
  return []
}

/** Run one whitelisted script in the workspace. */
export async function runScript(input: ScriptRunInput): Promise<ScriptRunResult> {
  const script = String(input.script) as AllowedScript
  if (!ALLOWED_SCRIPTS.includes(script)) {
    throw invalidInput(`script_not_allowed: ${input.script}`, { code: 'script_not_allowed', script: input.script })
  }
  const root = String(input.workspaceRoot ?? '')
  if (root.trim().length === 0) {
    throw invalidInput('artifact_path_invalid: workspace root is unavailable', { code: 'artifact_path_invalid' })
  }
  const file = join(packagedPipelineDir(), script + '.py')
  if (!existsSync(file)) {
    throw invalidInput(`script_unavailable: ${script}.py is not packaged`, { code: 'script_unavailable', script })
  }
  const argv = scriptArgv(script, input.args)
  const timeout = Math.max(5_000, Math.min(600_000, Number(input.timeoutMs) || DEFAULT_TIMEOUT_MS))
  let stdout = ''
  let stderr = ''
  let exitCode = 0
  try {
    const result = await runChild(file, argv, {
      cwd: root,
      timeout,
      env: { ...process.env, PYTHONUNBUFFERED: '1' },
      ...(input.stdin === undefined ? {} : { stdin: input.stdin }),
    })
    stdout = result.stdout
    stderr = result.stderr
    exitCode = result.exitCode
    if (result.timedOut) {
      throw invalidInput(`script_timeout: ${script} exceeded ${timeout}ms`, { code: 'script_timeout', script })
    }
  } catch (error) {
    if (error instanceof Error && /script_timeout/.test(error.message)) throw error
    const e = error as { message?: unknown }
    stderr = String(e.message ?? error)
    exitCode = 1
  }
  const artifacts: string[] = []
  for (const rel of expectedArtifacts(script, argv)) {
    try {
      const ref = readArtifact(root, rel)
      artifacts.push(ref.path)
    } catch { /* missing artifact is reported by stdout/stderr, not thrown */ }
  }
  return {
    ok: exitCode === 0,
    script,
    exitCode,
    stdout,
    stderr,
    ...(jsonOf(stdout) === undefined ? {} : { stdoutJson: jsonOf(stdout) }),
    artifacts,
  }
}
