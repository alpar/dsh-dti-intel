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
import { type DtiRolePresetId } from './role-guard.js';
export { DTI_ROLE_PRESET_IDS } from './role-guard.js';
/** Every preset with a scoped skill list, including the user-facing main preset. */
export type RoleSkillKey = 'dsh-dti-intel' | DtiRolePresetId;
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
export declare const MAIN_PRESET_SKILLS: readonly string[];
export declare const ROLE_SKILLS: Readonly<Record<RoleSkillKey, readonly string[]>>;
/** Narrow an arbitrary role/config value to a key that has a skill list. */
export declare function isRoleSkillKey(value: unknown): value is RoleSkillKey;
export interface ShippedSkill {
    readonly name: string;
    readonly description: string;
    readonly body: string;
    readonly dir: string;
}
/** Parse the small YAML frontmatter the shipped skills use (name + description only). */
export declare function parseSkillDocument(text: string, dir: string): ShippedSkill | undefined;
/** Read every shipped skill once. Missing or unreadable directories yield an empty list. */
export declare function loadShippedSkills(skillsRoot: string): ShippedSkill[];
export declare function shippedSkillsRoot(): string;
interface SkillLookupOptions {
    readonly cwd?: string;
    readonly signal?: AbortSignal;
}
interface SkillCandidateLike {
    readonly name: string;
    readonly description: string;
    readonly invocation: {
        readonly modelInvocable: boolean;
        readonly userInvocable: boolean;
    };
    readonly source: string;
    readonly provider: string;
    readonly rank: number;
    readonly locator: unknown;
    readonly path?: string;
    readonly resourceBase?: {
        readonly kind: 'directory';
        readonly path: string;
    };
}
interface SkillDefinitionLike extends SkillCandidateLike {
    readonly content: string;
}
interface SkillProviderLike {
    readonly name: string;
    readonly list: (options: SkillLookupOptions) => Promise<readonly SkillCandidateLike[]>;
    readonly get: (candidate: SkillCandidateLike, options: SkillLookupOptions) => Promise<SkillDefinitionLike | undefined>;
}
/**
 * Build one role's provider over the shipped skill list. `list` filters by the
 * role allow-list; `get` re-checks it, so a hidden name cannot be loaded.
 */
export declare function createRoleSkillProvider(role: string, all: readonly ShippedSkill[], log?: {
    warn?: (message: string) => void;
}): SkillProviderLike;
