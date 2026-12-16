#!/usr/bin/env node
/**
 * Check the layout facts against `docs/layout.manifest.json`.
 *
 * Three places describe the same directory structure, and none of them can read
 * the manifest at the moment it matters:
 *
 *  - `package.json` `files` — npm reads this itself, so a script cannot generate
 *    it. It CAN be compared, which is what this does.
 *  - `docs/layout.md` — the directory table is documentation a human edits.
 *    Generated tables go stale silently, so this compares instead.
 *  - The filesystem — a directory someone added without wiring it anywhere.
 *
 * The manifest is the source; this reports every place that disagrees with it.
 * Exit 1 on any drift, because the failure mode of a stale layout is a directory
 * that gets built, or packed, or neither, without anyone noticing.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const MANIFEST = join(ROOT, 'docs', 'layout.manifest.json')

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))
const problems = []

/** 1. Every top-level directory is either declared or runtime-only. */
{
  const known = new Set(manifest.directories.map(entry => entry.name))
  const runtime = new Set(manifest.runtimeOnly)
  const onDisk = readdirSync(ROOT, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.') && !runtime.has(entry.name))
    .map(entry => entry.name)
  for (const name of onDisk) {
    if (!known.has(name)) {
      problems.push(`top-level ${name}/ is on disk but not in docs/layout.manifest.json`)
    }
  }
  for (const name of known) {
    if (!onDisk.includes(name) && name !== 'lib') {
      problems.push(`docs/layout.manifest.json declares ${name}/ but it is not on disk`)
    }
  }
}

/** 2. package.json `files` matches `packFiles` exactly, both directions. */
{
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
  const declared = new Set(pkg.files || [])
  const expected = new Set(manifest.packFiles)
  for (const entry of expected) {
    if (!declared.has(entry)) problems.push(`package.json files is missing '${entry}' (declared in the manifest)`)
  }
  for (const entry of declared) {
    if (!expected.has(entry)) problems.push(`package.json files has '${entry}' which the manifest does not declare`)
  }
}

/** 3. docs/layout.md documents every declared directory. */
{
  const doc = readFileSync(join(ROOT, 'docs', 'layout.md'), 'utf8')
  for (const entry of manifest.directories) {
    if (!doc.includes('`' + entry.name + '/`')) {
      problems.push(`docs/layout.md does not describe top-level ${entry.name}/ (required by the manifest)`)
    }
  }
  for (const file of manifest.docRequired) {
    if (!existsSync(join(ROOT, file))) problems.push(`docs/layout.manifest.json requires ${file}, which does not exist`)
  }
}

/** 4. Every path in `packRequired` actually exists (a typo would pass npmpack). */
{
  for (const rel of manifest.packRequired) {
    if (!existsSync(join(ROOT, rel))) {
      problems.push(`packRequired lists '${rel}' but it does not exist (check-pack only sees the tarball, not typos)`)
    }
  }
}

if (problems.length > 0) {
  for (const line of problems) console.error('FAIL ' + line)
  console.error(`\nlayout check failed: ${problems.length} problem(s)`)
  process.exit(1)
}
console.log(`ok   layout manifest agrees with package.json, docs/layout.md and the filesystem`)
console.log(`     ${manifest.directories.length} directories, ${manifest.packFiles.length} packed entries, ${manifest.packRequired.length} required files`)
