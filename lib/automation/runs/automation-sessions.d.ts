/** Mark one session as belonging to a live automation run. */
export declare function markAutomationSession(value: unknown): string;
/** Forget one session, once its run has settled. */
export declare function unmarkAutomationSession(value: unknown): void;
/** Whether this session belongs to a live automation run. */
export declare function hasAutomationSession(value: unknown): boolean;
/** Drop every registration; used when the plugin unloads. */
export declare function clearAutomationSessions(): void;
