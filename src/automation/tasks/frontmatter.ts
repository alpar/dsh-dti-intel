/**
 * The one frontmatter reader for authored task templates.
 *
 * Both the automation loader and the page template catalog read markdown
 * templates; keeping separate parsers made `roles:` work in one surface and
 * disappear in the other, and made a body without frontmatter trim in only one
 * of them. This module is pure and owns that syntax so both callers agree.
 */

export interface ParsedFrontmatter {
  meta: Record<string, unknown>
  body: string
}

/** Parse a scalar or an inline `[a, "b"]` list from one frontmatter value. */
export function parseScalar(value: string): string | string[] {
  const trimmed = value.trim()
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    const inner = trimmed.slice(1, -1).trim()
    if (inner.length === 0) return []
    return inner.split(',').map(item => item.trim().replace(/^["']|["']$/g, ''))
  }
  return trimmed.replace(/^["']|["']$/g, '')
}

/** Assign one `key: value` pair into a target object (used inside a roles item). */
function assignRoleProp(target: Record<string, string | string[]>, text: string): void {
  const at = text.indexOf(':')
  if (at <= 0) return
  target[text.slice(0, at).trim()] = parseScalar(text.slice(at + 1))
}

/**
 * Parse an indented `roles:` list block: a sequence of `- id: ...` items with
 * further `key: value` lines belonging to the same item. Stops at the next
 * unindented top-level key or the frontmatter end.
 */
function parseRolesBlock(
  lines: readonly string[],
  start: number,
  end: number,
): { roles: Array<Record<string, string | string[]>>; next: number } {
  const roles: Array<Record<string, string | string[]>> = []
  let current: Record<string, string | string[]> | null = null
  let i = start
  for (; i < end; i++) {
    const raw = lines[i]
    if (raw.trim() === '') continue
    if (!/^\s/.test(raw)) break // next top-level key
    const item = /^\s*-\s+(.*)$/.exec(raw)
    if (item) {
      if (current) roles.push(current)
      current = {}
      assignRoleProp(current, item[1])
      continue
    }
    const prop = /^\s+([A-Za-z0-9_-]+):\s*(.*)$/.exec(raw)
    if (prop && current) current[prop[1]] = parseScalar(prop[2])
  }
  if (current) roles.push(current)
  return { roles, next: i }
}

/** Parse YAML-shaped template frontmatter; body is always trimmed. */
export function parseFrontmatter(text: unknown): ParsedFrontmatter {
  const source = String(text ?? '')
  const lines = source.split(/\r?\n/)
  if (lines[0] !== '---') return { meta: {}, body: source.trim() }
  let end = -1
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === '---') { end = i; break }
  }
  if (end < 0) return { meta: {}, body: source.trim() }
  const meta: Record<string, unknown> = {}
  let i = 1
  while (i < end) {
    const line = lines[i]
    const at = line.indexOf(':')
    if (at <= 0) { i++; continue }
    const key = line.slice(0, at).trim()
    const rest = line.slice(at + 1)
    if (key === 'roles' && rest.trim() === '') {
      const block = parseRolesBlock(lines, i + 1, end)
      meta.roles = block.roles
      i = block.next
      continue
    }
    meta[key] = parseScalar(rest)
    i++
  }
  return { meta, body: lines.slice(end + 1).join('\n').trim() }
}
