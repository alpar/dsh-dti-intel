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
        if (!response.ok) {
          // The server sends a code, never a sentence: translate it here so the
          // page shows one language and an unmapped code cannot surface raw.
          const error = new Error(errorText(body.error, body.reason));
          error.code = String(body.error || '');
          throw error;
        }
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
  /**
   * Read the reason a write was refused, for local wording.
   *
   * The server answers structured fields only, so the page turns them into a
   * sentence. `not_running` matters most: the run already reached its end, so
   * "cancel failed" would send people hunting a bug that is not there.
   */
  function reasonOf(error) {
    return error && typeof error.reason === 'string' ? error.reason : '';
  }

  /** Wording for a refused cancel: "already finished" is not a failure. */
  function cancelMessage(error) {
    if (reasonOf(error) === 'not_running') return t('cancelNotRunning');
    return (error && error.message) || t('cancelFailed');
  }

  function postJson(path, body) {
    return fetch(PAGE_ROUTE + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(body || {}),
    }).then(async response => {
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(payload.message || payload.reason || payload.error || ('HTTP ' + response.status));
        // Keep the structured fields: the wording is chosen by the caller, and
        // `reason` is what tells "already finished" apart from a real failure.
        error.code = payload.error || '';
        error.reason = payload.reason || '';
        throw error;
      }
      return payload;
    });
  }
