#!/usr/bin/env node
/**
 * Install the tracked git hooks into `.git/hooks/`.
 *
 * `.git/hooks/` is not version-controlled, so a hook committed under
 * `scripts/hooks/` reaches nobody else by itself. This copies it into place and
 * marks it executable. Re-running is safe and is in fact the fix when a hook
 * seems missing — it overwrites whatever is there with the tracked version.
 *
 * Deliberately not a hook framework (husky, simple-git-hooks): this repo has one
 * hook, and a dependency plus a lifecycle script to place one file would be more
 * moving parts than the file itself.
 */
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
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
for (const name of readdirSync(SOURCE)) {
  // Skip anything dot-prefixed so a README or an editor file in this directory
  // cannot end up installed as a hook.
  if (name.startsWith('.')) continue
  const from = join(SOURCE, name)
  const to = join(TARGET, name)
  copyFileSync(from, to)
  chmodSync(to, 0o755)
  console.log(`installed ${name} -> .git/hooks/${name}`)
  installed += 1
}
console.log(installed > 0
  ? `done: ${installed} hook(s). Skip a run with RELEASE_FLOW_SKIP_HOOK=1 git push`
  : 'done: no hooks found in scripts/hooks')
