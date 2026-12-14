  // The bundle's npm name; pluginNavigation.openBundle matches it exactly.
  const DTI_PACKAGE_NAME = '@alpar/dsh-dti-intel';

  /**
   * Open this bundle's page in the host's Plugins manager, then scroll its
   * config card into view. Uses the host's public `pluginNavigation.openBundle`
   * and falls back to selecting the Plugins panel. Both are probed at click
   * time, not at apply time, so a late-loaded service is still found.
   */
  function openDtiPluginSettings(ctx) {
    let opened = false;
    try {
      const nav = ctx && typeof ctx.get === 'function' ? ctx.get('pluginNavigation') : undefined;
      if (nav && typeof nav.openBundle === 'function') { nav.openBundle(DTI_PACKAGE_NAME); opened = true; }
    } catch {}
    if (!opened) {
      try {
        const layout = ctx && typeof ctx.get === 'function' ? ctx.get('layout') : undefined;
        if (layout && typeof layout.selectPanel === 'function') { layout.selectPanel('plugins'); opened = true; }
      } catch {}
    }
    if (opened) scrollDtiConfigCardIntoView();
    return opened;
  }

  /** Wait for the bundle page to render, then bring its config card into view. */
  function scrollDtiConfigCardIntoView() {
    if (typeof document === 'undefined') return;
    const selector = '[data-plugin-detail="' + DTI_PACKAGE_NAME + '"] .dti-config-card';
    let tries = 0;
    const tick = () => {
      if (typeof document === 'undefined') return;
      let card = null;
      try { card = document.querySelector(selector); } catch { card = null; }
      if (card === null) {
        if (tries < 60) { tries += 1; setTimeout(tick, 50); }
        return;
      }
      if (typeof card.scrollIntoView === 'function') {
        try { card.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
        catch { try { card.scrollIntoView(); } catch {} }
      }
    };
    tick();
  }

  function DtiDailyPage(props) {
    ensureStyle();
    // Injected by the host slot; opens a finished run's own session. Optional.
    const openSession = props && typeof props.openSession === 'function' ? props.openSession : null;
    const openPluginSettings = props && typeof props.openPluginSettings === 'function' ? props.openPluginSettings : null;
    const [tab, setTab] = React.useState('board');
    const [version, setVersion] = React.useState(0);
    const [openDate, setOpenDate] = React.useState('');
    const [pickedDay, setPickedDay] = React.useState('');
    const [showNewTask, setShowNewTask] = React.useState(false);
    // A task the shared live strip asked to open. It carries a sequence so the
    // same task can be opened again after the user goes back to the list.
    const [openTaskRequest, setOpenTaskRequest] = React.useState(null);
    const openTask = task => {
      const id = String(task && task.id || '');
      if (!id) return;
      setOpenTaskRequest({ id, at: Date.now() });
      setTab('tasks');
    };

    const options = [
      { value: 'board', label: t('viewBoard') },
      { value: 'tasks', label: t('viewTasks') },
      { value: 'runs', label: t('viewRuns') },
    ];

    const [railCollapsed, setRailCollapsed] = usePersistedFlag('dti.rail.collapsed', false);
    // Board time-range filter, lifted so the stats strip and the report list
    // share one window; the filter sits above the stats.
    const [reportDays, setReportDays] = React.useState('0');
    // The board's own signal: if the first report page is already cached, the
    // layout paints instantly; otherwise the whole board skeleton shows now.
    // Must match the paged list's cache key exactly, or the prewarm warms a
    // second copy and the board pays for two reads of the same first page.
    const boardState = useEndpoint('/reports?days=' + (reportDays || '0') + '&limit=20', version);
    const mountAtRef = React.useRef(0);
    if (!mountAtRef.current) mountAtRef.current = nowMs();
    const boardReadyRef = React.useRef(false);

    React.useEffect(() => {
      // First mount: click -> mount. The click may be the sidebar entry rather
      // than a tab, so fall back to the module boot as the clock start.
      const stamp = nowMs();
      const start = lastTabClickAt || pageBootAt;
      if (typeof window !== 'undefined') {
        window.__DTI_LAST_TIMING__ = {
          clickToMountMs: Math.max(0, stamp - start),
          mountToBoardMs: null,
          at: new Date().toISOString(),
        };
      }
    }, []);

    React.useEffect(() => {
      if (boardReadyRef.current) return;
      if (!boardState.data) return;
      boardReadyRef.current = true;
      const stamp = nowMs();
      const previous = typeof window !== 'undefined' && window.__DTI_LAST_TIMING__ ? window.__DTI_LAST_TIMING__ : {};
      if (typeof window !== 'undefined') {
        window.__DTI_LAST_TIMING__ = {
          clickToMountMs: typeof previous.clickToMountMs === 'number'
            ? previous.clickToMountMs
            : Math.max(0, mountAtRef.current - (lastTabClickAt || pageBootAt)),
          mountToBoardMs: Math.max(0, stamp - mountAtRef.current),
          at: new Date().toISOString(),
        };
      }
    }, [boardState.data]);

    // The 12-month heatmap lives on the Runs page as a full-width panel above
    // the run list; a picked day narrows the list below it. The picked day is
    // lifted here so the calendar and the run list share it.
    const onHeatmap = () => h('div', { id: 'dti-anchor-heatmap', className: 'dti-heat-full' },
      h(HeatmapSection, { version }));

    const showBoardSkeleton = tab === 'board' && !openDate && !boardState.data
      && (boardState.status === 'loading' || boardState.status === 'revalidating');

    let body;
    if (tab === 'board') {
      body = openDate
        ? h(ReportView, { date: openDate, onBack: () => setOpenDate('') })
        : showBoardSkeleton
          ? h(BoardSkeleton, { railOpen: !railCollapsed })
          : h(BoardView, {
              version, days: reportDays, onOpenReport: setOpenDate, onGotoTasks: () => setTab('tasks'),
            });
    } else if (tab === 'tasks') body = h(TasksView, { version, onRefresh: () => setVersion(v => v + 1), onOpenSession: openSession, openTaskRequest });
    else body = h(RunsView, { version, heatmap: onHeatmap(), pickedDay, onOpenSession: openSession });

    // The rail only belongs on the board: task and run pages already fill the width.
    const showRail = tab === 'board' && !openDate;
    // Stats sit above the split so they span the full page width, independent
    // of the reading column / rail split below.
    const statsRow = showRail
      ? h(BoardStats, { version, days: reportDays, onGotoTasks: () => setTab('tasks') })
      : null;
    // The time-range filter that drives both the stats and the report list sits
    // directly above the stats strip, board only.
    const boardFilterRow = showRail
      ? h('div', { className: 'dti-filter-row dti-board-filter' },
          h('button', { type: 'button', className: 'dti-filter' + (reportDays === '7' ? ' dti-filter-on' : ''), onClick: () => setReportDays('7') }, t('days7')),
          h('button', { type: 'button', className: 'dti-filter' + (reportDays === '30' ? ' dti-filter-on' : ''), onClick: () => setReportDays('30') }, t('days30')),
          h('button', { type: 'button', className: 'dti-filter' + (reportDays === '0' ? ' dti-filter-on' : ''), onClick: () => setReportDays('0') }, t('daysAll')),
          h(UiButton, { type: 'button', className: 'dti-btn dti-btn-sm dti-force-refresh', onClick: forceReloadPage }, t('forceRefresh')),
          h(UiButton, {
            type: 'button',
            className: 'dti-btn dti-btn-sm dti-rail-switch',
            'aria-expanded': railCollapsed ? 'false' : 'true',
            'aria-controls': 'dti-board-rail',
            onClick: () => setRailCollapsed(!railCollapsed),
          },
            railCollapsed ? h(IconChevronLeftOutlineRegular, { size: 13 }) : h(IconChevronRightOutlineRegular, { size: 13 }),
            h('span', null, railCollapsed ? t('showRail') : t('hideRail'))))
      : null;
    // Filter sits directly on top of the stats, tighter than the page rhythm.
    const boardHead = showRail
      ? h('div', { className: 'dti-board-head' }, boardFilterRow, statsRow)
      : null;

    const mainRow = showRail
      ? h('div', { className: 'dti-split', 'data-rail': railCollapsed ? 'closed' : 'open' },
          h('div', { className: 'dti-split-main' }, body),
          h('div', { className: 'dti-split-rail', id: 'dti-board-rail', hidden: railCollapsed },
            h(BoardRail, {
              version, days: reportDays,
              onGotoTasks: () => setTab('tasks'),
              onGotoRuns: () => setTab('runs'),
              openSession,
            })))
      : body;

    // While the board skeleton owns the viewport, the real stats/rail are not
    // mounted yet: the skeleton already carries their shape.
    const renderedMainRow = showBoardSkeleton ? body : mainRow;

    const openNewTask = () => setShowNewTask(true);

    return h('div', { className: 'dti-page dti-root' + (openDate ? ' dti-page-narrow' : '') },
      h('div', { className: 'dti-page-head' },
        h('div', { className: 'dti-page-titles' },
          h('div', { className: 'dti-page-titlerow' },
            h('h1', { className: 'dti-page-title' }, t('title')),
            openPluginSettings
              ? h('button', {
                  type: 'button',
                  className: 'dti-plugin-settings',
                  title: t('pluginSettingsHint'),
                  onClick: () => { openPluginSettings(); },
                },
                  h('span', { className: 'dti-plugin-settings-icon', 'aria-hidden': 'true' }, '\u2699'),
                  t('pluginSettings'))
              : null),
          h('div', { className: 'dti-page-sub' }, t('subtitle'))),
        h('div', { className: 'dti-page-nav' },
          h(SegmentedControl, {
            id: 'dti-page-tabs',
            value: tab,
            options,
            label: t('title'),
            disabled: false,
            className: 'dti-segmented',
            onChange: next => { markTabClick(); setTab(next); setOpenDate(''); setPickedDay(''); setOpenTaskRequest(null); },
          })),
        h('div', { className: 'dti-page-actions' },
          h(UiButton, { className: 'dti-btn dti-btn-primary dti-btn-native', type: 'button', onClick: openNewTask },
            '+ ' + t('newTask')))),
      h('div', { className: 'dti-page-scroll' },
        h('div', { className: 'dti-page-inner' },
          h(PageBanners, { version, onRetry: () => setVersion(value => value + 1) }),
          // The live-task strip belongs to the page shell, exactly like the
          // error banner: it shows on every page, and both actions work from
          // wherever the user is. No extra condition — a running task is
          // page-level state, not board-only state.
          h('div', { className: 'dti-live-strip' }, h(RunningTasksPanel, { version, onOpen: openTask })),
          showBoardSkeleton ? null : boardHead,
          renderedMainRow)),
      h(NewTaskModal, {
        open: showNewTask,
        onClose: () => setShowNewTask(false),
        onCreated: () => { setShowNewTask(false); setTab('tasks'); setVersion(value => value + 1); },
      }));
  }

  const PAGE_LOCALE_NS = 'dti.page';

  /** Register the page's dictionaries with the host locale channel and follow switches. */
  function installLocale(ctx) {
    const register = () => {
      try {
        ctx.locale.register(PAGE_LOCALE_NS, { zh: COPY.zh, en: COPY.en })
      } catch {}
    }
    const sync = snapshot => {
      const active = String(snapshot?.active || '')
      pageLocale = active === 'zh' || active === 'en' ? active : null
    }
    try {
      register()
      sync(ctx.locale.getSnapshot())
      ctx.on('locale/change', sync)
    } catch {}
  }

  /** Register the sidebar row and the main panel under one id. */
  function apply(ctx) {
    installLocale(ctx);
    ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
      name: 'sidebar.panellist',
      id: PANEL_ID,
      order: 30,
      label: () => t('panel'),
    }, DtiPanelIcon));

    ctx.slots.inject('main', () => ctx.slots.register({
      name: 'main',
      key: PANEL_ID,
      // The host's own schedule UI opens a session through uiWorkspace.openSession
      // (after checking the link is available). sessionController.open is a
      // persistence-level call that needs a SessionAccess, so it is not the
      // right door for a page-level jump.
      inject: () => ({
        openSession: id => {
          try {
            const workspace = ctx.get?.('uiWorkspace')
            if (workspace && typeof workspace.openSession === 'function') {
              workspace.openSession(String(id))
              return true
            }
          } catch {}
          return false
        },
        // Jump to this bundle's page in the Plugins manager and reveal its
        // config card; see openDtiPluginSettings for the service probing.
        openPluginSettings: () => openDtiPluginSettings(ctx),
      }),
    }, DtiDailyPage));

    // Warm the two hottest endpoints after first paint. Idle callback keeps the
    // warm-up off the critical path; browsers without it fall back to a timer.
    try {
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(startWarm, { timeout: 4000 });
      } else if (typeof setTimeout === 'function') {
        setTimeout(startWarm, 2000);
      }
    } catch {
      try { if (typeof setTimeout === 'function') setTimeout(startWarm, 2000); } catch {}
    }
  }

  exports.name = 'dti-daily-page';
  exports.apply = apply;
  exports.inject = ['slots', 'locale'];
  exports.DtiDailyPage = DtiDailyPage;
  // Exported for the render harness: the detail view is a pure function of a
  // task, so it can be rendered without driving the list's state.
  exports.TaskDetail = TaskDetail;
  exports.TasksView = TasksView;
  exports.TaskConfigForm = TaskConfigForm;
  exports.DtiPanelIcon = DtiPanelIcon;
  exports.PANEL_ID = PANEL_ID;
  exports.PAGE_ROUTE = PAGE_ROUTE;
  // P6 test hooks: pure handles over the snapshot/cache layer so the vm harness
  // can verify TTL, size limits and the versioned key without a DOM.
  exports.__lazyTest__ = {
    readSnapshot,
    writeSnapshot,
    snapshotKey,
    SNAPSHOT_KEY: SNAPSHOT_KEY_PREFIX,
    SNAPSHOT_VERSION,
    SNAPSHOT_TTL_MS,
    SNAPSHOT_MAX_BYTES,
    clearPageCache,
    getPageCache,
    startWarm,
    markTabClick,
  };
  return module.exports;
} });
