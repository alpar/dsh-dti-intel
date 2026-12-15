/**
 * Pure template engine for DTi Intel automation templates.
 * No DSH imports: testable in isolation.
 */
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { isoWeekToken } from '../reports/report-contract.js';
import { invalidInput } from '../errors.js';
export function parseScalar(value) {
    const trimmed = value.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        const inner = trimmed.slice(1, -1).trim();
        if (inner.length === 0)
            return [];
        return inner.split(',').map(item => item.trim().replace(/^["']|["']$/g, ''));
    }
    return trimmed.replace(/^["']|["']$/g, '');
}
/** Assign one `key: value` pair into a target object (used inside a roles item). */
function assignRoleProp(target, text) {
    const at = text.indexOf(':');
    if (at <= 0)
        return;
    target[text.slice(0, at).trim()] = parseScalar(text.slice(at + 1));
}
/**
 * Parse an indented `roles:` list block: a sequence of `- id: ...` items with
 * further `key: value` lines belonging to the same item. Stops at the next
 * unindented top-level key or the frontmatter end.
 *
 * @returns the parsed items and the index of the first line after the block.
 */
function parseRolesBlock(lines, start, end) {
    const roles = [];
    let current = null;
    let i = start;
    for (; i < end; i++) {
        const raw = lines[i];
        if (raw.trim() === '')
            continue;
        if (!/^\s/.test(raw))
            break; // next top-level key
        const item = /^\s*-\s+(.*)$/.exec(raw);
        if (item) {
            if (current)
                roles.push(current);
            current = {};
            assignRoleProp(current, item[1]);
            continue;
        }
        const prop = /^\s+([A-Za-z0-9_-]+):\s*(.*)$/.exec(raw);
        if (prop && current)
            current[prop[1]] = parseScalar(prop[2]);
    }
    if (current)
        roles.push(current);
    return { roles, next: i };
}
export function parseFrontmatter(text) {
    const lines = text.split(/\r?\n/);
    if (lines[0] !== '---')
        return { meta: {}, body: text };
    let end = -1;
    for (let i = 1; i < lines.length; i++) {
        if (lines[i] === '---') {
            end = i;
            break;
        }
    }
    if (end < 0)
        return { meta: {}, body: text };
    const meta = {};
    let i = 1;
    while (i < end) {
        const line = lines[i];
        const at = line.indexOf(':');
        if (at <= 0) {
            i++;
            continue;
        }
        const key = line.slice(0, at).trim();
        const rest = line.slice(at + 1);
        // A bare `roles:` opens an indented list block; everything else is scalar.
        if (key === 'roles' && rest.trim() === '') {
            const block = parseRolesBlock(lines, i + 1, end);
            meta.roles = block.roles;
            i = block.next;
            continue;
        }
        meta[key] = parseScalar(rest);
        i++;
    }
    return { meta, body: lines.slice(end + 1).join('\n').trim() };
}
/** Normalize a raw parsed roles list into `{ id, wave, output?, prompt? }`. */
function normalizeRoles(rawRoles, file) {
    return rawRoles.map((role, index) => {
        const r = typeof role === 'object' && role !== null ? role : {};
        const id = String(r.id ?? '').trim();
        if (!id)
            throw invalidInput('template ' + file + ' roles[' + index + '] is missing id', { file });
        const waveNum = Number(r.wave);
        const wave = Number.isFinite(waveNum) && waveNum >= 1 ? Math.floor(waveNum) : 1;
        const out = { id, wave };
        if (r.output !== undefined && r.output !== null && String(r.output) !== '')
            out.output = String(r.output);
        if (r.prompt !== undefined && r.prompt !== null && String(r.prompt) !== '')
            out.prompt = String(r.prompt);
        return out;
    });
}
/** "last" or 1–31; anything else leaves the schedule on the default day. */
function parseDayOfMonth(value) {
    if (value === 'last')
        return 'last';
    const day = Number(value);
    return Number.isFinite(day) && day >= 1 && day <= 31 ? Math.trunc(day) : undefined;
}
export async function loadTemplates(dir) {
    const names = (await readdir(dir)).filter(name => name.endsWith('.md')).sort();
    const templates = [];
    for (const name of names) {
        const text = await readFile(join(dir, name), 'utf8');
        const parsed = parseFrontmatter(text);
        const meta = parsed.meta;
        if (!meta.id || !meta.title || !meta.cadence) {
            throw invalidInput('template ' + name + ' is missing id/title/cadence', { file: name });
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
        });
    }
    return templates;
}
export function renderTemplate(template, vars) {
    let out = template.body;
    for (const key of Object.keys(vars)) {
        out = out.split('{{' + key + '}}').join(vars[key]);
    }
    return out;
}
export function unresolvedVars(text) {
    const found = [];
    const re = /\{\{([a-zA-Z0-9_]+)\}\}/g;
    let match;
    while ((match = re.exec(text)) !== null) {
        if (!found.includes(match[1]))
            found.push(match[1]);
    }
    return found;
}
function pad(n) { return String(n).padStart(2, '0'); }
export function defaultVars(_template, args, config) {
    const now = new Date();
    const date = args.date || now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    const runId = args.runId || date + '-' + pad(now.getHours()) + pad(now.getMinutes());
    const week = args.week || isoWeekToken(now.getFullYear(), now.getMonth() + 1, now.getDate());
    const month = args.month || date.slice(0, 7);
    return {
        date,
        runId,
        week,
        month,
        workspaceRoot: args.workspaceRoot || config.workspaceRoot,
        reportRoot: config.workspaceRoot ? config.workspaceRoot.replace(/\/+$/, '') + '/reports' : '',
    };
}
