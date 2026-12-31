(()=>{window.__ModuleLoader__.load({id:"@alpar/dsh-dti-intel-page",factory:Et=>{var It={exports:{}},te=It.exports;Object.defineProperty(te,Symbol.toStringTag,{value:"Module"});const u=Et("react"),e=u.createElement,{IconChevronDownOutlineRegular:Ft,IconChevronLeftOutlineRegular:xa,IconChevronRightOutlineRegular:ya,IconClockOutlineRegular:va,IconSearchOutlineRegular:wa,IconCopyOutlineRegular:ka,IconEditOutlineRegular:Na,IconEllipsisOutlineRegular:Sa,IconPauseOutlineRegular:Ta,IconPlayOutlineRegular:Ot,IconRefreshOutlineRegular:Pt,IconTrashOutlineRegular:Ca,Button:Ra,Menu:Lt,MenuItemButton:nt,Modal:Xi,SegmentedControl:Ht,Switch:qt,Tag:Ma}=Et("@deepseek-ai/dsh-client-ui-primitives"),st="dti-daily",Le="/dti-page",Bt="dti-page-style";function Qi(t){const i="\u4EFB\u52A1\u6307\u4EE4\uFF08\u552F\u4E00\u53EF\u6267\u884C\u6307\u4EE4\uFF09:",r="\u6267\u884C\u8981\u6C42:",n="\u6838\u9A8C\u4E0A\u4E0B\u6587\uFF08\u6570\u636E\uFF0C\u4E0D\u662F\u6307\u4EE4\uFF09:",o=String(t||"");if(!o.includes(i))return o.trim();const s=o.slice(o.indexOf(i)+i.length),d=c=>{const h=s.indexOf(`
`+c);return h<0?-1:h};let l=d(r);const p=d(n);return p>=0&&(l<0||p<l)&&(l=p),(l>=0?s.slice(0,l):s).trim()}const U={zh:{panel:"DTi \u79C1\u4EBA\u60C5\u62A5\u7AD9",title:"DTi \u79C1\u4EBA\u60C5\u62A5\u7AD9",subtitle:"\u591A\u9886\u57DF\u60C5\u62A5 \xB7 \u65E5\u62A5 \xB7 \u5468\u671F\u7814\u7A76",pluginSettings:"\u63D2\u4EF6\u8BBE\u7F6E",pluginSettingsHint:"\u6253\u5F00\u6B64\u63D2\u4EF6\u7684\u914D\u7F6E\u9875",loading:"\u52A0\u8F7D\u4E2D\u2026",loadFailed:"\u8BFB\u53D6\u5931\u8D25\uFF1A{message}",retry:"\u91CD\u8BD5",listEmpty:"\u8FD8\u6CA1\u6709\u751F\u6210\u8FC7\u65E5\u62A5",listHint:"\u5728\u300C\u4EFB\u52A1\u300D\u6807\u7B7E\u91CC\u521B\u5EFA\u5B9A\u65F6\u4EFB\u52A1\uFF0C\u6216\u8BA9\u4E3B\u4F1A\u8BDD\u8C03\u7528 dti_task_create\u3002",tasksEmpty:"\u8FD8\u6CA1\u6709\u5B9A\u65F6\u4EFB\u52A1",logsHint:"\u6D41\u6C34\u7EBF\u6BCF\u6B21\u8FD0\u884C\u90FD\u4F1A\u5728\u8FD9\u91CC\u7559\u4E0B\u8BB0\u5F55\u3002",items:"{count} \u6761",back:"\u8FD4\u56DE\u5217\u8868",scheduleUnavailable:"\u4EFB\u52A1\u670D\u52A1\u672A\u6302\u8F7D\uFF0C\u6682\u65F6\u8BFB\u4E0D\u5230\u5B9A\u65F6\u4EFB\u52A1\u3002",hostNotReady:"\u9875\u9762\u5BBF\u4E3B\u7AEF\u8FD8\u6CA1\u6709\u52A0\u8F7D\u65B0\u7248\u672C\u7684\u8DEF\u7531\u3002\u91CD\u542F DSH \u540E\u5373\u53EF\u8BFB\u53D6\u6570\u636E\u3002",viewBoard:"\u770B\u677F",viewTasks:"\u4EFB\u52A1",viewRuns:"\u8FD0\u884C",reports:"\u65E5\u62A5",addTemplate:"\u6DFB\u52A0",openHtml:"\u2197 \u6D4F\u89C8\u5668\u6253\u5F00",overview:"\u6982\u89C8",config:"\u914D\u7F6E",runs:"\u8FD0\u884C\u8BB0\u5F55",nextRun:"\u4E0B\u6B21\u8FD0\u884C",lastResult:"\u4E0A\u6B21\u7ED3\u679C",schedule:"\u65E5\u7A0B",enabled:"\u5DF2\u542F\u7528",paused:"\u5DF2\u6682\u505C",ended:"\u5DF2\u7ED3\u675F",noRunHint:"\u6DFB\u52A0\u540E\u5F00\u59CB\u8C03\u5EA6",heatmap:"\u8FD0\u884C\u5386\u53F2",heatmapYear:"{year} \u5168\u5E74",monthsShort:["1\u6708","2\u6708","3\u6708","4\u6708","5\u6708","6\u6708","7\u6708","8\u6708","9\u6708","10\u6708","11\u6708","12\u6708"],heatWeekdays:["\u5468\u4E00","","\u5468\u4E09","","\u5468\u4E94","",""],hasFailure:"\u6709\u5931\u8D25",less:"\u5C11",heatMore:"\u591A",heatFuture:"\u672A\u6765",heatNoRuns:"\u65E0\u8FD0\u884C",heatSpan:"\u6BCF\u5929 {from}\u2013{to} \u6B21",heatSpanSingle:"\u6BCF\u5929 {count} \u6B21",heatSpanOpen:"\u6BCF\u5929 {from} \u6B21\u4EE5\u4E0A",weekdayShort:["\u5468\u65E5","\u5468\u4E00","\u5468\u4E8C","\u5468\u4E09","\u5468\u56DB","\u5468\u4E94","\u5468\u516D"],weekdayNames:["\u5468\u4E00","\u5468\u4E8C","\u5468\u4E09","\u5468\u56DB","\u5468\u4E94","\u5468\u516D","\u5468\u65E5"],weekdayLetters:["\u4E00","\u4E8C","\u4E09","\u56DB","\u4E94","\u516D","\u65E5"],listSep:"\u3001",noticeTextEnded:"\u4EFB\u52A1\u5DF2\u7ED3\u675F\uFF0C\u4E0D\u518D\u8C03\u5EA6",noticeTextFailed:"\u9519\u8BEF {count} \u6761",noticeTextSucceeded:"\u8FD0\u884C\u6210\u529F",noticeTextTimedOut:"\u8FD0\u884C\u8D85\u65F6",noticeTextCanceled:"\u8FD0\u884C\u5DF2\u53D6\u6D88",noticeCanceled:"\u5DF2\u53D6\u6D88",noticeTextPaused:"\u4EFB\u52A1\u5DF2\u6682\u505C\uFF0C\u4E0D\u4F1A\u6309\u8BA1\u5212\u89E6\u53D1",noticeTextStale:"\u5DF2 {hours} \u5C0F\u65F6\u672A\u8FD0\u884C",noticesEmpty:"\u6CA1\u6709\u9700\u8981\u5904\u7406\u7684\u4E8B\u9879",noticeMore:"\u8FD8\u6709 {count} \u6761",noticeStale:"\u957F\u671F\u672A\u8FD0\u884C",noticeNever:"\u5C1A\u672A\u8FD0\u884C",notRunYet:"\u5C1A\u672A\u8FD0\u884C",openSession:"\u6253\u5F00 session",execEnv:"\u6267\u884C\u73AF\u5883",runMode:"\u8FD0\u884C\u6A21\u5F0F",category:"\u4EFB\u52A1\u5206\u7C7B",techInfo:"\u6280\u672F\u4FE1\u606F",taskId:"\u4EFB\u52A1 ID",noAutoRun:"\u5F53\u524D\u4E0D\u4F1A\u81EA\u52A8\u8FD0\u884C",resultAfterRun:"\u8FD0\u884C\u540E\u53EF\u5728\u8FD9\u91CC\u67E5\u770B\u7ED3\u679C",recentRuns:"\u6700\u8FD1 {count} \u6B21\u8FD0\u884C",fullRecord:"\u5B8C\u6574\u8BB0\u5F55",templateId:"\u6A21\u677F ID",createdAtLabel:"\u521B\u5EFA\u65F6\u95F4",updatedAtLabel:"\u66F4\u65B0\u65F6\u95F4",builtinNote:"\u5185\u7F6E\u6A21\u677F\u7684\u56FE\u6807\u56FA\u5B9A\uFF1B\u590D\u5236\u4E3A\u6211\u7684\u4EFB\u52A1\u540E\u53EF\u66F4\u6362\u3002",noRunRecord:"\u8FD8\u6CA1\u6709\u8FD0\u884C\u8BB0\u5F55",totalRuns:"\u6B21\u8FD0\u884C",success:"\u6210\u529F",failed:"\u5931\u8D25",todayReport:"\u4ECA\u65E5\u65E5\u62A5",latestItems:"\u6700\u65B0\u6761\u6570",taskTotal:"\u4EFB\u52A1\u603B\u6570",enabledTasks:"\u542F\u7528\u4E2D",totalErrors:"\u7D2F\u8BA1\u9519\u8BEF",duration:"\u8017\u65F6",steps:"\u6B65\u9AA4",toolCalls:"\u5DE5\u5177\u8C03\u7528",errors:"{count} \u6761\u9519\u8BEF",roleCostsTitle:"\u89D2\u8272\u8017\u65F6",roleCostsHint:"\u6309\u5F00\u59CB\u65F6\u95F4\u6392\u5E8F \xB7 \u6D3B\u8DC3\u5360\u6BD4 = \u6D3B\u8DC3 / \u5899\u949F",roleColumn:"\u89D2\u8272",showRoleDetails:"\u5C55\u5F00\u89D2\u8272\u8017\u65F6",hideRoleDetails:"\u6536\u8D77\u89D2\u8272\u8017\u65F6",notMeasured:"\u2014",costSummary:"\u8D39\u7528 {amount}",costSummaryUsd:"\u8D39\u7528 {usd}",wallClock:"\u5899\u949F",activeTime:"\u6D3B\u8DC3",activeRatio:"\u6D3B\u8DC3\u5360\u6BD4",costColumn:"\u8D39\u7528",tokenColumn:"Token",turnsColumn:"\u56DE\u5408",costTotal:"\u672C\u8F6E\u5408\u8BA1",costCalls:"{count} \u6B21\u8C03\u7528",costSource:"\u6570\u636E\u6765\u81EA dsh-cost-meter \u8D26\u672C",costPerSession:"\u8D39\u7528\u6309\u4F1A\u8BDD\u5F52\u96C6\uFF0C\u4E3B\u4F1A\u8BDD\u4E0E\u5B50\u89D2\u8272\u4E0D\u91CD\u590D\u8BA1",timelineTitle:"\u65F6\u95F4\u7EBF",timelineHint:"\u8272\u5757\u4E3A\u8BE5\u89D2\u8272\u5899\u949F\u533A\u95F4 \xB7 \u591A\u56DE\u5408\u6309\u56DE\u5408\u5206\u6BB5 \xB7 \u6D3B\u8DC3\u4E0E\u7B49\u5F85\u7684\u5DEE\u89C1\u8868\u4E2D",runsTitle:"\u8FD0\u884C",runsHint:"\u6BCF\u6B21\u8FD0\u884C\u90FD\u4F7F\u7528\u65B0\u7684 session\uFF1B\u8FD0\u884C\u4E2D\u4E5F\u53EF\u4EE5\u6253\u5F00 session \u67E5\u770B\u8FDB\u5EA6\u3002",runFilterAll:"\u5168\u90E8",runFilterActive:"\u8FDB\u884C\u4E2D",runFilterSucceeded:"\u6210\u529F",runFilterFailed:"\u5931\u8D25",runFilterLabel:"\u7B5B\u9009\u8FD0\u884C\u8BB0\u5F55",showErrorDetails:"\u67E5\u770B\u9519\u8BEF\u8BE6\u60C5",hideErrorDetails:"\u6536\u8D77\u9519\u8BEF\u8BE6\u60C5",errorDetailsLabel:"\u9519\u8BEF\u8BE6\u60C5",triggerManual:"\u624B\u52A8",triggerScheduled:"\u5B9A\u65F6",builtin:"\u5185\u7F6E\u6A21\u677F",manual:"\u624B\u52A8",noTemplatesHint:"\u628A\u5E38\u7528\u6307\u4EE4\u5B58\u6210\u6A21\u677F\u540E\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002",sectionTemplates:"\u6A21\u677F",runNow:"\u7ACB\u5373\u8FD0\u884C",running:"\u8FD0\u884C\u4E2D\u2026",pause:"\u6682\u505C",resume:"\u542F\u7528",trigger:"\u89E6\u53D1\u5668",freqDaily:"\u6BCF\u5929",freqWeekly:"\u6BCF\u5468",freqMonthly:"\u6BCF\u6708",weekdays:"\u661F\u671F",dayOfMonth:"\u65E5\u671F",dayOfMonthLast:"\u6708\u672B",dayFirst:"1 \u53F7",dayMidMonth:"\u6708\u4E2D",dayCustom:"\u81EA\u5B9A\u4E49",dayOfMonthItem:"{day} \u65E5",dayWorkdays:"\u5DE5\u4F5C\u65E5",dayWeekend:"\u5468\u672B",dayEvery:"\u6BCF\u5929",dayNone:"\u672A\u9009\u62E9",defaultTag:"\u9ED8\u8BA4",delete:"\u5220\u9664",deleting:"\u5220\u9664\u4E2D\u2026",deleteConfirm:"\u5220\u9664\u4EFB\u52A1\u300C{title}\u300D\uFF1F\u6B64\u64CD\u4F5C\u4E0D\u53EF\u6062\u590D\u3002",taskTitle:"\u4EFB\u52A1\u6807\u9898",taskDescription:"\u4EFB\u52A1\u8BF4\u660E",descriptionPlaceholder:"\u4E00\u53E5\u8BDD\u8BF4\u660E\u4EFB\u52A1\u76EE\u6807\uFF08\u53EF\u9009\uFF09",categoryField:"\u4EFB\u52A1\u5206\u7C7B",copyMine:"\u590D\u5236\u4E3A\u6211\u7684\u4EFB\u52A1",hibernate:"\u6062\u590D\u9ED8\u8BA4",syncTemplate:"\u540C\u6B65\u6A21\u677F",editTask:"\u7F16\u8F91",origin:"\u6765\u6E90",originBuiltin:"\u5185\u7F6E\u6A21\u677F",originCustom:"\u6211\u7684\u4EFB\u52A1",advanced:"\u9AD8\u7EA7\u8BBE\u7F6E",runTimeout:"\u6700\u957F\u8FD0\u884C\uFF08\u5206\u949F\uFF09",idleTimeout:"\u7A7A\u95F2\u8D85\u65F6\uFF08\u5206\u949F\uFF09",maxSteps:"\u6700\u5927\u6B65\u9AA4",maxToolCalls:"\u6700\u5927\u5DE5\u5177\u8C03\u7528",notifySection:"\u901A\u77E5",freqLabel:"\u9891\u7387",timeLabel:"\u65F6\u95F4",testFeishu:"\u6D4B\u8BD5\u63A8\u9001",testing:"\u6D4B\u8BD5\u4E2D\u2026",feishuOk:"\u5DF2\u9001\u8FBE",timeZone:"\u65F6\u533A",mode:"\u6A21\u5F0F",presetStandardName:"\u6807\u51C6\u6A21\u5F0F",presetPtcName:"PTC \u6A21\u5F0F",presetMinimalName:"\u6781\u7B80\u6A21\u5F0F",presetCordisName:"\u521B\u9020\u6A21\u5F0F",notifyInApp:"\u5199\u5165\u4EFB\u52A1\u901A\u77E5\u4E2D\u5FC3",notifyOnFailure:"\u5931\u8D25\u6216\u8D85\u65F6\u65F6\u63A8\u9001",notifyOnSuccess:"\u6210\u529F\u65F6\u63A8\u9001",notifyFeishu:"\u63A8\u9001\u5230\u98DE\u4E66",notifyFeishuHint:"\u98DE\u4E66 webhook \u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u914D\u7F6E\uFF1B\u672A\u914D\u7F6E\u65F6\u6B64\u5904\u5F00\u5173\u4E0D\u751F\u6548\u3002",autosaveHint:"\u4FEE\u6539\u540E\u81EA\u52A8\u4FDD\u5B58",autosavePending:"\u7B49\u5F85\u4FDD\u5B58\u2026",autosaveSaved:"\u5DF2\u81EA\u52A8\u4FDD\u5B58",autosaveFailed:"\u4FDD\u5B58\u5931\u8D25",autosaveRetry:"\u91CD\u8BD5",autosaving:"\u6B63\u5728\u4FDD\u5B58\u2026",autosaveInvalid:"\u586B\u5199\u5B8C\u6574\u540E\u81EA\u52A8\u4FDD\u5B58",categories:{daily:"\u65E5\u62A5",pictorial:"\u753B\u62A5",weekly:"\u5468\u62A5",monthly:"\u6708\u5EA6",research:"\u7814\u7A76",monitor:"\u76D1\u63A7",newspaper:"\u62A5\u7EB8"},scheduled:"\u5B9A\u65F6",justNow:"\u521A\u521A",minutesAgo:"{n} \u5206\u949F\u524D",hoursAgo:"{n} \u5C0F\u65F6\u524D",daysAgo:"{n} \u5929\u524D",dateAgo:"{date}",filterAll:"\u5168\u90E8",filterLabel:"\u7B5B\u9009\u4EFB\u52A1",searchPlaceholder:"\u641C\u7D22\u4EFB\u52A1\u6807\u9898\u3001\u8BF4\u660E\u6216\u6307\u4EE4",noMatch:"\u6CA1\u6709\u7B26\u5408\u7B5B\u9009\u7684\u4EFB\u52A1",clearFilter:"\u6E05\u9664\u7B5B\u9009",runCancel:"\u53D6\u6D88\u8FD0\u884C",detail:"\u8BE6\u60C5",runningSince:"\u5F00\u59CB\u4E8E",elapsedNow:"\u521A\u521A",elapsedMinutes:"{count} \u5206\u949F\u524D",elapsedHours:"{count} \u5C0F\u65F6\u524D",elapsedDays:"{count} \u5929\u524D",cancelConfirm:"\u53D6\u6D88\u8FD9\u6B21\u8FD0\u884C\uFF1F",cancelFailed:"\u53D6\u6D88\u5931\u8D25",cancelNotRunning:"\u8FD9\u6B21\u8FD0\u884C\u5DF2\u7ECF\u7ED3\u675F\uFF0C\u6CA1\u6709\u53EF\u53D6\u6D88\u7684\u56DE\u5408\uFF0C\u8BF7\u5237\u65B0\u540E\u67E5\u770B\u7ED3\u679C",days7:"\u8FD1 7 \u5929",days30:"\u8FD1 30 \u5929",daysAll:"\u5168\u90E8\u65F6\u95F4",scheduleCol:"\u65E5\u7A0B",nextRunCol:"\u4E0B\u6B21\u8FD0\u884C",taskCol:"\u4EFB\u52A1",relToday:"\u4ECA\u5929",relTomorrow:"\u660E\u5929",relAfterTomorrow:"\u540E\u5929",relDays:"{count} \u5929\u540E",relDaysAgo:"{count} \u5929\u524D",state:{queued:"\u6392\u961F",starting:"\u542F\u52A8\u4E2D",running:"\u8FD0\u884C\u4E2D",succeeded:"\u6210\u529F",failed:"\u5931\u8D25",canceled:"\u5DF2\u53D6\u6D88",timed_out:"\u8D85\u65F6",needs_user:"\u9700\u786E\u8BA4",unknown:"\u672A\u77E5",skipped:"\u8DF3\u8FC7",missed:"\u9519\u8FC7"},newTaskTitle:"\u65B0\u5EFA\u4EFB\u52A1",newTaskDefaultTitle:"\u6211\u7684\u60C5\u62A5\u4EFB\u52A1",titlePlaceholder:"\u7ED9\u4EFB\u52A1\u8D77\u4E2A\u540D\u5B57",instructionPlaceholder:"\u4F8B\u5982\uFF1A\u8BFB\u53D6\u4ECA\u65E5\u76F8\u5173\u9886\u57DF\u7684\u6280\u672F\u53D1\u5E03\u3001\u4EA7\u4E1A\u52A8\u6001\u4E0E\u653F\u7B56\u4FE1\u53F7\uFF0C\u6309\u300C\u7ED3\u8BBA\u2014\u8BC1\u636E\u2014\u98CE\u9669\u300D\u6574\u7406\u6210\u4E00\u4EFD\u53EF\u590D\u6838\u7684\u60C5\u62A5\u7B80\u62A5\u3002",creating:"\u521B\u5EFA\u4E2D\u2026",titleRequired:"\u8BF7\u8F93\u5165\u4EFB\u52A1\u6807\u9898",instructionRequired:"\u8BF7\u8F93\u5165\u4EFB\u52A1\u6307\u4EE4",create:"\u521B\u5EFA",createFailed:"\u521B\u5EFA\u5931\u8D25",forceRefresh:"\u5F3A\u5236\u5237\u65B0",instructionField:"\u4EFB\u52A1\u6307\u4EE4",descriptionField:"\u4EFB\u52A1\u8BF4\u660E",runningNow:"\u8FD0\u884C\u4E2D",cancel:"\u53D6\u6D88",runResumed:"\u5DF2\u7EED\u8DD1",runHealth:"\u8FD0\u884C\u5065\u5EB7",recentIssues:"\u6700\u8FD1\u95EE\u9898",nextRuns:"\u4E0B\u6B21\u8FD0\u884C",loadMore:"\u52A0\u8F7D\u66F4\u591A",healthWindowDays:"\u6700\u8FD1 {count} \u5929",healthWindowAll:"\u5168\u90E8\u65F6\u95F4",healthViewRuns:"\u67E5\u770B\u8FD0\u884C",healthRuns:"\u8FD0\u884C",healthNoIssues:"\u6700\u8FD1 {count} \u5929\u6CA1\u6709\u5F02\u5E38\u8FD0\u884C",healthNoIssuesAll:"\u6CA1\u6709\u5F02\u5E38\u8FD0\u884C",healthRecovered:"\u5DF2\u8865\u8DD1",healthReports:"\u62A5\u544A\u72B6\u6001",healthReportsDone:"\u5B8C\u6210 {count}",scheduler:"\u8C03\u5EA6\u5668",schedulerOk:"\u6B63\u5E38",schedulerBad:"\u5F02\u5E38",nextRunsEmpty:"\u6682\u65E0\u8BA1\u5212",schedulerDetailActive:"\u8C03\u5EA6\u5668\u8FD0\u884C\u4E2D\uFF0C\u6700\u8FD1\u4E00\u6B21\u8C03\u5EA6\u5728 {value}",schedulerDetailStandby:"\u53E6\u4E00\u8FDB\u7A0B\u6301\u6709\u8C03\u5EA6\u6743\uFF0C\u672C\u8FDB\u7A0B\u5F85\u547D",schedulerDetailStopped:"\u6700\u8FD1\u4E00\u6B21\u8C03\u5EA6\u5728 {value}\uFF0C\u5DF2\u8D85\u8FC7\u6700\u77ED\u4EFB\u52A1\u5468\u671F\uFF08{cycle} \u5C0F\u65F6\uFF09",schedulerDetailUnavailable:"\u6CA1\u6709\u8C03\u5EA6\u8BB0\u5F55\uFF0C\u65E0\u6CD5\u786E\u8BA4\u8C03\u5EA6\u5668\u72B6\u6001",relNow:"\u5373\u5C06",relMinutes:"{count} \u5206\u949F\u540E",relHours:"{count} \u5C0F\u65F6\u540E",relMonths:"{count} \u6708\u540E",runErrNoArtifact:"\u672C\u8F6E\u6807\u8BB0\u6210\u529F\uFF0C\u4F46\u672A\u4EA7\u751F\u4EFB\u4F55\u62A5\u544A\u6587\u4EF6\u3002",runErrNoTurnBoundary:"\u672A\u8BB0\u5F55\u5230\u56DE\u5408\u7ED3\u675F\uFF0C\u7ED3\u679C\u672A\u77E5\u3002",runErrUnknownRestart:"\u8FDB\u7A0B\u91CD\u542F\u524D\u65E0\u6CD5\u786E\u8BA4\u672C\u8F6E\u662F\u5426\u7ED3\u675F\uFF0C\u7ED3\u679C\u672A\u77E5\uFF1B\u4E3A\u907F\u514D\u91CD\u590D\u6267\u884C\uFF0C\u672A\u81EA\u52A8\u91CD\u8BD5\u3002",runErrRecovered:"\u8FDB\u7A0B\u91CD\u542F\u524D\u56DE\u5408\u5DF2\u7ED3\u675F\uFF08{status}\uFF09\uFF0C\u6309\u8BE5\u7EC8\u6001\u6536\u53E3\u3002",runErrSkippedOverlap:"\u4E0A\u4E00\u8F6E\u5C1A\u672A\u7ED3\u675F\uFF0C\u672C\u8C03\u5EA6\u70B9\u8DF3\u8FC7\u3002",runErrImageInvalid:"\u62A5\u544A\u5DF2\u5199\u5165\uFF0C\u4F46\u5185\u5D4C\u56FE\u7247\u635F\u574F\uFF08\u591A\u4E3A\u590D\u5236\u65F6\u88AB\u622A\u65AD\uFF09\uFF0C\u914D\u56FE\u65E0\u6CD5\u663E\u793A\u3002",showRail:"\u5C55\u5F00\u53F3\u4FA7",hideRail:"\u6536\u8D77\u53F3\u4FA7",collapsePanel:"\u6536\u8D77\u9762\u677F",expandPanel:"\u5C55\u5F00\u9762\u677F",more:"\u66F4\u591A\u64CD\u4F5C",freqOnce:"\u4EC5\u4E00\u6B21",allTemplatesAdded:"\u6240\u6709\u6A21\u677F\u90FD\u5DF2\u6DFB\u52A0\u3002\u5220\u9664\u5BF9\u5E94\u4EFB\u52A1\u540E\uFF0C\u6A21\u677F\u4F1A\u91CD\u65B0\u51FA\u73B0\u5728\u8FD9\u91CC\u3002",tasksFromTemplateOnly:"\u4EFB\u52A1\u7531\u6A21\u677F\u521B\u5EFA\uFF0C\u4E0B\u65B9\u6A21\u677F\u533A\u9009\u4E00\u4E2A\u5373\u53EF\u3002",duplicate:"\u590D\u5236\u4EFB\u52A1",copySuffix:"\uFF08\u526F\u672C\uFF09",deleteTask:"\u5220\u9664\u4EFB\u52A1",deleteTaskConfirm:"\u786E\u5B9A\u5220\u9664\u300C{title}\u300D\uFF1F\u6B64\u64CD\u4F5C\u4E0D\u53EF\u6062\u590D\u3002",sortBy:"\u6392\u5E8F",sortRecent:"\u6700\u8FD1\u8FD0\u884C",sortTitle:"\u540D\u79F0",sortStatus:"\u72B6\u6001",pickedCount:"{count} \u9879\u5DF2\u9009",clearPicked:"\u53D6\u6D88\u9009\u62E9",bulkFailed:"{count}/{total} \u9879\u64CD\u4F5C\u5931\u8D25\uFF1A{reason}",bannerScheduleUnavailable:"\u4EFB\u52A1\u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u4EFB\u52A1\u4E0E\u8FD0\u884C\u6570\u636E\u65E0\u6CD5\u8BFB\u53D6",bannerRecentIssues:"\u6709 {count} \u4E2A\u4EFB\u52A1\u6700\u8FD1\u8FD0\u884C\u5F02\u5E38",dismissBanner:"\u5173\u95ED\u63D0\u793A",actionFailed:"\u64CD\u4F5C\u5931\u8D25",newTask:"\u65B0\u5EFA\u4EFB\u52A1",autoMode:"\u81EA\u52A8\u6A21\u5F0F",status:"\u72B6\u6001",notices:"\u901A\u77E5\u4E2D\u5FC3",taskPrompt:"\u4EFB\u52A1\u6307\u4EE4",workspace:"\u5DE5\u4F5C\u533A",notAdded:"\u672A\u6DFB\u52A0",followDefault:"\u8DDF\u968F\u9ED8\u8BA4\u5DE5\u4F5C\u533A",tasksHint:"\u70B9\u51FB\u4EFB\u52A1\u884C\u67E5\u770B\u8BE6\u60C5\u3001\u8FD0\u884C\u8BB0\u5F55\u548C\u914D\u7F6E\u3002"},en:{panel:"DTi Intelligence",title:"DTi Intelligence",subtitle:"Multi-domain intelligence \xB7 daily \xB7 periodic",pluginSettings:"Plugin settings",pluginSettingsHint:"Open this plugin's settings",loading:"Loading\u2026",loadFailed:"Failed to load: {message}",retry:"Retry",listEmpty:"No report has been generated yet",listHint:"Create a scheduled task in Tasks, or call dti_task_create from the main session.",tasksEmpty:"No scheduled task yet",logsHint:"Every pipeline run leaves a record here.",items:"{count} items",back:"Back to reports",scheduleUnavailable:"The schedule service is not mounted, so tasks are unavailable.",hostNotReady:"The page host has not loaded the new route yet. Restart DSH to read data.",viewBoard:"Board",viewTasks:"Tasks",viewRuns:"Runs",reports:"Reports",addTemplate:"Add",openHtml:"\u2197 Open in browser",overview:"Overview",config:"Config",runs:"Runs",nextRun:"Next run",lastResult:"Last result",schedule:"Schedule",enabled:"Enabled",paused:"Paused",ended:"Ended",noRunHint:"Add it to start scheduling",notRunYet:"Not run yet",openSession:"Open session",execEnv:"Execution",runMode:"Mode",category:"Category",techInfo:"Technical",taskId:"Task ID",noAutoRun:"This task will not run on its own",resultAfterRun:"Results appear here after a run",recentRuns:"Recent {count} runs",fullRecord:"Full history",templateId:"Template ID",createdAtLabel:"Created",updatedAtLabel:"Updated",builtinNote:"The icon of a built-in template is fixed; copy it as your own task to change it.",noRunRecord:"No run recorded yet",totalRuns:"runs",success:"Succeeded",failed:"Failed",todayReport:"Reports today",latestItems:"Latest items",taskTotal:"Tasks",enabledTasks:"Enabled",totalErrors:"Total errors",duration:"Duration",steps:"Steps",toolCalls:"Tool calls",errors:"{count} errors",roleCostsTitle:"Role time",roleCostsHint:"Sorted by start time \xB7 Active ratio = active / wall clock",roleColumn:"Role",showRoleDetails:"Show role time",hideRoleDetails:"Hide role time",notMeasured:"\u2014",costSummary:"Cost {amount}",costSummaryUsd:"Cost {usd}",wallClock:"Wall clock",activeTime:"Active",activeRatio:"Active ratio",costColumn:"Cost",tokenColumn:"Token",turnsColumn:"Turns",costTotal:"Run total",costCalls:"{count} calls",costSource:"From the dsh-cost-meter ledger",costPerSession:"Cost is per session; the lead and sub-roles are not double counted",timelineTitle:"Timeline",timelineHint:"Bars are wall-clock spans, one per turn when multiple; active vs waiting is in the table",runsTitle:"Runs",runsHint:"Each run uses a new session; you can open the session while it is still running.",runFilterAll:"All",runFilterActive:"Active",runFilterSucceeded:"Succeeded",runFilterFailed:"Failed",runFilterLabel:"Filter runs",showErrorDetails:"Show error details",hideErrorDetails:"Hide error details",errorDetailsLabel:"Error details",triggerManual:"Manual",triggerScheduled:"Scheduled",builtin:"Built-in",manual:"Manual",noTemplatesHint:"Saved prompts show up here.",sectionTemplates:"Templates",heatmap:"Run history",heatmapYear:"{year} full year",monthsShort:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],heatWeekdays:["Mon","","Wed","","Fri","",""],hasFailure:"Has failure",less:"Less",heatMore:"More",heatFuture:"Future",heatNoRuns:"No runs",heatSpan:"{from}\u2013{to} runs a day",heatSpanSingle:"{count} runs a day",heatSpanOpen:"{from}+ runs a day",weekdayShort:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],weekdayNames:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],weekdayLetters:["M","T","W","T","F","S","S"],listSep:", ",notices:"Alerts",noticesEmpty:"Nothing needs attention",noticeMore:"{count} more",noticeTextEnded:"Task ended; no longer scheduled",noticeTextFailed:"{count} error(s)",noticeTextSucceeded:"Run succeeded",noticeTextTimedOut:"Run timed out",noticeTextCanceled:"Run canceled",noticeCanceled:"Canceled",noticeTextPaused:"Task paused; will not fire on schedule",noticeTextStale:"Not run for {hours} hour(s)",noticeStale:"Stale",noticeNever:"Never run",runNow:"Run now",running:"Running\u2026",pause:"Pause",resume:"Enable",trigger:"Trigger",freqDaily:"Daily",freqWeekly:"Weekly",freqMonthly:"Monthly",weekdays:"Weekdays",dayOfMonth:"Day",dayOfMonthLast:"Last day",dayFirst:"1st",dayMidMonth:"Mid-month",dayCustom:"Custom",dayOfMonthItem:"{day}",dayWorkdays:"Workdays",dayWeekend:"Weekend",dayEvery:"Every day",dayNone:"None",defaultTag:"default",delete:"Delete",deleting:"Deleting\u2026",deleteConfirm:'Delete task "{title}"? This cannot be undone.',taskTitle:"Task title",taskPrompt:"Task prompt",taskDescription:"Description",descriptionPlaceholder:"One line describing the goal (optional)",categoryField:"Category",copyMine:"Copy as my task",hibernate:"Restore default",syncTemplate:"Sync template",editTask:"Edit",origin:"Origin",originBuiltin:"Built-in",originCustom:"My task",advanced:"Advanced",runTimeout:"Max run (min)",idleTimeout:"Idle timeout (min)",maxSteps:"Max steps",maxToolCalls:"Max tool calls",notifySection:"Notifications",freqLabel:"Frequency",timeLabel:"Time",testFeishu:"Send test",testing:"Testing\u2026",feishuOk:"Delivered",timeZone:"Time zone",workspace:"Workspace",mode:"Mode",notAdded:"Not added",followDefault:"Follow the default workspace",presetStandardName:"Standard",presetPtcName:"PTC",presetMinimalName:"Minimal",presetCordisName:"Creator",notifyInApp:"Write to the task inbox",notifyOnFailure:"Push on failure or timeout",notifyOnSuccess:"Push on success",notifyFeishu:"Push to Feishu",notifyFeishuHint:"The Feishu webhook is set in the plugin settings; this switch does nothing until it is.",autosaveHint:"Edits save automatically",autosavePending:"Pending\u2026",autosaveSaved:"Saved",autosaveFailed:"Save failed",autosaveRetry:"Retry",autosaving:"Saving\u2026",autosaveInvalid:"Complete the fields to save",categories:{daily:"Daily",pictorial:"Pictorial",weekly:"Weekly",monthly:"Monthly",research:"Research",monitor:"Monitor",newspaper:"Newspaper"},scheduled:"Scheduled",justNow:"just now",minutesAgo:"{n}m ago",hoursAgo:"{n}h ago",daysAgo:"{n}d ago",dateAgo:"{date}",filterAll:"All",filterLabel:"Filter tasks",searchPlaceholder:"Search title, description or instruction",noMatch:"No task matches the filter",clearFilter:"Clear filter",runCancel:"Cancel run",detail:"Details",runningSince:"Started",elapsedNow:"just now",elapsedMinutes:"{count} min ago",elapsedHours:"{count} h ago",elapsedDays:"{count} d ago",cancelConfirm:"Cancel this run?",cancelFailed:"Cancel failed",cancelNotRunning:"This run has already finished; there is no turn left to cancel. Refresh to see the result.",days7:"Last 7 days",days30:"Last 30 days",daysAll:"All time",tasksHint:"Click a task to see details, runs and settings.",scheduleCol:"Schedule",nextRunCol:"Next run",taskCol:"Task",relToday:"today",relTomorrow:"tomorrow",relAfterTomorrow:"in 2 days",relDays:"in {count} days",relDaysAgo:"{count} days ago",state:{queued:"Queued",starting:"Starting",running:"Running",succeeded:"Succeeded",failed:"Failed",canceled:"Canceled",timed_out:"Timed out",needs_user:"Needs user",unknown:"Unknown",skipped:"Skipped",missed:"Missed"},newTask:"New task",newTaskTitle:"New task",newTaskDefaultTitle:"My research task",titlePlaceholder:"Name this task",instructionPlaceholder:"e.g. Read today\u2019s relevant-domain technical releases, industry moves and policy signals, then write a verifiable intelligence brief under Conclusion \u2014 Evidence \u2014 Risk.",autoMode:"Auto mode",creating:"Creating\u2026",titleRequired:"Task title is required",instructionRequired:"Task instruction is required",create:"Create",createFailed:"Create failed",forceRefresh:"Force refresh",instructionField:"Task instruction",descriptionField:"Description",runningNow:"Running",cancel:"Cancel",runResumed:"Resumed",runHealth:"Run health",recentIssues:"Recent issues",nextRuns:"Next runs",loadMore:"Load more",healthWindowDays:"Last {count} days",healthWindowAll:"All time",healthViewRuns:"View runs",healthRuns:"Runs",healthNoIssues:"No failed runs in the last {count} days",healthNoIssuesAll:"No failed runs",healthRecovered:"Re-ran",healthReports:"Reports",healthReportsDone:"{count} done",scheduler:"Scheduler",schedulerOk:"OK",schedulerBad:"Failing",nextRunsEmpty:"Nothing scheduled",schedulerDetailActive:"Scheduler running; last fire {value}",schedulerDetailStandby:"Another process holds the scheduler lease; this one stands by",schedulerDetailStopped:"Last fire {value}, shortest task cycle {cycle} h",schedulerDetailUnavailable:"No scheduler records; state unknown",relNow:"soon",relMinutes:"in {count} min",relHours:"in {count} h",relMonths:"in {count} mo",runErrNoArtifact:"The run was marked successful but wrote no report file.",runErrNoTurnBoundary:"No turn end was recorded; the result is unknown.",runErrUnknownRestart:"A restart left this run unable to prove it finished; it was not retried automatically.",runErrRecovered:"The turn had already ended before the restart ({status}); settled to that status.",runErrSkippedOverlap:"The previous run was still active, so this occurrence was skipped.",runErrImageInvalid:"The report was written, but its inline images are damaged (usually truncated while copying) and cannot display.",status:"Status",showRail:"Show right rail",hideRail:"Hide right rail",collapsePanel:"Collapse panel",expandPanel:"Expand panel",more:"More actions",freqOnce:"Once",allTemplatesAdded:"Every template is already added. Delete its task and the template returns here.",tasksFromTemplateOnly:"Tasks come from templates; pick one below.",duplicate:"Duplicate",copySuffix:" (Copy)",deleteTask:"Delete task",deleteTaskConfirm:'Delete "{title}"? This cannot be undone.',sortBy:"Sort",sortRecent:"Recent",sortTitle:"Title",sortStatus:"Status",pickedCount:"{count} selected",clearPicked:"Clear",bulkFailed:"{count}/{total} failed: {reason}",bannerScheduleUnavailable:"The schedule service is unavailable; tasks and runs cannot be read",bannerRecentIssues:"{count} task(s) failed recently",dismissBanner:"Dismiss",actionFailed:"Action failed"}};let He=null;function Y(){try{if(He==="zh"||He==="en")return He;const t=typeof navigator<"u"?navigator.language:"zh";return String(t).toLowerCase().startsWith("en")?"en":"zh"}catch{return"zh"}}const jt={zh:{unauthorized:"\u672A\u6388\u6743",forbidden:"\u65E0\u6743\u9650",method_not_allowed:"\u4E0D\u652F\u6301\u7684\u8BF7\u6C42\u65B9\u6CD5",invalid_json:"\u8BF7\u6C42\u683C\u5F0F\u6709\u8BEF",body_too_large:"\u8BF7\u6C42\u5185\u5BB9\u8FC7\u5927",read_failed:"\u8BFB\u53D6\u5931\u8D25",report_not_found:"\u62A5\u544A\u4E0D\u5B58\u5728",run_not_found:"\u8FD0\u884C\u8BB0\u5F55\u4E0D\u5B58\u5728",task_not_found:"\u4EFB\u52A1\u4E0D\u5B58\u5728",no_report:"\u6CA1\u6709\u53EF\u63A8\u9001\u7684\u62A5\u544A",send_failed:"\u98DE\u4E66\u63A8\u9001\u5931\u8D25",not_found:"\u627E\u4E0D\u5230\u8BE5\u8D44\u6E90",invalid_request:"\u8BF7\u6C42\u4E0D\u5408\u6CD5",bad_request:"\u8BF7\u6C42\u53C2\u6570\u6709\u8BEF",save_failed:"\u4FDD\u5B58\u5931\u8D25",create_failed:"\u521B\u5EFA\u5931\u8D25",copy_failed:"\u590D\u5236\u5931\u8D25",hibernate_failed:"\u6062\u590D\u9ED8\u8BA4\u5931\u8D25",sync_failed:"\u540C\u6B65\u6A21\u677F\u5931\u8D25",action_failed:"\u64CD\u4F5C\u5931\u8D25",patch_failed:"\u66F4\u65B0\u5931\u8D25",cancel_failed:"\u53D6\u6D88\u5931\u8D25",cancel_not_running:"\u8FD9\u6B21\u8FD0\u884C\u5DF2\u7ECF\u7ED3\u675F\uFF0C\u6CA1\u6709\u53EF\u53D6\u6D88\u7684\u56DE\u5408",cancel_unavailable:"\u5F53\u524D\u65E0\u6CD5\u53D6\u6D88",template_not_found:"\u6A21\u677F\u4E0D\u5B58\u5728",template_has_no_timing:"\u6A21\u677F\u7F3A\u5C11\u8C03\u5EA6\u65F6\u95F4",template_create_failed:"\u4ECE\u6A21\u677F\u521B\u5EFA\u5931\u8D25",unknown_action:"\u4E0D\u652F\u6301\u7684\u64CD\u4F5C",invalid_secret:"\u4EE4\u724C\u683C\u5F0F\u4E0D\u5BF9\uFF1A\u957F\u5EA6\u9700 8\u2013256 \u4E14\u4E0D\u542B\u7A7A\u767D\u5B57\u7B26",credentials_unavailable:"\u5F53\u524D\u5BBF\u672A\u63D0\u4F9B\u51ED\u636E\u670D\u52A1\uFF0C\u65E0\u6CD5\u4FDD\u5B58"},en:{unauthorized:"Not authorized",forbidden:"Forbidden",method_not_allowed:"Method not allowed",invalid_json:"Malformed request body",body_too_large:"Request body too large",read_failed:"Read failed",report_not_found:"Report not found",run_not_found:"Run not found",task_not_found:"Task not found",no_report:"No report to send",send_failed:"Feishu push failed",not_found:"Resource not found",invalid_request:"Invalid request",bad_request:"Bad request",save_failed:"Save failed",create_failed:"Create failed",copy_failed:"Copy failed",hibernate_failed:"Restore failed",sync_failed:"Sync failed",action_failed:"Action failed",patch_failed:"Update failed",cancel_failed:"Cancel failed",cancel_not_running:"This run has already finished; there is no turn left to cancel",cancel_unavailable:"Cannot cancel right now",template_not_found:"Template not found",template_has_no_timing:"Template has no schedule",template_create_failed:"Creating from the template failed",unknown_action:"Unsupported action",invalid_secret:"Invalid token format: 8-256 characters, no whitespace",credentials_unavailable:"This host exposes no credential service"}};function Aa(t,i){return(jt[Y()]||jt.zh)[String(t||"")]||i||a("actionFailed")}const a=(t,i)=>{let r=(U[Y()]||U.zh)[t]||t;return i?r.replace(/\{(\w+)\}/g,(n,o)=>i[o]===void 0||i[o]===null?n:String(i[o])):r},ot={daily:"M4 5h13a2 2 0 0 1 2 2v12H6a2 2 0 0 1-2-2V5Zm2 4h9M6 13h9M6 16h6",weekly:"M4 6h14v13H4V6Zm0 4h14M8 4v4M14 4v4M8 13h3v3H8z",monthly:"M4 5h14v14H4V5Zm0 4h14M9 3v4M13 3v4M7 13h2m2 0h2m-6 3h2m2 0h2",research:"M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm5 13 4 4",monitor:"M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4v4l3 2",newspaper:"M4 4h14v14H4V4Zm7 0v14M6 8h3m-3 3h3m-3 3h3m6-6h3m-3 3h3m-3 3h3",pictorial:"M5 4h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8.5 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM4.5 15.5l3.5-3.5 3 3 2-2 4.5 4.5"};function qe({category:t,size:i}){const r=Object.prototype.hasOwnProperty.call(ot,t)?t:"daily",n="dti-kind-icon "+r+(i?" "+i:"");return e("span",{className:n,"aria-hidden":"true"},e("svg",{viewBox:"0 0 22 22",fill:"none",stroke:"currentColor","stroke-width":"1.7","stroke-linecap":"round","stroke-linejoin":"round"},e("path",{d:ot[r]})))}const lt=`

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
         cannot share the four semantic roles \u2014 weekly/research/newspaper would
         all read green and monthly/monitor both amber \u2014 so each owns its hue.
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
       column. The report detail is the exception \u2014 it reads as one document,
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
  `+`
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
       for its dark theme, so this mirrors it. The tile gradient is unchanged \u2014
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
    /* Same pill as the board rail's \u300C\u5DF2\u8865\u8DD1\u300D (.dti-health-recovered). */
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
       wash of the accent rather than a warning border \u2014 a run in progress is a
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
  `+`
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
       is not the content width \u2014 a 1040px window leaves a 992px frame, which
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
       danger styling, so no .dti-menu* rules are needed here \u2014 the old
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
    .dti-th-on::after { content: ' \u2193'; font-size: 10px; }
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
    /* Task instruction editor: CapGen's promptbox \u2014 a rounded bordered shell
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
       10% empty-day rung, which marks a day that passed with no runs \u2014 the two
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
       width \u2014 without it the content-box default adds padding+border and the
       card balloons over the rail, which is what made it look like it covered
       the pill. */
    /* The popover is a transparent fixed shell (.dti-issue-pop) so its small
       pointer (::after) can protrude past the card; the visible card is
       .dti-issue-pop-body, which owns the border, shadow, padding and the
       max-height. box-sizing keeps the rendered width equal to the inline
       width \u2014 without it the content-box default adds padding+border and the
       card balloons over the rail, which is what made it look like it covered
       the pill. */
    /* The pointer keeps the ORIGINAL rotated square, but its inner half is
       clipped away: in the square's local frame the 45\xB0 turn maps the local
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
    /* The meta line is long ("\u5185\u7F6E\u6A21\u677F \xB7 \u6BCF\u5468\u4E00 09:00"); without letting it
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
       surface, the base colour as its own label \u2014 the same pair the host's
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
  `;function me(t){if(!t)return"";const i=new Date(t);if(Number.isNaN(i.getTime()))return String(t);const r=n=>String(n).padStart(2,"0");return i.getFullYear()+"-"+r(i.getMonth()+1)+"-"+r(i.getDate())+" "+r(i.getHours())+":"+r(i.getMinutes())}function _a(t){if(!t)return"";const i=new Date(t);if(Number.isNaN(i.getTime()))return String(t);const r=n=>String(n).padStart(2,"0");return i.getFullYear()+"-"+r(i.getMonth()+1)+"-"+r(i.getDate())+" "+r(i.getHours())+":"+r(i.getMinutes())+":"+r(i.getSeconds())}function Wt(t){if(!t)return"";const i=new Date(t);if(Number.isNaN(i.getTime()))return String(t);const r=n=>String(n).padStart(2,"0");return r(i.getMonth()+1)+"/"+r(i.getDate())+" "+r(i.getHours())+":"+r(i.getMinutes())}function Da(t){if(!t)return"";const i=Date.parse(String(t));if(!Number.isFinite(i))return String(t);const r=i-Date.now();if(r<=6e4)return a("relNow");const n=Math.floor(r/6e4);if(n<60)return a("relMinutes",{count:n});const o=Math.floor(n/60);if(o<24)return a("relHours",{count:o});const s=Math.floor(o/24);return s<30?a("relDays",{count:s}):s<60?a("relMonths",{count:1}):Wt(t)}function Gt(t){const i=[1,2,3,4,5,6,7],r=[...new Set((Array.isArray(t)?t:[]).map(Number).filter(o=>i.includes(o)))].sort((o,s)=>o-s);if(r.length===0)return"";if(r.length===7)return a("dayEvery");if(r.length===5&&[1,2,3,4,5].every(o=>r.includes(o)))return a("dayWorkdays");if(r.length===2&&[6,7].every(o=>r.includes(o)))return a("dayWeekend");const n=U[Y()].weekdayNames||[];return r.map(o=>n[o-1]||"").filter(Boolean).join(U[Y()].listSep||"\u3001")}function dt(t){if(!t)return"";const i=Date.parse(String(t));if(!Number.isFinite(i))return"";const r=Math.max(0,Math.floor((Date.now()-i)/6e4));if(r<1)return a("elapsedNow");if(r<60)return a("elapsedMinutes",{count:r});const n=Math.floor(r/60);return n<24?a("elapsedHours",{count:n}):a("elapsedDays",{count:Math.floor(n/24)})}function za(t){if(!t)return"";const i=new Date(t);if(Number.isNaN(i.getTime()))return"";const r=new Date;r.setHours(0,0,0,0);const n=new Date(i);n.setHours(0,0,0,0);const o=Math.round((n.getTime()-r.getTime())/864e5);return o===0?a("relToday"):o===1?a("relTomorrow"):o===2?a("relAfterTomorrow"):o>2?a("relDays",{count:o}):o===-1?a("relDaysAgo",{count:1}):o<-1?a("relDaysAgo",{count:Math.abs(o)}):""}function ct(t){const i=Number(t);return Number.isFinite(i)?"$"+(i>=.001?i.toFixed(3):i.toFixed(4)):"\u2014"}function ut(t,i,r){const n=Number(t);if(!Number.isFinite(n))return"\u2014";const o=typeof i=="string"&&i.length>0?i:"$",s=Number.isFinite(Number(r))?Math.max(0,Math.min(10,Math.floor(Number(r)))):2,d=n>0&&n<Math.pow(10,-s)?s+2:s;return o+n.toFixed(d).replace(/(\.\d*?[1-9])0+$|\.0+$/,"$1")}function Ea(t){const i=Number(t);return!Number.isFinite(i)||i<=0?"\u2014":i>=1e6?(i/1e6).toFixed(1)+"M":i>=1e3?Math.round(i/1e3)+"K":String(Math.round(i))}function Ia(){if(typeof document>"u")return;const t=document.getElementById(Bt);if(t){t.textContent!==lt&&(t.textContent=lt);return}const i=document.createElement("style");i.id=Bt,i.dataset.dtiPage="true",i.textContent=lt,document.head.appendChild(i)}function pt(t,i){const[r,n]=u.useState(()=>{try{const s=typeof localStorage<"u"?localStorage.getItem(t):null;return s===null?i:s==="1"}catch{return i}});return[r,s=>{n(s);try{typeof localStorage<"u"&&localStorage.setItem(t,s?"1":"0")}catch{}}]}function Ut({size:t}){return e(va,{size:t})}const ht=1,mt="dti.page.snapshot.v1",Vt=600*1e3,ft=200*1024,Fa=/^(?:token|accessToken|refreshToken|secret|password|passwd|apiKey|apikey|authorization|cookie|setCookie|webhook|webhookUrl|prompt|instruction|html|raw|rawHtml|content|body|markdown|text|stack)$/i;let Se=0,Te=!1,gt=0,bt=0;function Ce(){try{if(typeof performance<"u"&&performance&&typeof performance.now=="function")return performance.now()}catch{}return Date.now()}bt=Ce();function Yt(){gt=Ce()}function Be(t){return t==null||t===""?mt:mt+":"+String(t)}function Oa(t){try{return typeof localStorage<"u"&&localStorage?localStorage.getItem(t):null}catch{return null}}function Pa(t,i){try{if(typeof localStorage<"u"&&localStorage)return localStorage.setItem(t,i),!0}catch{}return!1}function La(t){try{typeof localStorage<"u"&&localStorage&&localStorage.removeItem(t)}catch{}}function xt(t,i){if(t==null)return t;if(typeof t=="string")return t.length>2048?t.slice(0,2048)+"\u2026":t;if(typeof t=="number"||typeof t=="boolean")return t;if(!(i>5)){if(Array.isArray(t)){const r=[];for(const n of t.slice(0,120)){const o=xt(n,i+1);o!==void 0&&r.push(o)}return r}if(typeof t=="object"){const r={};for(const n of Object.keys(t)){if(Fa.test(n))continue;const o=xt(t[n],i+1);o!==void 0&&(r[n]=o)}return r}}}function yt(t,i){try{const r=Oa(Be(t));if(!r)return;const n=JSON.parse(r);if(!n||n.v!==ht||typeof n.at!="number")return;const o=i===void 0?Date.now():Number(i);if(!Number.isFinite(o))return;if(o-n.at>Vt){La(Be(t));return}return n.data}catch{return}}function Zt(t,i,r){try{const n=JSON.stringify(i);if(!n||n.length>ft)return!1;const o=xt(i,0),s={v:ht,at:r===void 0?Date.now():Number(r),data:o},d=JSON.stringify(s);return!d||d.length>ft?!1:Pa(Be(t),d)}catch{return!1}}const je=new Map,Re=new Map;function fe(t){const i=String(t||""),r=je.get(i);if(r)return r;const n=yt(i);if(n!==void 0){const o={data:n,status:"ready",updatedAt:Date.now(),fromSnapshot:!0};return je.set(i,o),o}return null}function Kt(){je.clear(),Re.clear()}function Ha(){try{if(typeof localStorage<"u"&&localStorage){const t=[];for(let i=0;i<localStorage.length;i+=1){const r=localStorage.key(i);r&&r.indexOf("dti.")===0&&t.push(r)}t.forEach(i=>localStorage.removeItem(i))}}catch{}try{if(typeof sessionStorage<"u"&&sessionStorage){const t=[];for(let i=0;i<sessionStorage.length;i+=1){const r=sessionStorage.key(i);r&&r.indexOf("dti.")===0&&t.push(r)}t.forEach(i=>sessionStorage.removeItem(i))}}catch{}Kt();try{typeof caches<"u"&&caches&&typeof caches.keys=="function"&&caches.keys().then(t=>t.forEach(i=>{try{caches.delete(i)}catch{}})).catch(()=>{})}catch{}try{const t=new URL(window.location.href);t.searchParams.set("__dti_reload",String(Date.now())),window.location.replace(t.toString())}catch{try{window.location.reload()}catch{}}}function Me(t,i){const r=String(t||"");if(Re.has(r))return Re.get(r);const n=fetch(Le+r,{headers:{accept:"application/json"}}).then(async s=>{if(s.status===404){const l=new Error("host_not_ready");throw l.code="host_not_ready",l}const d=await s.json().catch(()=>({}));if(!s.ok){const l=new Error(Aa(d.error,d.reason));throw l.code=String(d.error||""),l}return d}).then(s=>(je.set(r,{data:s,status:"ready",updatedAt:Date.now()}),i!==!1&&Zt(r,s),s));Re.set(r,n);const o=()=>{Re.delete(r)};return n.then(o,o),n}function Jt(t){return yt(t)!==void 0}function We(){if(Te)return;const t=Date.now();if(Se&&t-Se<1e4)return;Te=!0,Se=t;const i=[];try{Jt("/summary")||i.push(Me("/summary")),Jt("/reports?days=0&limit=20")||i.push(Me("/reports?days=0&limit=20"))}catch{Se=0,Te=!1;return}Promise.all(i).then(()=>{Te=!1},()=>{Se=0,Te=!1})}function ee(t,i){const r=String(t||""),[n,o]=u.useState(()=>{const s=fe(r);return s?{status:"revalidating",data:s.data,error:"",code:"",fromCache:!0}:{status:"loading",data:null,error:"",code:"",fromCache:!1}});return u.useEffect(()=>{let s=!0;const d=fe(r);return o(d?{status:"revalidating",data:d.data,error:"",code:"",fromCache:!0}:{status:"loading",data:null,error:"",code:"",fromCache:!1}),d&&!d.fromSnapshot&&i===0&&Date.now()-d.updatedAt<1e3?(o({status:"ready",data:d.data,error:"",code:"",fromCache:!0}),()=>{s=!1}):(Me(r).then(l=>{s&&o({status:"ready",data:l,error:"",code:"",fromCache:!1})}).catch(l=>{if(!s)return;const p=fe(r);o({status:"error",data:p?p.data:null,error:l&&l.message?l.message:String(l),code:l&&l.code?l.code:"",fromCache:!!p})}),()=>{s=!1})},[r,i]),n}function qa(t){return t&&typeof t.reason=="string"?t.reason:""}function $t(t){return qa(t)==="not_running"?a("cancelNotRunning"):t&&t.message||a("cancelFailed")}function K(t,i){return fetch(Le+t,{method:"POST",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify(i||{})}).then(async r=>{const n=await r.json().catch(()=>({}));if(!r.ok){const o=new Error(n.message||n.reason||n.error||"HTTP "+r.status);throw o.code=n.error||"",o.reason=n.reason||"",o}return n})}function vt(t){const i=String(t.className||""),r=i.includes("dti-pill-ok")?"success":i.includes("dti-pill-warn")?"warning":i.includes("dti-pill-err")?"danger":"neutral",n={...t};return delete n.className,e(Ma,{tone:r,...n})}function B(t){const i=String(t.className||""),r=i.includes("dti-btn-primary")?"primary":i.includes("dti-btn-ghost")?"ghost":"outline",n=i.includes("dti-btn-sm")?"sm":void 0,o={...t};delete o.className;const d=i.includes("dti-btn-native")?"":i.split(/\s+/).filter(l=>l&&!l.startsWith("dti-btn")).concat(["dti-btn"],r==="primary"?["dti-btn-primary"]:[],i.includes("dti-btn-danger")?["dti-btn-danger"]:[]).join(" ");return e(Ra,{variant:r,...n===void 0?{}:{size:n},...o,...d?{className:d}:{}})}function ge({label:t,onClick:i,primary:r,busyLabel:n}){const[o,s]=u.useState(!1),[d,l]=u.useState("");return e("span",{className:"dti-action"},e(B,{className:"dti-btn"+(r?" dti-btn-primary":"")+" dti-btn-sm",type:"button",disabled:o,onClick:async()=>{s(!0),l("");try{await i()}catch(p){l(p.message||String(p))}finally{s(!1)}}},o?n||"\u2026":t),d?e("span",{className:"dti-action-error"},d):null)}function Ge({message:t,code:i,onRetry:r}){const n=i==="host_not_ready"?a("hostNotReady"):a("loadFailed",{message:t});return e("div",{className:"dti-banner dti-banner-err dti-error-banner",role:"alert"},e("span",{className:"dti-banner-text"},n),r?e(B,{className:"dti-btn dti-btn-sm",type:"button",onClick:r},a("retry")):null)}function Ba(t){const i=String(t&&t.kind||"");return i==="ended"?a("noticeTextEnded"):i==="failed"?a("noticeTextFailed",{count:Number(t.errorCount)||0}):i==="timed_out"?a("noticeTextTimedOut"):i==="canceled"?a("noticeTextCanceled"):i==="succeeded"?a("noticeTextSucceeded"):i==="paused"?a("noticeTextPaused"):i==="stale"?a("noticeTextStale",{hours:Number(t.hours)||0}):String(t&&t.detail||"")}function ja(t){const i=t&&(t.runAt||t.completedAt);if(!i)return Ba(t);const r=_a(i);if(t.kind!=="failed")return r;const n=Number(t.errorCount)||0;return n>0?r+" \xB7 "+a("noticeTextFailed",{count:n}):r}function Ue({shown:t,total:i,hasMore:r,onMore:n,busy:o}){return e("div",{className:"dti-pager"},e("span",{className:"dti-card-meta"},t+" / "+i),r?e(B,{className:"dti-btn dti-btn-sm",type:"button",onClick:n,disabled:o===!0},a(o===!0?"loading":"loadMore")):null)}function wt({state:t,onRetry:i,skeleton:r,children:n}){if(t.status==="loading")return r||e(Va,{rows:3});if(t.status==="error"){if(t.data!=null)return e("div",{className:"dti-state-with-error"},e(Ge,{message:t.error,code:t.code,onRetry:i}),n(t.data));const o=t.code==="host_not_ready"?a("hostNotReady"):a("loadFailed",{message:t.error});return e("div",{className:"dti-error"},e("div",{className:"dti-error-text"},o),e(B,{className:"dti-btn",type:"button",onClick:i},a("retry")))}return n(t.data)}function Wa({version:t,onRetry:i}){const r=ee("/summary",t),n=r.data&&r.data.health?r.data.health:null,o=r.status==="error"?String(r.error||""):"",[s,d]=u.useState(!1);u.useEffect(()=>{o||d(!1)},[o]);const[l,p]=u.useState(()=>{try{const f=typeof localStorage<"u"?localStorage.getItem("dti.banners.issues.dismissed"):null,b=f?JSON.parse(f):[];return Array.isArray(b)?b:[]}catch{return[]}}),c=f=>String(f&&f.taskId||"")+"|"+String(f&&f.startedAt||"")+"|"+String(f&&f.status||""),h=[];n&&n.unavailable&&h.push(e("div",{key:"unavailable",className:"dti-banner dti-banner-warn"},e("span",{className:"dti-banner-text"},a("bannerScheduleUnavailable"))));const T=n&&Array.isArray(n.recentIssues)?n.recentIssues:[],v=new Set(l),x=T.filter(f=>!v.has(c(f)));return T.length>0&&x.length>0&&h.push(e("div",{key:"issues",className:"dti-banner dti-banner-warn"},e("span",{className:"dti-banner-text"},a("bannerRecentIssues",{count:T.length})),e("button",{type:"button",className:"dti-banner-close","aria-label":a("dismissBanner"),title:a("dismissBanner"),onClick:()=>{const f=T.map(c);p(f);try{typeof localStorage<"u"&&localStorage.setItem("dti.banners.issues.dismissed",JSON.stringify(f))}catch{}}},"\xD7"))),o&&!s&&h.push(e("div",{key:"load",className:"dti-banner dti-banner-err"},e("span",{className:"dti-banner-text"},o),i?e(B,{className:"dti-btn dti-btn-sm",type:"button",onClick:i},a("retry")):null,e("button",{type:"button",className:"dti-banner-close","aria-label":a("dismissBanner"),title:a("dismissBanner"),onClick:()=>d(!0)},"\xD7"))),h.length===0?null:e("div",{className:"dti-banners"},h)}function Ve({title:t,hint:i,icon:r}){return e("div",{className:"dti-empty"},r?e("div",{className:"dti-empty-icon"},r):null,e("div",{className:"dti-empty-title"},t),i?e("div",{className:"dti-empty-hint"},i):null)}function Xt({label:t,value:i,hint:r,tone:n,size:o,onClick:s}){const d=e("div",{className:"dti-stat"+(s?" dti-stat-link":"")},e("div",{className:"dti-stat-label"},t),e("div",{className:"dti-stat-value"+(o==="sm"?" dti-stat-value-sm":"")+(n?" dti-stat-"+n:"")},String(i)),r?e("div",{className:"dti-stat-hint"},r):null);return s?e("button",{type:"button",className:"dti-stat-btn",onClick:s},d):d}function Ga(t){try{const i=typeof document<"u"&&document.getElementById("dti-anchor-"+t);i&&typeof i.scrollIntoView=="function"&&i.scrollIntoView({behavior:"smooth",block:"start"})}catch{}}function Ae(t){const i=Number(t)||0;if(i<=0)return"\u2014";if(i<1e3)return i+"ms";const r=Math.round(i/1e3);return r<60?r+"s":Math.floor(r/60)+"m "+r%60+"s"}function Ua(t){return t.kind==="succeeded"?a("success"):t.kind==="failed"||t.kind==="timed_out"?a("failed"):t.kind==="canceled"?a("noticeCanceled"):t.kind==="stale"?a("noticeStale"):t.kind==="never"?a("noticeNever"):t.kind==="paused"?a("paused"):t.kind==="ended"?a("ended"):a("status")}function Qt(t){const{value:i,onChange:r,onBlur:n,placeholder:o,disabled:s,ariaLabel:d,invalid:l,className:p,maxLength:c}=t,h=u.useRef(null),T=typeof c=="number"?c:void 0;u.useEffect(()=>{const f=h.current;if(f==null)return;const b=i??"";document.activeElement!==f&&f.innerText!==b&&(f.innerText=b)},[i]);const v=f=>(f.innerText??"").replace(/\r\n?/g,`
`),x=f=>{let b=v(f);if(T!==void 0&&Array.from(b).length>T){b=Array.from(b).slice(0,T).join(""),f.innerText=b;const C=document.createRange();C.selectNodeContents(f),C.collapse(!1);const M=window.getSelection();M&&(M.removeAllRanges(),M.addRange(C))}b.length===0&&f.innerHTML!==""&&(f.innerHTML=""),r(b)};return e("div",{ref:h,className:p,contentEditable:s===!0?"false":"true",role:"textbox","aria-multiline":"true","aria-label":d,"aria-invalid":l?"true":void 0,"data-placeholder":o,spellCheck:!1,suppressContentEditableWarning:!0,onInput:f=>x(f.currentTarget),onBlur:f=>{x(f.currentTarget),typeof n=="function"&&n()},onPaste:f=>{const b=f.clipboardData?f.clipboardData.getData("text/plain"):void 0;if(typeof b!="string")return;f.preventDefault();const C=window.getSelection();if(C===null||C.rangeCount===0)return;C.deleteFromDocument();const M=C.getRangeAt(0),P=document.createTextNode(b);M.insertNode(P),M.setStartAfter(P),M.collapse(!0),C.removeAllRanges(),C.addRange(M),x(f.currentTarget)}})}function Va({rows:t}){const i=Number(t)||3,r=[];for(let n=0;n<i;n+=1)r.push(e("div",{key:String(n),className:"dti-skeleton-row"},e("div",{className:"dti-skeleton-bar dti-skeleton-lg"}),e("div",{className:"dti-skeleton-bar dti-skeleton-sm"})));return e("div",{className:"dti-skeleton","aria-hidden":"true"},r)}function D({width:t,height:i,radius:r,className:n}){const o={};return t!=null&&(o.width=t),i!=null&&(o.height=i),r!=null&&(o.borderRadius=r),e("div",{className:"dti-skel-block"+(n?" "+n:""),style:Object.keys(o).length?o:void 0})}function ve({children:t}){return e("div",{className:"dti-skel","aria-busy":"true"},e("span",{className:"dti-skel-label",role:"status","aria-live":"polite"},a("loading")),t)}function kt({className:t,children:i}){return e("div",{className:t+" dti-skel-row","aria-hidden":"true"},i)}function ea({count:t}){const i=[];for(let r=0;r<t;r+=1)i.push(e(kt,{key:"brief"+r,className:"dti-brief-card"},e("span",{className:"dti-brief-top"},e(D,{width:22,height:22,radius:6}),e(D,{width:52,height:18,radius:999}),e(D,{width:44,height:12}),e("span",{className:"dti-brief-spacer"}),e(D,{width:48,height:12})),e(D,{width:"62%",height:16}),e(D,{width:"92%",height:12}),e(D,{width:"76%",height:12})));return e("div",{className:"dti-brief-list"},i)}function Ya({railOpen:t=!0}){const i=e("div",{className:"dti-filter-row dti-board-filter","aria-hidden":"true"},[0,1,2].map(d=>e(D,{key:"filter"+d,width:62,height:26,radius:999})),e(D,{width:92,height:26,radius:999}),e(D,{width:96,height:26,radius:999})),r=[];for(let d=0;d<5;d+=1)r.push(e("div",{key:"stat"+d,className:"dti-stat dti-skel-row","aria-hidden":"true"},e(D,{width:"46%",height:11}),e(D,{width:"68%",height:22}),e(D,{width:"58%",height:11})));const n=(d,l)=>{const p=[];for(let c=0;c<l;c+=1)p.push(e("div",{key:d+c,className:"dti-health-row"},e(D,{width:"56%",height:11}),e(D,{width:44,height:10,className:"dti-card-meta"})));return p},o=(d,l,p)=>e("div",{key:d,className:"dti-railpanel dti-skel-row","aria-hidden":"true"},e("div",{className:"dti-railpanel-head"},e(D,{width:70,height:12}),e(D,{width:14,height:12})),l?e("div",{className:"dti-health-grid"},e(D,{width:28,height:11}),e(D,{width:"76%",height:11})):null,p),s=e("aside",{className:"dti-rail","aria-hidden":"true"},o("health",!0,n("issue",3)),o("notices",!1,n("notice",2)));return e(ve,null,e("div",{className:"dti-board-head"},i,e("div",{className:"dti-stats dti-stats-full","aria-hidden":"true"},r)),e("div",{className:"dti-split","data-rail":t===!0?"open":"closed"},e("div",{className:"dti-split-main"},e("div",{className:"dti-reports-page"},e("div",{"aria-hidden":"true"},e(ea,{count:5})))),e("div",{className:"dti-split-rail",hidden:t!==!0},s)))}function Za(){const t=[];for(let i=0;i<6;i+=1)t.push(e(kt,{key:"row"+i,className:"dti-task-row"},e(D,{width:16,height:16,radius:4}),e(D,{width:32,height:32,radius:8}),e(D,{width:"78%",height:13}),e(D,{width:"64%",height:11}),e(D,{width:"56%",height:11}),e(D,{width:56,height:22,radius:999})));return e(ve,null,e("div",{className:"dti-page-body"},e("div",{className:"dti-filter-row","aria-hidden":"true"},[0,1,2].map(i=>e(D,{key:"chip"+i,width:58,height:26,radius:999})),e(D,{width:220,height:26,radius:8})),e("div",{className:"dti-table"},e("div",{className:"dti-table-head","aria-hidden":"true"},e(D,{width:14,height:14,radius:4}),e(D,{width:24,height:12}),e(D,{width:"70%",height:11}),e(D,{width:"64%",height:11}),e(D,{width:"58%",height:11}),e(D,{width:44,height:11})),t)))}function ta(){return e(kt,{className:"dti-card dti-run-row"},e("div",{className:"dti-run-summary"},e("div",{className:"dti-run-main"},e("div",{className:"dti-run-titleline"},e(D,{width:168,height:12}),e(D,{width:52,height:16,radius:999})),e("div",{className:"dti-run-metaline"},e(D,{width:86,height:10}),e(D,{width:58,height:10}),e(D,{width:104,height:10}))),e("div",{className:"dti-run-headactions"},e(D,{width:64,height:26,radius:999}))))}function Ka(){const t=[];for(let i=0;i<5;i+=1)t.push(e(ta,{key:"run"+i}));return e(ve,null,e("div",{className:"dti-run-flat","aria-hidden":"true"},t))}function Ja(){return e(ve,null,e("div",{className:"dti-reports-page"},e("div",{"aria-hidden":"true"},e(ea,{count:4}))))}function aa(){const t=[];for(let i=0;i<4;i+=1)t.push(e(ta,{key:"line"+i}));return e(ve,null,e("div",{className:"dti-detail-pane"},t))}function $a(){const t=(n,o,s)=>e("div",{key:"story"+n+"-"+o,className:"dti-skel-story"},e(D,{width:o%2===0?"92%":"84%",height:12}),...Array.from({length:s},(d,l)=>e(D,{key:"l"+n+"-"+o+"-"+l,width:l===s-1?"62%":"96%",height:9}))),i=[[5,4,3,5,3,4],[4,5,4,3,4,4],[5,3,4,5,3,4]],r=n=>e("div",{key:"col"+n,className:"dti-skel-column"},e(D,{width:n===0?"52%":"64%",height:15,className:"dti-skel-coltitle"}),...i[n].map((o,s)=>t(n,s,o)));return e(ve,null,e("div",{className:"dti-report-frame dti-report-frame-page dti-skel-frame","aria-hidden":"true"},e("div",{className:"dti-skel-masthead"},e(D,{width:"54%",height:34,className:"dti-skel-title"}),e(D,{width:"30%",height:10}),e(D,{width:"22%",height:9})),e("div",{className:"dti-skel-columns"},r(0),r(1),r(2))))}function Xa(t){const i=Date.parse(t&&t.createdAt)||Date.parse(String(t&&t.date||"")+"T08:00:00");if(!Number.isFinite(i))return a("dateAgo",{date:String(t&&t.date||"")});const r=Math.max(0,Math.floor((Date.now()-i)/6e4));return r<1?a("justNow"):r<60?a("minutesAgo",{n:r}):r<1440?a("hoursAgo",{n:Math.floor(r/60)}):r<43200?a("daysAgo",{n:Math.floor(r/1440)}):a("dateAgo",{date:String(t&&t.date||"")})}function Qa({version:t,days:i,onOpen:r,onGotoTasks:n}){const o=i||"0",{state:s,loadMore:d,reload:l,loadingMore:p}=At("/reports?days="+o,t,"reports",20),c=new Date().toISOString().slice(0,10),h=[];if(s.status==="loading")h.push(e(Ja));else if(s.status==="error"&&h.push(e(Ge,{message:s.error,code:s.code,onRetry:l})),s.items.length===0)s.status!=="error"&&h.push(e("div",{className:"dti-empty"},e("div",{className:"dti-empty-icon"},"\u25F7"),e("div",{className:"dti-empty-title"},a("listEmpty")),e("div",{className:"dti-empty-hint"},a("listHint")),e("div",{className:"dti-empty-actions"},e(B,{className:"dti-btn dti-btn-primary",type:"button",onClick:()=>n&&n()},a("viewTasks")+" \u2192"))));else{const T=(U[Y()]||U.zh).categories||{},v=s.items.map(x=>{const f=x.category||"daily";return e("button",{key:x.key||x.date,type:"button",className:"dti-brief-card"+(x.date===c?" dti-report-today":""),title:x.title||x.date,onClick:()=>r(x.key||x.date)},e("span",{className:"dti-brief-top"},e(qe,{category:f}),e("span",{className:"dti-brief-kind"},T[f]||f),e("span",{className:"dti-cat"},a("scheduled")),e("span",{className:"dti-brief-spacer"}),e("span",{className:"dti-brief-time"},Xa(x)),e("span",{className:"dti-brief-open","aria-hidden":"true"},"\u2197")),e("span",{className:"dti-brief-title"},x.title||x.date),e("span",{className:"dti-brief-summary"},x.summary||a("items",{count:x.items})))});h.push(e("div",{className:"dti-brief-list"},...v)),h.push(e(Ue,{shown:s.items.length,total:s.total,hasMore:s.hasMore,onMore:d,busy:p}))}return e("div",{className:"dti-reports-page"},h)}function ei({date:t,onBack:i}){const[r,n]=u.useState({status:"loading",html:"",error:""});u.useEffect(()=>{let c=!0;return n({status:"loading",html:"",error:""}),fetch(Le+"/report/html?date="+encodeURIComponent(t),{headers:{accept:"text/html"}}).then(h=>h.ok?h.text():Promise.reject(new Error("HTTP "+h.status))).then(h=>{c&&n({status:"ready",html:h,error:""})}).catch(h=>{c&&n({status:"error",html:"",error:h&&h.message?h.message:String(h)})}),()=>{c=!1}},[t]);const o=r.html,s=r.error,[d,l]=u.useState(""),p=async()=>{l("");try{await K("/report/open",{date:t})}catch(c){l(c&&c.message?c.message:String(c))}};return e("div",{className:"dti-report-detail"},e("div",{className:"dti-report-detail-bar"},e(B,{className:"dti-btn",type:"button",onClick:i},"\u2190 "+a("back")),e("span",{className:"dti-detail-spacer","aria-hidden":"true"}),d?e("span",{className:"dti-action-error"},d):null,e(B,{className:"dti-btn dti-btn-sm",type:"button",onClick:p,title:a("openHtml")},a("openHtml"))),s?e("div",{className:"dti-error"},e("div",{className:"dti-error-text"},a("loadFailed",{message:s}))):r.status==="loading"?e($a):e("iframe",{className:"dti-report-frame dti-report-frame-page",srcDoc:o,title:t}))}function ti({version:t,inRail:i}){const r=ee("/notices",t);if(!r.data)return null;const o=(Array.isArray(r.data?.notices)?r.data.notices:[]).filter(c=>c.kind!=="succeeded"),s=o.slice(0,4),d=o.length-s.length,l=(c,h)=>{const T=c.runAt||c.completedAt;return e("div",{key:c.kind+"-"+h,className:"dti-notice-row","data-level":c.level||"info"},e("span",{className:"dti-notice-dot","aria-hidden":"true"}),e("div",{className:"dti-notice-main"},e("div",{className:"dti-notice-line"},e("span",{className:"dti-notice-title",title:c.title},c.title),e("span",{className:"dti-notice-state"},Ua(c)),T?e("span",{className:"dti-notice-time"},dt(T)):null),e("div",{className:"dti-notice-detail"},ja(c))))},p=s.length===0?e("div",{className:"dti-empty-hint"},a("noticesEmpty")):e("div",{className:"dti-notice-list"},s.map(l));return e("div",{className:i?"dti-notices dti-notices-inrail":"dti-notices"},i?null:e("div",{className:"dti-section-label"},a("notices")),p,d>0?e("div",{className:"dti-notice-more"},a("noticeMore",{count:d})):null)}function ai({health:t,inRail:i,openSession:r,reportCount:n}){const o=u.useRef(null),[s,d]=u.useState(null);if(u.useEffect(()=>{if(!s)return;const y=R=>{const O=R.target;O&&O.closest&&(O.closest(".dti-issue-pop")||O.closest(".dti-health-issue")||O.closest(".dti-health-link"))||d(null)},w=R=>{R.key==="Escape"&&d(null)},_=R=>{const O=R&&R.target;O&&O.closest&&O.closest(".dti-issue-pop")||d(null)};return document.addEventListener("mousedown",y),document.addEventListener("keydown",w),window.addEventListener("scroll",_,!0),window.addEventListener("resize",_,!0),()=>{document.removeEventListener("mousedown",y),document.removeEventListener("keydown",w),window.removeEventListener("scroll",_,!0),window.removeEventListener("resize",_,!0)}},[s]),!t||typeof t!="object")return null;const l=t.counts&&typeof t.counts=="object"?t.counts:{},p=Array.isArray(t.recentIssues)?t.recentIssues:[],c=Array.isArray(t.nextRuns)?t.nextRuns:[],h=Number(t.total)||0,T=Number(t.windowDays)||0,v=t.scheduler&&typeof t.scheduler=="object"?t.scheduler:null,x=Math.max(0,Number(n)||0),f=U[Y()].state||{},b=y=>f[y==="blocked_requires_user"?"needs_user":y==="unknown_after_restart"?"unknown":y==="skipped_overlap"?"skipped":y]||y,C=y=>y==="failed"||y==="timed_out"||y==="unknown_after_restart"?"bad":y==="missed"||y==="blocked_requires_user"?"warn":null,M=(Number(l.running)||0)+(Number(l.queued)||0)+(Number(l.starting)||0),F=[["succeeded",Number(l.succeeded)||0],["failed",Number(l.failed)||0],["running",M],["timed_out",Number(l.timed_out)||0],["missed",Number(l.missed)||0],["needs_user",Number(l.blocked_requires_user)||0],["unknown",(Number(l.unknown_after_restart)||0)+(Number(l.unknown)||0)]].filter(([,y])=>y>0).map(([y,w])=>(f[y]||y)+" "+w).join(" \xB7 "),z=v!==null&&v.state==="active",L=y=>{const w=y.currentTarget.getBoundingClientRect(),_=380,R=240,O=9,$=10,Z=Math.min(_,Math.max(R,window.innerWidth-24));let J=w.left-O-Z,m;return J<8?(J=Math.max(8,Math.min(w.left,window.innerWidth-Z-8)),m=w.bottom+12):m=Math.max(8,w.top-$),{left:J,top:m,width:Z}},H=(y,w,_)=>{if(_&&_.stopPropagation&&_.stopPropagation(),s&&s.kind==="issue"&&s.index===w){d(null);return}d({kind:"issue",issue:y,index:w,...L(_)})},j=y=>{if(y&&y.stopPropagation&&y.stopPropagation(),s&&s.kind==="scheduler"){d(null);return}d({kind:"scheduler",...L(y)})},G=()=>{if(!v||v.state==="unavailable")return a("schedulerDetailUnavailable");if(v.state==="standby")return a("schedulerDetailStandby");const y=v.lastFiredAt?dt(v.lastFiredAt):"";return y?v.state==="stopped"?a("schedulerDetailStopped",{value:y,cycle:Number(v.minCycleHours)||0}):a("schedulerDetailActive",{value:y}):a("schedulerDetailUnavailable")},W=i?[]:[e("div",{className:"dti-section-label"},a("runHealth"))];if(W.push(e("div",{className:"dti-health-section"},e("div",{className:"dti-health-grid"},e("span",{className:"dti-health-key"},a("healthRuns")),e("span",{className:"dti-health-val"},F||a("noRunRecord")),e("span",{className:"dti-health-key"},a("healthReports")),e("span",{className:"dti-health-val"},a("healthReportsDone",{count:x})),e("span",{className:"dti-health-key"},a("scheduler")),v!==null?e("span",{className:"dti-health-val dti-health-link"+(z?"":" dti-health-bad"),role:"button",tabIndex:0,"aria-expanded":s&&s.kind==="scheduler"?"true":"false",title:a("scheduler"),onClick:j,onKeyDown:y=>{(y.key==="Enter"||y.key===" "||y.key==="Spacebar")&&(y.preventDefault(),j(y))}},a(z?"schedulerOk":"schedulerBad")):e("span",{className:"dti-health-val"},"\u2014")))),W.push(e("div",{className:"dti-health-section"},e("div",{className:"dti-health-title"},a("recentIssues")),p.length>0?p.map((y,w)=>{const _=C(y.status);return e("div",{key:String(w),className:"dti-health-row dti-health-issue",role:"button",tabIndex:0,"aria-expanded":s&&s.kind==="issue"&&s.index===w?"true":"false",title:a("recentIssues"),onClick:R=>H(y,w,R),onKeyDown:R=>{(R.key==="Enter"||R.key===" "||R.key==="Spacebar")&&(R.preventDefault(),H(y,w,R))}},e("span",{className:"dti-health-dot","data-tone":_||void 0}),e("span",{className:"dti-health-name"},y.title||y.taskId||"\u2014"),e("span",{className:"dti-health-status","data-tone":_||void 0},b(y.status)),y.resumed===!0?e("span",{className:"dti-health-recovered"},a("runResumed")):null,y.recoveredByRunId?e("span",{className:"dti-health-recovered"},a("healthRecovered")):null)}):e("div",{className:"dti-health-empty"},h>0?T>0?a("healthNoIssues",{count:T}):a("healthNoIssuesAll"):a("noRunRecord")))),W.push(e("div",{className:"dti-health-section"},e("div",{className:"dti-health-title"},a("nextRuns")),c.length>0?c.map((y,w)=>e("div",{key:String(w),className:"dti-health-row"},e("span",{className:"dti-health-name"},y.title||y.id),e("span",{className:"dti-card-meta",title:me(y.nextRunAt)},Da(y.nextRunAt)))):e("div",{className:"dti-health-empty"},a("nextRunsEmpty")))),s){const y={left:s.left+"px",top:s.top+"px",width:s.width+"px"};if(s.kind==="scheduler")W.push(e("div",{className:"dti-issue-pop",role:"dialog",style:y,onMouseDown:w=>{w&&w.stopPropagation&&w.stopPropagation()}},e("div",{className:"dti-issue-pop-body"},e("div",{className:"dti-issue-pop-head"},e("span",{className:"dti-issue-pop-title"},a("scheduler"))),e("div",{className:"dti-issue-pop-meta"},a(z?"schedulerOk":"schedulerBad")),e("div",{className:"dti-issue-pop-text"},G()))));else{const w=s.issue||{},_=Array.isArray(w.errors)?w.errors:[];W.push(e("div",{className:"dti-issue-pop",role:"dialog",style:y,onMouseDown:R=>{R&&R.stopPropagation&&R.stopPropagation()}},e("div",{className:"dti-issue-pop-body"},e("div",{className:"dti-issue-pop-head"},e("span",{className:"dti-issue-pop-title"},w.title||w.taskId||"\u2014")),e("div",{className:"dti-issue-pop-meta"},b(w.status||"")+" \xB7 "+a("errors",{count:Number(w.errorCount)||0})+" \xB7 "+(w.startedAt?me(w.startedAt):"\u2014")),_.length===0?e("div",{className:"dti-issue-pop-empty"},a("noRunRecord")):e("div",{className:"dti-issue-pop-errors"},_.map((R,O)=>e("div",{key:"err"+O,className:"dti-issue-err"},R.tool||R.call||R.code?e("div",{className:"dti-issue-errhead"},R.tool?e("span",{className:"dti-issue-errtool"},R.tool):null,R.call?e("span",{className:"dti-issue-errcall",title:String(R.call)},String(R.call)):null,R.code?e("code",{className:"dti-issue-errcode"},String(R.code)):null):null,e("div",{className:"dti-issue-errmsg"},String(R.message||""))))),w.sessionId&&r?e("div",{className:"dti-issue-pop-actions"},e(B,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>{d(null),r(String(w.sessionId))}},a("openSession"))):null)))}}return e("div",{ref:o,className:i?"dti-health dti-health-inrail":"dti-health"},W)}function ia({id:t,title:i,meta:r,action:n,open:o,onToggle:s,children:d}){return e("section",{className:"dti-railpanel",id:t,"data-collapsed":o===!0?"false":"true"},e("div",{className:"dti-railpanel-head"},e("button",{type:"button",className:"dti-railpanel-toggle","aria-expanded":o===!0?"true":"false","aria-controls":t+"-body",title:a(o===!0?"collapsePanel":"expandPanel"),onClick:s},e("span",null,i),e(Ft,{size:14,className:"dti-railpanel-chevron"})),r||null,n||null),e("div",{id:t+"-body",className:"dti-railpanel-body",hidden:o!==!0},d))}function ii({version:t,days:i,onGotoTasks:r,onGotoRuns:n,openSession:o}){const s=ee("/summary"+(i&&i!=="0"?"?days="+i:""),t),[d,l]=pt("dti.panel.health",!0),[p,c]=pt("dti.panel.notices",!0),h=s.data&&s.data.health?s.data.health:null,T=i&&i!=="0"?a("healthWindowDays",{count:Number(i)}):a("healthWindowAll");return e("aside",{className:"dti-rail"},e(ia,{id:"dti-panel-health",title:a("runHealth"),meta:e("span",{className:"dti-health-window"},T),action:n?e(B,{className:"dti-btn dti-btn-sm",type:"button",onClick:n},a("healthViewRuns")):null,open:d,onToggle:()=>l(!d)},h?e(ai,{health:h,inRail:!0,openSession:o,reportCount:s.data&&s.data.reportCount}):e("div",{className:"dti-empty-hint"},a("loading"))),e(ia,{id:"dti-anchor-notices",title:a("notices"),open:p,onToggle:()=>c(!p)},e(ti,{version:t,inRail:!0})))}function ri({version:t,days:i,onGotoTasks:r}){const n="/summary"+(i&&i!=="0"?"?days="+i:""),o=ee(n,t);return e(wt,{state:o,onRetry:()=>location.reload()},s=>{const d=[{label:a("reports"),value:s.reportCount,hint:s.latestReport||"\u2014",jump:"reports"},{label:a("latestItems"),value:s.latestReportItems,hint:a("items",{count:s.latestReportItems}),jump:"reports"},{label:a("taskTotal"),value:s.taskCount,hint:a("enabledTasks")+" "+s.enabledTasks,jump:"tasks"},{label:a("totalRuns"),value:s.runCount,hint:a("success")+" "+s.successCount+" \xB7 "+a("failed")+" "+s.failureCount,jump:"heatmap"},{label:a("totalErrors"),value:s.totalErrors,hint:a("todayReport")+" "+s.todayRuns,tone:s.totalErrors>0?"err":"",jump:"notices"}];return e("div",{className:"dti-stats dti-stats-full"},d.map(l=>e(Xt,{key:l.label,label:l.label,value:l.value,hint:l.hint,tone:l.tone,onClick:l.jump==="tasks"&&r?r:()=>Ga(l.jump)})))})}function ni({version:t,days:i,onOpenReport:r,onGotoTasks:n}){return e("div",{className:"dti-page-body"},e("div",{id:"dti-anchor-reports"},e(Qa,{version:t,days:i,onOpen:r,onGotoTasks:n})))}function si({version:t}){const i=ee("/heatmap?year=1",t),r=u.useRef(null),[n,o]=u.useState(null);if(!i.data)return null;const s=Array.isArray(i.data?.cells)?i.data.cells:[];if(s.length===0)return null;const d=i.data?.summary||s.reduce((m,S)=>(m.total+=S.total||0,m.success+=S.success||0,m.failed+=S.failed||0,m),{total:0,success:0,failed:0}),l=(()=>{const m=[...new Set(s.filter(A=>A.total>0).map(A=>A.total))].sort((A,I)=>A-I);if(m.length===0)return{level:()=>0,span:()=>""};if(m.length===1){const A=m[0]<=1?1:m[0]<=3?2:m[0]<=6?3:4;return{level:I=>I>0?A:0,span:I=>I===A?a("heatSpanSingle",{count:m[0]}):""}}const S=[1,2,3].map(A=>m[Math.max(0,Math.floor(A*m.length/4)-1)]),N=A=>{if(A<=0)return 0;let I=1;for(const X of S)A>X&&(I+=1);return Math.min(4,I)};return{level:N,span:A=>{const I=m.filter(de=>N(de)===A);if(I.length===0)return"";const X=I[0];if(A===4)return a("heatSpanOpen",{from:X});const ae=I[I.length-1];return X===ae?a("heatSpanSingle",{count:X}):a("heatSpan",{from:X,to:ae})}}})(),p=m=>l.level(m),c=m=>l.span(m),h=m=>"dti-heat-cell dti-heat-l"+p(m.total)+(m.failed>0?" dti-heat-fail":"")+(m.future&&m.total===0?" dti-heat-future":""),v=(m=>(new Date(m+"T00:00:00").getDay()+6)%7)(s[0].date),x=[];for(let m=0;m<v;m+=1)x.push(null);s.forEach(m=>x.push(m));const f=Math.ceil(x.length/7),b=new Date(s[0].date+"T00:00:00"),C=new Date(b);C.setDate(b.getDate()-v);const M=U[Y()].monthsShort||[],P=b.getMonth(),F=[];let z=-1,L=-99;for(let m=0;m<f;m+=1){const S=new Date(C);S.setDate(C.getDate()+m*7);const N=S.getMonth(),E=N!==z;E&&(z=N);const A=m===0&&N!==P,I=m-L>=3,X=E&&!A&&I;X&&(L=m),F.push({key:m,label:X?M[N]||String(N+1):""})}const H=U[Y()].heatWeekdays||["","","","","","",""],j=(()=>{const m=s[0].date,S=s[s.length-1].date,N=E=>E.slice(0,4)+"."+E.slice(5,7);return N(m)+" \u2013 "+N(S)})(),G=U[Y()].weekdayShort||[],W=m=>String(m).padStart(2,"0"),y=m=>{const S=new Date(m.date+"T00:00:00"),N=G[S.getDay()]||"";return Y()==="zh"?S.getFullYear()+"\u5E74"+(S.getMonth()+1)+"\u6708"+S.getDate()+"\u65E5 "+N:N+" "+S.getFullYear()+"-"+W(S.getMonth()+1)+"-"+W(S.getDate())},w=m=>{if(m.future&&m.total===0)return a("heatFuture");if(m.total===0)return a("heatNoRuns");const S=[m.total+" "+a("totalRuns")];return m.success>0&&S.push(m.success+" "+a("success")),m.failed>0&&S.push(m.failed+" "+a("failed")),S.join(" \xB7 ")},_=(m,S)=>{const N=r.current;if(!N)return;const E=S.currentTarget.getBoundingClientRect(),A=N.getBoundingClientRect(),I=110,X=Math.min(Math.max(E.left-A.left+E.width/2,I),Math.max(I,A.width-I));o({cell:m,left:X,top:E.top-A.top-7})},R={gridTemplateColumns:"repeat("+f+", minmax(0, 1fr))"},O=[];F.forEach(m=>{m.label&&O.push(e("span",{key:"m"+m.key,className:"dti-heat-month",style:{gridColumn:m.key+1}},m.label))});const $=[];H.forEach((m,S)=>{m&&$.push(e("span",{key:"w"+S,className:"dti-heat-weekday",style:{gridRow:S+1}},m))});const Z=[];for(let m=0;m<f;m+=1)for(let S=0;S<7;S+=1){const N=x[m*7+S];N&&Z.push(e("div",{key:N.date,className:h(N),style:{gridColumn:m+1,gridRow:S+1},onMouseEnter:E=>_(N,E),"aria-label":N.date}))}const J=[];return d.failed>0&&J.push(e("span",{key:"fk",className:"dti-heat-key"},e("span",{className:"dti-heat-failbox"}),a("hasFailure"))),J.push(e("span",{key:"ll",className:"dti-heat-legendlabel"},a("less"))),[0,1,2,3,4].forEach(m=>J.push(e("span",{key:"l"+m,className:"dti-heat-sample dti-heat-l"+m,title:m===0?a("heatNoRuns"):c(m)}))),J.push(e("span",{key:"lm",className:"dti-heat-legendlabel"},a("heatMore"))),e("div",{className:"dti-heat",ref:r},e("div",{className:"dti-heat-head"},e("div",{className:"dti-heat-headtit"},e("span",{className:"dti-heat-title"},a("heatmap")),e("span",{className:"dti-heat-sub"},a("heatmapYear",{year:(s[0].date||"").slice(0,4)}))),e("div",{className:"dti-heat-stats"},e("span",{className:"dti-heat-stat"},e("span",{className:"dti-heat-dot dti-heat-dot-ok","aria-hidden":"true"}),e("b",null,String(d.success)),a("success")),e("span",{className:"dti-heat-stat"},e("span",{className:"dti-heat-dot dti-heat-dot-err","aria-hidden":"true"}),e("b",null,String(d.failed)),a("failed")),e("span",{className:"dti-heat-stat dti-heat-stat-total"},e("b",null,String(d.total)),a("totalRuns")))),e("div",{className:"dti-heat-body"},e("div",{className:"dti-heat-weekdays","aria-hidden":"true"},$),e("div",{className:"dti-heat-scroll"},e("div",{className:"dti-heat-canvas"},e("div",{className:"dti-heat-months",style:R,"aria-hidden":"true"},O),e("div",{className:"dti-heat-grid",style:R,role:"img","aria-label":a("heatmap"),onMouseLeave:()=>o(null)},Z)))),e("div",{className:"dti-heat-foot"},e("span",{className:"dti-heat-range"},j),e("span",{className:"dti-heat-legend"},J)),n===null?null:e("div",{className:"dti-heat-tip",role:"tooltip",style:{left:n.left+"px",top:n.top+"px"}},e("span",{className:"dti-heat-tipdate"},y(n.cell)),e("span",{className:"dti-heat-tipmeta"},w(n.cell))))}function Ye({label:t,display:i,options:r,multiple:n,onPick:o}){const[s,d]=u.useState(!1),l=r.map(h=>h.separator===!0?{type:"separator",id:String(h.value)}:{id:String(h.value),label:h.label,...Array.isArray(h.sub)?{submenu:h.sub.map(T=>({id:String(T.value),label:T.label}))}:{}}),p=r.filter(h=>h.checked===!0).map(h=>String(h.value)),c=n?{selectedIds:p}:{selectedId:p[0]};return e("div",{className:"dti-trig-field"},e("span",{className:"dti-trig-label"},t),e(Lt,{open:s,anchor:e("button",{type:"button",className:"dti-trig-btn","aria-haspopup":"menu","aria-expanded":s===!0?"true":"false","aria-label":t+"\uFF1A"+i,title:i,onClick:()=>d(h=>!h)},e("span",{className:"dti-trig-value"},i),e("span",{className:"dti-trig-caret"},"\u25BE")),items:l,...c,onSelect:h=>{o(h),n||d(!1)},onClose:()=>d(!1),align:"start",portal:!0}))}function ra({freq:t,time:i,timeZone:r,weekdays:n,dayOfMonth:o,patch:s,disabled:d}){const l=a(t==="daily"?"freqDaily":t==="weekly"?"freqWeekly":t==="monthly"?"freqMonthly":"freqOnce"),p=e(Ye,{label:a("freqLabel"),display:l,options:[["daily","freqDaily"],["weekly","freqWeekly"],["monthly","freqMonthly"],["once","freqOnce"]].map(([b,C])=>({value:b,label:a(C),checked:t===b})),onPick:b=>s({freq:b})}),c=(Array.isArray(n)?n:[]).slice().sort((b,C)=>b-C),h=c.length===0?a("dayNone"):Gt(c),T=e(Ye,{label:a("weekdays"),display:h,multiple:!0,options:[{value:"__workdays",label:a("dayWorkdays"),checked:c.join(",")==="1,2,3,4,5"},{value:"__weekend",label:a("dayWeekend"),checked:c.join(",")==="6,7"},{value:"__sep",separator:!0}].concat(na.map(b=>({value:String(b.value),label:(U[Y()].weekdayNames||[])[b.value-1]||b.label,checked:c.includes(b.value)}))),onPick:b=>{if(b==="__workdays"){s({weekdays:[1,2,3,4,5]});return}if(b==="__weekend"){s({weekdays:[6,7]});return}const C=Number(b);if(!na.some(P=>P.value===C))return;const M=c.includes(C)?c.filter(P=>P!==C):c.concat(C).sort((P,F)=>P-F);M.length>0&&s({weekdays:M})}}),v=Number(o),x=o==="last"?a("dayOfMonthLast"):v===1?a("dayFirst"):v===15?a("dayMidMonth"):a("dayOfMonthItem",{day:v}),f=e(Ye,{label:a("dayOfMonth"),display:x,options:[{value:"1",label:a("dayFirst"),checked:v===1},{value:"15",label:a("dayMidMonth"),checked:v===15},{value:"last",label:a("dayOfMonthLast"),checked:o==="last"},{value:"__custom",label:a("dayCustom"),checked:o!=="last"&&v!==1&&v!==15,sub:ui.map(b=>({value:String(b),label:a("dayOfMonthItem",{day:b}),checked:o!=="last"&&v===b}))}],onPick:b=>{b!=="__custom"&&s({dayOfMonth:b==="last"?"last":Number(b)})}});return e("div",{className:"dti-trig-card"+(d===!0?" dti-trig-card-off":"")},e("div",{className:"dti-trig-row"},e("div",{className:"dti-trig-pair"},p,t==="weekly"?T:null,t==="monthly"?f:null)),e("div",{className:"dti-trig-row"},e("div",{className:"dti-trig-clock"},e("div",{className:"dti-trig-field"},e("span",{className:"dti-trig-label"},a("timeLabel")),e("input",{className:"dti-input dti-input-time dti-trig-time",type:"time",value:i,disabled:d===!0,onChange:b=>s({time:b.target.value})}))),e("div",{className:"dti-trig-zone"},e(Ye,{label:a("timeZone"),display:r,options:di.map(b=>({value:b,label:b,checked:b===r})),onPick:b=>s({timeZone:b})}))))}function oi({task:t,open:i,onToggle:r,onClose:n,onOpen:o,onRefresh:s}){const[d,l]=u.useState(""),[p,c]=u.useState(""),h=async(f,b)=>{l(b),c("");try{if(f==="open"){o(t),l("");return}if(f==="hibernate"){await K("/task/hibernate",{id:t.id}),s&&s();return}if(f==="sync"){await K("/task/sync",{id:t.id}),s&&s();return}await K("/task/action",{id:t.id,action:f,copySuffix:f==="duplicate"?a("copySuffix"):void 0}),s&&s()}catch(C){c(C?.message||a("actionFailed")),l("")}},T=[{id:"open",label:a("editTask"),icon:e(Na,{size:14})},{id:"toggle",label:t.status==="active"?a("pause"):a("resume"),icon:e(t.status==="active"?Ta:Ot,{size:14})},{id:"run",label:a("runNow"),icon:e(Ot,{size:14})},{id:"duplicate",label:a("duplicate"),icon:e(ka,{size:14})}],v=[];t.origin==="builtin"?(v.push(e(nt,{key:"sync",separatorBefore:!0,icon:e(Pt,{size:14}),onSelect:()=>{n(),h("sync")}},a("syncTemplate"))),v.push(e(nt,{key:"hibernate",icon:e(Pt,{size:14}),onSelect:()=>{n(),h("hibernate")}},a("hibernate")))):v.push(e(nt,{key:"delete",danger:!0,separatorBefore:!0,icon:e(Ca,{size:14}),onSelect:()=>{n(),!(typeof window<"u"&&!window.confirm(a("deleteTaskConfirm",{title:t.title||t.id})))&&h("delete","\u2026")}},a("deleteTask")));const x=[e(Lt,{open:i,anchor:e("button",{className:"dti-menu-btn",type:"button",title:a("more"),"aria-haspopup":"menu","aria-expanded":i?"true":"false",onClick:r},d||e(Sa,{size:16})),items:T,children:v,onSelect:f=>{if(n(),f==="toggle"){h(t.status==="active"?"pause":"resume");return}h(f)},onClose:n,align:"end",portal:!0})];return p&&x.push(e("span",{className:"dti-action-error"},p)),e("div",{className:"dti-menu-wrap"},x)}function se(t){const i=String(t&&t.category||"");return Object.prototype.hasOwnProperty.call(ot,i)?i:"daily"}function li({task:t,onOpen:i,picked:r,onPick:n,onRefresh:o,menuOpen:s,onMenuToggle:d,onMenuClose:l}){const p=t.status==="active"?a("enabled"):t.status==="paused"?a("paused"):a("ended"),c=t.status==="active"?" dti-pill-ok":t.status==="ended"?" dti-pill-err":"",h=()=>i(t);return e("div",{className:"dti-task-row"+(r?" dti-row-picked":"")},e("input",{className:"dti-pick",type:"checkbox",checked:r===!0,"aria-label":t.title||t.id,onChange:()=>n&&n(),onClick:T=>T.stopPropagation()}),e("div",{className:"dti-task-iconcell"},e(qe,{category:se(t)})),e("div",{className:"dti-task-titleblock",role:"button",tabIndex:0,onClick:h,onKeyDown:T=>{(T.key==="Enter"||T.key===" ")&&(T.preventDefault(),h())}},e("div",{className:"dti-task-namerow"},e("span",{className:"dti-card-title"},t.title||t.id),e("span",{className:"dti-cat dti-cat-"+se(t)},(U[Y()].categories||{})[se(t)]||se(t)),t.origin==="builtin"?e("span",{className:"dti-tag"},a("builtin")):null),t.description?e("div",{className:"dti-task-desc"},t.description):null),e("div",{className:"dti-task-sched"},e("div",{className:"dti-task-sched-trigger"},St(t)||"\u2014"),t.timeZone?e("div",{className:"dti-task-sched-zone"},t.timeZone):null),e("div",{className:"dti-task-next"},e("div",{className:"dti-task-next-at"},t.nextRunAt?me(t.nextRunAt):"\u2014"),t.nextRunAt?e("div",{className:"dti-task-next-rel"},za(t.nextRunAt)):null),e("div",{className:"dti-task-statuscell"},e(vt,{className:"dti-pill"+c},p),e(oi,{task:t,open:s===!0,onToggle:d,onClose:l,onOpen:i,onRefresh:o})))}const na=[1,2,3,4,5,6,7].map(t=>({value:t,get label(){return(U[Y()].weekdayLetters||[])[t-1]||String(t)}})),di=["Asia/Shanghai","Asia/Hong_Kong","Asia/Tokyo","Asia/Singapore","Europe/London","Europe/Paris","America/New_York","America/Los_Angeles","UTC"],ci={standard:"presetStandardName",ptc:"presetPtcName",minimal:"presetMinimalName",cordis:"presetCordisName"};function Nt(t,i){const r=ci[String(t)];return r?a(r):String(i||t||"")}const ui=Array.from({length:31},(t,i)=>i+1);function sa(t){if(!t||typeof t!="object")return;const i=String(t.kind||t.cadence||""),r=String(t.time||"").length===5?String(t.time)+":00":String(t.time||""),n=String(t.timeZone||"Asia/Shanghai");if(r){if(i==="weekly"){const o=Array.isArray(t.weekdays)?t.weekdays.map(Number).filter(s=>s>=1&&s<=7).sort((s,d)=>s-d):[];return o.length>0?{kind:"weekly",weekly:{time:r,time_zone:n,weekdays:o}}:void 0}if(i==="monthly"||i==="cron"){const o=t.dayOfMonth==="last"?28:Math.min(31,Math.max(1,Number(t.dayOfMonth)||1)),[s,d]=r.split(":");return{kind:"cron",cron:{expression:d+" "+s+" "+o+" * *",time_zone:n}}}if(i==="daily")return{kind:"daily",daily:{time:r,time_zone:n}}}}function oa(t){const i=String(t&&(t.kind||t.cadence)||"daily");if(i==="weekly"){const r=Array.isArray(t.weekdays)?t.weekdays.map(Number).filter(l=>l>=1&&l<=7).sort((l,p)=>l-p):[],n=Gt(r),o=["dayEvery","dayWorkdays","dayWeekend"].some(l=>n===a(l)),s=(U[Y()]||{}).weekdayLetters||[],d=o?n:r.map(l=>s[l-1]||"").filter(Boolean).join((U[Y()]||{}).listSep||"\u3001");return d?a("freqWeekly")+d:a("freqWeekly")}if(i==="monthly"||i==="cron"){const r=t.dayOfMonth;if(r==="last")return a("freqMonthly")+a("dayOfMonthLast");const n=Number(r);return Number.isFinite(n)&&n>=1&&n<=31?a("freqMonthly")+" "+a("dayOfMonthItem",{day:n}):a("freqMonthly")}return a(i==="once"||i==="at"?"freqOnce":"freqDaily")}function St(t){const i=oa(t),r=String(t&&t.time||"").slice(0,5);return r?i+" "+r:i}function pi(t){const i=String(t||"").toLowerCase(),r=["success","passed","ok","done"].includes(i)?"succeeded":["error","errored"].includes(i)?"failed":["timeout"].includes(i)?"timed_out":["cancelled"].includes(i)?"canceled":i;return r==="succeeded"?{value:a("success"),tone:"ok"}:["failed","timed_out","canceled","blocked_requires_user","unknown_after_restart"].includes(r)?{value:a("failed"),tone:"err"}:r?{value:(U[Y()].state||{})[r]||r,tone:""}:{value:a("notRunYet"),tone:""}}function hi({stats:t,runs:i,runsLabel:r,emptyRunsLabel:n,onOpenRuns:o,onOpenSession:s,onCancelRun:d,exec:l,tech:p}){return e("div",{className:"dti-overview"},e("div",{className:"dti-stats"},(t||[]).map((c,h)=>e(Xt,{key:String(h),label:c.label,value:c.value,hint:c.hint,tone:c.tone,size:c.size}))),e("div",{className:"dti-panel"},e("div",{className:"dti-panel-head"},e("div",{className:"dti-panel-title"},r),o?e("button",{type:"button",className:"dti-linkbtn",onClick:o},a("fullRecord")+" \u203A"):null),Array.isArray(i)&&i.length>0?e("div",{className:"dti-page-body dti-recent-runs"},i.map((c,h)=>e(Rt,{key:String(c.runId||c.sessionId||h),run:c,onCancel:d,onOpenSession:s}))):e("div",{className:"dti-panel-empty"},n)),e("div",{className:"dti-panel"},e("div",{className:"dti-panel-title"},a("execEnv")),e("div",{className:"dti-env-grid"},(l||[]).map((c,h)=>e("div",{key:String(h),className:"dti-env-item"},e("div",{className:"dti-env-label"},c.label),e("div",{className:"dti-env-value"},c.value||"\u2014")))),Array.isArray(p)&&p.length>0?e("div",{className:"dti-tech-block"},e("div",{className:"dti-panel-divider"}),e("div",{className:"dti-panel-subtitle"},a("techInfo")),p.map((c,h)=>e("div",{key:String(h),className:"dti-kv"},e("span",{className:"dti-k"},c.label),e("span",{className:"dti-v"},c.value||"\u2014")))):null))}function la({task:t,onBack:i,version:r,onChanged:n,onOpenSession:o}){const[s,d]=u.useState("overview"),l=At("/runs?taskId="+encodeURIComponent(t.id),r,"runs",20),p=ee("/notices",r),c=ee("/modes",0),h=ee("/workspaces",0),T=[{value:"overview",label:a("overview")},{value:"config",label:a("config")},{value:"runs",label:a("runs")},{value:"notices",label:a("notices")}];let v;if(s==="config")v=e(da,{task:t,onSaved:n});else if(s==="notices")v=e(wt,{state:p,onRetry:()=>location.reload(),skeleton:e(aa)},x=>{const b=(Array.isArray(x.notices)?x.notices:[]).filter(M=>String(M.taskId||"")===String(t.id||""));if(b.length===0)return e(Ve,{title:a("noticesEmpty")});const C=M=>M==="error"?" dti-pill-err":M==="warn"?" dti-pill-warn":"";return e("div",{className:"dti-detail-pane"},b.map((M,P)=>e("div",{key:String(P),className:"dti-notice-row"},e(vt,{className:"dti-pill"+C(M.level)},M.level),e("span",{className:"dti-notice-title"},M.title),e("span",{className:"dti-card-meta"},M.detail))))});else if(s==="runs"){const x=l.state,f=x.items;x.status==="loading"&&f.length===0?v=e(aa):x.status==="error"&&f.length===0?v=e("div",{className:"dti-error"},e("div",{className:"dti-error-text"},a("loadFailed",{message:x.error})),e(B,{className:"dti-btn",type:"button",onClick:()=>l.reload()},a("retry"))):f.length===0?v=e(Ve,{title:a("noRunRecord")}):v=e("div",null,x.status==="error"?e(Ge,{message:x.error,code:x.code,onRetry:()=>l.reload()}):null,e("div",{className:"dti-run-flat"},f.map((b,C)=>e(Rt,{key:String(b.runId||b.sessionId||C),run:b,onCancel:n,onOpenSession:o}))),e(Ue,{shown:f.length,total:x.total,hasMore:x.hasMore,onMore:l.loadMore,busy:l.loadingMore}))}else{const x=l.state.items,f=(U[Y()].categories||{})[t.category]||t.category||"\u2014",b=t.origin==="builtin"?a("originBuiltin"):t.origin==="custom"?a("originCustom"):"\u2014",C=(c.data&&Array.isArray(c.data.modes)?c.data.modes:[]).find(y=>String(y.id)===String(t.mode)),M=t.mode?Nt(t.mode,C&&(C.title||C.id)):a("autoMode"),P=h.data&&Array.isArray(h.data.workspaces)?h.data.workspaces:[],F=h.data&&typeof h.data.defaultWorkspace=="string"?h.data.defaultWorkspace:"",z=F?P.find(y=>String(y.id)===F):void 0,L=t.workspaceTitle||t.workspace||(z?String(z.title||z.path||F)+"\uFF08"+a("defaultTag")+"\uFF09":a("followDefault")),H=t.state==="dormant",j=H?a("notAdded"):t.status==="active"?a("enabled"):t.status==="ended"?a("ended"):a("paused"),G=H?a("noRunHint"):t.status==="active"?t.nextRunAt?me(t.nextRunAt):a("notRunYet"):t.status==="paused"?a("paused"):a("noRunHint"),W=H?{value:a("notRunYet"),tone:""}:pi(t.lastDeliveryStatus||(t.lastDelivery?t.lastDelivery.status:""));v=e(hi,{stats:[{label:a("status"),value:j,hint:b,size:"sm"},{label:a("nextRun"),value:G,hint:t.status==="active"?"":a("noAutoRun"),size:"sm"},{label:a("lastResult"),value:W.value,tone:W.tone,hint:t.lastDelivery?me(t.lastDelivery.deliveredAt):a("resultAfterRun"),size:"sm"},{label:a("schedule"),value:oa(t),hint:[t.time,t.timeZone].filter(Boolean).join(" \xB7 "),size:"sm"}],runs:x.slice(0,3),runsLabel:a("recentRuns",{count:3}),emptyRunsLabel:a("noRunRecord"),onOpenRuns:()=>d("runs"),onOpenSession:o,onCancelRun:n,exec:[{label:a("runMode"),value:M},{label:a("workspace"),value:L},{label:a("category"),value:f}],tech:[{label:a("taskId"),value:t.id},{label:a("origin"),value:b},t.sourceBuiltinId?{label:a("templateId"),value:t.sourceBuiltinId}:null,{label:a("createdAtLabel"),value:t.createdAt?me(t.createdAt):""},{label:a("updatedAtLabel"),value:t.updatedAt?me(t.updatedAt):""}].filter(Boolean)})}return e("div",{className:"dti-detail"},e("div",null,e(B,{className:"dti-btn",type:"button",onClick:i},"\u2190 "+a("back"))),e("div",{className:"dti-detail-head"},e("div",{className:"dti-detail-titlerow"},e("div",{className:"dti-detail-identity"},e(qe,{category:se(t),size:"lg"}),e("div",{className:"dti-detail-heading"},e("div",{className:"dti-detail-namerow"},e("h2",{className:"dti-detail-title"},t.title||t.id),e(vt,{className:"dti-pill "+(t.state==="dormant"?"dti-pill-warn":t.status==="active"?"dti-pill-ok":t.status==="ended"?"dti-pill-err":"dti-pill-warn")},t.state==="dormant"?a("notAdded"):t.status==="active"?a("enabled"):t.status==="ended"?a("ended"):a("paused"))),t.description?e("div",{className:"dti-detail-sub"},t.description):null)),e("div",{className:"dti-row-gap"},t.state==="dormant"?e(ge,{label:a("addTemplate"),primary:!0,busyLabel:"\u2026",onClick:async()=>{await K("/task/from-template",{templateId:t.sourceBuiltinId||t.id,title:t.title,description:t.description,instruction:t.instruction,category:t.category,...sa(t)?{timing:sa(t)}:{}}),i&&i(),n&&n()}}):null,t.state!=="dormant"&&e(ge,{label:a("runNow"),primary:!0,busyLabel:a("running"),onClick:async()=>{await K("/task/action",{id:t.id,action:"run"}),n&&n()}}),t.state!=="dormant"&&e(ge,{label:t.status==="active"?a("pause"):a("resume"),onClick:async()=>{await K("/task/action",{id:t.id,action:t.status==="active"?"pause":"resume"}),n&&n()}}),t.state!=="dormant"&&t.origin==="builtin"?e(ge,{label:a("copyMine"),onClick:async()=>{await K("/task/copy",{id:t.id}),i&&i(),n&&n()}}):null,t.state!=="dormant"&&t.origin==="builtin"?e(ge,{label:a("hibernate"),onClick:async()=>{await K("/task/hibernate",{id:t.id}),i&&i(),n&&n()}}):null,t.state==="dormant"||t.origin==="builtin"?null:e(ge,{label:a("delete"),busyLabel:a("deleting"),onClick:async()=>{typeof window<"u"&&!window.confirm(a("deleteConfirm",{title:t.title||t.id}))||(await K("/task/action",{id:t.id,action:"delete"}),i&&i(),n&&n())}}))),e("div",{className:"dti-card-meta"},St(t))),e(Ht,{id:"dti-task-panes",value:s,options:T,label:a("overview"),disabled:!1,className:"dti-segmented",onChange:d}),v)}function da({task:t,onSaved:i}){const n=(t.origin||(t.builtin?"builtin":"custom"))==="builtin",o=U[Y()].categories||{},s=t.effectiveLimits||{},[d,l]=u.useState(t.title||""),[p,c]=u.useState(t.description||""),[h,T]=u.useState(String(t.instruction||"")),[v,x]=u.useState(t.category||"daily"),[f,b]=u.useState(t.kind==="weekly"||t.category==="weekly"?"weekly":t.kind==="monthly"||t.category==="monthly"?"monthly":"daily"),[C,M]=u.useState(t.time||"08:00"),[P,F]=u.useState(t.timeZone||"Asia/Shanghai"),[z,L]=u.useState(t.workspace||""),[H,j]=u.useState(t.workspaceTitle||""),[G,W]=u.useState(t.mode||"dsh-dti-intel"),y=ee("/workspaces",0),w=ee("/modes",0),_=u.useRef(!1),R=u.useRef(!1);u.useEffect(()=>{if(t.state!=="dormant"||_.current)return;const g=y.data;if(!g||(_.current=!0,z))return;const q=typeof g.defaultWorkspace=="string"?g.defaultWorkspace:"";if(!q)return;const he=(Array.isArray(g.workspaces)?g.workspaces:[]).find(Fe=>String(Fe.id)===q);L(q),j(he?String(he.title||he.path||q):q)},[t.state,y.data,z]);const[O,$]=u.useState(Array.isArray(t.weekdays)&&t.weekdays.length>0?t.weekdays:[1]),[Z,J]=u.useState(t.dayOfMonth==="last"?"last":Number(t.dayOfMonth)>=1&&Number(t.dayOfMonth)<=31?Number(t.dayOfMonth):1),[m,S]=u.useState(()=>({inApp:t.notifications?.inApp!==!1,onFailure:t.notifications?.onFailure!==!1,onSuccess:t.notifications?.onSuccess!==!1,feishu:t.notifications?.feishu!==!1})),[N,E]=u.useState(""),[A,I]=u.useState(""),[X,ae]=u.useState(""),de=async()=>{I("testing"),ae("");try{await K("/feishu/test",{taskId:t.id,dryRun:!1}),I("ok")}catch(g){I("fail"),ae(g?.message||String(g))}},Ze=async g=>{const q={...m,[g]:!m[g]};S(q),E("");try{await K("/task/notifications",{id:t.id,notifications:q})}catch(Q){S(m),E(Q?.message||String(Q))}},[De,_t]=u.useState(s.runTimeoutMinutes??60),[Ke,Je]=u.useState(s.idleTimeoutMinutes??5),[$e,ga]=u.useState(s.maxSteps??300),[we,Dt]=u.useState(s.maxToolCalls??1200),[ce,ie]=u.useState(""),[ke,Xe]=u.useState({}),[ze,Qe]=u.useState(""),ue=u.useRef(null),Ee=u.useRef(!1),Ie=u.useRef(!1),be=u.useRef(null),Ne=u.useRef(!1),k=u.useRef({});k.current={title:d,description:p,prompt:h,category:v,freq:f,time:C,timeZone:P,workspace:z,workspaceTitle:H,mode:G,weekdays:O,dayOfMonth:Z,runTimeout:De,idleTimeout:Ke,maxSteps:$e,maxToolCalls:we};const V=(g=k.current)=>{const{freq:q,time:Q,timeZone:he,weekdays:Fe,dayOfMonth:Oe}=g,ye=Q.length===5?Q+":00":Q;if(q==="once"){const[it,Ji]=Q.split(":"),le=new Date;le.setHours(Number(it)||9,Number(Ji)||0,0,0),le.getTime()<=Date.now()&&le.setDate(le.getDate()+1);const rt=$i=>String($i).padStart(2,"0");return{kind:"at",at:{date:le.getFullYear()+"-"+rt(le.getMonth()+1)+"-"+rt(le.getDate()),time:rt(le.getHours())+":"+rt(le.getMinutes())+":00",time_zone:he}}}const Pe=he||"Asia/Shanghai";if(q==="weekly")return{kind:"weekly",weekly:{time:ye,time_zone:Pe,weekdays:Fe}};if(q==="monthly"){const it=Oe==="last"?"last":Math.min(31,Math.max(1,Number(Oe)||1));return{kind:"cron",cron:{expression:ye.split(":")[1]+" "+ye.split(":")[0]+" "+(it==="last"?"28":it)+" * *",time_zone:Pe}}}return{kind:"daily",daily:{time:ye,time_zone:Pe}}},re=t.state==="dormant"&&R.current===!1,ne=()=>{const g=k.current;return{id:t.id,title:g.title.trim(),prompt:g.prompt.trim(),description:g.description.trim(),kind:g.freq,category:g.category,timeZone:g.timeZone,workspace:re?String(t.workspace||""):g.workspace,workspaceTitle:re?String(t.workspaceTitle||""):g.workspaceTitle,mode:g.mode,timing:V(g),...g.freq==="monthly"?{dayOfMonth:g.dayOfMonth}:{},limits:{runTimeoutMinutes:Number(g.runTimeout),idleTimeoutMinutes:Number(g.idleTimeout),maxSteps:Number(g.maxSteps),maxToolCalls:Number(g.maxToolCalls)},...t.updatedAt?{expectedUpdatedAt:t.updatedAt}:{}}},xe={};d.trim().length===0&&(xe.title=a("titleRequired")),h.trim().length===0&&(xe.instruction=a("instructionRequired"));const oe=g=>ke[g]===!0?xe[g]:void 0,ba=g=>Xe(q=>q[g]===!0?q:{...q,[g]:!0}),Oi=()=>k.current.title.trim().length>0&&k.current.prompt.trim().length>0,et=async()=>{if(ue.current!==null&&(clearTimeout(ue.current),ue.current=null),!Oi()){Xe({title:!0,instruction:!0}),ie("invalid");return}const g=ne(),q=JSON.stringify(g);if(be.current!==null&&be.current===q){ie("error");return}if(Ee.current){Ie.current=!0;return}Ee.current=!0,ie("saving"),Qe("");try{await K("/task/save",g),be.current=null,Ne.current=!1,ie("saved"),i&&i()}catch(Q){be.current=q,ie("error"),Qe(Q&&Q.message?String(Q.message):String(Q||""))}finally{Ee.current=!1,Ie.current&&(Ie.current=!1,et())}},tt=u.useRef(et);tt.current=et;const Pi=()=>{be.current=null,et()},pe=()=>{Ne.current=!0,ie(g=>g==="saving"?g:"pending"),ue.current&&clearTimeout(ue.current),ue.current=setTimeout(()=>{tt.current()},600)};u.useEffect(()=>()=>{Ne.current&&tt.current()},[]),u.useEffect(()=>{if(typeof document>"u")return;const g=()=>{document.visibilityState==="hidden"&&Ne.current&&tt.current()};return document.addEventListener("visibilitychange",g),()=>document.removeEventListener("visibilitychange",g)},[]);const Li=()=>{const q=[[a("runTimeout"),De,_t,5,120],[a("idleTimeout"),Ke,Je,1,30],[a("maxSteps"),$e,ga,100,2e3],[a("maxToolCalls"),we,Dt,100,5e3]].map(([Q,he,Fe,Oe,ye])=>e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},Q,e("span",{className:"dti-count"},Oe+"\u2013"+ye)),e("input",{className:"dti-input",type:"number",value:he,min:Oe,max:ye,onChange:Pe=>{Fe(Pe.target.value),pe()}})));return e("details",{className:"dti-advanced"},e("summary",{className:"dti-field-label"},a("advanced")),e("div",{className:"dti-limit-grid"},q))},Hi=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("taskTitle"),e("span",{className:"dti-count"},String(d.length)+"/120")),e("input",{className:"dti-input",value:d,maxLength:120,"aria-invalid":oe("title")?"true":void 0,onChange:g=>{l(g.target.value),pe()},onBlur:()=>ba("title")}),oe("title")?e("span",{className:"dti-field-error",role:"alert"},oe("title")):null,n?e("span",{className:"dti-field-note"},a("builtinNote")):null),qi=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("categoryField")),n?e("select",{className:"dti-select dti-select-block",value:v,disabled:!0},e("option",{value:v},o[v]||v)):e("select",{className:"dti-select dti-select-block",value:v,onChange:g=>{x(g.target.value),pe()}},Object.keys(o).map(g=>e("option",{key:g,value:g},o[g])))),Bi=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("taskDescription"),e("span",{className:"dti-count"},String(p.length)+"/500")),e("textarea",{className:"dti-textarea dti-textarea-sm",rows:1,value:p,placeholder:a("descriptionPlaceholder"),maxLength:500,onChange:g=>{c(g.target.value),pe()}})),ji=e("div",{className:"dti-field dti-field-grow"},e("span",{className:"dti-field-label"},a("taskPrompt")),e("div",{className:"dti-promptbox","data-invalid":oe("instruction")?"true":void 0},e(Qt,{className:"dti-prompt-editor",value:h,placeholder:a("instructionPlaceholder"),ariaLabel:a("taskPrompt"),invalid:oe("instruction")?!0:void 0,onChange:g=>{T(g),pe()},onBlur:()=>ba("instruction")})),oe("instruction")?e("span",{className:"dti-field-error",role:"alert"},oe("instruction")):null),Wi=y.data&&Array.isArray(y.data.workspaces)?y.data.workspaces:[],Gi=y.data&&typeof y.data.defaultWorkspace=="string"?y.data.defaultWorkspace:"",Ui=g=>{const q=g.title||g.path||String(g.id);return String(g.id)===Gi?q+"\uFF08"+a("defaultTag")+"\uFF09":q},at=Wi.slice();z&&!at.some(g=>String(g.id)===String(z))&&at.push({id:z,title:H||z,path:""});const zt=(w.data&&Array.isArray(w.data.modes)?w.data.modes:[]).slice();!zt.some(g=>String(g.id)===String(G))&&G&&zt.push({id:G,title:G});const Vi=e("div",{className:"dti-field-row"},e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("workspace")),e("select",{className:"dti-select dti-select-block",value:z,onChange:g=>{const q=at.find(Q=>String(Q.id)===g.target.value);R.current=!0,L(g.target.value),j(q?.title||""),pe()}},e("option",{value:""},a("followDefault")),at.map(g=>e("option",{key:String(g.id),value:String(g.id)},Ui(g))))),e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("mode")),e("select",{className:"dti-select dti-select-block",value:G,onChange:g=>{W(g.target.value),pe()}},zt.map(g=>e("option",{key:String(g.id),value:String(g.id)},Nt(g.id,g.title)))))),Yi=g=>{g.freq!==void 0&&b(g.freq),g.time!==void 0&&M(g.time),g.timeZone!==void 0&&F(g.timeZone),g.weekdays!==void 0&&$(g.weekdays),g.dayOfMonth!==void 0&&J(g.dayOfMonth),pe()},Zi=e("div",{className:"dti-form-card"},e("div",{className:"dti-field"},e("span",{className:"dti-field-label"},a("trigger")),e(ra,{freq:f,time:C,timeZone:P,weekdays:O,dayOfMonth:Z,patch:Yi}))),Ki=[["inApp",a("notifyInApp")],["onFailure",a("notifyOnFailure")],["onSuccess",a("notifyOnSuccess")],["feishu",a("notifyFeishu")]].map(([g,q])=>e("div",{key:g,className:"dti-notify-row"},e("span",{className:"dti-notify-label"},q),e(qt,{checked:m[g]===!0,onChange:()=>Ze(g),label:q})));return e("div",{className:"dti-form"},e("div",{className:"dti-form-grid"},e("div",{className:"dti-form-headrow"},Hi,qi),e("div",{className:"dti-form-span"},Bi),e("div",{className:"dti-form-split"},ji,e("div",{className:"dti-form-side"},Vi,Zi)),e("div",{className:"dti-form-span"},Li())),e("div",{className:"dti-form-section"},e("div",{className:"dti-section-label"},a("notifySection")),Ki,m.feishu?e("div",{className:"dti-form-note"},a("notifyFeishuHint")):null,e("div",{className:"dti-form-actions"},e(B,{className:"dti-btn dti-btn-sm",type:"button",disabled:A==="testing",onClick:de},a(A==="testing"?"testing":"testFeishu")),A==="ok"?e("span",{className:"dti-form-ok"},a("feishuOk")):null,A==="fail"?e("span",{className:"dti-action-error"},X):null),N?e("span",{className:"dti-action-error"},N):null),e("div",{className:"dti-form-foot"},e("span",{className:"dti-card-meta"},a("autosaveHint")),ce==="pending"?e("span",{className:"dti-card-meta"},a("autosavePending")):null,ce==="saving"?e("span",{className:"dti-card-meta"},a("autosaving")):null,ce==="saved"?e("span",{className:"dti-form-ok"},a("autosaveSaved")):null,ce==="invalid"?e("span",{className:"dti-action-error"},a("autosaveInvalid")):null,ce==="error"?e("span",{className:"dti-action-error",role:"alert",title:ze},ze?a("autosaveFailed")+"\uFF1A"+ze:a("autosaveFailed")):null,ce==="error"?e(B,{type:"button",className:"dti-btn dti-btn-sm",onClick:Pi},a("autosaveRetry")):null))}function mi({task:t,onCancel:i,onOpen:r}){const[n,o]=u.useState(!1),[s,d]=u.useState(""),l=String(t.lastDelivery&&t.lastDelivery.targetSessionId||""),p=String(t.lastDelivery&&t.lastDelivery.deliveredAt||""),c=[p?a("runningSince")+" "+dt(p):"",s||""].filter(Boolean).join(" \xB7 "),h=async x=>{if(x&&x.stopPropagation(),!(typeof window<"u"&&!window.confirm(a("cancelConfirm")))){o(!0),d("");try{await K("/run/cancel",{sessionId:l}),i&&i()}catch(f){d($t(f))}finally{o(!1)}}},T=typeof r=="function"?r:null,v=t.title||t.id;return e("div",{className:"dti-running-row"},e("span",{className:"dti-running-live"},e("span",{className:"dti-live-dot","aria-hidden":"true"}),a("runningNow")),T?e("button",{type:"button",className:"dti-running-title",onClick:()=>{T()}},v):e("span",{className:"dti-running-title dti-running-title-static"},v),c?e("span",{className:"dti-running-meta"},c):null,e("div",{className:"dti-running-actions"},e(B,{className:"dti-btn dti-btn-sm dti-btn-danger",type:"button",disabled:n||l.length===0,onClick:h},n?"\u2026":a("runCancel")),T?e(B,{className:"dti-btn dti-btn-sm",type:"button",onClick:x=>{x&&x.stopPropagation(),T()}},a("detail")):null))}function fi({tasks:t,onOpen:i,onRefresh:r}){const n=(Array.isArray(t)?t:[]).filter(o=>o&&o.running);return n.length===0?null:e("div",{className:"dti-running-panel"},e("div",{className:"dti-running-list"},n.map(o=>e(mi,{key:o.id,task:o,onCancel:()=>{r&&r()},onOpen:typeof i=="function"?()=>i(o):void 0}))))}function gi({version:t,onOpen:i}){const[r,n]=u.useState(0);u.useEffect(()=>{const d=setInterval(()=>{typeof document<"u"&&document.visibilityState==="hidden"||n(l=>l+1)},5e3);return()=>clearInterval(d)},[]);const o=ee("/tasks",Number(t||0)+r),s=Array.isArray(o.data&&o.data.tasks)?o.data.tasks:[];return e(fi,{tasks:s,onOpen:i,onRefresh:()=>n(d=>d+1)})}function ca({version:t,onRefresh:i,onOpenSession:r,openTaskRequest:n}){const o=ee("/tasks",t),[s,d]=u.useState(null),[l,p]=u.useState("all"),[c,h]=u.useState(""),[T,v]=u.useState("recent"),[x,f]=u.useState(()=>new Set),[b,C]=u.useState(""),M=20,[P,F]=u.useState(M),z=w=>f(_=>{const R=new Set(_);return R.has(w)?R.delete(w):R.add(w),R}),L=async w=>{const _=w.status==="active"?"pause":"resume";await K("/task/action",{id:w.id,action:_}),i&&i()};u.useEffect(()=>{F(M)},[l,c,T]);const H=u.useRef(0);u.useEffect(()=>{const w=n,_=Number(w&&w.at||0);if(!w||!_||H.current===_)return;const O=(Array.isArray(o.data?.tasks)?o.data.tasks:[]).find($=>String($.id)===String(w.id));O&&(H.current=_,d(O))},[n,o.data]);const[j,G]=u.useState(null);if(s){const _=(Array.isArray(o.data?.tasks)?o.data.tasks:[]).find(R=>String(R.id)===String(s.id));return e(la,{task:_||s,version:t,onBack:()=>d(null),onChanged:i,onOpenSession:r})}const W=U[Y()].categories||{},y=[e(wt,{state:o,onRetry:()=>location.reload(),skeleton:e(Za)},w=>{if(w&&w.unavailable)return e(Ve,{title:a("scheduleUnavailable")});const _=Array.isArray(w.tasks)?w.tasks:[],R=[];if(_.length===0)return R.push(e("div",{className:"dti-empty"},e("div",{className:"dti-empty-icon"},"\u2630"),e("div",{className:"dti-empty-title"},a("tasksEmpty")),e("div",{className:"dti-empty-hint"},a("tasksHint")),e("div",{className:"dti-empty-actions"},e("span",{className:"dti-card-meta"},a("tasksFromTemplateOnly"))))),e("div",{className:"dti-page-body"},R);const O={all:_.length};for(const N of _){const E=N.category||"daily";O[E]=(O[E]||0)+1}const $=["all",...Object.keys(W)],Z=String(c||"").trim().toLowerCase(),m=[..._.filter(N=>l!=="all"&&(N.category||"daily")!==l?!1:Z?[N.title,N.description,N.instruction].some(E=>String(E||"").toLowerCase().includes(Z)):!0)];T==="title"?m.sort((N,E)=>String(N.title||"").localeCompare(String(E.title||""),"zh-Hans-CN")):T==="status"?m.sort((N,E)=>String(N.status||"").localeCompare(String(E.status||""))):m.sort((N,E)=>String(E.lastDelivery?.deliveredAt||"").localeCompare(String(N.lastDelivery?.deliveredAt||"")));const S=m;if(x.size>0){const N=async E=>{const A=[...x],I=[];for(const X of A)try{await K("/task/action",{id:X,action:E})}catch(ae){I.push(String(ae?.message||ae))}if(I.length>0){C(a("bulkFailed",{count:I.length,total:A.length,reason:I[0]})),f(new Set(A.slice(0,0))),i&&i();return}C(""),f(new Set),i&&i()};R.push(e("div",{className:"dti-bulk-bar"},e("span",{className:"dti-card-meta"},a("pickedCount",{count:x.size})),e(B,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>N("pause")},a("pause")),e(B,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>N("resume")},a("resume")),e(B,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>{f(new Set),C("")}},a("clearPicked")))),b&&R.push(e("div",{className:"dti-banner dti-banner-err"},e("span",{className:"dti-banner-text"},b)))}if(R.push(e("div",{className:"dti-task-filters"},e("div",{className:"dti-filter-row"},e("span",{className:"dti-card-meta"},a("sortBy")),[["recent",a("sortRecent")],["title",a("sortTitle")],["status",a("sortStatus")]].map(([N,E])=>e("button",{key:N,type:"button",className:"dti-filter"+(T===N?" dti-filter-on":""),onClick:()=>v(N)},E))),e("div",{className:"dti-type-filter-wrap"},e("select",{className:"dti-type-filter",value:l,"aria-label":a("filterLabel"),onChange:N=>p(N.target.value)},$.map(N=>e("option",{key:N,value:N},(N==="all"?a("filterAll"):W[N]||N)+" "+(O[N]||0)))),e(Ft,{className:"dti-type-filter-chev",size:12})),e("label",{className:"dti-search"},e(wa,{size:13}),e("input",{type:"search",value:c,placeholder:a("searchPlaceholder"),"aria-label":a("searchPlaceholder"),onChange:N=>h(N.target.value)})))),S.length===0)R.push(e("div",{className:"dti-empty-hint"},a("noMatch"),e(B,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>{p("all"),h("")}},a("clearFilter"))));else{const N=(A,I)=>e("button",{className:"dti-th"+(T===I?" dti-th-on":""),type:"button",onClick:()=>v(I),"aria-label":a("sortBy")+": "+A},A),E=[e("div",{className:"dti-table-head"},e("span",null,""),e("span",null,""),e("span",null,N(a("taskCol"),"title")),e("span",null,a("scheduleCol")),e("span",null,a("nextRunCol")),e("span",null,N(a("status"),"status")))];for(const A of S.slice(0,P))E.push(e(li,{key:A.id||A.title,task:A,onOpen:d,onToggle:L,picked:x.has(A.id),onPick:()=>z(A.id),onRefresh:i,menuOpen:j===(A.id||A.title),onMenuToggle:()=>G(I=>I===(A.id||A.title)?null:A.id||A.title),onMenuClose:()=>G(null)}));R.push(e("div",{className:"dti-table"},E)),S.length>P&&R.push(e(Ue,{shown:P,total:S.length,hasMore:!0,onMore:()=>F(A=>A+M)}))}return e("div",{className:"dti-page-body"},R)}),e("div",{id:"dti-anchor-templates"},e(Ai,{version:t,onRefresh:i,onOpen:d}))];return e("div",{className:"dti-tasks-page"},y)}function bi(t){const i=t.split(`
`);if(!i.some(s=>/^\s*〔.*〕\s*$/.test(s)))return t;const n=[];for(const s of i){const d=s.trim();/^〔.*〕$/.test(d)||/^(关键行|开头|末尾)：$/.test(d)||n.push(d.replace(/^·\s*/,""))}return n.join(`
`).trim()||t}function xi(t){const i=String(t&&t.code||"");return i==="NO_ARTIFACT"?a("runErrNoArtifact"):i==="NO_TURN_BOUNDARY"?a("runErrNoTurnBoundary"):i==="unknown_after_restart"?a("runErrUnknownRestart"):i==="recovered_after_restart"?a("runErrRecovered",{status:String(t&&t.status||"")}):i==="SKIPPED_OVERLAP"?a("runErrSkippedOverlap"):i==="REPORT_IMAGE_INVALID"?a("runErrImageInvalid"):bi(String(t&&t.message||""))}function yi({item:t}){const[i,r]=u.useState(!1),n=xi(t),o=n.length>160||n.includes(`
`);return e("div",{className:"dti-run-error","data-severity":t.severity||"error"},e("span",{className:"dti-run-errordot","aria-hidden":"true"}),e("span",{className:"dti-run-errorbody"},e("span",{className:"dti-run-errorhead"},t.tool?e("span",{className:"dti-run-errortool"},t.tool):null,t.call?e("span",{className:"dti-run-errorcall",title:t.call},t.call):null),e("span",{className:"dti-run-errorline"},e("span",{className:"dti-run-errormessage"+(o&&!i?" dti-clamped":""),onClick:o?()=>r(s=>!s):void 0},n))),t.code?e("code",{className:"dti-run-errorcode",title:t.code},t.code):null)}function vi(t){return Array.isArray(t.roleMetrics)?t.roleMetrics.filter(i=>i&&i.role&&i.sessionId&&Number(i.wallMs)>0):[]}function Tt(t){const i=t&&t.cost;return i&&Number.isFinite(Number(i.cost))?i:null}function ua(t){const i=Number(t&&t.displayCost),r=t&&typeof t.symbol=="string"&&t.symbol.length>0?t.symbol:"$",n=t&&Number.isFinite(Number(t.decimals))?Number(t.decimals):2;return{amount:i,symbol:r,decimals:n,measured:Number.isFinite(i)}}function wi(t){if(t==null)return a("notMeasured");const i=ua(t);return i.measured?ut(i.amount,i.symbol,i.decimals):ct(Number(t.cost))}function pa(t){const i=t.map(Tt).filter(Boolean),r=i.reduce((l,p)=>l+Number(p.calls||0),0),n=i.reduce((l,p)=>l+Number(p.cost||0),0),o=i.filter(l=>Number.isFinite(Number(l.displayCost))),s=o.reduce((l,p)=>l+Number(p.displayCost||0),0),d=o.length>0?ua(o[0]):{symbol:"$",decimals:2};return{amount:s,symbol:d.symbol,decimals:d.decimals,hasAmount:o.length>0,usd:n,calls:r,measured:i.length>0}}function ha(t,i){const r=t&&t.cost;return r&&Number.isFinite(Number(r.cost))?pa([{cost:r}]):pa(i)}function ki(t){return String(t||"").replace(/^dti-/,"")}function Ct(t){if(t.role==="main")return"";const i=Number(t.activeMs)/Math.max(1,Number(t.wallMs));return Number(t.activeMs)>=600*1e3&&i>=.85?"hot":Number(t.activeMs)>=600*1e3&&i>=.7?"warn":""}function Ni(t){return t.map((i,r)=>({metric:i,index:r,at:Date.parse(String(i&&i.startedAt||""))})).sort((i,r)=>{const n=Number.isFinite(i.at)?i.at:Number.POSITIVE_INFINITY,o=Number.isFinite(r.at)?r.at:Number.POSITIVE_INFINITY;return n===o?i.index-r.index:n-o}).map(i=>i.metric)}function Si(t){const i=new Date(t);if(Number.isNaN(i.getTime()))return"";const r=n=>String(n).padStart(2,"0");return r(i.getHours())+":"+r(i.getMinutes())}function Ti({run:t,metrics:i}){const r=Date.parse(String(t.startedAt||"")),n=Date.parse(String(t.finishedAt||"")),o=Number(t.durationMs)>0?Number(t.durationMs):n-r;if(!Number.isFinite(r)||!Number.isFinite(o)||o<=0)return null;const s=(p,c,h,T,v)=>{const x=Math.min(99,Math.max(0,(p-r)/o*100)),f=Math.max(1.2,Math.min(100-x,(c-p)/o*100));return e("span",{key:T,className:"dti-role-tl-bar","data-hot":v,style:{left:x+"%",width:f+"%"},title:h})},d=i.map(p=>{const c=Date.parse(String(p.startedAt||"")),h=Ct(p)==="warn"||Ct(p)==="hot"?"true":"false",T=Array.isArray(p.segments)?p.segments.map(x=>({from:Date.parse(String(x.startedAt||"")),to:Date.parse(String(x.finishedAt||""))})).filter(x=>Number.isFinite(x.from)&&Number.isFinite(x.to)&&x.to>x.from):[],v=T.length>0?T.map((x,f)=>s(x.from,x.to,p.role+" \xB7 "+a("turnsColumn")+" "+(f+1)+" \xB7 "+Ae(x.to-x.from),String(f),h)):Number.isFinite(c)?[s(c,c+Number(p.wallMs),p.role+" \xB7 "+Ae(p.wallMs),p.sessionId,h)]:[];return e("div",{className:"dti-role-tl-row",key:p.sessionId},e("span",{className:"dti-role-tl-name",title:p.role},ki(p.role)),e("span",{className:"dti-role-tl-track"},v))}),l=[0,1/3,2/3,1].map(p=>Si(r+o*p));return e("div",{className:"dti-role-timeline"},e("div",{className:"dti-role-timeline-head"},e("b",{},a("timelineTitle")),e("span",{},a("timelineHint"))),d,e("div",{className:"dti-role-tl-axis"},e("span",{}),e("span",{className:"dti-role-tl-ticks"},l.map((p,c)=>e("span",{key:String(c)},p)))))}function Ci({run:t,metrics:i}){const r=Ni(i),n=ha(t,r),o=r.reduce((p,c)=>{const h=Tt(c);return h===null?p:Math.max(p,Number(h.cost||0))},0),s=e("tr",{},e("th",{},a("roleColumn")),e("th",{},a("wallClock")),e("th",{},a("activeTime")),e("th",{},a("activeRatio")),e("th",{},a("costColumn")),e("th",{},a("tokenColumn")),e("th",{},a("steps")),e("th",{className:"dti-role-opt"},a("toolCalls")),e("th",{className:"dti-role-opt"},a("turnsColumn"))),d=r.map(p=>{const c=Tt(p),h=Number(p.activeMs)||0,T=Number(p.wallMs)||1,v=Math.round(h/T*100),x=Ct(p),f=c!==null&&Number(c.cost)===o&&o>0;return e("tr",{key:p.sessionId},e("td",{},p.role),e("td",{},Ae(T)),e("td",{},Ae(h)),e("td",{},e("span",{className:"dti-role-ratio"},e("span",{className:"dti-role-ratio-bar"},e("i",{"data-tone":x||void 0,style:{width:v+"%"}})),e("b",{},v+"%"))),e("td",{},e("span",{className:"dti-role-cost","data-hottest":f?"true":"false"},wi(c))),e("td",{},c===null?a("notMeasured"):Ea(Number(c.input||0)+Number(c.output||0)+Number(c.cacheRead||0))),e("td",{},String(Number(p.steps)||0)),e("td",{className:"dti-role-opt"},String(Number(p.toolCalls)||0)),e("td",{className:"dti-role-opt"},String(Number(p.turns)||0)))}),l=n.measured?a("costTotal")+" "+(n.hasAmount?ut(n.amount,n.symbol,n.decimals):ct(n.usd))+" \xB7 "+a("costCalls",{count:n.calls}):"";return e("div",{className:"dti-run-roles"},e("div",{className:"dti-role-head"},e("b",{},a("roleCostsTitle")),e("span",{},a("roleCostsHint"))),e("table",{className:"dti-role-table"},e("thead",{},s),e("tbody",{},d)),n.measured?e("div",{className:"dti-role-total"},e("span",{},n.measured?e("b",{},l):null,e("span",{className:"dti-role-total-note"}," \xB7 "+a("costSource"))),e("span",{className:"dti-role-total-note"},a("costPerSession"))):null,e(Ti,{run:t,metrics:r}))}function Rt({run:t,onCancel:i,onOpenSession:r}){const[n,o]=u.useState(!1),[s,d]=u.useState(null),[l,p]=u.useState(!1),[c,h]=u.useState(!1),[T,v]=u.useState(!1),[x,f]=u.useState(""),b=String(t.status||"").toLowerCase(),C=["success","passed","ok","done"].includes(b)?"succeeded":["error","errored"].includes(b)?"failed":["timeout"].includes(b)?"timed_out":["cancelled"].includes(b)?"canceled":b,M=(U[Y()].state||{})[C]||C,P=["running","starting","queued"].includes(C),F=["failed","timed_out","canceled","blocked_requires_user","unknown_after_restart"].includes(C),z=S=>{S&&S.stopPropagation();const N=!n;o(N),N&&s===null&&!l&&(p(!0),Me("/run/detail?key="+encodeURIComponent(String(t.runId||t.sessionId||t.taskId||""))).then(E=>d(Array.isArray(E.run&&E.run.errors)?E.run.errors:[])).catch(()=>d([])).finally(()=>p(!1)))},L=S=>{S&&S.stopPropagation(),h(N=>!N)},H=async()=>{v(!0),f("");try{await K("/run/cancel",{sessionId:t.sessionId}),i&&i()}catch(S){f($t(S))}finally{v(!1)}},j=Array.isArray(s)?s.filter(S=>S&&S.message):Array.isArray(t.errors)?t.errors.filter(S=>S&&S.message):[],G=Math.max(Number(t.errorCount)||0,j.length),W=j.length>0?j:G>0?[{severity:"error",message:t.message||M,code:""}]:[],y=vi(t),w=ha(t,y),_=w.measured?w.hasAmount?a("costSummary",{amount:ut(w.amount,w.symbol,w.decimals)}):a("costSummaryUsd",{usd:ct(w.usd)}):"",R=String(t.trigger||""),O=/手动|manual/i.test(R)?a("triggerManual"):R?a("triggerScheduled"):"",$=G>0?e("button",{type:"button",className:"dti-run-errorbadge","data-tone":F?"error":"warn","aria-expanded":n?"true":"false",title:a(n?"hideErrorDetails":"showErrorDetails"),onClick:z},e("span",{"aria-hidden":"true"},"\u26A0"),a("errors",{count:G}),e("span",{className:"dti-run-errorchev","aria-hidden":"true"},n?"\u25BE":"\u25B8")):null,Z=t.sessionId&&r?e(B,{className:"dti-btn dti-btn-primary dti-btn-sm",type:"button",onClick:S=>{S.stopPropagation(),r(t.sessionId)}},"\u2197 "+a("openSession")):null,J=P&&t.sessionId?e(u.Fragment,null,e(B,{className:"dti-btn dti-btn-sm dti-btn-danger",type:"button",disabled:T,onClick:S=>{S.stopPropagation(),!(typeof window<"u"&&!window.confirm(a("cancelConfirm")))&&H()}},T?"\u2026":a("runCancel")),Z):Z,m=y.length>0?e("button",{type:"button",className:"dti-run-meta dti-run-costtoggle","aria-expanded":c?"true":"false",title:a(c?"hideRoleDetails":"showRoleDetails"),onClick:L},w.measured?_:a("roleCostsTitle"),e("span",{className:"dti-role-chev","aria-hidden":"true"},"\u25BE")):w.measured?e("span",{className:"dti-run-meta"},_):null;return e("div",{className:"dti-card dti-run-row"},e("div",{className:"dti-run-summary"},e("div",{className:"dti-run-main"},e("div",{className:"dti-run-titleline"},e("span",{className:"dti-card-title"},t.title||t.taskId||"\u2014"),e("span",{className:"dti-run-status","data-status":C},e("span",{className:"dti-run-statusdot","aria-hidden":"true"}),M),t.resumed===!0?e("span",{className:"dti-run-resumed"},a("runResumed")):null),e("div",{className:"dti-run-metaline"},e("span",{className:"dti-run-meta"},Wt(t.startedAt)+(O?" \xB7 "+O:"")),e("span",{className:"dti-run-meta"},a("duration")+" "+Ae(t.durationMs)),e("span",{className:"dti-run-meta"},Number(t.steps)>0||Number(t.toolCalls)>0?a("steps")+" "+t.steps+" \xB7 "+a("toolCalls")+" "+t.toolCalls:a("notMeasured")),m,$)),e("div",{className:"dti-run-headactions"},J)),c&&y.length>0?e(Ci,{run:t,metrics:y}):null,n?e("div",{className:"dti-run-errors",role:"region","aria-label":a("errorDetailsLabel")},l?e("span",{},a("loading")):W.map((S,N)=>e(yi,{key:String(N),item:S}))):null,x?e("div",{className:"dti-action-error"},x):null)}function _e(t,i){return{status:"ready",items:Array.isArray(t&&t[i])?t[i]:[],total:Number(t&&t.total)||0,hasMore:!!(t&&t.hasMore===!0),nextBefore:t&&typeof t.nextBefore=="string"?t.nextBefore:null,invalidCursor:!!(t&&t.invalidCursor===!0),error:"",code:"",counts:t&&t.counts&&typeof t.counts=="object"?t.counts:null,fromCache:!1}}const Mt={status:"loading",items:[],total:0,hasMore:!1,nextBefore:null,invalidCursor:!1,error:"",code:"",counts:null,fromCache:!1};function At(t,i,r,n){const o=Number(n)||40,s=C=>t+"&limit="+o+(C?"&before="+encodeURIComponent(C):""),d=s(""),[l,p]=u.useState(()=>{const C=fe(d);return C?{..._e(C.data,r),status:"revalidating",fromCache:!0}:Mt}),c=u.useRef(""),h=u.useRef(!1),[T,v]=u.useState(!1),x=u.useCallback((C,M)=>{const P=s(C),F=M?null:fe(P);if(!M&&F?p({..._e(F.data,r),status:"revalidating",fromCache:!0}):M||p(Mt),F&&!F.fromSnapshot&&i===0&&Date.now()-F.updatedAt<1e3){const z=_e(F.data,r);p({...z,fromCache:!0}),c.current=z.nextBefore||"";return}M&&(h.current=!0,v(!0)),Me(P,C==="").then(z=>{const L=_e(z,r),H=M&&!L.invalidCursor;p(j=>({...L,items:H?j.items.concat(L.items):L.items})),c.current=L.nextBefore||""}).catch(z=>{const L=z&&z.message?z.message:String(z),H=z&&z.code?z.code:"",j=fe(P);p(G=>M&&G.items.length>0?{...G,status:"error",error:L,code:H}:j?{..._e(j.data,r),status:"error",error:L,code:H,fromCache:!0}:{...Mt,status:"error",error:L,code:H})}).finally(()=>{M&&(h.current=!1,v(!1))})},[t,r,o,i]);return u.useEffect(()=>{c.current="",x("",!1)},[x,i]),{state:l,loadMore:()=>{!c.current||h.current||x(c.current,!0)},reload:()=>x("",!1),loadingMore:T}}function Ri({version:t,heatmap:i,pickedDay:r,onOpenSession:n}){const[o,s]=u.useState("all"),d="/runs?state="+o,{state:l,loadMore:p,reload:c,loadingMore:h}=At(d,t,"runs",40),T=l.items.some(b=>["running","starting","queued"].includes(String(b.status||"").toLowerCase()));u.useEffect(()=>{if(!T)return;const b=setInterval(()=>c&&c(),5e3);return()=>clearInterval(b)},[T,c]);const v=l.counts||{all:l.total||0,active:0,succeeded:0,failed:0},x=[["all",a("runFilterAll"),v.all],["active",a("runFilterActive"),v.active],["succeeded",a("runFilterSucceeded"),v.succeeded],["failed",a("runFilterFailed"),v.failed]],f=[];if(i&&f.push(i),f.push(e("div",{className:"dti-runs-head"},e("div",{className:"dti-runs-headtext"},e("h2",{className:"dti-runs-title"},a("runsTitle")),e("span",{className:"dti-runs-hint"},a("runsHint"))),e("div",{className:"dti-run-filters",role:"group","aria-label":a("runFilterLabel")},x.map(([b,C,M])=>e("button",{key:b,type:"button",className:"dti-run-filter","aria-pressed":o===b?"true":"false",onClick:()=>s(b)},e("span",{className:"dti-run-filterlabel"},C),M>0?e("span",{className:"dti-run-filtercount"},String(M)):null))))),l.status==="loading")f.push(e(Ka));else if(l.status==="error"&&f.push(e(Ge,{message:l.error,code:l.code,onRetry:c})),l.items.length===0)l.status!=="error"&&f.push(e(Ve,{title:a("noRunRecord"),hint:a("logsHint")}));else{const b=l.items.map((C,M)=>e(Rt,{key:String(C.runId||C.sessionId||M),run:C,onCancel:c,onOpenSession:n}));f.push(e("div",{className:"dti-run-flat"},b)),f.push(e(Ue,{shown:l.items.length,total:l.total,hasMore:l.hasMore,onMore:p,busy:h}))}return e("div",{className:"dti-runs-page"},f)}function Mi({open:t,onClose:i,onCreated:r}){const n=U[Y()].categories||{},o=ee("/workspaces",0),s=ee("/modes",0),[d,l]=u.useState(""),[p,c]=u.useState(""),[h,T]=u.useState(""),[v,x]=u.useState("daily"),[f,b]=u.useState("09:00"),[C,M]=u.useState("Asia/Shanghai"),[P,F]=u.useState([1]),[z,L]=u.useState(1),[H,j]=u.useState(""),[G,W]=u.useState(""),y=u.useRef(!1),w=u.useRef(!1),[_,R]=u.useState("dsh-dti-intel"),[O,$]=u.useState("research"),[Z,J]=u.useState({runTimeoutMinutes:60,idleTimeoutMinutes:5,maxSteps:300,maxToolCalls:1200}),[m,S]=u.useState({inApp:!0,onFailure:!0,onSuccess:!0,feishu:!0}),[N,E]=u.useState(!1),[A,I]=u.useState(""),[X,ae]=u.useState({});if(u.useEffect(()=>{t&&(l(a("newTaskDefaultTitle")),c(""),T(""),x("daily"),b("09:00"),M("Asia/Shanghai"),F([1]),L(1),j(""),W(""),y.current=!1,w.current=!1,R("dsh-dti-intel"),$("research"),J({runTimeoutMinutes:60,idleTimeoutMinutes:5,maxSteps:300,maxToolCalls:1200}),S({inApp:!0,onFailure:!0,onSuccess:!0,feishu:!0}),E(!1),I(""),ae({}))},[t]),u.useEffect(()=>{if(!t||y.current)return;const k=o.data;if(!k||(y.current=!0,w.current||H))return;const V=typeof k.defaultWorkspace=="string"?k.defaultWorkspace:"";if(!V)return;const ne=(Array.isArray(k.workspaces)?k.workspaces:[]).find(xe=>String(xe.id)===V);j(V),W(ne?String(ne.title||ne.path||V):V)},[t,o.data,H]),!t)return null;const de={};d.trim().length===0&&(de.title=a("titleRequired")),h.trim().length===0&&(de.instruction=a("instructionRequired"));const Ze=k=>X[k]===!0?de[k]:void 0,De=k=>ae(V=>V[k]===!0?V:{...V,[k]:!0}),_t=async()=>{if(Object.keys(de).length>0){ae({title:!0,instruction:!0});return}E(!0),I("");try{const k=await K("/task/create",{title:d.trim(),description:p.trim(),instruction:h.trim(),category:O,mode:_,workspace:w.current?H:"",workspaceTitle:w.current?G:"",limits:Z,trigger:{cadence:v,time:f,timeZone:C,...v==="weekly"?{weekdays:P}:{},...v==="monthly"?{dayOfMonth:z}:{}},notifications:m});r&&r(k.task||null)}catch(k){I(k.message||a("createFailed"))}finally{E(!1)}},Ke=k=>{k.freq!==void 0&&x(k.freq),k.time!==void 0&&b(k.time),k.timeZone!==void 0&&M(k.timeZone),k.weekdays!==void 0&&F(k.weekdays),k.dayOfMonth!==void 0&&L(k.dayOfMonth)},Je=o.data&&Array.isArray(o.data.workspaces)?o.data.workspaces:[],$e=o.data&&typeof o.data.defaultWorkspace=="string"?o.data.defaultWorkspace:"",we=(s.data&&Array.isArray(s.data.modes)?s.data.modes:[]).slice();_&&!we.some(k=>String(k.id)===String(_))&&we.push({id:_,title:_});const Dt=k=>{const V=k.title||k.path||String(k.id);return String(k.id)===$e?V+"\uFF08"+a("defaultTag")+"\uFF09":V},ce=[["runTimeoutMinutes",a("runTimeout"),5,120],["idleTimeoutMinutes",a("idleTimeout"),1,30],["maxSteps",a("maxSteps"),100,2e3],["maxToolCalls",a("maxToolCalls"),100,5e3]].map(([k,V,re,ne])=>e("label",{key:k,className:"dti-field"},e("span",{className:"dti-field-label"},V,e("span",{className:"dti-count"},re+"\u2013"+ne)),e("input",{className:"dti-input",type:"number",value:Z[k],min:re,max:ne,onChange:xe=>J(oe=>({...oe,[k]:Number(xe.target.value)}))}))),ie=Ze("title"),ke=Ze("instruction"),Xe=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("taskTitle"),e("span",{className:"dti-count"},String(d.length)+"/120")),e("input",{className:"dti-input",value:d,maxLength:120,placeholder:a("titlePlaceholder"),"aria-label":a("taskTitle"),"aria-invalid":ie?"true":void 0,onChange:k=>l(k.target.value),onBlur:()=>De("title")}),ie?e("span",{className:"dti-field-error",role:"alert"},ie):null),ze=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("categoryField")),e("select",{className:"dti-select dti-select-block",value:O,onChange:k=>$(k.target.value)},Object.keys(n).map(k=>e("option",{key:k,value:k},n[k])))),Qe=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("descriptionField"),e("span",{className:"dti-count"},String(p.length)+"/500")),e("textarea",{className:"dti-textarea dti-textarea-sm",rows:1,value:p,maxLength:500,placeholder:a("descriptionPlaceholder"),onChange:k=>c(k.target.value)})),ue=e("div",{className:"dti-field dti-field-grow"},e("span",{className:"dti-field-label"},a("instructionField")),e("div",{className:"dti-promptbox","data-invalid":ke?"true":void 0},e(Qt,{className:"dti-prompt-editor",value:h,placeholder:a("instructionPlaceholder"),ariaLabel:a("instructionField"),invalid:ke?!0:void 0,onChange:k=>T(k),onBlur:()=>De("instruction")})),ke?e("span",{className:"dti-field-error",role:"alert"},ke):null),Ee=e("div",{className:"dti-field-row"},e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("workspace")),e("select",{className:"dti-select dti-select-block",value:H,onChange:k=>{const V=Je.find(re=>String(re.id)===k.target.value);w.current=!0,j(k.target.value),W(V?String(V.title||V.path||""):"")}},e("option",{value:""},a("followDefault")),Je.map(k=>e("option",{key:String(k.id),value:String(k.id)},Dt(k))))),e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("mode")),e("select",{className:"dti-select dti-select-block",value:_,onChange:k=>R(k.target.value)},we.map(k=>e("option",{key:String(k.id),value:String(k.id)},Nt(k.id,k.title)))))),Ie=e("div",{className:"dti-form-card"},e("div",{className:"dti-field"},e("span",{className:"dti-field-label"},a("trigger")),e(ra,{freq:v,time:f,timeZone:C,weekdays:P,dayOfMonth:z,patch:Ke,disabled:N}))),be=e("details",{className:"dti-advanced"},e("summary",{className:"dti-field-label"},a("advanced")),e("div",{className:"dti-limit-grid"},ce)),Ne=[["inApp",a("notifyInApp")],["onFailure",a("notifyOnFailure")],["onSuccess",a("notifyOnSuccess")],["feishu",a("notifyFeishu")]].map(([k,V])=>e("div",{key:k,className:"dti-notify-row"},e("span",{className:"dti-notify-label"},V),e(qt,{checked:m[k]===!0,onChange:re=>S(ne=>({...ne,[k]:re})),label:V})));return e("div",{className:"dti-modal-backdrop",onMouseDown:k=>{!N&&k.target===k.currentTarget&&i()}},e("div",{className:"dti-modal dti-modal-new",role:"dialog","aria-modal":"true","aria-label":a("newTaskTitle")},e("div",{className:"dti-modal-head"},e("h2",{className:"dti-detail-title"},a("newTaskTitle")),e(B,{className:"dti-btn dti-btn-sm",type:"button",onClick:i,"aria-label":a("cancel")},"\xD7")),e("div",{className:"dti-form-grid"},e("div",{className:"dti-form-headrow"},Xe,ze),e("div",{className:"dti-form-span"},Qe),e("div",{className:"dti-form-split"},ue,e("div",{className:"dti-form-side"},Ee,Ie)),e("div",{className:"dti-form-span"},be)),e("div",{className:"dti-form-section"},e("div",{className:"dti-section-label"},a("notifySection")),Ne,m.feishu?e("div",{className:"dti-form-note"},a("notifyFeishuHint")):null),A?e("div",{className:"dti-action-error",role:"alert"},A):null,e("div",{className:"dti-modal-actions"},e(B,{className:"dti-btn",type:"button",onClick:i,disabled:N},a("cancel")),e(B,{className:"dti-btn dti-btn-primary",type:"button",onClick:_t,disabled:N},a(N?"creating":"create")))))}function Ai({version:t,onRefresh:i,onOpen:r}){const n=ee("/templates",t);if(n.status==="error"&&!n.data)return null;const o=n.data&&Array.isArray(n.data.templates)?n.data.templates:[];return e("div",{className:"dti-tpl-section"},e("div",{className:"dti-section-label"},a("sectionTemplates")),o.length===0?e("div",{className:"dti-empty-hint"},n.data?.total>0?a("allTemplatesAdded"):a("noTemplatesHint")):e("div",{className:"dti-tpl-grid"},o.map(s=>e("div",{key:s.id,className:"dti-tpl-card"},e("button",{className:"dti-tpl-main",type:"button",onClick:()=>r&&r(s),"aria-label":s.title},e("div",{className:"dti-tpl-head"},e(qe,{category:se(s),size:"sm"}),e("span",{className:"dti-tpl-title"},s.title),e("span",{className:"dti-cat dti-cat-"+se(s)},(U[Y()].categories||{})[se(s)]||se(s))),e("div",{className:"dti-tpl-summary"},s.description||"\u2014")),e("div",{className:"dti-tpl-foot"},e("span",{className:"dti-card-meta"},[s.origin==="builtin"?a("builtin"):a("manual"),St(s)].filter(Boolean).join(" \xB7 ")),e(ge,{label:"+ "+a("addTemplate"),primary:!0,onClick:()=>_i(s,i)}))))))}async function _i(t,i){await K("/task/from-template",{templateId:t.sourceBuiltinId||t.id}),i&&i()}const ma="@alpar/dsh-dti-intel";function Di(t){let i=!1;try{const r=t&&typeof t.get=="function"?t.get("pluginNavigation"):void 0;r&&typeof r.openBundle=="function"&&(r.openBundle(ma),i=!0)}catch{}if(!i)try{const r=t&&typeof t.get=="function"?t.get("layout"):void 0;r&&typeof r.selectPanel=="function"&&(r.selectPanel("plugins"),i=!0)}catch{}return i&&zi(),i}function zi(){if(typeof document>"u")return;const t='[data-plugin-detail="'+ma+'"] .dti-config-card';let i=0;const r=()=>{if(typeof document>"u")return;let n=null;try{n=document.querySelector(t)}catch{n=null}if(n===null){i<60&&(i+=1,setTimeout(r,50));return}if(typeof n.scrollIntoView=="function")try{n.scrollIntoView({block:"start",behavior:"smooth"})}catch{try{n.scrollIntoView()}catch{}}};r()}function fa(t){Ia();const i=t&&typeof t.openSession=="function"?t.openSession:null,r=t&&typeof t.openPluginSettings=="function"?t.openPluginSettings:null,[n,o]=u.useState("board"),[s,d]=u.useState(0),[l,p]=u.useState(""),[c,h]=u.useState(""),[T,v]=u.useState(!1),[x,f]=u.useState(null),b=m=>{const S=String(m&&m.id||"");S&&(f({id:S,at:Date.now()}),o("tasks"))},C=[{value:"board",label:a("viewBoard")},{value:"tasks",label:a("viewTasks")},{value:"runs",label:a("viewRuns")}],[M,P]=pt("dti.rail.collapsed",!1),[F,z]=u.useState("0"),L=ee("/reports?days="+(F||"0")+"&limit=20",s),H=u.useRef(0);H.current||(H.current=Ce());const j=u.useRef(!1);u.useEffect(()=>{const m=Ce(),S=gt||bt;typeof window<"u"&&(window.__DTI_LAST_TIMING__={clickToMountMs:Math.max(0,m-S),mountToBoardMs:null,at:new Date().toISOString()})},[]),u.useEffect(()=>{if(j.current||!L.data)return;j.current=!0;const m=Ce(),S=typeof window<"u"&&window.__DTI_LAST_TIMING__?window.__DTI_LAST_TIMING__:{};typeof window<"u"&&(window.__DTI_LAST_TIMING__={clickToMountMs:typeof S.clickToMountMs=="number"?S.clickToMountMs:Math.max(0,H.current-(gt||bt)),mountToBoardMs:Math.max(0,m-H.current),at:new Date().toISOString()})},[L.data]);const G=()=>e("div",{id:"dti-anchor-heatmap",className:"dti-heat-full"},e(si,{version:s})),W=n==="board"&&!l&&!L.data&&(L.status==="loading"||L.status==="revalidating");let y;n==="board"?y=l?e(ei,{date:l,onBack:()=>p("")}):W?e(Ya,{railOpen:!M}):e(ni,{version:s,days:F,onOpenReport:p,onGotoTasks:()=>o("tasks")}):n==="tasks"?y=e(ca,{version:s,onRefresh:()=>d(m=>m+1),onOpenSession:i,openTaskRequest:x}):y=e(Ri,{version:s,heatmap:G(),pickedDay:c,onOpenSession:i});const w=n==="board"&&!l,_=w?e(ri,{version:s,days:F,onGotoTasks:()=>o("tasks")}):null,R=w?e("div",{className:"dti-filter-row dti-board-filter"},e("button",{type:"button",className:"dti-filter"+(F==="7"?" dti-filter-on":""),onClick:()=>z("7")},a("days7")),e("button",{type:"button",className:"dti-filter"+(F==="30"?" dti-filter-on":""),onClick:()=>z("30")},a("days30")),e("button",{type:"button",className:"dti-filter"+(F==="0"?" dti-filter-on":""),onClick:()=>z("0")},a("daysAll")),e(B,{type:"button",className:"dti-btn dti-btn-sm dti-force-refresh",onClick:Ha},a("forceRefresh")),e(B,{type:"button",className:"dti-btn dti-btn-sm dti-rail-switch","aria-expanded":M?"false":"true","aria-controls":"dti-board-rail",onClick:()=>P(!M)},M?e(xa,{size:13}):e(ya,{size:13}),e("span",null,a(M?"showRail":"hideRail")))):null,O=w?e("div",{className:"dti-board-head"},R,_):null,$=w?e("div",{className:"dti-split","data-rail":M?"closed":"open"},e("div",{className:"dti-split-main"},y),e("div",{className:"dti-split-rail",id:"dti-board-rail",hidden:M},e(ii,{version:s,days:F,onGotoTasks:()=>o("tasks"),onGotoRuns:()=>o("runs"),openSession:i}))):y,Z=W?y:$,J=()=>v(!0);return e("div",{className:"dti-page dti-root"+(l?" dti-page-narrow":"")},e("div",{className:"dti-page-head"},e("div",{className:"dti-page-titles"},e("div",{className:"dti-page-titlerow"},e("h1",{className:"dti-page-title"},a("title")),r?e("button",{type:"button",className:"dti-plugin-settings",title:a("pluginSettingsHint"),onClick:()=>{r()}},e("span",{className:"dti-plugin-settings-icon","aria-hidden":"true"},"\u2699"),a("pluginSettings")):null),e("div",{className:"dti-page-sub"},a("subtitle"))),e("div",{className:"dti-page-nav"},e(Ht,{id:"dti-page-tabs",value:n,options:C,label:a("title"),disabled:!1,className:"dti-segmented",onChange:m=>{Yt(),o(m),p(""),h(""),f(null)}})),e("div",{className:"dti-page-actions"},e(B,{className:"dti-btn dti-btn-primary dti-btn-native",type:"button",onClick:J},"+ "+a("newTask")))),e("div",{className:"dti-page-scroll"},e("div",{className:"dti-page-inner"},e(Wa,{version:s,onRetry:()=>d(m=>m+1)}),e("div",{className:"dti-live-strip"},e(gi,{version:s,onOpen:b})),W?null:O,Z)),e(Mi,{open:T,onClose:()=>v(!1),onCreated:()=>{v(!1),o("tasks"),d(m=>m+1)}}))}const Ei="dti.page";function Ii(t){const i=()=>{try{t.locale.register(Ei,{zh:U.zh,en:U.en})}catch{}},r=n=>{const o=String(n?.active||"");He=o==="zh"||o==="en"?o:null};try{i(),r(t.locale.getSnapshot()),t.on("locale/change",r)}catch{}}function Fi(t){Ii(t),t.slots.inject("sidebar.panellist",()=>t.slots.register({name:"sidebar.panellist",id:st,order:30,label:()=>a("panel")},Ut)),t.slots.inject("main",()=>t.slots.register({name:"main",key:st,inject:()=>({openSession:i=>{try{const r=t.get?.("uiWorkspace");if(r&&typeof r.openSession=="function")return r.openSession(String(i)),!0}catch{}return!1},openPluginSettings:()=>Di(t)})},fa));try{typeof requestIdleCallback=="function"?requestIdleCallback(We,{timeout:4e3}):typeof setTimeout=="function"&&setTimeout(We,2e3)}catch{try{typeof setTimeout=="function"&&setTimeout(We,2e3)}catch{}}}return te.name="dti-daily-page",te.apply=Fi,te.inject=["slots","locale"],te.DtiDailyPage=fa,te.TaskDetail=la,te.TasksView=ca,te.TaskConfigForm=da,te.DtiPanelIcon=Ut,te.PANEL_ID=st,te.PAGE_ROUTE=Le,te.__lazyTest__={readSnapshot:yt,writeSnapshot:Zt,snapshotKey:Be,SNAPSHOT_KEY:mt,SNAPSHOT_VERSION:ht,SNAPSHOT_TTL_MS:Vt,SNAPSHOT_MAX_BYTES:ft,clearPageCache:Kt,getPageCache:fe,startWarm:We,markTabClick:Yt},It.exports}});})();
