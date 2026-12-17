#!/usr/bin/env node
/**
 * Install the tracked git hooks into `.git/hooks/`.
 *
 * `.git/hooks/` is not version-controlled, so a hook committed under
 * `scripts/hooks/` reaches nobody else by itself. This copies it into place and
 * marks it executable. Re-running is safe: an identical hook is left alone, and
 * a different existing hook is backed up instead of being silently overwritten.
 * `--force` replaces it only after making the same backup.
 *
 * Deliberately not a hook framework (husky, simple-git-hooks): this repo has one
 * hook, and a dependency plus a lifecycle script to place one file would be more
 * moving parts than the file itself.
 */
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(ROOT, 'scripts', 'hooks')
const TARGET = join(ROOT, '.git', 'hooks')

if (!existsSync(SOURCE)) {
  console.error('no scripts/hooks directory; nothing to install')
  process.exit(1)
}
if (!existsSync(join(ROOT, '.git'))) {
  // Not a git checkout (a tarball, or a published package). Not an error: there
  // is simply nothing to install into.
  console.log('not a git checkout; skipping hook install')
  process.exit(0)
}

mkdirSync(TARGET, { recursive: true })
let installed = 0
let skipped = 0
let conflicts = 0
const force = process.argv.includes('--force')
const stamp = new Date().toISOString().replace(/[:.]/g, '-')

function backupPathFor(name) {
  let candidate = join(TARGET, `${name}.dti.bak-${stamp}`)
  let suffix = 2
  while (existsSync(candidate)) {
    candidate = join(TARGET, `${name}.dti.bak-${stamp}-${suffix}`)
    suffix += 1
  }
  return candidate
}

for (const name of readdirSync(SOURCE)) {
  // Skip anything dot-prefixed so a README or an editor file in this directory
  // cannot end up installed as a hook.
  if (name.startsWith('.')) continue
  const from = join(SOURCE, name)
  const to = join(TARGET, name)
  if (existsSync(to) && readFileSync(from).equals(readFileSync(to))) {
    chmodSync(to, 0o755)
    console.log(`unchanged ${name} (already installed)`)
    skipped += 1
    continue
  }
  if (existsSync(to)) {
    const backup = backupPathFor(name)
    copyFileSync(to, backup)
    if (!force) {
      console.log(`kept existing ${name}; backup at ${backup}`)
      console.log(`rerun with --force to replace ${name} (the existing hook is backed up first)`)
      conflicts += 1
      continue
    }
    console.log(`backed up existing ${name} -> ${backup}`)
  }
  copyFileSync(from, to)
  chmodSync(to, 0o755)
  console.log(`installed ${name} -> .git/hooks/${name}`)
  installed += 1
}
if (installed > 0) {
  console.log(`done: ${installed} hook(s). Skip a run with RELEASE_FLOW_SKIP_HOOK=1 git push`)
} else if (skipped > 0 || conflicts > 0) {
  console.log(`done: ${skipped} unchanged, ${conflicts} existing hook(s) kept`)
} else {
  console.log('done: no hooks found in scripts/hooks')
}
