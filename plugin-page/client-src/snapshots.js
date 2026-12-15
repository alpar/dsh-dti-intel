  // ---------------------------------------------------------------------------
  // Offline snapshots: the last successful payload per path, kept in
  // localStorage so a reload paints something before the first fetch resolves.
  //
  // Only display fields are stored. SNAPSHOT_BLOCKED_KEY drops tokens, prompts,
  // HTML and raw text: a snapshot is a cache, not a second copy of the data.
  // ---------------------------------------------------------------------------
  const SNAPSHOT_VERSION = 1;
  const SNAPSHOT_KEY_PREFIX = 'dti.page.snapshot.v1';
  const SNAPSHOT_TTL_MS = 10 * 60 * 1000; // 10 minutes
  const SNAPSHOT_MAX_BYTES = 200 * 1024; // one snapshot entry, serialised length
  // Snapshot only carries display fields: never tokens, prompts, HTML or raw text.
  const SNAPSHOT_BLOCKED_KEY = /^(?:token|accessToken|refreshToken|secret|password|passwd|apiKey|apikey|authorization|cookie|setCookie|webhook|webhookUrl|prompt|instruction|html|raw|rawHtml|content|body|markdown|text|stack)$/i;

  let lastWarmAt = 0;
  let warmStarted = false;
  let lastTabClickAt = 0;
  let pageBootAt = 0;

  function nowMs() {
    try {
      if (typeof performance !== 'undefined' && performance && typeof performance.now === 'function') return performance.now();
    } catch {}
    return Date.now();
  }
  pageBootAt = nowMs();

  /** Clicking a tab is the start of the first-open measurement. */
  function markTabClick() { lastTabClickAt = nowMs(); }

  function snapshotKey(path) {
    return path == null || path === '' ? SNAPSHOT_KEY_PREFIX : SNAPSHOT_KEY_PREFIX + ':' + String(path);
  }

  function storageGet(key) {
    try { return typeof localStorage !== 'undefined' && localStorage ? localStorage.getItem(key) : null; } catch { return null; }
  }
  function storageSet(key, value) {
    try { if (typeof localStorage !== 'undefined' && localStorage) { localStorage.setItem(key, value); return true; } } catch {}
    return false;
  }
  function storageRemove(key) {
    try { if (typeof localStorage !== 'undefined' && localStorage) localStorage.removeItem(key); } catch {}
  }

  /** Deep copy with sensitive/raw keys removed and long values truncated. */
  function sanitizeSnapshotValue(value, depth) {
    if (value == null) return value;
    if (typeof value === 'string') return value.length > 2048 ? value.slice(0, 2048) + '…' : value;
    if (typeof value === 'number' || typeof value === 'boolean') return value;
    if (depth > 5) return undefined;
    if (Array.isArray(value)) {
      const rows = [];
      for (const item of value.slice(0, 120)) {
        const clean = sanitizeSnapshotValue(item, depth + 1);
        if (clean !== undefined) rows.push(clean);
      }
      return rows;
    }
    if (typeof value === 'object') {
      const out = {};
      for (const name of Object.keys(value)) {
        if (SNAPSHOT_BLOCKED_KEY.test(name)) continue;
        const clean = sanitizeSnapshotValue(value[name], depth + 1);
        if (clean !== undefined) out[name] = clean;
      }
      return out;
    }
    return undefined;
  }

  /** readSnapshot(path[, now]) -> cached display payload, or undefined when absent/expired. */
  function readSnapshot(path, now) {
    try {
      const raw = storageGet(snapshotKey(path));
      if (!raw) return undefined;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.v !== SNAPSHOT_VERSION || typeof parsed.at !== 'number') return undefined;
      const stamp = now === undefined ? Date.now() : Number(now);
      if (!Number.isFinite(stamp)) return undefined;
      if (stamp - parsed.at > SNAPSHOT_TTL_MS) { storageRemove(snapshotKey(path)); return undefined; }
      return parsed.data;
    } catch { return undefined; }
  }

  /** writeSnapshot(path, data[, now]) -> true when written; false when empty/oversize. */
  function writeSnapshot(path, data, now) {
    try {
      // Measure the incoming payload first: an oversize response is rejected
      // outright, never shrunk into a "valid" snapshot by field scrubbing.
      const original = JSON.stringify(data);
      if (!original || original.length > SNAPSHOT_MAX_BYTES) return false;
      const clean = sanitizeSnapshotValue(data, 0);
      const payload = { v: SNAPSHOT_VERSION, at: now === undefined ? Date.now() : Number(now), data: clean };
      const raw = JSON.stringify(payload);
      if (!raw || raw.length > SNAPSHOT_MAX_BYTES) return false;
      return storageSet(snapshotKey(path), raw);
    } catch { return false; }
  }

  /** Memory cache first; a cold tab hydrates synchronously from its snapshot. */
