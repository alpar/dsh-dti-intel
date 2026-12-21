  // The per-row menu's glyphs come from the host icon set (`IconEditOutlineRegular`
  // and friends, imported in prelude.js). A local path table used to live here;
  // it was removed with the hand-built menu so there is one icon source, not two.

  /**
   * The row's action menu, built on the host's `Menu` primitive — the same one
   * `trigger.js` uses. It used to be hand-built from divs with a
   * `stopPropagation` guard, which meant clicking anywhere else on the page left
   * it hanging open: the close only ever happened through its own button or by
   * picking an item. The primitive owns outside-click, Escape, focus return and
   * portalling, so none of that has to be reimplemented (and cannot drift).
   *
   * `open` is owned by the list, not by this row, so exactly one menu can be
   * expanded across the table.
   */
  function TaskRowMenu({ task, open, onToggle, onClose, onOpen, onRefresh }) {
    const [busy, setBusy] = React.useState('');
    const [error, setError] = React.useState('');
    const act = async (action, label) => {
      setBusy(label); setError('');
      try {
        if (action === 'open') { onOpen(task); setBusy(''); return; }
        if (action === 'hibernate') {
          await postJson('/task/hibernate', { id: task.id });
          onRefresh && onRefresh();
          return;
        }
        if (action === 'sync') {
          await postJson('/task/sync', { id: task.id });
          onRefresh && onRefresh();
          return;
        }
        await postJson('/task/action', { id: task.id, action, copySuffix: action === 'duplicate' ? t('copySuffix') : undefined });
        onRefresh && onRefresh();
      } catch (e) {
        // A silent catch here would look like a dead button: the row must say
        // why the action did not take effect.
        setError(e?.message || t('actionFailed'));
        setBusy('');
      }
    };
    const items = [
      { id: 'open', label: t('editTask'), icon: h(IconEditOutlineRegular, { size: 14 }) },
      { id: 'toggle', label: task.status === 'active' ? t('pause') : t('resume'),
        icon: h(task.status === 'active' ? IconPauseOutlineRegular : IconPlayOutlineRegular, { size: 14 }) },
      { id: 'run', label: t('runNow'), icon: h(IconPlayOutlineRegular, { size: 14 }) },
      { id: 'duplicate', label: t('duplicate'), icon: h(IconCopyOutlineRegular, { size: 14 }) },
    ];
    // The second group is separated by the host's own divider (`separatorBefore`)
    // rather than a hand-drawn hairline, so the destructive entry reads the same
    // as every other menu in the app.
    const children = [];
    if (task.origin === 'builtin') {
      children.push(h(MenuItemButton, {
        key: 'sync', separatorBefore: true,
        icon: h(IconRefreshOutlineRegular, { size: 14 }),
        onSelect: () => { onClose(); act('sync'); },
      }, t('syncTemplate')));
      children.push(h(MenuItemButton, {
        key: 'hibernate',
        icon: h(IconRefreshOutlineRegular, { size: 14 }),
        onSelect: () => { onClose(); act('hibernate'); },
      }, t('hibernate')));
    } else {
      children.push(h(MenuItemButton, {
        key: 'delete', danger: true, separatorBefore: true,
        icon: h(IconTrashOutlineRegular, { size: 14 }),
        onSelect: () => {
          onClose();
          if (typeof window !== 'undefined' && !window.confirm(t('deleteTaskConfirm', { title: task.title || task.id }))) return;
          act('delete', '…');
        },
      }, t('deleteTask')));
    }
    const parts = [
      h(Menu, {
        open,
        anchor: h('button', {
          className: 'dti-menu-btn', type: 'button', title: t('more'),
          'aria-haspopup': 'menu', 'aria-expanded': open ? 'true' : 'false',
          onClick: onToggle,
        }, busy || h(IconEllipsisOutlineRegular, { size: 16 })),
        items,
        children,
        onSelect: id => {
          onClose();
          if (id === 'toggle') { act(task.status === 'active' ? 'pause' : 'resume'); return; }
          act(id);
        },
        onClose,
        align: 'end',
        portal: true,
      }),
    ];
    if (error) parts.push(h('span', { className: 'dti-action-error' }, error));
    return h('div', { className: 'dti-menu-wrap' }, parts);
  }

  /**
   * A task's category, normalised to a known kind. The icon tile and the
   * category tag share this one value, so they always draw in the same colour
   * family (CapGen's rule). Unknown categories fall back to daily.
   */
  function taskCategory(task) {
    const key = String((task && task.category) || '')
    return Object.prototype.hasOwnProperty.call(KIND_GLYPHS, key) ? key : 'daily'
  }

  /** One task row: the six columns the list needs, plus an inline action menu. */
  function TaskRow({ task, onOpen, picked, onPick, onRefresh, menuOpen, onMenuToggle, onMenuClose }) {
    const statusLabel = task.status === 'active' ? t('enabled') : task.status === 'paused' ? t('paused') : t('ended');
    const pillClass = task.status === 'active' ? ' dti-pill-ok' : task.status === 'ended' ? ' dti-pill-err' : '';
    const open = () => onOpen(task);
    return h('div', { className: 'dti-task-row' + (picked ? ' dti-row-picked' : '') },
      h('input', {
        className: 'dti-pick', type: 'checkbox', checked: picked === true,
        'aria-label': task.title || task.id,
        onChange: () => onPick && onPick(),
        onClick: event => event.stopPropagation(),
      }),
      h('div', { className: 'dti-task-iconcell' }, h(KindIcon, { category: taskCategory(task) })),
      h('div', { className: 'dti-task-titleblock', role: 'button', tabIndex: 0, onClick: open,
        onKeyDown: event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); } } },
        h('div', { className: 'dti-task-namerow' },
          h('span', { className: 'dti-card-title' }, task.title || task.id),
          h('span', { className: 'dti-cat dti-cat-' + taskCategory(task) },
            (COPY[locale()].categories || {})[taskCategory(task)] || taskCategory(task)),
          task.origin === 'builtin' ? h('span', { className: 'dti-tag' }, t('builtin')) : null),
        task.description ? h('div', { className: 'dti-task-desc' }, task.description) : null),
      h('div', { className: 'dti-task-sched' },
        h('div', { className: 'dti-task-sched-trigger' }, scheduleLine(task) || '—'),
        task.timeZone ? h('div', { className: 'dti-task-sched-zone' }, task.timeZone) : null),
      h('div', { className: 'dti-task-next' },
        h('div', { className: 'dti-task-next-at' }, task.nextRunAt ? formatTime(task.nextRunAt) : '—'),
        task.nextRunAt ? h('div', { className: 'dti-task-next-rel' }, relativeDay(task.nextRunAt)) : null),
      h('div', { className: 'dti-task-statuscell' },
        h(Pill, { className: 'dti-pill' + pillClass }, statusLabel),
        h(TaskRowMenu, { task, open: menuOpen === true, onToggle: onMenuToggle, onClose: onMenuClose, onOpen, onRefresh })));
  }


  // Letters only; the full name comes from the locale table so an English page
  // never shows 周一. Values stay numeric because that is what the trigger stores.
  const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7].map(value => ({
    value,
    get label() { return (COPY[locale()].weekdayLetters || [])[value - 1] || String(value) },
  }));
  // CapGen's list: the handful of zones a scheduled task realistically lands
  // on. The scheduler itself accepts any IANA zone, so a task already saved on
  // another zone keeps working — only the picker is short.
  const TIMEZONES = [
    'Asia/Shanghai', 'Asia/Hong_Kong', 'Asia/Tokyo', 'Asia/Singapore',
    'Europe/London', 'Europe/Paris', 'America/New_York', 'America/Los_Angeles', 'UTC',
  ];

  // A shipped preset publishes no name; the host resolves it from its locales
  // (see agent-preset-registry/display). The registry roster therefore hands us
  // the bare id, so without this table the picker would read "standard"
  // instead of "标准模式". Same four ids the host treats as built-in.
  const BUILT_IN_MODE_KEYS = {
    standard: 'presetStandardName', ptc: 'presetPtcName',
    minimal: 'presetMinimalName', cordis: 'presetCordisName',
  };
  /** Localized label for a mode id, falling back to the roster title or the id. */
  function modeTitle(id, fallback) {
    const key = BUILT_IN_MODE_KEYS[String(id)];
    return key ? t(key) : String(fallback || id || '');
  }

  // Every day a month can have; a task on the 30th still fires in February's
  // calendar as the 28th, which the scheduler already handles.
  const MONTH_DAYS = Array.from({ length: 31 }, (_, index) => index + 1);

  /** Schedule headline without the clock/zone: those live in the small hint. */
  /**
   * The schedule a task row carries, in the `timing` shape the config screen
   * builds. A list row's `trigger` is already a display string, so it cannot be
   * posted back; the structured fields are the only usable source.
   * @param task - a task or template row.
   * @returns the timing block, or undefined when the row has no schedule.
   */
  function rowTiming(task) {
    if (!task || typeof task !== 'object') return undefined;
    const kind = String(task.kind || task.cadence || '');
    const clock = String(task.time || '').length === 5 ? String(task.time) + ':00' : String(task.time || '');
    const zone = String(task.timeZone || 'Asia/Shanghai');
    if (!clock) return undefined;
    if (kind === 'weekly') {
      const weekdays = Array.isArray(task.weekdays)
        ? task.weekdays.map(Number).filter(day => day >= 1 && day <= 7).sort((a, b) => a - b)
        : [];
      return weekdays.length > 0
        ? { kind: 'weekly', weekly: { time: clock, time_zone: zone, weekdays } }
        : undefined;
    }
    if (kind === 'monthly' || kind === 'cron') {
      const dom = task.dayOfMonth === 'last' ? 28 : Math.min(31, Math.max(1, Number(task.dayOfMonth) || 1));
      const [hh, mm] = clock.split(':');
      return { kind: 'cron', cron: { expression: mm + ' ' + hh + ' ' + dom + ' * *', time_zone: zone } };
    }
    if (kind === 'daily') return { kind: 'daily', daily: { time: clock, time_zone: zone } };
    return undefined;
  }

  function scheduleHeadline(task) {
    const kind = String(task && (task.kind || task.cadence) || 'daily');
    if (kind === 'weekly') {
      const days = Array.isArray(task.weekdays)
        ? task.weekdays.map(Number).filter(day => day >= 1 && day <= 7).sort((a, b) => a - b)
        : [];
      // Same folding as the trigger editor: 工作日 rather than five names.
      // 每周 already carries the 周, so a plain list drops the repeated 周
      // (每周二, not 每周周二); the folded words 每天/工作日/周末 stay whole.
      const labels = weekdayText(days);
      const folded = ['dayEvery', 'dayWorkdays', 'dayWeekend'].some(key => labels === t(key));
      const letters = (COPY[locale()] || {}).weekdayLetters || [];
      const body = folded ? labels
        : days.map(day => letters[day - 1] || '').filter(Boolean).join((COPY[locale()] || {}).listSep || '、');
      return body ? t('freqWeekly') + body : t('freqWeekly');
    }
    if (kind === 'monthly' || kind === 'cron') {
      const dom = task.dayOfMonth;
      if (dom === 'last') return t('freqMonthly') + t('dayOfMonthLast');
      const day = Number(dom);
      return Number.isFinite(day) && day >= 1 && day <= 31
        ? t('freqMonthly') + ' ' + t('dayOfMonthItem', { day }) : t('freqMonthly');
    }
    if (kind === 'once' || kind === 'at') return t('freqOnce');
    return t('freqDaily');
  }

  /** Schedule line for a row or card: the headline plus the clock. */
  function scheduleLine(item) {
    const head = scheduleHeadline(item);
    const time = String((item && item.time) || '').slice(0, 5);
    return time ? head + ' ' + time : head;
  }

  /** Last-run status word for the overview card, plus its run-status tone. */
  function lastResultStatus(status) {
    const raw = String(status || '').toLowerCase();
    const normalized = ['success', 'passed', 'ok', 'done'].includes(raw) ? 'succeeded'
      : ['error', 'errored'].includes(raw) ? 'failed'
        : ['timeout'].includes(raw) ? 'timed_out'
          : ['cancelled'].includes(raw) ? 'canceled' : raw;
    if (normalized === 'succeeded') return { value: t('success'), tone: 'ok' };
    if (['failed', 'timed_out', 'canceled', 'blocked_requires_user', 'unknown_after_restart'].includes(normalized)) {
      return { value: t('failed'), tone: 'err' };
    }
    if (!normalized) return { value: t('notRunYet'), tone: '' };
    return { value: (COPY[locale()].state || {})[normalized] || normalized, tone: '' };
  }

  /** CapGen-style overview: stat strip, recent runs, then execution environment. */
  function DetailOverview({ stats, runs, runsLabel, emptyRunsLabel, onOpenRuns, onOpenSession, onCancelRun, exec, tech }) {
    return h('div', { className: 'dti-overview' },
      h('div', { className: 'dti-stats' }, (stats || []).map((item, index) =>
        h(Stat, { key: String(index), label: item.label, value: item.value, hint: item.hint, tone: item.tone, size: item.size }))),
      h('div', { className: 'dti-panel' },
        h('div', { className: 'dti-panel-head' },
          h('div', { className: 'dti-panel-title' }, runsLabel),
          onOpenRuns ? h('button', { type: 'button', className: 'dti-linkbtn', onClick: onOpenRuns }, t('fullRecord') + ' ›') : null),
        Array.isArray(runs) && runs.length > 0
          ? h('div', { className: 'dti-page-body dti-recent-runs' }, runs.map((run, index) =>
              h(RunRow, {
                key: String(run.runId || run.sessionId || index), run,
                onCancel: onCancelRun, onOpenSession: onOpenSession,
              })))
          : h('div', { className: 'dti-panel-empty' }, emptyRunsLabel)),
      h('div', { className: 'dti-panel' },
        h('div', { className: 'dti-panel-title' }, t('execEnv')),
        h('div', { className: 'dti-env-grid' }, (exec || []).map((item, index) =>
          h('div', { key: String(index), className: 'dti-env-item' },
            h('div', { className: 'dti-env-label' }, item.label),
            h('div', { className: 'dti-env-value' }, item.value || '—')))),
        Array.isArray(tech) && tech.length > 0
          ? h('div', { className: 'dti-tech-block' },
              h('div', { className: 'dti-panel-divider' }),
              h('div', { className: 'dti-panel-subtitle' }, t('techInfo')),
              tech.map((row, index) =>
                h('div', { key: String(index), className: 'dti-kv' },
                  h('span', { className: 'dti-k' }, row.label),
                  h('span', { className: 'dti-v' }, row.value || '—'))))
          : null));
  }
  function TaskDetail({ task, onBack, version, onChanged, onOpenSession }) {
    const [pane, setPane] = React.useState('overview');
    // The per-task run list pages too: same hook as the runs page, so a long
    // history is never fetched whole just to show the first screen.
    const runsPaged = usePagedList('/runs?taskId=' + encodeURIComponent(task.id), version, 'runs', 20);
    const noticesState = useEndpoint('/notices', version);
    const modesState = useEndpoint('/modes', 0);
    // A template carries no workspace of its own: it runs in the default one the
    // config card sets, so the overview has to name that workspace, not say
    // "follow the default" and leave it at that.
    const workspacesState = useEndpoint('/workspaces', 0);
    const panes = [
      { value: 'overview', label: t('overview') },
      { value: 'config', label: t('config') },
      { value: 'runs', label: t('runs') },
      { value: 'notices', label: t('notices') },
    ];
    let body;
    if (pane === 'config') {
      body = h(TaskConfigForm, { task, onSaved: onChanged });
    } else if (pane === 'notices') {
      body = h(StateBlock, { state: noticesState, onRetry: () => location.reload(), skeleton: h(DetailSkeleton) }, data => {
        const all = Array.isArray(data.notices) ? data.notices : [];
        // Exact match on taskId: two tasks may share a title, and a substring
        // match would leak another task's alerts into this pane.
        const mine = all.filter(item => String(item.taskId || '') === String(task.id || ''));
        if (mine.length === 0) return h(Empty, { title: t('noticesEmpty') });
        const tone = level => (level === 'error' ? ' dti-pill-err' : level === 'warn' ? ' dti-pill-warn' : '');
        return h('div', { className: 'dti-detail-pane' }, mine.map((item, index) =>
          h('div', { key: String(index), className: 'dti-notice-row' },
            h(Pill, { className: 'dti-pill' + tone(item.level) }, item.level),
            h('span', { className: 'dti-notice-title' }, item.title),
            h('span', { className: 'dti-card-meta' }, item.detail))));
      });
    } else if (pane === 'runs') {
      const paged = runsPaged.state;
      const runs = paged.items;
      if (paged.status === 'loading' && runs.length === 0) {
        body = h(DetailSkeleton);
      } else if (paged.status === 'error' && runs.length === 0) {
        body = h('div', { className: 'dti-error' },
          h('div', { className: 'dti-error-text' }, t('loadFailed', { message: paged.error })),
          h(UiButton, { className: 'dti-btn', type: 'button', onClick: () => runsPaged.reload() }, t('retry')));
      } else if (runs.length === 0) {
        body = h(Empty, { title: t('noRunRecord') });
      } else {
        body = h('div', null,
          paged.status === 'error' ? h(ErrorBanner, { message: paged.error, code: paged.code, onRetry: () => runsPaged.reload() }) : null,
          h('div', { className: 'dti-run-flat' }, runs.map((run, index) =>
            h(RunRow, {
              key: String(run.runId || run.sessionId || index), run,
              onCancel: onChanged, onOpenSession: onOpenSession,
            }))),
          h(Pager, { shown: runs.length, total: paged.total, hasMore: paged.hasMore, onMore: runsPaged.loadMore, busy: runsPaged.loadingMore }));
      }
    } else {
      const runs = runsPaged.state.items;
      const catLabel = (COPY[locale()].categories || {})[task.category] || task.category || '—';
      const originLabel = task.origin === 'builtin' ? t('originBuiltin') : (task.origin === 'custom' ? t('originCustom') : '—');
      const modeHit = (modesState.data && Array.isArray(modesState.data.modes) ? modesState.data.modes : []).find(item => String(item.id) === String(task.mode));
      const modeLabel = task.mode ? modeTitle(task.mode, modeHit && (modeHit.title || modeHit.id)) : t('autoMode');
      const workspaceRows = workspacesState.data && Array.isArray(workspacesState.data.workspaces) ? workspacesState.data.workspaces : [];
      const defaultWorkspaceId = workspacesState.data && typeof workspacesState.data.defaultWorkspace === 'string'
        ? workspacesState.data.defaultWorkspace : '';
      const defaultWorkspace = defaultWorkspaceId
        ? workspaceRows.find(row => String(row.id) === defaultWorkspaceId) : undefined;
      const workspaceLabel = task.workspaceTitle || task.workspace
        || (defaultWorkspace
          ? String(defaultWorkspace.title || defaultWorkspace.path || defaultWorkspaceId) + '（' + t('defaultTag') + '）'
          : t('followDefault'));
      const dormant = task.state === 'dormant';
      const stateLabel = dormant ? t('notAdded') : (task.status === 'active' ? t('enabled') : task.status === 'ended' ? t('ended') : t('paused'));
      const nextValue = dormant ? t('noRunHint') : task.status === 'active'
        ? (task.nextRunAt ? formatTime(task.nextRunAt) : t('notRunYet'))
        : (task.status === 'paused' ? t('paused') : t('noRunHint'));
      const last = dormant ? { value: t('notRunYet'), tone: '' } : lastResultStatus(task.lastDeliveryStatus || (task.lastDelivery ? task.lastDelivery.status : ''));
      body = h(DetailOverview, {
        stats: [
          { label: t('status'), value: stateLabel, hint: originLabel, size: 'sm' },
          { label: t('nextRun'), value: nextValue, hint: task.status === 'active' ? '' : t('noAutoRun'), size: 'sm' },
          { label: t('lastResult'), value: last.value, tone: last.tone, hint: task.lastDelivery ? formatTime(task.lastDelivery.deliveredAt) : t('resultAfterRun'), size: 'sm' },
          { label: t('schedule'), value: scheduleHeadline(task), hint: [task.time, task.timeZone].filter(Boolean).join(' · '), size: 'sm' },
        ],
        runs: runs.slice(0, 3),
        runsLabel: t('recentRuns', { count: 3 }),
        emptyRunsLabel: t('noRunRecord'),
        onOpenRuns: () => setPane('runs'),
        onOpenSession: onOpenSession,
        onCancelRun: onChanged,
        exec: [
          { label: t('runMode'), value: modeLabel },
          { label: t('workspace'), value: workspaceLabel },
          { label: t('category'), value: catLabel },
        ],
        tech: [
          { label: t('taskId'), value: task.id },
          { label: t('origin'), value: originLabel },
          task.sourceBuiltinId ? { label: t('templateId'), value: task.sourceBuiltinId } : null,
          { label: t('createdAtLabel'), value: task.createdAt ? formatTime(task.createdAt) : '' },
          { label: t('updatedAtLabel'), value: task.updatedAt ? formatTime(task.updatedAt) : '' },
        ].filter(Boolean),
      });
    }
    return h('div', { className: 'dti-detail' },
      h('div', null, h(UiButton, { className: 'dti-btn', type: 'button', onClick: onBack }, '← ' + t('back'))),
      h('div', { className: 'dti-detail-head' },
        h('div', { className: 'dti-detail-titlerow' },
          h('div', { className: 'dti-detail-identity' },
            h(KindIcon, { category: taskCategory(task), size: 'lg' }),
            h('div', { className: 'dti-detail-heading' },
              h('div', { className: 'dti-detail-namerow' },
                h('h2', { className: 'dti-detail-title' }, task.title || task.id),
                h(Pill, { className: 'dti-pill ' + (task.state === 'dormant' ? 'dti-pill-warn' : task.status === 'active' ? 'dti-pill-ok' : task.status === 'ended' ? 'dti-pill-err' : 'dti-pill-warn') },
                  task.state === 'dormant' ? t('notAdded') : task.status === 'active' ? t('enabled') : task.status === 'ended' ? t('ended') : t('paused'))),
              task.description ? h('div', { className: 'dti-detail-sub' }, task.description) : null)),
          h('div', { className: 'dti-row-gap' },
            task.state === 'dormant'
              ? h(ActionButton, { label: t('addTemplate'), primary: true, busyLabel: '…',
                  onClick: async () => {
                    // Goes through the template route so the server renders the
                    // template body into the run context; every field the user
                    // may have edited while the template was dormant rides
                    // along. The schedule is sent as `timing` — the shape the
                    // config screen builds — because `task.trigger` on a list row
                    // is a display string, not a rule. Leaving it out was the bug:
                    // an edited schedule was replaced by the template default.
                    await postJson('/task/from-template', {
                      templateId: task.sourceBuiltinId || task.id,
                      title: task.title,
                      description: task.description,
                      instruction: task.instruction,
                      category: task.category,
                      ...(rowTiming(task) ? { timing: rowTiming(task) } : {}),
                    });
                    onBack && onBack();
                    onChanged && onChanged();
                  } })
              : null,
            task.state !== 'dormant' && h(ActionButton, { label: t('runNow'), primary: true, busyLabel: t('running'),
              onClick: async () => { await postJson('/task/action', { id: task.id, action: 'run' }); onChanged && onChanged(); } }),
            task.state !== 'dormant' && h(ActionButton, { label: task.status === 'active' ? t('pause') : t('resume'),
              onClick: async () => { await postJson('/task/action', { id: task.id, action: task.status === 'active' ? 'pause' : 'resume' }); onChanged && onChanged(); } }),
            task.state !== 'dormant' && task.origin === 'builtin'
              ? h(ActionButton, { label: t('copyMine'),
                  onClick: async () => { await postJson('/task/copy', { id: task.id }); onBack && onBack(); onChanged && onChanged(); } })
              : null,
            task.state !== 'dormant' && task.origin === 'builtin'
              ? h(ActionButton, { label: t('hibernate'),
                  onClick: async () => { await postJson('/task/hibernate', { id: task.id }); onBack && onBack(); onChanged && onChanged(); } })
              : null,
            // Deleting is the only destructive action here, and builtins are
            // not deletable: they hibernate back into the template catalog.
            task.state === 'dormant' || task.origin === 'builtin' ? null : h(ActionButton, { label: t('delete'), busyLabel: t('deleting'),
              onClick: async () => {
                if (typeof window !== 'undefined' && !window.confirm(t('deleteConfirm', { title: task.title || task.id }))) return;
                await postJson('/task/action', { id: task.id, action: 'delete' });
                onBack && onBack();
                onChanged && onChanged();
              } }))),
        h('div', { className: 'dti-card-meta' }, scheduleLine(task))),
      h(SegmentedControl, { id: 'dti-task-panes', value: pane, options: panes, label: t('overview'), disabled: false, className: 'dti-segmented', onChange: setPane }),
      body);
  }