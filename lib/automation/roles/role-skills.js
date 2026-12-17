/**
 * Role-scoped skill catalog for DTi.
 *
 * CapGen reference: `src/agents/selected-skills-provider.ts`. Two rules are
 * carried over verbatim:
 *   1. the role prompt is a router, not the catalog — each role lists only the
 *      methods it can actually execute;
 *   2. `list()` and `get()` share one gate, so a name hidden from the catalog
 *      cannot be loaded by asking for it directly.
 *
 * DTi has no community-skill pool, so the split is by duty: a collector never
 * needs the report templates, a writer never needs the collection protocol.
 * The host's global skill providers stay untouched — this provider only serves
 * the eleven skills shipped in `preset/dsh-dti-intel/skills`.
 *
 * Fail-open: if an agent has no skills registry, or the skill directory cannot
 * be read, the plugin logs and leaves the host catalog as it was.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
export { DTI_ROLE_PRESET_IDS } from './role-guard.js';
/**
 * Which shipped skills each role may see.
 *
 * The main preset is user-facing too, so it keeps the orchestration protocol and
 * the template authoring guide. Collectors and the analyst get only what their
 * DUTIES section names; writers get the template family for their own genre.
 */
/**
 * The main preset's allow-list.
 *
 * Held in its own constant because `DtiRolePresetId` names the seven delegated
 * roles while the main preset has its own allow-list; the run line quotes both
 * from the same record without a cast.
 */
export const MAIN_PRESET_SKILLS = Object.freeze([
    'dti-orchestration',
    'dti-task-template',
    'dti-report-templates',
    'dti-pipeline-roots',
    'dti-feishu-delivery',
]);
export const ROLE_SKILLS = Object.freeze({
    'dsh-dti-intel': MAIN_PRESET_SKILLS,
    'dti-collector-cn': Object.freeze(['dti-news-protocol', 'dti-pipeline-roots']),
    'dti-collector-en': Object.freeze(['dti-news-protocol', 'dti-pipeline-roots']),
    'dti-verifier': Object.freeze([
        'dti-news-protocol',
        'dti-toolchain',
        'dti-report-templates',
        'dti-pipeline-roots',
    ]),
    'dti-analyst': Object.freeze(['dti-toolchain', 'dti-pipeline-roots']),
    'dti-daily-writer': Object.freeze([
        'dti-report-templates',
        'dti-report-daily',
        'dti-deslop',
        'dti-toolchain',
        'dti-pipeline-roots',
    ]),
    'dti-research-writer': Object.freeze([
        'dti-report-templates',
        'dti-report-research',
        'dti-deslop',
        'dti-toolchain',
        'dti-pipeline-roots',
    ]),
    'dti-painter': Object.freeze([
        'dti-report-templates',
        'dti-report-pictorial',
        'dti-deslop',
        'dti-pipeline-roots',
    ]),
});
/** Narrow an arbitrary role/config value to a key that has a skill list. */
export function isRoleSkillKey(value) {
    return typeof value === 'string' && Object.prototype.hasOwnProperty.call(ROLE_SKILLS, value);
}
/** Parse the small YAML frontmatter the shipped skills use (name + description only). */
export function parseSkillDocument(text, dir) {
    const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
    if (match === null)
        return undefined;
    const frontmatter = match[1];
    const read = (key) => {
        const line = new RegExp('^' + key + ':\\s*(.+)$', 'm').exec(frontmatter);
        return line === null ? '' : line[1].trim();
    };
    const name = read('name');
    if (name.length === 0)
        return undefined;
    return { name, description: read('description'), body: match[2], dir };
}
/** Read every shipped skill once. Missing or unreadable directories yield an empty list. */
export function loadShippedSkills(skillsRoot) {
    let entries;
    try {
        entries = readdirSync(skillsRoot);
    }
    catch {
        return [];
    }
    const skills = [];
    for (const entry of entries) {
        const dir = join(skillsRoot, entry);
        const file = join(dir, 'SKILL.md');
        if (!existsSync(file))
            continue;
        try {
            const parsed = parseSkillDocument(readFileSync(file, 'utf8'), dir);
            if (parsed !== undefined)
                skills.push(parsed);
        }
        catch {
            /* one unreadable skill must not hide the others */
        }
    }
    return skills;
}
/** Package root of the running plugin: lib/automation/<domain> -> package root. */
function packageRoot() {
    return join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
}
export function shippedSkillsRoot() {
    return join(packageRoot(), 'preset', 'dsh-dti-intel', 'skills');
}
const PROVIDER_NAME = 'dti-role-skills';
/**
 * Build one role's provider over the shipped skill list. `list` filters by the
 * role allow-list; `get` re-checks it, so a hidden name cannot be loaded.
 */
export function createRoleSkillProvider(role, all, log) {
    const allowed = new Set(isRoleSkillKey(role) ? ROLE_SKILLS[role] : []);
    const visible = all.filter(skill => allowed.has(skill.name));
    const byName = new Map(visible.map(skill => [skill.name, skill]));
    if (visible.length !== allowed.size) {
        const missing = [...allowed].filter(name => !byName.has(name));
        if (missing.length > 0)
            log?.warn?.(`dti-role-skills: ${role} 缺少 skill 文件：${missing.join('、')}`);
    }
    const candidateOf = (skill) => ({
        name: skill.name,
        description: skill.description,
        invocation: { modelInvocable: true, userInvocable: true },
        source: 'custom',
        provider: PROVIDER_NAME,
        rank: 0,
        locator: { name: skill.name },
        path: join(skill.dir, 'SKILL.md'),
        resourceBase: { kind: 'directory', path: skill.dir },
    });
    return {
        name: PROVIDER_NAME,
        async list() {
            return visible.map(candidateOf);
        },
        async get(candidate) {
            const skill = byName.get(candidate.name);
            if (skill === undefined)
                return undefined;
            return { ...candidateOf(skill), content: skill.body };
        },
    };
}
