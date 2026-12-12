  /**
   * One recorded failure. A message long enough to explain the failure is worth
   * showing in full, but it must not push the list apart: it collapses to one
   * line and expands when that line is clicked. The call target names what the
   * run tried to do.
   */
  /**
   * Lifecycle notes are ours, so we say them in the reader's language. A tool
   * failure keeps its technical message: it names the command or path that broke.
   */
  /**
   * Records written before the digest dropped its header still start with a
   * bracketed count and section labels. The list folds the message to one line,
   * so those labels would be the only thing the reader sees: drop them here so
   * old runs read the same as new ones.
   */
  function stripLegacyDigest(text) {
    const lines = text.split('\n');
    const legacy = lines.some(line => /^\s*〔.*〕\s*$/.test(line));
    if (!legacy) return text;
    const kept = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (/^〔.*〕$/.test(trimmed)) continue;
      if (/^(关键行|开头|末尾)：$/.test(trimmed)) continue;
      kept.push(trimmed.replace(/^·\s*/, ''));
    }
    const out = kept.join('\n').trim();
    return out || text;
  }

  function runErrorText(item) {
    const code = String((item && item.code) || '');
    if (code === 'NO_ARTIFACT') return t('runErrNoArtifact');
    if (code === 'NO_TURN_BOUNDARY') return t('runErrNoTurnBoundary');
    if (code === 'unknown_after_restart') return t('runErrUnknownRestart');
    if (code === 'recovered_after_restart') return t('runErrRecovered', { status: String((item && item.status) || '') });
    if (code === 'SKIPPED_OVERLAP') return t('runErrSkippedOverlap');
    return stripLegacyDigest(String((item && item.message) || ''));
  }

  function ErrorRow({ item }) {
    const [open, setOpen] = React.useState(false)
    const message = runErrorText(item)
    const long = message.length > 160 || message.includes('\n')
    return h('div', { className: 'dti-run-error', 'data-severity': item.severity || 'error' },
      h('span', { className: 'dti-run-errordot', 'aria-hidden': 'true' }),
      h('span', { className: 'dti-run-errorbody' },
        h('span', { className: 'dti-run-errorhead' },
          item.tool ? h('span', { className: 'dti-run-errortool' }, item.tool) : null,
          item.call ? h('span', { className: 'dti-run-errorcall', title: item.call }, item.call) : null),
        h('span', { className: 'dti-run-errorline' },
          h('span', {
            className: 'dti-run-errormessage' + (long && !open ? ' dti-clamped' : ''),
            onClick: long ? () => setOpen(value => !value) : undefined,
          }, message))),
      item.code ? h('code', { className: 'dti-run-errorcode', title: item.code }, item.code) : null)
  }

  function RunRow({ run, onCancel, onOpenSession }) {
    const [errorsOpen, setErrorsOpen] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState('');
    const rawStatus = String(run.status || '').toLowerCase();
    const status = ['success', 'passed', 'ok', 'done'].includes(rawStatus) ? 'succeeded'
      : ['error', 'errored'].includes(rawStatus) ? 'failed'
        : ['timeout'].includes(rawStatus) ? 'timed_out'
          : ['cancelled'].includes(rawStatus) ? 'canceled' : rawStatus;
    const statusLabel = (COPY[locale()].state || {})[status] || status;
    const isLive = ['running', 'starting', 'queued'].includes(status);
    const isFailure = ['failed', 'timed_out', 'canceled', 'blocked_requires_user', 'unknown_after_restart'].includes(status);
    const toggleErrors = event => { if (event) event.stopPropagation(); setErrorsOpen(value => !value); };
    const cancel = async () => {
      setBusy(true); setError('');
      try {
        await postJson('/run/cancel', { sessionId: run.sessionId });
        onCancel && onCancel();
      } catch (e) { setError(e.message || t('cancelFailed')); }
      finally { setBusy(false); }
    };
    // Structured errors from the runner; fall back to the summary message so a
    // failed run always has at least one expandable line.
    const storedErrors = Array.isArray(run.errors) ? run.errors.filter(item => item && item.message) : [];
    const errorCount = Math.max(Number(run.errorCount) || 0, storedErrors.length);
    const errorList = storedErrors.length > 0 ? storedErrors
      : (errorCount > 0 ? [{ severity: 'error', message: run.message || statusLabel, code: '' }] : []);
    const triggerRaw = String(run.trigger || '');
    const triggerLabel = /手动|manual/i.test(triggerRaw) ? t('triggerManual')
      : (triggerRaw ? t('triggerScheduled') : '');
    const errorBadge = errorCount > 0 ? h('button', {
      type: 'button', className: 'dti-run-errorbadge', 'data-tone': isFailure ? 'error' : 'warn',
      'aria-expanded': errorsOpen ? 'true' : 'false',
      title: errorsOpen ? t('hideErrorDetails') : t('showErrorDetails'),
      onClick: toggleErrors,
    }, h('span', { 'aria-hidden': 'true' }, '⚠'), t('errors', { count: errorCount }), h('span', { className: 'dti-run-errorchev', 'aria-hidden': 'true' }, errorsOpen ? '▾' : '▸')) : null;
    const actionButton = isLive && run.sessionId
      ? h(UiButton, {
          className: 'dti-btn dti-btn-sm dti-btn-danger', type: 'button', disabled: busy,
          onClick: event => { event.stopPropagation(); if (typeof window !== 'undefined' && !window.confirm(t('cancelConfirm'))) return; cancel(); },
        }, busy ? '…' : t('runCancel'))
      : (run.sessionId && onOpenSession
        ? h(UiButton, {
            className: 'dti-btn dti-btn-primary dti-btn-sm', type: 'button',
            onClick: event => { event.stopPropagation(); onOpenSession(run.sessionId); },
          }, '↗ ' + t('openSession'))
        : null);
    return h('div', { className: 'dti-card dti-run-row' },
      h('div', { className: 'dti-run-summary' },
        h('div', { className: 'dti-run-main' },
          h('div', { className: 'dti-run-titleline' },
            h('span', { className: 'dti-card-title' }, run.title || run.taskId || '—'),
            h('span', { className: 'dti-run-status', 'data-status': status },
              h('span', { className: 'dti-run-statusdot', 'aria-hidden': 'true' }), statusLabel)),
          h('div', { className: 'dti-run-metaline' },
            h('span', { className: 'dti-run-meta' }, formatRunTime(run.startedAt) + (triggerLabel ? ' · ' + triggerLabel : '')),
            h('span', { className: 'dti-run-meta' }, t('duration') + ' ' + formatDuration(run.durationMs)),
            h('span', { className: 'dti-run-meta' }, t('steps') + ' ' + (run.steps || 0) + ' · ' + t('toolCalls') + ' ' + (run.toolCalls || 0)),
            errorBadge)),
        h('div', { className: 'dti-run-headactions' }, actionButton)),
      errorsOpen && errorList.length > 0 ? h('div', { className: 'dti-run-errors', role: 'region', 'aria-label': t('errorDetailsLabel') },
        errorList.map((item, index) => h(ErrorRow, { key: String(index), item }))) : null,
      error ? h('div', { className: 'dti-action-error' }, error) : null);
  }

  /**
   * One paged-list shape for every list. The page window is a cursor (`before`:
   * the last row already held), so a row arriving at the top does not shift the
   * next page — the same contract the server slices with (server/paging.ts).
   */
  function pagedState(body, key) {
    return {
      status: 'ready',
      items: Array.isArray(body && body[key]) ? body[key] : [],
      total: Number(body && body.total) || 0,
      hasMore: !!(body && body.hasMore === true),
      nextBefore: body && typeof body.nextBefore === 'string' ? body.nextBefore : null,
      // A continuation whose cursor has vanished returns page one flagged:
      // appending it would duplicate a whole page, so the caller resets.
      invalidCursor: !!(body && body.invalidCursor === true),
      error: '',
      code: '',
      counts: body && body.counts && typeof body.counts === 'object' ? body.counts : null,
      fromCache: false,
    };
  }

  const EMPTY_PAGED_STATE = {
    status: 'loading', items: [], total: 0, hasMore: false, nextBefore: null,
    invalidCursor: false, error: '', code: '', counts: null, fromCache: false,
  };

  /** Generic paged list: first page eager, later pages append by cursor. */
  function usePagedList(baseQuery, version, key, limit) {
    const size = Number(limit) || 40;
    const pathFor = before => baseQuery + '&limit=' + size
      + (before ? '&before=' + encodeURIComponent(before) : '');
    const firstPath = pathFor('');
    const [state, setState] = React.useState(() => {
      const cached = getPageCache(firstPath);
      if (!cached) return EMPTY_PAGED_STATE;
      return { ...pagedState(cached.data, key), status: 'revalidating', fromCache: true };
    });
    const cursorRef = React.useRef('');
    // One append at a time: two clicks on "load more" before the first
    // response lands would both use the same cursor and append the same page.
    const appendingRef = React.useRef(false);
    const [loadingMore, setLoadingMore] = React.useState(false);
    const load = React.useCallback((before, append) => {
      const url = pathFor(before);
      const cached = !append ? getPageCache(url) : null;
      if (!append && cached) {
        setState({ ...pagedState(cached.data, key), status: 'revalidating', fromCache: true });
      } else if (!append) {
        setState(EMPTY_PAGED_STATE);
      }
      // The first page may have just been fetched by the board-level signal;
      // reuse it instead of issuing the same read twice in one paint.
      if (cached && !cached.fromSnapshot && version === 0 && Date.now() - cached.updatedAt < 1000) {
        const next = pagedState(cached.data, key);
        setState({ ...next, fromCache: true });
        cursorRef.current = next.nextBefore || '';
        return;
      }
      if (append) { appendingRef.current = true; setLoadingMore(true); }
      fetchPage(url, before === '')
        .then(body => {
          const next = pagedState(body, key);
          // An invalid continuation cursor comes back as page one, not a later
          // page: replace instead of appending so nothing repeats.
          const shouldAppend = append && !next.invalidCursor;
          setState(prev => ({ ...next, items: shouldAppend ? prev.items.concat(next.items) : next.items }));
          cursorRef.current = next.nextBefore || '';
        })
        .catch(error => {
          const message = error && error.message ? error.message : String(error);
          const code = error && error.code ? error.code : '';
          const fallback = getPageCache(url);
          setState(prev => {
            if (append && prev.items.length > 0) return { ...prev, status: 'error', error: message, code };
            if (fallback) return { ...pagedState(fallback.data, key), status: 'error', error: message, code, fromCache: true };
            return { ...EMPTY_PAGED_STATE, status: 'error', error: message, code };
          });
        })
        .finally(() => { if (append) { appendingRef.current = false; setLoadingMore(false); } });
    }, [baseQuery, key, size, version]);
    React.useEffect(() => { cursorRef.current = ''; load('', false); }, [load, version]);
    const loadMore = () => {
      if (!cursorRef.current || appendingRef.current) return;
      load(cursorRef.current, true);
    };
    const reload = () => load('', false);
    return { state, loadMore, reload, loadingMore };
  }

  function RunsView({ version, heatmap, pickedDay, onOpenSession }) {
    const [status, setStatus] = React.useState('all');
    // The status chips are the only filter: no task or time dropdowns on the
    // runs page (the calendar above already narrows by day when one is picked).
    const baseQuery = '/runs?state=' + status;
    const { state, loadMore, reload, loadingMore } = usePagedList(baseQuery, version, 'runs', 40);
    // Live tracking: while any visible run is still active, poll so the row
    // settles without the user reloading the page.
    const hasLive = state.items.some(run => ['running', 'starting', 'queued'].includes(String(run.status || '').toLowerCase()));
    React.useEffect(() => {
      if (!hasLive) return undefined;
      const timer = setInterval(() => reload && reload(), 5000);
      return () => clearInterval(timer);
    }, [hasLive, reload]);
    const counts = state.counts || { all: state.total || 0, active: 0, succeeded: 0, failed: 0 };
    const filters = [
      ['all', t('runFilterAll'), counts.all],
      ['active', t('runFilterActive'), counts.active],
      ['succeeded', t('runFilterSucceeded'), counts.succeeded],
      ['failed', t('runFilterFailed'), counts.failed],
    ];
    const parts = [];
    // The 12-month run calendar leads the page; a picked day lists that day's
    // runs above the paged history so the calendar and the list share a focus.
    if (heatmap) parts.push(heatmap);
    // Header: title + hint on the left, the status filter as counted chips on the
    // right (CapGen's RunsPage), then a secondary task/time row beneath it.
    parts.push(h('div', { className: 'dti-runs-head' },
      h('div', { className: 'dti-runs-headtext' },
        h('h2', { className: 'dti-runs-title' }, t('runsTitle')),
        h('span', { className: 'dti-runs-hint' }, t('runsHint'))),
      h('div', { className: 'dti-run-filters', role: 'group', 'aria-label': t('runFilterLabel') },
        filters.map(([id, label, count]) => h('button', {
          key: id, type: 'button', className: 'dti-run-filter',
          'aria-pressed': status === id ? 'true' : 'false',
          onClick: () => setStatus(id),
        }, h('span', { className: 'dti-run-filterlabel' }, label),
          count > 0 ? h('span', { className: 'dti-run-filtercount' }, String(count)) : null)))));
    if (state.status === 'loading') parts.push(h(RunsSkeleton));
    else {
      if (state.status === 'error') {
        parts.push(h(ErrorBanner, { message: state.error, code: state.code, onRetry: reload }));
      }
      if (state.items.length === 0) {
        if (state.status !== 'error') parts.push(h(Empty, { title: t('noRunRecord'), hint: t('logsHint') }));
      } else {
        const rows = state.items.map((run, index) => h(RunRow, {
          key: String(run.runId || run.sessionId || index), run,
          onCancel: reload, onOpenSession,
        }));
        parts.push(h('div', { className: 'dti-run-flat' }, rows));
        parts.push(h(Pager, { shown: state.items.length, total: state.total, hasMore: state.hasMore, onMore: loadMore, busy: loadingMore }));
      }
    }
    return h('div', { className: 'dti-runs-page' }, parts);
  }
