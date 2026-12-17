import test from 'node:test'
import assert from 'node:assert/strict'
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const REPO = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const INSTALLER = join(REPO, 'scripts', 'install-hooks.mjs')
const SOURCE_HOOK = join(REPO, 'scripts', 'hooks', 'pre-push')

function scratchRepo() {
  const root = mkdtempSync(join(tmpdir(), 'dti-hook-install-'))
  mkdirSync(join(root, '.git', 'hooks'), { recursive: true })
  mkdirSync(join(root, 'scripts', 'hooks'), { recursive: true })
  copyFileSync(INSTALLER, join(root, 'scripts', 'install-hooks.mjs'))
  writeFileSync(join(root, 'scripts', 'hooks', 'pre-push'), '#!/bin/sh\necho tracked hook\n')
  chmodSync(join(root, 'scripts', 'hooks', 'pre-push'), 0o755)
  return root
}

function runInstaller(root, args = []) {
  return spawnSync(process.execPath, [join(root, 'scripts', 'install-hooks.mjs'), ...args], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

function backupNames(root) {
  return readdirSync(join(root, '.git', 'hooks')).filter(name => name.startsWith('pre-push.dti.bak-'))
}

test('hook installer creates a missing hook, then leaves an identical one unchanged', () => {
  const root = scratchRepo()
  try {
    const first = runInstaller(root)
    assert.equal(first.status, 0, first.stderr)
    const hook = join(root, '.git', 'hooks', 'pre-push')
    assert.equal(readFileSync(hook, 'utf8'), '#!/bin/sh\necho tracked hook\n')
    assert.ok((statSync(hook).mode & 0o111) !== 0, 'the installed hook is executable')
    assert.equal(backupNames(root).length, 0)

    const second = runInstaller(root)
    assert.equal(second.status, 0, second.stderr)
    assert.match(second.stdout, /unchanged pre-push/)
    assert.equal(readFileSync(hook, 'utf8'), '#!/bin/sh\necho tracked hook\n')
    assert.equal(backupNames(root).length, 0)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('hook installer preserves a different hook and backs it up until --force', () => {
  const root = scratchRepo()
  try {
    const hook = join(root, '.git', 'hooks', 'pre-push')
    const mine = '#!/bin/sh\necho my own hook\n'
    writeFileSync(hook, mine)
    chmodSync(hook, 0o755)

    const kept = runInstaller(root)
    assert.equal(kept.status, 0, kept.stderr)
    assert.match(kept.stdout, /--force/)
    assert.equal(readFileSync(hook, 'utf8'), mine, 'without --force the existing hook stays in place')
    let backups = backupNames(root)
    assert.equal(backups.length, 1)
    assert.equal(readFileSync(join(root, '.git', 'hooks', backups[0]), 'utf8'), mine)

    const replaced = runInstaller(root, ['--force'])
    assert.equal(replaced.status, 0, replaced.stderr)
    assert.equal(readFileSync(hook, 'utf8'), '#!/bin/sh\necho tracked hook\n')
    backups = backupNames(root)
    assert.equal(backups.length, 2, '--force also backs up before replacing')
    assert.ok(backups.some(name => readFileSync(join(root, '.git', 'hooks', name), 'utf8') === mine))

    const again = runInstaller(root, ['--force'])
    assert.equal(again.status, 0, again.stderr)
    assert.equal(backupNames(root).length, 2, 'an identical hook needs no new backup')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('CI rejects missing, changed and untracked client build outputs', () => {
  const workflow = readFileSync(join(REPO, '.github', 'workflows', 'ci.yml'), 'utf8')
  for (const output of ['lib', 'templates', 'plugin-page/client.js', 'plugin-page/client.src.js', 'config-ui/client.js']) {
    assert.ok(workflow.includes(output), `build-output gate must cover ${output}`)
  }
  assert.match(workflow, /git diff --exit-code -- "\$\{outputs\[@\]\}"/)
  assert.match(workflow, /git status --porcelain -- "\$\{outputs\[@\]\}"/)
})
