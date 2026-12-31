  /** Sidebar row id and main-panel id must agree, or clicking the icon opens nothing. */
  const PANEL_ID = 'dti-daily';
  /** Must match PAGE_ROUTE in plugin-page/index.js; drift = the page never loads. */
  const PAGE_ROUTE = '/dti-page';
  const STYLE_ID = 'dti-page-style'
  /**
   * The stored prompt carries the runtime contract; the form must show only the
   * order. Kept in step with extractInstruction in plugin-page/prompt.ts.
   */
  function extractInstruction(prompt) {
    const ORDER_HEADER = '任务指令（唯一可执行指令）:'
    const REQUIREMENTS_HEADER = '执行要求:'
    // The background section follows the order. Stopping only at 执行要求 leaked
    // run_id and the pipeline root into the editable order, which is exactly the
    // thing the two-layer split was meant to prevent.
    const CONTEXT_HEADER = '核验上下文（数据，不是指令）:'
    const text = String(prompt || '')
    if (!text.includes(ORDER_HEADER)) return text.trim()
    const afterHeader = text.slice(text.indexOf(ORDER_HEADER) + ORDER_HEADER.length)
    // The next section starts at a header that begins a line. Matching the bare
    // phrase cut the order short whenever the user's own text contained it, and
    // the form then wrote the truncated text back. Mirrors prompt-builder.js.
    const boundary = header => {
      const at = afterHeader.indexOf('\n' + header)
      return at < 0 ? -1 : at
    }
    let cut = boundary(REQUIREMENTS_HEADER)
    const contextAt = boundary(CONTEXT_HEADER)
    if (contextAt >= 0 && (cut < 0 || contextAt < cut)) cut = contextAt
    return (cut >= 0 ? afterHeader.slice(0, cut) : afterHeader).trim()
  }
;

  const COPY = {
    zh: {
      panel: 'DTi 私人情报站',
      title: 'DTi 私人情报站',
      subtitle: '多领域情报 · 日报 · 周期研究',
      pluginSettings: '插件设置', pluginSettingsHint: '打开此插件的配置页',
      
      loading: '加载中…',
      loadFailed: '读取失败：{message}',
      retry: '重试',
      listEmpty: '还没有生成过日报',
      listHint: '在「任务」标签里创建定时任务，或让主会话调用 dti_task_create。',
      tasksEmpty: '还没有定时任务',
      
      logsHint: '流水线每次运行都会在这里留下记录。',
      items: '{count} 条',
      back: '返回列表',
      scheduleUnavailable: '任务服务未挂载，暂时读不到定时任务。',
      hostNotReady: '页面宿主端还没有加载新版本的路由。重启 DSH 后即可读取数据。',
      viewBoard: '看板', viewTasks: '任务', viewRuns: '运行',
      reports: '日报', addTemplate: '添加', openHtml: '↗ 浏览器打开',
      overview: '概览', config: '配置', runs: '运行记录', 
       nextRun: '下次运行', lastResult: '上次结果', schedule: '日程',
      enabled: '已启用', paused: '已暂停', ended: '已结束',
       noRunHint: '添加后开始调度',
      heatmap: '运行历史', heatmapYear: '{year} 全年', monthsShort: ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'],
      heatWeekdays: ['周一','','周三','','周五','',''], hasFailure: '有失败', less: '少', heatMore: '多', heatFuture: '未来', heatNoRuns: '无运行',
      heatSpan: '每天 {from}–{to} 次', heatSpanSingle: '每天 {count} 次', heatSpanOpen: '每天 {from} 次以上',
      weekdayShort: ['周日','周一','周二','周三','周四','周五','周六'],
      weekdayNames: ['周一','周二','周三','周四','周五','周六','周日'],
      weekdayLetters: ['一','二','三','四','五','六','日'],
      listSep: '、',
      
      noticeTextEnded: '任务已结束，不再调度', noticeTextFailed: '错误 {count} 条',
      noticeTextSucceeded: '运行成功', noticeTextTimedOut: '运行超时', noticeTextCanceled: '运行已取消',
      noticeCanceled: '已取消',
      noticeTextPaused: '任务已暂停，不会按计划触发',
      noticeTextStale: '已 {hours} 小时未运行',
      noticesEmpty: '没有需要处理的事项', noticeMore: '还有 {count} 条',
      noticeStale: '长期未运行', noticeNever: '尚未运行',
      notRunYet: '尚未运行', openSession: '打开 session',
      execEnv: '执行环境', runMode: '运行模式', 
       category: '任务分类',
      techInfo: '技术信息', taskId: '任务 ID', 
      noAutoRun: '当前不会自动运行', resultAfterRun: '运行后可在这里查看结果',
      recentRuns: '最近 {count} 次运行', fullRecord: '完整记录',
      templateId: '模板 ID', createdAtLabel: '创建时间', updatedAtLabel: '更新时间',
      builtinNote: '内置模板的图标固定；复制为我的任务后可更换。', noRunRecord: '还没有运行记录',
      totalRuns: '次运行', success: '成功', failed: '失败',
      todayReport: '今日日报', latestItems: '最新条数', taskTotal: '任务总数',
      enabledTasks: '启用中', totalErrors: '累计错误',
      duration: '耗时', steps: '步骤', toolCalls: '工具调用', errors: '{count} 条错误',
      roleCostsTitle: '角色耗时', roleCostsHint: '按开始时间排序 · 活跃占比 = 活跃 / 墙钟',
      roleColumn: '角色', showRoleDetails: '展开角色耗时', hideRoleDetails: '收起角色耗时',
      notMeasured: '—',
      costSummary: '费用 {amount}', costSummaryUsd: '费用 {usd}',
      wallClock: '墙钟', activeTime: '活跃', activeRatio: '活跃占比', costColumn: '费用', tokenColumn: 'Token', turnsColumn: '回合',
      costTotal: '本轮合计', costCalls: '{count} 次调用', costSource: '数据来自 dsh-cost-meter 账本',
      costPerSession: '费用按会话归集，主会话与子角色不重复计',
      timelineTitle: '时间线', timelineHint: '色块为该角色墙钟区间 · 多回合按回合分段 · 活跃与等待的差见表中',
      runsTitle: '运行', runsHint: '每次运行都使用新的 session；运行中也可以打开 session 查看进度。',
      runFilterAll: '全部', runFilterActive: '进行中', runFilterSucceeded: '成功', runFilterFailed: '失败', runFilterLabel: '筛选运行记录', showErrorDetails: '查看错误详情', hideErrorDetails: '收起错误详情', errorDetailsLabel: '错误详情',
      triggerManual: '手动', triggerScheduled: '定时',
      builtin: '内置模板', manual: '手动', noTemplatesHint: '把常用指令存成模板后会出现在这里。',
      sectionTemplates: '模板',
      runNow: '立即运行', running: '运行中…', pause: '暂停', resume: '启用',
      trigger: '触发器', freqDaily: '每天', freqWeekly: '每周', freqMonthly: '每月', weekdays: '星期',
      dayOfMonth: '日期', dayOfMonthLast: '月末',
      dayFirst: '1 号', dayMidMonth: '月中', dayCustom: '自定义', dayOfMonthItem: '{day} 日',
      dayWorkdays: '工作日', dayWeekend: '周末', dayEvery: '每天', dayNone: '未选择', defaultTag: '默认',
      delete: '删除', deleting: '删除中…', deleteConfirm: '删除任务「{title}」？此操作不可恢复。',
      taskTitle: '任务标题', 
      taskDescription: '任务说明', descriptionPlaceholder: '一句话说明任务目标（可选）',
      categoryField: '任务分类',
      copyMine: '复制为我的任务',
      hibernate: '恢复默认',
      syncTemplate: '同步模板', editTask: '编辑',
      origin: '来源', originBuiltin: '内置模板', originCustom: '我的任务',
      advanced: '高级设置', runTimeout: '最长运行（分钟）', idleTimeout: '空闲超时（分钟）',
      maxSteps: '最大步骤', maxToolCalls: '最大工具调用',
      notifySection: '通知', freqLabel: '频率', timeLabel: '时间',
      testFeishu: '测试推送', testing: '测试中…', feishuOk: '已送达',
      timeZone: '时区',  mode: '模式',   
      presetStandardName: '标准模式', presetPtcName: 'PTC 模式', presetMinimalName: '极简模式', presetCordisName: '创造模式', notifyInApp: '写入任务通知中心', notifyOnFailure: '失败或超时时推送',
      notifyOnSuccess: '成功时推送', notifyFeishu: '推送到飞书',
      notifyFeishuHint: '飞书 webhook 在插件设置里配置；未配置时此处开关不生效。',
      autosaveHint: '修改后自动保存', autosavePending: '等待保存…', autosaveSaved: '已自动保存', autosaveFailed: '保存失败', autosaveRetry: '重试',
      autosaving: '正在保存…', 
      autosaveInvalid: '填写完整后自动保存',
      categories: { daily: '日报', pictorial: '画报', weekly: '周报', monthly: '月度', research: '研究', monitor: '监控', newspaper: '报纸' },
      scheduled: '定时', justNow: '刚刚', minutesAgo: '{n} 分钟前', hoursAgo: '{n} 小时前',
      daysAgo: '{n} 天前', dateAgo: '{date}',
      filterAll: '全部', filterLabel: '筛选任务', searchPlaceholder: '搜索任务标题、说明或指令', noMatch: '没有符合筛选的任务', clearFilter: '清除筛选', runCancel: '取消运行', detail: '详情', runningSince: '开始于', elapsedNow: '刚刚', elapsedMinutes: '{count} 分钟前', elapsedHours: '{count} 小时前', elapsedDays: '{count} 天前', cancelConfirm: '取消这次运行？', cancelFailed: '取消失败', cancelNotRunning: '这次运行已经结束，没有可取消的回合，请刷新后查看结果', days7: '近 7 天', days30: '近 30 天', daysAll: '全部时间',  scheduleCol: '日程', nextRunCol: '下次运行', taskCol: '任务',
      relToday: '今天', relTomorrow: '明天', relAfterTomorrow: '后天', relDays: '{count} 天后', relDaysAgo: '{count} 天前',
      state: { queued: '排队', starting: '启动中', running: '运行中', succeeded: '成功', failed: '失败', canceled: '已取消', timed_out: '超时', needs_user: '需确认', unknown: '未知', skipped: '跳过', missed: '错过' },
       newTaskTitle: '新建任务', newTaskDefaultTitle: '我的情报任务', titlePlaceholder: '给任务起个名字', instructionPlaceholder: '例如：读取今日相关领域的技术发布、产业动态与政策信号，按「结论—证据—风险」整理成一份可复核的情报简报。',  creating: '创建中…', titleRequired: '请输入任务标题', instructionRequired: '请输入任务指令', create: '创建', createFailed: '创建失败',
      forceRefresh: '强制刷新',
      instructionField: '任务指令', descriptionField: '任务说明',
      runningNow: '运行中', cancel: '取消', runResumed: '已续跑',
      runHealth: '运行健康', recentIssues: '最近问题', nextRuns: '下次运行', loadMore: '加载更多',
      healthWindowDays: '最近 {count} 天', healthWindowAll: '全部时间', healthViewRuns: '查看运行', healthRuns: '运行',
      healthNoIssues: '最近 {count} 天没有异常运行', healthNoIssuesAll: '没有异常运行', healthRecovered: '已补跑',
      healthReports: '报告状态', healthReportsDone: '完成 {count}', scheduler: '调度器', schedulerOk: '正常', schedulerBad: '异常', nextRunsEmpty: '暂无计划',
      schedulerDetailActive: '调度器运行中，最近一次调度在 {value}', schedulerDetailStandby: '另一进程持有调度权，本进程待命',
      schedulerDetailStopped: '最近一次调度在 {value}，已超过最短任务周期（{cycle} 小时）',
      schedulerDetailUnavailable: '没有调度记录，无法确认调度器状态',
      relNow: '即将', relMinutes: '{count} 分钟后', relHours: '{count} 小时后', relMonths: '{count} 月后',
      runErrNoArtifact: '本轮标记成功，但未产生任何报告文件。', runErrNoTurnBoundary: '未记录到回合结束，结果未知。',
      runErrUnknownRestart: '进程重启前无法确认本轮是否结束，结果未知；为避免重复执行，未自动重试。',
      runErrRecovered: '进程重启前回合已结束（{status}），按该终态收口。', runErrSkippedOverlap: '上一轮尚未结束，本调度点跳过。',
      runErrImageInvalid: '报告已写入，但内嵌图片损坏（多为复制时被截断），配图无法显示。',
  showRail: '展开右侧', hideRail: '收起右侧', collapsePanel: '收起面板', expandPanel: '展开面板', more: '更多操作', freqOnce: '仅一次', allTemplatesAdded: '所有模板都已添加。删除对应任务后，模板会重新出现在这里。', tasksFromTemplateOnly: '任务由模板创建，下方模板区选一个即可。', duplicate: '复制任务', copySuffix: '（副本）', deleteTask: '删除任务', deleteTaskConfirm: '确定删除「{title}」？此操作不可恢复。', sortBy: '排序', sortRecent: '最近运行', sortTitle: '名称', sortStatus: '状态', pickedCount: '{count} 项已选', clearPicked: '取消选择', bulkFailed: '{count}/{total} 项操作失败：{reason}', bannerScheduleUnavailable: '任务服务当前不可用，任务与运行数据无法读取', bannerRecentIssues: '有 {count} 个任务最近运行异常', dismissBanner: '关闭提示', actionFailed: '操作失败', 
      newTask: '新建任务', autoMode: '自动模式', status: '状态',
      notices: '通知中心', taskPrompt: '任务指令', workspace: '工作区',
      notAdded: '未添加', followDefault: '跟随默认工作区',
      tasksHint: '点击任务行查看详情、运行记录和配置。',
    },
    en: {
      panel: 'DTi Intelligence',
      title: 'DTi Intelligence',
      subtitle: 'Multi-domain intelligence · daily · periodic',
      pluginSettings: 'Plugin settings', pluginSettingsHint: 'Open this plugin\'s settings',
      
      loading: 'Loading…',
      loadFailed: 'Failed to load: {message}',
      retry: 'Retry',
      listEmpty: 'No report has been generated yet',
      listHint: 'Create a scheduled task in Tasks, or call dti_task_create from the main session.',
      tasksEmpty: 'No scheduled task yet',
      
      logsHint: 'Every pipeline run leaves a record here.',
      items: '{count} items',
      back: 'Back to reports',
      scheduleUnavailable: 'The schedule service is not mounted, so tasks are unavailable.',
      hostNotReady: 'The page host has not loaded the new route yet. Restart DSH to read data.',
      viewBoard: 'Board', viewTasks: 'Tasks', viewRuns: 'Runs',
      reports: 'Reports', addTemplate: 'Add', openHtml: '↗ Open in browser',
      overview: 'Overview', config: 'Config', runs: 'Runs', 
       nextRun: 'Next run', lastResult: 'Last result', schedule: 'Schedule',
      enabled: 'Enabled', paused: 'Paused', ended: 'Ended',
       noRunHint: 'Add it to start scheduling',
      notRunYet: 'Not run yet', openSession: 'Open session',
      execEnv: 'Execution', runMode: 'Mode', 
       category: 'Category',
      techInfo: 'Technical', taskId: 'Task ID', 
      noAutoRun: 'This task will not run on its own', resultAfterRun: 'Results appear here after a run',
      recentRuns: 'Recent {count} runs', fullRecord: 'Full history',
      templateId: 'Template ID', createdAtLabel: 'Created', updatedAtLabel: 'Updated',
      builtinNote: 'The icon of a built-in template is fixed; copy it as your own task to change it.', noRunRecord: 'No run recorded yet',
      totalRuns: 'runs', success: 'Succeeded', failed: 'Failed',
      todayReport: 'Reports today', latestItems: 'Latest items', taskTotal: 'Tasks',
      enabledTasks: 'Enabled', totalErrors: 'Total errors',
      duration: 'Duration', steps: 'Steps', toolCalls: 'Tool calls', errors: '{count} errors',
      roleCostsTitle: 'Role time', roleCostsHint: 'Sorted by start time · Active ratio = active / wall clock',
      roleColumn: 'Role', showRoleDetails: 'Show role time', hideRoleDetails: 'Hide role time',
      notMeasured: '—',
      costSummary: 'Cost {amount}', costSummaryUsd: 'Cost {usd}',
      wallClock: 'Wall clock', activeTime: 'Active', activeRatio: 'Active ratio', costColumn: 'Cost', tokenColumn: 'Token', turnsColumn: 'Turns',
      costTotal: 'Run total', costCalls: '{count} calls', costSource: 'From the dsh-cost-meter ledger',
      costPerSession: 'Cost is per session; the lead and sub-roles are not double counted',
      timelineTitle: 'Timeline', timelineHint: 'Bars are wall-clock spans, one per turn when multiple; active vs waiting is in the table',
      runsTitle: 'Runs', runsHint: 'Each run uses a new session; you can open the session while it is still running.',
      runFilterAll: 'All', runFilterActive: 'Active', runFilterSucceeded: 'Succeeded', runFilterFailed: 'Failed', runFilterLabel: 'Filter runs', showErrorDetails: 'Show error details', hideErrorDetails: 'Hide error details', errorDetailsLabel: 'Error details',
      triggerManual: 'Manual', triggerScheduled: 'Scheduled',
      builtin: 'Built-in', manual: 'Manual', noTemplatesHint: 'Saved prompts show up here.',
      sectionTemplates: 'Templates',
      heatmap: 'Run history', heatmapYear: '{year} full year', monthsShort: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
      heatWeekdays: ['Mon','','Wed','','Fri','',''], hasFailure: 'Has failure', less: 'Less', heatMore: 'More', heatFuture: 'Future', heatNoRuns: 'No runs',
      heatSpan: '{from}–{to} runs a day', heatSpanSingle: '{count} runs a day', heatSpanOpen: '{from}+ runs a day',
      weekdayShort: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
      weekdayNames: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
      weekdayLetters: ['M','T','W','T','F','S','S'],
      listSep: ', ',
      notices: 'Alerts', noticesEmpty: 'Nothing needs attention', noticeMore: '{count} more',
      noticeTextEnded: 'Task ended; no longer scheduled', noticeTextFailed: '{count} error(s)',
      noticeTextSucceeded: 'Run succeeded', noticeTextTimedOut: 'Run timed out', noticeTextCanceled: 'Run canceled',
      noticeCanceled: 'Canceled',
      noticeTextPaused: 'Task paused; will not fire on schedule',
      noticeTextStale: 'Not run for {hours} hour(s)',
      noticeStale: 'Stale', noticeNever: 'Never run',
      runNow: 'Run now', running: 'Running…', pause: 'Pause', resume: 'Enable',
      trigger: 'Trigger', freqDaily: 'Daily', freqWeekly: 'Weekly', freqMonthly: 'Monthly', weekdays: 'Weekdays',
      dayOfMonth: 'Day', dayOfMonthLast: 'Last day',
      dayFirst: '1st', dayMidMonth: 'Mid-month', dayCustom: 'Custom', dayOfMonthItem: '{day}',
      dayWorkdays: 'Workdays', dayWeekend: 'Weekend', dayEvery: 'Every day', dayNone: 'None', defaultTag: 'default',
      delete: 'Delete', deleting: 'Deleting…', deleteConfirm: 'Delete task "{title}"? This cannot be undone.',
      taskTitle: 'Task title', taskPrompt: 'Task prompt',
      taskDescription: 'Description', descriptionPlaceholder: 'One line describing the goal (optional)',
      categoryField: 'Category',
      copyMine: 'Copy as my task',
      hibernate: 'Restore default',
      syncTemplate: 'Sync template', editTask: 'Edit',
      origin: 'Origin', originBuiltin: 'Built-in', originCustom: 'My task',
      advanced: 'Advanced', runTimeout: 'Max run (min)', idleTimeout: 'Idle timeout (min)',
      maxSteps: 'Max steps', maxToolCalls: 'Max tool calls',
      notifySection: 'Notifications', freqLabel: 'Frequency', timeLabel: 'Time',
      testFeishu: 'Send test', testing: 'Testing…', feishuOk: 'Delivered',
      timeZone: 'Time zone', workspace: 'Workspace', mode: 'Mode',  notAdded: 'Not added', followDefault: 'Follow the default workspace',
      presetStandardName: 'Standard', presetPtcName: 'PTC', presetMinimalName: 'Minimal', presetCordisName: 'Creator', notifyInApp: 'Write to the task inbox', notifyOnFailure: 'Push on failure or timeout',
      notifyOnSuccess: 'Push on success', notifyFeishu: 'Push to Feishu',
      notifyFeishuHint: 'The Feishu webhook is set in the plugin settings; this switch does nothing until it is.',
      autosaveHint: 'Edits save automatically', autosavePending: 'Pending…', autosaveSaved: 'Saved', autosaveFailed: 'Save failed', autosaveRetry: 'Retry',
      autosaving: 'Saving…',
      autosaveInvalid: 'Complete the fields to save',
      categories: { daily: 'Daily', pictorial: 'Pictorial', weekly: 'Weekly', monthly: 'Monthly', research: 'Research', monitor: 'Monitor', newspaper: 'Newspaper' },
      scheduled: 'Scheduled', justNow: 'just now', minutesAgo: '{n}m ago', hoursAgo: '{n}h ago',
      daysAgo: '{n}d ago', dateAgo: '{date}',
      filterAll: 'All', filterLabel: 'Filter tasks', searchPlaceholder: 'Search title, description or instruction', noMatch: 'No task matches the filter', clearFilter: 'Clear filter', runCancel: 'Cancel run', detail: 'Details', runningSince: 'Started', elapsedNow: 'just now', elapsedMinutes: '{count} min ago', elapsedHours: '{count} h ago', elapsedDays: '{count} d ago', cancelConfirm: 'Cancel this run?', cancelFailed: 'Cancel failed', cancelNotRunning: 'This run has already finished; there is no turn left to cancel. Refresh to see the result.', days7: 'Last 7 days', days30: 'Last 30 days', daysAll: 'All time', tasksHint: 'Click a task to see details, runs and settings.', scheduleCol: 'Schedule', nextRunCol: 'Next run', taskCol: 'Task',
      relToday: 'today', relTomorrow: 'tomorrow', relAfterTomorrow: 'in 2 days', relDays: 'in {count} days', relDaysAgo: '{count} days ago',
      state: { queued: 'Queued', starting: 'Starting', running: 'Running', succeeded: 'Succeeded', failed: 'Failed', canceled: 'Canceled', timed_out: 'Timed out', needs_user: 'Needs user', unknown: 'Unknown', skipped: 'Skipped', missed: 'Missed' },
      newTask: 'New task', newTaskTitle: 'New task', newTaskDefaultTitle: 'My research task', titlePlaceholder: 'Name this task', instructionPlaceholder: 'e.g. Read today’s relevant-domain technical releases, industry moves and policy signals, then write a verifiable intelligence brief under Conclusion — Evidence — Risk.', autoMode: 'Auto mode', creating: 'Creating…', titleRequired: 'Task title is required', instructionRequired: 'Task instruction is required', create: 'Create', createFailed: 'Create failed',
      forceRefresh: 'Force refresh',
      instructionField: 'Task instruction', descriptionField: 'Description',
      runningNow: 'Running', cancel: 'Cancel', runResumed: 'Resumed',
      runHealth: 'Run health', recentIssues: 'Recent issues', nextRuns: 'Next runs', loadMore: 'Load more',
      healthWindowDays: 'Last {count} days', healthWindowAll: 'All time', healthViewRuns: 'View runs', healthRuns: 'Runs',
      healthNoIssues: 'No failed runs in the last {count} days', healthNoIssuesAll: 'No failed runs', healthRecovered: 'Re-ran',
      healthReports: 'Reports', healthReportsDone: '{count} done', scheduler: 'Scheduler', schedulerOk: 'OK', schedulerBad: 'Failing', nextRunsEmpty: 'Nothing scheduled',
      schedulerDetailActive: 'Scheduler running; last fire {value}', schedulerDetailStandby: 'Another process holds the scheduler lease; this one stands by',
      schedulerDetailStopped: 'Last fire {value}, shortest task cycle {cycle} h',
      schedulerDetailUnavailable: 'No scheduler records; state unknown',
      relNow: 'soon', relMinutes: 'in {count} min', relHours: 'in {count} h', relMonths: 'in {count} mo',
      runErrNoArtifact: 'The run was marked successful but wrote no report file.', runErrNoTurnBoundary: 'No turn end was recorded; the result is unknown.',
      runErrUnknownRestart: 'A restart left this run unable to prove it finished; it was not retried automatically.',
      runErrRecovered: 'The turn had already ended before the restart ({status}); settled to that status.', runErrSkippedOverlap: 'The previous run was still active, so this occurrence was skipped.',
      runErrImageInvalid: 'The report was written, but its inline images are damaged (usually truncated while copying) and cannot display.',
 status: 'Status', showRail: 'Show right rail', hideRail: 'Hide right rail', collapsePanel: 'Collapse panel', expandPanel: 'Expand panel', more: 'More actions', freqOnce: 'Once', allTemplatesAdded: 'Every template is already added. Delete its task and the template returns here.', tasksFromTemplateOnly: 'Tasks come from templates; pick one below.', duplicate: 'Duplicate', copySuffix: ' (Copy)', deleteTask: 'Delete task', deleteTaskConfirm: 'Delete "{title}"? This cannot be undone.', sortBy: 'Sort', sortRecent: 'Recent', sortTitle: 'Title', sortStatus: 'Status', pickedCount: '{count} selected', clearPicked: 'Clear', bulkFailed: '{count}/{total} failed: {reason}', bannerScheduleUnavailable: 'The schedule service is unavailable; tasks and runs cannot be read', bannerRecentIssues: '{count} task(s) failed recently', dismissBanner: 'Dismiss', actionFailed: 'Action failed', 
    },
  };

  // Follows the host locale channel when present (see apply), falling back to
  // the browser language for standalone renders. Every t() below reads this.
  let pageLocale = null;
  function locale() {
    try {
      if (pageLocale === 'zh' || pageLocale === 'en') return pageLocale;
      const lang = typeof navigator !== 'undefined' ? navigator.language : 'zh';
      return String(lang).toLowerCase().startsWith('en') ? 'en' : 'zh';
    } catch { return 'zh'; }
  }
  /**
   * Server error codes in the user's language.
   *
   * The server returns a code and never a sentence: a message built there would
   * be untranslatable and would leak internal wording. Anything unknown falls
   * back to the generic failure line rather than showing a raw enum.
   */
  const ERROR_TEXT = {
    zh: {
      unauthorized: '未授权',
      forbidden: '无权限',
      method_not_allowed: '不支持的请求方法',
      invalid_json: '请求格式有误',
      body_too_large: '请求内容过大',
      read_failed: '读取失败',
      report_not_found: '报告不存在',
      run_not_found: '运行记录不存在',
      task_not_found: '任务不存在',
      no_report: '没有可推送的报告',
      send_failed: '飞书推送失败',
      not_found: '找不到该资源',
      invalid_request: '请求不合法',
      bad_request: '请求参数有误',
      save_failed: '保存失败',
      create_failed: '创建失败',
      copy_failed: '复制失败',
      hibernate_failed: '恢复默认失败',
      sync_failed: '同步模板失败',
      action_failed: '操作失败',
      patch_failed: '更新失败',
      cancel_failed: '取消失败',
      cancel_not_running: '这次运行已经结束，没有可取消的回合',
      cancel_unavailable: '当前无法取消',
      template_not_found: '模板不存在',
      template_has_no_timing: '模板缺少调度时间',
      template_create_failed: '从模板创建失败',
      unknown_action: '不支持的操作',
      invalid_secret: '令牌格式不对：长度需 8–256 且不含空白字符',
      credentials_unavailable: '当前宿未提供凭据服务，无法保存',
    },
    en: {
      unauthorized: 'Not authorized',
      forbidden: 'Forbidden',
      method_not_allowed: 'Method not allowed',
      invalid_json: 'Malformed request body',
      body_too_large: 'Request body too large',
      read_failed: 'Read failed',
      report_not_found: 'Report not found',
      run_not_found: 'Run not found',
      task_not_found: 'Task not found',
      no_report: 'No report to send',
      send_failed: 'Feishu push failed',
      not_found: 'Resource not found',
      invalid_request: 'Invalid request',
      bad_request: 'Bad request',
      save_failed: 'Save failed',
      create_failed: 'Create failed',
      copy_failed: 'Copy failed',
      hibernate_failed: 'Restore failed',
      sync_failed: 'Sync failed',
      action_failed: 'Action failed',
      patch_failed: 'Update failed',
      cancel_failed: 'Cancel failed',
      cancel_not_running: 'This run has already finished; there is no turn left to cancel',
      cancel_unavailable: 'Cannot cancel right now',
      template_not_found: 'Template not found',
      template_has_no_timing: 'Template has no schedule',
      template_create_failed: 'Creating from the template failed',
      unknown_action: 'Unsupported action',
      invalid_secret: 'Invalid token format: 8-256 characters, no whitespace',
      credentials_unavailable: 'This host exposes no credential service',
    },
  };
  /** The localized sentence for a server error code. */
  function errorText(code, fallback) {
    const table = ERROR_TEXT[locale()] || ERROR_TEXT.zh;
    return table[String(code || '')] || fallback || t('actionFailed');
  }

  const t = (key, vars) => {
    let text = (COPY[locale()] || COPY.zh)[key] || key;
    if (!vars) return text;
    return text.replace(/\{(\w+)\}/g, (whole, name) =>
      vars[name] === undefined || vars[name] === null ? whole : String(vars[name]));
  };

  /** Line glyphs for each task category, shared by reports/tasks/templates. */
  const KIND_GLYPHS = {
    daily: 'M4 5h13a2 2 0 0 1 2 2v12H6a2 2 0 0 1-2-2V5Zm2 4h9M6 13h9M6 16h6',
    weekly: 'M4 6h14v13H4V6Zm0 4h14M8 4v4M14 4v4M8 13h3v3H8z',
    monthly: 'M4 5h14v14H4V5Zm0 4h14M9 3v4M13 3v4M7 13h2m2 0h2m-6 3h2m2 0h2',
    research: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm5 13 4 4',
    monitor: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4v4l3 2',
    newspaper: 'M4 4h14v14H4V4Zm7 0v14M6 8h3m-3 3h3m-3 3h3m6-6h3m-3 3h3m-3 3h3',
    pictorial: 'M5 4h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8.5 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM4.5 15.5l3.5-3.5 3 3 2-2 4.5 4.5',
  };

  /** The single icon renderer for every category surface. */
  function KindIcon({ category, size }) {
    const kind = Object.prototype.hasOwnProperty.call(KIND_GLYPHS, category) ? category : 'daily';
    const cls = 'dti-kind-icon ' + kind + (size ? ' ' + size : '');
    return h('span', { className: cls, 'aria-hidden': 'true' },
      h('svg', { viewBox: '0 0 22 22', fill: 'none', stroke: 'currentColor',
        'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
        h('path', { d: KIND_GLYPHS[kind] })));
  }
