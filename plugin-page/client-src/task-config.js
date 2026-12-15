  /**
   * Editable task configuration (CapGen ConfigTab parity). The instruction is
   * the only executable order; title/description/category/limits are metadata
   * the plugin folds into the runtime prompt. Builtin tasks pin category and
   * icon; a copy is required to change them. Edits autosave on blur.
   */
  function TaskConfigForm({ task, onSaved }) {
    const origin = task.origin || (task.builtin ? 'builtin' : 'custom');
    const builtin = origin === 'builtin';
    const cats = COPY[locale()].categories || {};
    const limits = task.effectiveLimits || {};
    const [title, setTitle] = React.useState(task.title || '');
    const [description, setDescription] = React.useState(task.description || '');
    // The list carries the stored order directly; the assembled prompt is
    // previewed through /tasks/prompt, so it is not shipped with every row.
    const [prompt, setPrompt] = React.useState(String(task.instruction || ''));
    const [category, setCategory] = React.useState(task.category || 'daily');
    const [freq, setFreq] = React.useState(task.kind === 'weekly' || task.category === 'weekly' ? 'weekly'
      : (task.kind === 'monthly' || task.category === 'monthly' ? 'monthly' : 'daily'));
    const [time, setTime] = React.useState(task.time || '08:00');
    const [timeZone, setTimeZone] = React.useState(task.timeZone || 'Asia/Shanghai');
    const [workspace, setWorkspace] = React.useState(task.workspace || '');
    const [workspaceTitle, setWorkspaceTitle] = React.useState(task.workspaceTitle || '');
    const [mode, setMode] = React.useState(task.mode || 'dsh-dti-intel');
    const workspacesState = useEndpoint('/workspaces', 0);
    const modesState = useEndpoint('/modes', 0);
    // A template has no workspace of its own, so its config page opens on the
    // default one configured in the card instead of the empty "follow" option.
    // Only templates are prefilled: an existing task keeps whatever it stores.
    const workspacePrefilled = React.useRef(false);
    // Only a deliberate pick should pin a workspace onto the record; the
    // prefill above is display-only.
    const workspaceTouched = React.useRef(false);
    React.useEffect(() => {
      if (task.state !== 'dormant' || workspacePrefilled.current) return;
      const data = workspacesState.data;
      if (!data) return;
      workspacePrefilled.current = true;
      if (workspace) return;
      const defaultId = typeof data.defaultWorkspace === 'string' ? data.defaultWorkspace : '';
      if (!defaultId) return;
      const rows = Array.isArray(data.workspaces) ? data.workspaces : [];
      const hit = rows.find(row => String(row.id) === defaultId);
      setWorkspace(defaultId);
      setWorkspaceTitle(hit ? String(hit.title || hit.path || defaultId) : defaultId);
    }, [task.state, workspacesState.data, workspace]);
    const [weekdays, setWeekdays] = React.useState(
      Array.isArray(task.weekdays) && task.weekdays.length > 0 ? task.weekdays : [1]);
    // Monthly tasks fire on one day of the month; the cron expression is built
    // from this. 'last' means the final day, which a fixed 1..31 cannot express.
    const [dayOfMonth, setDayOfMonth] = React.useState(
      task.dayOfMonth === 'last' ? 'last' : (Number(task.dayOfMonth) >= 1 && Number(task.dayOfMonth) <= 31 ? Number(task.dayOfMonth) : 1));
    // Push switches live on the task; the webhook itself is plugin config, so
    // this block never asks for a URL.
    const [notify, setNotify] = React.useState(() => ({
      inApp: task.notifications?.inApp !== false,
      onFailure: task.notifications?.onFailure !== false,
      onSuccess: task.notifications?.onSuccess !== false,
      feishu: task.notifications?.feishu !== false,
    }));
    const [notifyError, setNotifyError] = React.useState('');
    // A configured webhook is only worth trusting once it has answered.
    const [feishuState, setFeishuState] = React.useState('');
    const [feishuMessage, setFeishuMessage] = React.useState('');
    const testFeishu = async () => {
      setFeishuState('testing'); setFeishuMessage('');
      try {
        await postJson('/feishu/test', { taskId: task.id, dryRun: false });
        setFeishuState('ok');
      } catch (error) {
        setFeishuState('fail');
        setFeishuMessage(error?.message || String(error));
      }
    };
    const toggleNotify = async (key) => {
      const next = { ...notify, [key]: !notify[key] };
      setNotify(next);
      setNotifyError('');
      try {
        await postJson('/task/notifications', { id: task.id, notifications: next });
      } catch (error) {
        // Put the switch back: a UI that shows "on" while the server said no is
        // worse than an error message.
        setNotify(notify);
        setNotifyError(error?.message || String(error));
      }
    };
    const [runTimeout, setRunTimeout] = React.useState(limits.runTimeoutMinutes ?? 60);
    const [idleTimeout, setIdleTimeout] = React.useState(limits.idleTimeoutMinutes ?? 5);
    const [maxSteps, setMaxSteps] = React.useState(limits.maxSteps ?? 300);
    const [maxToolCalls, setMaxToolCalls] = React.useState(limits.maxToolCalls ?? 1200);
    const [saveState, setSaveState] = React.useState('');
    // Field errors surface after the field is blurred or a save is attempted,
    // so an untouched form does not open covered in red.
    const [touched, setTouched] = React.useState({});
    const [saveError, setSaveError] = React.useState('');
    const timer = React.useRef(null);
    // Autosave guards, mirroring the reference implementation:
    //  - inFlight/queued keep exactly one request on the wire
    //  - failedKey remembers the payload that failed so it is not retried in a loop
    //  - dirty marks an unsaved edit so leaving the pane can flush it
    const inFlight = React.useRef(false);
    const queued = React.useRef(false);
    const failedKey = React.useRef(null);
    const dirty = React.useRef(false);
    // The debounce timer survives across renders, so its closure must not read
    // the state from the render that scheduled it. Keep the latest field values
    // in a ref and build every autosave payload from that snapshot.
    const latest = React.useRef({});
    latest.current = {
      title, description, prompt, category, freq, time, timeZone, workspace, workspaceTitle, mode,
      weekdays, dayOfMonth, runTimeout, idleTimeout, maxSteps, maxToolCalls,
    };

    const buildTiming = (state = latest.current) => {
      const { freq, time, timeZone, weekdays, dayOfMonth } = state;
      const clock = time.length === 5 ? time + ':00' : time;
      if (freq === 'once') {
        // ScheduleTiming.at takes AtInput = string | {date,time,time_zone}.
        // A local-calendar object keeps the wall clock the user picked instead
        // of shifting it through the browser's UTC offset.
        const [hh, mm] = time.split(':');
        const at = new Date();
        at.setHours(Number(hh) || 9, Number(mm) || 0, 0, 0);
        if (at.getTime() <= Date.now()) at.setDate(at.getDate() + 1);
        const pad = n => String(n).padStart(2, '0');
        return {
          kind: 'at',
          at: {
            date: at.getFullYear() + '-' + pad(at.getMonth() + 1) + '-' + pad(at.getDate()),
            time: pad(at.getHours()) + ':' + pad(at.getMinutes()) + ':00',
            time_zone: timeZone,
          },
        };
      }
      const zone = timeZone || 'Asia/Shanghai';
      if (freq === 'weekly') return { kind: 'weekly', weekly: { time: clock, time_zone: zone, weekdays } };
      if (freq === 'monthly') {
        // The day-of-month is part of the rule, not a constant: 'last' has no
        // cron syntax, so the caller reads it back from the trigger instead.
        const dom = dayOfMonth === 'last' ? 'last' : Math.min(31, Math.max(1, Number(dayOfMonth) || 1));
        return { kind: 'cron', cron: { expression: clock.split(':')[1] + ' ' + clock.split(':')[0] + ' ' + (dom === 'last' ? '28' : dom) + ' * *', time_zone: zone } };
      }
      return { kind: 'daily', daily: { time: clock, time_zone: zone } };
    };

    const keepStoredWorkspace = task.state === 'dormant' && workspaceTouched.current === false;
    const payload = () => {
      const state = latest.current;
      return {
        id: task.id,
        title: state.title.trim(),
        prompt: state.prompt.trim(),
        description: state.description.trim(),
        kind: state.freq,
        // The saved prompt carries the layered contract; the form sends the order.
        category: state.category,
        timeZone: state.timeZone,
        // A prefilled template keeps "follow the default" unless the user picked.
        workspace: keepStoredWorkspace ? String(task.workspace || '') : state.workspace,
        workspaceTitle: keepStoredWorkspace ? String(task.workspaceTitle || '') : state.workspaceTitle,
        mode: state.mode,
        timing: buildTiming(state),
        // Cron cannot express "last day of month", and a numeric 28 in the
        // expression is ambiguous. Send the real value alongside so the server
        // does not have to guess it back.
        ...(state.freq === 'monthly' ? { dayOfMonth: state.dayOfMonth } : {}),
        limits: {
          runTimeoutMinutes: Number(state.runTimeout), idleTimeoutMinutes: Number(state.idleTimeout),
          maxSteps: Number(state.maxSteps), maxToolCalls: Number(state.maxToolCalls),
        },
        ...(task.updatedAt ? { expectedUpdatedAt: task.updatedAt } : {}),
      };
    };

    const issues = {};
    if (title.trim().length === 0) issues.title = t('titleRequired');
    if (prompt.trim().length === 0) issues.instruction = t('instructionRequired');
    const errorFor = field => (touched[field] === true ? issues[field] : undefined);
    const touch = field => setTouched(current => (current[field] === true ? current : { ...current, [field]: true }));

    const valid = () => latest.current.title.trim().length > 0 && latest.current.prompt.trim().length > 0;

    const flush = async () => {
      if (timer.current !== null) { clearTimeout(timer.current); timer.current = null; }
      if (!valid()) { setTouched({ title: true, instruction: true }); setSaveState('invalid'); return; }
      const body = payload();
      const key = JSON.stringify(body);
      // A rejected payload is not retried on its own: the same save would fail
      // again on every keystroke. The footer offers an explicit retry instead.
      if (failedKey.current !== null && failedKey.current === key) { setSaveState('error'); return; }
      // Single flight. A second flush queues behind the request in progress
      // instead of racing it, which used to let an older response win.
      if (inFlight.current) { queued.current = true; return; }
      inFlight.current = true;
      setSaveState('saving');
      setSaveError('');
      try {
        await postJson('/task/save', body);
        failedKey.current = null;
        dirty.current = false;
        setSaveState('saved');
        onSaved && onSaved();
      } catch (failure) {
        failedKey.current = key;
        setSaveState('error');
        setSaveError(failure && failure.message ? String(failure.message) : String(failure || ''));
      } finally {
        inFlight.current = false;
        if (queued.current) { queued.current = false; void flush(); }
      }
    };
    const flushRef = React.useRef(flush);
    flushRef.current = flush;
    const retry = () => { failedKey.current = null; void flush(); };

    const schedule = () => {
      dirty.current = true;
      setSaveState(current => (current === 'saving' ? current : 'pending'));
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => { void flushRef.current(); }, 600);
    };

    // Leaving the pane, closing the page or hiding the tab must not drop an edit
    // still sitting inside the debounce window.
    React.useEffect(() => () => { if (dirty.current) void flushRef.current(); }, []);
    React.useEffect(() => {
      if (typeof document === 'undefined') return undefined;
      const onHide = () => {
        if (document.visibilityState === 'hidden' && dirty.current) void flushRef.current();
      };
      document.addEventListener('visibilitychange', onHide);
      return () => document.removeEventListener('visibilitychange', onHide);
    }, []);

    const renderLimits = () => {
      // Bounds mirror LIMIT_BOUNDS in src/automation/tasks/task-model.ts; the
      // server clamps anyway, this just stops a value being entered blind.
      const fields = [
        [t('runTimeout'), runTimeout, setRunTimeout, 5, 120],
        [t('idleTimeout'), idleTimeout, setIdleTimeout, 1, 30],
        [t('maxSteps'), maxSteps, setMaxSteps, 100, 2000],
        [t('maxToolCalls'), maxToolCalls, setMaxToolCalls, 100, 5000],
      ];
      const inputs = fields.map(([label, value, setter, min, max]) => h('label', { className: 'dti-field' },
        h('span', { className: 'dti-field-label' }, label,
          h('span', { className: 'dti-count' }, min + '–' + max)),
        h('input', { className: 'dti-input', type: 'number', value, min, max,
          onChange: event => { setter(event.target.value); schedule(); } })));
      return h('details', { className: 'dti-advanced' },
        h('summary', { className: 'dti-field-label' }, t('advanced')),
        h('div', { className: 'dti-limit-grid' }, inputs));
    };

    // Header row: title beside category. The description runs full width; the
    // instruction keeps the wide column and the execution controls sit in a card
    // on the right, matching the CapGen config pane.
    const titleField = h('label', { className: 'dti-field' },
      h('span', { className: 'dti-field-label' },
        t('taskTitle'),
        h('span', { className: 'dti-count' }, String(title.length) + '/120')),
      h('input', { className: 'dti-input', value: title, maxLength: 120,
        'aria-invalid': errorFor('title') ? 'true' : undefined,
        onChange: event => { setTitle(event.target.value); schedule(); },
        onBlur: () => touch('title') }),
      errorFor('title') ? h('span', { className: 'dti-field-error', role: 'alert' }, errorFor('title')) : null,
      builtin ? h('span', { className: 'dti-field-note' }, t('builtinNote')) : null);

    const categoryField = h('label', { className: 'dti-field' },
      h('span', { className: 'dti-field-label' }, t('categoryField')),
      builtin
        ? h('select', { className: 'dti-select dti-select-block', value: category, disabled: true },
            h('option', { value: category }, cats[category] || category))
        : h('select', { className: 'dti-select dti-select-block', value: category,
            onChange: event => { setCategory(event.target.value); schedule(); } },
            Object.keys(cats).map(key => h('option', { key, value: key }, cats[key]))));

    const descriptionField = h('label', { className: 'dti-field' },
      h('span', { className: 'dti-field-label' },
        t('taskDescription'),
        h('span', { className: 'dti-count' }, String(description.length) + '/500')),
      h('textarea', { className: 'dti-textarea dti-textarea-sm', rows: 1, value: description,
        placeholder: t('descriptionPlaceholder'), maxLength: 500,
        onChange: event => { setDescription(event.target.value); schedule(); } }));

    const promptField = h('div', { className: 'dti-field dti-field-grow' },
      h('span', { className: 'dti-field-label' }, t('taskPrompt')),
      // CapGen parity: a promptbox shell around the PlainTextEditor component
      // (contenteditable), not a bare styled textarea.
      h('div', { className: 'dti-promptbox', 'data-invalid': errorFor('instruction') ? 'true' : undefined },
        h(PlainTextEditor, { className: 'dti-prompt-editor', value: prompt,
          placeholder: t('instructionPlaceholder'),
          ariaLabel: t('taskPrompt'),
          invalid: errorFor('instruction') ? true : undefined,
          onChange: next => { setPrompt(next); schedule(); },
          onBlur: () => touch('instruction') })),
      errorFor('instruction') ? h('span', { className: 'dti-field-error', role: 'alert' }, errorFor('instruction')) : null);

    // Workspace + mode card, then the trigger card: when and where it runs.
    const workspaceRows = workspacesState.data && Array.isArray(workspacesState.data.workspaces)
      ? workspacesState.data.workspaces : [];
    // The card configures a default workspace. The empty option means "follow
    // it", so the list has to say which one that is.
    const defaultWorkspaceId = workspacesState.data && typeof workspacesState.data.defaultWorkspace === 'string'
      ? workspacesState.data.defaultWorkspace : '';
    const workspaceOptionLabel = row => {
      const title = row.title || row.path || String(row.id);
      return String(row.id) === defaultWorkspaceId ? title + '（' + t('defaultTag') + '）' : title;
    };
    const workspaceOptions = workspaceRows.slice();
    if (workspace && !workspaceOptions.some(row => String(row.id) === String(workspace))) {
      workspaceOptions.push({ id: workspace, title: workspaceTitle || workspace, path: '' });
    }
    const modeRows = modesState.data && Array.isArray(modesState.data.modes) ? modesState.data.modes : [];
    const modeOptions = modeRows.slice();
    if (!modeOptions.some(row => String(row.id) === String(mode)) && mode) {
      modeOptions.push({ id: mode, title: mode });
    }
    const workspaceFields = h('div', { className: 'dti-field-row' },
      h('label', { className: 'dti-field' },
        h('span', { className: 'dti-field-label' }, t('workspace')),
        h('select', {
          className: 'dti-select dti-select-block', value: workspace,
          onChange: event => {
            const selected = workspaceOptions.find(row => String(row.id) === event.target.value);
            workspaceTouched.current = true;
            setWorkspace(event.target.value);
            setWorkspaceTitle(selected?.title || '');
            schedule();
          },
        },
          h('option', { value: '' }, t('followDefault')),
          workspaceOptions.map(row => h('option', { key: String(row.id), value: String(row.id) },
            workspaceOptionLabel(row))))),
      h('label', { className: 'dti-field' },
        h('span', { className: 'dti-field-label' }, t('mode')),
        h('select', { className: 'dti-select dti-select-block', value: mode,
          onChange: event => { setMode(event.target.value); schedule(); } },
          modeOptions.map(row => h('option', { key: String(row.id), value: String(row.id) },
            modeTitle(row.id, row.title))))));

    // The trigger card is shared with the new-task dialog (see 48-trigger.js), so
    // both surfaces read the same and only one place changes.
    const patchTrigger = partial => {
      if (partial.freq !== undefined) setFreq(partial.freq);
      if (partial.time !== undefined) setTime(partial.time);
      if (partial.timeZone !== undefined) setTimeZone(partial.timeZone);
      if (partial.weekdays !== undefined) setWeekdays(partial.weekdays);
      if (partial.dayOfMonth !== undefined) setDayOfMonth(partial.dayOfMonth);
      schedule();
    };
    const triggerCard = h('div', { className: 'dti-form-card' },
      h('div', { className: 'dti-field' },
        h('span', { className: 'dti-field-label' }, t('trigger')),
        h(TriggerEditor, { freq, time, timeZone, weekdays, dayOfMonth, patch: patchTrigger })));

    // Notification rows read as label-left, switch-right, one per line.
    const notifyRows = [['inApp', t('notifyInApp')], ['onFailure', t('notifyOnFailure')],
      ['onSuccess', t('notifyOnSuccess')], ['feishu', t('notifyFeishu')]].map(([key, label]) =>
      h('div', { key, className: 'dti-notify-row' },
        h('span', { className: 'dti-notify-label' }, label),
        h(Switch, { checked: notify[key] === true, onChange: () => toggleNotify(key), label })));

    return h('div', { className: 'dti-form' },
      h('div', { className: 'dti-form-grid' },
        h('div', { className: 'dti-form-headrow' }, titleField, categoryField),
        h('div', { className: 'dti-form-span' }, descriptionField),
        h('div', { className: 'dti-form-split' },
          promptField,
          h('div', { className: 'dti-form-side' }, workspaceFields, triggerCard)),
        h('div', { className: 'dti-form-span' }, renderLimits())),
      h('div', { className: 'dti-form-section' },
        h('div', { className: 'dti-section-label' }, t('notifySection')),
        notifyRows,
        notify.feishu ? h('div', { className: 'dti-form-note' }, t('notifyFeishuHint')) : null,
        h('div', { className: 'dti-form-actions' },
          h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button',
            disabled: feishuState === 'testing',
            onClick: testFeishu }, feishuState === 'testing' ? t('testing') : t('testFeishu')),
          feishuState === 'ok' ? h('span', { className: 'dti-form-ok' }, t('feishuOk')) : null,
          feishuState === 'fail' ? h('span', { className: 'dti-action-error' }, feishuMessage) : null),
        notifyError ? h('span', { className: 'dti-action-error' }, notifyError) : null),
      h('div', { className: 'dti-form-foot' },
        h('span', { className: 'dti-card-meta' }, t('autosaveHint')),
        saveState === 'pending' ? h('span', { className: 'dti-card-meta' }, t('autosavePending')) : null,
        saveState === 'saving' ? h('span', { className: 'dti-card-meta' }, t('autosaving')) : null,
        saveState === 'saved' ? h('span', { className: 'dti-form-ok' }, t('autosaveSaved')) : null,
        saveState === 'invalid' ? h('span', { className: 'dti-action-error' }, t('autosaveInvalid')) : null,
        saveState === 'error'
          ? h('span', { className: 'dti-action-error', role: 'alert', title: saveError },
              saveError ? t('autosaveFailed') + '：' + saveError : t('autosaveFailed'))
          : null,
        saveState === 'error'
          ? h(UiButton, { type: 'button', className: 'dti-btn dti-btn-sm', onClick: retry }, t('autosaveRetry'))
          : null)
    );
  }
