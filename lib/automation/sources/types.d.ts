/**
 * Shared contracts for DTi's source (data-source) tool system — Phase 1.
 *
 * These types are the single source of truth for the later gateway and page
 * layers. The gateway, adapters and console are not wired yet.
 */
export declare const SOURCE_ACTIONS: readonly ["search", "fetch", "latest"];
export type SourceAction = (typeof SOURCE_ACTIONS)[number];
export type SourceKind = 'search' | 'news' | 'code' | 'paper' | 'social' | 'feed' | 'data' | 'tender' | 'patent';
/**
 * What a source is for, as the settings console groups it.
 *
 * `kind` answers what the adapter talks to (rss, html, json); this answers which
 * half of the product the source serves. A news feed and a tender notice board
 * can share an adapter kind, so grouping off `kind` would split them by
 * implementation instead of by purpose. Monitoring sources are the ones a
 * watch-list task reads; everything else feeds the daily / weekly reports.
 */
export type SourceGroup = 'news' | 'tender' | 'patent';
/**
 * How a source is actually read.
 *
 * `auto` sources are fetched by the plugin's own adapter: the gateway calls them
 * directly and a probe means something. `manual` sources are real channels the
 * plugin cannot call — captcha walls, SPA-only portals, paid member APIs. They
 * are registered so the console can switch, authorize and annotate them (and so
 * the coverage list is data, not prose in another source's description), but
 * their notices arrive through web_fetch on links the collector already found.
 * A probe on a manual source reports "no automated channel" instead of a
 * failure, because nothing is broken.
 */
export type SourceAccess = 'auto' | 'manual';
/** Grouping rule: monitoring kinds are their own groups, the rest are news. */
export declare function sourceGroupOf(kind: SourceKind): SourceGroup;
/** Data sources are always authorized through retrieval; script is not a source need. */
export type SourceCapability = 'retrieval';
/** Every non-skip call/adapter error, plus gateway rejections. */
export declare const SOURCE_ERROR_KINDS: readonly ["unknown_source", "role_unknown", "action_not_allowed", "invalid_args", "disabled", "role_not_granted", "capability_denied", "credential_missing", "budget_exhausted", "temporarily_blocked", "rate_limited", "auth", "quota", "blocked", "timeout", "network", "bad_response", "config", "not_found", "unknown", "manual_access"];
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
    /**
     * How the probe runs.
     *
     * `adapter` (default) calls the source through its adapter. `entries` checks
     * the saved entry-page list instead of touching the network — the only
     * meaningful check for a manual channel, which has nothing callable.
     */
    readonly via?: 'adapter' | 'entries';
}
export interface SourceAdapterSpec {
    readonly kind: 'rss' | 'json' | 'html' | 'search' | 'script' | 'xml' | 'none';
    readonly ref: string;
}
export interface SourceDef {
    readonly id: string;
    readonly name: string;
    readonly kind: SourceKind;
    /** Which half of the product this source serves; see {@link SourceGroup}. */
    readonly group: SourceGroup;
    /** How notices are read; see {@link SourceAccess}. Defaults to `auto`. */
    readonly access: SourceAccess;
    /**
     * Entry pages a manual source starts with.
     *
     * Seeded into the row's editable list on first read so the console opens with
     * a useful coverage list instead of an empty box; the user owns it after that.
     */
    readonly entryUrls?: readonly string[];
    /**
     * Display name per entry URL.
     *
     * The console shows a site name, and a fetched page title varies per portal,
     * so the shipped addresses carry curated names. An address the user adds has
     * none: it falls back to its fetched title, then to the host.
     */
    readonly entryNames?: Readonly<Record<string, string>>;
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
/** What one entry page returned on its last real fetch. */
export interface EntryProbeRecord {
    url: string;
    /** Site name shown in the list: stored label, else page title, else host. */
    name: string;
    /** ok only when the page gave real text; `empty` is a 200 with no article. */
    status: 'ok' | 'empty' | 'fail';
    at: string;
    httpStatus: number | null;
    ms: number;
    chars: number;
    title: string | null;
    kind: string | null;
    detail: string;
    /** HTTP attempts this verdict took; absent on records written before retries. */
    attempts?: number;
    /** `http` for a plain fetch, `render` when a headless browser supplied the text. */
    mode?: 'http' | 'render';
}
export interface SourceProbeRecord {
    sourceId: string;
    last: ProbeResult | null;
    log: ProbeResult[];
    /** Last fetch result per entry URL; absent until the list has been probed. */
    entries?: Record<string, EntryProbeRecord>;
    entriesAt?: string;
}
export interface SourceSettingsRecord {
    sourceId: string;
    enabled: boolean;
    roles: string[];
    budget: number;
    /**
     * Entry points for a source that has no search API of its own.
     *
     * Owned by the user and edited in the source detail: the collector fetches
     * these with web_fetch instead of calling the source, so the list is what
     * "covers" the channel rather than an adapter.
     */
    entryUrls: string[];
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
