/**
 * Shared contracts for DTi's source (data-source) tool system — Phase 1.
 *
 * These types are the single source of truth for the later gateway and page
 * layers. The gateway, adapters and console are not wired yet.
 */
export declare const SOURCE_ACTIONS: readonly ["search", "fetch", "latest"];
export type SourceAction = (typeof SOURCE_ACTIONS)[number];
export type SourceKind = 'search' | 'news' | 'code' | 'paper' | 'social' | 'feed' | 'data' | 'tender' | 'patent';
/** Data sources are always authorized through retrieval; script is not a source need. */
export type SourceCapability = 'retrieval';
/** Every non-skip call/adapter error, plus gateway rejections. */
export declare const SOURCE_ERROR_KINDS: readonly ["unknown_source", "role_unknown", "action_not_allowed", "invalid_args", "disabled", "role_not_granted", "capability_denied", "credential_missing", "budget_exhausted", "temporarily_blocked", "rate_limited", "auth", "quota", "blocked", "timeout", "network", "bad_response", "config", "not_found", "unknown"];
export type SourceErrorKind = (typeof SOURCE_ERROR_KINDS)[number];
/** Observation errors admit the legacy 'partial' status as its own kind. */
export type ObservationErrorKind = SourceErrorKind | 'partial';
export type ObservationOutcome = 'ok' | 'partial' | 'fail' | 'skip';
export type ObservationOrigin = 'gateway' | 'legacy';
export type SourceStateName = 'unknown' | 'ok' | 'degraded' | 'fail';
export type TransitionBy = 'auto' | 'probe' | 'manual' | 'half-open' | 'switch';
export interface ProbeSpec {
    readonly label: string;
    /** Fixed URL for fetch-only sources (webfetch): the prober has no url otherwise. */
    readonly url?: string;
}
export interface SourceAdapterSpec {
    readonly kind: 'rss' | 'json' | 'html' | 'search' | 'script' | 'xml' | 'none';
    readonly ref: string;
}
export interface SourceDef {
    readonly id: string;
    readonly name: string;
    readonly kind: SourceKind;
    readonly description: string;
    readonly need: SourceCapability;
    readonly actions: readonly SourceAction[];
    readonly adapter: SourceAdapterSpec;
    readonly credentials: readonly string[];
    readonly probe: ProbeSpec | null;
    /** Regex (or literal fallback) matched against legacy source_health names. */
    readonly aliases: readonly string[];
    readonly defaultRoles: readonly string[];
    /** Hard authorization ceiling: roles in source_settings.roles must be a subset. */
    readonly grantableRoles: readonly string[];
    /** Hosts the source may contact; every fetch URL must stay inside this set. */
    readonly allowedHosts: readonly string[];
}
export interface SourceItem {
    title: string;
    url: string;
    source: string;
    publishedAt?: string | null;
    summary?: string;
    lang?: string;
    tier?: 'official' | 'media' | 'aggregator' | 'community';
    author?: string;
    /** Structured notice metadata for monitor sources (tender-cn). */
    noticeType?: string;
    noticeTypeCode?: string;
    province?: string;
    city?: string;
    platform?: string;
    firstPublishAt?: string | null;
    firstPublishUrl?: string | null;
    firstPublishEvidence?: string | null;
    publishedAtConfidence?: 'high' | 'medium' | 'low' | 'unknown';
    uncertainty?: 'high' | 'medium' | 'low' | 'unknown';
}
export interface ProbeResult {
    at: string;
    ok: boolean;
    ms: number;
    detail: string;
    kind?: string;
}
export interface SourceProbeRecord {
    sourceId: string;
    last: ProbeResult | null;
    log: ProbeResult[];
}
export interface SourceSettingsRecord {
    sourceId: string;
    enabled: boolean;
    roles: string[];
    budget: number;
    updatedAt: string;
}
export interface SourceMetaRecord {
    revision: number;
    /** Ids of runs whose legacy source_health was already imported (idempotent). */
    legacyImportedRunIds: string[];
    updatedAt: string;
}
export interface SourceObservationRecord {
    runId: string;
    sourceId: string;
    role: string;
    settingsRevision: number;
    at: string;
    ok: number;
    fail: number;
    skip: number;
    partial: number;
    count: number;
    calls: number;
    msTotal: number;
    errorKinds: Record<string, number>;
    lastError?: {
        kind: string;
        message: string;
        at: string;
    };
    origin: ObservationOrigin;
}
export interface SourceTransition {
    at: string;
    from: SourceStateName;
    to: SourceStateName;
    by: TransitionBy;
    note?: string;
}
export interface SourceStateRecord {
    sourceId: string;
    state: SourceStateName;
    since: string;
    consecutiveOk: number;
    failStreak: number;
    cooldownUntil: string | null;
    cooldownMs: number;
    recovering: boolean;
    halfOpenInFlight: boolean;
    halfOpenOwner: string | null;
    halfOpenLeaseUntil: string | null;
    lastTransition: SourceTransition | null;
}
export interface SourceStateLogRecord {
    sourceId: string;
    at: string;
    from: SourceStateName;
    to: SourceStateName;
    by: TransitionBy;
    note?: string;
}
