/**
 * Read a workspace artifact back as a reference (or text), used by the script
 * runner to resolve files a script just wrote. Relative paths are resolved
 * against the workspace root; anything escaping it is refused.
 */
import { createHash } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { invalidInput } from '../errors.js'

export interface ArtifactReadRef {
  readonly path: string
  readonly sha256: string
  readonly bytes: number
}

/** Resolve a workspace-relative path and prove it stays inside the root. */
export function containedPath(workspaceRoot: string, rel: string): string {
  const root = resolve(String(workspaceRoot ?? ''))
  if (root.length === 0 || root === resolve('')) {
    throw invalidInput('artifact_path_invalid: workspace root is unavailable', { code: 'artifact_path_invalid' })
  }
  if (typeof rel !== 'string' || rel.length === 0 || rel.length > 512) {
    throw invalidInput('artifact_path_invalid: path is empty or too long', { code: 'artifact_path_invalid' })
  }
  if (rel.includes('\\') || isAbsolute(rel)) {
    throw invalidInput('artifact_path_invalid: path must be workspace-relative', { code: 'artifact_path_invalid' })
  }
  const target = resolve(root, rel)
  const check = relative(root, target)
  if (check === '' || check.startsWith('..') || check.split(sep).includes('..')) {
    throw invalidInput('artifact_path_invalid: path escapes workspace', { code: 'artifact_path_invalid' })
  }
  return target
}

/** Hash and size for a file inside the workspace. */
export function readArtifact(workspaceRoot: string, rel: string): ArtifactReadRef {
  const target = containedPath(workspaceRoot, rel)
  let stat
  try {
    stat = statSync(target)
    if (!stat.isFile()) throw invalidInput('artifact_not_found: not a regular file', { code: 'artifact_not_found', path: rel })
  } catch {
    throw invalidInput(`artifact_not_found: ${rel}`, { code: 'artifact_not_found', path: rel })
  }
  const bytes = readFileSync(target)
  return {
    path: relative(resolve(workspaceRoot), target).split(sep).join('/'),
    sha256: createHash('sha256').update(bytes).digest('hex'),
    bytes: bytes.length,
  }
}

/** Read a workspace text file (bounded). */
export function readArtifactText(workspaceRoot: string, rel: string, maxBytes = 4 * 1024 * 1024): string {
  const target = containedPath(workspaceRoot, rel)
  const stat = statSync(target)
  if (stat.size > maxBytes) {
    throw invalidInput(`artifact_too_large: ${stat.size} > ${maxBytes}`, { code: 'artifact_too_large', bytes: stat.size })
  }
  return readFileSync(target, 'utf8')
}
