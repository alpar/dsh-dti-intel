  /**
   * One live task, with the two actions a user needs while it runs.
   *
   * Cancel posts the same endpoint the run page uses, so there is one cancel
   * contract and one failure message. Details opens the task's own detail view
   * instead of the run list: the user is looking at a task, not a run.
   */
  /**
   * One live task, laid out the way CapGen's running row is: a live badge, the
   * task name, the run meta, then the actions pinned to the trailing edge.
   *
   * The badge leads because it is the answer to "why is this row here"; the
   * name is the thing the user came for, so it is the click target for details.
   * Cancel posts the same endpoint the run page uses, so one contract, one
   * failure message.
   */
  function RunningTaskRow({ task, onCancel, onOpen }) {
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState('');
    const sessionId = String((task.lastDelivery && task.lastDelivery.targetSessionId) || '');
    const startedAt = String((task.lastDelivery && task.lastDelivery.deliveredAt) || '');
    const meta = [
      startedAt ? t('runningSince') + ' ' + formatElapsed(startedAt) : '',
      error ? error : '',
    ].filter(Boolean).join(' · ');
    const cancel = async event => {
      if (event) event.stopPropagation();
      if (typeof window !== 'undefined' && !window.confirm(t('cancelConfirm'))) return;
      setBusy(true); setError('');
      try {
        await postJson('/run/cancel', { sessionId });
        onCancel && onCancel();
      } catch (e) {
        setError(e && e.message ? e.message : t('cancelFailed'));
      } finally { setBusy(false); }
    };
    // The board shows the same strip but has no task-detail pane of its own:
    // without a handler the name is text and the detail action is omitted,
    // instead of painting a button that goes nowhere.
    const open = typeof onOpen === 'function' ? onOpen : null;
    const title = task.title || task.id;
    return h('div', { className: 'dti-running-row' },
      h('span', { className: 'dti-running-live' },
        h('span', { className: 'dti-live-dot', 'aria-hidden': 'true' }),
        t('runningNow')),
      open
        ? h('button', {
            type: 'button', className: 'dti-running-title',
            onClick: () => { open(); },
          }, title)
        : h('span', { className: 'dti-running-title dti-running-title-static' }, title),
      meta ? h('span', { className: 'dti-running-meta' }, meta) : null,
      h('div', { className: 'dti-running-actions' },
        h(UiButton, {
          className: 'dti-btn dti-btn-sm dti-btn-danger', type: 'button',
          disabled: busy || sessionId.length === 0,
          onClick: cancel,
        }, busy ? '…' : t('runCancel')),
        open ? h(UiButton, {
          className: 'dti-btn dti-btn-sm', type: 'button',
          onClick: event => { if (event) event.stopPropagation(); open(); },
        }, t('detail')) : null));
  }

  /**
   * The live-task strip: one row per running task, shared by the tasks page and
   * the board.
   *
   * The caller owns the data. The tasks page already holds the full task list,
   * so it passes it in; the board mounts `RunningTasksPanel`, which reads the
   * same cached `/tasks` endpoint — one contract, one cancel action, and no
   * second definition of "running" to drift out of sync.
   */
  function RunningTasksList({ tasks, onOpen, onRefresh }) {
    const running = (Array.isArray(tasks) ? tasks : []).filter(task => task && task.running);
    if (running.length === 0) return null;
    // No heading: the live rows already say "running" in the badge, and a
    // heading spent a line of vertical space above every list.
    return h('div', { className: 'dti-running-panel' },
      h('div', { className: 'dti-running-list' },
        running.map(task => h(RunningTaskRow, {
          key: task.id,
          task,
          onCancel: () => { onRefresh && onRefresh(); },
          onOpen: typeof onOpen === 'function' ? () => onOpen(task) : undefined,
        }))));
  }

  /**
   * The page-level live strip.
   *
   * `/tasks` is the same key the tasks page reads, so the browser cache serves
   * it once. Two things move the strip without a page-level version bump: a
   * cancel (local tick) and a run starting anywhere else — scheduler, another
   * tab, or the "run now" action. The second is why this polls: a run that
   * starts while the user is looking at the page must appear on its own, not
   * only after a tab switch. A hidden page skips the request; in-flight
   * dedupe in `fetchPage` keeps this from doubling the tasks page's own read.
   */
  function RunningTasksPanel({ version, onOpen }) {
    const [tick, setTick] = React.useState(0);
    React.useEffect(() => {
      const timer = setInterval(() => {
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
        setTick(value => value + 1);
      }, 5000);
      return () => clearInterval(timer);
    }, []);
    const state = useEndpoint('/tasks', Number(version || 0) + tick);
    const tasks = Array.isArray(state.data && state.data.tasks) ? state.data.tasks : [];
    return h(RunningTasksList, {
      tasks,
      onOpen,
      onRefresh: () => setTick(value => value + 1),
    });
  }

  function TasksView({ version, onRefresh, onOpenSession, openTaskRequest }) {
    const state = useEndpoint('/tasks', version);
    // The open detail keeps only the id it was opened from, plus the row as it
    // looked then. Holding the row alone froze a snapshot: autosave bumps
    // `version`, the list refetches, but the copied row never changed, so
    // leaving the config pane and coming back rebuilt the form from the
    // pre-edit values. The copied row stays as a fallback because a template
    // that is not added yet only exists in /templates, never in /tasks.
    const [open, setOpen] = React.useState(null);
    const [filter, setFilter] = React.useState('all');
    const [query, setQuery] = React.useState('');
    // Sorting is client-side: the catalog is small and the order is a view
    // preference, so it must not trigger another host read.
    const [sortBy, setSortBy] = React.useState('recent');
    // Selection is a Set of task ids; a bulk action only appears once something
    // is selected, so the toolbar stays quiet in the normal case.
    const [picked, setPicked] = React.useState(() => new Set());
    const [bulkError, setBulkError] = React.useState('');
    // The list is fetched whole because counts and filters need every row, but
    // it is rendered a page at a time so a long table does not paint at once.
    const pageSize = 20;
    const [shown, setShown] = React.useState(pageSize);
    const togglePick = id => setPicked(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
    // The row switch writes through the same endpoint the detail page uses, so
    // both surfaces share one contract and one failure path.
    const toggle = async task => {
      const action = task.status === 'active' ? 'pause' : 'resume';
      await postJson('/task/action', { id: task.id, action });
      onRefresh && onRefresh();
    };
    // Any change to what is visible starts again from the first page.
    React.useEffect(() => { setShown(pageSize); }, [filter, query, sortBy]);
    // The live strip lives in the page shell, so opening a task from it is a
    // page-level request. Each request carries its own stamp: consume it once,
    // so a refetch cannot reopen the task, yet clicking details again does.
    const handledRequest = React.useRef(0);
    React.useEffect(() => {
      const request = openTaskRequest;
      const at = Number(request && request.at || 0);
      if (!request || !at || handledRequest.current === at) return;
      const rows = Array.isArray(state.data?.tasks) ? state.data.tasks : [];
      const found = rows.find(row => String(row.id) === String(request.id));
      if (!found) return;
      handledRequest.current = at;
      setOpen(found);
    }, [openTaskRequest, state.data]);
    // Which row's action menu is open, held here rather than inside the row.
    // One id means one menu: two rows can never be expanded at once, and the
    // host Menu can dismiss it from outside without the row having to notice.
    const [menuTaskId, setMenuTaskId] = React.useState(null);
    if (open) {
      // Resolve the row from the freshest list the view already holds, so an
      // autosave that bumps `version` reaches the detail too. The copied row
      // opened from stays as a fallback: a template that has not been added yet
      // only exists in /templates, never in /tasks.
      const rows = Array.isArray(state.data?.tasks) ? state.data.tasks : [];
      const current = rows.find(row => String(row.id) === String(open.id));
      return h(TaskDetail, {
        task: current || open,
        version,
        onBack: () => setOpen(null),
        onChanged: onRefresh,
        onOpenSession,
      });
    }
    const cats = COPY[locale()].categories || {};
    const pageParts = [
      h(StateBlock, { state, onRetry: () => location.reload(), skeleton: h(TasksSkeleton) }, data => {
        if (data && data.unavailable) return h(Empty, { title: t('scheduleUnavailable') });
        const all = Array.isArray(data.tasks) ? data.tasks : [];
        const bodyParts = [];
        if (all.length === 0) {
          // Graded empty state: a first-time user needs a next step, not a
          // sentence. Templates below are the fastest path; otherwise create.
          bodyParts.push(h('div', { className: 'dti-empty' },
            h('div', { className: 'dti-empty-icon' }, '☰'),
            h('div', { className: 'dti-empty-title' }, t('tasksEmpty')),
            h('div', { className: 'dti-empty-hint' }, t('tasksHint')),
            h('div', { className: 'dti-empty-actions' },
              h('span', { className: 'dti-card-meta' }, t('tasksFromTemplateOnly')))));
          return h('div', { className: 'dti-page-body' }, bodyParts);
        }
        const counts = { all: all.length };
        for (const task of all) {
          const key = task.category || 'daily';
          counts[key] = (counts[key] || 0) + 1;
        }
        const filters = ['all', ...Object.keys(cats)];
        const needle = String(query || '').trim().toLowerCase();
        const matched = all.filter(task => {
          if (filter !== 'all' && (task.category || 'daily') !== filter) return false;
          if (!needle) return true;
          return [task.title, task.description, task.instruction]
            .some(value => String(value || '').toLowerCase().includes(needle));
        });
        // Sorting runs after filtering so the visible order is always the
        // sorted order, never a mix of the two passes.
        const sorted = [...matched];
        if (sortBy === 'title') sorted.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'zh-Hans-CN'));
        else if (sortBy === 'status') sorted.sort((a, b) => String(a.status || '').localeCompare(String(b.status || '')));
        else sorted.sort((a, b) => String(b.lastDelivery?.deliveredAt || '').localeCompare(String(a.lastDelivery?.deliveredAt || '')));
        const tasks = sorted;
        if (picked.size > 0) {
          const bulk = async action => {
            const ids = [...picked];
            const failures = [];
            for (const id of ids) {
              try { await postJson('/task/action', { id, action }) }
              catch (e) { failures.push(String(e?.message || e)) }
            }
            // A partial failure must not look like success: keep the selection
            // that failed and say how many did.
            if (failures.length > 0) {
              setBulkError(t('bulkFailed', { count: failures.length, total: ids.length, reason: failures[0] }));
              setPicked(new Set(ids.slice(0, 0)));
              onRefresh && onRefresh();
              return;
            }
            setBulkError('');
            setPicked(new Set());
            onRefresh && onRefresh();
          };
          bodyParts.push(h('div', { className: 'dti-bulk-bar' },
            h('span', { className: 'dti-card-meta' }, t('pickedCount', { count: picked.size })),
            h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button', onClick: () => bulk('pause') }, t('pause')),
            h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button', onClick: () => bulk('resume') }, t('resume')),
            h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button', onClick: () => { setPicked(new Set()); setBulkError(''); } }, t('clearPicked'))));
          if (bulkError) bodyParts.push(h('div', { className: 'dti-banner dti-banner-err' },
            h('span', { className: 'dti-banner-text' }, bulkError)));
        }
        bodyParts.push(h('div', { className: 'dti-task-filters' },
          h('div', { className: 'dti-filter-row' },
            h('span', { className: 'dti-card-meta' }, t('sortBy')),
            [['recent', t('sortRecent')], ['title', t('sortTitle')], ['status', t('sortStatus')]].map(([key, label]) =>
              h('button', {
                key, type: 'button',
                className: 'dti-filter' + (sortBy === key ? ' dti-filter-on' : ''),
                onClick: () => setSortBy(key),
              }, label))),
          h('div', { className: 'dti-type-filter-wrap' },
            h('select', {
              className: 'dti-type-filter',
              value: filter,
              'aria-label': t('filterLabel'),
              onChange: event => setFilter(event.target.value),
            }, filters.map(key => h('option', { key, value: key },
              (key === 'all' ? t('filterAll') : (cats[key] || key)) + ' ' + (counts[key] || 0)))),
            h(IconChevronDownOutlineRegular, { className: 'dti-type-filter-chev', size: 12 })),
          h('label', { className: 'dti-search' },
            h(IconSearchOutlineRegular, { size: 13 }),
            h('input', { type: 'search', value: query, placeholder: t('searchPlaceholder'),
              'aria-label': t('searchPlaceholder'), onChange: event => setQuery(event.target.value) }))));
        if (tasks.length === 0) {
          bodyParts.push(h('div', { className: 'dti-empty-hint' },
            t('noMatch'),
            h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button',
              onClick: () => { setFilter('all'); setQuery(''); } }, t('clearFilter'))));
        } else {
          // CapGen renders a column header above the rows so the four fields
          // read as a table instead of stacked cards. Header and rows share one
          // container so the border and radius wrap the whole table.
          // The first cell is the pick column: without it every header label
          // sits one column left of the data it names.
          // The two sortable headers double as the sort control, which is where
          // a table user looks first; the toolbar keeps the explicit buttons.
          const sortHead = (label, key) => h('button', {
            className: 'dti-th' + (sortBy === key ? ' dti-th-on' : ''), type: 'button',
            onClick: () => setSortBy(key),
            'aria-label': t('sortBy') + ': ' + label,
          }, label);
          // Four data cells, matching the row exactly: the row carries no
          // separate trigger column (the trigger sits in the title's meta line),
          // so a trigger header would push every later label one column right.
          const tableParts = [h('div', { className: 'dti-table-head' },
            h('span', null, ''),
            h('span', null, ''),
            h('span', null, sortHead(t('taskCol'), 'title')),
            h('span', null, t('scheduleCol')),
            h('span', null, t('nextRunCol')),
            h('span', null, sortHead(t('status'), 'status')))];
          for (const task of tasks.slice(0, shown)) {
            tableParts.push(h(TaskRow, { key: task.id || task.title, task, onOpen: setOpen, onToggle: toggle,
              picked: picked.has(task.id), onPick: () => togglePick(task.id), onRefresh,
              menuOpen: menuTaskId === (task.id || task.title),
              onMenuToggle: () => setMenuTaskId(current => (current === (task.id || task.title) ? null : (task.id || task.title))),
              onMenuClose: () => setMenuTaskId(null) }));
          }
          bodyParts.push(h('div', { className: 'dti-table' }, tableParts));
          if (tasks.length > shown) {
            bodyParts.push(h(Pager, {
              shown, total: tasks.length, hasMore: true,
              onMore: () => setShown(current => current + pageSize),
            }));
          }
        }
        return h('div', { className: 'dti-page-body' }, bodyParts);
      }),
      h('div', { id: 'dti-anchor-templates' }, h(TemplatesSection, { version, onRefresh, onOpen: setOpen })),
    ];
    return h('div', { className: 'dti-tasks-page' }, pageParts);
  }
