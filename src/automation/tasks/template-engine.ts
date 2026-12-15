/**
 * Pure template engine for DTi Intel automation templates.
 * No DSH imports: testable in isolation.
 */
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { isoWeekToken } from '../reports/report-contract.js'
import { invalidInput } from '../errors.js'

/** One parsed role line from a template frontmatter block. */
export interface TemplateRole {
  id: string
  wave: number
  output?: string
  prompt?: string
}

/** A loaded template, as consumed by the automation tools. */
export interface Template {
  id: string
  /** Shipped revision. A bump lets existing tasks tell a stale definition from a current one. */
  version: number
  title: string
  description: string
  cadence: string
  time: string
  timezone: string
  weekdays: number[]
  /** Monthly templates only: which day to fire on. Absent means the 1st. */
  dayOfMonth: number | 'last' | undefined
  category: string
  /** Domain this template belongs to (digital-twin / policy / tech / health). */
  domain: string
  output: string
  roles: TemplateRole[]
  variables: string[]
  /**
   * The authored order: what this task must produce, in the author's words.
   * Kept apart from `body`, which is plugin-owned execution scaffolding the
   * runner emits itself (run header, run_id, wave plan). Folding the body into
   * the order duplicated the whole prompt and put a run transcript where the
   * user's own instruction belongs.
   */
  instruction: string
  body: string
}

export interface TemplateArgs {
  date?: string
  runId?: string
  week?: string
  month?: string
  workspaceRoot?: string
}

export interface TemplateConfig {
  /**
   * Workspace a preview is rendered against. A preview is a sample, so it names
   * the caller's own workspace; nothing is stored from it.
   */
  workspaceRoot: string
}

export interface TemplateDefaults {
  date: string
  runId: string
  week: string
  month: string
  workspaceRoot: string
  reportRoot: string
}

interface ParsedFrontmatter {
  meta: Record<string, unknown>
  body: string
}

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
 *
 * @returns the parsed items and the index of the first line after the block.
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

export function parseFrontmatter(text: string): ParsedFrontmatter {
  const lines = text.split(/\r?\n/)
  if (lines[0] !== '---') return { meta: {}, body: text }
  let end = -1
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === '---') { end = i; break }
  }
  if (end < 0) return { meta: {}, body: text }
  const meta: Record<string, unknown> = {}
  let i = 1
  while (i < end) {
    const line = lines[i]
    const at = line.indexOf(':')
    if (at <= 0) { i++; continue }
    const key = line.slice(0, at).trim()
    const rest = line.slice(at + 1)
    // A bare `roles:` opens an indented list block; everything else is scalar.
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

/** Normalize a raw parsed roles list into `{ id, wave, output?, prompt? }`. */
function normalizeRoles(rawRoles: readonly unknown[], file: string): TemplateRole[] {
  return rawRoles.map((role, index) => {
    const r: Record<string, unknown> = typeof role === 'object' && role !== null ? role as Record<string, unknown> : {}
    const id = String(r.id ?? '').trim()
    if (!id) throw invalidInput('template ' + file + ' roles[' + index + '] is missing id', { file })
    const waveNum = Number(r.wave)
    const wave = Number.isFinite(waveNum) && waveNum >= 1 ? Math.floor(waveNum) : 1
    const out: TemplateRole = { id, wave }
    if (r.output !== undefined && r.output !== null && String(r.output) !== '') out.output = String(r.output)
    if (r.prompt !== undefined && r.prompt !== null && String(r.prompt) !== '') out.prompt = String(r.prompt)
    return out
  })
}

/** "last" or 1–31; anything else leaves the schedule on the default day. */
function parseDayOfMonth(value: unknown): number | 'last' | undefined {
  if (value === 'last') return 'last'
  const day = Number(value)
  return Number.isFinite(day) && day >= 1 && day <= 31 ? Math.trunc(day) : undefined
}

export async function loadTemplates(dir: string): Promise<Template[]> {
  const names = (await readdir(dir)).filter(name => name.endsWith('.md')).sort()
  const templates: Template[] = []
  for (const name of names) {
    const text = await readFile(join(dir, name), 'utf8')
    const parsed = parseFrontmatter(text)
    const meta = parsed.meta
    if (!meta.id || !meta.title || !meta.cadence) {
      throw invalidInput('template ' + name + ' is missing id/title/cadence', { file: name })
    }
    templates.push({
      id: String(meta.id),
      version: Number.isFinite(Number(meta.version)) && Number(meta.version) > 0 ? Number(meta.version) : 1,
      title: String(meta.title),
      description: String(meta.description || ''),
      cadence: String(meta.cadence),
      time: String(meta.time || '08:00'),
      timezone: String(meta.timezone || 'Asia/Shanghai'),
      weekdays: Array.isArray(meta.weekdays) ? meta.weekdays.map(Number) : [],
      dayOfMonth: parseDayOfMonth(meta.dayOfMonth),
      // Explicit category selects output guidance. Falls back to cadence so an
      // older template without the field still gets the right class.
      category: String(meta.category || meta.cadence || 'daily'),
      // Domain selects the daily-report category taxonomy (see DOMAIN_CATEGORIES).
      // Absent -> empty, which the gate reads as the default digital-twin domain.
      domain: String(meta.domain || ''),
      output: String(meta.output || ''),
      // Structured wave plan (S4). Absent -> empty list; a template without an
      // explicit roles block keeps running as a single implicit wave.
      roles: Array.isArray(meta.roles) ? normalizeRoles(meta.roles, name) : [],
      variables: Array.isArray(meta.variables) ? meta.variables.map(String) : [],
      // The order is the authored instruction; a template that only carries a
      // body keeps it as the order so older files still work.
      instruction: String(meta.instruction || '').trim() || parsed.body.trim(),
      body: parsed.body,
    })
  }
  return templates
}

export function renderTemplate(template: Template, vars: Record<string, string>): string {
  let out = template.body
  for (const key of Object.keys(vars)) {
    out = out.split('{{' + key + '}}').join(vars[key])
  }
  return out
}

export function unresolvedVars(text: string): string[] {
  const found: string[] = []
  const re = /\{\{([a-zA-Z0-9_]+)\}\}/g
  let match: RegExpExecArray | null
  while ((match = re.exec(text)) !== null) {
    if (!found.includes(match[1])) found.push(match[1])
  }
  return found
}

function pad(n: number): string { return String(n).padStart(2, '0') }

export function defaultVars(_template: Template, args: TemplateArgs, config: TemplateConfig): TemplateDefaults {
  const now = new Date()
  const date = args.date || now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate())
  const runId = args.runId || date + '-' + pad(now.getHours()) + pad(now.getMinutes())
  const week = args.week || isoWeekToken(now.getFullYear(), now.getMonth() + 1, now.getDate())
  const month = args.month || date.slice(0, 7)
  return {
    date,
    runId,
    week,
    month,
    workspaceRoot: args.workspaceRoot || config.workspaceRoot,
    reportRoot: config.workspaceRoot ? config.workspaceRoot.replace(/\/+$/, '') + '/reports' : '',
  }
}
