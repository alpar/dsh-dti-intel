#!/usr/bin/env node
/**
 * Build the config card bundle and mirror it to the historical `lib/client.js`
 * path used by the host patch and compatibility checks.
 *
 * P7 minifies this bundle too: its text tests read `config-ui/src/client.js`
 * (the source), never the built output.
 */
import { build } from 'esbuild'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(ROOT, 'config-ui', 'src', 'client.js')
const TARGET = join(ROOT, 'config-ui', 'client.js')
const COMPAT = join(ROOT, 'lib', 'client.js')

const rawSource = await readFile(SOURCE, 'utf8')
if (!rawSource.includes('/* __DTI_SOURCE_CONSOLE__ */')) throw new Error('config-ui source-console marker is missing')
const source = rawSource.replace('/* __DTI_SOURCE_CONSOLE__ */', await readFile(join(ROOT, 'config-ui', 'src', 'source-console.js'), 'utf8'))
const result = await build({
  stdin: { contents: source, loader: 'js', sourcefile: 'config-ui/src/client.js' },
  write: false,
  bundle: false,
  format: 'iife',
  target: ['chrome110'],
  minify: true,
  legalComments: 'none',
})
const code = result.outputFiles[0].text
await writeFile(TARGET, code, 'utf8')
await mkdir(dirname(COMPAT), { recursive: true })
await copyFile(TARGET, COMPAT)
console.log(`[build-config-client] config-ui/src/client.js -> config-ui/client.js + lib/client.js (${code.split('\n').length} lines)`)
