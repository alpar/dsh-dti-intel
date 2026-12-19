#!/usr/bin/env node
/**
 * Prepare an isolated DSH_HOME for the dti-release-qa subagent.
 *
 * The QA gate must exercise a real model without touching the user's real
 * profile or storage. Preparing that environment by hand used to cost a lot
 * of QA wall time and one real regression: the copied profile's
 * `agent-default-model` pointed at `workbuddy/deepseek-v4.1-flash`, which the
 * magpie provider's model list does not contain, so every run failed with
 * `UNKNOWN_MODEL` before any test began.
 *
 * This script builds the copy once, pins the isolated model to the known-good
 * `provider: magpie / model: auto/deepseek-v4.1-flash`, copies the credentials
 * file read-only (0600, never printed), and probes the gateway so the QA agent
 * knows the model route works before it starts the host.
 *
 * Usage:
 *   node scripts/qa-env.mjs prepare --id <id> [--source <dti-web profile dir>]
 *   node scripts/qa-env.mjs probe --home <isolated home> [--json]
 *   node scripts/qa-env.mjs clean --id <id>
 *
 * Outputs under /tmp/dti-release-qa-<id>/:
 *   home/   isolated DSH_HOME (profiles/qa-web + .credentials.yaml)
 *   work/   temp cwd for the QA host
 *   qa-env.json  facts for the QA report (paths, model pin, gateway probes)
 */
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
export const QA_MODEL = { provider: 'magpie', model: 'auto/deepseek-v4.1-flash' }
const HOME = homedir()
const SOURCE_PROFILE = join(HOME, '.dsh', 'profiles', 'dti-web')
const CREDENTIALS = join(HOME, '.dsh', '.credentials.yaml')
const GATEWAY = 'http://127.0.0.1:3425/v1'

function fail(message, hint) {
  process.stderr.write(`qa-env: ${message}\n`)
  if (hint) process.stderr.write(`next: ${hint}\n`)
  process.exit(1)
}

/** Paths for one QA run id. */
export function qaPaths(id) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,64}$/.test(String(id ?? ''))) {
    throw new Error('invalid --id (letters, digits, . _ - only)')
  }
  const base = join('/tmp', 'dti-release-qa-' + id)
  const home = join(base, 'home')
  return { base, home, work: join(base, 'work'), profile: join(home, 'profiles', 'qa-web'), facts: join(base, 'qa-env.json') }
}

/**
 * Extract one top-level patch entry (a `- id: <name>` block) from YAML text.
 * Text-based so this script needs no YAML dependency; the source is the
 * user's generated cordis.patch.yml with stable two-space indentation.
 */
export function sliceEntry(yaml, entryId) {
  const lines = yaml.split('\n')
  const start = lines.findIndex(line => new RegExp('^- id: ' + entryId + '(?:\\s|$)').test(line))
  if (start < 0) return undefined
  let end = lines.length
  for (let i = start + 1; i < lines.length; i += 1) {
    if (/^- /.test(lines[i])) { end = i; break }
  }
  return lines.slice(start, end).join('\n')
}

/** The minimal profile config the isolated QA host needs: model provider + pinned default model. */
export function isolatedProfileYaml(sourceYaml) {
  const llm = sliceEntry(sourceYaml, 'llm-pi-ai')
  if (llm === undefined) return undefined
  // Keep the provider catalog as-is; it already lists auto/deepseek-v4.1-flash.
  return [
    llm,
    '- id: agent-default-model',
    '  config:',
    '    provider: ' + QA_MODEL.provider,
    '    model: "' + QA_MODEL.model + '"',
    '',
  ].join('\n')
}

function run(command, args) {
  return execFileSync(command, args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
}

/** Build the isolated home. Idempotent for the same id: resets that home first. */
export function prepare(id, sourceProfile = SOURCE_PROFILE, sourceHome = HOME) {
  const p = qaPaths(id)
  rmSync(p.base, { recursive: true, force: true })
  mkdirSync(p.profile, { recursive: true, mode: 0o700 })
  mkdirSync(p.work, { recursive: true })
  mkdirSync(p.home, { recursive: true })
  run('chmod', ['700', p.home])

  const sourceYaml = readFileSync(join(sourceProfile, 'cordis.patch.yml'), 'utf8')
  const isolated = isolatedProfileYaml(sourceYaml)
  if (isolated === undefined) fail('source profile has no llm-pi-ai entry: ' + sourceProfile)
  if (!isolated.includes('id: auto/deepseek-v4.1-flash')) {
    fail('provider catalog does not list auto/deepseek-v4.1-flash; cannot pin isolated default model',
      'add the model to the source profile or pass a profile that lists it')
  }
  writeFileSync(join(p.profile, 'cordis.patch.yml'), isolated, { mode: 0o600 })
  writeFileSync(join(p.profile, 'package.json'), JSON.stringify({
    name: 'dsh-profile-qa-web',
    private: true,
    dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', '@alpar/dsh-dti-intel'] } },
  }, null, 2) + '\n')
  const sourceModules = join(sourceProfile, 'node_modules')
  if (existsSync(sourceModules)) {
    try { run('ln', ['-s', sourceModules, join(p.profile, 'node_modules')]) } catch { /* optional */ }
  }
  const sourceCredentials = join(sourceHome, '.dsh', '.credentials.yaml')
  copyFileSync(sourceCredentials, join(p.home, '.credentials.yaml'))
  run('chmod', ['600', join(p.home, '.credentials.yaml')])

  // HOME must be isolated too. DSH_HOME alone is not enough: the DTi preset's
  // `legacyTaskFile` / `workspaceMigrationFrom/To` defaults evaluate
  // `os.homedir()`, so without an isolated HOME the host imports the user's
  // real ~/.dsh old task table into the QA domain and the scheduler
  // backfills its builtin tasks (and writes into the real default workspace).
  // With HOME pinned to the isolated home, the default workspace and all
  // homedir-derived paths stay inside /tmp.
  const isolatedWorkspace = join(p.home, 'Documents', 'deepseek-harness', 'default-workspace')
  mkdirSync(isolatedWorkspace, { recursive: true })
  const facts = {
    id, model: QA_MODEL, sourceProfile,
    paths: { home: p.home, work: p.work, profile: p.profile, facts: p.facts, workspace: isolatedWorkspace },
    start: `HOME=${p.home} DSH_HOME=${p.home} dsh --profile qa-web --host 127.0.0.1 --port 51732 --no-open`,
    gateway: GATEWAY,
    isolation: 'HOME and DSH_HOME both point at the isolated home; do not start the host with DSH_HOME alone',
  }
  writeFileSync(p.facts, JSON.stringify(facts, null, 2) + '\n')
  return facts
}

/** Probe the gateway with the isolated credential (reads it, never prints it). */
export function probe(id, gateway = GATEWAY) {
  const p = qaPaths(id)
  const credFile = join(p.home, '.credentials.yaml')
  if (!existsSync(credFile)) fail('isolated credentials missing; run: node scripts/qa-env.mjs prepare --id ' + id)
  const cred = readFileSync(credFile, 'utf8')
  const match = /^ {2}MAGPIE_GATEWAY_KEY:\s*["']?([^"'\s]+)["']?\s*$/m.exec(cred)
  if (match === null) return { ok: false, reason: 'MAGPIE_GATEWAY_KEY not found in isolated credentials' }
  const key = match[1]
  const body = JSON.stringify({ model: QA_MODEL.model, messages: [{ role: 'user', content: 'hi' }] })
  try {
    const out = execFileSync('curl', ['-sS', '--max-time', '60', gateway + '/chat/completions',
      '-H', 'Authorization: Bearer ' + key, '-H', 'Content-Type: application/json',
      '--data-binary', body, '-w', '\n%{http_code}'], { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 })
    const at = out.lastIndexOf('\n')
    const http = Number(out.slice(at + 1).trim())
    let parsed
    try { parsed = JSON.parse(out.slice(0, at)) } catch { parsed = undefined }
    return {
      ok: http === 200 && parsed?.choices?.[0]?.message !== undefined,
      http,
      model: parsed?.model ?? null,
      ...(parsed?.choices?.[0]?.message?.content !== undefined
        ? { reply: String(parsed.choices[0].message.content).slice(0, 80) }
        : { error: parsed?.error ?? out.slice(0, 160) }),
    }
  } catch (error) {
    return { ok: false, reason: String(error.message || error).slice(0, 200) }
  }
}

function main() {
  const [command, ...rest] = process.argv.slice(2)
  const arg = (name) => { const i = rest.indexOf('--' + name); return i >= 0 ? rest[i + 1] : undefined }
  if (command === 'prepare') {
    const id = arg('id')
    if (id === undefined) fail('prepare needs --id <id>')
    let facts
    try { facts = prepare(id, arg('source') || SOURCE_PROFILE, arg('home') || HOME) } catch (error) { fail(error.message) }
    process.stdout.write(JSON.stringify(facts, null, 2) + '\n')
    return
  }
  if (command === 'probe') {
    const id = arg('id')
    if (id === undefined) fail('probe needs --id <id>')
    let result
    try { result = probe(id, arg('gateway') || GATEWAY) } catch (error) { fail(error.message) }
    process.stdout.write(JSON.stringify(result, null, 2) + '\n')
    if (!result.ok) process.exit(1)
    return
  }
  if (command === 'clean') {
    const id = arg('id')
    if (id === undefined) fail('clean needs --id <id>')
    try { rmSync(qaPaths(id).base, { recursive: true, force: true }) } catch (error) { fail(error.message) }
    process.stdout.write('cleaned /tmp/dti-release-qa-' + id + '\n')
    return
  }
  fail('usage: qa-env.mjs prepare --id <id> | probe --id <id> | clean --id <id>')
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
