#!/usr/bin/env node
/**
 * The release flow: verify, publish a branch, open a pull request, merge.
 *
 * Why this is a script and not a set of instructions
 * --------------------------------------------------
 * Every step here has exactly one correct answer, decided by an exit code. Asking
 * a model to sequence them costs a full tool call per step and, worse, invites
 * improvisation at exactly the points where improvisation is wrong — a merge that
 * skips the `mergeable` check, a wait implemented as `sleep` polling. This file
 * encodes the five mistakes made the first time it was done by hand:
 *
 *   1. Pushing a branch does NOT start CI. `ci.yml` triggers on `push` only for
 *      `main`; every other branch needs a pull_request event, i.e. a real PR.
 *   2. Waiting was done with `sleep N; gh run list` in a loop, which burned 253s
 *      of wall clock to cover 105s of CI. `gh run watch --exit-status` blocks
 *      once and exits with the verdict.
 *   3. Merging without asking `mergeable` can merge into a dirty state.
 *   4. The merged `main` was never re-verified; the CI run after a merge is not a
 *      duplicate, it is the only check of the post-merge tree.
 *   5. `npm test` already runs `npm run build`, so `build && test` builds twice.
 *
 * Usage
 * -----
 *   node scripts/release-flow.mjs verify              # all gates, one command
 *   node scripts/release-flow.mjs start <branch>      # branch + commit (needs a message)
 *   node scripts/release-flow.mjs publish             # push + open PR (idempotent)
 *   node scripts/release-flow.mjs qa                  # mandatory QA subagent gate
 *   node scripts/release-flow.mjs qa-record <file>    # record the QA report for HEAD
 *   node scripts/release-flow.mjs merge               # wait for CI, merge, verify main
 *
 * Each command is independently runnable, so a failure resumes from that step
 * instead of the beginning. Nothing here writes a commit message or decides which
 * files belong in a commit: those two are judgement, and they stay with the human
 * (or the agent acting for them).
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * The repository to operate on.
 *
 * Resolved from the CURRENT DIRECTORY first, so the same file behaves identically
 * whether it is run from this checkout or copied into a skill directory. Falls
 * back to this file's parent (the normal `scripts/` case) when git is unavailable,
 * which keeps it working in an environment where the cwd is not a checkout.
 */
function resolveRepoRoot() {
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
  } catch {
    return join(dirname(fileURLToPath(import.meta.url)), '..')
  }
}

const ROOT = resolveRepoRoot()

/** Local QA-gate evidence. `.tmp/` is gitignored, so receipts never enter a commit. */
const QA_DIR = join(ROOT, '.tmp', 'release-qa')

/** The six section headings the dti-release-qa skill mandates, in order. */
const QA_SECTIONS = [
  '## 1. 结论',
  '## 2. 基线',
  '## 3. 门禁结果',
  '## 4. 问题清单',
  '## 5. 未覆盖项',
  '## 6. 放行条件',
]

/** Print a step header so the log reads as a sequence, not a wall of output. */
function step(title) {
  process.stdout.write('\n\x1b[1m== ' + title + '\x1b[0m\n')
}

function fail(message, hint) {
  process.stderr.write('\n\x1b[31m✗ ' + message + '\x1b[0m\n')
  if (hint) process.stderr.write('  next: ' + hint + '\n')
  process.exit(1)
}

/** Run a command in the repo, inheriting stdio so the real output is visible. */
function run(command, args, options = {}) {
  return execFileSync(command, args, { cwd: ROOT, stdio: 'inherit', ...options })
}

/** Run a command and capture stdout, for the `--json` queries below. */
function capture(command, args) {
  return execFileSync(command, args, { cwd: ROOT, encoding: 'utf8' }).trim()
}

/** Run a command, returning its exit code instead of throwing. */
function tryRun(command, args) {
  try {
    execFileSync(command, args, { cwd: ROOT, stdio: 'inherit' })
    return 0
  } catch (error) {
    return typeof error.status === 'number' ? error.status : 1
  }
}

function headCommit() {
  return capture('git', ['rev-parse', 'HEAD'])
}

function qaReceiptPath(commit) {
  return join(QA_DIR, commit + '.json')
}

function readQaReceipt(commit) {
  const path = qaReceiptPath(commit)
  if (!existsSync(path)) return undefined
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return undefined
  }
}

/**
 * Parse the six-section report the QA subagent returns.
 * The verdict is the first non-empty line after `## 1. 结论`.
 */
export function parseQaReport(text) {
  const missing = QA_SECTIONS.filter(section => !text.includes(section))
  if (missing.length > 0) return { error: 'missing section(s): ' + missing.join(', ') }

  const conclusion = text.split(QA_SECTIONS[0])[1] ?? ''
  const firstLine = conclusion.split('\n').map(line => line.trim()).find(Boolean) ?? ''
  const verdict = firstLine.replace(/[*`]/g, '').match(/(CONDITIONAL PASS|PASS|BLOCK)/)
  if (verdict === null) return { error: 'the line after "## 1. 结论" must contain PASS, CONDITIONAL PASS or BLOCK' }

  const baseline = (text.split(QA_SECTIONS[1])[1] ?? '').split('## 3.')[0]
  return { verdict: verdict[1], baseline }
}

/** A receipt only unlocks merge after PASS, or after the user accepted a conditional pass. */
export function qaReceiptAllowsMerge(receipt) {
  if (receipt === undefined) return false
  if (receipt.verdict === 'PASS') return true
  return receipt.verdict === 'CONDITIONAL PASS' && receipt.acceptedConditional === true
}

function requireCleanTree(what) {
  const dirty = capture('git', ['status', '--porcelain'])
  if (dirty.length > 0) {
    const lines = dirty.split('\n')
    fail(`${lines.length} uncommitted change(s) before ${what}`,
      'commit or stash them first: node scripts/release-flow.mjs start <branch>')
  }
}

function requireGh() {
  try {
    capture('gh', ['auth', 'status'])
  } catch {
    fail('gh is not authenticated', 'run: gh auth login')
  }
}

/** Block synchronously for N seconds. Only used to await CI's arrival, not its verdict. */
function sleepSeconds(seconds) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, seconds * 1000)
}

function currentBranch() {
  return capture('git', ['rev-parse', '--abbrev-ref', 'HEAD'])
}

function baseBranch() {
  // The PR target. `main` is what this repo uses; kept in one place so a rename
  // is one edit rather than a hunt through string literals.
  return 'main'
}

/**
 * The five gates, in the order that fails fastest.
 *
 * `build` is first because a type error makes every later gate meaningless.
 * `test` is NOT preceded by a separate build: `package.json` defines
 * `test = npm run build && node --test ...`, so running both builds twice.
 */
const GATES = [
  ['test', ['npm', 'test']],
  ['compat', ['npm', 'run', 'check:compat']],
  ['layout', ['npm', 'run', 'check:layout']],
  ['pack', ['npm', 'run', 'check:pack']],
  ['rubric', ['npm', 'run', 'check:rubric']],
]

function commandVerify() {
  for (const [name, argv] of GATES) {
    step(`gate: ${name}`)
    const code = tryRun(argv[0], argv.slice(1))
    if (code !== 0) {
      fail(`gate '${name}' failed (exit ${code})`,
        'fix it, then re-run: node scripts/release-flow.mjs verify')
    }
  }
  step('all gates passed')
  process.stdout.write('ready to commit and publish (the QA subagent gate is mandatory before merge: node scripts/release-flow.mjs qa)\n')
}

function commandStart(branch) {
  if (!branch) fail('start needs a branch name', 'node scripts/release-flow.mjs start <branch>')
  if (!/^[a-z0-9][a-z0-9._/-]*$/i.test(branch)) fail('that is not a usable branch name: ' + branch)

  const exists = (() => {
    try {
      capture('git', ['rev-parse', '--verify', branch])
      return true
    } catch { return false }
  })()

  if (exists) {
    step(`switching to existing branch ${branch}`)
    run('git', ['checkout', branch])
  } else {
    step(`creating branch ${branch}`)
    run('git', ['checkout', '-b', branch])
  }

  const dirty = capture('git', ['status', '--porcelain'])
  if (dirty.length === 0) {
    fail('nothing to commit', 'make your changes first, then re-run this command')
  }
  process.stdout.write('\n' + dirty + '\n')
  process.stdout.write('\nReview the list above. Nothing was committed.\n')
  process.stdout.write('Commit with your own message, then run:\n')
  process.stdout.write('  node scripts/release-flow.mjs publish\n')
  process.stdout.write('\nThis command deliberately does NOT commit: a message and a choice of\n')
  process.stdout.write('which files belong in the change are judgement, not a rule.\n')
}

/** Find an open PR whose head is this branch, if any. */
function findOpenPr(branch) {
  try {
    const raw = capture('gh', ['pr', 'list', '--head', branch, '--state', 'open', '--json', 'number,title'])
    const list = JSON.parse(raw || '[]')
    return Array.isArray(list) && list.length > 0 ? list[0] : undefined
  } catch {
    return undefined
  }
}

function commandPublish() {
  requireGh()
  const branch = currentBranch()
  const base = baseBranch()
  if (branch === base) {
    fail(`you are on ${base}; publishing from the base branch is not a pull request`,
      'create a branch first: node scripts/release-flow.mjs start <branch>')
  }
  requireCleanTree('publishing')

  step(`pushing ${branch}`)
  // `--set-upstream` is safe to repeat; it is how a first push and a re-push both
  // work without branching on whether the remote ref exists.
  run('git', ['push', '-u', 'origin', branch])

  const existing = findOpenPr(branch)
  if (existing !== undefined) {
    step(`pull request already exists: #${existing.number} ${existing.title}`)
    process.stdout.write('CI runs on the pull_request event, so it is already triggered.\n')
  } else {
    step('opening pull request')
    // The body comes from the commit messages: one source of truth, and no second
    // place for the description to drift from what was actually committed.
    run('gh', ['pr', 'create', '--fill', '--base', base])
  }

  // CI settles here, before anyone decides to merge. A separate `merge` keeps the
  // decision explicit, and its own wait covers a run re-triggered by a new push.
  waitForCi(branch)
  process.stdout.write('\nCI passed. Next: mandatory release-QA gate: node scripts/release-flow.mjs qa\n')
}

/**
 * Wait for this branch's CI and report the verdict without merging.
 *
 * Resolves the run id from the branch rather than assuming "the newest run is
 * ours": if CI never triggered, there is no run, and that absence is the useful
 * signal (the "pushed a branch and expected CI" mistake). One blocking call —
 * `gh run watch --exit-status` — replaces the sleep-and-poll loop that cost 253
 * seconds of wall clock to cover 105 seconds of CI.
 */
function waitForCi(branch) {
  // A run does not exist the instant the PR is created: GitHub has to receive the
  // event, queue the workflow and allocate runners. Querying immediately finds
  // nothing, which looks exactly like "CI is not configured" — the first version
  // of this script reported that and was wrong. So poll for the run to APPEAR
  // (bounded), and only then block on it.
  let runId = latestRunId(branch)
  for (let waited = 0; runId === undefined && waited < 90; waited += 5) {
    step('waiting for CI to start (' + waited + 's)')
    sleepSeconds(5)
    runId = latestRunId(branch)
  }
  if (runId === undefined) {
    fail('no CI run appeared for ' + branch + ' within 90s',
      'check that .github/workflows/ci.yml triggers on pull_request, then run: gh run list --branch ' + branch)
  }
  step('waiting for CI run ' + runId)
  const code = tryRun('gh', ['run', 'watch', String(runId), '--exit-status', '--interval', '10'])
  if (code !== 0) fail('CI did not pass', 'run: gh run view ' + runId + ' --log-failed')
}

function commandQa() {
  const commit = headCommit()
  const branch = currentBranch()
  let version = 'unknown'
  try {
    version = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version
  } catch {}
  let lastTag = ''
  try {
    lastTag = capture('git', ['describe', '--tags', '--abbrev=0'])
  } catch {}

  step('mandatory release-QA subagent gate')
  process.stdout.write([
    'Start a separate subagent (subagent tool); the main session must not run the QA itself.',
    '',
    'Inputs to put in the subagent task:',
    '  repo: ' + ROOT,
    '  branch / commit: ' + branch + ' / ' + commit,
    '  target version: ' + version,
    '  release channel: <fill in>',
    '  host version: <fill in>',
    '  change scope: ' + (lastTag ? lastTag + '..HEAD' : 'git log / git diff --stat (no tag found)'),
    '',
    'Tell the subagent: first call skill({ name: "dti-release-qa" }), then follow that',
    'skill end to end and return its six-section report verbatim. It must not modify code.',
    '',
    'After the report comes back:',
    '  1. write it verbatim to .tmp/release-qa/' + commit + '.md',
    '  2. node scripts/release-flow.mjs qa-record .tmp/release-qa/' + commit + '.md',
    '',
  ].join('\n'))
}

function commandQaRecord(file, acceptedConditional) {
  if (!file) fail('qa-record needs the report file',
    'node scripts/release-flow.mjs qa-record .tmp/release-qa/<commit>.md')

  let report
  try {
    report = readFileSync(file, 'utf8')
  } catch (error) {
    fail('cannot read QA report: ' + file, error.message)
  }

  const parsed = parseQaReport(report)
  if (parsed.error !== undefined) {
    fail('QA report is not valid: ' + parsed.error,
      'use the six-section report contract from the dti-release-qa skill verbatim')
  }

  const commit = headCommit()
  const short = commit.slice(0, 7)
  if (!parsed.baseline.includes(commit) && !parsed.baseline.includes(short)) {
    fail('QA report baseline does not contain the current HEAD ' + short,
      'the report is for another commit; re-run the QA subagent on HEAD')
  }
  if (parsed.verdict === 'BLOCK') {
    fail('QA verdict is BLOCK; merge stays blocked',
      'fix the findings, then re-run verify -> commit -> CI -> QA')
  }
  if (parsed.verdict === 'CONDITIONAL PASS' && !acceptedConditional) {
    fail('QA verdict is CONDITIONAL PASS; the user has not accepted the risk yet',
      'tell the user the uncovered items, then add --accepted-conditional only after explicit acceptance')
  }

  mkdirSync(QA_DIR, { recursive: true })
  const receipt = {
    commit,
    branch: currentBranch(),
    verdict: parsed.verdict,
    acceptedConditional: parsed.verdict === 'CONDITIONAL PASS' && acceptedConditional,
    report: file,
    recordedAt: new Date().toISOString(),
  }
  writeFileSync(qaReceiptPath(commit), JSON.stringify(receipt, null, 2) + '\n')
  step('QA receipt recorded: ' + receipt.verdict + ' @ ' + short)
  process.stdout.write('next: node scripts/release-flow.mjs merge\n')
}

function requireQaReceipt() {
  const commit = headCommit()
  const receipt = readQaReceipt(commit)
  if (!qaReceiptAllowsMerge(receipt)) {
    if (receipt === undefined) {
      fail('no QA receipt for commit ' + commit.slice(0, 7),
        'run the mandatory dti-release-qa subagent, then: node scripts/release-flow.mjs qa-record <report>')
    }
    fail('QA receipt for ' + commit.slice(0, 7) + ' is ' + receipt.verdict + ', not a usable PASS',
      'fix and re-run the QA subagent, then record the new report')
  }
  step('QA gate: ' + receipt.verdict + ' @ ' + commit.slice(0, 7))
}

function commandMerge() {
  requireGh()
  const branch = currentBranch()
  const base = baseBranch()
  if (branch === base) fail(`already on ${base}`, 'checkout the feature branch first')

  step('checking mergeability')
  const raw = capture('gh', ['pr', 'view', branch, '--json', 'number,mergeable,mergeStateStatus,state'])
  const info = JSON.parse(raw)
  if (info.state !== 'OPEN') fail(`pull request is ${info.state}, not OPEN`, 'nothing to merge')
  if (info.mergeable !== 'MERGEABLE') {
    fail(`pull request is not mergeable (${info.mergeable} / ${info.mergeStateStatus})`,
      'resolve the conflict or fix the failing check, then re-run')
  }

  step(`waiting for CI on #${info.number}`)
  waitForCi(branch)
  requireQaReceipt()

  step(`merging #${info.number} into ${base}`)
  // A merge commit, not a squash: this branch has semantically distinct commits
  // (the change, then the version bump) and flattening them loses the order that
  // documents why the version came after the verification.
  run('gh', ['pr', 'merge', String(info.number), '--merge', '--delete-branch=false'])

  step(`verifying ${base} after the merge`)
  run('git', ['checkout', base])
  run('git', ['pull', '--ff-only'])
  requireCleanTree(`verifying ${base}`)
  commandVerify()
}

/** The newest run id for a branch, or undefined when CI never triggered. */
function latestRunId(branch) {
  try {
    const raw = capture('gh', ['run', 'list', '--branch', branch, '--limit', '1', '--json', 'databaseId'])
    const list = JSON.parse(raw || '[]')
    return Array.isArray(list) && list.length > 0 ? list[0].databaseId : undefined
  } catch {
    return undefined
  }
}

function main() {
  const [command, argument] = process.argv.slice(2)
  if (command === undefined) {
    process.stdout.write([
      'Usage: node scripts/release-flow.mjs <command>',
      '',
      '  verify           run every gate (test, compat, layout, pack, rubric)',
      '  start <branch>   create or switch to a branch, then show what would be committed',
      '  publish          push the branch and open (or reuse) its pull request',
      '  qa               show the mandatory release-QA subagent gate instructions',
      '  qa-record <file> record the six-section QA report for the current commit',
      '                   (--accepted-conditional only after the user accepts it)',
      '  merge            wait for CI to pass, merge, then verify the base branch',
      '',
      'Exit codes: 0 success, 1 a step failed (the "next:" line says what to do).',
      '',
    ].join('\n'))
    return
  }
  if (command === 'verify') return commandVerify()
  if (command === 'start') return commandStart(argument)
  if (command === 'publish') return commandPublish()
  if (command === 'qa') return commandQa()
  if (command === 'qa-record') return commandQaRecord(argument, process.argv.includes('--accepted-conditional'))
  if (command === 'merge') return commandMerge()
  fail(`unknown command: ${command}`, 'run without arguments to see the usage')
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
