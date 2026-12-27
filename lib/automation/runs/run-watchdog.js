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
function unref(timer) {
    if (timer !== null && typeof timer === 'object') {
        const maybe = timer;
        if (typeof maybe.unref === 'function')
            maybe.unref();
    }
}
/** Minutes from a limits block, falling back when absent or nonsensical. */
export function minutesFromLimits(blocks, key, fallback) {
    for (const block of blocks) {
        if (block === null || typeof block !== 'object')
            continue;
        const raw = block[key];
        if (raw === undefined || raw === null || raw === '')
            continue;
        const value = Number(raw);
        if (Number.isFinite(value) && value > 0)
            return value;
    }
    return fallback;
}
export function createRunWatchdog(options) {
    let fired = '';
    let idleTimer;
    const fire = (reason) => {
        // The wall-clock deadline is advisory (an overrun warning), while the idle
        // deadline still has to be able to end a hung run afterwards. So a later
        // idle timeout may replace an already-fired run timeout, but never the
        // other way round and never twice.
        if (reason === 'idle_timeout') {
            if (fired === 'idle_timeout')
                return;
            fired = 'idle_timeout';
        }
        else {
            if (fired !== '')
                return;
            fired = 'run_timeout';
        }
        try {
            options.onTimeout(reason);
        }
        catch { /* the caller's abort is best-effort */ }
    };
    const wall = options.runTimeoutMinutes > 0
        ? setTimeout(() => fire('run_timeout'), options.runTimeoutMinutes * 60_000)
        : undefined;
    unref(wall);
    const armIdle = () => {
        if (options.idleTimeoutMinutes <= 0)
            return;
        if (idleTimer !== undefined)
            clearTimeout(idleTimer);
        idleTimer = setTimeout(() => fire('idle_timeout'), options.idleTimeoutMinutes * 60_000);
        unref(idleTimer);
        // Re-arming after an idle fire is the recheck's second chance: without
        // clearing the flag the next expiry is swallowed by `fire` and a run the
        // recheck chose to spare could never be ended later. A wall-clock fire is
        // kept, so an overrun keeps steering at most once.
        if (fired === 'idle_timeout')
            fired = '';
    };
    const clear = () => {
        if (wall !== undefined)
            clearTimeout(wall);
        if (idleTimer !== undefined)
            clearTimeout(idleTimer);
        idleTimer = undefined;
    };
    return { armIdle, clear, reason: () => fired };
}
