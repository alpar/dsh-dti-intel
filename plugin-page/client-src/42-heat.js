  /**
   * Runs per day for the trailing window. Intensity comes from the real count
   * of run records; a day with no record stays at level 0 and is never
   * interpolated.
   */
  function HeatmapSection({ version }) {
    // A full-year activity calendar modelled on CapGen's run-history panel: a
    // weekday gutter, a month row and a column-major week grid. Cells ride a
    // white-to-green ramp by daily volume; a failed day keeps that volume colour
    // and gains a red inset ring. Hovering a day shows a small stat tooltip;
    // cells are not clickable, matching CapGen.
    const state = useEndpoint('/heatmap?year=1', version);
    const cardRef = React.useRef(null);
    const [tip, setTip] = React.useState(null);
    if (!state.data) return null;
    const cells = Array.isArray(state.data?.cells) ? state.data.cells : [];
    if (cells.length === 0) return null;
    const summary = state.data?.summary || cells.reduce((acc, cell) => {
      acc.total += cell.total || 0; acc.success += cell.success || 0; acc.failed += cell.failed || 0;
      return acc;
    }, { total: 0, success: 0, failed: 0 });
    // A fixed absolute ramp flattens a real calendar: five runs in a day already
    // pins the colour to its darkest step, so a quiet week and a flood week both
    // read as the same solid green. Rank the window's own days instead — four
    // equal groups, one colour each — so the ramp keeps its contrast whatever
    // this instance's daily volume looks like, and print each group's run range
    // in the legend so the scale still states absolute counts.
    const ranks = (() => {
      const seen = [...new Set(cells.filter(cell => cell.total > 0).map(cell => cell.total))]
        .sort((a, b) => a - b);
      if (seen.length === 0) return { level: () => 0, span: () => '' };
      // A single volume has no spread to rank, so its one colour comes from the
      // magnitude: a lone 1-run day is not painted as the window's peak.
      if (seen.length === 1) {
        const only = seen[0] <= 1 ? 1 : seen[0] <= 3 ? 2 : seen[0] <= 6 ? 3 : 4;
        return {
          level: total => (total > 0 ? only : 0),
          span: step => (step === only ? t('heatSpanSingle', { count: seen[0] }) : ''),
        };
      }
      // Three cuts, one per colour step above the empty cell. This also covers
      // two or three distinct volumes, where ranking is the only thing keeping
      // them apart; the last group is open-ended for the busiest days.
      const cuts = [1, 2, 3].map(group => seen[Math.max(0, Math.floor(group * seen.length / 4) - 1)]);
      const level = total => {
        if (total <= 0) return 0;
        let step = 1;
        for (const cut of cuts) if (total > cut) step += 1;
        return Math.min(4, step);
      };
      // Read each colour's range back off the days that landed in it, so a
      // sparse window never advertises a span no day occupies.
      const span = step => {
        const hits = seen.filter(value => level(value) === step);
        if (hits.length === 0) return '';
        const from = hits[0];
        if (step === 4) return t('heatSpanOpen', { from });
        const to = hits[hits.length - 1];
        return from === to ? t('heatSpanSingle', { count: from }) : t('heatSpan', { from, to });
      };
      return { level, span };
    })();
    const level = total => ranks.level(total);
    const spanLabel = step => ranks.span(step);
    // A failed day keeps its volume colour and gains the fail ring on top.
    const cellClass = cell => 'dti-heat-cell dti-heat-l' + level(cell.total)
      + (cell.failed > 0 ? ' dti-heat-fail' : '')
      + (cell.future && cell.total === 0 ? ' dti-heat-future' : '');
    const weekdayIndex = date => (new Date(date + 'T00:00:00').getDay() + 6) % 7;
    const pad = weekdayIndex(cells[0].date);
    const slots = [];
    for (let index = 0; index < pad; index += 1) slots.push(null);
    cells.forEach(cell => slots.push(cell));
    const weeks = Math.ceil(slots.length / 7);
    const firstDate = new Date(cells[0].date + 'T00:00:00');
    const startMonday = new Date(firstDate); startMonday.setDate(firstDate.getDate() - pad);
    const monthsShort = COPY[locale()].monthsShort || [];
    const firstCellMonth = firstDate.getMonth();
    const monthCells = [];
    let lastMonth = -1;
    let lastLabelWeek = -99;
    for (let week = 0; week < weeks; week += 1) {
      const day = new Date(startMonday); day.setDate(startMonday.getDate() + week * 7);
      const month = day.getMonth();
      const fresh = month !== lastMonth;
      if (fresh) lastMonth = month;
      const leadingPartial = week === 0 && month !== firstCellMonth;
      const roomy = week - lastLabelWeek >= 3;
      const show = fresh && !leadingPartial && roomy;
      if (show) lastLabelWeek = week;
      monthCells.push({ key: week, label: show ? (monthsShort[month] || String(month + 1)) : '' });
    }
    const weekdays = COPY[locale()].heatWeekdays || ['', '', '', '', '', '', ''];
    const rangeLabel = (() => {
      const start = cells[0].date, end = cells[cells.length - 1].date;
      const fmt = date => date.slice(0, 4) + '.' + date.slice(5, 7);
      return fmt(start) + ' – ' + fmt(end);
    })();
    // Tooltip text: a date line and a compact run/success/failure summary.
    const weekdayShort = COPY[locale()].weekdayShort || [];
    const two = n => String(n).padStart(2, '0');
    const tipDate = cell => {
      const d = new Date(cell.date + 'T00:00:00');
      const wd = weekdayShort[d.getDay()] || '';
      return locale() === 'zh'
        ? d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + wd
        : wd + ' ' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
    };
    const tipMeta = cell => {
      if (cell.future && cell.total === 0) return t('heatFuture');
      if (cell.total === 0) return t('heatNoRuns');
      const parts = [cell.total + ' ' + t('totalRuns')];
      if (cell.success > 0) parts.push(cell.success + ' ' + t('success'));
      if (cell.failed > 0) parts.push(cell.failed + ' ' + t('failed'));
      return parts.join(' · ');
    };
    const showTip = (cell, event) => {
      const card = cardRef.current;
      if (!card) return;
      const box = event.currentTarget.getBoundingClientRect();
      const base = card.getBoundingClientRect();
      const half = 110;
      const left = Math.min(Math.max(box.left - base.left + box.width / 2, half), Math.max(half, base.width - half));
      setTip({ cell, left, top: box.top - base.top - 7 });
    };
    const weeksStyle = { gridTemplateColumns: 'repeat(' + weeks + ', minmax(0, 1fr))' };
    const monthRow = [];
    monthCells.forEach(cell => {
      if (cell.label) monthRow.push(h('span', { key: 'm' + cell.key, className: 'dti-heat-month', style: { gridColumn: cell.key + 1 } }, cell.label));
    });
    const gutter = [];
    weekdays.forEach((label, index) => {
      if (label) gutter.push(h('span', { key: 'w' + index, className: 'dti-heat-weekday', style: { gridRow: index + 1 } }, label));
    });
    const gridCells = [];
    for (let week = 0; week < weeks; week += 1) {
      for (let day = 0; day < 7; day += 1) {
        const cell = slots[week * 7 + day];
        if (!cell) continue;
        gridCells.push(h('div', {
          key: cell.date,
          className: cellClass(cell),
          style: { gridColumn: week + 1, gridRow: day + 1 },
          onMouseEnter: event => showTip(cell, event),
          'aria-label': cell.date,
        }));
      }
    }
    const legend = [];
    if (summary.failed > 0) {
      legend.push(h('span', { key: 'fk', className: 'dti-heat-key' },
        h('span', { className: 'dti-heat-failbox' }), t('hasFailure')));
    }
    legend.push(h('span', { key: 'll', className: 'dti-heat-legendlabel' }, t('less')));
    [0, 1, 2, 3, 4].forEach(l => legend.push(h('span', {
      key: 'l' + l,
      className: 'dti-heat-sample dti-heat-l' + l,
      title: l === 0 ? t('heatNoRuns') : spanLabel(l),
    })));
    legend.push(h('span', { key: 'lm', className: 'dti-heat-legendlabel' }, t('heatMore')));
    return h('div', { className: 'dti-heat', ref: cardRef },
      h('div', { className: 'dti-heat-head' },
        h('div', { className: 'dti-heat-headtit' },
          h('span', { className: 'dti-heat-title' }, t('heatmap')),
          h('span', { className: 'dti-heat-sub' }, t('heatmapYear', { year: (cells[0].date || '').slice(0, 4) }))),
        h('div', { className: 'dti-heat-stats' },
          h('span', { className: 'dti-heat-stat' },
            h('span', { className: 'dti-heat-dot dti-heat-dot-ok', 'aria-hidden': 'true' }),
            h('b', null, String(summary.success)), t('success')),
          h('span', { className: 'dti-heat-stat' },
            h('span', { className: 'dti-heat-dot dti-heat-dot-err', 'aria-hidden': 'true' }),
            h('b', null, String(summary.failed)), t('failed')),
          h('span', { className: 'dti-heat-stat dti-heat-stat-total' },
            h('b', null, String(summary.total)), t('totalRuns')))),
      h('div', { className: 'dti-heat-body' },
        h('div', { className: 'dti-heat-weekdays', 'aria-hidden': 'true' }, gutter),
        h('div', { className: 'dti-heat-scroll' },
          h('div', { className: 'dti-heat-canvas' },
            h('div', { className: 'dti-heat-months', style: weeksStyle, 'aria-hidden': 'true' }, monthRow),
            h('div', { className: 'dti-heat-grid', style: weeksStyle, role: 'img', 'aria-label': t('heatmap'), onMouseLeave: () => setTip(null) }, gridCells)))),
      h('div', { className: 'dti-heat-foot' },
        h('span', { className: 'dti-heat-range' }, rangeLabel),
        h('span', { className: 'dti-heat-legend' }, legend)),
      tip === null ? null : h('div', { className: 'dti-heat-tip', role: 'tooltip', style: { left: tip.left + 'px', top: tip.top + 'px' } },
        h('span', { className: 'dti-heat-tipdate' }, tipDate(tip.cell)),
        h('span', { className: 'dti-heat-tipmeta' }, tipMeta(tip.cell))));
  }
