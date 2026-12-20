export const FAIL_RATE = 0.5;
export const RECOVER_RATE = 0.8;
export const FAIL_COOLDOWN_MS = 30 * 60 * 1000;
export const MAX_COOLDOWN_MS = 6 * 60 * 60 * 1000;
export const HALF_OPEN_LEASE_MS = 60 * 1000;
export function createUnknownSourceState(sourceId, at) {
    return {
        sourceId,
        state: 'unknown',
        since: at,
        consecutiveOk: 0,
        failStreak: 0,
        cooldownUntil: null,
        cooldownMs: FAIL_COOLDOWN_MS,
        recovering: false,
        halfOpenInFlight: false,
        halfOpenOwner: null,
        halfOpenLeaseUntil: null,
        lastTransition: null,
    };
}
function addMs(at, ms) {
    const t = Date.parse(at);
    return new Date((Number.isFinite(t) ? t : Date.now()) + ms).toISOString();
}
function baseByRate(rate) {
    if (rate === null || !Number.isFinite(rate))
        return 'unknown';
    if (rate < FAIL_RATE)
        return 'fail';
    if (rate < RECOVER_RATE)
        return 'degraded';
    return 'ok';
}
/** Move to a state; entering fail arms the base cooldown. */
function enterState(prev, to, at, by) {
    const s = to === 'fail' && prev.state !== 'fail'
        ? {
            ...prev,
            cooldownMs: FAIL_COOLDOWN_MS,
            cooldownUntil: addMs(at, FAIL_COOLDOWN_MS),
            halfOpenInFlight: false,
            halfOpenOwner: null,
            halfOpenLeaseUntil: null,
        }
        : prev;
    if (s.state === to)
        return s;
    return {
        ...s,
        state: to,
        since: at,
        lastTransition: { at, from: prev.state, to, by },
    };
}
export function cooldownElapsed(state, at) {
    if (state.cooldownUntil === null)
        return true;
    return Date.parse(at) >= Date.parse(state.cooldownUntil);
}
export function leaseExpired(state, at) {
    if (!state.halfOpenInFlight || state.halfOpenLeaseUntil === null)
        return false;
    return Date.parse(at) >= Date.parse(state.halfOpenLeaseUntil);
}
/** True only for the single half-open attempt after a fail cooldown has elapsed. */
export function canStartHalfOpen(state, at) {
    return state.state === 'fail' && !state.halfOpenInFlight && cooldownElapsed(state, at);
}
export function reduceSourceState(prev, event) {
    const at = event.at;
    if (event.type === 'observation') {
        if (event.outcome === 'skip')
            return prev;
        const isOk = event.outcome === 'ok';
        const counted = {
            ...prev,
            consecutiveOk: isOk ? prev.consecutiveOk + 1 : 0,
            failStreak: isOk ? 0 : prev.failStreak + 1,
        };
        const base = baseByRate(event.rate);
        if (prev.state === 'unknown') {
            if (base === 'unknown')
                return counted;
            return enterState(counted, base, at, 'auto');
        }
        if (prev.state === 'ok') {
            if (prev.recovering) {
                if (isOk)
                    return { ...counted, recovering: false };
                return enterState({ ...counted, recovering: false }, 'degraded', at, 'auto');
            }
            if (!isOk) {
                const to = counted.failStreak >= 2 || (event.rate !== null && event.rate < FAIL_RATE)
                    ? 'fail'
                    : 'degraded';
                return enterState(counted, to, at, 'auto');
            }
            if (base === 'fail')
                return enterState(counted, 'fail', at, 'auto');
            if (base === 'degraded')
                return enterState(counted, 'degraded', at, 'auto');
            return counted;
        }
        if (prev.state === 'degraded') {
            if (isOk) {
                if (base === 'fail')
                    return enterState(counted, 'fail', at, 'auto');
                if (counted.consecutiveOk >= 2)
                    return enterState(counted, 'ok', at, 'auto');
                return counted;
            }
            const to = counted.failStreak >= 2 || (event.rate !== null && event.rate < FAIL_RATE)
                ? 'fail'
                : 'degraded';
            return enterState(counted, to, at, 'auto');
        }
        // fail: ordinary observations do not lift it; only probe/half-open do.
        return counted;
    }
    if (event.type === 'probe') {
        if (event.ok) {
            const recovered = {
                ...prev,
                consecutiveOk: 1,
                failStreak: 0,
                cooldownUntil: null,
                cooldownMs: FAIL_COOLDOWN_MS,
                recovering: true,
                halfOpenInFlight: false,
                halfOpenOwner: null,
                halfOpenLeaseUntil: null,
            };
            return enterState(recovered, 'ok', at, 'probe');
        }
        const cooldownMs = Math.max(prev.cooldownMs, FAIL_COOLDOWN_MS);
        const failed = {
            ...prev,
            consecutiveOk: 0,
            failStreak: prev.failStreak + 1,
            cooldownUntil: addMs(at, cooldownMs),
            cooldownMs,
            recovering: false,
            halfOpenInFlight: false,
            halfOpenOwner: null,
            halfOpenLeaseUntil: null,
        };
        return enterState(failed, 'fail', at, 'probe');
    }
    if (event.type === 'half-open-start') {
        if (!canStartHalfOpen(prev, at))
            return prev;
        return {
            ...prev,
            halfOpenInFlight: true,
            halfOpenOwner: event.owner ?? 'gateway',
            halfOpenLeaseUntil: addMs(at, HALF_OPEN_LEASE_MS),
        };
    }
    if (event.type === 'half-open-result') {
        if (!prev.halfOpenInFlight)
            return prev;
        if (event.ok) {
            const ok = {
                ...prev,
                halfOpenInFlight: false,
                halfOpenOwner: null,
                halfOpenLeaseUntil: null,
                cooldownUntil: null,
                cooldownMs: FAIL_COOLDOWN_MS,
                consecutiveOk: 1,
                failStreak: 0,
                recovering: false,
            };
            return enterState(ok, 'degraded', at, 'half-open');
        }
        const cooldownMs = Math.min(Math.max(prev.cooldownMs, FAIL_COOLDOWN_MS) * 2, MAX_COOLDOWN_MS);
        const failed = {
            ...prev,
            halfOpenInFlight: false,
            halfOpenOwner: null,
            halfOpenLeaseUntil: null,
            cooldownMs,
            cooldownUntil: addMs(at, cooldownMs),
            consecutiveOk: 0,
            failStreak: prev.failStreak + 1,
            recovering: false,
        };
        return enterState(failed, 'fail', at, 'half-open');
    }
    // half-open-expire: a crashed/abandoned lease counts as a failed half-open attempt.
    if (!leaseExpired(prev, at))
        return prev;
    const cooldownMs = Math.min(Math.max(prev.cooldownMs, FAIL_COOLDOWN_MS) * 2, MAX_COOLDOWN_MS);
    return {
        ...prev,
        halfOpenInFlight: false,
        halfOpenOwner: null,
        halfOpenLeaseUntil: null,
        cooldownMs,
        cooldownUntil: addMs(at, cooldownMs),
        consecutiveOk: 0,
        failStreak: prev.failStreak + 1,
        recovering: false,
    };
}
