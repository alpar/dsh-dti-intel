/** The structural slice of a host table this plugin uses. */
export interface DomainTable {
    get(key: string): unknown;
    put(key: string, value: unknown): Promise<void>;
    delete(key: string): Promise<void>;
    entries(): IterableIterator<[string, unknown]>;
}
/**
 * The structural slice of an opened domain this plugin uses.
 *
 * The host's domain exposes tables through `table(name)`; the JSON fallback
 * exposes a `tables` record. Both shapes are accepted here, because reading
 * `tables.runs` off a host domain silently answered undefined and the runs
 * list reported zero records while the file held them.
 */
export interface DomainHandle {
    readonly name: string;
    readonly tables?: Record<string, DomainTable>;
    table?(name: string): DomainTable | undefined;
    close(): Promise<void>;
}
/** What a caller gets: the handle when the host serves the domain. */
export interface DomainAccess {
    /**
     * Whether this host serves the domain at all, decided synchronously from the
     * service lookup. Callers that must choose a storage mode before any await
     * use this instead of {@link available}, which only becomes true once the
     * async open has settled.
     */
    readonly served: boolean;
    /**
     * One table from the already-opened domain, or undefined.
     *
     * The name says `OrUndefined` because that is the whole contract: a domain
     * that has not opened yet answers undefined rather than throwing. Callers
     * must handle it — the bug this replaced read `tables.runs` off an unopened
     * domain, got undefined, and reported zero runs while the file held them.
     *
     * Synchronous on purpose: a store constructed before the open settles must
     * not be handed a handle that swaps underneath it, or its first read would
     * see an empty table and its first write would replace real data.
     */
    tableOrUndefined(name: string): unknown;
    /** False when the host has no `storageDomain` service or opening failed. */
    readonly available: boolean;
    /** The opened domain, or undefined when unavailable. */
    readonly domain: DomainHandle | undefined;
    /** Resolve once the open attempt has settled (success or failure). */
    ready(): Promise<void>;
    /** Close the domain; safe to call when it was never opened. */
    dispose(): Promise<void>;
}
/** Minimal context shape: only the service lookup is used. */
export interface DomainHostContext {
    get?: (name: string) => unknown;
    logger?: {
        warn?: (message: string) => void;
        error?: (message: string) => void;
    };
}
export declare function openDomainAccess(ctx: DomainHostContext): DomainAccess;
