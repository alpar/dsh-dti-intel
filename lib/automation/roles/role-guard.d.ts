/**
 * DTI role tool guard. Fail-open by identity, fail-closed on match.
 *
 * CapGen uses a 690-line policy layer tied to its own family-row tools. DTI
 * needs only the portable core: the subagent roles declared in the preset patch
 * each mount `tool-subagent-control` (welding `interrupt_agent`/`list_agents`)
 * and `tool-fs` with write/edit. Persona says "subagent, no downstream, no report
 * writing" but that is a soft constraint. This guard makes the two dangerous
 * capabilities a hard boundary, matching CapGen's `roleSiblingGuardReasonFor`.
 *
 * Identity has two sources, resolved in order:
 *   1. `agentPresets.composedPreset(agent.ctx)` — the composed preset name.
 *   2. the runtime activation name from `ctx.subagents.namesOf(agent).self`.
 * If neither source can be read, the guard returns undefined (allow) so it
 * never breaks an unrecognized session.
 */
export declare const DTI_ROLE_PRESET_IDS: readonly ["dti-collector-cn", "dti-collector-en", "dti-verifier", "dti-analyst", "dti-daily-writer", "dti-research-writer", "dti-painter"];
export type DtiRolePresetId = (typeof DTI_ROLE_PRESET_IDS)[number];
/** The user-facing DTi preset; the only root that gets the lead tool surface. */
export declare const DTI_ROOT_PRESET_ID = "dsh-dti-intel";
/** Tools welded by `tool-subagent-control` that a subagent must not use on peers. */
export declare const SIBLING_DENIED_TOOLS: readonly ["interrupt_agent", "list_agents"];
/** Filesystem write verbs a subagent must not call; it returns refs via messages. */
export declare const SUBAGENT_WRITE_DENIED_TOOLS: readonly ["write", "edit", "apply_patch"];
/** Shell tools a subagent must not call at all: its artifacts go through host tools. */
export declare const SUBAGENT_SHELL_DENIED_TOOLS: readonly ["bash", "pwsh", "run_code"];
/**
 * PTC program tool mounted by the host computer-use plugin into the calling
 * agent's own scope. `tools.restrict()` never filters it (the same reason
 * `run_code` is exempted from the allow-list), so only the execution guard can
 * deny it. It runs arbitrary Node with workspace filesystem access, which let
 * verifier/analyst re-read plugin source and historical runs step after step.
 */
export declare const SUBAGENT_PTC_DENIED_TOOLS: readonly ["cua_run_code"];
/** Roles whose job is bounded to the current run's artifacts: no PTC program tool. */
export declare const SCRIPT_ONLY_ROLES: readonly DtiRolePresetId[];
/** Roles that may only read inside the session workspace (no plugin source or old runs). */
export declare const WORKSPACE_READ_ROLES: readonly DtiRolePresetId[];
/** Tools an unattended run may not call at all: nobody is there to answer. */
export declare const UNATTENDED_BLOCKED_TOOLS: readonly ["ask_user_question"];
/** Shell-family tools whose escalation arguments are refused unattended. */
export declare const UNATTENDED_SHELL_TOOLS: readonly ["bash", "pwsh", "run_code"];
export interface ToolExecutionLike {
    name?: unknown;
    agent?: unknown;
    /** Tool arguments, used to spot a sandbox-escalation request. */
    arguments?: unknown;
}
type GuardReason = (execution: ToolExecutionLike) => string | undefined;
export interface GuardContextLike {
    root?: unknown;
    get?: (name: string) => unknown;
    tools?: unknown;
    effect?: (fn: () => unknown, label?: string) => unknown;
}
/**
 * Shared key for the "install once per application" registrations.
 *
 * Cordis 3 exposed `ctx.root` as a plain accessor; Cordis 4 (DSH 0.3) moved the
 * root context to the `Context.root` symbol. On the newer host a plain property
 * read goes through the context proxy and throws
 * `cannot get property "root" without inject`, which aborted the whole plugin
 * apply. Read it defensively and fall back to a service object that every mount
 * of this package shares, so the once-per-application intent survives either
 * shape.
 */
export declare function installScopeOf(ctx: unknown, shared?: unknown): object | undefined;
/**
 * Resolve the subagent role claim from either identity source; only a known role wins.
 * Exported so the create-time tool-surface policy reuses exactly one identity
 * resolver — two resolvers would drift and converge different sessions.
 */
export declare function roleClaimOf(ctx: GuardContextLike | undefined, agent: unknown): string | undefined;
/**
 * Resolve either the root preset or a delegated role for tool-surface convergence.
 * Kept separate from `roleClaimOf` so the call-level role guard stays scoped to
 * delegated roles (the lead must keep its file/ask-user tools).
 */
export declare function surfacePresetOf(ctx: GuardContextLike | undefined, agent: unknown): string | undefined;
/**
 * Unattended policy, CapGen's `policy.js` trimmed to DTI's business.
 *
 * A scheduled run has no one to answer a question and no business escalating its
 * own sandbox: both would stall or over-reach silently. Writing files is NOT
 * blocked here — the lead writes the report — which is where this deliberately
 * departs from CapGen, whose reports are assembled by the service instead.
 */
export declare function unattendedGuardReasonFor(execution: ToolExecutionLike): string | undefined;
/** Pure decision function, exported for tests. Returns a denial string or undefined. */
export declare function roleGuardReasonFor(ctx: GuardContextLike | undefined): GuardReason;
/** Install the guard once per application scope. Uses ctx.effect for cleanup when available. */
export declare function registerRoleGuard(ctx: GuardContextLike | undefined): boolean;
export {};
