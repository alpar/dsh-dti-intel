#!/usr/bin/env node
/**
 * Build the host half: clean `lib/`, run `tsc -p tsconfig.json`, then copy the
 * runtime assets that live beside the TypeScript sources.
 *
 * `lib/` is a build product from this point on. Never edit it by hand; edit
 * `src/` and run `npm run build`.
 */
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const LIB = join(ROOT, 'lib')

function run(script, args) {
  execFileSync(process.execPath, [script, ...args], { cwd: ROOT, stdio: 'inherit' })
}

console.log('[build-server] clean lib/')
rmSync(LIB, { recursive: true, force: true })
mkdirSync(LIB, { recursive: true })

console.log('[build-server] tsc')
run(join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), ['-p', join(ROOT, 'tsconfig.json')])

// Assets copied next to their compiled consumers. The list lives in
// docs/layout.manifest.json because the architecture guard and check-pack
// describe the same package; a copy added here and forgotten there used to be
// invisible.
const MANIFEST = JSON.parse(readFileSync(join(ROOT, 'docs', 'layout.manifest.json'), 'utf8'))
const COPIES = MANIFEST.copies.map(entry => [entry.from, entry.to, entry.recursive === true])

for (const [from, to, recursive] of COPIES) {
  const source = join(ROOT, from)
  if (!existsSync(source)) continue
  console.log(`[build-server] copy ${from} -> ${to}`)
  // `recursive` decides: a directory needs it, a single file must not pass it
  // (Node throws on a file with recursive: true). The manifest states which each
  // entry is, so the two cannot disagree.
  cpSync(source, join(ROOT, to), { recursive })
}

console.log('[build-server] done')
