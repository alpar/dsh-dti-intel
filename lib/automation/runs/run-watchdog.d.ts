/**
 * Run watchdogs: a wall-clock deadline and an idle deadline for one run.
 *
 * A hung tool leaves `agent.whenIdle()` pending forever. The scheduler then
 * treats the run's lease as stale, re-fires the task, and two sessions end up
 * writing the same `reports/` directory. CapGen guards this with two timers in
 * its runner; this is the same idea, kept out of the runner so the run body
 * stays readable.
 *
 * Both timers are `unref`ed: a pending watchdog must never keep the host
 * process alive on its own.
 */
export interface RunWatchdogOptions {
    /** Whole-run deadline in minutes; 0 or negative disables it. */
    runTimeoutMinutes: number;
    /** "No progress" deadline in minutes; 0 or negative disables it. */
    idleTimeoutMinutes: number;
    /** Called once when either deadline expires. */
    onTimeout: (reason: RunTimeoutReason) => void;
}
export type RunTimeoutReason = 'run_timeout' | 'idle_timeout';
export interface RunWatchdog {
    /** Re-arm the idle deadline; call on every sign of progress. */
    armIdle: () => void;
    /** Cancel both deadlines. Safe to call more than once. */
    clear: () => void;
    /** Which deadline fired, or '' when none did. */
    reason: () => RunTimeoutReason | '';
}
/** Minutes from a limits block, falling back when absent or nonsensical. */
export declare function minutesFromLimits(blocks: readonly unknown[], key: string, fallback: number): number;
export declare function createRunWatchdog(options: RunWatchdogOptions): RunWatchdog;
