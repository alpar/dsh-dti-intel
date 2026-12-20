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
 * Failure posture: fail closed before the first model request. The `agent/pre-step`
 * waterfall rejects a DTI-preset step unless that session converged cleanly
 * (host `tools.restrict` + `view` present). A host without the restrict face is
 * refused instead of silently keeping the full inherited surface.
 */
import { type DtiRolePresetId, type GuardContextLike } from './role-guard.js';
export { DTI_ROLE_PRESET_IDS } from './role-guard.js';
/** Retrieval capability is the Source Gateway trio. */
export declare const SOURCE_GATEWAY_TOOLS: readonly ["dti_source_state", "dti_source_call", "dti_source_call_batch"];
/** Host web search (dsh-tool-web) is given directly to retrieval roles, not via the gateway. */
export declare const HOST_WEB_TOOLS: readonly ["web_search"];
/** collector-cn also gets the host web_fetch tool (dsh-tool-web fetch:true on its preset). */
export declare const HOST_WEB_FETCH_TOOLS: readonly ["web_fetch"];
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
 * Legacy hosts with view() use an allow/deny intersection; DSH 0.3 uses
 * getAll(agent) and denies every visible name outside the allow-list. Any
 * missing/error face returns allowFailed and the pre-step gate rejects the step.
 */
export declare function restrictRoleAgentTools(agent: RoleAgentLike | undefined, allowTools: readonly string[], onRelease?: (release: () => void) => void): RoleToolSurfaceResult;
/**
 * Converge the root (lead) session's inherited tool layer to the lead allow-list.
 * Same path as a role; a missing restrict/view/getAll face sets allowFailed so
 * the pre-step gate refuses the step instead of running with the full surface.
 */
export declare function restrictRootAgentTools(agent: RoleAgentLike | undefined, onRelease?: (release: () => void) => void): RoleToolSurfaceResult;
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
