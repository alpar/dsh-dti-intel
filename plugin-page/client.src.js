window.__ModuleLoader__.load({ id: '@alpar/dsh-dti-intel-page', factory: require => {
  var module = { exports: {} };
  var exports = module.exports;
  Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

  const React = require('react');
  const h = React.createElement;
  // Host primitives first: modal, switch and the common icons come from the
  // same package the reference plugin uses, so the look and keyboard behaviour
  // stay host-native instead of being rebuilt here.
  // The row menu's own icons (`IconEditOutlineRegular` and friends) join the
  // list below. It draws the same actions CapGen does, so it uses the same host
  // glyphs rather than a second hand-drawn path table.
  // Keep this comment OUTSIDE the braces: plugin-page.test.mjs reads the
  // destructure by splitting on commas, so a comma inside the braces would glue
  // the next name onto the comment and report it as a component without a
  // definition.
  const {
    IconChevronDownOutlineRegular, IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular,
    IconClockOutlineRegular, IconSearchOutlineRegular,
    IconCopyOutlineRegular, IconEditOutlineRegular, IconEllipsisOutlineRegular,
    IconPauseOutlineRegular, IconPlayOutlineRegular, IconRefreshOutlineRegular,
    IconTrashOutlineRegular,
    Button, Menu, MenuItemButton, Modal, SegmentedControl, Switch, Tag,
  } = require('@deepseek-ai/dsh-client-ui-primitives');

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

  /**
   * Design tokens and the page frame.
   *
   * One semantic layer (`--dti-*`) over the host aliases, so a component never
   * reads a raw host token and one override block can retheme the page. The
   * frame rules live here too: page box, header, scroll column, board grid.
   */
  const CSS_TOKENS = `

    /* Width and rhythm copied from CapGen's automation container so the two
       pages read as one product: 1080px cap, centred, fluid gutters. */
    /* Semantic token layer: components reference --dti-*, never a raw host alias,
       so one override block can retheme the page without touching each rule. */
    .dti-root {
      /* Base surfaces and text. Every rule below reads --dti-*, never a raw
         host alias, so one override block rethemes the whole page. */
      --dti-surface: var(--dsw-alias-bg-base);
      --dti-surface-alt: var(--dsw-alias-bg-l2);
      --dti-border: var(--dsw-alias-border-l2);
      --dti-text: var(--dsw-alias-label-primary);
      --dti-text-dim: var(--dsw-alias-label-secondary);
      --dti-text-mute: var(--dsw-alias-label-tertiary);
      --dti-brand: var(--dsw-alias-brand-primary);
      --dti-ok: var(--dsw-alias-state-success-primary);
      /* CapGen names the warn token after the label alias, not a -primary one.
         state-warning-primary does not exist in the host palette. */
      --dti-warn: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warning-primary));
      /* CapGen names the error token state-error-primary. state-danger-primary
         does not exist in the host palette, so the old name resolved to nothing. */
      --dti-err: var(--dsw-alias-state-error-primary, var(--dsw-alias-state-danger-primary));
      --dti-ok-soft: var(--dsw-alias-state-success-tertiary);
      --dti-surface-sunken: var(--dsw-alias-bg-module-platform);
      --dti-hover: var(--dsw-alias-interactive-bg-hover);
      /* CapGen semantic roles that DTI was missing. Each keeps a fallback so an
         older host palette still resolves to a sane layer. */
      --dti-card: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
      --dti-line: var(--dsw-alias-border-l3, var(--dsw-alias-border-l1));
      --dti-line-soft: var(--dsw-alias-border-l2, var(--dsw-alias-border-l1));
      --dti-caption: var(--dsw-alias-label-caption, var(--dsw-alias-label-tertiary));
      --dti-field: var(--dsw-alias-bg-module-platform);
      --dti-business: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
      --dti-focus: var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary));
      /* CapGen role aliases kept alongside the DTI-native names, so the eleven
         semantic roles read the same as the CapGen token table. */
      --dti-muted: var(--dsw-alias-label-tertiary);
      --dti-success: var(--dsw-alias-state-success-primary);
      --dti-error: var(--dsw-alias-state-error-primary, var(--dsw-alias-state-danger-primary));
      /* Heatmap ramp: five fixed steps derived from --dti-ok on the surface
         base, plus an independent failure colour so a failed day never shares a
         hue with low activity. Keeping the mix here lets the dark override
         re-point one surface token instead of every ramp step. */
      /* The steps are spaced wide enough to read as four distinct greens: a
         day with a run must never sit close to an empty one, and the two
         busiest colours must not collapse into the same solid fill. */
      --dti-heat-0: color-mix(in srgb, var(--dti-text) 10%, var(--dti-card));
      --dti-heat-1: color-mix(in srgb, var(--dti-ok) 28%, var(--dti-card));
      --dti-heat-2: color-mix(in srgb, var(--dti-ok) 50%, var(--dti-card));
      --dti-heat-3: color-mix(in srgb, var(--dti-ok) 72%, var(--dti-card));
      --dti-heat-4: var(--dti-ok);
      --dti-radius-card: 16px;
      --dti-radius-panel: 12px;
      --dti-radius-pill: 999px;
      /* Category palette: one gradient pair and one tag-text colour per task
         category, the same shape CapGen's task tones use. Seven categories
         cannot share the four semantic roles — weekly/research/newspaper would
         all read green and monthly/monitor both amber — so each owns its hue.
         These are brand colours, not surface aliases, so they are literal here
         and referenced as variables everywhere below. */
      --dti-cat-daily-a: #5b9dff;    --dti-cat-daily-b: #2563eb;    --dti-cat-daily-text: #2f6fd0;
      --dti-cat-weekly-a: #39d7a8;   --dti-cat-weekly-b: #0d9488;   --dti-cat-weekly-text: #0f766e;
      --dti-cat-monthly-a: #ffbd4a;  --dti-cat-monthly-b: #f97316;  --dti-cat-monthly-text: #a85a08;
      --dti-cat-research-a: #84cc16; --dti-cat-research-b: #4d7c0f; --dti-cat-research-text: #4d7c0f;
      --dti-cat-monitor-a: #06b6d4;  --dti-cat-monitor-b: #0e7490;  --dti-cat-monitor-text: #0e7490;
      --dti-cat-newspaper-a: #b18cff; --dti-cat-newspaper-b: #7c3aed; --dti-cat-newspaper-text: #6d4ac4;
      --dti-cat-pictorial-a: #f472b6;   --dti-cat-pictorial-b: #db2777;   --dti-cat-pictorial-text: #b3246d;
      /* Lighter tag text for dark surfaces: the hues above sit under the 4.5:1
         contrast floor on a near-black card. The tile gradient keeps its pair,
         because white glyphs read on both. */
      --dti-cat-daily-text-dark: #6ba6ff;    --dti-cat-weekly-text-dark: #56d9b4;
      --dti-cat-monthly-text-dark: #ffb45c;  --dti-cat-research-text-dark: #a3e635;
      --dti-cat-monitor-text-dark: #22d3ee;  --dti-cat-newspaper-text-dark: #b79aff;
      --dti-cat-pictorial-text-dark: #f79bc3;
      /* Glyph colour on a category tile: white reads on every gradient stop. */
      --dti-on-cat: #fff;
    }
    /* CapGen keys dark mode on a body attribute, DTI on the media query. Support
       both, because the host may set the attribute without the media query
       following. This block sits inside the token layer so it may name host
       aliases directly; every rule below still reads --dti-*. */
    /* The host's own dark switch. Keep this block in step with the media query
       below: both must re-point the same set of tokens. */
    body[data-ds-dark-theme] .dti-root {
      --dti-surface-alt: var(--dsw-alias-bg-l1);
      --dti-border: var(--dsw-alias-border-l1);
      --dti-card: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
      --dti-line: var(--dsw-alias-border-l2, var(--dsw-alias-border-l1));
      --dti-line-soft: var(--dsw-alias-border-l2, var(--dsw-alias-border-l1));
      --dti-field: var(--dsw-alias-bg-layer-1);
    }
    @media (prefers-color-scheme: dark) {
      /* line and line-soft must move together: re-pointing only the soft one
         left the stronger rule on a light-only alias and it vanished. */
      .dti-root { --dti-surface-alt: var(--dsw-alias-bg-l1); --dti-border: var(--dsw-alias-border-l1);
        --dti-card: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
        --dti-line: var(--dsw-alias-border-l2, var(--dsw-alias-border-l1));
        --dti-line-soft: var(--dsw-alias-border-l2, var(--dsw-alias-border-l1));
        --dti-field: var(--dsw-alias-bg-layer-1); }
    }
    /* CapGen's split: the page box spans the window so the scrollbar sits at
       the screen edge, while the head and the content keep a centred 1080px
       column. The report detail is the exception — it reads as one document,
       so its scroll stays on the narrow column (see .dti-page-narrow). */
    .dti-page { display: flex; flex-direction: column; gap: 0; height: 100%; min-height: 0; box-sizing: border-box; width: 100%;
      /* The dialog backdrop is absolute inside this box, so the dialog centres
         on the page column instead of the whole window (the host sidebar made
         a window-centred dialog read as shifted left). */
      position: relative; }
    /* Title + nav header stays put; only the body beneath it scrolls. */
    .dti-page-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden;
      scrollbar-width: thin; overscroll-behavior: contain; }
    .dti-page-inner { box-sizing: border-box; width: min(1080px, 100%); margin: 0 auto;
      padding: 5px clamp(20px, 3vw, 36px); display: flex; flex-direction: column; gap: 18px; }
    /* Report detail keeps its scrollbar on the reading column. */
    .dti-page-narrow .dti-page-scroll { width: min(1080px, 100%); margin: 0 auto; }
    .dti-page-head { box-sizing: border-box; width: min(1080px, 100%); margin: 0 auto;
      padding: 20px clamp(20px, 3vw, 36px) 0;
      display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 16px; flex: none; }
    .dti-page-titles { display: flex; flex-direction: column; gap: 4px; min-width: 0; max-width: 760px; }
    .dti-page-titlerow { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .dti-page-title { font-size: 18px; font-weight: 700; color: var(--dti-text); margin: 0; }
    .dti-plugin-settings { display: inline-flex; align-items: center; gap: 4px; flex: none; height: 24px;
      padding: 0 10px; border: 0.5px solid var(--dti-border); border-radius: 999px; background: transparent;
      color: var(--dti-text-dim); font-size: 12px; line-height: 1; cursor: pointer; transition: color .12s, border-color .12s, background .12s; }
    .dti-plugin-settings:hover { color: var(--dti-text); border-color: var(--dti-text-dim); background: var(--dti-hover); }
    .dti-plugin-settings:focus-visible { outline: 2px solid var(--dti-focus); outline-offset: 2px; }
    .dti-plugin-settings-icon { font-size: 12px; line-height: 1; }
    .dti-page-sub { font-size: 12.5px; line-height: 19px; color: var(--dti-text-dim); max-width: 760px; }
    .dti-page-nav { display: flex; justify-content: center; min-width: 0; }
    .dti-page-actions { display: flex; justify-content: flex-end; align-items: center; gap: 8px; min-width: 0; }
    @media (max-width: 900px) {
      .dti-page-head { grid-template-columns: minmax(0, 1fr); gap: 10px; }
      .dti-page-nav { justify-content: flex-start; }
      .dti-page-actions { justify-content: flex-start; }
    }
    .dti-page-body { display: flex; flex-direction: column; gap: 8px; }
    /* Fixed column count keeps card widths from jumping as counts change;
       the breakpoints drop to fewer columns before the cards get cramped. */
    /* The board now sits in a split layout, so the stats column is ~700px wide
       even on a large window: a fixed 5-up grid wrapped onto a second row. */
    /* 5 stats must stay on one row inside the ~700px main column, so the floor
       is what decides it: 130px x 5 + 4 gaps fits, 150px does not. */
    /* The board strip carries five counters; the rail keeps auto-fit. */
    .dti-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(158px, 1fr)); gap: 8px; }
    .dti-stats-full { width: 100%; margin-bottom: 12px;
      grid-template-columns: repeat(5, minmax(0, 1fr)); }
    @media (max-width: 1100px) { .dti-stats-full { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @media (max-width: 640px) { .dti-stats-full { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  `;

  /**
   * Component styles: report list, brief cards, category palette, task rows,
   * the run table, buttons and pills.
   *
   * Every rule reads `--dti-*` from the token block, never a host alias.
   */
  const CSS_COMPONENTS = `
    .dti-report-today { background: color-mix(in srgb, var(--dti-brand) 6%, transparent); }
    /* Brief cards: mirror the host's timed-session card. A coloured icon tile
       and two chips identify the kind; title and digest sit below as one block.
       Each card is a single button so keyboard and click targets stay equal. */
    .dti-brief-list { display: flex; flex-direction: column; gap: 10px; }
    .dti-report-frame { width: 100%; height: 72vh; border: 0; border-radius: 10px; background: var(--dti-card); }
    .dti-report-detail { display: flex; flex-direction: column; gap: 10px; }
    .dti-report-detail-bar { display: flex; align-items: center; gap: 8px; }
    .dti-detail-spacer { flex: 1 1 auto; min-width: 0; }
    .dti-report-frame-page { height: calc(100vh - 150px); }
    /* border-box explicitly: the live card is a <button> (border-box by UA
       default), and the skeleton reuses this class on a <div>. Without it the
       placeholder's padding adds to its 100% width and it overhangs the rail. */
    .dti-brief-card { display: flex; flex-direction: column; gap: 8px; width: 100%;
      box-sizing: border-box; padding: 12px 14px 14px; text-align: left; font: inherit; cursor: pointer;
      border: 0.5px solid var(--dti-line-soft); border-radius: var(--dti-radius-card);
      background: var(--dti-card); transition: border-color .15s, background .15s, transform .15s; }
    .dti-brief-card:hover { background: var(--dti-hover); border-color: var(--dti-line); transform: translateY(-1px); }
    .dti-brief-card:focus-visible { outline: 2px solid var(--dti-focus); outline-offset: 2px; }
    .dti-brief-top { display: flex; align-items: center; gap: 8px; min-width: 0; }
    /* One icon family for reports, tasks, templates and details. A coloured
       tile carries a line glyph; the category palette supplies both gradient
       stops so every surface reads the same category the same way. */
    .dti-kind-icon { display: inline-grid; place-items: center; flex: none;
      width: 30px; height: 30px; border-radius: 9px; color: var(--dti-on-cat);
      background: linear-gradient(135deg, var(--cat-a, var(--dti-cat-daily-a)), var(--cat-b, var(--dti-cat-daily-b)));
      box-shadow: inset 0 1px 0 rgb(255 255 255 / .22), 0 1px 2px rgb(0 0 0 / .08); }
    .dti-kind-icon svg { width: 16px; height: 16px; display: block; }
    .dti-kind-icon.sm { width: 22px; height: 22px; border-radius: 7px; }
    .dti-kind-icon.sm svg { width: 13px; height: 13px; }
    .dti-kind-icon.lg { width: 40px; height: 40px; border-radius: 12px; }
    .dti-kind-icon.lg svg { width: 21px; height: 21px; }
    /* One category palette drives the icon tile and the category tag, so a row's
       tag always matches its icon. Seven categories need seven hues: mapping
       them onto the four semantic roles collapsed weekly/research/newspaper into
       one green and monthly/monitor into one amber. The colours live in the
       token layer above; these rules only bind a category to its three vars. */
    .dti-kind-icon.daily,    .dti-cat-daily    { --cat-a: var(--dti-cat-daily-a);    --cat-b: var(--dti-cat-daily-b);    --cat-text: var(--dti-cat-daily-text); }
    .dti-kind-icon.weekly,   .dti-cat-weekly   { --cat-a: var(--dti-cat-weekly-a);   --cat-b: var(--dti-cat-weekly-b);   --cat-text: var(--dti-cat-weekly-text); }
    .dti-kind-icon.monthly,  .dti-cat-monthly  { --cat-a: var(--dti-cat-monthly-a);  --cat-b: var(--dti-cat-monthly-b);  --cat-text: var(--dti-cat-monthly-text); }
    .dti-kind-icon.research, .dti-cat-research { --cat-a: var(--dti-cat-research-a); --cat-b: var(--dti-cat-research-b); --cat-text: var(--dti-cat-research-text); }
    .dti-kind-icon.monitor,  .dti-cat-monitor  { --cat-a: var(--dti-cat-monitor-a);  --cat-b: var(--dti-cat-monitor-b);  --cat-text: var(--dti-cat-monitor-text); }
    .dti-kind-icon.newspaper, .dti-cat-newspaper { --cat-a: var(--dti-cat-newspaper-a); --cat-b: var(--dti-cat-newspaper-b); --cat-text: var(--dti-cat-newspaper-text); }
    .dti-kind-icon.pictorial,   .dti-cat-pictorial   { --cat-a: var(--dti-cat-pictorial-a);   --cat-b: var(--dti-cat-pictorial-b);   --cat-text: var(--dti-cat-pictorial-text); }
    /* Dark surfaces need lighter tag text: the light hues above sit under the
       4.5:1 contrast floor on a near-black card. CapGen re-points the same table
       for its dark theme, so this mirrors it. The tile gradient is unchanged —
       white glyphs already read on both. */
    body[data-ds-dark-theme] .dti-cat-daily    { --cat-text: var(--dti-cat-daily-text-dark); }
    body[data-ds-dark-theme] .dti-cat-weekly   { --cat-text: var(--dti-cat-weekly-text-dark); }
    body[data-ds-dark-theme] .dti-cat-monthly  { --cat-text: var(--dti-cat-monthly-text-dark); }
    body[data-ds-dark-theme] .dti-cat-research { --cat-text: var(--dti-cat-research-text-dark); }
    body[data-ds-dark-theme] .dti-cat-monitor  { --cat-text: var(--dti-cat-monitor-text-dark); }
    body[data-ds-dark-theme] .dti-cat-newspaper { --cat-text: var(--dti-cat-newspaper-text-dark); }
    body[data-ds-dark-theme] .dti-cat-pictorial   { --cat-text: var(--dti-cat-pictorial-text-dark); }
    @media (prefers-color-scheme: dark) {
      .dti-cat-daily    { --cat-text: var(--dti-cat-daily-text-dark); }
      .dti-cat-weekly   { --cat-text: var(--dti-cat-weekly-text-dark); }
      .dti-cat-monthly  { --cat-text: var(--dti-cat-monthly-text-dark); }
      .dti-cat-research { --cat-text: var(--dti-cat-research-text-dark); }
      .dti-cat-monitor  { --cat-text: var(--dti-cat-monitor-text-dark); }
      .dti-cat-newspaper { --cat-text: var(--dti-cat-newspaper-text-dark); }
      .dti-cat-pictorial   { --cat-text: var(--dti-cat-pictorial-text-dark); }
    }
    .dti-brief-kind { font-size: 13px; font-weight: 600; color: var(--dti-text); white-space: nowrap; }
    .dti-brief-top .dti-cat { font-size: 11.5px; height: 18px; }
    .dti-brief-spacer { flex: 1 1 auto; min-width: 0; }
    .dti-brief-time { font-size: 12px; color: var(--dti-caption); white-space: nowrap;
      font-variant-numeric: tabular-nums; }
    .dti-brief-open { display: grid; place-items: center; flex: none;
      width: 24px; height: 24px; border-radius: 7px; font-size: 14px;
      color: var(--dti-text-dim); border: 0.5px solid var(--dti-line-soft);
      background: var(--dti-surface); }
    .dti-brief-title { font-size: 16px; font-weight: 650; line-height: 22px;
      color: var(--dti-text); overflow: hidden; text-overflow: ellipsis;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
    .dti-brief-summary { font-size: 13.5px; line-height: 20px; color: var(--dti-text-dim);
      overflow: hidden; text-overflow: ellipsis; display: -webkit-box;
      -webkit-line-clamp: 6; -webkit-box-orient: vertical; }
    @media (max-width: 640px) {
      .dti-brief-card { padding: 10px 12px 12px; }
      .dti-brief-title { font-size: 15px; }
    }
    /* A five-column task row cannot fit a phone: drop the time and status
       columns, keeping the pick box, the title and the actions. */
    @media (max-width: 760px) {
      /* A fixed 96px label leaves no room for the value on a phone. */
      .dti-kv { flex-direction: column; gap: 2px; }
      .dti-k { width: auto; }
      .dti-task-row { grid-template-columns: 24px 38px minmax(0, 1fr) auto; gap: 10px; }
      .dti-task-sched, .dti-task-next { display: none; }
      .dti-table-head { grid-template-columns: 24px 38px minmax(0, 1fr) auto; }
      .dti-table-head > span:nth-child(4), .dti-table-head > span:nth-child(5) { display: none; }
    }
    /* Stats are panels, so they share the panel family's rule, radius and
       padding; only the type scale differs. */
    .dti-stat { display: flex; flex-direction: column; gap: 2px; min-height: 66px;
      padding: 12px 14px;
      border: 0.5px solid var(--dti-line-soft); border-radius: var(--dti-radius-panel);
      background: var(--dti-card); transition: border-color .15s, background .15s, transform .15s; }
    .dti-stat-btn { padding: 0; text-align: left; font: inherit; cursor: pointer;
      display: block; width: 100%; background: transparent; border: 0; }
    .dti-stat-btn:hover .dti-stat { border-color: var(--dti-line); background: var(--dti-hover); transform: translateY(-1px); }
    .dti-stat-btn:focus-visible .dti-stat { outline: 2px solid var(--dti-focus); outline-offset: 2px; }
    .dti-stat-label { display: flex; align-items: center; gap: 4px;
      font-size: 11.5px; line-height: 17px; color: var(--dti-caption); }
    .dti-stat-value { font-size: 23px; font-weight: 600; line-height: 28px;
      color: var(--dti-text); font-variant-numeric: tabular-nums; }
    .dti-stat-err { color: var(--dti-err); }
    .dti-stat-ok { color: var(--dti-ok); }
    /* Three overview cards use a smaller headline so the value fits. */
    .dti-stat-value-sm { font-size: 17px; line-height: 22px; }
    .dti-stat-hint { margin-top: 1px; font-size: 11px; color: var(--dti-text-mute);
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    /* A small category chip: the label alone did not separate a daily report
       from a monitor task when scanning the list. */
    .dti-cat { display: inline-flex; align-items: center; height: 17px; padding: 0 6px;
      border-radius: 999px; font-size: 10.5px; font-weight: 500;
      background: color-mix(in srgb, var(--cat-text, var(--dti-cat-daily-text)) 12%, var(--dti-card));
      color: var(--cat-text, var(--dti-cat-daily-text)); }
    .dti-task-row { display: grid; grid-template-columns: 24px 38px minmax(0,1.8fr) 168px 150px 120px;
      align-items: center; gap: 14px; padding: 11px 16px; min-height: 0;
      position: relative;
      border-top: 0.5px solid var(--dti-line-soft);
      background: var(--dti-card); transition: background .15s; }
    /* The table header already rules the top of the list, so the first row drops
       its top divider instead of doubling the line (CapGen .capital-automation-trow). */
    .dti-table-head + .dti-task-row { border-top: 0; }
    /* Lift the whole row on hover or keyboard focus. */
    .dti-task-row:hover, .dti-task-row:focus-within { z-index: 5; }
    .dti-task-iconcell { display: flex; align-items: center; justify-content: center; }
    .dti-task-titleblock { display: flex; flex-direction: column; gap: 3px; min-width: 0; cursor: pointer; }
    .dti-task-namerow { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }
    .dti-task-namerow .dti-card-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
    .dti-tag { display: inline-flex; align-items: center; height: 17px; padding: 0 6px; border-radius: 6px;
      font-size: 10.5px; color: var(--dti-text-mute); background: var(--dti-surface-alt); border: 0.5px solid var(--dti-line-soft); }
    .dti-task-desc { font-size: 12px; line-height: 17px; color: var(--dti-text-dim);
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dti-task-sched, .dti-task-next { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .dti-task-sched-trigger, .dti-task-next-at { font-size: 12px; color: var(--dti-text);
      font-variant-numeric: tabular-nums; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dti-task-sched-zone, .dti-task-next-rel { font-size: 11px; color: var(--dti-caption); }
    .dti-task-statuscell { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .dti-row-gap { display: flex; align-items: center; gap: 8px; flex: none; }
    .dti-detail { display: flex; flex-direction: column; gap: 12px; }
    .dti-detail-head { display: flex; flex-direction: column; gap: 4px; }
    /* Identity block: an icon tile anchors the header the way the reference page
       does; without it the detail view opened on a bare line of text. */
    .dti-detail-identity { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
    .dti-detail-heading { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
    .dti-detail-namerow { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .dti-detail-sub { font-size: 12px; line-height: 18px; color: var(--dti-text-dim);
      overflow: hidden; text-overflow: ellipsis; display: -webkit-box;
      -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
    .dti-detail-title { font-size: 16px; font-weight: 600; color: var(--dti-text); margin: 0; }
    .dti-detail-pane { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px;
      border: 0.5px solid var(--dti-line-soft); border-radius: var(--dti-radius-panel);
      background: var(--dti-card); }
    .dti-kv { display: flex; gap: 12px; align-items: flex-start; padding: 8px 0;
      border-bottom: 0.5px solid var(--dti-border); }
    .dti-k { font-size: 12px; color: var(--dti-text-mute); width: 96px; flex: none; }
    .dti-v { font-size: 13px; color: var(--dti-text); word-break: break-word; }
    .dti-tasks-page { display: flex; flex-direction: column; gap: 18px; }
    /* Search pill mirrors CapGen: icon + transparent input, blue border on focus. */
    .dti-task-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; }
    .dti-search { display: inline-flex; align-items: center; gap: 6px; box-sizing: border-box; height: 30px; padding: 0 9px;
      border: 0.5px solid var(--dti-line-soft); border-radius: 999px; background: var(--dti-card); color: var(--dti-muted);
      margin-left: 0; }
    .dti-search:focus-within { border-color: var(--dti-brand); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dti-brand) 20%, transparent); }
    .dti-search svg { flex: none; color: var(--dti-muted); }
    .dti-search input { width: 140px; min-width: 0; padding: 0; border: 0; outline: 0; background: transparent; color: var(--dti-text); font: inherit; font-size: 12px; }
    .dti-search input::placeholder { color: var(--dti-caption); }
    /* Type filter: a CapGen-style pill dropdown sitting just before the search. */
    .dti-type-filter-wrap { position: relative; display: inline-flex; align-items: center; margin-left: auto; }
    .dti-type-filter { appearance: none; -webkit-appearance: none; height: 30px; padding: 0 28px 0 12px;
      border: 0.5px solid var(--dti-line-soft); border-radius: 999px; background: var(--dti-card); color: var(--dti-text);
      font: inherit; font-size: 12px; cursor: pointer; }
    .dti-type-filter:hover { border-color: var(--dti-line); }
    .dti-type-filter:focus-visible { outline: 2px solid color-mix(in srgb, var(--dti-brand) 22%, transparent); outline-offset: 0; border-color: var(--dti-brand); }
    .dti-type-filter-chev { position: absolute; right: 10px; pointer-events: none; color: var(--dti-muted); }
    .dti-filter-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
    /* Same chip language as the runs page filter (.dti-run-filter): a transparent
       pill that tints on hover and reads as a filled accent when active. */
    .dti-filter { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 28px; padding: 0 10px;
      border: 0; border-radius: 999px; background: transparent; color: var(--dti-text-mute); font: inherit;
      font-size: 12px; line-height: 28px; cursor: pointer; transition: background .15s, color .15s, box-shadow .15s; }
    .dti-filter:hover { background: var(--dti-hover); color: var(--dti-text); }
    .dti-filter-on, .dti-filter[aria-pressed="true"] { background: color-mix(in srgb, var(--dti-business) 11%, var(--dti-card));
      box-shadow: inset 0 0 0 .5px color-mix(in srgb, var(--dti-business) 28%, transparent); color: var(--dti-business); font-weight: 600; }
    .dti-board-filter { margin: 0; }
    /* Pinned to the right end of the board filter row. */
    .dti-force-refresh { margin-left: auto; }
    .dti-rail-switch { display: inline-flex; align-items: center; gap: 6px; }
    .dti-board-head { display: flex; flex-direction: column; gap: 14px; }
    .dti-runs-page { display: flex; flex-direction: column; gap: 14px; }
    /* CapGen draws runs as one continuous list: a rule between rows, not a
       stack of separate cards, so a long history reads as a timeline. */
    /* Must outrank the base .dti-card rule; otherwise its align-items:center
       collapses the detail panel into a narrow centered column. */
    .dti-card.dti-run-row { display: flex; flex-direction: column; align-items: stretch;
      justify-content: flex-start; gap: 0; width: 100%; padding: 0;
      border-bottom: 0.5px solid var(--dti-line); transition: background .15s; }
    .dti-card.dti-run-row:last-child { border-bottom: 0; }
    .dti-card.dti-run-row:hover { background: var(--dti-hover); }
    /* Runs page header: title + hint, with the status filter as counted chips. */
    .dti-runs-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px 16px; flex-wrap: wrap; }
    .dti-runs-headtext { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .dti-runs-title { font-size: 14px; font-weight: 600; color: var(--dti-text); margin: 0; }
    .dti-runs-hint { font-size: 11.5px; color: var(--dti-caption); }
    .dti-run-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
    .dti-run-filter { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 28px; padding: 0 10px; border: 0; border-radius: 999px; background: transparent; color: var(--dti-text-mute); font: inherit; font-size: 12px; line-height: 28px; cursor: pointer; transition: background .15s, color .15s, box-shadow .15s; }
    .dti-run-filter:hover { background: var(--dti-hover); color: var(--dti-text); }
    .dti-run-filter[aria-pressed="true"] { background: color-mix(in srgb, var(--dti-business) 11%, var(--dti-card)); box-shadow: inset 0 0 0 .5px color-mix(in srgb, var(--dti-business) 28%, transparent); color: var(--dti-business); font-weight: 600; }
    .dti-run-filter:focus-visible { outline: 2px solid var(--dti-focus); outline-offset: 1px; }
    .dti-run-filtercount { display: inline-flex; align-items: center; justify-content: center; min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px; background: color-mix(in srgb, currentColor 13%, transparent); font-size: 10.5px; line-height: 17px; font-variant-numeric: tabular-nums; }
    .dti-run-filter[aria-pressed="true"] .dti-run-filtercount { background: var(--dti-business); color: var(--dti-surface); }
    .dti-run-summary { display: grid; grid-template-columns: minmax(0,1fr) auto;
      align-items: center; gap: 14px; padding: 12px 14px; cursor: pointer; }
    .dti-run-main { display: flex; flex-direction: column; gap: 4px; min-width: 0; width: 100%; }
    .dti-run-titleline { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }
    .dti-run-metaline { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; margin-top: 2px; }
    .dti-run-meta { font-size: 11px; line-height: 17px; color: var(--dti-caption); font-variant-numeric: tabular-nums; }
    .dti-run-headactions { display: flex; align-items: center; gap: 8px; flex: none; justify-self: end; }
    .dti-run-status { display: inline-flex; align-items: center; gap: 5px;
      font-size: 11.5px; font-weight: 500; line-height: 18px; color: var(--dti-text-dim); }
    .dti-run-status[data-status="succeeded"] { color: var(--dti-ok); }
    .dti-run-status[data-status="failed"], .dti-run-status[data-status="timed_out"], .dti-run-status[data-status="canceled"], .dti-run-status[data-status="blocked_requires_user"], .dti-run-status[data-status="unknown_after_restart"] { color: var(--dti-err); }
    .dti-run-status[data-status="queued"], .dti-run-status[data-status="starting"], .dti-run-status[data-status="running"] { color: var(--dti-business); }
    .dti-run-statusdot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; flex: none; }
    /* Same pill as the board rail's 「已补跑」 (.dti-health-recovered). */
    .dti-run-resumed { flex: none; white-space: nowrap; padding: 0 6px;
      border: 0.5px solid var(--dti-border); border-radius: 999px;
      font-size: 11px; color: var(--dti-text-mute); }
    .dti-run-errorbadge { box-sizing: border-box; display: inline-flex; align-items: center; gap: 4px; height: 20px; padding: 0 8px; border: 0.5px solid color-mix(in srgb, currentColor 38%, var(--dti-line-soft)); border-radius: 999px; background: color-mix(in srgb, currentColor 8%, var(--dti-card)); color: var(--dti-warn); font: inherit; font-size: 11px; font-weight: 500; line-height: 18px; white-space: nowrap; cursor: pointer; }
    .dti-run-errorbadge:hover { background: color-mix(in srgb, currentColor 14%, var(--dti-card)); }
    .dti-run-errorbadge[data-tone="error"] { color: var(--dti-err); }
    .dti-run-errorchev { font-size: 9px; }
    .dti-run-errors { display: flex; flex-direction: column; gap: 8px; margin: 0 14px 12px; padding: 9px 11px; border: 0.5px solid var(--dti-line-soft); border-radius: 10px; background: var(--dti-surface-alt); max-height: 420px; overflow: auto; }
    .dti-run-error { display: grid; grid-template-columns: 6px minmax(0,1fr) auto; align-items: start; gap: 8px; color: var(--dti-text-dim); font-size: 11.5px; line-height: 17px; }
    .dti-run-errordot { width: 6px; height: 6px; margin-top: 5px; border-radius: 50%; background: var(--dti-warn); flex: none; }
    .dti-run-error[data-severity="error"] .dti-run-errordot { background: var(--dti-err); }
    .dti-run-errorbody { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .dti-run-errorhead { display: flex; flex-wrap: nowrap; align-items: center; gap: 6px; min-width: 0; }
    .dti-run-errortool { flex: none; color: var(--dti-text); font-size: 11px; font-weight: 600; font-family: ui-monospace, SFMono-Regular, monospace; }
    .dti-run-errorcall { flex: 1 1 auto; min-width: 0; color: var(--dti-caption); font-size: 10.5px; font-family: ui-monospace, SFMono-Regular, monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
    .dti-run-errorline { display: flex; align-items: baseline; gap: 4px; min-width: 0; }
    .dti-run-errormessage { min-width: 0; flex: 1 1 auto; overflow-wrap: anywhere; white-space: pre-wrap; }
    .dti-run-errormessage.dti-clamped { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; cursor: pointer; }
    .dti-run-errorcode { max-width: 200px; overflow: hidden; color: var(--dti-caption); font-size: 10.5px; line-height: 16px; text-overflow: ellipsis; white-space: nowrap; font-family: ui-monospace, SFMono-Regular, monospace; }
    .dti-run-roles { margin: 0 14px 12px; padding: 9px 12px 10px; border: 0.5px solid var(--dti-line-soft); border-radius: 10px; background: var(--dti-surface-alt); }
    .dti-role-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 6px; }
    .dti-role-head b { font-size: 12.5px; color: var(--dti-text); }
    .dti-role-head span { font-size: 10.5px; color: var(--dti-caption); }
    .dti-role-table { width: 100%; border-collapse: collapse; font-size: 11px; font-variant-numeric: tabular-nums; }
    .dti-role-table th { text-align: right; font-weight: 500; color: var(--dti-caption); font-size: 10px; padding: 0 0 5px; border-bottom: 0.5px solid var(--dti-line-soft); white-space: nowrap; }
    .dti-role-table th:first-child { text-align: left; }
    .dti-role-table td { padding: 4px 0; border-bottom: 0.5px solid var(--dti-line-soft); text-align: right; color: var(--dti-text-dim); white-space: nowrap; line-height: 15px; }
    .dti-role-table tr:last-child td { border-bottom: 0; }
    .dti-role-table td:first-child { text-align: left; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; color: var(--dti-text); }
    .dti-role-ratio { display: inline-flex; align-items: center; gap: 5px; }
    .dti-role-ratio-bar { width: 48px; height: 4px; border-radius: 2px; background: var(--dti-line-soft); overflow: hidden; display: inline-block; }
    .dti-role-ratio-bar i { display: block; height: 100%; border-radius: 2px; background: var(--dti-business); }
    .dti-role-ratio-bar i[data-tone="warn"] { background: var(--dti-warn); }
    .dti-role-ratio-bar i[data-tone="hot"] { background: var(--dti-err); }
    .dti-role-ratio b { font-weight: 600; font-size: 10px; color: var(--dti-caption); min-width: 30px; text-align: right; }
    .dti-role-cost { color: var(--dti-text); }
    .dti-role-cost[data-hottest="true"] { color: var(--dti-err); font-weight: 600; }
    .dti-role-total { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-top: 6px; padding-top: 6px; border-top: 0.5px dashed var(--dti-line); font-size: 11px; color: var(--dti-text-dim); }
    .dti-role-total b { color: var(--dti-text); font-size: 12.5px; }
    .dti-role-total .dti-role-total-note { font-size: 10.5px; color: var(--dti-caption); }
    .dti-role-timeline { margin-top: 8px; padding-top: 8px; border-top: 0.5px dashed var(--dti-line); }
    .dti-role-timeline-head { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-size: 10.5px; color: var(--dti-caption); margin-bottom: 6px; }
    .dti-role-timeline-head b { font-size: 11px; color: var(--dti-text-dim); }
    .dti-role-tl-row { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 8px; align-items: center; margin-bottom: 3px; }
    .dti-role-tl-name { font: 10px ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--dti-caption); text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dti-role-tl-track { position: relative; height: 10px; border-radius: 3px; background: color-mix(in srgb, var(--dti-line-soft) 70%, transparent); overflow: hidden; }
    .dti-role-tl-bar { position: absolute; top: 0; height: 10px; border-radius: 3px; background: color-mix(in srgb, var(--dti-business) 45%, transparent); min-width: 2px; }
    .dti-role-tl-bar[data-hot="true"] { background: color-mix(in srgb, var(--dti-warn) 62%, transparent); }
    .dti-role-tl-axis { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 8px; margin-top: 4px; font-size: 9.5px; color: var(--dti-caption); }
    .dti-role-tl-ticks { display: flex; justify-content: space-between; }
    .dti-run-costtoggle { display: inline-flex; align-items: center; gap: 3px; padding: 0; border: 0; background: none; font-family: inherit; font-size: 11px; line-height: 17px; font-variant-numeric: tabular-nums; cursor: pointer; }
    .dti-run-costtoggle:hover { color: var(--dti-text); }
    .dti-run-costtoggle .dti-role-chev { font-size: 9px; color: var(--dti-caption); display: inline-block; transition: transform .15s; }
    .dti-run-costtoggle[aria-expanded="true"] { color: var(--dti-text); }
    .dti-run-costtoggle[aria-expanded="true"] .dti-role-chev { transform: rotate(180deg); }
    @media (max-width: 720px) {
      .dti-role-opt { display: none; }
      .dti-role-tl-row, .dti-role-tl-axis { grid-template-columns: 72px minmax(0, 1fr); }
      .dti-role-tl-name { font-size: 9.5px; }
    }
    /* Button language, taken from CapGen's .capital-automation-btn and applied
       through the host Button: one pill shape for every size, a secondary label
       at rest, an accent or danger fill for the loud ones. The host still owns
       height, padding, focus and semantics; dti-btn is the hook this sheet
       paints, which is why it survives as a class. */
    /* No .dti-btn base rule on purpose: the host keeps height, padding and
       border-box, and the guard test in tasks-page keeps a local base rule out.
       Only the paint and the pill radius land on the three variants below. */
    .dti-root .dti-btn:disabled { opacity: .42; cursor: not-allowed; }
    /* The quiet variant: a transparent pill with a hairline, labelled in the
       secondary tone. The host's outline variant paints a near-black label,
       which reads as loud as the primary action beside it. */
    .dti-root .dti-btn:not(.dti-btn-primary):not(.dti-btn-danger) {
      border: .5px solid var(--dti-line-soft);
      border-radius: 999px;
      background: transparent;
      color: var(--dti-text-dim);
    }
    .dti-root .dti-btn:not(.dti-btn-primary):not(.dti-btn-danger):hover:not(:disabled) {
      background: var(--dti-hover);
      border-color: var(--dti-line);
      color: var(--dti-text);
    }
    /* Danger is a fill, not a red label: CapGen draws destructive actions as a
       solid block so a mis-click reads before it lands. */
    .dti-root .dti-btn.dti-btn-danger {
      border-radius: 999px;
      border-color: transparent;
      background: var(--dti-err);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, .16), 0 1px 2px rgba(0, 0, 0, .16);
      color: var(--dti-surface);
    }
    .dti-root .dti-btn.dti-btn-danger:hover:not(:disabled) {
      background: var(--dti-err);
      color: var(--dti-surface);
      filter: brightness(1.08);
    }
    .dti-root .dti-btn.dti-btn-danger:active:not(:disabled) { filter: brightness(.96); }
    /* Modelled on CapGen's primary button
       (.capital-automation-btn[data-variant="primary"]): a solid accent fill,
       the page base colour as its label, and a lifted top edge plus a soft drop
       shadow. Hover brightens the fill instead of swapping the colour, so the
       accent stays the same hue across states. The runs filter's active count
       badge uses the same fill, which is where this page's accent block comes
       from. The host still owns size, radius, focus and semantics; only the
       paint moves here, which is why dti-btn-primary survives as a class. The
       doubled class outranks the host's own primary and primary:hover rules, so
       a hover cannot fall back to the near-black fill. */
    .dti-root .dti-btn.dti-btn-primary {
      border-radius: 999px;
      background: var(--dti-business);
      border-color: transparent;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, .16), 0 1px 2px rgba(0, 0, 0, .16);
      color: var(--dti-surface);
    }
    .dti-root .dti-btn.dti-btn-primary:hover:not(:disabled) {
      background: var(--dti-business);
      color: var(--dti-surface);
      filter: brightness(1.08);
    }
    .dti-root .dti-btn.dti-btn-primary:active:not(:disabled) { filter: brightness(.96); }
    .dti-root .dti-btn.dti-btn-primary:disabled { opacity: .42; }
    /* The live strip: one soft panel, one row per running task. The tint is a
       wash of the accent rather than a warning border — a run in progress is a
       normal state, not a problem to flag. */
    .dti-running-list { display: flex; flex-direction: column; gap: 10px; margin-bottom: 10px;
      padding: 12px 14px; border: 0.5px solid color-mix(in srgb, var(--dti-business) 30%, var(--dti-line-soft));
      border-radius: 14px; background: color-mix(in srgb, var(--dti-business) 7%, var(--dti-card)); }
    .dti-running-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px;
      width: 100%; min-width: 0; }
    .dti-running-live { display: inline-flex; align-items: center; gap: 6px; flex: none;
      color: var(--dti-business); font-size: 12px; line-height: 16px; }
    .dti-live-dot { width: 7px; height: 7px; border-radius: 50%; flex: none;
      background: currentColor; animation: dti-pulse 1.6s ease-in-out infinite; }
    .dti-running-title { min-width: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis;
      white-space: nowrap; padding: 0; border: 0; background: transparent; color: var(--dti-text);
      font: inherit; font-size: 13px; font-weight: 500; text-align: left; cursor: pointer; }
    .dti-running-title:hover { color: var(--dti-business); }
    .dti-running-title:focus-visible { outline: 2px solid var(--dti-business); outline-offset: 2px; border-radius: 4px; }
    /* The shared strip: the board mounts it above the reports, so it carries
       its own label and spacing; the list itself keeps the panel look. */
    .dti-running-panel { display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px; }
    .dti-running-panel .dti-running-list { margin-bottom: 0; }
    /* The live strip is page-level (every tab, like the error banner). It owns
       no bottom margin; when a banner sits directly above it, the pair reads
       tighter than the shell's 18px rhythm. Without a banner it keeps the
       normal gap. */
    .dti-live-strip .dti-running-panel { margin-bottom: 0; }
    .dti-banner + .dti-live-strip { margin-top: -8px; }
    .dti-running-title-static { cursor: default; }
    .dti-running-title-static:hover { color: var(--dti-text); }
    .dti-running-meta { color: var(--dti-caption); font-size: 12px; white-space: nowrap; }
    .dti-running-actions { display: flex; flex: none; align-items: center; gap: 8px; margin-left: auto; }
    @media (prefers-reduced-motion: reduce) { .dti-live-dot { animation: none; } }
    @keyframes dti-pulse { 0%, 100% { opacity: 1 } 50% { opacity: 0.25 } }
    .dti-modal-backdrop { position: absolute; inset: 0; background: rgba(0,0,0,0.35);
      display: flex; align-items: center; justify-content: center; z-index: 60; padding: 24px; }
    .dti-modal { background: var(--dti-card); border-radius: var(--dti-radius-panel); padding: 20px;
      width: min(560px, 100%); max-height: 86vh; overflow: auto;
      display: flex; flex-direction: column; gap: 12px;
      border: 0.5px solid var(--dti-border); }
    .dti-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    /* The create dialog carries the config page's two-column form, so it takes
       the width that gives its side column the same 446px the config page has;
       a narrower dialog clips long workspace titles inside the select. */
    .dti-modal-new { width: min(940px, 100%); }
    .dti-modal-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 4px; }
    .dti-skeleton { display: flex; flex-direction: column; gap: 10px; padding: 12px 0; }
    .dti-skeleton-row { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px;
      border: 0.5px solid var(--dti-line-soft); border-radius: var(--dti-radius-card);
      background: var(--dti-card); }
    /* Same rule as the page skeletons: the placeholder needs a colour that is
       not the card background, or it reads as an empty panel. */
    .dti-skeleton-bar { height: 10px; border-radius: 4px;
      background: var(--dsw-alias-bg-skeleton, rgba(127, 127, 127, 0.16));
      animation: dti-shimmer 1.5s ease-in-out infinite; }
    .dti-skeleton-lg { width: 42%; }
    .dti-skeleton-sm { width: 68%; height: 8px; }
    @keyframes dti-shimmer { 0%, 100% { opacity: 0.55 } 50% { opacity: 1 } }
  `;

  /**
   * Panels and the surfaces built on them: skeletons painted before the first
   * fetch, the newspaper front page, the rail, health grid, heatmap, menus,
   * forms, the trigger card and the empty state.
   */
  const CSS_PANELS = `
    /* Page skeletons: full-layout placeholders painted synchronously, before the
       first fetch resolves. Geometry is borrowed from the real classes (a
       placeholder row carries .dti-task-row or .dti-brief-card); only the paint
       lives here.
       The colour is the host's skeleton token on purpose: --dti-surface-alt
       equals the card background on both themes, so the old flat blocks read as
       a blank white panel instead of "content is coming". */
    .dti-skel { display: flex; flex-direction: column; gap: 14px; padding: 6px 0;
      --dti-skel-bg: var(--dsw-alias-bg-skeleton, rgba(127, 127, 127, 0.16)); }
    .dti-skel-block { flex: none; max-width: 100%; height: 10px; border-radius: 4px;
      background: var(--dti-skel-bg); animation: dti-breathe 1.8s ease-in-out infinite; }
    /* One polite status for the whole page; the blocks are decorative and carry
       aria-hidden, so this label is the only thing assistive tech reads. */
    .dti-skel-label { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
    @keyframes dti-breathe { 0%, 100% { opacity: 1 } 50% { opacity: .45 } }
    /* A placeholder row keeps the real row's grid and height, and drops the
       affordances that would invite a click on nothing. */
    /* A placeholder row can reuse a class written for a <button>, whose UA
       default is border-box; a <div> is content-box and would overhang its
       column. */
    .dti-skel-row { box-sizing: border-box; cursor: default; pointer-events: none; }
    .dti-skel-row:hover, .dti-skel-row:focus-within { background: transparent; transform: none; }
    /* The report frame's own height, so replacing the placeholder never jumps.
       border-box, or the padding would push the placeholder 44px past the frame
       it stands in for. */
    .dti-skel-frame { display: flex; flex-direction: column; gap: 12px; padding: 22px 26px;
      box-sizing: border-box; border: 0.5px solid var(--dti-line-soft);
      border-radius: var(--dti-radius-card); background: var(--dti-card);
      /* Same height as the report frame it stands in for, so the page does not
         collapse to a short stub while the document loads. */
      min-height: calc(100vh - 150px);
      /* The column count is measured against this frame, not the window. */
      container-type: inline-size;
      container-name: dti-skel; }
    /* Newspaper front page, mirroring the rendered report: a centred masthead
       over the double rule, then flowing columns. The column count follows the
       same 300px minimum the report uses, so the placeholder and the document
       wrap at the same width. */
    .dti-skel-masthead { display: flex; flex-direction: column; align-items: center; gap: 10px;
      padding-bottom: 14px; border-bottom: 5px double var(--dti-line-soft); flex: none; }
    .dti-skel-title { border-radius: 6px; }
    /* The columns take the remaining height and spread their stories over it,
       which is what a full page of prose looks like before it arrives.
       The track count copies the report's own rule (columns: 3 300px plus a
       26px gap): three tracks need 952px of frame and two need 626px, so the
       report never paints three columns in a frame narrower than 952px. The
       breakpoints are container queries on the frame, because a viewport width
       is not the content width — a 1040px window leaves a 992px frame, which
       the report fills with three columns, and a viewport query would get the
       count wrong here. */
    .dti-skel-columns { display: grid; gap: 0 26px; flex: 1 1 auto; align-content: start;
      grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .dti-skel-column { display: flex; flex-direction: column; gap: 10px; padding: 0 12px;
      border-left: 1px solid var(--dti-line-soft); }
    .dti-skel-column:first-child { border-left: 0; padding-left: 0; }
    /* Only as many placeholders as the width can hold; the extra ones stay out
       of the flow instead of wrapping onto a second row. Three is the base so a
       browser without container queries still paints the common case. */
    @container dti-skel (max-width: 951px) {
      .dti-skel-columns { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .dti-skel-column:nth-child(n+3) { display: none; }
    }
    @container dti-skel (max-width: 625px) {
      .dti-skel-columns { grid-template-columns: minmax(0, 1fr); }
      .dti-skel-column:nth-child(n+2) { display: none; }
    }
    /* The report itself collapses to one column below 760px (its own media
       query), so the placeholder must do the same at the same viewport width.
       Scoped to the frame as a descendant so it outranks the container rules
       above: a container query and a media query have equal specificity, and
       leaving it to source order made this rule lose. */
    @media (max-width: 760px) {
      .dti-skel-frame .dti-skel-columns { grid-template-columns: minmax(0, 1fr); }
      .dti-skel-frame .dti-skel-column:nth-child(n+2) { display: none; }
    }
    /* The column heading carries the report's own rule under it. */
    .dti-skel-coltitle { margin-bottom: 4px; padding-bottom: 6px;
      border-bottom: 2px solid var(--dti-line-soft); }
    .dti-skel-story { display: flex; flex-direction: column; gap: 7px; padding-bottom: 10px;
      border-bottom: 1px solid var(--dti-line-soft); }
    .dti-skel-story:last-child { border-bottom: 0; padding-bottom: 0; }
    /* Keep the last story of a column from being clipped on a short viewport:
       the column scrolls its own placeholder rather than the whole frame. */
    @media (max-height: 760px) {
      .dti-skel-columns { overflow: hidden; }
    }
    .dti-state-with-error { display: flex; flex-direction: column; gap: 12px; }
    /* Motion preference is global: every placeholder stops breathing, including
       blocks a later layout adds, so nothing shimmers after the user asks it not to. */
    @media (prefers-reduced-motion: reduce) {
      .dti-skel-block, .dti-skeleton-bar, .dti-live-dot { animation: none !important; }
    }
    .dti-health { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; position: relative;
      border: 0.5px solid var(--dti-line-soft); border-radius: var(--dti-radius-panel);
      background: var(--dti-card); }
    .dti-health-inrail { padding: 0; border: 0; background: transparent; }
    .dti-health-window { font-size: 12px; color: var(--dti-text-mute); }
    /* CapGen's health grid: label column plus a value that wraps on its own. */
    .dti-health-grid { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 10px; align-items: baseline; }
    .dti-health-key { font-size: 12px; color: var(--dti-text-mute); }
    .dti-health-val { font-size: 12.5px; color: var(--dti-text); }
    /* Three blocks (runs / issues / next runs) split by a hairline. */
    .dti-health-section { display: flex; flex-direction: column; gap: 4px; }
    .dti-health-section + .dti-health-section { padding-top: 8px; border-top: 0.5px solid var(--dti-border); }
    .dti-health-title { font-size: 12px; color: var(--dti-text-mute); }
    .dti-health-link { cursor: pointer; border-radius: 4px; }
    .dti-health-link:hover { text-decoration: underline; }
    .dti-health-link:focus-visible { outline: 2px solid var(--dti-brand); outline-offset: 2px; }
    .dti-health-bad { color: var(--dti-err); }
    .dti-health-row { display: flex; align-items: center; gap: 8px; font-size: 12.5px; padding: 3px 0; }
    .dti-health-name { flex: 1 1 auto; min-width: 0; color: var(--dti-text);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dti-health-issue { cursor: pointer; border-radius: 6px; }
    .dti-health-issue:hover, .dti-health-issue:focus-visible { background: var(--dti-surface-alt); outline: none; }
    .dti-health-dot { width: 6px; height: 6px; border-radius: 50%; flex: none; background: var(--dti-text-mute); }
    .dti-health-dot[data-tone="bad"] { background: var(--dti-err); }
    .dti-health-dot[data-tone="warn"] { background: var(--dti-warn); }
    .dti-health-status { flex: none; white-space: nowrap; font-size: 11px; color: var(--dti-text-mute); }
    .dti-health-status[data-tone="bad"] { color: var(--dti-err); }
    .dti-health-status[data-tone="warn"] { color: var(--dti-warn); }
    .dti-health-recovered { flex: none; white-space: nowrap; padding: 0 6px;
      border: 0.5px solid var(--dti-border); border-radius: 999px;
      font-size: 11px; color: var(--dti-text-mute); }
    .dti-health-empty { padding: 2px 0; font-size: 12px; color: var(--dti-text-mute); }
    /* The trailing meta (a date) sits flush right so the rail lists line up on
       one column instead of trailing the title. */
    .dti-health-row .dti-card-meta { flex: none; margin-left: auto; text-align: right; }
    .dti-pager { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0; }
    .dti-reports-page { display: flex; flex-direction: column; gap: 12px; }
    .dti-split { display: grid; grid-template-columns: minmax(0,1fr) minmax(280px, 320px); gap: 20px; align-items: start; }
    .dti-split[data-rail="closed"] { grid-template-columns: minmax(0,1fr); }
    .dti-split-main { min-width: 0; }
    /* The rail stacks panels; the heatmap and the health block sit side by side
       in one column, so the rail needs its own vertical rhythm. */
    .dti-split-rail { display: flex; flex-direction: column; gap: 12px; min-width: 0;
      position: sticky; top: 12px; }
    .dti-split-rail[hidden] { display: none; }
    /* CapGen's boardrail: a transparent column of panel cards, no outer box. */
    .dti-rail { display: flex; flex-direction: column; gap: 12px; position: sticky; top: 12px; }
    /* Collapsible rail panel: chevron head, meta hint, action, hidden body. */
    .dti-railpanel { display: flex; flex-direction: column; padding: 12px 14px;
      border: 0.5px solid var(--dti-line-soft); border-radius: var(--dti-radius-panel);
      background: var(--dti-card); min-width: 0; }
    .dti-railpanel-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-bottom: 10px; }
    .dti-railpanel[data-collapsed="true"] .dti-railpanel-head { margin-bottom: 0; }
    .dti-railpanel-toggle { display: inline-flex; align-items: center; gap: 6px; margin: 0 auto 0 0; padding: 0;
      border: 0; background: transparent; color: inherit; font: inherit;
      font-size: 13px; font-weight: 600; text-align: left; cursor: pointer; }
    .dti-railpanel-toggle:hover { color: var(--dti-brand); }
    .dti-railpanel-toggle:focus-visible { outline: 2px solid var(--dti-brand); outline-offset: 3px; border-radius: 4px; }
    .dti-railpanel-chevron { flex: none; color: var(--dti-text-mute); transition: transform .15s; }
    .dti-railpanel-toggle[aria-expanded="false"] .dti-railpanel-chevron { transform: rotate(-90deg); }
    .dti-railpanel-body[hidden] { display: none; }
    @media (max-width: 900px) { .dti-split { grid-template-columns: minmax(0,1fr); } }
    .dti-menu-wrap { position: relative; }
    .dti-menu-btn { display: inline-grid; place-items: center; min-width: 26px; height: 24px;
      border: 0; border-radius: 6px; background: transparent; cursor: pointer;
      font-size: 15px; line-height: 1; color: var(--dti-text-mute); padding: 0 4px; transition: background .15s, color .15s; }
    .dti-menu-btn:hover, .dti-menu-btn[aria-expanded="true"] { background: var(--dti-hover); color: var(--dti-text); }
    /* The dropdown itself is the host Menu primitive (see tasks.js): it
       portals to the body and brings its own card, item rows, divider and
       danger styling, so no .dti-menu* rules are needed here — the old
       hand-built list's card/item/icon/divider/danger classes were removed
       with it. Portalling is also why the table can stop worrying about
       clipping: the panel is no longer a child of the scrolling row. */
    .dti-empty-actions { display: flex; align-items: center; gap: 12px; padding-top: 12px; }
    /* Table container mirrors CapGen's .capital-automation-table: one card with
       a single outer border, the header ruled by the soft line. */
    /* Menus fly out of the row; clipping the table cuts them off on the last rows. */
    .dti-table { overflow: visible; border: 0.5px solid var(--dti-line-soft);
      border-radius: var(--dti-radius-card); background: var(--dti-card); }
    .dti-th { border: 0; background: transparent; padding: 0; font: inherit;
      font-size: 11.5px; color: var(--dti-caption); cursor: pointer; text-align: left; }
    .dti-th:hover { color: var(--dti-text); }
    .dti-th-on { color: var(--dti-text); font-weight: 500; }
    .dti-th-on::after { content: ' ↓'; font-size: 10px; }
    /* These tracks must match .dti-task-row exactly: the header labels sit over
       the row cells, so a different ratio drifts every label off its column. */
    .dti-table-head { display: grid; grid-template-columns: 24px 38px minmax(0,1.8fr) 168px 150px 120px;
      align-items: center; gap: 14px; padding: 8px 16px; font-size: 11.5px; color: var(--dti-caption);
      border-bottom: 0.5px solid var(--dti-line-soft); }
    /* Page-level banner: a host-wide problem (storage down, load failed) has to
       surface once at the top, not only inside the block that noticed it. */
    .dti-banner { display: flex; align-items: center; gap: 8px; box-sizing: border-box;
      width: 100%; padding: 10px 13px; border: 0.5px solid var(--dti-line-soft);
      border-radius: var(--dti-radius-panel); background: var(--dti-card);
      color: var(--dti-text-dim); font-size: 12px; line-height: 19px; }
    .dti-banner-warn { border-color: color-mix(in srgb, var(--dti-warn) 38%, var(--dti-line-soft)); color: var(--dti-warn); }
    .dti-banner-err { border-color: color-mix(in srgb, var(--dti-err) 38%, var(--dti-line-soft)); color: var(--dti-err); }
    .dti-banner-text { flex: 1; min-width: 0; }
    .dti-banner-close { display: grid; place-items: center; flex: none; width: 20px; height: 20px; padding: 0;
      border: 0; border-radius: 6px; background: transparent; color: inherit; font-size: 15px; line-height: 1;
      cursor: pointer; opacity: .7; }
    .dti-banner-close:hover { opacity: 1; background: color-mix(in srgb, currentColor 12%, transparent); }
    .dti-pick { width: 14px; height: 14px; margin: 0; cursor: pointer; accent-color: var(--dti-business); }
    .dti-row-picked { background: var(--dti-hover); }
    .dti-bulk-bar { display: flex; align-items: center; gap: 8px; padding: 8px 12px;
      border: 0.5px solid var(--dti-business); border-radius: var(--dti-radius-card);
      background: color-mix(in srgb, var(--dti-business) 8%, transparent); }
    .dti-detail-titlerow { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .dti-action { display: inline-flex; align-items: center; gap: 8px; }
    .dti-action-error { font-size: 11.5px; color: var(--dti-err); }
    /* Field-level validation: the message sits under its own control, and the
       control takes a red ring so the eye lands on the right field. */
    .dti-field-error { font-size: 11.5px; line-height: 17px; color: var(--dti-err); }
    .dti-input[aria-invalid="true"], .dti-textarea[aria-invalid="true"] { border-color: var(--dti-err); }
    /* The form reads in two columns: what the task is on the left, when it runs
       on the right. One long column buried the trigger settings. */
    /* Rows, not columns: title/category, then the description across, then the
       order beside the right panel. Each row aligns on its own top edge. */
    .dti-form-grid { display: flex; flex-direction: column; gap: 14px; }
    /* The four schedule controls read as one band: category, cadence, clock, zone. */
    .dti-form-span { display: block; }
    /* Left is the instruction box, right the workspace/mode/trigger column.
       The right side carries three selects in a row, so it gets the wider
       track; the instruction keeps a 280px floor. */
    /* Left is the instruction box, right the workspace/mode/trigger column.
       1fr : 1.35fr put the left track at 42.55% of the free space; the formula
       below keeps that ratio and widens it by exactly 60px (20 + 40 on request). */
    .dti-form-split { display: grid;
      grid-template-columns: minmax(280px, calc((100% - 18px) * 0.4255 + 60px)) minmax(0, 1fr);
      gap: 18px; align-items: start; }
    .dti-form-side { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .dti-form-note { font-size: 11.5px; line-height: 17px; color: var(--dti-text-mute); margin-top: -6px; }
    .dti-form-actions { display: flex; align-items: center; gap: 10px;
      padding-top: 10px; margin-top: 4px; border-top: 0.5px solid var(--dti-line-soft); }
    .dti-form-section { display: flex; flex-direction: column; gap: 2px; padding-top: 6px;
      border-top: 0.5px solid var(--dti-line-soft); }
    .dti-form-card > .dti-field + .dti-field { padding-top: 10px; border-top: 0.5px solid var(--dti-line-soft); }
    .dti-form-card { display: flex; flex-direction: column; gap: 12px; padding: 12px 14px; flex: 1 1 auto;
      border: 0.5px solid var(--dti-line-soft); border-radius: var(--dti-radius-panel);
      background: var(--dti-surface-alt); }
    .dti-count { margin-left: auto; font-weight: 400; color: var(--dti-caption); }
    .dti-field-note { font-size: 11px; line-height: 16px; color: var(--dti-caption); }
    /* One row per notification: label left, switch right, like a settings list. */
    .dti-notify-row { display: flex; align-items: center; justify-content: space-between;
      gap: 12px; width: 100%; padding: 9px 0; border: 0; border-top: 0.5px solid var(--dti-line-soft);
      background: transparent; font: inherit; text-align: left; }
    .dti-notify-row:first-of-type { border-top: 0; }
    .dti-notify-label { font-size: 12.5px; color: var(--dti-text); }
    .dti-textarea-sm { min-height: 34px; padding-top: 7px; padding-bottom: 7px; }
    @media (max-width: 900px) { .dti-form-split { grid-template-columns: minmax(0,1fr); }
      .dti-run-summary { grid-template-columns: minmax(0,1fr); }
 }
    .dti-form { display: flex; flex-direction: column; gap: 14px; padding: 12px 14px;
      border: 0.5px solid var(--dti-line-soft); border-radius: var(--dti-radius-panel);
      background: var(--dti-card); }
    .dti-field { display: flex; flex-direction: column; gap: 6px; }
    .dti-field-label { display: flex; align-items: baseline; justify-content: space-between;
      gap: 6px; font-size: 12px; line-height: 18px; color: var(--dti-text-dim); font-weight: 500; }
    .dti-input, .dti-select, .dti-textarea { font-size: 13px; color: var(--dti-text);
      background: var(--dti-surface); border: 0.5px solid var(--dti-border);
      border-radius: 6px; font-family: inherit; box-sizing: border-box;
      transition: border-color .15s; }
    .dti-input, .dti-select { height: 30px; padding: 0 10px; }
    .dti-textarea { padding: 7px 10px; resize: vertical; line-height: 19px; }
    .dti-input:focus, .dti-select:focus, .dti-textarea:focus { outline: none; border-color: var(--dti-brand); }
    .dti-input:focus-visible, .dti-select:focus-visible, .dti-textarea:focus-visible { outline: 2px solid color-mix(in srgb, var(--dti-brand) 22%, transparent); outline-offset: 0; border-color: var(--dti-brand); }
    /* Task instruction editor: CapGen's promptbox — a rounded bordered shell
       around a borderless editor, with the focus ring on the shell. */
    .dti-promptbox { overflow: hidden; box-sizing: border-box; border: 0.5px solid var(--dti-line);
      border-radius: 16px; background: var(--dti-surface-sunken); transition: border-color .15s; }
    .dti-promptbox:hover { border-color: var(--dti-text-mute); }
    .dti-promptbox:focus-within { border-color: var(--dti-brand);
      outline: 2px solid color-mix(in srgb, var(--dti-brand) 22%, transparent); outline-offset: 0; }
    .dti-promptbox[data-invalid="true"] { border-color: var(--dti-err); }
    .dti-prompt-editor { box-sizing: border-box; width: 100%; min-height: 195px; padding: 13px 14px;
      border: 0; border-radius: 0; background: transparent; color: var(--dti-text);
      font: inherit; font-size: 13px; line-height: 21px; white-space: pre-wrap;
      overflow-wrap: anywhere; overflow-y: auto; outline: 0; }
    .dti-prompt-editor:empty:before { content: attr(data-placeholder); color: var(--dti-caption); pointer-events: none; }
    .dti-prompt-editor[contenteditable="false"] { color: var(--dti-text-mute); opacity: .8; cursor: not-allowed; }
    /* Keyboard focus was invisible on the card and button surfaces. */
    .dti-stat-btn:focus-visible, .dti-filter:focus-visible, .dti-menu-btn:focus-visible, .dti-heat-cell:focus-visible {
      outline: 2px solid var(--dti-focus); outline-offset: -2px; }
    .dti-input-time { width: 120px; }
    .dti-select { width: 120px; }
    /* Card selects read full-width: workspace and mode titles are long and the
       fixed 120px above clipped them inside the side card. */
    .dti-select-block { width: 100%; min-width: 0; }
    /* A switch reads as state at a glance; a checkbox next to a label does not. */
    .dti-notify { display: flex; flex-direction: column; gap: 6px; }
    .dti-form-foot { display: flex; align-items: center; gap: 12px; }
    .dti-form-ok { font-size: 11.5px; color: var(--dti-ok); }
    .dti-advanced { border: 0.5px solid var(--dti-border); border-radius: 8px; padding: 8px 12px; }
    .dti-advanced summary { cursor: pointer; }
    /* Advanced settings now span the full form width, so let the number fields
       flow into a row that wraps instead of locking two narrow columns. */
    .dti-limit-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; padding-top: 10px; }
    /* Overview: stat strip, then stacked panels (recent runs, execution env). */
    .dti-overview { display: flex; flex-direction: column; gap: 8px; }
    .dti-panel { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px;
      border: 0.5px solid var(--dti-line-soft); border-radius: var(--dti-radius-panel);
      background: var(--dti-card); }
    .dti-panel-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .dti-panel-title { font-size: 13px; font-weight: 600; color: var(--dti-text); }
    .dti-panel-subtitle { font-size: 12px; font-weight: 600; color: var(--dti-text-mute); margin-top: 4px; }
    .dti-panel-empty { font-size: 12.5px; line-height: 19px; color: var(--dti-text-mute); padding: 4px 0 2px; }
    .dti-panel-divider { height: 0.5px; background: var(--dti-line-soft); margin: 6px 0 2px; }
    .dti-linkbtn { border: 0; background: transparent; cursor: pointer; font: inherit;
      font-size: 12px; color: var(--dti-brand); padding: 0; white-space: nowrap; }
    .dti-linkbtn:hover { text-decoration: underline; }
    .dti-env-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 24px; }
    .dti-env-item { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
    .dti-env-label { font-size: 11.5px; line-height: 17px; color: var(--dti-caption); }
    .dti-env-value { font-size: 13px; line-height: 19px; color: var(--dti-text); word-break: break-word; }
    .dti-tech-block { display: flex; flex-direction: column; }
    /* Recent-runs list reuses the runs-page RunRow; inside the panel its card
       chrome is flattened so it reads as a divided list, not a card in a card. */
    .dti-recent-runs { margin: 0 -16px -8px; }
    /* Task-detail runs pane reuses the same flat, divided list as the runs page. */
    .dti-run-flat { display: flex; flex-direction: column; border: 0.5px solid var(--dti-line-soft);
      border-radius: var(--dti-radius-card); background: var(--dti-card); overflow: hidden; }
    .dti-run-flat .dti-card.dti-run-row { border-left: 0; border-right: 0; border-top: 0;
      border-radius: 0; background: transparent; }
    .dti-run-flat .dti-card.dti-run-row:last-child { border-bottom: 0; }
    .dti-recent-runs .dti-card.dti-run-row { border-left: 0; border-right: 0; border-top: 0;
      border-radius: 0; background: transparent; }
    .dti-recent-runs .dti-card.dti-run-row:last-child { border-bottom: 0; }
    /* Header row: title beside category; schedule lives in the trigger card. */
    .dti-form-headrow { display: grid; grid-template-columns: minmax(0, 1fr) minmax(200px, 280px);
      gap: 12px; align-items: start; }
    /* Workspace and mode share one row; the workspace column is wider because
       the longest workspace title needs ~198px. */
    .dti-field-row { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 10px; align-items: start; }
    /* Trigger card: two rows, each label inline with its control. */
    .dti-trig-card { display: flex; flex-direction: column; gap: 10px;
      padding: 10px 12px; border-radius: 12px;
      background: var(--dti-surface); border: 0.5px solid var(--dti-border); }
    .dti-trig-row { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .dti-trig-row + .dti-trig-row { border-top: 0.5px solid var(--dti-line-soft); padding-top: 10px; }
    .dti-trig-pair { display: flex; align-items: center; gap: 10px; min-width: 0; }
    /* Time first, then the time zone pushed right. */
    .dti-trig-clock { flex: none; }
    .dti-trig-zone { margin-left: auto; }
    .dti-trig-field { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .dti-trig-label { color: var(--dti-text-mute); font-size: 12px; white-space: nowrap; flex: none; }
    .dti-trig-btn { display: inline-flex; align-items: center; gap: 6px; height: 30px;
      padding: 0 10px; border-radius: 8px; cursor: pointer; font: inherit;
      font-size: 12.5px; color: var(--dti-text);
      background: var(--dti-card); border: 0.5px solid var(--dti-border); }
    .dti-trig-btn:hover { border-color: var(--dti-brand); }
    .dti-trig-btn:focus-visible { outline: 2px solid color-mix(in srgb, var(--dti-brand) 22%, transparent);
      outline-offset: 0; border-color: var(--dti-brand); }
    /* Values size to their label; a fixed cap clipped long weekday picks. */
    .dti-trig-value { white-space: nowrap; }
    .dti-trig-caret { color: var(--dti-text-mute); font-size: 11px; flex: none; }
    .dti-trig-time { width: 118px; }
    @media (max-width: 900px) {
      .dti-form-headrow, .dti-field-row, .dti-env-grid { grid-template-columns: minmax(0, 1fr); }
      .dti-trig-row { flex-wrap: wrap; }
      .dti-trig-pair { width: 100%; }
      .dti-trig-clock { margin-left: 0; }
      .dti-trig-zone { margin-left: 0; }
    }
    .dti-tpl-section { display: flex; flex-direction: column; gap: 8px; }
    /* 12-month activity calendar: a wide panel with a weekday gutter on the
       left and a horizontally scrollable grid of week columns on the right.
       Dots ride a green ramp by volume; a failed day is a red-outlined cell. */
    /* Full-year activity calendar modelled on the CapGen run-history panel:
       a weekday gutter, a month row and a column-major week grid. Cells ride a
       white-to-green ramp by daily volume; a failed day keeps that volume colour
       and gains a red inset ring, so the ring never hides how busy it was. */
    .dti-heat { position: relative; display: flex; flex-direction: column; gap: 12px; padding: 16px 18px;
      border: 0.5px solid var(--dti-line-soft); border-radius: var(--dti-radius-card); background: var(--dti-card);
      --dti-heat-gap: 3px; --dti-heat-month-h: 16px; }
    .dti-heat-full { width: 100%; }
    .dti-heat-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px 16px; flex-wrap: wrap; }
    .dti-heat-headtit { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
    .dti-heat-title { font-size: 13.5px; font-weight: 600; color: var(--dti-text); }
    .dti-heat-sub { font-size: 11.5px; color: var(--dti-caption); }
    .dti-heat-stats { display: flex; align-items: center; gap: 14px; font-size: 12px; color: var(--dti-text-dim); flex-wrap: wrap; }
    .dti-heat-stat { display: inline-flex; align-items: center; gap: 5px; }
    .dti-heat-stat b { font-weight: 600; color: var(--dti-text); font-variant-numeric: tabular-nums; }
    .dti-heat-stat-total { color: var(--dti-caption); padding-left: 14px; border-left: 0.5px solid var(--dti-border); }
    .dti-heat-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
    .dti-heat-dot-ok { background: var(--dti-ok); }
    .dti-heat-dot-err { background: var(--dti-err); }
    .dti-heat-body { display: flex; align-items: flex-start; gap: 8px; min-width: 0; }
    .dti-heat-weekdays { flex: none; display: grid; grid-template-rows: repeat(7, 1fr); gap: var(--dti-heat-gap);
      width: 26px; align-self: stretch; padding-top: calc(var(--dti-heat-month-h) + 6px);
      color: var(--dti-caption); font-size: 10.5px; line-height: 1; }
    .dti-heat-weekday { display: flex; align-items: center; justify-content: flex-end; padding-right: 2px; }
    .dti-heat-scroll { flex: 1 1 auto; min-width: 0; overflow-x: auto; overflow-y: hidden; padding-bottom: 2px; scrollbar-width: thin; }
    .dti-heat-canvas { min-width: 620px; }
    .dti-heat-months { display: grid; gap: var(--dti-heat-gap); height: var(--dti-heat-month-h); margin-bottom: 6px; }
    .dti-heat-month { color: var(--dti-caption); font-size: 10.5px; line-height: var(--dti-heat-month-h);
      white-space: nowrap; justify-self: start; letter-spacing: .01em; }
    .dti-heat-grid { display: grid; grid-template-rows: repeat(7, auto); gap: var(--dti-heat-gap); }
    .dti-heat-cell { display: block; min-width: 0; aspect-ratio: 1 / 1; border-radius: 2.5px; box-sizing: border-box;
      background: var(--dti-heat-0); box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--dti-border) 45%, transparent);
      transition: background .12s, box-shadow .12s, outline-color .12s; }
    .dti-heat-l0 { background: var(--dti-heat-0); }
    .dti-heat-l1 { background: var(--dti-heat-1); }
    .dti-heat-l2 { background: var(--dti-heat-2); }
    .dti-heat-l3 { background: var(--dti-heat-3); }
    .dti-heat-l4 { background: var(--dti-heat-4); }
    .dti-heat-fail { box-shadow: inset 0 0 0 1.5px var(--dti-err); }
    /* Days after today: keep the year's shape without pretending they are quiet.
       A 4% tint keeps the tail visible while staying clearly lighter than the
       10% empty-day rung, which marks a day that passed with no runs — the two
       must be tellable apart at a glance. */
    .dti-heat-future { background: color-mix(in srgb, var(--dti-text) 4%, var(--dti-card)); box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--dti-border) 22%, transparent); }
    /* Hovering a day draws a dark frame around the point (kept outside the cell
       so a failed day's red inset ring still shows). */
    .dti-heat-cell:hover { outline: 1.5px solid var(--dti-text); outline-offset: 1px; }
    .dti-heat-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px 14px; flex-wrap: wrap;
      color: var(--dti-caption); font-size: 11px; line-height: 16px; }
    .dti-heat-range { font-variant-numeric: tabular-nums; }
    .dti-heat-tip { position: absolute; z-index: 5; min-width: 128px; max-width: 220px; padding: 7px 9px;
      border: 0.5px solid var(--dti-line); border-radius: 9px; background: var(--dti-card);
      box-shadow: 0 8px 22px color-mix(in srgb, var(--dti-text) 26%, transparent);
      color: var(--dti-text); pointer-events: none; transform: translate(-50%, -100%); }
    .dti-heat-tipdate { display: block; font-size: 11.5px; font-weight: 600; line-height: 16px; white-space: nowrap; }
    .dti-heat-tipmeta { display: block; margin-top: 2px; color: var(--dti-caption); font-size: 11px; line-height: 16px; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .dti-notices { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px;
      border: 0.5px solid var(--dti-line-soft); border-radius: var(--dti-radius-card); background: var(--dti-card); }
    .dti-notices-inrail { padding: 0; border: 0; background: transparent; }
    /* Compact notice timeline: a severity dot, one title line, one detail line,
       and a hairline between rows. */
    .dti-notice-list { display: flex; flex-direction: column; }
    .dti-notice-row { display: flex; gap: 8px; min-width: 0; padding: 7px 2px 7px 1px;
      border-bottom: 0.5px solid var(--dti-line-soft); }
    .dti-notice-row:last-child { border-bottom: 0; }
    .dti-notice-dot { flex: none; width: 6px; height: 6px; margin-top: 6px; border-radius: 50%;
      background: var(--dti-text-mute); }
    .dti-notice-row[data-level="error"] .dti-notice-dot { background: var(--dti-err); }
    .dti-notice-row[data-level="warn"] .dti-notice-dot { background: var(--dti-warn); }
    .dti-notice-row[data-level="info"] .dti-notice-dot { background: var(--dti-border); }
    .dti-notice-main { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 1px; }
    .dti-notice-line { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
    .dti-notice-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      font-size: 12.5px; line-height: 18px; font-weight: 600; color: var(--dti-text); }
    .dti-notice-state { flex: none; font-size: 10.5px; line-height: 16px; color: var(--dti-text-mute); }
    .dti-notice-row[data-level="error"] .dti-notice-state { color: var(--dti-err); }
    .dti-notice-row[data-level="warn"] .dti-notice-state { color: var(--dti-warn); }
    .dti-notice-time { flex: none; margin-left: auto; font-size: 10.5px; line-height: 16px;
      color: var(--dti-caption); white-space: nowrap; }
    .dti-notice-detail { font-size: 11.5px; line-height: 17px; color: var(--dti-text-mute); overflow-wrap: anywhere; }
    .dti-notice-more { align-self: flex-end; font-size: 11px; line-height: 17px; color: var(--dti-caption); }
    /* Failure pill: click opens a detail card anchored beside the pill that
       lists the run's real failures, so the one-line rail row stays intact but
       the actual errors are one click away. Fixed so a wider card can open
       toward the page centre instead of being trapped in the narrow rail. */
    /* The popover is a transparent fixed shell (.dti-issue-pop) so its small
       pointer (::after) can protrude past the card; the visible card is
       .dti-issue-pop-body, which owns the border, shadow, padding and the
       max-height. box-sizing keeps the rendered width equal to the inline
       width — without it the content-box default adds padding+border and the
       card balloons over the rail, which is what made it look like it covered
       the pill. */
    /* The popover is a transparent fixed shell (.dti-issue-pop) so its small
       pointer (::after) can protrude past the card; the visible card is
       .dti-issue-pop-body, which owns the border, shadow, padding and the
       max-height. box-sizing keeps the rendered width equal to the inline
       width — without it the content-box default adds padding+border and the
       card balloons over the rail, which is what made it look like it covered
       the pill. */
    /* The pointer keeps the ORIGINAL rotated square, but its inner half is
       clipped away: in the square's local frame the 45° turn maps the local
       x>y triangle onto the half that points AWAY from the card, so
       polygon(0 0, 100% 0, 100% 100%) leaves a clean right-pointing tip with
       the original rounded point and hairline edges. right:-6px (the
       original anchor) tucks the flat base ~1.5px INTO the card, so the base
       covers the card's border line and the tip reads as grown out of the
       card, not stuck on it. The card itself does not scroll (see
       .dti-issue-pop-errors): head, meta and actions stay pinned, only the
       error list scrolls, its lane starting ~28px below the tip's lowest
       point. pointer-events:none keeps the decoration off the clicks behind
       it. */
    .dti-issue-pop { box-sizing: border-box; position: fixed; z-index: 60; }
    .dti-issue-pop::after {
      content: ""; position: absolute; right: -6px; top: 12px; pointer-events: none;
      width: 15px; height: 15px;
      background: var(--dti-card);
      border-top: 0.5px solid var(--dti-line);
      border-right: 0.5px solid var(--dti-line);
      border-top-right-radius: 5px;
      transform: rotate(45deg);
      clip-path: polygon(0 0, 100% 0, 100% 100%);
      box-shadow: 3px -3px 9px color-mix(in srgb, var(--dti-text) 12%, transparent);
    }
    .dti-issue-pop-body { box-sizing: border-box; display: flex; flex-direction: column; gap: 7px;
      padding: 10px 12px; border: 0.5px solid var(--dti-line); border-radius: 10px; background: var(--dti-card);
      box-shadow: 0 3px 9px color-mix(in srgb, var(--dti-text) 12%, transparent);
      max-height: min(62vh, 460px); overflow: hidden; }
    .dti-issue-pop-body > * { flex: none; }
    .dti-issue-pop-head { display: flex; align-items: center; gap: 8px; }
    .dti-issue-pop-title { flex: 1; min-width: 0; font-size: 12.5px; font-weight: 600; color: var(--dti-text);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dti-issue-pop-meta { font-size: 11.5px; line-height: 16px; color: var(--dti-text-mute);
      font-variant-numeric: tabular-nums; }
    .dti-issue-pop-errors { display: flex; flex-direction: column; gap: 6px;
      flex: 1 1 auto; min-height: 0; overflow: auto; overscroll-behavior: contain; }
    .dti-issue-pop-errors > * { flex: none; }
    .dti-issue-err { display: flex; flex-direction: column; gap: 3px;
      padding: 6px 8px; border-radius: 6px; background: var(--dti-surface-sunken); }
    .dti-issue-errhead { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 11px; color: var(--dti-text-mute); }
    .dti-issue-errtool { font-weight: 600; color: var(--dti-text-dim); }
    .dti-issue-errcall { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; }
    .dti-issue-errcode { padding: 0 4px; border-radius: 4px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10.5px; color: var(--dti-err); background: color-mix(in srgb, var(--dti-err) 12%, transparent); }
    .dti-issue-errmsg { font-size: 11.5px; line-height: 16px; color: var(--dti-text-dim);
      white-space: pre-wrap; word-break: break-word;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace; max-height: 180px; overflow: auto; }
    .dti-issue-pop-empty { font-size: 11.5px; color: var(--dti-text-mute); }
    .dti-issue-pop-actions { display: flex; justify-content: flex-end; padding-top: 2px; }
    .dti-issue-pop-text { font-size: 11.5px; line-height: 16px; color: var(--dti-text-dim);
      flex: 1 1 auto; min-height: 0; overflow: auto; overscroll-behavior: contain; }
    .dti-heat-legend { display: flex; align-items: center; gap: 4px 5px; flex-wrap: wrap; }
    .dti-heat-legendlabel { font-size: 11px; color: var(--dti-caption); }
    .dti-heat-key { display: inline-flex; align-items: center; gap: 5px; margin-right: 7px; font-size: 11px; color: var(--dti-caption); }
    .dti-heat-sample { width: 10px; height: 10px; flex: none; border-radius: 2px;
      box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--dti-border) 30%, transparent); }
    .dti-heat-failbox { width: 10px; height: 10px; flex: none; border-radius: 2px;
      background: var(--dti-heat-0); box-shadow: inset 0 0 0 1.5px var(--dti-err); }
    .dti-tpl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 10px; }
    .dti-tpl-card { display: flex; flex-direction: column; gap: 8px; padding: 14px;
    .dti-tpl-main { display: flex; flex-direction: column; gap: 8px; padding: 0; border: 0;
      background: transparent; text-align: left; cursor: pointer; color: inherit; font: inherit; }
    .dti-tpl-main:hover .dti-tpl-title { color: var(--dti-brand); }
      border: 0.5px solid var(--dti-line-soft); border-radius: var(--dti-radius-card); background: var(--dti-card); transition: border-color .15s, background .15s; }
    .dti-tpl-card:hover { border-color: var(--dti-line); }
    .dti-tpl-head { display: flex; align-items: center; gap: 8px; }
    /* The template card carries the same category chip as a task row, so the
       tile colour and the label always agree; only the type scale is smaller. */
    .dti-tpl-head .dti-cat { font-size: 10.5px; height: 17px; }
    .dti-tpl-title { font-size: 13px; font-weight: 600; color: var(--dti-text); }
    .dti-tpl-summary { font-size: 12px; line-height: 18px; color: var(--dti-text-dim);
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    /* The meta line is long ("内置模板 · 每周一 09:00"); without letting it
       shrink it squeezes the two buttons until they overlap. */
    .dti-tpl-foot { display: flex; align-items: center; justify-content: space-between;
      gap: 10px; margin-top: auto; flex-wrap: wrap; }
    .dti-tpl-foot .dti-card-meta { min-width: 0; flex: 1 1 90px; white-space: normal; }
    .dti-tpl-foot .dti-row-gap { flex: none; flex-wrap: nowrap; }
    .dti-card { display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 12px 14px; border: 0.5px solid var(--dti-line-soft);
      border-radius: var(--dti-radius-card); background: var(--dti-card);
      transition: border-color .15s, background .15s; }
    .dti-card-title { font-size: 13px; font-weight: 500; color: var(--dti-text);
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dti-card-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
      font-size: 12px; line-height: 18px; color: var(--dti-text-mute); }
    .dti-pill { display: inline-flex; align-items: center; justify-content: center; justify-self: start;
      font-size: 11px; font-weight: 500; line-height: 17px; padding: 1px 6px;
      border-radius: var(--dti-radius-pill); white-space: nowrap;
      color: var(--dti-text-dim); background: var(--dti-surface-sunken); }
    /* Text and fill used the same token, so the label vanished. Tint the fill
       from the error colour instead. */
    .dti-pill-err { color: var(--dti-err); background: color-mix(in srgb, var(--dti-err) 14%, transparent); }
    .dti-empty-icon { display: grid; place-items: center; width: 46px; height: 46px; border-radius: 14px;
      font-size: 20px; line-height: 1; color: var(--dti-business);
      background: color-mix(in srgb, var(--dti-business) 12%, var(--dti-card)); }
    /* A dashed frame reads as "nothing here yet" instead of an unloaded page. */
    .dti-empty { display: flex; flex-direction: column; align-items: center; gap: 6px;
      padding: 42px 20px; text-align: center;
      border: 0.5px dashed var(--dti-line); border-radius: var(--dti-radius-card); }
    /* Host SegmentedControl exposes no size prop and draws a rounded-rect container
       with no border. Align to CapGen's pill (999px) + hairline border through
       className + structural selectors. The sliding indicator's 4px inset is tied
       to the host's 4px container padding, so that padding stays untouched. */
    .dti-root .dti-segmented { border: 0.5px solid var(--dti-line-soft); border-radius: var(--dti-radius-pill); }
    .dti-segmented [role="tab"] { border-radius: var(--dti-radius-pill); padding: 0 14px; font-size: 12.5px; }
    /* The selected tab takes the host's inverse fill: the label colour as the
       surface, the base colour as its own label — the same pair the host's
       primary button uses, so the nav and the header action read as one family.
       Both tokens flip with the theme, so dark mode gets a light block rather
       than a black one on a black page. The host keeps the slide geometry. */
    .dti-segmented > span[aria-hidden="true"] {
      border-radius: var(--dti-radius-pill);
      background: var(--dti-text);
      box-shadow: 0 4px 16px rgba(0, 0, 0, .03), 0 0 24px rgba(0, 0, 0, .03);
    }
    .dti-segmented [role="tab"][aria-selected="true"],
    .dti-segmented [role="tab"][aria-selected="true"]:hover { color: var(--dti-surface); }
    .dti-empty-title { font-size: 13px; font-weight: 500; color: var(--dti-text-dim); }
    .dti-empty-hint { font-size: 12px; line-height: 18px; color: var(--dti-text-mute); max-width: 420px; }
    .dti-error { display: flex; flex-direction: column; gap: 8px; align-items: flex-start; padding: 14px;
      border: 0.5px solid var(--dti-err); border-radius: var(--dti-radius-card);
      /* Fill and text were the same token, so the message was invisible. */
      background: color-mix(in srgb, var(--dti-err) 12%, var(--dti-card)); }
    .dti-error-text { font-size: 13px; line-height: 20px; color: var(--dti-err); }
    .dti-section-label { font-size: 12px; font-weight: 600; color: var(--dti-text-mute); margin-top: 26px;
      padding-bottom: 6px; border-bottom: 0.5px solid var(--dti-line-soft); }
  `;

  /**
   * The page stylesheet, assembled from three complete blocks.
   *
   * Each block is a standalone template string, so the split follows what the
   * rules do — tokens, components, panels — instead of cutting one string in
   * half to fit a line count. `format.js` still reads one `CSS` value.
   */
  const CSS = CSS_TOKENS + CSS_COMPONENTS + CSS_PANELS;


  /** ISO timestamps are unreadable; show local date and time instead. */
  function formatTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    const pad = n => String(n).padStart(2, '0');
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  /** A notice's exact moment, down to the second: 2026-12-12 17:33:45. */
  function formatDateTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    const pad = n => String(n).padStart(2, '0');
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds());
  }

  /** Compact run timestamp: MM/DD HH:mm, matching the runs list. */
  function formatRunTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    const pad = n => String(n).padStart(2, '0');
    return pad(date.getMonth() + 1) + '/' + pad(date.getDate()) +
      ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  /**
   * Relative time for a future instant: 35分钟后 / 1小时后 / 1天后 / 1月后.
   * Past the month unit an absolute MM/DD HH:mm is clearer than "N月后".
   */
  function formatRelativeFuture(value) {
    if (!value) return '';
    const at = Date.parse(String(value));
    if (!Number.isFinite(at)) return String(value);
    const diff = at - Date.now();
    if (diff <= 60000) return t('relNow');
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return t('relMinutes', { count: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t('relHours', { count: hours });
    const days = Math.floor(hours / 24);
    if (days < 30) return t('relDays', { count: days });
    if (days < 60) return t('relMonths', { count: 1 });
    return formatRunTime(value);
  }

  /**
   * Say a weekday set the way a person does: 每天 / 工作日 / 周末, or the
   * explicit list for an irregular set.
   *
   * One function for every surface that prints weekdays. The trigger editor,
   * the task list headline and the server-side schedule summary all read the
   * same set, so they must fold it the same way — a set that shows 工作日 in the
   * picker and 周一、周二、周三、周四、周五 in the list is the same data told twice.
   * @param days - weekday numbers, 1 = Monday … 7 = Sunday.
   * @returns the folded label, or '' when nothing is selected.
   */
  function weekdayText(days) {
    const order = [1, 2, 3, 4, 5, 6, 7];
    const picked = [...new Set((Array.isArray(days) ? days : []).map(Number).filter(day => order.includes(day)))].sort((a, b) => a - b);
    if (picked.length === 0) return '';
    if (picked.length === 7) return t('dayEvery');
    if (picked.length === 5 && [1, 2, 3, 4, 5].every(day => picked.includes(day))) return t('dayWorkdays');
    if (picked.length === 2 && [6, 7].every(day => picked.includes(day))) return t('dayWeekend');
    const names = COPY[locale()].weekdayNames || [];
    return picked.map(day => names[day - 1] || '').filter(Boolean).join(COPY[locale()].listSep || '、');
  }

  /**
   * Elapsed time since a run started, in the same shape CapGen uses: 刚刚 /
   * N 分钟前 / N 小时前 / N 天前. A live row needs "how long has this been
   * going", not the wall-clock start.
   */
  function formatElapsed(value) {
    if (!value) return '';
    const started = Date.parse(String(value));
    if (!Number.isFinite(started)) return '';
    const minutes = Math.max(0, Math.floor((Date.now() - started) / 60000));
    if (minutes < 1) return t('elapsedNow');
    if (minutes < 60) return t('elapsedMinutes', { count: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t('elapsedHours', { count: hours });
    return t('elapsedDays', { count: Math.floor(hours / 24) });
  }

  /** Relative day label for "next run": today / tomorrow / in N days / in Nh. */
  function relativeDay(value) {
    if (!value) return '';
    const when = new Date(value);
    if (Number.isNaN(when.getTime())) return '';
    const startToday = new Date(); startToday.setHours(0, 0, 0, 0);
    const startTarget = new Date(when); startTarget.setHours(0, 0, 0, 0);
    const days = Math.round((startTarget.getTime() - startToday.getTime()) / 86400000);
    if (days === 0) return t('relToday');
    if (days === 1) return t('relTomorrow');
    if (days === 2) return t('relAfterTomorrow');
    if (days > 2) return t('relDays', { count: days });
    if (days === -1) return t('relDaysAgo', { count: 1 });
    if (days < -1) return t('relDaysAgo', { count: Math.abs(days) });
    return '';
  }

  /** Cost is fractional: three decimals keep sub-cent differences visible. */
  function formatUsd(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';
    return '$' + (n >= 0.001 ? n.toFixed(3) : n.toFixed(4));
  }

  /**
   * Money in whichever currency dsh-cost-meter is configured for: its symbol
   * and decimals come from that plugin's own config, so the page matches it
   * instead of hardcoding $. Trailing zeros are trimmed; very small amounts
   * keep two extra decimals so sub-cent differences stay visible.
   */
  function formatMoney(value, symbol, decimals) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';
    const sign = typeof symbol === 'string' && symbol.length > 0 ? symbol : '$';
    const fixed = Number.isFinite(Number(decimals)) ? Math.max(0, Math.min(10, Math.floor(Number(decimals)))) : 2;
    const digits = n > 0 && n < Math.pow(10, -fixed) ? fixed + 2 : fixed;
    return sign + n.toFixed(digits).replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1');
  }

  /** Token counts are read at a glance, so keep them short: 7.4M / 23.6M. */
  function formatTokens(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return '—';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return Math.round(n / 1e3) + 'K';
    return String(Math.round(n));
  }

  function ensureStyle() {
    if (typeof document === 'undefined') return;
    const existing = document.getElementById(STYLE_ID);
    if (existing) {
      // HMR replaces the client module but keeps the old <style> node. Without
      // refreshing its text, CSS fixes appear to not apply until an app restart.
      if (existing.textContent !== CSS) existing.textContent = CSS;
      return;
    }
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.dataset.dtiPage = 'true';
    style.textContent = CSS;
    document.head.appendChild(style);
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

  /** Sidebar glyph. Must be the row's direct icon child: a wrapper lifts it above the label. */
  function DtiPanelIcon({ size }) {
    return h(IconClockOutlineRegular, { size });
  }

  // ---------------------------------------------------------------------------
  // Offline snapshots: the last successful payload per path, kept in
  // localStorage so a reload paints something before the first fetch resolves.
  //
  // Only display fields are stored. SNAPSHOT_BLOCKED_KEY drops tokens, prompts,
  // HTML and raw text: a snapshot is a cache, not a second copy of the data.
  // ---------------------------------------------------------------------------
  const SNAPSHOT_VERSION = 1;
  const SNAPSHOT_KEY_PREFIX = 'dti.page.snapshot.v1';
  const SNAPSHOT_TTL_MS = 10 * 60 * 1000; // 10 minutes
  const SNAPSHOT_MAX_BYTES = 200 * 1024; // one snapshot entry, serialised length
  // Snapshot only carries display fields: never tokens, prompts, HTML or raw text.
  const SNAPSHOT_BLOCKED_KEY = /^(?:token|accessToken|refreshToken|secret|password|passwd|apiKey|apikey|authorization|cookie|setCookie|webhook|webhookUrl|prompt|instruction|html|raw|rawHtml|content|body|markdown|text|stack)$/i;

  let lastWarmAt = 0;
  let warmStarted = false;
  let lastTabClickAt = 0;
  let pageBootAt = 0;

  function nowMs() {
    try {
      if (typeof performance !== 'undefined' && performance && typeof performance.now === 'function') return performance.now();
    } catch {}
    return Date.now();
  }
  pageBootAt = nowMs();

  /** Clicking a tab is the start of the first-open measurement. */
  function markTabClick() { lastTabClickAt = nowMs(); }

  function snapshotKey(path) {
    return path == null || path === '' ? SNAPSHOT_KEY_PREFIX : SNAPSHOT_KEY_PREFIX + ':' + String(path);
  }

  function storageGet(key) {
    try { return typeof localStorage !== 'undefined' && localStorage ? localStorage.getItem(key) : null; } catch { return null; }
  }
  function storageSet(key, value) {
    try { if (typeof localStorage !== 'undefined' && localStorage) { localStorage.setItem(key, value); return true; } } catch {}
    return false;
  }
  function storageRemove(key) {
    try { if (typeof localStorage !== 'undefined' && localStorage) localStorage.removeItem(key); } catch {}
  }

  /** Deep copy with sensitive/raw keys removed and long values truncated. */
  function sanitizeSnapshotValue(value, depth) {
    if (value == null) return value;
    if (typeof value === 'string') return value.length > 2048 ? value.slice(0, 2048) + '…' : value;
    if (typeof value === 'number' || typeof value === 'boolean') return value;
    if (depth > 5) return undefined;
    if (Array.isArray(value)) {
      const rows = [];
      for (const item of value.slice(0, 120)) {
        const clean = sanitizeSnapshotValue(item, depth + 1);
        if (clean !== undefined) rows.push(clean);
      }
      return rows;
    }
    if (typeof value === 'object') {
      const out = {};
      for (const name of Object.keys(value)) {
        if (SNAPSHOT_BLOCKED_KEY.test(name)) continue;
        const clean = sanitizeSnapshotValue(value[name], depth + 1);
        if (clean !== undefined) out[name] = clean;
      }
      return out;
    }
    return undefined;
  }

  /** readSnapshot(path[, now]) -> cached display payload, or undefined when absent/expired. */
  function readSnapshot(path, now) {
    try {
      const raw = storageGet(snapshotKey(path));
      if (!raw) return undefined;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.v !== SNAPSHOT_VERSION || typeof parsed.at !== 'number') return undefined;
      const stamp = now === undefined ? Date.now() : Number(now);
      if (!Number.isFinite(stamp)) return undefined;
      if (stamp - parsed.at > SNAPSHOT_TTL_MS) { storageRemove(snapshotKey(path)); return undefined; }
      return parsed.data;
    } catch { return undefined; }
  }

  /** writeSnapshot(path, data[, now]) -> true when written; false when empty/oversize. */
  function writeSnapshot(path, data, now) {
    try {
      // Measure the incoming payload first: an oversize response is rejected
      // outright, never shrunk into a "valid" snapshot by field scrubbing.
      const original = JSON.stringify(data);
      if (!original || original.length > SNAPSHOT_MAX_BYTES) return false;
      const clean = sanitizeSnapshotValue(data, 0);
      const payload = { v: SNAPSHOT_VERSION, at: now === undefined ? Date.now() : Number(now), data: clean };
      const raw = JSON.stringify(payload);
      if (!raw || raw.length > SNAPSHOT_MAX_BYTES) return false;
      return storageSet(snapshotKey(path), raw);
    } catch { return false; }
  }

  /** Memory cache first; a cold tab hydrates synchronously from its snapshot. */

  // ---------------------------------------------------------------------------
  // P6 lazy loading: page-level cache, revalidation, snapshots and warm-up.
  //
  // A tab keeps its own entry in PAGE_CACHE, so switching tabs repaints the last
  // payload immediately and revalidates in the background. IN_FLIGHT is the
  // in-flight request table: two components asking for the same path share one
  // network read instead of racing each other.
  // ---------------------------------------------------------------------------
  const PAGE_CACHE = new Map(); // path -> { data, status, updatedAt }
  const IN_FLIGHT = new Map(); // in-flight request per path (dedupe)
  function getPageCache(path) {
    const key = String(path || '');
    const hit = PAGE_CACHE.get(key);
    if (hit) return hit;
    const snapshot = readSnapshot(key);
    if (snapshot !== undefined) {
      const entry = { data: snapshot, status: 'ready', updatedAt: Date.now(), fromSnapshot: true };
      PAGE_CACHE.set(key, entry);
      return entry;
    }
    return null;
  }

  function clearPageCache() {
    PAGE_CACHE.clear();
    IN_FLIGHT.clear();
  }

  /**
   * Hard reload for the page: drop this plugin's client caches and local
   * storage, then reload with a cache-busting query. This lets an edited client
   * bundle load without restarting the host.
   */
  function forceReloadPage() {
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        const keys = [];
        for (let i = 0; i < localStorage.length; i += 1) {
          const key = localStorage.key(i);
          if (key && key.indexOf('dti.') === 0) keys.push(key);
        }
        keys.forEach(key => localStorage.removeItem(key));
      }
    } catch {}
    try {
      if (typeof sessionStorage !== 'undefined' && sessionStorage) {
        const keys = [];
        for (let i = 0; i < sessionStorage.length; i += 1) {
          const key = sessionStorage.key(i);
          if (key && key.indexOf('dti.') === 0) keys.push(key);
        }
        keys.forEach(key => sessionStorage.removeItem(key));
      }
    } catch {}
    clearPageCache();
    try {
      if (typeof caches !== 'undefined' && caches && typeof caches.keys === 'function') {
        caches.keys().then(names => names.forEach(name => { try { caches.delete(name) } catch {} })).catch(() => {});
      }
    } catch {}
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('__dti_reload', String(Date.now()));
      window.location.replace(url.toString());
    } catch {
      try { window.location.reload(); } catch {}
    }
  }

  /**
   * fetchPage(path[, snapshot]) -> Promise<body>. One request per path: callers
   * that arrive while a request is in flight join it instead of starting another.
   */
  function fetchPage(path, snapshot) {
    const key = String(path || '');
    if (IN_FLIGHT.has(key)) return IN_FLIGHT.get(key);
    const request = fetch(PAGE_ROUTE + key, { headers: { accept: 'application/json' } })
      .then(async response => {
        if (response.status === 404) {
          const error = new Error('host_not_ready');
          error.code = 'host_not_ready';
          throw error;
        }
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          // The server sends a code, never a sentence: translate it here so the
          // page shows one language and an unmapped code cannot surface raw.
          const error = new Error(errorText(body.error, body.reason));
          error.code = String(body.error || '');
          throw error;
        }
        return body;
      })
      .then(body => {
        PAGE_CACHE.set(key, { data: body, status: 'ready', updatedAt: Date.now() });
        if (snapshot !== false) writeSnapshot(key, body);
        return body;
      });
    IN_FLIGHT.set(key, request);
    const done = () => { IN_FLIGHT.delete(key); };
    request.then(done, done);
    return request;
  }

  function hasFreshSnapshot(path) { return readSnapshot(path) !== undefined; }

  /**
   * Warm-up runs after first paint. It touches at most two endpoints, skips any
   * path already covered by a fresh snapshot, skips repeats inside ten seconds,
   * and resets the guard on failure so a later attempt can try again.
   */
  function startWarm() {
    if (warmStarted) return;
    const stamp = Date.now();
    if (lastWarmAt && stamp - lastWarmAt < 10000) return;
    warmStarted = true;
    lastWarmAt = stamp;
    const jobs = [];
    try {
      if (!hasFreshSnapshot('/summary')) jobs.push(fetchPage('/summary'));
      if (!hasFreshSnapshot('/reports?days=0&limit=20')) jobs.push(fetchPage('/reports?days=0&limit=20'));
    } catch (error) {
      lastWarmAt = 0;
      warmStarted = false;
      return;
    }
    Promise.all(jobs).then(() => { warmStarted = false; }, () => { lastWarmAt = 0; warmStarted = false; });
  }

  /** One fetch per tab path; cached data paints first, then revalidates. */
  function useEndpoint(path, version) {
    const key = String(path || '');
    const [state, setState] = React.useState(() => {
      const cached = getPageCache(key);
      if (cached) return { status: 'revalidating', data: cached.data, error: '', code: '', fromCache: true };
      return { status: 'loading', data: null, error: '', code: '', fromCache: false };
    });
    React.useEffect(() => {
      let alive = true;
      const cached = getPageCache(key);
      if (cached) setState({ status: 'revalidating', data: cached.data, error: '', code: '', fromCache: true });
      else setState({ status: 'loading', data: null, error: '', code: '', fromCache: false });
      // A sibling component may have fetched this path moments ago (board stats
      // and rail share /summary); reuse it and still schedule a later revalidate.
      if (cached && !cached.fromSnapshot && version === 0 && Date.now() - cached.updatedAt < 1000) {
        setState({ status: 'ready', data: cached.data, error: '', code: '', fromCache: true });
        return () => { alive = false; };
      }
      fetchPage(key)
        .then(body => { if (alive) setState({ status: 'ready', data: body, error: '', code: '', fromCache: false }); })
        .catch(error => {
          if (!alive) return;
          const fallback = getPageCache(key);
          setState({
            status: 'error',
            data: fallback ? fallback.data : null,
            error: error && error.message ? error.message : String(error),
            code: error && error.code ? error.code : '',
            fromCache: !!fallback,
          });
        });
      return () => { alive = false; };
    }, [key, version]);
    return state;
  }

  /** Write helper: one POST, JSON in, JSON out, errors surfaced verbatim. */
  /**
   * Read the reason a write was refused, for local wording.
   *
   * The server answers structured fields only, so the page turns them into a
   * sentence. `not_running` matters most: the run already reached its end, so
   * "cancel failed" would send people hunting a bug that is not there.
   */
  function reasonOf(error) {
    return error && typeof error.reason === 'string' ? error.reason : '';
  }

  /** Wording for a refused cancel: "already finished" is not a failure. */
  function cancelMessage(error) {
    if (reasonOf(error) === 'not_running') return t('cancelNotRunning');
    return (error && error.message) || t('cancelFailed');
  }

  function postJson(path, body) {
    return fetch(PAGE_ROUTE + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(body || {}),
    }).then(async response => {
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(payload.message || payload.reason || payload.error || ('HTTP ' + response.status));
        // Keep the structured fields: the wording is chosen by the caller, and
        // `reason` is what tells "already finished" apart from a real failure.
        error.code = payload.error || '';
        error.reason = payload.reason || '';
        throw error;
      }
      return payload;
    });
  }

  /**
   * A static status chip is the host Tag. The old class names still say which
   * state it is, and this maps them to a tone. The interactive issue chip is not
   * a Tag — it opens a popover — so it keeps its own element.
   */
  function Pill(props) {
    const cls = String(props.className || '');
    const tone = cls.includes('dti-pill-ok') ? 'success'
      : cls.includes('dti-pill-warn') ? 'warning'
        : cls.includes('dti-pill-err') ? 'danger' : 'neutral';
    const rest = { ...props };
    delete rest.className;
    return h(Tag, { tone, ...rest });
  }

  /**
   * The page's buttons are the host Button now. A call site keeps saying what the
   * button *is* (primary/danger/small) through the old class names, and this one
   * wrapper turns that into a host variant — so the mapping lives in one place.
   * `dti-btn-danger` survives as a class because the host has no destructive
   * variant; its color rule stays in the stylesheet.
   */
  function UiButton(props) {
    const cls = String(props.className || '');
    const variant = cls.includes('dti-btn-primary') ? 'primary'
      : cls.includes('dti-btn-ghost') ? 'ghost' : 'outline';
    const size = cls.includes('dti-btn-sm') ? 'sm' : undefined;
    const rest = { ...props };
    delete rest.className;
    // A call site can opt out of this sheet's paint and keep the host's own
    // primary look (dti-btn-native). Nothing of ours is appended then, so the
    // host's fill, radius and states apply untouched.
    const native = cls.includes('dti-btn-native');
    const keep = native ? '' : cls.split(/\s+/).filter(name => name && !name.startsWith('dti-btn') ).concat(
      // `dti-btn` is the page's one stable hook: the stylesheet owns the paint
      // (pill shape, quiet label, solid accent/danger fill), the host keeps the
      // structure, size and semantics. That is why these classes survive even
      // though `variant` already carries the intent.
      ['dti-btn'],
      variant === 'primary' ? ['dti-btn-primary'] : [],
      cls.includes('dti-btn-danger') ? ['dti-btn-danger'] : [],
    ).join(' ');
    return h(Button, {
      variant,
      ...(size === undefined ? {} : { size }),
      ...rest,
      ...(keep ? { className: keep } : {}),
    });
  }

  /** A task action button that reports its own progress and failure. */
  function ActionButton({ label, onClick, primary, busyLabel }) {
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState('');
    return h('span', { className: 'dti-action' },
      h(UiButton, {
        className: 'dti-btn' + (primary ? ' dti-btn-primary' : '') + ' dti-btn-sm',
        type: 'button',
        disabled: busy,
        onClick: async () => {
          setBusy(true); setError('');
          try { await onClick(); }
          catch (e) { setError(e.message || String(e)); }
          finally { setBusy(false); }
        },
      }, busy ? (busyLabel || '…') : label),
      error ? h('span', { className: 'dti-action-error' }, error) : null);
  }

  /** A non-destructive failure note: the page keeps its last good data below it. */
  function ErrorBanner({ message, code, onRetry }) {
    const text = code === 'host_not_ready' ? t('hostNotReady') : t('loadFailed', { message });
    return h('div', { className: 'dti-banner dti-banner-err dti-error-banner', role: 'alert' },
      h('span', { className: 'dti-banner-text' }, text),
      onRetry ? h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button', onClick: onRetry }, t('retry')) : null);
  }

  /** A notice's text is the client's job: the server only says what happened. */
  function noticeText(notice) {
    const kind = String((notice && notice.kind) || '');
    if (kind === 'ended') return t('noticeTextEnded');
    if (kind === 'failed') return t('noticeTextFailed', { count: Number(notice.errorCount) || 0 });
    if (kind === 'timed_out') return t('noticeTextTimedOut');
    if (kind === 'canceled') return t('noticeTextCanceled');
    // The compact row shows the finish time on its title line, so the detail
    // holds the fact alone.
    if (kind === 'succeeded') return t('noticeTextSucceeded');
    if (kind === 'paused') return t('noticeTextPaused');
    if (kind === 'stale') return t('noticeTextStale', { hours: Number(notice.hours) || 0 });
    return String((notice && notice.detail) || '');
  }

  /** A notice's line under the title: the exact moment it happened, with the
      failure count appended, or the descriptive fallback when no run time is
      known (paused, ended, never run). */
  function noticeDetail(notice) {
    const at = notice && (notice.runAt || notice.completedAt);
    if (!at) return noticeText(notice);
    const stamp = formatDateTime(at);
    if (notice.kind !== 'failed') return stamp;
    const count = Number(notice.errorCount) || 0;
    return count > 0 ? stamp + ' · ' + t('noticeTextFailed', { count }) : stamp;
  }

  /** One load-more footer for every paged list, so the pattern cannot drift. */
  function Pager({ shown, total, hasMore, onMore, busy }) {
    // `busy` disables the button while a page is in flight: a second click
    // reuses the same cursor and appends the same rows twice.
    return h('div', { className: 'dti-pager' },
      h('span', { className: 'dti-card-meta' }, shown + ' / ' + total),
      hasMore ? h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button', onClick: onMore, disabled: busy === true },
        busy === true ? t('loading') : t('loadMore')) : null);
  }

  function StateBlock({ state, onRetry, skeleton, children }) {
    // A skeleton reads as "content is coming"; a spinner string reads as "wait".
    if (state.status === 'loading') return skeleton || h(Skeleton, { rows: 3 });
    if (state.status === 'error') {
      // A failed revalidation must not blank a page that already has data.
      if (state.data != null) {
        return h('div', { className: 'dti-state-with-error' },
          h(ErrorBanner, { message: state.error, code: state.code, onRetry }),
          children(state.data));
      }
      const message = state.code === 'host_not_ready' ? t('hostNotReady') : t('loadFailed', { message: state.error });
      return h('div', { className: 'dti-error' },
        h('div', { className: 'dti-error-text' }, message),
        h(UiButton, { className: 'dti-btn', type: 'button', onClick: onRetry }, t('retry')));
    }
    return children(state.data);
  }

  /** Host-wide problems surface once at the top of the page. */
  function PageBanners({ version, onRetry }) {
    const state = useEndpoint('/summary', version);
    const health = state.data && state.data.health ? state.data.health : null;
    const loadError = state.status === 'error' ? String(state.error || '') : '';
    // A transient summary failure must not leave a permanent red box behind:
    // the banner is dismissible, and a later successful read re-arms it.
    const [loadErrorDismissed, setLoadErrorDismissed] = React.useState(false);
    React.useEffect(() => { if (!loadError) setLoadErrorDismissed(false); }, [loadError]);
    // Fingerprinted dismissals, persisted so the warn banner does not nag while
    // the same failures persist; a genuinely new failure brings it back.
    const [dismissedIssues, setDismissedIssues] = React.useState(() => {
      try {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('dti.banners.issues.dismissed') : null;
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
      } catch { return []; }
    });
    const issueKey = issue => String(issue && issue.taskId || '') + '|' + String(issue && issue.startedAt || '') + '|' + String(issue && issue.status || '');
    const banners = [];
    if (health && health.unavailable) {
      banners.push(h('div', { key: 'unavailable', className: 'dti-banner dti-banner-warn' },
        h('span', { className: 'dti-banner-text' }, t('bannerScheduleUnavailable'))));
    }
    const issues = health && Array.isArray(health.recentIssues) ? health.recentIssues : [];
    const dismissed = new Set(dismissedIssues);
    const unseen = issues.filter(issue => !dismissed.has(issueKey(issue)));
    if (issues.length > 0 && unseen.length > 0) {
      banners.push(h('div', { key: 'issues', className: 'dti-banner dti-banner-warn' },
        h('span', { className: 'dti-banner-text' }, t('bannerRecentIssues', { count: issues.length })),
        h('button', {
          type: 'button', className: 'dti-banner-close',
          'aria-label': t('dismissBanner'), title: t('dismissBanner'),
          onClick: () => {
            const keys = issues.map(issueKey);
            setDismissedIssues(keys);
            try { if (typeof localStorage !== 'undefined') localStorage.setItem('dti.banners.issues.dismissed', JSON.stringify(keys)); } catch {}
          },
        }, '\u00d7')));
    }
    if (loadError && !loadErrorDismissed) {
      banners.push(h('div', { key: 'load', className: 'dti-banner dti-banner-err' },
        h('span', { className: 'dti-banner-text' }, loadError),
        onRetry ? h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button', onClick: onRetry }, t('retry')) : null,
        h('button', {
          type: 'button', className: 'dti-banner-close',
          'aria-label': t('dismissBanner'), title: t('dismissBanner'),
          onClick: () => setLoadErrorDismissed(true),
        }, '\u00d7')));
    }
    if (banners.length === 0) return null;
    return h('div', { className: 'dti-banners' }, banners);
  }

  function Empty({ title, hint, icon }) {
    return h('div', { className: 'dti-empty' },
      icon ? h('div', { className: 'dti-empty-icon' }, icon) : null,
      h('div', { className: 'dti-empty-title' }, title),
      hint ? h('div', { className: 'dti-empty-hint' }, hint) : null);
  }

  /** Small stat tile used by the board and the task overview. */
  function Stat({ label, value, hint, tone, size, onClick }) {
    const body = h('div', { className: 'dti-stat' + (onClick ? ' dti-stat-link' : '') },
      h('div', { className: 'dti-stat-label' }, label),
      h('div', { className: 'dti-stat-value' + (size === 'sm' ? ' dti-stat-value-sm' : '') + (tone ? ' dti-stat-' + tone : '') }, String(value)),
      hint ? h('div', { className: 'dti-stat-hint' }, hint) : null);
    if (!onClick) return body;
    return h('button', { type: 'button', className: 'dti-stat-btn', onClick }, body);
  }

  function jumpTo(anchor) {
    try {
      const node = typeof document !== 'undefined' && document.getElementById('dti-anchor-' + anchor);
      if (node && typeof node.scrollIntoView === 'function') node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch {}
  }

  function formatDuration(ms) {
    const value = Number(ms) || 0;
    if (value <= 0) return '—';
    if (value < 1000) return value + 'ms';
    const seconds = Math.round(value / 1000);
    if (seconds < 60) return seconds + 's';
    const minutes = Math.floor(seconds / 60);
    return minutes + 'm ' + (seconds % 60) + 's';
  }

  /**
   * Alerts built from real run records and task state. Severity decides the
   * colour; an empty list is a real answer, not a placeholder.
   */
  /** A label that names the actual condition, not a generic severity word. */
  function noticeLabel(notice) {
    if (notice.kind === 'succeeded') return t('success');
    if (notice.kind === 'failed' || notice.kind === 'timed_out') return t('failed');
    if (notice.kind === 'canceled') return t('noticeCanceled');
    if (notice.kind === 'stale') return t('noticeStale');
    if (notice.kind === 'never') return t('noticeNever');
    if (notice.kind === 'paused') return t('paused');
    if (notice.kind === 'ended') return t('ended');
    return t('status');
  }

  /**
   * Plain-text editor matching CapGen's PlainTextEditor: a contenteditable that
   * syncs from `value` when not focused, enforces maxLength, pastes as plain
   * text, and reports committed text via onChange. Placeholder renders through
   * CSS `:empty:before` reading `data-placeholder`.
   */
  function PlainTextEditor(props) {
    const { value, onChange, onBlur, placeholder, disabled, ariaLabel, invalid, className, maxLength } = props
    const ref = React.useRef(null)
    const limit = typeof maxLength === 'number' ? maxLength : undefined
    React.useEffect(() => {
      const node = ref.current
      if (node === null || node === undefined) return
      const next = value ?? ''
      if (document.activeElement !== node && node.innerText !== next) node.innerText = next
    }, [value])
    const read = node => (node.innerText ?? '').replace(/\r\n?/g, '\n')
    const commit = node => {
      let text = read(node)
      if (limit !== undefined && Array.from(text).length > limit) {
        text = Array.from(text).slice(0, limit).join('')
        node.innerText = text
        const range = document.createRange()
        range.selectNodeContents(node)
        range.collapse(false)
        const selection = window.getSelection()
        if (selection) { selection.removeAllRanges(); selection.addRange(range) }
      }
      if (text.length === 0 && node.innerHTML !== '') node.innerHTML = ''
      onChange(text)
    }
    return h('div', {
      ref,
      className,
      contentEditable: disabled === true ? 'false' : 'true',
      role: 'textbox',
      'aria-multiline': 'true',
      'aria-label': ariaLabel,
      'aria-invalid': invalid ? 'true' : undefined,
      'data-placeholder': placeholder,
      spellCheck: false,
      suppressContentEditableWarning: true,
      onInput: event => commit(event.currentTarget),
      onBlur: event => { commit(event.currentTarget); if (typeof onBlur === 'function') onBlur() },
      onPaste: event => {
        const text = event.clipboardData ? event.clipboardData.getData('text/plain') : undefined
        if (typeof text !== 'string') return
        event.preventDefault()
        const selection = window.getSelection()
        if (selection === null || selection.rangeCount === 0) return
        selection.deleteFromDocument()
        const range = selection.getRangeAt(0)
        const node = document.createTextNode(text)
        range.insertNode(node)
        range.setStartAfter(node)
        range.collapse(true)
        selection.removeAllRanges()
        selection.addRange(range)
        commit(event.currentTarget)
      },
    })
  }

  // ---------------------------------------------------------------------------
  // Skeletons: the placeholders painted before the first payload arrives.
  //
  // Geometry is borrowed from the real classes (a placeholder row carries
  // .dti-task-row), so replacing a skeleton never shifts the layout. Colour
  // belongs to the theme, never to these components.
  // ---------------------------------------------------------------------------
  /** Small placeholder used by panels that are not a whole page. */
  function Skeleton({ rows }) {
    const count = Number(rows) || 3;
    const parts = [];
    for (let index = 0; index < count; index += 1) {
      parts.push(h('div', { key: String(index), className: 'dti-skeleton-row' },
        h('div', { className: 'dti-skeleton-bar dti-skeleton-lg' }),
        h('div', { className: 'dti-skeleton-bar dti-skeleton-sm' })));
    }
    return h('div', { className: 'dti-skeleton', 'aria-hidden': 'true' }, parts);
  }

  // ---------------------------------------------------------------------------
  // Page skeletons. Each one mirrors the layout it stands in for by reusing the
  // real row and panel classes, so a change to a row's padding, grid or height
  // moves the placeholder with it instead of leaving a stale copy down here.
  // Only the paint and the dropped interaction affordances are ours.
  //
  // The colour is the host's skeleton token: `--dti-surface-alt` equals the card
  // background on both themes, which is why the old flat blocks read as a blank
  // white panel instead of "content is coming".
  // ---------------------------------------------------------------------------

  /** One placeholder bar. Size goes inline; the colour belongs to the theme. */
  function SkeletonBlock({ width, height, radius, className }) {
    const style = {};
    if (width != null) style.width = width;
    if (height != null) style.height = height;
    if (radius != null) style.borderRadius = radius;
    return h('div', {
      className: 'dti-skel-block' + (className ? ' ' + className : ''),
      style: Object.keys(style).length ? style : undefined,
    });
  }

  /**
   * Wraps a page skeleton: `aria-busy` marks the region and one polite status
   * announces loading, while the placeholder blocks stay out of the accessibility
   * tree instead of reading as a run of empty divs.
   */
  function LoadingSkeleton({ children }) {
    return h('div', { className: 'dti-skel', 'aria-busy': 'true' },
      h('span', { className: 'dti-skel-label', role: 'status', 'aria-live': 'polite' }, t('loading')),
      children);
  }

  /** A placeholder row: real row class for geometry, no pointer affordance. */
  function SkeletonRow({ className, children }) {
    return h('div', { className: className + ' dti-skel-row', 'aria-hidden': 'true' }, children);
  }

  /** Brief card shape, shared by the board page and the report list. */
  function SkeletonBriefCards({ count }) {
    const cards = [];
    for (let index = 0; index < count; index += 1) {
      cards.push(h(SkeletonRow, { key: 'brief' + index, className: 'dti-brief-card' },
        h('span', { className: 'dti-brief-top' },
          h(SkeletonBlock, { width: 22, height: 22, radius: 6 }),
          h(SkeletonBlock, { width: 52, height: 18, radius: 999 }),
          h(SkeletonBlock, { width: 44, height: 12 }),
          h('span', { className: 'dti-brief-spacer' }),
          h(SkeletonBlock, { width: 48, height: 12 })),
        h(SkeletonBlock, { width: '62%', height: 16 }),
        h(SkeletonBlock, { width: '92%', height: 12 }),
        h(SkeletonBlock, { width: '76%', height: 12 })));
    }
    return h('div', { className: 'dti-brief-list' }, cards);
  }

  function BoardSkeleton({ railOpen = true }) {
    // Same three bands as the real board: the filter row over the stat strip,
    // then the reading column beside the rail.
    const filters = h('div', { className: 'dti-filter-row dti-board-filter', 'aria-hidden': 'true' },
      [0, 1, 2].map(index => h(SkeletonBlock, { key: 'filter' + index, width: 62, height: 26, radius: 999 })),
      h(SkeletonBlock, { width: 92, height: 26, radius: 999 }),
      h(SkeletonBlock, { width: 96, height: 26, radius: 999 }));
    const stats = [];
    for (let index = 0; index < 5; index += 1) {
      // Five counters: the strip is laid out for five, a sixth wrapped alone.
      stats.push(h('div', { key: 'stat' + index, className: 'dti-stat dti-skel-row', 'aria-hidden': 'true' },
        h(SkeletonBlock, { width: '46%', height: 11 }),
        h(SkeletonBlock, { width: '68%', height: 22 }),
        h(SkeletonBlock, { width: '58%', height: 11 })));
    }
    // The rail stacks two collapsible panels (health, notices); each mirrors the
    // real head (title + chevron) and its rows, so the placeholder keeps the
    // shape the loaded page paints.
    const railRows = (prefix, count) => {
      const rows = [];
      for (let index = 0; index < count; index += 1) {
        rows.push(h('div', { key: prefix + index, className: 'dti-health-row' },
          h(SkeletonBlock, { width: '56%', height: 11 }),
          h(SkeletonBlock, { width: 44, height: 10, className: 'dti-card-meta' })));
      }
      return rows;
    };
    const railPanel = (key, withGrid, rows) => h('div', { key, className: 'dti-railpanel dti-skel-row', 'aria-hidden': 'true' },
      h('div', { className: 'dti-railpanel-head' },
        h(SkeletonBlock, { width: 70, height: 12 }),
        h(SkeletonBlock, { width: 14, height: 12 })),
      withGrid
        ? h('div', { className: 'dti-health-grid' },
            h(SkeletonBlock, { width: 28, height: 11 }),
            h(SkeletonBlock, { width: '76%', height: 11 }))
        : null,
      rows);
    const rail = h('aside', { className: 'dti-rail', 'aria-hidden': 'true' },
      railPanel('health', true, railRows('issue', 3)),
      railPanel('notices', false, railRows('notice', 2)));

    return h(LoadingSkeleton, null,
      h('div', { className: 'dti-board-head' },
        filters,
        h('div', { className: 'dti-stats dti-stats-full', 'aria-hidden': 'true' }, stats)),
      h('div', { className: 'dti-split', 'data-rail': railOpen === true ? 'open' : 'closed' },
        h('div', { className: 'dti-split-main' },
          h('div', { className: 'dti-reports-page' },
            h('div', { 'aria-hidden': 'true' }, h(SkeletonBriefCards, { count: 5 })))),
        h('div', { className: 'dti-split-rail', hidden: railOpen !== true }, rail)));
  }

  function TasksSkeleton() {
    // The real list is a bordered table: one header band, then task rows whose
    // grid comes from .dti-task-row, the same class the live rows use.
    const rows = [];
    for (let index = 0; index < 6; index += 1) {
      rows.push(h(SkeletonRow, { key: 'row' + index, className: 'dti-task-row' },
        h(SkeletonBlock, { width: 16, height: 16, radius: 4 }),
        h(SkeletonBlock, { width: 32, height: 32, radius: 8 }),
        h(SkeletonBlock, { width: '78%', height: 13 }),
        h(SkeletonBlock, { width: '64%', height: 11 }),
        h(SkeletonBlock, { width: '56%', height: 11 }),
        h(SkeletonBlock, { width: 56, height: 22, radius: 999 })));
    }
    return h(LoadingSkeleton, null,
      h('div', { className: 'dti-page-body' },
        h('div', { className: 'dti-filter-row', 'aria-hidden': 'true' },
          [0, 1, 2].map(index => h(SkeletonBlock, { key: 'chip' + index, width: 58, height: 26, radius: 999 })),
          h(SkeletonBlock, { width: 220, height: 26, radius: 8 })),
        h('div', { className: 'dti-table' },
          // Six cells, like the live header: the grid it sits in has six tracks,
          // so four blocks would leave the last two columns empty.
          h('div', { className: 'dti-table-head', 'aria-hidden': 'true' },
            h(SkeletonBlock, { width: 14, height: 14, radius: 4 }),
            h(SkeletonBlock, { width: 24, height: 12 }),
            h(SkeletonBlock, { width: '70%', height: 11 }),
            h(SkeletonBlock, { width: '64%', height: 11 }),
            h(SkeletonBlock, { width: '58%', height: 11 }),
            h(SkeletonBlock, { width: 44, height: 11 })),
          rows)));
  }

  /**
   * One run row placeholder. It mirrors RunRow's own nesting — .dti-run-summary
   * carries the padding, .dti-run-main holds the title and meta lines — because
   * .dti-card.dti-run-row sets padding: 0 for the live row's inner layout.
   */
  function SkeletonRunRow() {
    return h(SkeletonRow, { className: 'dti-card dti-run-row' },
      h('div', { className: 'dti-run-summary' },
        h('div', { className: 'dti-run-main' },
          h('div', { className: 'dti-run-titleline' },
            h(SkeletonBlock, { width: 168, height: 12 }),
            h(SkeletonBlock, { width: 52, height: 16, radius: 999 })),
          h('div', { className: 'dti-run-metaline' },
            h(SkeletonBlock, { width: 86, height: 10 }),
            h(SkeletonBlock, { width: 58, height: 10 }),
            h(SkeletonBlock, { width: 104, height: 10 }))),
        h('div', { className: 'dti-run-headactions' },
          h(SkeletonBlock, { width: 64, height: 26, radius: 999 }))));
  }

  function RunsSkeleton() {
    // Only the run list is placeholder. The calendar and the filter chips above
    // read their own endpoints and are already painted, so a placeholder for
    // them would paint a second, fake copy underneath the real thing.
    const runRows = [];
    for (let index = 0; index < 5; index += 1) {
      runRows.push(h(SkeletonRunRow, { key: 'run' + index }));
    }
    return h(LoadingSkeleton, null,
      h('div', { className: 'dti-run-flat', 'aria-hidden': 'true' }, runRows));
  }

  function ReportsSkeleton() {
    return h(LoadingSkeleton, null,
      h('div', { className: 'dti-reports-page' },
        h('div', { 'aria-hidden': 'true' }, h(SkeletonBriefCards, { count: 4 }))));
  }

  function DetailSkeleton() {
    // Serves both detail panes: the runs tab lists run rows, the notices tab
    // lists notice rows under the same short head.
    const rows = [];
    for (let index = 0; index < 4; index += 1) {
      rows.push(h(SkeletonRunRow, { key: 'line' + index }));
    }
    return h(LoadingSkeleton, null, h('div', { className: 'dti-detail-pane' }, rows));
  }

  function ReportViewSkeleton() {
    // The detail view is a newspaper front page: a centred masthead over a
    // double rule, an edition line, then flowing columns of stories. The
    // placeholder mirrors that shape so replacing it does not reflow the page.
    // Each column carries a ruled heading and a run of stories, because a short
    // stub of bars in a tall frame reads as a rendering bug: the real page is a
    // full screen of prose, so the placeholder fills the same height.
    const story = (column, index, lineCount) =>
      h('div', { key: 'story' + column + '-' + index, className: 'dti-skel-story' },
        h(SkeletonBlock, { width: index % 2 === 0 ? '92%' : '84%', height: 12 }),
        ...Array.from({ length: lineCount }, (_, line) =>
          h(SkeletonBlock, { key: 'l' + column + '-' + index + '-' + line, width: line === lineCount - 1 ? '62%' : '96%', height: 9 })));
    // Story lengths vary so the column reads as an edited page, not a table.
    // Six stories per column fills the detail frame (100vh - 150px) at the
    // common window heights without leaving a visible gap under the fold.
    const LENGTHS = [
      [5, 4, 3, 5, 3, 4],
      [4, 5, 4, 3, 4, 4],
      [5, 3, 4, 5, 3, 4],
    ];
    const column = (index) =>
      h('div', { key: 'col' + index, className: 'dti-skel-column' },
        h(SkeletonBlock, { width: index === 0 ? '52%' : '64%', height: 15, className: 'dti-skel-coltitle' }),
        ...LENGTHS[index].map((lineCount, storyIndex) => story(index, storyIndex, lineCount)));
    return h(LoadingSkeleton, null,
      h('div', { className: 'dti-report-frame dti-report-frame-page dti-skel-frame', 'aria-hidden': 'true' },
        h('div', { className: 'dti-skel-masthead' },
          h(SkeletonBlock, { width: '54%', height: 34, className: 'dti-skel-title' }),
          h(SkeletonBlock, { width: '30%', height: 10 }),
          h(SkeletonBlock, { width: '22%', height: 9 })),
        h('div', { className: 'dti-skel-columns' },
          column(0), column(1), column(2))));
  }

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

  /**
   * One trigger control, built on the host's Menu primitive — the same component
   * the reference plugin uses. Options keep this file's shape (`checked`, `sub`);
   * Menu takes `selectedId`/`selectedIds` and `submenu`, so they are mapped here.
   * The primitive already owns outside-click, Escape and submenu placement.
   */
  function TriggerMenu({ label, display, options, multiple, onPick }) {
    const [open, setOpen] = React.useState(false);
    const items = options.map(option => option.separator === true
      ? { type: 'separator', id: String(option.value) }
      : {
          id: String(option.value),
          label: option.label,
          ...(Array.isArray(option.sub)
            ? { submenu: option.sub.map(item => ({ id: String(item.value), label: item.label })) }
            : {}),
        });
    const selected = options.filter(option => option.checked === true).map(option => String(option.value));
    const selection = multiple ? { selectedIds: selected } : { selectedId: selected[0] };
    return h('div', { className: 'dti-trig-field' },
      h('span', { className: 'dti-trig-label' }, label),
      h(Menu, {
        open,
        anchor: h('button', {
          type: 'button',
          className: 'dti-trig-btn',
          'aria-haspopup': 'menu',
          'aria-expanded': open === true ? 'true' : 'false',
          'aria-label': label + '：' + display,
          title: display,
          onClick: () => setOpen(current => !current),
        },
        h('span', { className: 'dti-trig-value' }, display),
        h('span', { className: 'dti-trig-caret' }, '▾')),
        items,
        ...selection,
        onSelect: id => { onPick(id); if (!multiple) setOpen(false); },
        onClose: () => setOpen(false),
        align: 'start',
        portal: true,
      }));
  }

  /**
   * The trigger card: two rows, label inline with its control. Row one holds the
   * cadence (with weekly days or a monthly day when needed); row two holds the
   * clock and then the time zone, which reads as "when, then where". Shared by
   * the task config page and the new-task dialog so both read the same and only
   * one place changes.
   */
  function TriggerEditor({ freq, time, timeZone, weekdays, dayOfMonth, patch, disabled }) {
    const freqLabel = t(freq === 'daily' ? 'freqDaily' : freq === 'weekly' ? 'freqWeekly'
      : freq === 'monthly' ? 'freqMonthly' : 'freqOnce');
    const freqMenu = h(TriggerMenu, {
      label: t('freqLabel'),
      display: freqLabel,
      options: [['daily', 'freqDaily'], ['weekly', 'freqWeekly'], ['monthly', 'freqMonthly'], ['once', 'freqOnce']]
        .map(([value, key]) => ({ value, label: t(key), checked: freq === value })),
      onPick: value => patch({ freq: value }),
    });

    // Same shortcuts the reference shows: a full week reads 每天, and the two
    // common subsets get their own words instead of a seven-item list.
    const weekSet = (Array.isArray(weekdays) ? weekdays : []).slice().sort((a, b) => a - b);
    // Folded by the shared helper so the picker and every other surface agree.
    const weekLabel = weekSet.length === 0 ? t('dayNone') : weekdayText(weekSet);
    const weekMenu = h(TriggerMenu, {
      label: t('weekdays'),
      display: weekLabel,
      multiple: true,
      options: [
        { value: '__workdays', label: t('dayWorkdays'), checked: weekSet.join(',') === '1,2,3,4,5' },
        { value: '__weekend', label: t('dayWeekend'), checked: weekSet.join(',') === '6,7' },
        { value: '__sep', separator: true },
      ].concat(WEEKDAYS.map(day => ({
        value: String(day.value),
        label: (COPY[locale()].weekdayNames || [])[day.value - 1] || day.label,
        checked: weekSet.includes(day.value),
      }))),
      onPick: value => {
        if (value === '__workdays') { patch({ weekdays: [1, 2, 3, 4, 5] }); return; }
        if (value === '__weekend') { patch({ weekdays: [6, 7] }); return; }
        const day = Number(value);
        if (!WEEKDAYS.some(item => item.value === day)) return;
        const next = weekSet.includes(day) ? weekSet.filter(item => item !== day) : weekSet.concat(day).sort((a, b) => a - b);
        // Never leave the list empty: a weekly task with no day cannot fire.
        if (next.length > 0) patch({ weekdays: next });
      },
    });

    const dayNumber = Number(dayOfMonth);
    const dayLabel = dayOfMonth === 'last' ? t('dayOfMonthLast')
      : dayNumber === 1 ? t('dayFirst')
        : dayNumber === 15 ? t('dayMidMonth')
          : t('dayOfMonthItem', { day: dayNumber });
    const dayMenu = h(TriggerMenu, {
      label: t('dayOfMonth'),
      display: dayLabel,
      options: [
        { value: '1', label: t('dayFirst'), checked: dayNumber === 1 },
        { value: '15', label: t('dayMidMonth'), checked: dayNumber === 15 },
        { value: 'last', label: t('dayOfMonthLast'), checked: dayOfMonth === 'last' },
        {
          value: '__custom', label: t('dayCustom'),
          // The row itself reads as selected for a custom day, exactly like the
          // reference: 1 号 / 月中 / 月末 keep their own rows.
          checked: dayOfMonth !== 'last' && dayNumber !== 1 && dayNumber !== 15,
          sub: MONTH_DAYS.map(day => ({
            value: String(day), label: t('dayOfMonthItem', { day }),
            checked: dayOfMonth !== 'last' && dayNumber === day,
          })),
        },
      ],
      onPick: value => {
        // '__custom' only opens the submenu; a real day arrives from the submenu.
        if (value === '__custom') return;
        patch({ dayOfMonth: value === 'last' ? 'last' : Number(value) });
      },
    });

    return h('div', { className: 'dti-trig-card' + (disabled === true ? ' dti-trig-card-off' : '') },
      h('div', { className: 'dti-trig-row' },
        h('div', { className: 'dti-trig-pair' },
          freqMenu,
          freq === 'weekly' ? weekMenu : null,
          freq === 'monthly' ? dayMenu : null)),
      h('div', { className: 'dti-trig-row' },
        h('div', { className: 'dti-trig-clock' },
          h('div', { className: 'dti-trig-field' },
            h('span', { className: 'dti-trig-label' }, t('timeLabel')),
            h('input', {
              className: 'dti-input dti-input-time dti-trig-time', type: 'time', value: time,
              disabled: disabled === true,
              onChange: event => patch({ time: event.target.value }),
            }))),
        h('div', { className: 'dti-trig-zone' },
          h(TriggerMenu, {
            label: t('timeZone'),
            display: timeZone,
            options: TIMEZONES.map(zone => ({ value: zone, label: zone, checked: zone === timeZone })),
            onPick: value => patch({ timeZone: value }),
          }))));
  }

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
        setError(cancelMessage(e));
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

  /**
   * Templates are a section under the task list, not its own tab: CapGen puts
   * them there because adding a template is the main way a task gets created.
   * Rendered as a grid of cards so a two-line summary does not get truncated
   * into a single row.
   */
  /** Create a custom task from scratch, mirroring CapGen's NewTaskModal. */
  function NewTaskModal({ open, onClose, onCreated }) {
    const cats = COPY[locale()].categories || {};
    const workspacesState = useEndpoint('/workspaces', 0);
    const modesState = useEndpoint('/modes', 0);
    const [title, setTitle] = React.useState('');
    const [description, setDescription] = React.useState('');
    const [instruction, setInstruction] = React.useState('');
    const [freq, setFreq] = React.useState('daily');
    const [time, setTime] = React.useState('09:00');
    const [timeZone, setTimeZone] = React.useState('Asia/Shanghai');
    const [weekdays, setWeekdays] = React.useState([1]);
    const [dayOfMonth, setDayOfMonth] = React.useState(1);
    const [workspace, setWorkspace] = React.useState('');
    const [workspaceTitle, setWorkspaceTitle] = React.useState('');
    // Mirrors the config page: the dialog opens on the configured default
    // workspace, but an untouched prefill still creates a "follow default" task.
    const workspacePrefilled = React.useRef(false);
    const workspaceTouched = React.useRef(false);
    const [mode, setMode] = React.useState('dsh-dti-intel');
    const [category, setCategory] = React.useState('research');
    const [limits, setLimits] = React.useState({
      runTimeoutMinutes: 60, idleTimeoutMinutes: 5, maxSteps: 300, maxToolCalls: 1200,
    });
    // Same four switches the config page owns; they are independent there, so
    // they stay independent here.
    const [notify, setNotify] = React.useState({ inApp: true, onFailure: true, onSuccess: true, feishu: true });
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState('');
    // Field errors only surface after the field is blurred or the user submits,
    // so a fresh dialog does not open covered in red.
    const [touched, setTouched] = React.useState({});

    React.useEffect(() => {
      if (!open) return;
      setTitle(t('newTaskDefaultTitle'));
      setDescription('');
      setInstruction('');
      setFreq('daily');
      setTime('09:00');
      setTimeZone('Asia/Shanghai');
      setWeekdays([1]);
      setDayOfMonth(1);
      setWorkspace('');
      setWorkspaceTitle('');
      workspacePrefilled.current = false;
      workspaceTouched.current = false;
      setMode('dsh-dti-intel');
      setCategory('research');
      setLimits({ runTimeoutMinutes: 60, idleTimeoutMinutes: 5, maxSteps: 300, maxToolCalls: 1200 });
      setNotify({ inApp: true, onFailure: true, onSuccess: true, feishu: true });
      setBusy(false);
      setError('');
      setTouched({});
    }, [open]);

    React.useEffect(() => {
      if (!open || workspacePrefilled.current) return;
      const data = workspacesState.data;
      if (!data) return;
      workspacePrefilled.current = true;
      if (workspaceTouched.current || workspace) return;
      const defaultId = typeof data.defaultWorkspace === 'string' ? data.defaultWorkspace : '';
      if (!defaultId) return;
      const rows = Array.isArray(data.workspaces) ? data.workspaces : [];
      const hit = rows.find(row => String(row.id) === defaultId);
      setWorkspace(defaultId);
      setWorkspaceTitle(hit ? String(hit.title || hit.path || defaultId) : defaultId);
    }, [open, workspacesState.data, workspace]);

    if (!open) return null;

    const issues = {};
    if (title.trim().length === 0) issues.title = t('titleRequired');
    if (instruction.trim().length === 0) issues.instruction = t('instructionRequired');
    const errorFor = field => (touched[field] === true ? issues[field] : undefined);
    const touch = field => setTouched(current => (current[field] === true ? current : { ...current, [field]: true }));

    const create = async () => {
      if (Object.keys(issues).length > 0) { setTouched({ title: true, instruction: true }); return; }
      setBusy(true); setError('');
      try {
        const created = await postJson('/task/create', {
          title: title.trim(),
          description: description.trim(),
          instruction: instruction.trim(),
          category,
          mode,
          // An untouched prefill keeps the task on "follow the default workspace".
          workspace: workspaceTouched.current ? workspace : '',
          workspaceTitle: workspaceTouched.current ? workspaceTitle : '',
          limits,
          trigger: {
            cadence: freq,
            time,
            timeZone,
            ...(freq === 'weekly' ? { weekdays } : {}),
            ...(freq === 'monthly' ? { dayOfMonth } : {}),
          },
          notifications: notify,
        });
        // Every write endpoint answers `{ ok: true, task }`.
        onCreated && onCreated(created.task || null);
      } catch (failure) {
        setError(failure.message || t('createFailed'));
      } finally { setBusy(false); }
    };

    const patchTrigger = partial => {
      if (partial.freq !== undefined) setFreq(partial.freq);
      if (partial.time !== undefined) setTime(partial.time);
      if (partial.timeZone !== undefined) setTimeZone(partial.timeZone);
      if (partial.weekdays !== undefined) setWeekdays(partial.weekdays);
      if (partial.dayOfMonth !== undefined) setDayOfMonth(partial.dayOfMonth);
    };

    const workspaceRows = workspacesState.data && Array.isArray(workspacesState.data.workspaces)
      ? workspacesState.data.workspaces : [];
    const defaultWorkspaceId = workspacesState.data && typeof workspacesState.data.defaultWorkspace === 'string'
      ? workspacesState.data.defaultWorkspace : '';
    const modeRows = modesState.data && Array.isArray(modesState.data.modes) ? modesState.data.modes : [];
    // Same fallback the config page uses: never render a blank select when the
    // stored mode is missing from the roster.
    const modeOptions = modeRows.slice();
    if (mode && !modeOptions.some(row => String(row.id) === String(mode))) modeOptions.push({ id: mode, title: mode });
    const workspaceOptionLabel = row => {
      const text = row.title || row.path || String(row.id);
      return String(row.id) === defaultWorkspaceId ? text + '（' + t('defaultTag') + '）' : text;
    };

    // The same bounds the config page shows; the server clamps anyway.
    const limitFields = [
      ['runTimeoutMinutes', t('runTimeout'), 5, 120], ['idleTimeoutMinutes', t('idleTimeout'), 1, 30],
      ['maxSteps', t('maxSteps'), 100, 2000], ['maxToolCalls', t('maxToolCalls'), 100, 5000],
    ].map(([key, label, min, max]) => h('label', { key, className: 'dti-field' },
      h('span', { className: 'dti-field-label' }, label,
        h('span', { className: 'dti-count' }, min + '–' + max)),
      h('input', {
        className: 'dti-input', type: 'number', value: limits[key], min, max,
        onChange: event => setLimits(current => ({ ...current, [key]: Number(event.target.value) })),
      })));

    const titleError = errorFor('title');
    const instructionError = errorFor('instruction');

    // The dialog mirrors the config page: same field shell, same two-column
    // split (instruction left, execution picks and trigger right), same
    // components. Title and category share the first row there too.
    const titleField = h('label', { className: 'dti-field' },
      h('span', { className: 'dti-field-label' },
        t('taskTitle'),
        h('span', { className: 'dti-count' }, String(title.length) + '/120')),
      h('input', {
        className: 'dti-input', value: title, maxLength: 120,
        placeholder: t('titlePlaceholder'), 'aria-label': t('taskTitle'),
        'aria-invalid': titleError ? 'true' : undefined,
        onChange: event => setTitle(event.target.value),
        onBlur: () => touch('title'),
      }),
      titleError ? h('span', { className: 'dti-field-error', role: 'alert' }, titleError) : null);

    const categoryField = h('label', { className: 'dti-field' },
      h('span', { className: 'dti-field-label' }, t('categoryField')),
      h('select', {
        className: 'dti-select dti-select-block', value: category,
        onChange: event => setCategory(event.target.value),
      },
      Object.keys(cats).map(key => h('option', { key, value: key }, cats[key]))));

    const descriptionField = h('label', { className: 'dti-field' },
      h('span', { className: 'dti-field-label' },
        t('descriptionField'),
        h('span', { className: 'dti-count' }, String(description.length) + '/500')),
      h('textarea', {
        className: 'dti-textarea dti-textarea-sm', rows: 1, value: description, maxLength: 500,
        placeholder: t('descriptionPlaceholder'),
        onChange: event => setDescription(event.target.value),
      }));

    // The config page edits the order in a plain-text editor inside a rounded
    // shell; the dialog uses the same editor so a paste behaves the same way.
    const promptField = h('div', { className: 'dti-field dti-field-grow' },
      h('span', { className: 'dti-field-label' }, t('instructionField')),
      h('div', { className: 'dti-promptbox', 'data-invalid': instructionError ? 'true' : undefined },
        h(PlainTextEditor, {
          className: 'dti-prompt-editor', value: instruction,
          placeholder: t('instructionPlaceholder'), ariaLabel: t('instructionField'),
          invalid: instructionError ? true : undefined,
          onChange: next => setInstruction(next),
          onBlur: () => touch('instruction'),
        })),
      instructionError ? h('span', { className: 'dti-field-error', role: 'alert' }, instructionError) : null);

    // Same row as the config page: workspace and mode side by side.
    const workspaceFields = h('div', { className: 'dti-field-row' },
      h('label', { className: 'dti-field' },
        h('span', { className: 'dti-field-label' }, t('workspace')),
        h('select', {
          className: 'dti-select dti-select-block', value: workspace,
          onChange: event => {
            const hit = workspaceRows.find(row => String(row.id) === event.target.value);
            workspaceTouched.current = true;
            setWorkspace(event.target.value);
            setWorkspaceTitle(hit ? String(hit.title || hit.path || '') : '');
          },
        },
        h('option', { value: '' }, t('followDefault')),
        workspaceRows.map(row => h('option', { key: String(row.id), value: String(row.id) }, workspaceOptionLabel(row))))),
      h('label', { className: 'dti-field' },
        h('span', { className: 'dti-field-label' }, t('mode')),
        h('select', {
          className: 'dti-select dti-select-block', value: mode,
          onChange: event => setMode(event.target.value),
        },
        modeOptions.map(row => h('option', { key: String(row.id), value: String(row.id) },
          modeTitle(row.id, row.title))))));

    // Shared with the config page: the trigger card is the same component, so
    // both surfaces read identically and only one place changes.
    const triggerCard = h('div', { className: 'dti-form-card' },
      h('div', { className: 'dti-field' },
        h('span', { className: 'dti-field-label' }, t('trigger')),
        h(TriggerEditor, { freq, time, timeZone, weekdays, dayOfMonth, patch: patchTrigger, disabled: busy })));

    const limitsField = h('details', { className: 'dti-advanced' },
      h('summary', { className: 'dti-field-label' }, t('advanced')),
      h('div', { className: 'dti-limit-grid' }, limitFields));

    const notifyRows = [['inApp', t('notifyInApp')], ['onFailure', t('notifyOnFailure')],
      ['onSuccess', t('notifyOnSuccess')], ['feishu', t('notifyFeishu')]].map(([key, label]) =>
      h('div', { key, className: 'dti-notify-row' },
        h('span', { className: 'dti-notify-label' }, label),
        h(Switch, {
          checked: notify[key] === true,
          onChange: value => setNotify(current => ({ ...current, [key]: value })),
          label,
        })));

    return h('div', {
      className: 'dti-modal-backdrop',
      onMouseDown: event => { if (!busy && event.target === event.currentTarget) onClose(); },
    },
    h('div', { className: 'dti-modal dti-modal-new', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('newTaskTitle') },
      h('div', { className: 'dti-modal-head' },
        h('h2', { className: 'dti-detail-title' }, t('newTaskTitle')),
        h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button', onClick: onClose, 'aria-label': t('cancel') }, '×')),
      h('div', { className: 'dti-form-grid' },
        h('div', { className: 'dti-form-headrow' }, titleField, categoryField),
        h('div', { className: 'dti-form-span' }, descriptionField),
        h('div', { className: 'dti-form-split' },
          promptField,
          h('div', { className: 'dti-form-side' }, workspaceFields, triggerCard)),
        h('div', { className: 'dti-form-span' }, limitsField)),
      h('div', { className: 'dti-form-section' },
        h('div', { className: 'dti-section-label' }, t('notifySection')),
        notifyRows,
        notify.feishu ? h('div', { className: 'dti-form-note' }, t('notifyFeishuHint')) : null),
      error ? h('div', { className: 'dti-action-error', role: 'alert' }, error) : null,
      h('div', { className: 'dti-modal-actions' },
        h(UiButton, { className: 'dti-btn', type: 'button', onClick: onClose, disabled: busy }, t('cancel')),
        h(UiButton, { className: 'dti-btn dti-btn-primary', type: 'button', onClick: create, disabled: busy },
          busy ? t('creating') : t('create')))));
  }

  // The catalog is the dormant slice of the task table, so a card is just a
  // task row. Opening it goes to the shared detail view.
  function TemplatesSection({ version, onRefresh, onOpen }) {
    const state = useEndpoint('/templates', version);
    if (state.status === 'error' && !state.data) return null;
    const templates = state.data && Array.isArray(state.data.templates) ? state.data.templates : [];
    return h('div', { className: 'dti-tpl-section' },
      h('div', { className: 'dti-section-label' }, t('sectionTemplates')),
      templates.length === 0
        // Every template is already in use: say so, otherwise the section looks
        // broken rather than finished.
        ? h('div', { className: 'dti-empty-hint' }, state.data?.total > 0 ? t('allTemplatesAdded') : t('noTemplatesHint'))
        : h('div', { className: 'dti-tpl-grid' }, templates.map(tpl => h('div', { key: tpl.id, className: 'dti-tpl-card' },
            h('button', {
              className: 'dti-tpl-main', type: 'button',
              onClick: () => onOpen && onOpen(tpl),
              'aria-label': tpl.title,
            },
              h('div', { className: 'dti-tpl-head' },
                h(KindIcon, { category: taskCategory(tpl), size: 'sm' }),
                h('span', { className: 'dti-tpl-title' }, tpl.title),
                // Same category chip the task row draws: one value drives both
                // the tile colour and the label, so a template never reads as
                // "daily" just because the row carries no cadence field.
                h('span', { className: 'dti-cat dti-cat-' + taskCategory(tpl) },
                  (COPY[locale()].categories || {})[taskCategory(tpl)] || taskCategory(tpl))),
              h('div', { className: 'dti-tpl-summary' }, tpl.description || '—')),
            h('div', { className: 'dti-tpl-foot' },
              h('span', { className: 'dti-card-meta' }, [tpl.origin === 'builtin' ? t('builtin') : t('manual'), scheduleLine(tpl)].filter(Boolean).join(' · ')),
              h(ActionButton, {
                label: '+ ' + t('addTemplate'), primary: true,
                onClick: () => addTemplateDirect(tpl, onRefresh),
              }))))));
  }

  /**
   * Add a template straight from its card: the server fills the schedule,
   * body and title from the template file. The card's title/summary area
   * still opens the detail view (配置 → 添加) for anyone who wants to review
   * or adjust it first.
   */
  async function addTemplateDirect(tpl, onRefresh) {
    // A dormant row carries `builtin_` in its own id; the route looks the
    // template up by its canonical id (the source file's id).
    await postJson('/task/from-template', { templateId: tpl.sourceBuiltinId || tpl.id });
    onRefresh && onRefresh();
  }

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
