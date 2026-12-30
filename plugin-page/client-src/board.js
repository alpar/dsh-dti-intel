  /** Timed-brief style relative time; falls back to the report date. */
  function briefTime(report) {
    const stamp = Date.parse(report && report.createdAt) || Date.parse(String(report && report.date || '') + 'T08:00:00')
    if (!Number.isFinite(stamp)) return t('dateAgo', { date: String(report && report.date || '') })
    const minutes = Math.max(0, Math.floor((Date.now() - stamp) / 60000))
    if (minutes < 1) return t('justNow')
    if (minutes < 60) return t('minutesAgo', { n: minutes })
    if (minutes < 1440) return t('hoursAgo', { n: Math.floor(minutes / 60) })
    if (minutes < 43200) return t('daysAgo', { n: Math.floor(minutes / 1440) })
    return t('dateAgo', { date: String(report && report.date || '') })
  }

  function ReportsTab({ version, days, onOpen, onGotoTasks }) {
    const activeDays = days || '0';
    const { state, loadMore, reload, loadingMore } = usePagedList('/reports' + '?days=' + activeDays, version, 'reports', 20);
    const today = new Date().toISOString().slice(0, 10);
    // The time-range filter lives above the stats strip in the page shell and is
    // shared with the counters, so this tab only lists the reports.
    const parts = [];
    if (state.status === 'loading') parts.push(h(ReportsSkeleton));
    else {
      if (state.status === 'error') {
        parts.push(h(ErrorBanner, { message: state.error, code: state.code, onRetry: reload }));
      }
      if (state.items.length === 0) {
        if (state.status !== 'error') {
          // Graded: no report yet means the user needs a task, not a blank list.
          parts.push(h('div', { className: 'dti-empty' },
            h('div', { className: 'dti-empty-icon' }, '◷'),
            h('div', { className: 'dti-empty-title' }, t('listEmpty')),
            h('div', { className: 'dti-empty-hint' }, t('listHint')),
            h('div', { className: 'dti-empty-actions' },
              h(UiButton, { className: 'dti-btn dti-btn-primary', type: 'button', onClick: () => onGotoTasks && onGotoTasks() },
                t('viewTasks') + ' →'))));
        }
      } else {
        // Timed-brief cards: icon + kind + schedule + relative time on top,
        // then the headline and a short digest from the report body. The whole
        // card is the click target, so mouse and keyboard share one affordance.
        // The kind label shares the task-category lexicon: report.category uses
        // the same keys (daily/weekly/monthly/research/…), and an unknown key
        // still falls back to the raw value instead of an empty chip.
        const kinds = (COPY[locale()] || COPY.zh).categories || {}
        const rows = state.items.map(report => {
          const category = report.category || 'daily'
          return h('button', {
            key: report.key || report.date,
            type: 'button',
            className: 'dti-brief-card' + (report.date === today ? ' dti-report-today' : ''),
            title: report.title || report.date,
            onClick: () => onOpen(report.key || report.date),
          },
            h('span', { className: 'dti-brief-top' },
              h(KindIcon, { category }),
              h('span', { className: 'dti-brief-kind' }, kinds[category] || category),
              h('span', { className: 'dti-cat' }, t('scheduled')),
              h('span', { className: 'dti-brief-spacer' }),
              h('span', { className: 'dti-brief-time' }, briefTime(report)),
              h('span', { className: 'dti-brief-open', 'aria-hidden': 'true' }, '↗')),
            h('span', { className: 'dti-brief-title' }, report.title || report.date),
            h('span', { className: 'dti-brief-summary' },
              report.summary || t('items', { count: report.items })));
        });
        parts.push(h('div', { className: 'dti-brief-list' }, ...rows));
        parts.push(h(Pager, { shown: state.items.length, total: state.total, hasMore: state.hasMore, onMore: loadMore, busy: loadingMore }));
      }
    }
    return h('div', { className: 'dti-reports-page' }, parts);
  }

  function ReportView({ date, onBack }) {
    // A dedicated detail page: fetch the report's HTML through the page's authed
    // channel and render it full-height (an iframe src navigation would 401).
    const [state, setState] = React.useState({ status: 'loading', html: '', error: '' });
    React.useEffect(() => {
      let alive = true;
      setState({ status: 'loading', html: '', error: '' });
      fetch(PAGE_ROUTE + '/report/html?date=' + encodeURIComponent(date), { headers: { accept: 'text/html' } })
        .then(r => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))))
        .then(text => { if (alive) setState({ status: 'ready', html: text, error: '' }); })
        .catch(err => { if (alive) setState({ status: 'error', html: '', error: err && err.message ? err.message : String(err) }); });
      return () => { alive = false; };
    }, [date]);
    const html = state.html;
    const error = state.error;
    const [openError, setOpenError] = React.useState('');
    // The desktop renderer drops a blob: popup and a tokenless http URL would
    // fail the host auth gate, so ask the host to open the report's rendered
    // .html file in the local browser. This is the only path that actually shows
    // the report instead of silently doing nothing.
    const openTab = async () => {
      setOpenError('');
      try {
        await postJson('/report/open', { date });
      } catch (err) {
        setOpenError(err && err.message ? err.message : String(err));
      }
    };
    return h('div', { className: 'dti-report-detail' },
      h('div', { className: 'dti-report-detail-bar' },
        h(UiButton, { className: 'dti-btn', type: 'button', onClick: onBack }, '← ' + t('back')),
        h('span', { className: 'dti-detail-spacer', 'aria-hidden': 'true' }),
        openError ? h('span', { className: 'dti-action-error' }, openError) : null,
        h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button', onClick: openTab, title: t('openHtml') }, t('openHtml'))),
      error
        ? h('div', { className: 'dti-error' }, h('div', { className: 'dti-error-text' }, t('loadFailed', { message: error })))
        : state.status === 'loading'
          ? h(ReportViewSkeleton)
          : h('iframe', { className: 'dti-report-frame dti-report-frame-page', srcDoc: html, title: date }));
  }

  function NoticesSection({ version, inRail }) {
    const state = useEndpoint('/notices', version);
    if (!state.data) return null;
    const allNotices = Array.isArray(state.data?.notices) ? state.data.notices : [];
    // A successful run is a record, not an alert: the notice center keeps only
    // the items that need attention or state a condition.
    const notices = allNotices.filter(notice => notice.kind !== 'succeeded');
    const shown = notices.slice(0, 4);
    const rest = notices.length - shown.length;
    // Compact timeline: a severity dot, title + condition on the first line,
    // the exact moment on its own line, the relative time on the right.
    const renderNotice = (notice, index) => {
      const at = notice.runAt || notice.completedAt;
      return h('div', {
        key: notice.kind + '-' + index,
        className: 'dti-notice-row',
        'data-level': notice.level || 'info',
      },
        h('span', { className: 'dti-notice-dot', 'aria-hidden': 'true' }),
        h('div', { className: 'dti-notice-main' },
          h('div', { className: 'dti-notice-line' },
            h('span', { className: 'dti-notice-title', title: notice.title }, notice.title),
            h('span', { className: 'dti-notice-state' }, noticeLabel(notice)),
            at ? h('span', { className: 'dti-notice-time' }, formatElapsed(at)) : null),
          h('div', { className: 'dti-notice-detail' }, noticeDetail(notice))));
    };
    const body = shown.length === 0
      ? h('div', { className: 'dti-empty-hint' }, t('noticesEmpty'))
      : h('div', { className: 'dti-notice-list' }, shown.map(renderNotice));
    return h('div', { className: inRail ? 'dti-notices dti-notices-inrail' : 'dti-notices' },
      inRail ? null : h('div', { className: 'dti-section-label' }, t('notices')),
      body,
      rest > 0 ? h('div', { className: 'dti-notice-more' }, t('noticeMore', { count: rest })) : null);
  }

  /** Run health: three hairline-separated blocks — runs, issues, next runs. */
  function RunHealthPanel({ health, inRail, openSession, reportCount }) {
    // Hooks run before the guard so the hook order stays stable across renders.
    const rootRef = React.useRef(null);
    const [pop, setPop] = React.useState(null);
    // Clicking outside the trigger or its card dismisses the card; so does
    // Escape, so a keyboard user is never trapped inside it.
    React.useEffect(() => {
      if (!pop) return undefined;
      const onDown = event => {
        const target = event.target;
        if (target && target.closest && (target.closest('.dti-issue-pop')
          || target.closest('.dti-health-issue') || target.closest('.dti-health-link'))) return;
        setPop(null);
      };
      const onKey = event => { if (event.key === 'Escape') setPop(null); };
      // A fixed card would detach from its row on scroll, so dismiss instead —
      // but scrolling INSIDE the card (its own error list, scrollbar drag
      // included) fires the same capture-phase scroll event and must not
      // close the dialog.
      const onReflow = event => {
        const target = event && event.target;
        if (target && target.closest && target.closest('.dti-issue-pop')) return;
        setPop(null);
      };
      document.addEventListener('mousedown', onDown);
      document.addEventListener('keydown', onKey);
      window.addEventListener('scroll', onReflow, true);
      window.addEventListener('resize', onReflow, true);
      return () => {
        document.removeEventListener('mousedown', onDown);
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('scroll', onReflow, true);
        window.removeEventListener('resize', onReflow, true);
      };
    }, [pop]);
    if (!health || typeof health !== 'object') return null;
    const counts = health.counts && typeof health.counts === 'object' ? health.counts : {};
    const issues = Array.isArray(health.recentIssues) ? health.recentIssues : [];
    const nextRuns = Array.isArray(health.nextRuns) ? health.nextRuns : [];
    const totalRuns = Number(health.total) || 0;
    const windowDays = Number(health.windowDays) || 0;
    const scheduler = health.scheduler && typeof health.scheduler === 'object' ? health.scheduler : null;
    const reports = Math.max(0, Number(reportCount) || 0);
    const labels = COPY[locale()].state || {};
    // Canonical state -> the page dictionary key (two aliases share one label).
    const stateLabel = status => {
      const key = status === 'blocked_requires_user' ? 'needs_user'
        : status === 'unknown_after_restart' ? 'unknown'
          : status === 'skipped_overlap' ? 'skipped' : status;
      return labels[key] || status;
    };
    // CapGen parity: a failed/timed-out/unknown run is "bad", missed/needs-user
    // is "warn"; anything else carries no tone.
    const toneOf = status => (status === 'failed' || status === 'timed_out' || status === 'unknown_after_restart') ? 'bad'
      : (status === 'missed' || status === 'blocked_requires_user') ? 'warn' : null;
    // Only the states a healthy board reports: running / succeeded / failed.
    // Cancelled and skipped ticks are noise here — the runs page still lists them.
    const activeCount = (Number(counts.running) || 0) + (Number(counts.queued) || 0) + (Number(counts.starting) || 0);
    const countParts = [
      ['succeeded', Number(counts.succeeded) || 0],
      ['failed', Number(counts.failed) || 0],
      ['running', activeCount],
      ['timed_out', Number(counts.timed_out) || 0],
      ['missed', Number(counts.missed) || 0],
      ['needs_user', Number(counts.blocked_requires_user) || 0],
      ['unknown', (Number(counts.unknown_after_restart) || 0) + (Number(counts.unknown) || 0)],
    ].filter(([, value]) => value > 0);
    const countsText = countParts.map(([key, value]) => (labels[key] || key) + ' ' + value).join(' · ');
    const schedulerOk = scheduler !== null && scheduler.state === 'active';
    // Anchor a fixed card beside whichever row was clicked (never over it).
    const place = event => {
      const rect = event.currentTarget.getBoundingClientRect();
      const maxW = 380;
      const minW = 240;
      const tipGap = 9;      // shell right edge -> row left
      const arrowDrop = 10;  // shell top above row top, so the pointer centres on the row
      const width = Math.min(maxW, Math.max(minW, window.innerWidth - 24));
      let left = rect.left - tipGap - width;
      let top;
      if (left < 8) {
        left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
        top = rect.bottom + 12;
      } else {
        top = Math.max(8, rect.top - arrowDrop);
      }
      return { left, top, width };
    };
    const toggleIssue = (issue, index, event) => {
      if (event && event.stopPropagation) event.stopPropagation();
      if (pop && pop.kind === 'issue' && pop.index === index) { setPop(null); return; }
      setPop({ kind: 'issue', issue, index, ...place(event) });
    };
    const toggleScheduler = event => {
      if (event && event.stopPropagation) event.stopPropagation();
      if (pop && pop.kind === 'scheduler') { setPop(null); return; }
      setPop({ kind: 'scheduler', ...place(event) });
    };
    // The reason behind 正常/异常: a live host status needs no prose, a derived
    // one states the newest fire and the cycle it is being compared with.
    const schedulerDetail = () => {
      if (!scheduler || scheduler.state === 'unavailable') return t('schedulerDetailUnavailable');
      if (scheduler.state === 'standby') return t('schedulerDetailStandby');
      const value = scheduler.lastFiredAt ? formatElapsed(scheduler.lastFiredAt) : '';
      if (!value) return t('schedulerDetailUnavailable');
      if (scheduler.state === 'stopped') {
        return t('schedulerDetailStopped', { value, cycle: Number(scheduler.minCycleHours) || 0 });
      }
      return t('schedulerDetailActive', { value });
    };
    // Inside the right rail the section title lives in the rail panel head, so
    // the panel drops its own title and card chrome to avoid a nested box.
    const parts = inRail ? [] : [h('div', { className: 'dti-section-label' }, t('runHealth'))];
    // Block 1: the runs themselves, the reports they produced, the scheduler.
    parts.push(h('div', { className: 'dti-health-section' },
      h('div', { className: 'dti-health-grid' },
        h('span', { className: 'dti-health-key' }, t('healthRuns')),
        h('span', { className: 'dti-health-val' }, countsText || t('noRunRecord')),
        h('span', { className: 'dti-health-key' }, t('healthReports')),
        h('span', { className: 'dti-health-val' }, t('healthReportsDone', { count: reports })),
        h('span', { className: 'dti-health-key' }, t('scheduler')),
        scheduler !== null
          ? h('span', {
              className: 'dti-health-val dti-health-link' + (schedulerOk ? '' : ' dti-health-bad'),
              role: 'button',
              tabIndex: 0,
              'aria-expanded': pop && pop.kind === 'scheduler' ? 'true' : 'false',
              title: t('scheduler'),
              onClick: toggleScheduler,
              onKeyDown: event => {
                if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
                  event.preventDefault();
                  toggleScheduler(event);
                }
              },
            }, schedulerOk ? t('schedulerOk') : t('schedulerBad'))
          : h('span', { className: 'dti-health-val' }, '—'))));
    // Block 2: the newest failures, each one click away from its error text.
    parts.push(h('div', { className: 'dti-health-section' },
      h('div', { className: 'dti-health-title' }, t('recentIssues')),
      issues.length > 0
        ? issues.map((issue, index) => {
            const tone = toneOf(issue.status);
            return h('div', {
              key: String(index),
              className: 'dti-health-row dti-health-issue',
              role: 'button',
              tabIndex: 0,
              'aria-expanded': pop && pop.kind === 'issue' && pop.index === index ? 'true' : 'false',
              title: t('recentIssues'),
              onClick: event => toggleIssue(issue, index, event),
              onKeyDown: event => {
                if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
                  event.preventDefault();
                  toggleIssue(issue, index, event);
                }
              },
            },
              h('span', { className: 'dti-health-dot', 'data-tone': tone || undefined }),
              h('span', { className: 'dti-health-name' }, issue.title || issue.taskId || '—'),
              h('span', { className: 'dti-health-status', 'data-tone': tone || undefined }, stateLabel(issue.status)),
              issue.resumed === true ? h('span', { className: 'dti-health-recovered' }, t('runResumed')) : null,
              issue.recoveredByRunId ? h('span', { className: 'dti-health-recovered' }, t('healthRecovered')) : null);
          })
        : h('div', { className: 'dti-health-empty' },
            totalRuns > 0
              ? (windowDays > 0 ? t('healthNoIssues', { count: windowDays }) : t('healthNoIssuesAll'))
              : t('noRunRecord'))));
    // Block 3: what fires next, read as a distance ("1小时后") not a timestamp.
    parts.push(h('div', { className: 'dti-health-section' },
      h('div', { className: 'dti-health-title' }, t('nextRuns')),
      nextRuns.length > 0
        ? nextRuns.map((task, index) => h('div', { key: String(index), className: 'dti-health-row' },
            h('span', { className: 'dti-health-name' }, task.title || task.id),
            h('span', { className: 'dti-card-meta', title: formatTime(task.nextRunAt) }, formatRelativeFuture(task.nextRunAt))))
        : h('div', { className: 'dti-health-empty' }, t('nextRunsEmpty'))));
    if (pop) {
      const style = { left: pop.left + 'px', top: pop.top + 'px', width: pop.width + 'px' };
      if (pop.kind === 'scheduler') {
        parts.push(h('div', { className: 'dti-issue-pop', role: 'dialog', style,
            onMouseDown: event => { if (event && event.stopPropagation) event.stopPropagation(); } },
          h('div', { className: 'dti-issue-pop-body' },
            h('div', { className: 'dti-issue-pop-head' },
              h('span', { className: 'dti-issue-pop-title' }, t('scheduler'))),
            h('div', { className: 'dti-issue-pop-meta' }, schedulerOk ? t('schedulerOk') : t('schedulerBad')),
            h('div', { className: 'dti-issue-pop-text' }, schedulerDetail()))));
      } else {
        const issue = pop.issue || {};
        const errs = Array.isArray(issue.errors) ? issue.errors : [];
        parts.push(h('div', { className: 'dti-issue-pop', role: 'dialog', style,
            onMouseDown: event => { if (event && event.stopPropagation) event.stopPropagation(); } },
          h('div', { className: 'dti-issue-pop-body' },
            h('div', { className: 'dti-issue-pop-head' },
              h('span', { className: 'dti-issue-pop-title' }, issue.title || issue.taskId || '—')),
            h('div', { className: 'dti-issue-pop-meta' },
              stateLabel(issue.status || '') + ' · '
              + t('errors', { count: Number(issue.errorCount) || 0 }) + ' · '
              + (issue.startedAt ? formatTime(issue.startedAt) : '—')),
            errs.length === 0
              ? h('div', { className: 'dti-issue-pop-empty' }, t('noRunRecord'))
              : h('div', { className: 'dti-issue-pop-errors' }, errs.map((err, i) =>
                  h('div', { key: 'err' + i, className: 'dti-issue-err' },
                    (err.tool || err.call || err.code)
                      ? h('div', { className: 'dti-issue-errhead' },
                          err.tool ? h('span', { className: 'dti-issue-errtool' }, err.tool) : null,
                          err.call ? h('span', { className: 'dti-issue-errcall', title: String(err.call) }, String(err.call)) : null,
                          err.code ? h('code', { className: 'dti-issue-errcode' }, String(err.code)) : null)
                      : null,
                    h('div', { className: 'dti-issue-errmsg' }, String(err.message || ''))))),
            issue.sessionId && openSession
              ? h('div', { className: 'dti-issue-pop-actions' },
                  h(UiButton, {
                    className: 'dti-btn dti-btn-sm',
                    type: 'button',
                    onClick: () => { setPop(null); openSession(String(issue.sessionId)); },
                  }, t('openSession')))
              : null)));
      }
    }
    return h('div', { ref: rootRef, className: inRail ? 'dti-health dti-health-inrail' : 'dti-health' }, parts);
  }

  /**
   * Rail panel: CapGen's BoardPanel — a collapsible card whose head carries a
   * chevron toggle, an optional meta hint and an optional action button.
   */
  function RailPanel({ id, title, meta, action, open, onToggle, children }) {
    return h('section', { className: 'dti-railpanel', id, 'data-collapsed': open === true ? 'false' : 'true' },
      h('div', { className: 'dti-railpanel-head' },
        h('button', {
          type: 'button',
          className: 'dti-railpanel-toggle',
          'aria-expanded': open === true ? 'true' : 'false',
          'aria-controls': id + '-body',
          title: open === true ? t('collapsePanel') : t('expandPanel'),
          onClick: onToggle,
        },
          h('span', null, title),
          h(IconChevronDownOutlineRegular, { size: 14, className: 'dti-railpanel-chevron' })),
        meta || null,
        action || null),
      h('div', { id: id + '-body', className: 'dti-railpanel-body', hidden: open !== true }, children));
  }

  /** Right rail: stacked collapsible panels, CapGen style. The rail itself is
      opened and closed from the board filter row; each panel remembers whether
      it is open, so a reload keeps the layout. */
  function BoardRail({ version, days, onGotoTasks, onGotoRuns, openSession }) {
    // The rail is hidden by its container, never unmounted here, so the hooks
    // keep the same order across open and closed renders.
    // The health panel follows the board window, so its counts and its hint
    // ("最近 7 天") can never disagree with the stats strip above.
    const state = useEndpoint('/summary' + (days && days !== '0' ? '?days=' + days : ''), version);
    const [healthOpen, setHealthOpen] = usePersistedFlag('dti.panel.health', true);
    const [noticesOpen, setNoticesOpen] = usePersistedFlag('dti.panel.notices', true);
    const health = state.data && state.data.health ? state.data.health : null;
    const windowText = days && days !== '0'
      ? t('healthWindowDays', { count: Number(days) })
      : t('healthWindowAll');
    return h('aside', { className: 'dti-rail' },
      h(RailPanel, {
        id: 'dti-panel-health',
        title: t('runHealth'),
        meta: h('span', { className: 'dti-health-window' }, windowText),
        action: onGotoRuns
          ? h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button', onClick: onGotoRuns }, t('healthViewRuns'))
          : null,
        open: healthOpen,
        onToggle: () => setHealthOpen(!healthOpen),
      },
        health
          ? h(RunHealthPanel, {
              health, inRail: true, openSession,
              reportCount: state.data && state.data.reportCount,
            })
          : h('div', { className: 'dti-empty-hint' }, t('loading'))),
      h(RailPanel, {
        id: 'dti-anchor-notices',
        title: t('notices'),
        open: noticesOpen,
        onToggle: () => setNoticesOpen(!noticesOpen),
      },
        h(NoticesSection, { version, inRail: true })));
  }
