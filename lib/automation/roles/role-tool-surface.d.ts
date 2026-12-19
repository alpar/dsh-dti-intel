/**
 * DTi role tool surfaces — the create-time half of the role boundary.
 *
 * Ported from CapGen `src/agents/role-tool-policy.ts`. Its claim is the one this
 * module keeps: a role preset's own rows register scoped tools, while host-global
 * tools are intersected with an explicit allow-list, so a newly installed host
 * tool cannot leak into a leaf role and inflate every request's tool schema.
 *
 * `tools.restrict({ allow })` only governs inherited (global / ancestor) layers;
 * registrations made in the role's own scope stay visible. That is why the allow
 * list may name both scoped and global tools: `restrictableNames` filters it down
 * to the global subset, and a scoped name is simply absent from that set.
 *
 * Identity is the preset id, resolved through `role-guard.ts#roleClaimOf`. Two
 * moments converge it:
 *   - `agent/created`: the session was created with its preset already composed;
 *   - `agent-preset/selected`: a session switched preset after creation.
 *
 * Failure posture: fail open. A host without the `restrict` face, or without the
 * pre-restriction `view`, keeps the full surface and records why, so a missing
 * optimization never breaks an unattended run.
 */
import { type DtiRolePresetId, type GuardContextLike } from './role-guard.js';
export { DTI_ROLE_PRESET_IDS } from './role-guard.js';
/**
 * Intended surface per role, derived from each persona's DUTIES section:
 *   - collectors gather candidates from both language pools;
 *   - the verifier re-checks sources, so it keeps retrieval but not the broad aggregators;
 *   - the analyst is forbidden from fetching data ("不得取数"), so it gets no web tool;
 *   - both writers only compose from `analysis.json` / `verified_items.json`.
 *   - the painter only draws pictures for a finished pictorial and reports back, so
 *     it gets the file+message face without retrieval, like the writers.
 */
export declare const ROLE_TOOL_ALLOW: Readonly<Record<DtiRolePresetId, readonly string[]>>;
/**
 * Tools the lead (root) keeps from the host-global layer.
 *
 * The lead orchestrates, reviews and delivers: it needs the messaging pair, the
 * spawn tools, file tools for merging writer output, search-free review tools,
 * the todo board, and the automation tools it mounts itself. Everything else a
 * profile-wide plugin adds (MCP integrations, image generators, other team
 * boards) is denied. Scoped rows registered by the preset are not affected —
 * `restrictableNames` only covers inherited layers.
 */
export declare const ROOT_TOOL_ALLOW: readonly string[];
/** Allow-list keys in declaration order; kept as one export so tests assert coverage. */
export declare const DTI_ROLE_ALLOW_KEYS: readonly DtiRolePresetId[];
export interface RoleToolSurfaceResult {
    outcome: 'restricted' | 'unavailable' | 'skipped';
    /** Global tools kept by the allow-list. */
    allowedGlobals: string[];
    /** Global tools hidden by the allow-list. */
    removedGlobals: string[];
    /** True when the allow-list could not be computed (no pre-restriction view). */
    allowFailed: boolean;
}
export interface RoleAgentLike {
    ctx?: unknown;
    session?: unknown;
}
/**
 * Apply one role's allow-list to the agent's inherited tool layers.
 *
 * An empty intersection is expressed as a deny of every restrictable name:
 * `restrict({ allow: [] })` is rejected by the host as an empty filter.
 */
export declare function restrictRoleAgentTools(agent: RoleAgentLike | undefined, allowTools: readonly string[]): RoleToolSurfaceResult;
/**
 * Converge the root (lead) session's inherited tool layer to the lead allow-list.
 * Same shape as the role path: an allow-list over `restrictableNames`, scoped
 * rows untouched, and a missing view/restrict face fails open with `allowFailed`.
 */
export declare function restrictRootAgentTools(agent: RoleAgentLike | undefined): RoleToolSurfaceResult;
/** One convergence is recorded per session so tests and logs can assert what happened. */
export interface RoleToolSurfaceProbe extends RoleToolSurfaceResult {
    agentId: string | undefined;
    presetId: string;
}
export declare function roleToolSurfaceProbes(): RoleToolSurfaceProbe[];
/** Test-only: clears the readout and the per-session dedupe table. */
export declare function resetRoleToolSurfaceProbes(): void;
export interface SurfaceContextLike extends GuardContextLike {
    on?: (...args: unknown[]) => unknown;
    logger?: {
        warn?: (message: string) => void;
    };
}
/**
 * Install the role tool-surface policy once per application scope.
 *
 * Returns true when a listener set is installed, false when the host offers no
 * `on` or the same scope was already handled.
 */
export declare function registerRoleToolSurface(ctx: SurfaceContextLike | undefined): boolean;
