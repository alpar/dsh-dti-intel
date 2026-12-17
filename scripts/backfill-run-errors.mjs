#!/usr/bin/env node
/**
 * Retired entry point for the old file-based run history.
 *
 * Current run records live in the host's storageDomain `runs` table. The
 * previous script rewrote `<HOME>/.dsh/automation/.../runs.jsonl`, which is not
 * the source of truth and cannot repair current history. Failing loudly is
 * safer than leaving an entry point that looks like it backfilled records.
 */
console.error([
  'backfill:runs is retired; no files were changed.',
  'Current run records and errors live in the storageDomain `runs` table, not in runs.jsonl.',
  'Add an idempotent startup migration through the storageDomain API if a real repair is needed.',
].join('\n'))
process.exitCode = 1
