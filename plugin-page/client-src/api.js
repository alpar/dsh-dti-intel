  // ---------------------------------------------------------------------------
  // P6 lazy loading: page-level cache, revalidation, snapshots and warm-up.
  //
  // A tab keeps its own entry in PAGE_CACHE, so switching tabs repaints the last
  // payload immediately and revalidates in the background. IN_FLIGHT is the
  // in-flight request table: two components asking for the same path share one
  // network read instead of racing each other.
  // ---------------------------------------------------------------------------
  const PAGE_CACHE = new Map(); // path -> { data, status, updatedAt }
  const IN_FLIGHT = new Map(); // in-flight request per path (dedupe)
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
  function getPageCache(path) {
    const key = String(path || '');
    const hit = PAGE_CACHE.get(key);
    if (hit) return hit;
    const snapshot = readSnapshot(key);
    if (snapshot !== undefined) {
      const entry = { data: snapshot, status: 'ready', updatedAt: Date.now(), fromSnapshot: true };
      PAGE_CACHE.set(key, entry);
      return entry;
    }
    return null;
  }

  function clearPageCache() {
    PAGE_CACHE.clear();
    IN_FLIGHT.clear();
  }

  /**
   * Hard reload for the page: drop this plugin's client caches and local
   * storage, then reload with a cache-busting query. This lets an edited client
   * bundle load without restarting the host.
   */
  function forceReloadPage() {
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        const keys = [];
        for (let i = 0; i < localStorage.length; i += 1) {
          const key = localStorage.key(i);
          if (key && key.indexOf('dti.') === 0) keys.push(key);
        }
        keys.forEach(key => localStorage.removeItem(key));
      }
    } catch {}
    try {
      if (typeof sessionStorage !== 'undefined' && sessionStorage) {
        const keys = [];
        for (let i = 0; i < sessionStorage.length; i += 1) {
          const key = sessionStorage.key(i);
          if (key && key.indexOf('dti.') === 0) keys.push(key);
        }
        keys.forEach(key => sessionStorage.removeItem(key));
      }
    } catch {}
    clearPageCache();
    try {
      if (typeof caches !== 'undefined' && caches && typeof caches.keys === 'function') {
        caches.keys().then(names => names.forEach(name => { try { caches.delete(name) } catch {} })).catch(() => {});
      }
    } catch {}
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('__dti_reload', String(Date.now()));
      window.location.replace(url.toString());
    } catch {
      try { window.location.reload(); } catch {}
    }
  }

  /**
   * fetchPage(path[, snapshot]) -> Promise<body>. One request per path: callers
   * that arrive while a request is in flight join it instead of starting another.
   */
  function fetchPage(path, snapshot) {
    const key = String(path || '');
    if (IN_FLIGHT.has(key)) return IN_FLIGHT.get(key);
    const request = fetch(PAGE_ROUTE + key, { headers: { accept: 'application/json' } })
      .then(async response => {
        if (response.status === 404) {
          const error = new Error('host_not_ready');
          error.code = 'host_not_ready';
          throw error;
        }
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.reason || body.error || ('HTTP ' + response.status));
        return body;
      })
      .then(body => {
        PAGE_CACHE.set(key, { data: body, status: 'ready', updatedAt: Date.now() });
        if (snapshot !== false) writeSnapshot(key, body);
        return body;
      });
    IN_FLIGHT.set(key, request);
    const done = () => { IN_FLIGHT.delete(key); };
    request.then(done, done);
    return request;
  }

  function hasFreshSnapshot(path) { return readSnapshot(path) !== undefined; }

  /**
   * Warm-up runs after first paint. It touches at most two endpoints, skips any
   * path already covered by a fresh snapshot, skips repeats inside ten seconds,
   * and resets the guard on failure so a later attempt can try again.
   */
  function startWarm() {
    if (warmStarted) return;
    const stamp = Date.now();
    if (lastWarmAt && stamp - lastWarmAt < 10000) return;
    warmStarted = true;
    lastWarmAt = stamp;
    const jobs = [];
    try {
      if (!hasFreshSnapshot('/summary')) jobs.push(fetchPage('/summary'));
      if (!hasFreshSnapshot('/reports?days=0&limit=20')) jobs.push(fetchPage('/reports?days=0&limit=20'));
    } catch (error) {
      lastWarmAt = 0;
      warmStarted = false;
      return;
    }
    Promise.all(jobs).then(() => { warmStarted = false; }, () => { lastWarmAt = 0; warmStarted = false; });
  }

  /** One fetch per tab path; cached data paints first, then revalidates. */
  function useEndpoint(path, version) {
    const key = String(path || '');
    const [state, setState] = React.useState(() => {
      const cached = getPageCache(key);
      if (cached) return { status: 'revalidating', data: cached.data, error: '', code: '', fromCache: true };
      return { status: 'loading', data: null, error: '', code: '', fromCache: false };
    });
    React.useEffect(() => {
      let alive = true;
      const cached = getPageCache(key);
      if (cached) setState({ status: 'revalidating', data: cached.data, error: '', code: '', fromCache: true });
      else setState({ status: 'loading', data: null, error: '', code: '', fromCache: false });
      // A sibling component may have fetched this path moments ago (board stats
      // and rail share /summary); reuse it and still schedule a later revalidate.
      if (cached && !cached.fromSnapshot && version === 0 && Date.now() - cached.updatedAt < 1000) {
        setState({ status: 'ready', data: cached.data, error: '', code: '', fromCache: true });
        return () => { alive = false; };
      }
      fetchPage(key)
        .then(body => { if (alive) setState({ status: 'ready', data: body, error: '', code: '', fromCache: false }); })
        .catch(error => {
          if (!alive) return;
          const fallback = getPageCache(key);
          setState({
            status: 'error',
            data: fallback ? fallback.data : null,
            error: error && error.message ? error.message : String(error),
            code: error && error.code ? error.code : '',
            fromCache: !!fallback,
          });
        });
      return () => { alive = false; };
    }, [key, version]);
    return state;
  }

  /** Write helper: one POST, JSON in, JSON out, errors surfaced verbatim. */
  function postJson(path, body) {
    return fetch(PAGE_ROUTE + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(body || {}),
    }).then(async response => {
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || payload.reason || payload.error || ('HTTP ' + response.status));
      return payload;
    });
  }
