#!/usr/bin/env node
/**
 * Assert the published tarball actually contains what the plugin needs.
 *
 * Two real regressions motivated this:
 *   - scripts/ and CHANGELOG.md were missing from "files", so a published
 *     package could not run its own compat check.
 *   - pipeline/__pycache__/*.pyc leaked into the tarball.
 */
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

const REQUIRED = [
  'package.json',
  'cordis.patch.yml',
  'lib/index.js',
  'lib/index.d.ts',
  'lib/automation/index.js',
  'lib/automation/errors.js',
  'lib/automation/runs/session-runner.js',
  'lib/plugin-page/index.js',
  'plugin-page/client.js',
  'config-ui/client.js',
  'lib/config/index.js',
  'config/plugin-config.schema.json',
  'pipeline/verify_candidates.py',
  'scripts/check-dsh-compat.mjs',
  'README.md',
  'CHANGELOG.md',
  'plugin-page/README.zh.md',
  'plugin-page/README.en.md',
]

const FORBIDDEN = [
  /__pycache__/,
  /\.pyc$/,
  /^shadow\//,
  /^\.tmp\//,
  /node_modules/,
  /\.tgz$/,
  /probe-subagent-api\.mjs$/,
  /e0-probe-plugin\.mjs$/,
]

function listTarball() {
  const raw = execFileSync('npm', ['pack', '--dry-run', '--json'], { cwd: ROOT, encoding: 'utf8' })
  const parsed = JSON.parse(raw)
  const entry = Array.isArray(parsed) ? parsed[0] : parsed
  return (entry.files || []).map(file => file.path)
}

function main() {
  const files = listTarball()
  const problems = []

  for (const need of REQUIRED) {
    if (!files.includes(need)) problems.push('missing from tarball: ' + need)
  }
  for (const path of files) {
    for (const pattern of FORBIDDEN) {
      if (pattern.test(path)) problems.push('should not be packed: ' + path)
    }
  }

  if (problems.length > 0) {
    for (const problem of problems) console.error('FAIL ' + problem)
    console.error(`\npack check failed: ${problems.length} problem(s), ${files.length} files`)
    process.exit(1)
  }
  console.log(`ok   ${files.length} files packed, ${REQUIRED.length} required entries present, 0 forbidden`)
}

main()
