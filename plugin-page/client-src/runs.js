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
    if (code === 'REPORT_IMAGE_INVALID') return t('runErrImageInvalid');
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

  /** Role metrics are optional: old run records predate them. */
  function roleMetricsOf(run) {
    return Array.isArray(run.roleMetrics)
      ? run.roleMetrics.filter(item => item && item.role && item.sessionId && Number(item.wallMs) > 0)
      : [];
  }

  function roleCostOf(metric) {
    const cost = metric && metric.cost;
    return cost && Number.isFinite(Number(cost.cost)) ? cost : null;
  }

  /**
   * The server pairs each cost row with the amount in dsh-cost-meter's own
   * display currency (displayCost) plus that plugin's symbol and decimals, so
   * the page shows whatever currency cost-meter is set to. Rows written before
   * that pairing fall back to the USD book value.
   */
  function roleMoneyOf(cost) {
    const amount = Number(cost && cost.displayCost);
    const symbol = cost && typeof cost.symbol === 'string' && cost.symbol.length > 0 ? cost.symbol : '$';
    const decimals = cost && Number.isFinite(Number(cost.decimals)) ? Number(cost.decimals) : 2;
    return { amount, symbol, decimals, measured: Number.isFinite(amount) };
  }

  function roleCostText(cost) {
    if (cost === null || cost === undefined) return t('notMeasured');
    const money = roleMoneyOf(cost);
    return money.measured ? formatMoney(money.amount, money.symbol, money.decimals) : formatUsd(Number(cost.cost));
  }

  function roleCostTotals(metrics) {
    const costs = metrics.map(roleCostOf).filter(Boolean);
    const calls = costs.reduce((sum, cost) => sum + Number(cost.calls || 0), 0);
    const usd = costs.reduce((sum, cost) => sum + Number(cost.cost || 0), 0);
    const measured = costs.filter(cost => Number.isFinite(Number(cost.displayCost)));
    const amount = measured.reduce((sum, cost) => sum + Number(cost.displayCost || 0), 0);
    const money = measured.length > 0 ? roleMoneyOf(measured[0]) : { symbol: '$', decimals: 2 };
    return { amount, symbol: money.symbol, decimals: money.decimals, hasAmount: measured.length > 0, usd, calls, measured: costs.length > 0 };
  }

  /**
   * The server joins the whole session tree (lead + every subagent) into
   * `run.cost`. Old runs have no roleMetrics at all, and a run whose child
   * session was never listed as a role still spent money; summing role rows
   * alone under-reported both. Prefer the tree total, fall back to the rows.
   */
  function runCostTotals(run, metrics) {
    const tree = run && run.cost;
    if (tree && Number.isFinite(Number(tree.cost))) return roleCostTotals([{ cost: tree }]);
    return roleCostTotals(metrics);
  }

  function roleShort(role) {
    return String(role || '').replace(/^dti-/, '');
  }

  /**
   * Ratio colouring only applies to roles that actually ran long enough to
   * matter. A 2-minute writer at 100% is not a bottleneck.
   */
  function roleRatioTone(metric) {
    if (metric.role === 'main') return '';
    const ratio = Number(metric.activeMs) / Math.max(1, Number(metric.wallMs));
    if (Number(metric.activeMs) >= 10 * 60 * 1000 && ratio >= 0.85) return 'hot';
    if (Number(metric.activeMs) >= 10 * 60 * 1000 && ratio >= 0.70) return 'warn';
    return '';
  }

  /**
   * Roles read in the order they started: the lead first, then each sub-role
   * as it was spawned. Old records without a usable start time keep their
   * incoming order at the end instead of sorting randomly.
   */
  function rolesInStartOrder(metrics) {
    return metrics
      .map((metric, index) => ({ metric, index, at: Date.parse(String(metric && metric.startedAt || '')) }))
      .sort((left, right) => {
        const a = Number.isFinite(left.at) ? left.at : Number.POSITIVE_INFINITY;
        const b = Number.isFinite(right.at) ? right.at : Number.POSITIVE_INFINITY;
        return a === b ? left.index - right.index : a - b;
      })
      .map(item => item.metric);
  }

  function clockOf(ms) {
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) return '';
    const pad = n => String(n).padStart(2, '0');
    return pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  function RoleTimeline({ run, metrics }) {
    const start = Date.parse(String(run.startedAt || ''));
    const finished = Date.parse(String(run.finishedAt || ''));
    const span = Number(run.durationMs) > 0 ? Number(run.durationMs) : (finished - start);
    if (!Number.isFinite(start) || !Number.isFinite(span) || span <= 0) return null;
    const barOf = (from, to, title, key, hot) => {
      const left = Math.min(99, Math.max(0, ((from - start) / span) * 100));
      const width = Math.max(1.2, Math.min(100 - left, ((to - from) / span) * 100));
      return h('span', {
        key,
        className: 'dti-role-tl-bar',
        'data-hot': hot,
        style: { left: left + '%', width: width + '%' },
        title,
      });
    };
    const rows = metrics.map(metric => {
      const at = Date.parse(String(metric.startedAt || ''));
      const hot = roleRatioTone(metric) === 'warn' || roleRatioTone(metric) === 'hot' ? 'true' : 'false';
      // Multi-turn roles render one bar per turn with the waiting gaps left
      // empty; old records without segments keep the single wall-clock bar.
      const segments = Array.isArray(metric.segments)
        ? metric.segments.map(segment => ({ from: Date.parse(String(segment.startedAt || '')), to: Date.parse(String(segment.finishedAt || '')) }))
            .filter(segment => Number.isFinite(segment.from) && Number.isFinite(segment.to) && segment.to > segment.from)
        : [];
      const bars = segments.length > 0
        ? segments.map((segment, index) => barOf(segment.from, segment.to,
            metric.role + ' · ' + t('turnsColumn') + ' ' + (index + 1) + ' · ' + formatDuration(segment.to - segment.from), String(index), hot))
        : (Number.isFinite(at)
          ? [barOf(at, at + Number(metric.wallMs), metric.role + ' · ' + formatDuration(metric.wallMs), metric.sessionId, hot)]
          : []);
      return h('div', { className: 'dti-role-tl-row', key: metric.sessionId },
        h('span', { className: 'dti-role-tl-name', title: metric.role }, roleShort(metric.role)),
        h('span', { className: 'dti-role-tl-track' }, bars));
    });
    const ticks = [0, 1 / 3, 2 / 3, 1].map(part => clockOf(start + span * part));
    return h('div', { className: 'dti-role-timeline' },
      h('div', { className: 'dti-role-timeline-head' },
        h('b', {}, t('timelineTitle')), h('span', {}, t('timelineHint'))),
      rows,
      h('div', { className: 'dti-role-tl-axis' },
        h('span', {}),
        h('span', { className: 'dti-role-tl-ticks' }, ticks.map((label, index) => h('span', { key: String(index) }, label)))));
  }

  function RolePanel({ run, metrics }) {
    const rows = rolesInStartOrder(metrics);
    const totals = runCostTotals(run, rows);
    const maxCost = rows.reduce((max, metric) => {
      const cost = roleCostOf(metric);
      return cost === null ? max : Math.max(max, Number(cost.cost || 0));
    }, 0);
    const head = h('tr', {},
      h('th', {}, t('roleColumn')),
      h('th', {}, t('wallClock')),
      h('th', {}, t('activeTime')),
      h('th', {}, t('activeRatio')),
      h('th', {}, t('costColumn')),
      h('th', {}, t('tokenColumn')),
      h('th', {}, t('steps')),
      h('th', { className: 'dti-role-opt' }, t('toolCalls')),
      h('th', { className: 'dti-role-opt' }, t('turnsColumn')));
    const body = rows.map(metric => {
      const cost = roleCostOf(metric);
      const active = Number(metric.activeMs) || 0;
      const wall = Number(metric.wallMs) || 1;
      const ratio = Math.round((active / wall) * 100);
      const tone = roleRatioTone(metric);
      const hottest = cost !== null && Number(cost.cost) === maxCost && maxCost > 0;
      return h('tr', { key: metric.sessionId },
        h('td', {}, metric.role),
        h('td', {}, formatDuration(wall)),
        h('td', {}, formatDuration(active)),
        h('td', {}, h('span', { className: 'dti-role-ratio' },
          h('span', { className: 'dti-role-ratio-bar' }, h('i', { 'data-tone': tone || undefined, style: { width: ratio + '%' } })),
          h('b', {}, ratio + '%'))),
        h('td', {}, h('span', { className: 'dti-role-cost', 'data-hottest': hottest ? 'true' : 'false' },
          roleCostText(cost))),
        h('td', {}, cost === null ? t('notMeasured') : formatTokens(Number(cost.input || 0) + Number(cost.output || 0) + Number(cost.cacheRead || 0))),
        h('td', {}, String(Number(metric.steps) || 0)),
        h('td', { className: 'dti-role-opt' }, String(Number(metric.toolCalls) || 0)),
        h('td', { className: 'dti-role-opt' }, String(Number(metric.turns) || 0)));
    });
    const totalText = totals.measured
      ? t('costTotal') + ' ' + (totals.hasAmount
        ? formatMoney(totals.amount, totals.symbol, totals.decimals)
        : formatUsd(totals.usd))
        + ' · ' + t('costCalls', { count: totals.calls })
      : '';
    return h('div', { className: 'dti-run-roles' },
      h('div', { className: 'dti-role-head' }, h('b', {}, t('roleCostsTitle')), h('span', {}, t('roleCostsHint'))),
      h('table', { className: 'dti-role-table' }, h('thead', {}, head), h('tbody', {}, body)),
      totals.measured ? h('div', { className: 'dti-role-total' },
        h('span', {}, totals.measured ? h('b', {}, totalText) : null,
          h('span', { className: 'dti-role-total-note' }, ' · ' + t('costSource'))),
        h('span', { className: 'dti-role-total-note' }, t('costPerSession'))) : null,
      h(RoleTimeline, { run, metrics: rows }));
  }

  function RunRow({ run, onCancel, onOpenSession }) {
    const [errorsOpen, setErrorsOpen] = React.useState(false);
    const [errorDetails, setErrorDetails] = React.useState(null);
    const [errorLoading, setErrorLoading] = React.useState(false);
    const [rolesOpen, setRolesOpen] = React.useState(false);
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
    const toggleErrors = event => {
      if (event) event.stopPropagation();
      const opening = !errorsOpen;
      setErrorsOpen(opening);
      if (opening && errorDetails === null && !errorLoading) {
        setErrorLoading(true);
        fetchPage('/run/detail?key=' + encodeURIComponent(String(run.runId || run.sessionId || run.taskId || '')))
          .then(body => setErrorDetails(Array.isArray(body.run && body.run.errors) ? body.run.errors : []))
          .catch(() => setErrorDetails([]))
          .finally(() => setErrorLoading(false));
      }
    };
    const toggleRoles = event => { if (event) event.stopPropagation(); setRolesOpen(value => !value); };
    const cancel = async () => {
      setBusy(true); setError('');
      try {
        await postJson('/run/cancel', { sessionId: run.sessionId });
        onCancel && onCancel();
      } catch (e) { setError(cancelMessage(e)); }
      finally { setBusy(false); }
    };
    // Structured errors from the runner; fall back to the summary message so a
    // failed run always has at least one expandable line.
    const storedErrors = Array.isArray(errorDetails) ? errorDetails.filter(item => item && item.message)
      : (Array.isArray(run.errors) ? run.errors.filter(item => item && item.message) : []);
    const errorCount = Math.max(Number(run.errorCount) || 0, storedErrors.length);
    const errorList = storedErrors.length > 0 ? storedErrors
      : (errorCount > 0 ? [{ severity: 'error', message: run.message || statusLabel, code: '' }] : []);
    const roleMetrics = roleMetricsOf(run);
    const roleTotals = runCostTotals(run, roleMetrics);
    const costText = roleTotals.measured
      ? (roleTotals.hasAmount
        ? t('costSummary', { amount: formatMoney(roleTotals.amount, roleTotals.symbol, roleTotals.decimals) })
        : t('costSummaryUsd', { usd: formatUsd(roleTotals.usd) }))
      : '';
    const triggerRaw = String(run.trigger || '');
    const triggerLabel = /手动|manual/i.test(triggerRaw) ? t('triggerManual')
      : (triggerRaw ? t('triggerScheduled') : '');
    const errorBadge = errorCount > 0 ? h('button', {
      type: 'button', className: 'dti-run-errorbadge', 'data-tone': isFailure ? 'error' : 'warn',
      'aria-expanded': errorsOpen ? 'true' : 'false',
      title: errorsOpen ? t('hideErrorDetails') : t('showErrorDetails'),
      onClick: toggleErrors,
    }, h('span', { 'aria-hidden': 'true' }, '⚠'), t('errors', { count: errorCount }), h('span', { className: 'dti-run-errorchev', 'aria-hidden': 'true' }, errorsOpen ? '▾' : '▸')) : null;
    // A live run keeps its cancel reachable, but the session is also open
    // while it runs: the open-session button sits beside cancel, not after it
    // disappears.
    const openSessionButton = run.sessionId && onOpenSession
      ? h(UiButton, {
          className: 'dti-btn dti-btn-primary dti-btn-sm', type: 'button',
          onClick: event => { event.stopPropagation(); onOpenSession(run.sessionId); },
        }, '↗ ' + t('openSession'))
      : null;
    const actionButton = isLive && run.sessionId
      ? h(React.Fragment, null,
          h(UiButton, {
            className: 'dti-btn dti-btn-sm dti-btn-danger', type: 'button', disabled: busy,
            onClick: event => { event.stopPropagation(); if (typeof window !== 'undefined' && !window.confirm(t('cancelConfirm'))) return; cancel(); },
          }, busy ? '…' : t('runCancel')),
          openSessionButton)
      : openSessionButton;
    // The cost text itself is the way into the role/cost panel: no second
    // 费用 button. Old runs with a tree cost but no role rows have nothing to
    // expand, so their cost stays plain text.
    const costEntry = roleMetrics.length > 0
      ? h('button', {
          type: 'button', className: 'dti-run-meta dti-run-costtoggle', 'aria-expanded': rolesOpen ? 'true' : 'false',
          title: rolesOpen ? t('hideRoleDetails') : t('showRoleDetails'),
          onClick: toggleRoles,
        }, roleTotals.measured ? costText : t('roleCostsTitle'), h('span', { className: 'dti-role-chev', 'aria-hidden': 'true' }, '▾'))
      : (roleTotals.measured ? h('span', { className: 'dti-run-meta' }, costText) : null);
    return h('div', { className: 'dti-card dti-run-row' },
      h('div', { className: 'dti-run-summary' },
        h('div', { className: 'dti-run-main' },
          h('div', { className: 'dti-run-titleline' },
            h('span', { className: 'dti-card-title' }, run.title || run.taskId || '—'),
            h('span', { className: 'dti-run-status', 'data-status': status },
              h('span', { className: 'dti-run-statusdot', 'aria-hidden': 'true' }), statusLabel),
            run.resumed === true
              ? h('span', { className: 'dti-run-resumed' }, t('runResumed'))
              : null),
          h('div', { className: 'dti-run-metaline' },
            h('span', { className: 'dti-run-meta' }, formatRunTime(run.startedAt) + (triggerLabel ? ' · ' + triggerLabel : '')),
            h('span', { className: 'dti-run-meta' }, t('duration') + ' ' + formatDuration(run.durationMs)),
            h('span', { className: 'dti-run-meta' }, (Number(run.steps) > 0 || Number(run.toolCalls) > 0)
              ? t('steps') + ' ' + run.steps + ' · ' + t('toolCalls') + ' ' + run.toolCalls
              : t('notMeasured')),
            costEntry,
            errorBadge)),
        h('div', { className: 'dti-run-headactions' }, actionButton)),
      rolesOpen && roleMetrics.length > 0 ? h(RolePanel, { run, metrics: roleMetrics }) : null,
      errorsOpen ? h('div', { className: 'dti-run-errors', role: 'region', 'aria-label': t('errorDetailsLabel') },
        errorLoading ? h('span', {}, t('loading')) : errorList.map((item, index) => h(ErrorRow, { key: String(index), item }))) : null,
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
