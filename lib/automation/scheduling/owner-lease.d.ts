/** Lease record written by one candidate. */
export interface OwnerRecord {
    ownerId: string;
    profileKey?: string;
    fencingToken: number;
    expiresAt: number;
    updatedAt: number;
}
export interface OwnerLeaseOptions {
    /** Directory holding one subdirectory per candidate. */
    directory: string;
    /** Stable id of this process. */
    ownerId: string;
    /** Lease TTL in ms. */
    leaseMs: number;
    profileKey?: string;
    now?: () => number;
}
export interface OwnerLease {
    /** Claim the lease, or take it over once the incumbent expiry has passed. */
    acquire(): Promise<boolean>;
    /** Extend this process's claim; false means the lease was lost. */
    renew(): Promise<boolean>;
    /** Give the lease up (best-effort). */
    release(): Promise<void>;
    /** Current holder, if any. */
    holder(): Promise<OwnerRecord | undefined>;
    /** True while this process holds an unexpired claim. */
    isOwner(): Promise<boolean>;
    /** This process's id. */
    readonly ownerId: string;
}
export declare function createOwnerLease(options: OwnerLeaseOptions): OwnerLease;
