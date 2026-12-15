#!/usr/bin/env node
/**
 * Build the host half: clean `lib/`, run `tsc -p tsconfig.json`, then copy the
 * runtime assets that live beside the TypeScript sources.
 *
 * `lib/` is a build product from this point on. Never edit it by hand; edit
 * `src/` and run `npm run build`.
 */
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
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

// Assets copied next to their compiled consumers.
const COPIES = [
  ['templates', 'lib/automation/templates'],
  ['config/plugin-config.schema.json', 'lib/config/plugin-config.schema.json'],
  // Compatibility artifact: the config client now lives in config-ui/, but
  // scripts and tests still resolve the historical lib/client.js path.
  ['config-ui/client.js', 'lib/client.js'],
]

for (const [from, to] of COPIES) {
  const source = join(ROOT, from)
  if (!existsSync(source)) continue
  console.log(`[build-server] copy ${from} -> ${to}`)
  cpSync(source, join(ROOT, to), { recursive: true })
}

console.log('[build-server] done')
