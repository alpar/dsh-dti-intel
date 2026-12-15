  /** Full-width stat strip: five counters spanning the whole board page. */
  function BoardStats({ version, days, onGotoTasks }) {
    // A days window drives the counters; day 0 (all) shares the rail's cache.
    const summaryUrl = '/summary' + (days && days !== '0' ? '?days=' + days : '');
    const state = useEndpoint(summaryUrl, version);
    return h(StateBlock, { state, onRetry: () => location.reload() }, data => {
      const cards = [
        { label: t('reports'), value: data.reportCount, hint: data.latestReport || '—', jump: 'reports' },
        { label: t('latestItems'), value: data.latestReportItems, hint: t('items', { count: data.latestReportItems }), jump: 'reports' },
        { label: t('taskTotal'), value: data.taskCount, hint: t('enabledTasks') + ' ' + data.enabledTasks, jump: 'tasks' },
        { label: t('totalRuns'), value: data.runCount, hint: t('success') + ' ' + data.successCount + ' · ' + t('failed') + ' ' + data.failureCount, jump: 'heatmap' },
        { label: t('totalErrors'), value: data.totalErrors, hint: t('todayReport') + ' ' + data.todayRuns, tone: data.totalErrors > 0 ? 'err' : '', jump: 'notices' },
      ];
      return h('div', { className: 'dti-stats dti-stats-full' }, cards.map(card => h(Stat, {
        key: card.label, label: card.label, value: card.value, hint: card.hint,
        tone: card.tone,
        onClick: card.jump === 'tasks' && onGotoTasks
          ? onGotoTasks
          : () => jumpTo(card.jump),
      })));
    });
  }

  /** Board: the report reading column; stats and rail live outside it. */
  function BoardView({ version, days, onOpenReport, onGotoTasks }) {
    return h('div', { className: 'dti-page-body' },
      h('div', { id: 'dti-anchor-reports' }, h(ReportsTab, { version, days, onOpen: onOpenReport, onGotoTasks })));
  }

  /** Persisted boolean: a preference the user sets should survive a reload. */
  function usePersistedFlag(key, fallback) {
    const [value, setValue] = React.useState(() => {
      try {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
        return raw === null ? fallback : raw === '1';
      } catch { return fallback; }
    });
    const set = next => {
      setValue(next);
      try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, next ? '1' : '0'); } catch {}
    };
    return [value, set];
  }
