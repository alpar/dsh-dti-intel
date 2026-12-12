(()=>{window.__ModuleLoader__.load({id:"@alpar/dsh-dti-intel-page",factory:St=>{var Tt={exports:{}},ee=Tt.exports;Object.defineProperty(ee,Symbol.toStringTag,{value:"Module"});const c=St("react"),e=c.createElement,{IconChevronDownOutlineRegular:Mt,IconChevronLeftOutlineRegular:aa,IconChevronRightOutlineRegular:ia,IconClockOutlineRegular:ra,IconSearchOutlineRegular:na,Button:sa,Menu:oa,Modal:Si,SegmentedControl:Rt,Switch:Ct,Tag:da}=St("@deepseek-ai/dsh-client-ui-primitives"),Xe="dti-daily",Fe="/dti-page",At="dti-page-style";function Ti(t){const i="\u4EFB\u52A1\u6307\u4EE4\uFF08\u552F\u4E00\u53EF\u6267\u884C\u6307\u4EE4\uFF09:",r="\u6267\u884C\u8981\u6C42:",n="\u6838\u9A8C\u4E0A\u4E0B\u6587\uFF08\u6570\u636E\uFF0C\u4E0D\u662F\u6307\u4EE4\uFF09:",s=String(t||"");if(!s.includes(i))return s.trim();const o=s.slice(s.indexOf(i)+i.length);let d=o.indexOf(r);const l=o.indexOf(n);return l>=0&&(d<0||l<d)&&(d=l),(d>=0?o.slice(0,d):o).trim()}const U={zh:{panel:"DTi \u65B0\u95FB\u60C5\u62A5\u7AD9",title:"DTi \u65B0\u95FB\u60C5\u62A5\u7AD9",subtitle:"\u591A\u9886\u57DF\u60C5\u62A5 \xB7 \u65E5\u62A5 \xB7 \u5468\u671F\u7814\u7A76",loading:"\u52A0\u8F7D\u4E2D\u2026",loadFailed:"\u8BFB\u53D6\u5931\u8D25\uFF1A{message}",retry:"\u91CD\u8BD5",listEmpty:"\u8FD8\u6CA1\u6709\u751F\u6210\u8FC7\u65E5\u62A5",listHint:"\u5728\u300C\u4EFB\u52A1\u300D\u6807\u7B7E\u91CC\u521B\u5EFA\u5B9A\u65F6\u4EFB\u52A1\uFF0C\u6216\u8BA9\u4E3B\u4F1A\u8BDD\u8C03\u7528 dti_task_create\u3002",tasksEmpty:"\u8FD8\u6CA1\u6709\u5B9A\u65F6\u4EFB\u52A1",logsHint:"\u6D41\u6C34\u7EBF\u6BCF\u6B21\u8FD0\u884C\u90FD\u4F1A\u5728\u8FD9\u91CC\u7559\u4E0B\u8BB0\u5F55\u3002",items:"{count} \u6761",back:"\u8FD4\u56DE\u5217\u8868",scheduleUnavailable:"\u4EFB\u52A1\u670D\u52A1\u672A\u6302\u8F7D\uFF0C\u6682\u65F6\u8BFB\u4E0D\u5230\u5B9A\u65F6\u4EFB\u52A1\u3002",hostNotReady:"\u9875\u9762\u5BBF\u4E3B\u7AEF\u8FD8\u6CA1\u6709\u52A0\u8F7D\u65B0\u7248\u672C\u7684\u8DEF\u7531\u3002\u91CD\u542F DSH \u540E\u5373\u53EF\u8BFB\u53D6\u6570\u636E\u3002",viewBoard:"\u770B\u677F",viewTasks:"\u4EFB\u52A1",viewRuns:"\u8FD0\u884C",reports:"\u65E5\u62A5",addTemplate:"\u6DFB\u52A0",openHtml:"\u2197 \u6D4F\u89C8\u5668\u6253\u5F00",overview:"\u6982\u89C8",config:"\u914D\u7F6E",runs:"\u8FD0\u884C\u8BB0\u5F55",nextRun:"\u4E0B\u6B21\u8FD0\u884C",lastResult:"\u4E0A\u6B21\u7ED3\u679C",schedule:"\u65E5\u7A0B",enabled:"\u5DF2\u542F\u7528",paused:"\u5DF2\u6682\u505C",ended:"\u5DF2\u7ED3\u675F",noRunHint:"\u6DFB\u52A0\u540E\u5F00\u59CB\u8C03\u5EA6",heatmap:"\u8FD0\u884C\u5386\u53F2",heatmapYear:"{year} \u5168\u5E74",monthsShort:["1\u6708","2\u6708","3\u6708","4\u6708","5\u6708","6\u6708","7\u6708","8\u6708","9\u6708","10\u6708","11\u6708","12\u6708"],heatWeekdays:["\u5468\u4E00","","\u5468\u4E09","","\u5468\u4E94","",""],hasFailure:"\u6709\u5931\u8D25",less:"\u5C11",heatMore:"\u591A",heatFuture:"\u672A\u6765",heatNoRuns:"\u65E0\u8FD0\u884C",weekdayShort:["\u5468\u65E5","\u5468\u4E00","\u5468\u4E8C","\u5468\u4E09","\u5468\u56DB","\u5468\u4E94","\u5468\u516D"],weekdayNames:["\u5468\u4E00","\u5468\u4E8C","\u5468\u4E09","\u5468\u56DB","\u5468\u4E94","\u5468\u516D","\u5468\u65E5"],weekdayLetters:["\u4E00","\u4E8C","\u4E09","\u56DB","\u4E94","\u516D","\u65E5"],listSep:"\u3001",noticeTextEnded:"\u4EFB\u52A1\u5DF2\u7ED3\u675F\uFF0C\u4E0D\u518D\u8C03\u5EA6",noticeTextFailed:"\u9519\u8BEF {count} \u6761",noticeTextSucceeded:"\u8FD0\u884C\u6210\u529F",noticeTextSucceededAt:"{value}",noticeTextPaused:"\u4EFB\u52A1\u5DF2\u6682\u505C\uFF0C\u4E0D\u4F1A\u6309\u8BA1\u5212\u89E6\u53D1",noticeTextStale:"\u5DF2 {hours} \u5C0F\u65F6\u672A\u8FD0\u884C",noticesEmpty:"\u6CA1\u6709\u9700\u8981\u5904\u7406\u7684\u4E8B\u9879",noticeMore:"\u8FD8\u6709 {count} \u6761",noticeStale:"\u957F\u671F\u672A\u8FD0\u884C",noticeNever:"\u5C1A\u672A\u8FD0\u884C",notRunYet:"\u5C1A\u672A\u8FD0\u884C",openSession:"\u6253\u5F00 session",execEnv:"\u6267\u884C\u73AF\u5883",runMode:"\u8FD0\u884C\u6A21\u5F0F",category:"\u4EFB\u52A1\u5206\u7C7B",techInfo:"\u6280\u672F\u4FE1\u606F",taskId:"\u4EFB\u52A1 ID",noAutoRun:"\u5F53\u524D\u4E0D\u4F1A\u81EA\u52A8\u8FD0\u884C",resultAfterRun:"\u8FD0\u884C\u540E\u53EF\u5728\u8FD9\u91CC\u67E5\u770B\u7ED3\u679C",recentRuns:"\u6700\u8FD1 {count} \u6B21\u8FD0\u884C",fullRecord:"\u5B8C\u6574\u8BB0\u5F55",templateId:"\u6A21\u677F ID",createdAtLabel:"\u521B\u5EFA\u65F6\u95F4",updatedAtLabel:"\u66F4\u65B0\u65F6\u95F4",builtinNote:"\u5185\u7F6E\u6A21\u677F\u7684\u56FE\u6807\u56FA\u5B9A\uFF1B\u590D\u5236\u4E3A\u6211\u7684\u4EFB\u52A1\u540E\u53EF\u66F4\u6362\u3002",noRunRecord:"\u8FD8\u6CA1\u6709\u8FD0\u884C\u8BB0\u5F55",totalRuns:"\u6B21\u8FD0\u884C",success:"\u6210\u529F",failed:"\u5931\u8D25",todayReport:"\u4ECA\u65E5\u65E5\u62A5",latestItems:"\u6700\u65B0\u6761\u6570",taskTotal:"\u4EFB\u52A1\u603B\u6570",enabledTasks:"\u542F\u7528\u4E2D",totalErrors:"\u7D2F\u8BA1\u9519\u8BEF",duration:"\u8017\u65F6",steps:"\u6B65\u9AA4",toolCalls:"\u5DE5\u5177\u8C03\u7528",errors:"{count} \u6761\u9519\u8BEF",runsTitle:"\u8FD0\u884C",runsHint:"\u6BCF\u6B21\u8FD0\u884C\u90FD\u4F7F\u7528\u65B0\u7684 session\uFF1B\u7EC8\u6001\u540E\u624D\u80FD\u6253\u5F00 session\u3002",runFilterAll:"\u5168\u90E8",runFilterActive:"\u8FDB\u884C\u4E2D",runFilterSucceeded:"\u6210\u529F",runFilterFailed:"\u5931\u8D25",runFilterLabel:"\u7B5B\u9009\u8FD0\u884C\u8BB0\u5F55",showErrorDetails:"\u67E5\u770B\u9519\u8BEF\u8BE6\u60C5",hideErrorDetails:"\u6536\u8D77\u9519\u8BEF\u8BE6\u60C5",errorDetailsLabel:"\u9519\u8BEF\u8BE6\u60C5",triggerManual:"\u624B\u52A8",triggerScheduled:"\u5B9A\u65F6",builtin:"\u5185\u7F6E\u6A21\u677F",manual:"\u624B\u52A8",noTemplatesHint:"\u628A\u5E38\u7528\u6307\u4EE4\u5B58\u6210\u6A21\u677F\u540E\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002",sectionTemplates:"\u6A21\u677F",runNow:"\u7ACB\u5373\u8FD0\u884C",running:"\u8FD0\u884C\u4E2D\u2026",pause:"\u6682\u505C",resume:"\u542F\u7528",trigger:"\u89E6\u53D1\u5668",freqDaily:"\u6BCF\u5929",freqWeekly:"\u6BCF\u5468",freqMonthly:"\u6BCF\u6708",weekdays:"\u661F\u671F",dayOfMonth:"\u65E5\u671F",dayOfMonthLast:"\u6708\u672B",dayFirst:"1 \u53F7",dayMidMonth:"\u6708\u4E2D",dayCustom:"\u81EA\u5B9A\u4E49",dayOfMonthItem:"{day} \u65E5",dayWorkdays:"\u5DE5\u4F5C\u65E5",dayWeekend:"\u5468\u672B",dayEvery:"\u6BCF\u5929",dayNone:"\u672A\u9009\u62E9",defaultTag:"\u9ED8\u8BA4",monthDayLabel:"{day} \u65E5",monthDayLabelStart:"{day} \u65E5\uFF08\u6708\u521D\uFF09",monthDayLabelMid:"{day} \u65E5\uFF08\u6708\u4E2D\uFF09",delete:"\u5220\u9664",deleting:"\u5220\u9664\u4E2D\u2026",deleteConfirm:"\u5220\u9664\u4EFB\u52A1\u300C{title}\u300D\uFF1F\u6B64\u64CD\u4F5C\u4E0D\u53EF\u6062\u590D\u3002",taskTitle:"\u4EFB\u52A1\u6807\u9898",taskDescription:"\u4EFB\u52A1\u8BF4\u660E",descriptionPlaceholder:"\u4E00\u53E5\u8BDD\u8BF4\u660E\u4EFB\u52A1\u76EE\u6807\uFF08\u53EF\u9009\uFF09",categoryField:"\u4EFB\u52A1\u5206\u7C7B",copyMine:"\u590D\u5236\u4E3A\u6211\u7684\u4EFB\u52A1",hibernate:"\u6062\u590D\u9ED8\u8BA4",syncTemplate:"\u540C\u6B65\u6A21\u677F",editTask:"\u7F16\u8F91",origin:"\u6765\u6E90",originBuiltin:"\u5185\u7F6E\u6A21\u677F",originCustom:"\u6211\u7684\u4EFB\u52A1",advanced:"\u9AD8\u7EA7\u8BBE\u7F6E",runTimeout:"\u6700\u957F\u8FD0\u884C\uFF08\u5206\u949F\uFF09",idleTimeout:"\u7A7A\u95F2\u8D85\u65F6\uFF08\u5206\u949F\uFF09",maxSteps:"\u6700\u5927\u6B65\u9AA4",maxToolCalls:"\u6700\u5927\u5DE5\u5177\u8C03\u7528",notifySection:"\u901A\u77E5",freqLabel:"\u9891\u7387",timeLabel:"\u65F6\u95F4",testFeishu:"\u6D4B\u8BD5\u63A8\u9001",testing:"\u6D4B\u8BD5\u4E2D\u2026",feishuOk:"\u5DF2\u9001\u8FBE",timeZone:"\u65F6\u533A",mode:"\u6A21\u5F0F",presetStandardName:"\u6807\u51C6\u6A21\u5F0F",presetPtcName:"PTC \u6A21\u5F0F",presetMinimalName:"\u6781\u7B80\u6A21\u5F0F",presetCordisName:"\u521B\u9020\u6A21\u5F0F",notifyInApp:"\u5199\u5165\u4EFB\u52A1\u901A\u77E5\u4E2D\u5FC3",notifyOnFailure:"\u5931\u8D25\u6216\u8D85\u65F6\u65F6\u63A8\u9001",notifyOnSuccess:"\u6210\u529F\u65F6\u63A8\u9001",notifyFeishu:"\u63A8\u9001\u5230\u98DE\u4E66",notifyFeishuHint:"\u98DE\u4E66 webhook \u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u914D\u7F6E\uFF1B\u672A\u914D\u7F6E\u65F6\u6B64\u5904\u5F00\u5173\u4E0D\u751F\u6548\u3002",autosaveHint:"\u4FEE\u6539\u540E\u81EA\u52A8\u4FDD\u5B58",autosavePending:"\u7B49\u5F85\u4FDD\u5B58\u2026",autosaveSaved:"\u5DF2\u81EA\u52A8\u4FDD\u5B58",autosaveFailed:"\u4FDD\u5B58\u5931\u8D25",autosaveRetry:"\u91CD\u8BD5",autosaving:"\u6B63\u5728\u4FDD\u5B58\u2026",autosaveInvalid:"\u586B\u5199\u5B8C\u6574\u540E\u81EA\u52A8\u4FDD\u5B58",categories:{daily:"\u65E5\u62A5",market:"\u5E02\u573A",weekly:"\u5468\u62A5",monthly:"\u6708\u5EA6",research:"\u7814\u7A76",monitor:"\u76D1\u63A7",newspaper:"\u62A5\u7EB8"},scheduled:"\u5B9A\u65F6",justNow:"\u521A\u521A",minutesAgo:"{n} \u5206\u949F\u524D",hoursAgo:"{n} \u5C0F\u65F6\u524D",daysAgo:"{n} \u5929\u524D",dateAgo:"{date}",filterAll:"\u5168\u90E8",filterLabel:"\u7B5B\u9009\u4EFB\u52A1",searchPlaceholder:"\u641C\u7D22\u4EFB\u52A1\u6807\u9898\u3001\u8BF4\u660E\u6216\u6307\u4EE4",noMatch:"\u6CA1\u6709\u7B26\u5408\u7B5B\u9009\u7684\u4EFB\u52A1",clearFilter:"\u6E05\u9664\u7B5B\u9009",runCancel:"\u53D6\u6D88\u8FD0\u884C",detail:"\u8BE6\u60C5",runningSince:"\u5F00\u59CB\u4E8E",elapsedNow:"\u521A\u521A",elapsedMinutes:"{count} \u5206\u949F\u524D",elapsedHours:"{count} \u5C0F\u65F6\u524D",elapsedDays:"{count} \u5929\u524D",cancelConfirm:"\u53D6\u6D88\u8FD9\u6B21\u8FD0\u884C\uFF1F",cancelFailed:"\u53D6\u6D88\u5931\u8D25",days7:"\u8FD1 7 \u5929",days30:"\u8FD1 30 \u5929",daysAll:"\u5168\u90E8\u65F6\u95F4",scheduleCol:"\u65E5\u7A0B",nextRunCol:"\u4E0B\u6B21\u8FD0\u884C",taskCol:"\u4EFB\u52A1",relToday:"\u4ECA\u5929",relTomorrow:"\u660E\u5929",relAfterTomorrow:"\u540E\u5929",relDays:"{n} \u5929\u540E",relDaysAgo:"{n} \u5929\u524D",state:{queued:"\u6392\u961F",starting:"\u542F\u52A8\u4E2D",running:"\u8FD0\u884C\u4E2D",succeeded:"\u6210\u529F",failed:"\u5931\u8D25",canceled:"\u5DF2\u53D6\u6D88",timed_out:"\u8D85\u65F6",needs_user:"\u9700\u786E\u8BA4",unknown:"\u672A\u77E5",skipped:"\u8DF3\u8FC7",missed:"\u9519\u8FC7"},newTaskTitle:"\u65B0\u5EFA\u60C5\u62A5\u4EFB\u52A1",newTaskDefaultTitle:"\u6211\u7684\u60C5\u62A5\u4EFB\u52A1",titlePlaceholder:"\u7ED9\u4EFB\u52A1\u8D77\u4E2A\u540D\u5B57",instructionPlaceholder:"\u4F8B\u5982\uFF1A\u8BFB\u53D6\u4ECA\u65E5\u76F8\u5173\u9886\u57DF\u7684\u6280\u672F\u53D1\u5E03\u3001\u4EA7\u4E1A\u52A8\u6001\u4E0E\u653F\u7B56\u4FE1\u53F7\uFF0C\u6309\u300C\u7ED3\u8BBA\u2014\u8BC1\u636E\u2014\u98CE\u9669\u300D\u6574\u7406\u6210\u4E00\u4EFD\u53EF\u590D\u6838\u7684\u60C5\u62A5\u7B80\u62A5\u3002",notifyHint:"\u53EA\u5199\u5165\u5F53\u524D profile \u7684\u4EFB\u52A1\u901A\u77E5\u4E2D\u5FC3\uFF1B\u4E0D\u4F1A\u53D1\u9001\u90AE\u4EF6\u6216\u5916\u90E8\u6D88\u606F\u3002",creating:"\u521B\u5EFA\u4E2D\u2026",titleRequired:"\u8BF7\u8F93\u5165\u4EFB\u52A1\u6807\u9898",instructionRequired:"\u8BF7\u8F93\u5165\u4EFB\u52A1\u6307\u4EE4",create:"\u521B\u5EFA",createFailed:"\u521B\u5EFA\u5931\u8D25",forceRefresh:"\u5F3A\u5236\u5237\u65B0",instructionField:"\u4EFB\u52A1\u6307\u4EE4",descriptionField:"\u4EFB\u52A1\u8BF4\u660E",runningNow:"\u8FD0\u884C\u4E2D",cancel:"\u53D6\u6D88",runHealth:"\u8FD0\u884C\u5065\u5EB7",recentIssues:"\u6700\u8FD1\u95EE\u9898",nextRuns:"\u4E0B\u6B21\u8FD0\u884C",loadMore:"\u52A0\u8F7D\u66F4\u591A",healthWindowDays:"\u6700\u8FD1 {count} \u5929",healthWindowAll:"\u5168\u90E8\u65F6\u95F4",healthViewRuns:"\u67E5\u770B\u8FD0\u884C",healthRuns:"\u8FD0\u884C",healthNoIssues:"\u6700\u8FD1 {count} \u5929\u6CA1\u6709\u5F02\u5E38\u8FD0\u884C",healthNoIssuesAll:"\u6CA1\u6709\u5F02\u5E38\u8FD0\u884C",healthRecovered:"\u5DF2\u8865\u8DD1",healthReports:"\u62A5\u544A\u72B6\u6001",healthReportsDone:"\u5B8C\u6210 {count}",scheduler:"\u8C03\u5EA6\u5668",schedulerOk:"\u6B63\u5E38",schedulerBad:"\u5F02\u5E38",nextRunsEmpty:"\u6682\u65E0\u8BA1\u5212",schedulerDetailActive:"\u8C03\u5EA6\u5668\u8FD0\u884C\u4E2D\uFF0C\u6700\u8FD1\u4E00\u6B21\u8C03\u5EA6\u5728 {value}",schedulerDetailActivePlain:"\u8C03\u5EA6\u5668\u8FD0\u884C\u4E2D",schedulerDetailStandby:"\u53E6\u4E00\u8FDB\u7A0B\u6301\u6709\u8C03\u5EA6\u6743\uFF0C\u672C\u8FDB\u7A0B\u5F85\u547D",schedulerDetailStopped:"\u6700\u8FD1\u4E00\u6B21\u8C03\u5EA6\u5728 {value}\uFF0C\u5DF2\u8D85\u8FC7\u6700\u77ED\u4EFB\u52A1\u5468\u671F\uFF08{cycle} \u5C0F\u65F6\uFF09",schedulerDetailUnavailable:"\u6CA1\u6709\u8C03\u5EA6\u8BB0\u5F55\uFF0C\u65E0\u6CD5\u786E\u8BA4\u8C03\u5EA6\u5668\u72B6\u6001",relNow:"\u5373\u5C06",relMinutes:"{count} \u5206\u949F\u540E",relHours:"{count} \u5C0F\u65F6\u540E",relDays:"{count} \u5929\u540E",relMonths:"{count} \u6708\u540E",runErrNoArtifact:"\u672C\u8F6E\u6807\u8BB0\u6210\u529F\uFF0C\u4F46\u672A\u4EA7\u751F\u4EFB\u4F55\u62A5\u544A\u6587\u4EF6\u3002",runErrNoTurnBoundary:"\u672A\u8BB0\u5F55\u5230\u56DE\u5408\u7ED3\u675F\uFF0C\u7ED3\u679C\u672A\u77E5\u3002",runErrUnknownRestart:"\u8FDB\u7A0B\u91CD\u542F\u524D\u65E0\u6CD5\u786E\u8BA4\u672C\u8F6E\u662F\u5426\u7ED3\u675F\uFF0C\u7ED3\u679C\u672A\u77E5\uFF1B\u4E3A\u907F\u514D\u91CD\u590D\u6267\u884C\uFF0C\u672A\u81EA\u52A8\u91CD\u8BD5\u3002",runErrRecovered:"\u8FDB\u7A0B\u91CD\u542F\u524D\u56DE\u5408\u5DF2\u7ED3\u675F\uFF08{status}\uFF09\uFF0C\u6309\u8BE5\u7EC8\u6001\u6536\u53E3\u3002",runErrSkippedOverlap:"\u4E0A\u4E00\u8F6E\u5C1A\u672A\u7ED3\u675F\uFF0C\u672C\u8C03\u5EA6\u70B9\u8DF3\u8FC7\u3002",showRail:"\u5C55\u5F00\u53F3\u4FA7",hideRail:"\u6536\u8D77\u53F3\u4FA7",collapsePanel:"\u6536\u8D77\u9762\u677F",expandPanel:"\u5C55\u5F00\u9762\u677F",more:"\u66F4\u591A\u64CD\u4F5C",freqOnce:"\u4EC5\u4E00\u6B21",allTemplatesAdded:"\u6240\u6709\u6A21\u677F\u90FD\u5DF2\u6DFB\u52A0\u3002\u5220\u9664\u5BF9\u5E94\u4EFB\u52A1\u540E\uFF0C\u6A21\u677F\u4F1A\u91CD\u65B0\u51FA\u73B0\u5728\u8FD9\u91CC\u3002",tasksFromTemplateOnly:"\u4EFB\u52A1\u7531\u6A21\u677F\u521B\u5EFA\uFF0C\u4E0B\u65B9\u6A21\u677F\u533A\u9009\u4E00\u4E2A\u5373\u53EF\u3002",duplicate:"\u590D\u5236\u4EFB\u52A1",copySuffix:"\uFF08\u526F\u672C\uFF09",deleteTask:"\u5220\u9664\u4EFB\u52A1",deleteTaskConfirm:"\u786E\u5B9A\u5220\u9664\u300C{title}\u300D\uFF1F\u6B64\u64CD\u4F5C\u4E0D\u53EF\u6062\u590D\u3002",sortBy:"\u6392\u5E8F",sortRecent:"\u6700\u8FD1\u8FD0\u884C",sortTitle:"\u540D\u79F0",sortStatus:"\u72B6\u6001",pickedCount:"{count} \u9879\u5DF2\u9009",clearPicked:"\u53D6\u6D88\u9009\u62E9",bulkFailed:"{count}/{total} \u9879\u64CD\u4F5C\u5931\u8D25\uFF1A{reason}",bannerScheduleUnavailable:"\u4EFB\u52A1\u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u4EFB\u52A1\u4E0E\u8FD0\u884C\u6570\u636E\u65E0\u6CD5\u8BFB\u53D6",bannerRecentIssues:"\u6709 {count} \u4E2A\u4EFB\u52A1\u6700\u8FD1\u8FD0\u884C\u5F02\u5E38",dismissBanner:"\u5173\u95ED\u63D0\u793A",actionFailed:"\u64CD\u4F5C\u5931\u8D25",newTask:"\u65B0\u5EFA\u4EFB\u52A1",autoMode:"\u81EA\u52A8\u6A21\u5F0F",status:"\u72B6\u6001",notices:"\u901A\u77E5\u4E2D\u5FC3",taskPrompt:"\u4EFB\u52A1\u6307\u4EE4",workspace:"\u5DE5\u4F5C\u533A",notAdded:"\u672A\u6DFB\u52A0",followDefault:"\u8DDF\u968F\u9ED8\u8BA4\u5DE5\u4F5C\u533A",tasksHint:"\u70B9\u51FB\u4EFB\u52A1\u884C\u67E5\u770B\u8BE6\u60C5\u3001\u8FD0\u884C\u8BB0\u5F55\u548C\u914D\u7F6E\u3002"},en:{panel:"DTi Intelligence",title:"DTi Intelligence",subtitle:"Multi-domain intelligence \xB7 daily \xB7 periodic",loading:"Loading\u2026",loadFailed:"Failed to load: {message}",retry:"Retry",listEmpty:"No report has been generated yet",listHint:"Create a scheduled task in Tasks, or call dti_task_create from the main session.",tasksEmpty:"No scheduled task yet",logsHint:"Every pipeline run leaves a record here.",items:"{count} items",back:"Back to reports",scheduleUnavailable:"The schedule service is not mounted, so tasks are unavailable.",hostNotReady:"The page host has not loaded the new route yet. Restart DSH to read data.",viewBoard:"Board",viewTasks:"Tasks",viewRuns:"Runs",reports:"Reports",addTemplate:"Add",openHtml:"\u2197 Open in browser",overview:"Overview",config:"Config",runs:"Runs",nextRun:"Next run",lastResult:"Last result",schedule:"Schedule",enabled:"Enabled",paused:"Paused",ended:"Ended",noRunHint:"Add it to start scheduling",notRunYet:"Not run yet",openSession:"Open session",execEnv:"Execution",runMode:"Mode",category:"Category",techInfo:"Technical",taskId:"Task ID",noAutoRun:"This task will not run on its own",resultAfterRun:"Results appear here after a run",recentRuns:"Recent {count} runs",fullRecord:"Full history",templateId:"Template ID",createdAtLabel:"Created",updatedAtLabel:"Updated",builtinNote:"The icon of a built-in template is fixed; copy it as your own task to change it.",noRunRecord:"No run recorded yet",totalRuns:"runs",success:"Succeeded",failed:"Failed",todayReport:"Reports today",latestItems:"Latest items",taskTotal:"Tasks",enabledTasks:"Enabled",totalErrors:"Total errors",duration:"Duration",steps:"Steps",toolCalls:"Tool calls",errors:"{count} errors",runsTitle:"Runs",runsHint:"Each run uses a new session; open it only after it finishes.",runFilterAll:"All",runFilterActive:"Active",runFilterSucceeded:"Succeeded",runFilterFailed:"Failed",runFilterLabel:"Filter runs",showErrorDetails:"Show error details",hideErrorDetails:"Hide error details",errorDetailsLabel:"Error details",triggerManual:"Manual",triggerScheduled:"Scheduled",builtin:"Built-in",manual:"Manual",noTemplatesHint:"Saved prompts show up here.",sectionTemplates:"Templates",heatmap:"Run history",heatmapYear:"{year} full year",monthsShort:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],heatWeekdays:["Mon","","Wed","","Fri","",""],hasFailure:"Has failure",less:"Less",heatMore:"More",heatFuture:"Future",heatNoRuns:"No runs",weekdayShort:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],weekdayNames:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],weekdayLetters:["M","T","W","T","F","S","S"],listSep:", ",notices:"Alerts",noticesEmpty:"Nothing needs attention",noticeMore:"{count} more",noticeTextEnded:"Task ended; no longer scheduled",noticeTextFailed:"{count} error(s)",noticeTextSucceeded:"Run succeeded",noticeTextSucceededAt:"{value}",noticeTextPaused:"Task paused; will not fire on schedule",noticeTextStale:"Not run for {hours} hour(s)",noticeStale:"Stale",noticeNever:"Never run",runNow:"Run now",running:"Running\u2026",pause:"Pause",resume:"Enable",trigger:"Trigger",freqDaily:"Daily",freqWeekly:"Weekly",freqMonthly:"Monthly",weekdays:"Weekdays",dayOfMonth:"Day",dayOfMonthLast:"Last day",dayFirst:"1st",dayMidMonth:"Mid-month",dayCustom:"Custom",dayOfMonthItem:"{day}",dayWorkdays:"Workdays",dayWeekend:"Weekend",dayEvery:"Every day",dayNone:"None",defaultTag:"default",monthDayLabel:"{day}",monthDayLabelStart:"{day} (month start)",monthDayLabelMid:"{day} (mid-month)",delete:"Delete",deleting:"Deleting\u2026",deleteConfirm:'Delete task "{title}"? This cannot be undone.',taskTitle:"Task title",taskPrompt:"Task prompt",taskDescription:"Description",descriptionPlaceholder:"One line describing the goal (optional)",categoryField:"Category",copyMine:"Copy as my task",hibernate:"Restore default",syncTemplate:"Sync template",editTask:"Edit",origin:"Origin",originBuiltin:"Built-in",originCustom:"My task",advanced:"Advanced",runTimeout:"Max run (min)",idleTimeout:"Idle timeout (min)",maxSteps:"Max steps",maxToolCalls:"Max tool calls",notifySection:"Notifications",freqLabel:"Frequency",timeLabel:"Time",testFeishu:"Send test",testing:"Testing\u2026",feishuOk:"Delivered",timeZone:"Time zone",workspace:"Workspace",mode:"Mode",notAdded:"Not added",followDefault:"Follow the default workspace",presetStandardName:"Standard",presetPtcName:"PTC",presetMinimalName:"Minimal",presetCordisName:"Creator",notifyInApp:"Write to the task inbox",notifyOnFailure:"Push on failure or timeout",notifyOnSuccess:"Push on success",notifyFeishu:"Push to Feishu",notifyFeishuHint:"The Feishu webhook is set in the plugin settings; this switch does nothing until it is.",autosaveHint:"Edits save automatically",autosavePending:"Pending\u2026",autosaveSaved:"Saved",autosaveFailed:"Save failed",autosaveRetry:"Retry",autosaving:"Saving\u2026",autosaveInvalid:"Complete the fields to save",categories:{daily:"Daily",market:"Market",weekly:"Weekly",monthly:"Monthly",research:"Research",monitor:"Monitor",newspaper:"Newspaper"},scheduled:"Scheduled",justNow:"just now",minutesAgo:"{n}m ago",hoursAgo:"{n}h ago",daysAgo:"{n}d ago",dateAgo:"{date}",filterAll:"All",filterLabel:"Filter tasks",searchPlaceholder:"Search title, description or instruction",noMatch:"No task matches the filter",clearFilter:"Clear filter",runCancel:"Cancel run",detail:"Details",runningSince:"Started",elapsedNow:"just now",elapsedMinutes:"{count} min ago",elapsedHours:"{count} h ago",elapsedDays:"{count} d ago",cancelConfirm:"Cancel this run?",cancelFailed:"Cancel failed",days7:"Last 7 days",days30:"Last 30 days",daysAll:"All time",tasksHint:"Click a task to see details, runs and settings.",scheduleCol:"Schedule",nextRunCol:"Next run",taskCol:"Task",relToday:"today",relTomorrow:"tomorrow",relAfterTomorrow:"in 2 days",relDays:"in {n} days",relDaysAgo:"{n} days ago",state:{queued:"Queued",starting:"Starting",running:"Running",succeeded:"Succeeded",failed:"Failed",canceled:"Canceled",timed_out:"Timed out",needs_user:"Needs user",unknown:"Unknown",skipped:"Skipped",missed:"Missed"},newTask:"New task",newTaskTitle:"New research task",newTaskDefaultTitle:"My research task",titlePlaceholder:"Name this task",instructionPlaceholder:"e.g. Read today\u2019s relevant-domain technical releases, industry moves and policy signals, then write a verifiable intelligence brief under Conclusion \u2014 Evidence \u2014 Risk.",autoMode:"Auto mode",notifyHint:"Writes to this profile\u2019s task inbox only; no email or external message is sent.",creating:"Creating\u2026",titleRequired:"Task title is required",instructionRequired:"Task instruction is required",create:"Create",createFailed:"Create failed",forceRefresh:"Force refresh",instructionField:"Task instruction",descriptionField:"Description",runningNow:"Running",cancel:"Cancel",runHealth:"Run health",recentIssues:"Recent issues",nextRuns:"Next runs",loadMore:"Load more",healthWindowDays:"Last {count} days",healthWindowAll:"All time",healthViewRuns:"View runs",healthRuns:"Runs",healthNoIssues:"No failed runs in the last {count} days",healthNoIssuesAll:"No failed runs",healthRecovered:"Re-ran",healthReports:"Reports",healthReportsDone:"{count} done",scheduler:"Scheduler",schedulerOk:"OK",schedulerBad:"Failing",nextRunsEmpty:"Nothing scheduled",schedulerDetailActive:"Scheduler running; last fire {value}",schedulerDetailActivePlain:"Scheduler running",schedulerDetailStandby:"Another process holds the scheduler lease; this one stands by",schedulerDetailStopped:"Last fire {value}, shortest task cycle {cycle} h",schedulerDetailUnavailable:"No scheduler records; state unknown",relNow:"soon",relMinutes:"in {count} min",relHours:"in {count} h",relDays:"in {count} d",relMonths:"in {count} mo",runErrNoArtifact:"The run was marked successful but wrote no report file.",runErrNoTurnBoundary:"No turn end was recorded; the result is unknown.",runErrUnknownRestart:"A restart left this run unable to prove it finished; it was not retried automatically.",runErrRecovered:"The turn had already ended before the restart ({status}); settled to that status.",runErrSkippedOverlap:"The previous run was still active, so this occurrence was skipped.",status:"Status",showRail:"Show right rail",hideRail:"Hide right rail",collapsePanel:"Collapse panel",expandPanel:"Expand panel",more:"More actions",freqOnce:"Once",allTemplatesAdded:"Every template is already added. Delete its task and the template returns here.",tasksFromTemplateOnly:"Tasks come from templates; pick one below.",duplicate:"Duplicate",copySuffix:" (Copy)",deleteTask:"Delete task",deleteTaskConfirm:'Delete "{title}"? This cannot be undone.',sortBy:"Sort",sortRecent:"Recent",sortTitle:"Title",sortStatus:"Status",pickedCount:"{count} selected",clearPicked:"Clear",bulkFailed:"{count}/{total} failed: {reason}",bannerScheduleUnavailable:"The schedule service is unavailable; tasks and runs cannot be read",bannerRecentIssues:"{count} task(s) failed recently",dismissBanner:"Dismiss",actionFailed:"Action failed"}};let Ie=null;function V(){try{if(Ie==="zh"||Ie==="en")return Ie;const t=typeof navigator<"u"?navigator.language:"zh";return String(t).toLowerCase().startsWith("en")?"en":"zh"}catch{return"zh"}}const a=(t,i)=>{let r=(U[V()]||U.zh)[t]||t;return i?r.replace(/\{(\w+)\}/g,(n,s)=>i[s]===void 0||i[s]===null?n:String(i[s])):r},et={daily:"M4 5h13a2 2 0 0 1 2 2v12H6a2 2 0 0 1-2-2V5Zm2 4h9M6 13h9M6 16h6",weekly:"M4 6h14v13H4V6Zm0 4h14M8 4v4M14 4v4M8 13h3v3H8z",monthly:"M4 5h14v14H4V5Zm0 4h14M9 3v4M13 3v4M7 13h2m2 0h2m-6 3h2m2 0h2",research:"M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm5 13 4 4",monitor:"M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4v4l3 2",newspaper:"M4 4h14v14H4V4Zm7 0v14M6 8h3m-3 3h3m-3 3h3m6-6h3m-3 3h3m-3 3h3",market:"M4 18h14M6 15V9m4 6V5m4 10v-4m4 4V7"};function ye({category:t,size:i}){const r=Object.prototype.hasOwnProperty.call(et,t)?t:"daily",n="dti-kind-icon "+r+(i?" "+i:"");return e("span",{className:n,"aria-hidden":"true"},e("svg",{viewBox:"0 0 22 22",fill:"none",stroke:"currentColor","stroke-width":"1.7","stroke-linecap":"round","stroke-linejoin":"round"},e("path",{d:et[r]})))}const tt=`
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
      --dti-heat-0: color-mix(in srgb, var(--dti-text) 13%, var(--dti-card));
      --dti-heat-1: color-mix(in srgb, var(--dti-ok) 30%, var(--dti-card));
      --dti-heat-2: color-mix(in srgb, var(--dti-ok) 52%, var(--dti-card));
      --dti-heat-3: color-mix(in srgb, var(--dti-ok) 76%, var(--dti-card));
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
      --dti-cat-market-a: #f472b6;   --dti-cat-market-b: #db2777;   --dti-cat-market-text: #b3246d;
      /* Lighter tag text for dark surfaces: the hues above sit under the 4.5:1
         contrast floor on a near-black card. The tile gradient keeps its pair,
         because white glyphs read on both. */
      --dti-cat-daily-text-dark: #6ba6ff;    --dti-cat-weekly-text-dark: #56d9b4;
      --dti-cat-monthly-text-dark: #ffb45c;  --dti-cat-research-text-dark: #a3e635;
      --dti-cat-monitor-text-dark: #22d3ee;  --dti-cat-newspaper-text-dark: #b79aff;
      --dti-cat-market-text-dark: #f79bc3;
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
    .dti-page { display: flex; flex-direction: column; gap: 0; height: 100%; min-height: 0; box-sizing: border-box; width: 100%; }
    /* Title + nav header stays put; only the body beneath it scrolls. */
    .dti-page-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden;
      scrollbar-width: thin; overscroll-behavior: contain; }
    .dti-page-inner { box-sizing: border-box; width: min(1080px, 100%); margin: 0 auto;
      padding: 18px clamp(20px, 3vw, 36px) 72px; display: flex; flex-direction: column; gap: 18px; }
    /* Report detail keeps its scrollbar on the reading column. */
    .dti-page-narrow .dti-page-scroll { width: min(1080px, 100%); margin: 0 auto; }
    .dti-page-head { box-sizing: border-box; width: min(1080px, 100%); margin: 0 auto;
      padding: 20px clamp(20px, 3vw, 36px) 0;
      display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 16px; flex: none; }
    .dti-page-titles { display: flex; flex-direction: column; gap: 4px; min-width: 0; max-width: 760px; }
    .dti-page-title { font-size: 18px; font-weight: 700; color: var(--dti-text); margin: 0; }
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
    /* Report list: aligned columns like the run table, one row per report. */
    .dti-report-list { display: flex; flex-direction: column; border: 0.5px solid var(--dti-line-soft);
      border-radius: var(--dti-radius-panel); overflow: hidden; background: var(--dti-card); }
    .dti-report-head, .dti-report-row { display: grid; align-items: center; gap: 12px;
      grid-template-columns: 108px minmax(0, 1fr) 72px 52px; padding: 10px 14px; }
    .dti-report-head { font-size: 11.5px; color: var(--dti-text-mute);
      border-bottom: 0.5px solid var(--dti-border); }
    .dti-report-head > :last-child, .dti-report-row > :last-child { text-align: right; }
    .dti-report-row { min-height: 52px; border-bottom: 0.5px solid var(--dti-border); }
    .dti-report-row:last-child { border-bottom: 0; }
    .dti-report-row:hover { background: var(--dti-hover); }
    .dti-report-date { font-size: 12px; color: var(--dti-text-dim); font-variant-numeric: tabular-nums; }
    .dti-report-title { font-size: 13px; color: var(--dti-text); min-width: 0;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dti-report-count { font-size: 12px; color: var(--dti-text-dim); font-variant-numeric: tabular-nums; }
    .dti-report-today { background: color-mix(in srgb, var(--dti-brand) 6%, transparent); }
    @media (max-width: 640px) {
      .dti-report-head, .dti-report-row { grid-template-columns: 84px minmax(0, 1fr) 52px; }
      .dti-report-head > :nth-child(3), .dti-report-count { display: none; }
    }
    /* Brief cards: mirror the host's timed-session card. A coloured icon tile
       and two chips identify the kind; title and digest sit below as one block.
       Each card is a single button so keyboard and click targets stay equal. */
    .dti-brief-list { display: flex; flex-direction: column; gap: 10px; }
    .dti-report-frame { width: 100%; height: 72vh; border: 0; border-radius: 10px; background: var(--dti-card); }
    .dti-report-loading { padding: 40px 0; text-align: center; font-size: 13px; color: var(--dti-caption); }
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
    .dti-kind-icon.market,   .dti-cat-market   { --cat-a: var(--dti-cat-market-a);   --cat-b: var(--dti-cat-market-b);   --cat-text: var(--dti-cat-market-text); }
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
    body[data-ds-dark-theme] .dti-cat-market   { --cat-text: var(--dti-cat-market-text-dark); }
    @media (prefers-color-scheme: dark) {
      .dti-cat-daily    { --cat-text: var(--dti-cat-daily-text-dark); }
      .dti-cat-weekly   { --cat-text: var(--dti-cat-weekly-text-dark); }
      .dti-cat-monthly  { --cat-text: var(--dti-cat-monthly-text-dark); }
      .dti-cat-research { --cat-text: var(--dti-cat-research-text-dark); }
      .dti-cat-monitor  { --cat-text: var(--dti-cat-monitor-text-dark); }
      .dti-cat-newspaper { --cat-text: var(--dti-cat-newspaper-text-dark); }
      .dti-cat-market   { --cat-text: var(--dti-cat-market-text-dark); }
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
      align-items: center; gap: 14px; padding: 11px 16px; min-height: 57px;
      position: relative;
      border-top: 0.5px solid var(--dti-line-soft);
      background: var(--dti-card); transition: background .15s; }
    /* The table header already rules the top of the list, so the first row drops
       its top divider instead of doubling the line (CapGen .capital-automation-trow). */
    .dti-table-head + .dti-task-row { border-top: 0; }
    .dti-task-main { cursor: pointer; }
    /* Hover the clickable title and lift the whole row, matching the report
       cards' .dti-card-click:hover affordance. */
    .dti-task-row:has(.dti-task-main:hover) { background: var(--dti-hover); }
    .dti-task-row:hover, .dti-task-row:focus-within { z-index: 5; }
    /* The row is a four-column grid, so the wrapper dissolves and its children
       land in columns two and three; the action group takes column four. */
    .dti-task-cols { display: contents; }
    .dti-task-actions { display: flex; align-items: center; justify-content: flex-end;
      gap: 8px; min-width: 0; }
    .dti-task-time { justify-self: start; font-size: 12px; color: var(--dti-text-mute); white-space: nowrap; }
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
    .dti-detail-icon { display: grid; place-items: center; flex: none;
      width: 40px; height: 40px; border-radius: 12px; font-size: 18px;
      background: color-mix(in srgb, var(--dti-business) 12%, var(--dti-card));
      color: var(--dti-business); }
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
    .dti-modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.35);
      display: flex; align-items: center; justify-content: center; z-index: 60; padding: 24px; }
    .dti-modal { background: var(--dti-card); border-radius: var(--dti-radius-panel); padding: 20px;
      width: min(560px, 100%); max-height: 86vh; overflow: auto;
      display: flex; flex-direction: column; gap: 12px;
      border: 0.5px solid var(--dti-border); }
    .dti-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .dti-modal-new { width: min(640px, 100%); }
    .dti-modal-title { flex: 1; font-size: 15px; font-weight: 600; }
    .dti-modal-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 4px; }
    .dti-modal-headline { display: flex; align-items: center; gap: 10px; }
    .dti-modal-section { display: flex; flex-direction: column; gap: 6px; }
    .dti-modal-content, .dti-modal-form { display: flex; flex-direction: column; gap: 12px; }
    .dti-prompt-toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; font-size: 12px; color: var(--dti-text-dim); }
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
    .dti-skel-lines { display: flex; flex-direction: column; gap: 10px; }
    .dti-skel-article { display: flex; flex-direction: column; gap: 16px; padding-top: 10px; }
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
       same 240px minimum the report uses, so the placeholder and the document
       wrap at the same width. */
    .dti-skel-masthead { display: flex; flex-direction: column; align-items: center; gap: 10px;
      padding-bottom: 14px; border-bottom: 5px double var(--dti-line-soft); flex: none; }
    .dti-skel-title { border-radius: 6px; }
    /* The columns take the remaining height and spread their stories over it,
       which is what a full page of prose looks like before it arrives.
       The track count copies the report's own rule (columns: N 240px plus a
       26px gap): four tracks need 1038px of frame, three need 772px, two need
       506px. The breakpoints are container queries on the frame, because a
       viewport width is not the content width \u2014 a 1040px window leaves a 992px
       frame, which the report fills with three columns, and a viewport query
       would have painted four here. */
    .dti-skel-columns { display: grid; gap: 0 26px; flex: 1 1 auto; align-content: start;
      grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .dti-skel-column { display: flex; flex-direction: column; gap: 10px; padding: 0 12px;
      border-left: 1px solid var(--dti-line-soft); }
    .dti-skel-column:first-child { border-left: 0; padding-left: 0; }
    /* Only as many placeholders as the width can hold; the extra ones stay out
       of the flow instead of wrapping onto a second row. Three is the base so a
       browser without container queries still paints the common case. */
    .dti-skel-column:nth-child(n+4) { display: none; }
    @container dti-skel (min-width: 1038px) {
      .dti-skel-columns { grid-template-columns: repeat(4, minmax(0, 1fr)); }
      .dti-skel-column:nth-child(n+4) { display: flex; }
    }
    @container dti-skel (max-width: 771px) {
      .dti-skel-columns { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .dti-skel-column:nth-child(n+3) { display: none; }
    }
    @container dti-skel (max-width: 505px) {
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
    .dti-card-today { border-color: var(--dti-brand); }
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
    .dti-rail-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; }
    .dti-rail-link { border: 0; background: transparent; cursor: pointer; text-align: left;
      font-size: 12.5px; color: var(--dti-brand); padding: 3px 0; }
    @media (max-width: 900px) { .dti-split { grid-template-columns: minmax(0,1fr); } }
    .dti-menu-wrap { position: relative; }
    .dti-menu-btn { display: inline-grid; place-items: center; min-width: 26px; height: 24px;
      border: 0; border-radius: 6px; background: transparent; cursor: pointer;
      font-size: 15px; line-height: 1; color: var(--dti-text-mute); padding: 0 4px; transition: background .15s, color .15s; }
    .dti-menu-btn:hover, .dti-menu-btn[aria-expanded="true"] { background: var(--dti-hover); color: var(--dti-text); }
    /* Dropdown menu, CapGen style: a rounded card of icon+label rows, a hairline
       divider before the destructive/hibernate group, and a hover tint per row. */
    .dti-menu { position: absolute; right: 0; top: calc(100% + 6px); z-index: 30; min-width: 200px;
      display: flex; flex-direction: column; padding: 6px;
      background: var(--dti-card); border: 0.5px solid var(--dti-line-soft);
      border-radius: 12px; box-shadow: 0 12px 32px rgba(15,17,21,.16), 0 2px 6px rgba(15,17,21,.08); }
    .dti-menu-item { display: flex; align-items: center; gap: 10px; width: 100%;
      border: 0; background: transparent; cursor: pointer; text-align: left; font: inherit;
      font-size: 13px; line-height: 20px; color: var(--dti-text); padding: 8px 10px; border-radius: 8px;
      transition: background .15s, color .15s; }
    .dti-menu-item:hover, .dti-menu-item:focus-visible { background: var(--dti-hover); outline: none; }
    .dti-menu-icon { display: inline-flex; flex: none; width: 18px; height: 18px; color: var(--dti-text-mute); }
    .dti-menu-icon svg { width: 18px; height: 18px; display: block; }
    .dti-menu-item:hover .dti-menu-icon { color: var(--dti-text); }
    .dti-menu-sep { height: 1px; margin: 6px 6px; background: var(--dti-line-soft); }
    .dti-menu-danger { color: var(--dti-err); }
    .dti-menu-danger .dti-menu-icon { color: var(--dti-err); }
    .dti-menu-danger:hover, .dti-menu-danger:focus-visible { background: color-mix(in srgb, var(--dti-err) 10%, var(--dti-card)); }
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
    .dti-modal-headline[data-invalid="true"] .dti-input { border-color: var(--dti-err); }
    /* The form reads in two columns: what the task is on the left, when it runs
       on the right. One long column buried the trigger settings. */
    /* Rows, not columns: title/category, then the description across, then the
       order beside the right panel. Each row aligns on its own top edge. */
    .dti-form-grid { display: flex; flex-direction: column; gap: 14px; }
    .dti-form-row2 { display: grid; grid-template-columns: minmax(0,1.6fr) minmax(140px,.75fr);
      gap: 12px; align-items: start; }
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
    .dti-row-between { justify-content: space-between; width: 100%; }
    /* One row per notification: label left, switch right, like a settings list. */
    .dti-notify-row { display: flex; align-items: center; justify-content: space-between;
      gap: 12px; width: 100%; padding: 9px 0; border: 0; border-top: 0.5px solid var(--dti-line-soft);
      background: transparent; font: inherit; text-align: left; }
    .dti-notify-row:first-of-type { border-top: 0; }
    .dti-notify-label { font-size: 12.5px; color: var(--dti-text); }
    .dti-textarea-sm { min-height: 34px; padding-top: 7px; padding-bottom: 7px; }
    @media (max-width: 900px) { .dti-form-split, .dti-form-row2 { grid-template-columns: minmax(0,1fr); }
      .dti-run-summary { grid-template-columns: minmax(0,1fr); }
      .dti-run-actions { grid-template-columns: minmax(0,1fr); } }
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
    .dti-card-click:focus-visible, .dti-task-main:focus-visible, .dti-stat-btn:focus-visible,
    .dti-filter:focus-visible,
    .dti-rail-link:focus-visible, .dti-menu-btn:focus-visible,
    .dti-menu-item:focus-visible, .dti-heat-cell:focus-visible {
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
    /* Workspace and mode share one row, each half width, with no card frame. */
    .dti-field-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; align-items: start; }
    /* Trigger card: two rows, each label inline with its control, a hairline
       between the rows. The first two controls share one fixed-width group so
       they stay aligned whatever the cadence is. */
    .dti-trig-card { display: flex; flex-direction: column; gap: 10px;
      padding: 10px 12px; border-radius: 12px;
      background: var(--dti-surface); border: 0.5px solid var(--dti-border); }
    .dti-trig-row { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .dti-trig-row + .dti-trig-row { border-top: 0.5px solid var(--dti-line-soft); padding-top: 10px; }
    .dti-trig-pair { display: flex; align-items: center; gap: 10px; width: 270px; flex: none; min-width: 0; }
    .dti-trig-clock { margin-left: auto; }
    .dti-trig-field { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .dti-trig-label { color: var(--dti-text-mute); font-size: 12px; white-space: nowrap; flex: none; }
    .dti-trig-btn { display: inline-flex; align-items: center; gap: 6px; height: 30px;
      padding: 0 10px; border-radius: 8px; cursor: pointer; font: inherit;
      font-size: 12.5px; color: var(--dti-text);
      background: var(--dti-card); border: 0.5px solid var(--dti-border); }
    .dti-trig-btn:hover { border-color: var(--dti-brand); }
    .dti-trig-btn:focus-visible { outline: 2px solid color-mix(in srgb, var(--dti-brand) 22%, transparent);
      outline-offset: 0; border-color: var(--dti-brand); }
    .dti-trig-value { max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dti-trig-caret { color: var(--dti-text-mute); font-size: 11px; flex: none; }
    .dti-trig-time { width: 118px; }
    @media (max-width: 900px) {
      .dti-form-headrow, .dti-field-row, .dti-env-grid { grid-template-columns: minmax(0, 1fr); }
      .dti-trig-row { flex-wrap: wrap; }
      .dti-trig-pair { width: 100%; }
      .dti-trig-clock { margin-left: 0; }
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
    /* Days after today: keep the year's shape without pretending they are quiet. */
    .dti-heat-future { background: transparent; box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--dti-border) 28%, transparent); }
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
    .dti-issue-pill { cursor: pointer; }
    .dti-issue-pill:hover { filter: brightness(1.06); }
    .dti-issue-pill[aria-expanded="true"] { outline: 1.5px solid var(--dti-err); outline-offset: 1px; }
    /* The popover is a transparent fixed shell (.dti-issue-pop) so its small
       pointer (::after) can protrude past the card; the visible card is
       .dti-issue-pop-body, which owns the border, shadow, padding and scroll.
       box-sizing keeps the rendered width equal to the inline width \u2014 without
       it the content-box default adds padding+border and the card balloons over
       the rail, which is what made it look like it covered the pill. */
    .dti-issue-pop { box-sizing: border-box; position: fixed; z-index: 60; }
    .dti-issue-pop::after {
      content: ""; position: absolute; right: -6px; top: 12px;
      width: 15px; height: 15px;
      background: var(--dti-card);
      border-top: 0.5px solid var(--dti-line);
      border-right: 0.5px solid var(--dti-line);
      border-top-right-radius: 5px;
      transform: rotate(45deg);
      box-shadow: 4px -4px 6px color-mix(in srgb, var(--dti-text) 14%, transparent);
    }
    .dti-issue-pop-body { box-sizing: border-box; display: flex; flex-direction: column; gap: 7px;
      padding: 10px 12px; border: 0.5px solid var(--dti-line); border-radius: 10px; background: var(--dti-card);
      box-shadow: 0 3px 9px color-mix(in srgb, var(--dti-text) 12%, transparent);
      max-height: min(62vh, 460px); overflow: auto; overscroll-behavior: contain; }
    .dti-issue-pop-head { display: flex; align-items: center; gap: 8px; }
    .dti-issue-pop-title { flex: 1; min-width: 0; font-size: 12.5px; font-weight: 600; color: var(--dti-text);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dti-issue-pop-meta { font-size: 11.5px; line-height: 16px; color: var(--dti-text-mute);
      font-variant-numeric: tabular-nums; }
    .dti-issue-pop-errors { display: flex; flex-direction: column; gap: 6px; }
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
    .dti-issue-pop-text { font-size: 11.5px; line-height: 16px; color: var(--dti-text-dim); }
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
    .dti-card-click { cursor: pointer; }
    .dti-card-click:hover { background: var(--dti-hover); }
    .dti-card-main { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }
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
    .dti-detail-body { padding: 16px 18px; border: 0.5px solid var(--dti-line-soft);
      border-radius: var(--dti-radius-card); background: var(--dti-card); }
    .dti-section-label { font-size: 12px; font-weight: 600; color: var(--dti-text-mute); margin-top: 26px;
      padding-bottom: 6px; border-bottom: 0.5px solid var(--dti-line-soft); }
  `;function le(t){if(!t)return"";const i=new Date(t);if(Number.isNaN(i.getTime()))return String(t);const r=n=>String(n).padStart(2,"0");return i.getFullYear()+"-"+r(i.getMonth()+1)+"-"+r(i.getDate())+" "+r(i.getHours())+":"+r(i.getMinutes())}function la(t){if(!t)return"";const i=new Date(t);if(Number.isNaN(i.getTime()))return String(t);const r=n=>String(n).padStart(2,"0");return i.getFullYear()+"-"+r(i.getMonth()+1)+"-"+r(i.getDate())+" "+r(i.getHours())+":"+r(i.getMinutes())+":"+r(i.getSeconds())}function Dt(t){if(!t)return"";const i=new Date(t);if(Number.isNaN(i.getTime()))return String(t);const r=n=>String(n).padStart(2,"0");return r(i.getMonth()+1)+"/"+r(i.getDate())+" "+r(i.getHours())+":"+r(i.getMinutes())}function ca(t){if(!t)return"";const i=Date.parse(String(t));if(!Number.isFinite(i))return String(t);const r=i-Date.now();if(r<=6e4)return a("relNow");const n=Math.floor(r/6e4);if(n<60)return a("relMinutes",{count:n});const s=Math.floor(n/60);if(s<24)return a("relHours",{count:s});const o=Math.floor(s/24);return o<30?a("relDays",{count:o}):o<60?a("relMonths",{count:1}):Dt(t)}function zt(t){const i=[1,2,3,4,5,6,7],r=[...new Set((Array.isArray(t)?t:[]).map(Number).filter(s=>i.includes(s)))].sort((s,o)=>s-o);if(r.length===0)return"";if(r.length===7)return a("dayEvery");if(r.length===5&&[1,2,3,4,5].every(s=>r.includes(s)))return a("dayWorkdays");if(r.length===2&&[6,7].every(s=>r.includes(s)))return a("dayWeekend");const n=U[V()].weekdayNames||[];return r.map(s=>n[s-1]||"").filter(Boolean).join(U[V()].listSep||"\u3001")}function at(t){if(!t)return"";const i=Date.parse(String(t));if(!Number.isFinite(i))return"";const r=Math.max(0,Math.floor((Date.now()-i)/6e4));if(r<1)return a("elapsedNow");if(r<60)return a("elapsedMinutes",{count:r});const n=Math.floor(r/60);return n<24?a("elapsedHours",{count:n}):a("elapsedDays",{count:Math.floor(n/24)})}function ua(t){if(!t)return"";const i=new Date(t);if(Number.isNaN(i.getTime()))return"";const r=new Date;r.setHours(0,0,0,0);const n=new Date(i);n.setHours(0,0,0,0);const s=Math.round((n.getTime()-r.getTime())/864e5);return s===0?a("relToday"):s===1?a("relTomorrow"):s===2?a("relAfterTomorrow"):s>2?a("relDays",{n:s}):s===-1?a("relDaysAgo",{n:1}):s<-1?a("relDaysAgo",{n:Math.abs(s)}):""}function pa(){if(typeof document>"u")return;const t=document.getElementById(At);if(t){t.textContent!==tt&&(t.textContent=tt);return}const i=document.createElement("style");i.id=At,i.dataset.dtiPage="true",i.textContent=tt,document.head.appendChild(i)}function Et({size:t}){return e(ra,{size:t})}const _e=new Map,we=new Map,it=1,rt="dti.page.snapshot.v1",Ft=600*1e3,nt=200*1024,ha=/^(?:token|accessToken|refreshToken|secret|password|passwd|apiKey|apikey|authorization|cookie|setCookie|webhook|webhookUrl|prompt|instruction|html|raw|rawHtml|content|body|markdown|text|stack)$/i;let ke=0,Ne=!1,st=0,ot=0;function Se(){try{if(typeof performance<"u"&&performance&&typeof performance.now=="function")return performance.now()}catch{}return Date.now()}ot=Se();function It(){st=Se()}function Oe(t){return t==null||t===""?rt:rt+":"+String(t)}function ma(t){try{return typeof localStorage<"u"&&localStorage?localStorage.getItem(t):null}catch{return null}}function fa(t,i){try{if(typeof localStorage<"u"&&localStorage)return localStorage.setItem(t,i),!0}catch{}return!1}function ga(t){try{typeof localStorage<"u"&&localStorage&&localStorage.removeItem(t)}catch{}}function dt(t,i){if(t==null)return t;if(typeof t=="string")return t.length>2048?t.slice(0,2048)+"\u2026":t;if(typeof t=="number"||typeof t=="boolean")return t;if(!(i>5)){if(Array.isArray(t)){const r=[];for(const n of t.slice(0,120)){const s=dt(n,i+1);s!==void 0&&r.push(s)}return r}if(typeof t=="object"){const r={};for(const n of Object.keys(t)){if(ha.test(n))continue;const s=dt(t[n],i+1);s!==void 0&&(r[n]=s)}return r}}}function lt(t,i){try{const r=ma(Oe(t));if(!r)return;const n=JSON.parse(r);if(!n||n.v!==it||typeof n.at!="number")return;const s=i===void 0?Date.now():Number(i);if(!Number.isFinite(s))return;if(s-n.at>Ft){ga(Oe(t));return}return n.data}catch{return}}function _t(t,i,r){try{const n=JSON.stringify(i);if(!n||n.length>nt)return!1;const s=dt(i,0),o={v:it,at:r===void 0?Date.now():Number(r),data:s},d=JSON.stringify(o);return!d||d.length>nt?!1:fa(Oe(t),d)}catch{return!1}}function ce(t){const i=String(t||""),r=_e.get(i);if(r)return r;const n=lt(i);if(n!==void 0){const s={data:n,status:"ready",updatedAt:Date.now(),fromSnapshot:!0};return _e.set(i,s),s}return null}function Ot(){_e.clear(),we.clear()}function xa(){try{if(typeof localStorage<"u"&&localStorage){const t=[];for(let i=0;i<localStorage.length;i+=1){const r=localStorage.key(i);r&&r.indexOf("dti.")===0&&t.push(r)}t.forEach(i=>localStorage.removeItem(i))}}catch{}try{if(typeof sessionStorage<"u"&&sessionStorage){const t=[];for(let i=0;i<sessionStorage.length;i+=1){const r=sessionStorage.key(i);r&&r.indexOf("dti.")===0&&t.push(r)}t.forEach(i=>sessionStorage.removeItem(i))}}catch{}Ot();try{typeof caches<"u"&&caches&&typeof caches.keys=="function"&&caches.keys().then(t=>t.forEach(i=>{try{caches.delete(i)}catch{}})).catch(()=>{})}catch{}try{const t=new URL(window.location.href);t.searchParams.set("__dti_reload",String(Date.now())),window.location.replace(t.toString())}catch{try{window.location.reload()}catch{}}}function Le(t,i){const r=String(t||"");if(we.has(r))return we.get(r);const n=fetch(Fe+r,{headers:{accept:"application/json"}}).then(async o=>{if(o.status===404){const l=new Error("host_not_ready");throw l.code="host_not_ready",l}const d=await o.json().catch(()=>({}));if(!o.ok)throw new Error(d.reason||d.error||"HTTP "+o.status);return d}).then(o=>(_e.set(r,{data:o,status:"ready",updatedAt:Date.now()}),i!==!1&&_t(r,o),o));we.set(r,n);const s=()=>{we.delete(r)};return n.then(s,s),n}function Lt(t){return lt(t)!==void 0}function Pe(){if(Ne)return;const t=Date.now();if(ke&&t-ke<1e4)return;Ne=!0,ke=t;const i=[];try{Lt("/summary")||i.push(Le("/summary")),Lt("/reports?days=0&limit=20")||i.push(Le("/reports?days=0&limit=20"))}catch{ke=0,Ne=!1;return}Promise.all(i).then(()=>{Ne=!1},()=>{ke=0,Ne=!1})}function J(t,i){const r=String(t||""),[n,s]=c.useState(()=>{const o=ce(r);return o?{status:"revalidating",data:o.data,error:"",code:"",fromCache:!0}:{status:"loading",data:null,error:"",code:"",fromCache:!1}});return c.useEffect(()=>{let o=!0;const d=ce(r);return s(d?{status:"revalidating",data:d.data,error:"",code:"",fromCache:!0}:{status:"loading",data:null,error:"",code:"",fromCache:!1}),d&&!d.fromSnapshot&&i===0&&Date.now()-d.updatedAt<1e3?(s({status:"ready",data:d.data,error:"",code:"",fromCache:!0}),()=>{o=!1}):(Le(r).then(l=>{o&&s({status:"ready",data:l,error:"",code:"",fromCache:!1})}).catch(l=>{if(!o)return;const w=ce(r);s({status:"error",data:w?w.data:null,error:l&&l.message?l.message:String(l),code:l&&l.code?l.code:"",fromCache:!!w})}),()=>{o=!1})},[r,i]),n}function Y(t,i){return fetch(Fe+t,{method:"POST",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify(i||{})}).then(async r=>{const n=await r.json().catch(()=>({}));if(!r.ok)throw new Error(n.message||n.reason||n.error||"HTTP "+r.status);return n})}function ct(t){const i=String(t.className||""),r=i.includes("dti-pill-ok")?"success":i.includes("dti-pill-warn")?"warning":i.includes("dti-pill-err")?"danger":"neutral",n={...t};return delete n.className,e(da,{tone:r,...n})}function H(t){const i=String(t.className||""),r=i.includes("dti-btn-primary")?"primary":i.includes("dti-btn-ghost")?"ghost":"outline",n=i.includes("dti-btn-sm")?"sm":void 0,s={...t};delete s.className;const d=i.includes("dti-btn-native")?"":i.split(/\s+/).filter(l=>l&&!l.startsWith("dti-btn")).concat(["dti-btn"],r==="primary"?["dti-btn-primary"]:[],i.includes("dti-btn-danger")?["dti-btn-danger"]:[]).join(" ");return e(sa,{variant:r,...n===void 0?{}:{size:n},...s,...d?{className:d}:{}})}function he({label:t,onClick:i,primary:r,busyLabel:n}){const[s,o]=c.useState(!1),[d,l]=c.useState("");return e("span",{className:"dti-action"},e(H,{className:"dti-btn"+(r?" dti-btn-primary":"")+" dti-btn-sm",type:"button",disabled:s,onClick:async()=>{o(!0),l("");try{await i()}catch(w){l(w.message||String(w))}finally{o(!1)}}},s?n||"\u2026":t),d?e("span",{className:"dti-action-error"},d):null)}function He({message:t,code:i,onRetry:r}){const n=i==="host_not_ready"?a("hostNotReady"):a("loadFailed",{message:t});return e("div",{className:"dti-banner dti-banner-err dti-error-banner",role:"alert"},e("span",{className:"dti-banner-text"},n),r?e(H,{className:"dti-btn dti-btn-sm",type:"button",onClick:r},a("retry")):null)}function ba(t){const i=String(t&&t.kind||"");return i==="ended"?a("noticeTextEnded"):i==="failed"?a("noticeTextFailed",{count:Number(t.errorCount)||0}):i==="succeeded"?a("noticeTextSucceeded"):i==="paused"?a("noticeTextPaused"):i==="stale"?a("noticeTextStale",{hours:Number(t.hours)||0}):String(t&&t.detail||"")}function va(t){const i=t&&(t.runAt||t.completedAt);if(!i)return ba(t);const r=la(i);if(t.kind!=="failed")return r;const n=Number(t.errorCount)||0;return n>0?r+" \xB7 "+a("noticeTextFailed",{count:n}):r}function je({shown:t,total:i,hasMore:r,onMore:n,busy:s}){return e("div",{className:"dti-pager"},e("span",{className:"dti-card-meta"},t+" / "+i),r?e(H,{className:"dti-btn dti-btn-sm",type:"button",onClick:n,disabled:s===!0},a(s===!0?"loading":"loadMore")):null)}function ut({state:t,onRetry:i,skeleton:r,children:n}){if(t.status==="loading")return r||e(Sa,{rows:3});if(t.status==="error"){if(t.data!=null)return e("div",{className:"dti-state-with-error"},e(He,{message:t.error,code:t.code,onRetry:i}),n(t.data));const s=t.code==="host_not_ready"?a("hostNotReady"):a("loadFailed",{message:t.error});return e("div",{className:"dti-error"},e("div",{className:"dti-error-text"},s),e(H,{className:"dti-btn",type:"button",onClick:i},a("retry")))}return n(t.data)}function ya({version:t,onRetry:i}){const r=J("/summary",t),n=r.data&&r.data.health?r.data.health:null,s=r.status==="error"?String(r.error||""):"",[o,d]=c.useState(!1);c.useEffect(()=>{s||d(!1)},[s]);const[l,w]=c.useState(()=>{try{const f=typeof localStorage<"u"?localStorage.getItem("dti.banners.issues.dismissed"):null,g=f?JSON.parse(f):[];return Array.isArray(g)?g:[]}catch{return[]}}),u=f=>String(f&&f.taskId||"")+"|"+String(f&&f.startedAt||"")+"|"+String(f&&f.status||""),p=[];n&&n.unavailable&&p.push(e("div",{key:"unavailable",className:"dti-banner dti-banner-warn"},e("span",{className:"dti-banner-text"},a("bannerScheduleUnavailable"))));const T=n&&Array.isArray(n.recentIssues)?n.recentIssues:[],x=new Set(l),v=T.filter(f=>!x.has(u(f)));return T.length>0&&v.length>0&&p.push(e("div",{key:"issues",className:"dti-banner dti-banner-warn"},e("span",{className:"dti-banner-text"},a("bannerRecentIssues",{count:T.length})),e("button",{type:"button",className:"dti-banner-close","aria-label":a("dismissBanner"),title:a("dismissBanner"),onClick:()=>{const f=T.map(u);w(f);try{typeof localStorage<"u"&&localStorage.setItem("dti.banners.issues.dismissed",JSON.stringify(f))}catch{}}},"\xD7"))),s&&!o&&p.push(e("div",{key:"load",className:"dti-banner dti-banner-err"},e("span",{className:"dti-banner-text"},s),i?e(H,{className:"dti-btn dti-btn-sm",type:"button",onClick:i},a("retry")):null,e("button",{type:"button",className:"dti-banner-close","aria-label":a("dismissBanner"),title:a("dismissBanner"),onClick:()=>d(!0)},"\xD7"))),p.length===0?null:e("div",{className:"dti-banners"},p)}function Be({title:t,hint:i,icon:r}){return e("div",{className:"dti-empty"},r?e("div",{className:"dti-empty-icon"},r):null,e("div",{className:"dti-empty-title"},t),i?e("div",{className:"dti-empty-hint"},i):null)}function Pt({label:t,value:i,hint:r,tone:n,size:s,onClick:o}){const d=e("div",{className:"dti-stat"+(o?" dti-stat-link":"")},e("div",{className:"dti-stat-label"},t),e("div",{className:"dti-stat-value"+(s==="sm"?" dti-stat-value-sm":"")+(n?" dti-stat-"+n:"")},String(i)),r?e("div",{className:"dti-stat-hint"},r):null);return o?e("button",{type:"button",className:"dti-stat-btn",onClick:o},d):d}function wa(t){try{const i=typeof document<"u"&&document.getElementById("dti-anchor-"+t);i&&typeof i.scrollIntoView=="function"&&i.scrollIntoView({behavior:"smooth",block:"start"})}catch{}}function ka(t){const i=Number(t)||0;if(i<=0)return"\u2014";if(i<1e3)return i+"ms";const r=Math.round(i/1e3);return r<60?r+"s":Math.floor(r/60)+"m "+r%60+"s"}function Na(t){return t.kind==="succeeded"?a("success"):t.kind==="failed"?a("failed"):t.kind==="stale"?a("noticeStale"):t.kind==="never"?a("noticeNever"):t.kind==="paused"?a("paused"):t.kind==="ended"?a("ended"):a("status")}function Sa({rows:t}){const i=Number(t)||3,r=[];for(let n=0;n<i;n+=1)r.push(e("div",{key:String(n),className:"dti-skeleton-row"},e("div",{className:"dti-skeleton-bar dti-skeleton-lg"}),e("div",{className:"dti-skeleton-bar dti-skeleton-sm"})));return e("div",{className:"dti-skeleton","aria-hidden":"true"},r)}function C({width:t,height:i,radius:r,className:n}){const s={};return t!=null&&(s.width=t),i!=null&&(s.height=i),r!=null&&(s.borderRadius=r),e("div",{className:"dti-skel-block"+(n?" "+n:""),style:Object.keys(s).length?s:void 0})}function me({children:t}){return e("div",{className:"dti-skel","aria-busy":"true"},e("span",{className:"dti-skel-label",role:"status","aria-live":"polite"},a("loading")),t)}function pt({className:t,children:i}){return e("div",{className:t+" dti-skel-row","aria-hidden":"true"},i)}function Ht({count:t}){const i=[];for(let r=0;r<t;r+=1)i.push(e(pt,{key:"brief"+r,className:"dti-brief-card"},e("span",{className:"dti-brief-top"},e(C,{width:22,height:22,radius:6}),e(C,{width:52,height:18,radius:999}),e(C,{width:44,height:12}),e("span",{className:"dti-brief-spacer"}),e(C,{width:48,height:12})),e(C,{width:"62%",height:16}),e(C,{width:"92%",height:12}),e(C,{width:"76%",height:12})));return e("div",{className:"dti-brief-list"},i)}function Ta({railOpen:t=!0}){const i=e("div",{className:"dti-filter-row dti-board-filter","aria-hidden":"true"},[0,1,2].map(d=>e(C,{key:"filter"+d,width:62,height:26,radius:999})),e(C,{width:92,height:26,radius:999}),e(C,{width:96,height:26,radius:999})),r=[];for(let d=0;d<5;d+=1)r.push(e("div",{key:"stat"+d,className:"dti-stat dti-skel-row","aria-hidden":"true"},e(C,{width:"46%",height:11}),e(C,{width:"68%",height:22}),e(C,{width:"58%",height:11})));const n=(d,l)=>{const w=[];for(let u=0;u<l;u+=1)w.push(e("div",{key:d+u,className:"dti-health-row"},e(C,{width:"56%",height:11}),e(C,{width:44,height:10,className:"dti-card-meta"})));return w},s=(d,l,w)=>e("div",{key:d,className:"dti-railpanel dti-skel-row","aria-hidden":"true"},e("div",{className:"dti-railpanel-head"},e(C,{width:70,height:12}),e(C,{width:14,height:12})),l?e("div",{className:"dti-health-grid"},e(C,{width:28,height:11}),e(C,{width:"76%",height:11})):null,w),o=e("aside",{className:"dti-rail","aria-hidden":"true"},s("health",!0,n("issue",3)),s("notices",!1,n("notice",2)));return e(me,null,e("div",{className:"dti-board-head"},i,e("div",{className:"dti-stats dti-stats-full","aria-hidden":"true"},r)),e("div",{className:"dti-split","data-rail":t===!0?"open":"closed"},e("div",{className:"dti-split-main"},e("div",{className:"dti-reports-page"},e("div",{"aria-hidden":"true"},e(Ht,{count:5})))),e("div",{className:"dti-split-rail",hidden:t!==!0},o)))}function Ma(){const t=[];for(let i=0;i<6;i+=1)t.push(e(pt,{key:"row"+i,className:"dti-task-row"},e(C,{width:16,height:16,radius:4}),e(C,{width:32,height:32,radius:8}),e(C,{width:"78%",height:13}),e(C,{width:"64%",height:11}),e(C,{width:"56%",height:11}),e(C,{width:56,height:22,radius:999})));return e(me,null,e("div",{className:"dti-page-body"},e("div",{className:"dti-filter-row","aria-hidden":"true"},[0,1,2].map(i=>e(C,{key:"chip"+i,width:58,height:26,radius:999})),e(C,{width:220,height:26,radius:8})),e("div",{className:"dti-table"},e("div",{className:"dti-table-head","aria-hidden":"true"},e(C,{width:14,height:14,radius:4}),e(C,{width:24,height:12}),e(C,{width:"70%",height:11}),e(C,{width:"64%",height:11}),e(C,{width:"58%",height:11}),e(C,{width:44,height:11})),t)))}function jt(){return e(pt,{className:"dti-card dti-run-row"},e("div",{className:"dti-run-summary"},e("div",{className:"dti-run-main"},e("div",{className:"dti-run-titleline"},e(C,{width:168,height:12}),e(C,{width:52,height:16,radius:999})),e("div",{className:"dti-run-metaline"},e(C,{width:86,height:10}),e(C,{width:58,height:10}),e(C,{width:104,height:10}))),e("div",{className:"dti-run-headactions"},e(C,{width:64,height:26,radius:999}))))}function Ra(){const t=[];for(let i=0;i<5;i+=1)t.push(e(jt,{key:"run"+i}));return e(me,null,e("div",{className:"dti-run-flat","aria-hidden":"true"},t))}function Ca(){return e(me,null,e("div",{className:"dti-reports-page"},e("div",{"aria-hidden":"true"},e(Ht,{count:4}))))}function Bt(){const t=[];for(let i=0;i<4;i+=1)t.push(e(jt,{key:"line"+i}));return e(me,null,e("div",{className:"dti-detail-pane"},t))}function Aa(){const t=(n,s,o)=>e("div",{key:"story"+n+"-"+s,className:"dti-skel-story"},e(C,{width:s%2===0?"92%":"84%",height:12}),...Array.from({length:o},(d,l)=>e(C,{key:"l"+n+"-"+s+"-"+l,width:l===o-1?"62%":"96%",height:9}))),i=[[5,4,3,5,3,4],[4,5,4,3,4,4],[5,3,4,5,3,4],[4,4,5,3,4,3]],r=n=>e("div",{key:"col"+n,className:"dti-skel-column"},e(C,{width:n===0?"52%":"64%",height:15,className:"dti-skel-coltitle"}),...i[n].map((s,o)=>t(n,o,s)));return e(me,null,e("div",{className:"dti-report-frame dti-report-frame-page dti-skel-frame","aria-hidden":"true"},e("div",{className:"dti-skel-masthead"},e(C,{width:"54%",height:34,className:"dti-skel-title"}),e(C,{width:"30%",height:10}),e(C,{width:"22%",height:9})),e("div",{className:"dti-skel-columns"},r(0),r(1),r(2),r(3))))}function Da(t){const{value:i,onChange:r,onBlur:n,placeholder:s,disabled:o,ariaLabel:d,invalid:l,className:w,maxLength:u}=t,p=c.useRef(null),T=typeof u=="number"?u:void 0;c.useEffect(()=>{const f=p.current;if(f==null)return;const g=i??"";document.activeElement!==f&&f.innerText!==g&&(f.innerText=g)},[i]);const x=f=>(f.innerText??"").replace(/\r\n?/g,`
`),v=f=>{let g=x(f);if(T!==void 0&&Array.from(g).length>T){g=Array.from(g).slice(0,T).join(""),f.innerText=g;const N=document.createRange();N.selectNodeContents(f),N.collapse(!1);const R=window.getSelection();R&&(R.removeAllRanges(),R.addRange(N))}g.length===0&&f.innerHTML!==""&&(f.innerHTML=""),r(g)};return e("div",{ref:p,className:w,contentEditable:o===!0?"false":"true",role:"textbox","aria-multiline":"true","aria-label":d,"aria-invalid":l?"true":void 0,"data-placeholder":s,spellCheck:!1,suppressContentEditableWarning:!0,onInput:f=>v(f.currentTarget),onBlur:f=>{v(f.currentTarget),typeof n=="function"&&n()},onPaste:f=>{const g=f.clipboardData?f.clipboardData.getData("text/plain"):void 0;if(typeof g!="string")return;f.preventDefault();const N=window.getSelection();if(N===null||N.rangeCount===0)return;N.deleteFromDocument();const R=N.getRangeAt(0),z=document.createTextNode(g);R.insertNode(z),R.setStartAfter(z),R.collapse(!0),N.removeAllRanges(),N.addRange(R),v(f.currentTarget)}})}function za(t){const i=Date.parse(t&&t.createdAt)||Date.parse(String(t&&t.date||"")+"T08:00:00");if(!Number.isFinite(i))return a("dateAgo",{date:String(t&&t.date||"")});const r=Math.max(0,Math.floor((Date.now()-i)/6e4));return r<1?a("justNow"):r<60?a("minutesAgo",{n:r}):r<1440?a("hoursAgo",{n:Math.floor(r/60)}):r<43200?a("daysAgo",{n:Math.floor(r/1440)}):a("dateAgo",{date:String(t&&t.date||"")})}function Ea({version:t,days:i,onOpen:r,onGotoTasks:n}){const s=i||"0",{state:o,loadMore:d,reload:l,loadingMore:w}=bt("/reports?days="+s,t,"reports",20),u=new Date().toISOString().slice(0,10),p=[];if(o.status==="loading")p.push(e(Ca));else if(o.status==="error"&&p.push(e(He,{message:o.error,code:o.code,onRetry:l})),o.items.length===0)o.status!=="error"&&p.push(e("div",{className:"dti-empty"},e("div",{className:"dti-empty-icon"},"\u25F7"),e("div",{className:"dti-empty-title"},a("listEmpty")),e("div",{className:"dti-empty-hint"},a("listHint")),e("div",{className:"dti-empty-actions"},e(H,{className:"dti-btn dti-btn-primary",type:"button",onClick:()=>n&&n()},a("viewTasks")+" \u2192"))));else{const T=(U[V()]||U.zh).categories||{},x=o.items.map(v=>{const f=v.category||"daily";return e("button",{key:v.key||v.date,type:"button",className:"dti-brief-card"+(v.date===u?" dti-report-today":""),title:v.title||v.date,onClick:()=>r(v.key||v.date)},e("span",{className:"dti-brief-top"},e(ye,{category:f}),e("span",{className:"dti-brief-kind"},T[f]||f),e("span",{className:"dti-cat"},a("scheduled")),e("span",{className:"dti-brief-spacer"}),e("span",{className:"dti-brief-time"},za(v)),e("span",{className:"dti-brief-open","aria-hidden":"true"},"\u2197")),e("span",{className:"dti-brief-title"},v.title||v.date),e("span",{className:"dti-brief-summary"},v.summary||a("items",{count:v.items})))});p.push(e("div",{className:"dti-brief-list"},...x)),p.push(e(je,{shown:o.items.length,total:o.total,hasMore:o.hasMore,onMore:d,busy:w}))}return e("div",{className:"dti-reports-page"},p)}function Fa({date:t,onBack:i}){const[r,n]=c.useState({status:"loading",html:"",error:""});c.useEffect(()=>{let u=!0;return n({status:"loading",html:"",error:""}),fetch(Fe+"/report/html?date="+encodeURIComponent(t),{headers:{accept:"text/html"}}).then(p=>p.ok?p.text():Promise.reject(new Error("HTTP "+p.status))).then(p=>{u&&n({status:"ready",html:p,error:""})}).catch(p=>{u&&n({status:"error",html:"",error:p&&p.message?p.message:String(p)})}),()=>{u=!1}},[t]);const s=r.html,o=r.error,[d,l]=c.useState(""),w=async()=>{l("");try{await Y("/report/open",{date:t})}catch(u){l(u&&u.message?u.message:String(u))}};return e("div",{className:"dti-report-detail"},e("div",{className:"dti-report-detail-bar"},e(H,{className:"dti-btn",type:"button",onClick:i},"\u2190 "+a("back")),e("span",{className:"dti-detail-spacer","aria-hidden":"true"}),d?e("span",{className:"dti-action-error"},d):null,e(H,{className:"dti-btn dti-btn-sm",type:"button",onClick:w,title:a("openHtml")},a("openHtml"))),o?e("div",{className:"dti-error"},e("div",{className:"dti-error-text"},a("loadFailed",{message:o}))):r.status==="loading"?e(Aa):e("iframe",{className:"dti-report-frame dti-report-frame-page",srcDoc:s,title:t}))}function Ia({version:t,inRail:i}){const r=J("/notices",t);if(!r.data)return null;const s=(Array.isArray(r.data?.notices)?r.data.notices:[]).filter(u=>u.kind!=="succeeded"),o=s.slice(0,4),d=s.length-o.length,l=(u,p)=>{const T=u.runAt||u.completedAt;return e("div",{key:u.kind+"-"+p,className:"dti-notice-row","data-level":u.level||"info"},e("span",{className:"dti-notice-dot","aria-hidden":"true"}),e("div",{className:"dti-notice-main"},e("div",{className:"dti-notice-line"},e("span",{className:"dti-notice-title",title:u.title},u.title),e("span",{className:"dti-notice-state"},Na(u)),T?e("span",{className:"dti-notice-time"},at(T)):null),e("div",{className:"dti-notice-detail"},va(u))))},w=o.length===0?e("div",{className:"dti-empty-hint"},a("noticesEmpty")):e("div",{className:"dti-notice-list"},o.map(l));return e("div",{className:i?"dti-notices dti-notices-inrail":"dti-notices"},i?null:e("div",{className:"dti-section-label"},a("notices")),w,d>0?e("div",{className:"dti-notice-more"},a("noticeMore",{count:d})):null)}function _a({version:t}){const i=J("/heatmap?year=1",t),r=c.useRef(null),[n,s]=c.useState(null);if(!i.data)return null;const o=Array.isArray(i.data?.cells)?i.data.cells:[];if(o.length===0)return null;const d=i.data?.summary||o.reduce((b,M)=>(b.total+=M.total||0,b.success+=M.success||0,b.failed+=M.failed||0,b),{total:0,success:0,failed:0}),l=b=>b<=0?0:b===1?1:b===2?2:b<=4?3:4,w=b=>"dti-heat-cell dti-heat-l"+l(b.total)+(b.failed>0?" dti-heat-fail":"")+(b.future&&b.total===0?" dti-heat-future":""),p=(b=>(new Date(b+"T00:00:00").getDay()+6)%7)(o[0].date),T=[];for(let b=0;b<p;b+=1)T.push(null);o.forEach(b=>T.push(b));const x=Math.ceil(T.length/7),v=new Date(o[0].date+"T00:00:00"),f=new Date(v);f.setDate(v.getDate()-p);const g=U[V()].monthsShort||[],N=v.getMonth(),R=[];let z=-1,O=-99;for(let b=0;b<x;b+=1){const M=new Date(f);M.setDate(f.getDate()+b*7);const k=M.getMonth(),_=k!==z;_&&(z=k);const j=b===0&&k!==N,Z=b-O>=3,X=_&&!j&&Z;X&&(O=b),R.push({key:b,label:X?g[k]||String(k+1):""})}const A=U[V()].heatWeekdays||["","","","","","",""],L=(()=>{const b=o[0].date,M=o[o.length-1].date,k=_=>_.slice(0,4)+"."+_.slice(5,7);return k(b)+" \u2013 "+k(M)})(),P=U[V()].weekdayShort||[],I=b=>String(b).padStart(2,"0"),q=b=>{const M=new Date(b.date+"T00:00:00"),k=P[M.getDay()]||"";return V()==="zh"?M.getFullYear()+"\u5E74"+(M.getMonth()+1)+"\u6708"+M.getDate()+"\u65E5 "+k:k+" "+M.getFullYear()+"-"+I(M.getMonth()+1)+"-"+I(M.getDate())},D=b=>{if(b.future&&b.total===0)return a("heatFuture");if(b.total===0)return a("heatNoRuns");const M=[b.total+" "+a("totalRuns")];return b.success>0&&M.push(b.success+" "+a("success")),b.failed>0&&M.push(b.failed+" "+a("failed")),M.join(" \xB7 ")},m=(b,M)=>{const k=r.current;if(!k)return;const _=M.currentTarget.getBoundingClientRect(),j=k.getBoundingClientRect(),Z=110,X=Math.min(Math.max(_.left-j.left+_.width/2,Z),Math.max(Z,j.width-Z));s({cell:b,left:X,top:_.top-j.top-7})},S={gridTemplateColumns:"repeat("+x+", minmax(0, 1fr))"},F=[];R.forEach(b=>{b.label&&F.push(e("span",{key:"m"+b.key,className:"dti-heat-month",style:{gridColumn:b.key+1}},b.label))});const E=[];A.forEach((b,M)=>{b&&E.push(e("span",{key:"w"+M,className:"dti-heat-weekday",style:{gridRow:M+1}},b))});const G=[];for(let b=0;b<x;b+=1)for(let M=0;M<7;M+=1){const k=T[b*7+M];k&&G.push(e("div",{key:k.date,className:w(k),style:{gridColumn:b+1,gridRow:M+1},onMouseEnter:_=>m(k,_),"aria-label":k.date}))}const Q=[];return d.failed>0&&Q.push(e("span",{key:"fk",className:"dti-heat-key"},e("span",{className:"dti-heat-failbox"}),a("hasFailure"))),Q.push(e("span",{key:"ll",className:"dti-heat-legendlabel"},a("less"))),[0,1,2,3,4].forEach(b=>Q.push(e("span",{key:"l"+b,className:"dti-heat-sample dti-heat-l"+b}))),Q.push(e("span",{key:"lm",className:"dti-heat-legendlabel"},a("heatMore"))),e("div",{className:"dti-heat",ref:r},e("div",{className:"dti-heat-head"},e("div",{className:"dti-heat-headtit"},e("span",{className:"dti-heat-title"},a("heatmap")),e("span",{className:"dti-heat-sub"},a("heatmapYear",{year:(o[0].date||"").slice(0,4)}))),e("div",{className:"dti-heat-stats"},e("span",{className:"dti-heat-stat"},e("span",{className:"dti-heat-dot dti-heat-dot-ok","aria-hidden":"true"}),e("b",null,String(d.success)),a("success")),e("span",{className:"dti-heat-stat"},e("span",{className:"dti-heat-dot dti-heat-dot-err","aria-hidden":"true"}),e("b",null,String(d.failed)),a("failed")),e("span",{className:"dti-heat-stat dti-heat-stat-total"},e("b",null,String(d.total)),a("totalRuns")))),e("div",{className:"dti-heat-body"},e("div",{className:"dti-heat-weekdays","aria-hidden":"true"},E),e("div",{className:"dti-heat-scroll"},e("div",{className:"dti-heat-canvas"},e("div",{className:"dti-heat-months",style:S,"aria-hidden":"true"},F),e("div",{className:"dti-heat-grid",style:S,role:"img","aria-label":a("heatmap"),onMouseLeave:()=>s(null)},G)))),e("div",{className:"dti-heat-foot"},e("span",{className:"dti-heat-range"},L),e("span",{className:"dti-heat-legend"},Q)),n===null?null:e("div",{className:"dti-heat-tip",role:"tooltip",style:{left:n.left+"px",top:n.top+"px"}},e("span",{className:"dti-heat-tipdate"},q(n.cell)),e("span",{className:"dti-heat-tipmeta"},D(n.cell))))}function Oa({health:t,inRail:i,openSession:r,reportCount:n}){const s=c.useRef(null),[o,d]=c.useState(null);if(c.useEffect(()=>{if(!o)return;const m=E=>{const G=E.target;G&&G.closest&&(G.closest(".dti-issue-pop")||G.closest(".dti-health-issue")||G.closest(".dti-health-link"))||d(null)},S=E=>{E.key==="Escape"&&d(null)},F=()=>d(null);return document.addEventListener("mousedown",m),document.addEventListener("keydown",S),window.addEventListener("scroll",F,!0),window.addEventListener("resize",F,!0),()=>{document.removeEventListener("mousedown",m),document.removeEventListener("keydown",S),window.removeEventListener("scroll",F,!0),window.removeEventListener("resize",F,!0)}},[o]),!t||typeof t!="object")return null;const l=t.counts&&typeof t.counts=="object"?t.counts:{},w=Array.isArray(t.recentIssues)?t.recentIssues:[],u=Array.isArray(t.nextRuns)?t.nextRuns:[],p=Number(t.total)||0,T=Number(t.windowDays)||0,x=t.scheduler&&typeof t.scheduler=="object"?t.scheduler:null,v=Math.max(0,Number(n)||0),f=U[V()].state||{},g=m=>f[m==="blocked_requires_user"?"needs_user":m==="unknown_after_restart"?"unknown":m==="skipped_overlap"?"skipped":m]||m,N=m=>m==="failed"||m==="timed_out"||m==="unknown_after_restart"?"bad":m==="missed"||m==="blocked_requires_user"?"warn":null,R=(Number(l.running)||0)+(Number(l.queued)||0)+(Number(l.starting)||0),O=[["succeeded",Number(l.succeeded)||0],["failed",Number(l.failed)||0],["running",R],["timed_out",Number(l.timed_out)||0],["missed",Number(l.missed)||0],["needs_user",Number(l.blocked_requires_user)||0],["unknown",(Number(l.unknown_after_restart)||0)+(Number(l.unknown)||0)]].filter(([,m])=>m>0).map(([m,S])=>(f[m]||m)+" "+S).join(" \xB7 "),A=x!==null&&x.state==="active",L=m=>{const S=m.currentTarget.getBoundingClientRect(),F=380,E=240,G=9,Q=10,b=Math.min(F,Math.max(E,window.innerWidth-24));let M=S.left-G-b,k;return M<8?(M=Math.max(8,Math.min(S.left,window.innerWidth-b-8)),k=S.bottom+12):k=Math.max(8,S.top-Q),{left:M,top:k,width:b}},P=(m,S,F)=>{if(F&&F.stopPropagation&&F.stopPropagation(),o&&o.kind==="issue"&&o.index===S){d(null);return}d({kind:"issue",issue:m,index:S,...L(F)})},I=m=>{if(m&&m.stopPropagation&&m.stopPropagation(),o&&o.kind==="scheduler"){d(null);return}d({kind:"scheduler",...L(m)})},q=()=>{if(!x||x.state==="unavailable")return a("schedulerDetailUnavailable");if(x.state==="standby")return a("schedulerDetailStandby");const m=x.lastFiredAt?at(x.lastFiredAt):"";return m?x.state==="stopped"?a("schedulerDetailStopped",{value:m,cycle:Number(x.minCycleHours)||0}):a("schedulerDetailActive",{value:m}):a("schedulerDetailUnavailable")},D=i?[]:[e("div",{className:"dti-section-label"},a("runHealth"))];if(D.push(e("div",{className:"dti-health-section"},e("div",{className:"dti-health-grid"},e("span",{className:"dti-health-key"},a("healthRuns")),e("span",{className:"dti-health-val"},O||a("noRunRecord")),e("span",{className:"dti-health-key"},a("healthReports")),e("span",{className:"dti-health-val"},a("healthReportsDone",{count:v})),e("span",{className:"dti-health-key"},a("scheduler")),x!==null?e("span",{className:"dti-health-val dti-health-link"+(A?"":" dti-health-bad"),role:"button",tabIndex:0,"aria-expanded":o&&o.kind==="scheduler"?"true":"false",title:a("scheduler"),onClick:I,onKeyDown:m=>{(m.key==="Enter"||m.key===" "||m.key==="Spacebar")&&(m.preventDefault(),I(m))}},a(A?"schedulerOk":"schedulerBad")):e("span",{className:"dti-health-val"},"\u2014")))),D.push(e("div",{className:"dti-health-section"},e("div",{className:"dti-health-title"},a("recentIssues")),w.length>0?w.map((m,S)=>{const F=N(m.status);return e("div",{key:String(S),className:"dti-health-row dti-health-issue",role:"button",tabIndex:0,"aria-expanded":o&&o.kind==="issue"&&o.index===S?"true":"false",title:a("recentIssues"),onClick:E=>P(m,S,E),onKeyDown:E=>{(E.key==="Enter"||E.key===" "||E.key==="Spacebar")&&(E.preventDefault(),P(m,S,E))}},e("span",{className:"dti-health-dot","data-tone":F||void 0}),e("span",{className:"dti-health-name"},m.title||m.taskId||"\u2014"),e("span",{className:"dti-health-status","data-tone":F||void 0},g(m.status)),m.recoveredByRunId?e("span",{className:"dti-health-recovered"},a("healthRecovered")):null)}):e("div",{className:"dti-health-empty"},p>0?T>0?a("healthNoIssues",{count:T}):a("healthNoIssuesAll"):a("noRunRecord")))),D.push(e("div",{className:"dti-health-section"},e("div",{className:"dti-health-title"},a("nextRuns")),u.length>0?u.map((m,S)=>e("div",{key:String(S),className:"dti-health-row"},e("span",{className:"dti-health-name"},m.title||m.id),e("span",{className:"dti-card-meta",title:le(m.nextRunAt)},ca(m.nextRunAt)))):e("div",{className:"dti-health-empty"},a("nextRunsEmpty")))),o){const m={left:o.left+"px",top:o.top+"px",width:o.width+"px"};if(o.kind==="scheduler")D.push(e("div",{className:"dti-issue-pop",role:"dialog",style:m},e("div",{className:"dti-issue-pop-body"},e("div",{className:"dti-issue-pop-head"},e("span",{className:"dti-issue-pop-title"},a("scheduler"))),e("div",{className:"dti-issue-pop-meta"},a(A?"schedulerOk":"schedulerBad")),e("div",{className:"dti-issue-pop-text"},q()))));else{const S=o.issue||{},F=Array.isArray(S.errors)?S.errors:[];D.push(e("div",{className:"dti-issue-pop",role:"dialog",style:m},e("div",{className:"dti-issue-pop-body"},e("div",{className:"dti-issue-pop-head"},e("span",{className:"dti-issue-pop-title"},S.title||S.taskId||"\u2014")),e("div",{className:"dti-issue-pop-meta"},g(S.status||"")+" \xB7 "+a("errors",{count:Number(S.errorCount)||0})+" \xB7 "+(S.startedAt?le(S.startedAt):"\u2014")),F.length===0?e("div",{className:"dti-issue-pop-empty"},a("noRunRecord")):e("div",{className:"dti-issue-pop-errors"},F.map((E,G)=>e("div",{key:"err"+G,className:"dti-issue-err"},E.tool||E.call||E.code?e("div",{className:"dti-issue-errhead"},E.tool?e("span",{className:"dti-issue-errtool"},E.tool):null,E.call?e("span",{className:"dti-issue-errcall",title:String(E.call)},String(E.call)):null,E.code?e("code",{className:"dti-issue-errcode"},String(E.code)):null):null,e("div",{className:"dti-issue-errmsg"},String(E.message||""))))),S.sessionId&&r?e("div",{className:"dti-issue-pop-actions"},e(H,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>{d(null),r(String(S.sessionId))}},a("openSession"))):null)))}}return e("div",{ref:s,className:i?"dti-health dti-health-inrail":"dti-health"},D)}function qt({id:t,title:i,meta:r,action:n,open:s,onToggle:o,children:d}){return e("section",{className:"dti-railpanel",id:t,"data-collapsed":s===!0?"false":"true"},e("div",{className:"dti-railpanel-head"},e("button",{type:"button",className:"dti-railpanel-toggle","aria-expanded":s===!0?"true":"false","aria-controls":t+"-body",title:a(s===!0?"collapsePanel":"expandPanel"),onClick:o},e("span",null,i),e(Mt,{size:14,className:"dti-railpanel-chevron"})),r||null,n||null),e("div",{id:t+"-body",className:"dti-railpanel-body",hidden:s!==!0},d))}function La({version:t,days:i,onGotoTasks:r,onGotoRuns:n,openSession:s}){const o=J("/summary"+(i&&i!=="0"?"?days="+i:""),t),[d,l]=ht("dti.panel.health",!0),[w,u]=ht("dti.panel.notices",!0),p=o.data&&o.data.health?o.data.health:null,T=i&&i!=="0"?a("healthWindowDays",{count:Number(i)}):a("healthWindowAll");return e("aside",{className:"dti-rail"},e(qt,{id:"dti-panel-health",title:a("runHealth"),meta:e("span",{className:"dti-health-window"},T),action:n?e(H,{className:"dti-btn dti-btn-sm",type:"button",onClick:n},a("healthViewRuns")):null,open:d,onToggle:()=>l(!d)},p?e(Oa,{health:p,inRail:!0,openSession:s,reportCount:o.data&&o.data.reportCount}):e("div",{className:"dti-empty-hint"},a("loading"))),e(qt,{id:"dti-anchor-notices",title:a("notices"),open:w,onToggle:()=>u(!w)},e(Ia,{version:t,inRail:!0})))}function Pa({version:t,days:i,onGotoTasks:r}){const n="/summary"+(i&&i!=="0"?"?days="+i:""),s=J(n,t);return e(ut,{state:s,onRetry:()=>location.reload()},o=>{const d=[{label:a("reports"),value:o.reportCount,hint:o.latestReport||"\u2014",jump:"reports"},{label:a("latestItems"),value:o.latestReportItems,hint:a("items",{count:o.latestReportItems}),jump:"reports"},{label:a("taskTotal"),value:o.taskCount,hint:a("enabledTasks")+" "+o.enabledTasks,jump:"tasks"},{label:a("totalRuns"),value:o.runCount,hint:a("success")+" "+o.successCount+" \xB7 "+a("failed")+" "+o.failureCount,jump:"heatmap"},{label:a("totalErrors"),value:o.totalErrors,hint:a("todayReport")+" "+o.todayRuns,tone:o.totalErrors>0?"err":"",jump:"notices"}];return e("div",{className:"dti-stats dti-stats-full"},d.map(l=>e(Pt,{key:l.label,label:l.label,value:l.value,hint:l.hint,tone:l.tone,onClick:l.jump==="tasks"&&r?r:()=>wa(l.jump)})))})}function Ha({version:t,days:i,onOpenReport:r,onGotoTasks:n}){return e("div",{className:"dti-page-body"},e("div",{id:"dti-anchor-reports"},e(Ea,{version:t,days:i,onOpen:r,onGotoTasks:n})))}function ht(t,i){const[r,n]=c.useState(()=>{try{const o=typeof localStorage<"u"?localStorage.getItem(t):null;return o===null?i:o==="1"}catch{return i}});return[r,o=>{n(o);try{typeof localStorage<"u"&&localStorage.setItem(t,o?"1":"0")}catch{}}]}function qe({label:t,display:i,options:r,multiple:n,onPick:s}){const[o,d]=c.useState(!1),l=r.map(p=>p.separator===!0?{type:"separator",id:String(p.value)}:{id:String(p.value),label:p.label,...Array.isArray(p.sub)?{submenu:p.sub.map(T=>({id:String(T.value),label:T.label}))}:{}}),w=r.filter(p=>p.checked===!0).map(p=>String(p.value)),u=n?{selectedIds:w}:{selectedId:w[0]};return e("div",{className:"dti-trig-field"},e("span",{className:"dti-trig-label"},t),e(oa,{open:o,anchor:e("button",{type:"button",className:"dti-trig-btn","aria-haspopup":"menu","aria-expanded":o===!0?"true":"false","aria-label":t+"\uFF1A"+i,title:i,onClick:()=>d(p=>!p)},e("span",{className:"dti-trig-value"},i),e("span",{className:"dti-trig-caret"},"\u25BE")),items:l,...u,onSelect:p=>{s(p),n||d(!1)},onClose:()=>d(!1),align:"start",portal:!0}))}function Wt({freq:t,time:i,timeZone:r,weekdays:n,dayOfMonth:s,patch:o,disabled:d}){const l=a(t==="daily"?"freqDaily":t==="weekly"?"freqWeekly":t==="monthly"?"freqMonthly":"freqOnce"),w=e(qe,{label:a("freqLabel"),display:l,options:[["daily","freqDaily"],["weekly","freqWeekly"],["monthly","freqMonthly"],["once","freqOnce"]].map(([g,N])=>({value:g,label:a(N),checked:t===g})),onPick:g=>o({freq:g})}),u=(Array.isArray(n)?n:[]).slice().sort((g,N)=>g-N),p=u.length===0?a("dayNone"):zt(u),T=e(qe,{label:a("weekdays"),display:p,multiple:!0,options:[{value:"__workdays",label:a("dayWorkdays"),checked:u.join(",")==="1,2,3,4,5"},{value:"__weekend",label:a("dayWeekend"),checked:u.join(",")==="6,7"},{value:"__sep",separator:!0}].concat(Ut.map(g=>({value:String(g.value),label:(U[V()].weekdayNames||[])[g.value-1]||g.label,checked:u.includes(g.value)}))),onPick:g=>{if(g==="__workdays"){o({weekdays:[1,2,3,4,5]});return}if(g==="__weekend"){o({weekdays:[6,7]});return}const N=Number(g);if(!Ut.some(z=>z.value===N))return;const R=u.includes(N)?u.filter(z=>z!==N):u.concat(N).sort((z,O)=>z-O);R.length>0&&o({weekdays:R})}}),x=Number(s),v=s==="last"?a("dayOfMonthLast"):x===1?a("dayFirst"):x===15?a("dayMidMonth"):a("dayOfMonthItem",{day:x}),f=e(qe,{label:a("dayOfMonth"),display:v,options:[{value:"1",label:a("dayFirst"),checked:x===1},{value:"15",label:a("dayMidMonth"),checked:x===15},{value:"last",label:a("dayOfMonthLast"),checked:s==="last"},{value:"__custom",label:a("dayCustom"),checked:s!=="last"&&x!==1&&x!==15,sub:Zt.map(g=>({value:String(g),label:a("dayOfMonthItem",{day:g}),checked:s!=="last"&&x===g}))}],onPick:g=>{g!=="__custom"&&o({dayOfMonth:g==="last"?"last":Number(g)})}});return e("div",{className:"dti-trig-card"+(d===!0?" dti-trig-card-off":"")},e("div",{className:"dti-trig-row"},e("div",{className:"dti-trig-pair"},w,t==="weekly"?T:null,t==="monthly"?f:null),e("div",{className:"dti-trig-clock"},e("div",{className:"dti-trig-field"},e("span",{className:"dti-trig-label"},a("timeLabel")),e("input",{className:"dti-input dti-input-time dti-trig-time",type:"time",value:i,disabled:d===!0,onChange:g=>o({time:g.target.value})})))),e("div",{className:"dti-trig-row"},e(qe,{label:a("timeZone"),display:r,options:Wa.map(g=>({value:g,label:g,checked:g===r})),onPick:g=>o({timeZone:g})})))}const Gt={edit:"M4 20h4l10-10-4-4L4 16v4Zm10-14 2-2 4 4-2 2",pause:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM10 9v6M14 9v6",play:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM10 9l5 3-5 3V9Z",copy:"M9 9h9v9H9V9ZM6 15V6h9",sync:"M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6M18 4v4h-4M6 20v-4h4",hibernate:"M4 12a8 8 0 1 0 3-6.2M4 4v4h4",trash:"M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13"};function ja({name:t}){return e("span",{className:"dti-menu-icon","aria-hidden":"true"},e("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.7","stroke-linecap":"round","stroke-linejoin":"round"},e("path",{d:Gt[t]||Gt.edit})))}function Ba({task:t,onOpen:i,onRefresh:r}){const[n,s]=c.useState(!1),[o,d]=c.useState(""),[l,w]=c.useState(""),u=async(x,v)=>{d(v),s(!1),w("");try{if(x==="open"){i(t),d("");return}if(x==="hibernate"){await Y("/task/hibernate",{id:t.id}),r&&r();return}if(x==="sync"){await Y("/task/sync",{id:t.id}),r&&r();return}await Y("/task/action",{id:t.id,action:x,copySuffix:x==="duplicate"?a("copySuffix"):void 0}),r&&r()}catch(f){w(f?.message||a("actionFailed")),d("")}},p=(x,v,f,g)=>e("button",{type:"button",className:"dti-menu-item"+(g?" "+g:""),onClick:f},e(ja,{name:x}),e("span",null,v)),T=[e("button",{className:"dti-menu-btn",type:"button",title:a("more"),"aria-haspopup":"menu","aria-expanded":n?"true":"false",onClick:x=>{x.stopPropagation(),s(v=>!v)}},o||"\u22EF")];if(n){const x=[p("edit",a("editTask"),()=>u("open")),p(t.status==="active"?"pause":"play",t.status==="active"?a("pause"):a("resume"),()=>u(t.status==="active"?"pause":"resume")),p("play",a("runNow"),()=>u("run")),p("copy",a("duplicate"),()=>u("duplicate"))];t.origin==="builtin"?(x.push(e("div",{key:"sep",className:"dti-menu-sep"})),x.push(p("sync",a("syncTemplate"),()=>u("sync"))),x.push(p("hibernate",a("hibernate"),()=>u("hibernate")))):(x.push(e("div",{key:"sep",className:"dti-menu-sep"})),x.push(p("trash",a("deleteTask"),()=>{typeof window<"u"&&!window.confirm(a("deleteTaskConfirm",{title:t.title||t.id}))||u("delete","\u2026")},"dti-menu-danger"))),T.push(e("div",{className:"dti-menu",role:"menu",onClick:v=>v.stopPropagation()},x))}return l&&T.push(e("span",{className:"dti-action-error"},l)),e("div",{className:"dti-menu-wrap"},T)}function ie(t){const i=String(t&&t.category||"");return Object.prototype.hasOwnProperty.call(et,i)?i:"daily"}function qa({task:t,onOpen:i,picked:r,onPick:n,onRefresh:s}){const o=t.status==="active"?a("enabled"):t.status==="paused"?a("paused"):a("ended"),d=t.status==="active"?" dti-pill-ok":t.status==="ended"?" dti-pill-err":"",l=()=>i(t);return e("div",{className:"dti-task-row"+(r?" dti-row-picked":"")},e("input",{className:"dti-pick",type:"checkbox",checked:r===!0,"aria-label":t.title||t.id,onChange:()=>n&&n(),onClick:w=>w.stopPropagation()}),e("div",{className:"dti-task-iconcell"},e(ye,{category:ie(t)})),e("div",{className:"dti-task-titleblock",role:"button",tabIndex:0,onClick:l,onKeyDown:w=>{(w.key==="Enter"||w.key===" ")&&(w.preventDefault(),l())}},e("div",{className:"dti-task-namerow"},e("span",{className:"dti-card-title"},t.title||t.id),e("span",{className:"dti-cat dti-cat-"+ie(t)},(U[V()].categories||{})[ie(t)]||ie(t)),t.origin==="builtin"?e("span",{className:"dti-tag"},a("builtin")):null),t.description?e("div",{className:"dti-task-desc"},t.description):null),e("div",{className:"dti-task-sched"},e("div",{className:"dti-task-sched-trigger"},ft(t)||"\u2014"),t.timeZone?e("div",{className:"dti-task-sched-zone"},t.timeZone):null),e("div",{className:"dti-task-next"},e("div",{className:"dti-task-next-at"},t.nextRunAt?le(t.nextRunAt):"\u2014"),t.nextRunAt?e("div",{className:"dti-task-next-rel"},ua(t.nextRunAt)):null),e("div",{className:"dti-task-statuscell"},e(ct,{className:"dti-pill"+d},o),e(Ba,{task:t,onOpen:i,onRefresh:s})))}const Ut=[1,2,3,4,5,6,7].map(t=>({value:t,get label(){return(U[V()].weekdayLetters||[])[t-1]||String(t)}})),Wa=["Asia/Shanghai","Asia/Hong_Kong","Asia/Tokyo","Asia/Singapore","Europe/London","Europe/Paris","America/New_York","America/Los_Angeles","UTC"],Ga={standard:"presetStandardName",ptc:"presetPtcName",minimal:"presetMinimalName",cordis:"presetCordisName"};function mt(t,i){const r=Ga[String(t)];return r?a(r):String(i||t||"")}const Zt=Array.from({length:31},(t,i)=>i+1);function Ua(t){return a(t===1?"monthDayLabelStart":t===15?"monthDayLabelMid":"monthDayLabel",{day:t})}function Mi(){return[{value:"last",label:a("dayOfMonthLast")}].concat(Zt.map(t=>({value:String(t),label:Ua(t)})))}function Vt(t){if(!t||typeof t!="object")return;const i=String(t.kind||t.cadence||""),r=String(t.time||"").length===5?String(t.time)+":00":String(t.time||""),n=String(t.timeZone||"Asia/Shanghai");if(r){if(i==="weekly"){const s=Array.isArray(t.weekdays)?t.weekdays.map(Number).filter(o=>o>=1&&o<=7).sort((o,d)=>o-d):[];return s.length>0?{kind:"weekly",weekly:{time:r,time_zone:n,weekdays:s}}:void 0}if(i==="monthly"||i==="cron"){const s=t.dayOfMonth==="last"?28:Math.min(31,Math.max(1,Number(t.dayOfMonth)||1)),[o,d]=r.split(":");return{kind:"cron",cron:{expression:d+" "+o+" "+s+" * *",time_zone:n}}}if(i==="daily")return{kind:"daily",daily:{time:r,time_zone:n}}}}function Yt(t){const i=String(t&&(t.kind||t.cadence)||"daily");if(i==="weekly"){const r=Array.isArray(t.weekdays)?t.weekdays.map(Number).filter(s=>s>=1&&s<=7).sort((s,o)=>s-o):[],n=zt(r);return n?a("freqWeekly")+n:a("freqWeekly")}if(i==="monthly"||i==="cron"){const r=t.dayOfMonth;if(r==="last")return a("freqMonthly")+a("dayOfMonthLast");const n=Number(r);return Number.isFinite(n)&&n>=1&&n<=31?a("freqMonthly")+" "+a("dayOfMonthItem",{day:n}):a("freqMonthly")}return a(i==="once"||i==="at"?"freqOnce":"freqDaily")}function ft(t){const i=Yt(t),r=String(t&&t.time||"").slice(0,5);return r?i+" "+r:i}function Za(t){const i=String(t||"").toLowerCase(),r=["success","passed","ok","done"].includes(i)?"succeeded":["error","errored"].includes(i)?"failed":["timeout"].includes(i)?"timed_out":["cancelled"].includes(i)?"canceled":i;return r==="succeeded"?{value:a("success"),tone:"ok"}:["failed","timed_out","canceled","blocked_requires_user","unknown_after_restart"].includes(r)?{value:a("failed"),tone:"err"}:r?{value:(U[V()].state||{})[r]||r,tone:""}:{value:a("notRunYet"),tone:""}}function Va({stats:t,runs:i,runsLabel:r,emptyRunsLabel:n,onOpenRuns:s,onOpenSession:o,onCancelRun:d,exec:l,tech:w}){return e("div",{className:"dti-overview"},e("div",{className:"dti-stats"},(t||[]).map((u,p)=>e(Pt,{key:String(p),label:u.label,value:u.value,hint:u.hint,tone:u.tone,size:u.size}))),e("div",{className:"dti-panel"},e("div",{className:"dti-panel-head"},e("div",{className:"dti-panel-title"},r),s?e("button",{type:"button",className:"dti-linkbtn",onClick:s},a("fullRecord")+" \u203A"):null),Array.isArray(i)&&i.length>0?e("div",{className:"dti-page-body dti-recent-runs"},i.map((u,p)=>e(gt,{key:String(u.runId||u.sessionId||p),run:u,onCancel:d,onOpenSession:o}))):e("div",{className:"dti-panel-empty"},n)),e("div",{className:"dti-panel"},e("div",{className:"dti-panel-title"},a("execEnv")),e("div",{className:"dti-env-grid"},(l||[]).map((u,p)=>e("div",{key:String(p),className:"dti-env-item"},e("div",{className:"dti-env-label"},u.label),e("div",{className:"dti-env-value"},u.value||"\u2014")))),Array.isArray(w)&&w.length>0?e("div",{className:"dti-tech-block"},e("div",{className:"dti-panel-divider"}),e("div",{className:"dti-panel-subtitle"},a("techInfo")),w.map((u,p)=>e("div",{key:String(p),className:"dti-kv"},e("span",{className:"dti-k"},u.label),e("span",{className:"dti-v"},u.value||"\u2014")))):null))}function Kt({task:t,onBack:i,version:r,onChanged:n,onOpenSession:s}){const[o,d]=c.useState("overview"),l=bt("/runs?taskId="+encodeURIComponent(t.id),r,"runs",20),w=J("/notices",r),u=J("/modes",0),p=J("/workspaces",0),T=[{value:"overview",label:a("overview")},{value:"config",label:a("config")},{value:"runs",label:a("runs")},{value:"notices",label:a("notices")}];let x;if(o==="config")x=e(Jt,{task:t,onSaved:n});else if(o==="notices")x=e(ut,{state:w,onRetry:()=>location.reload(),skeleton:e(Bt)},v=>{const g=(Array.isArray(v.notices)?v.notices:[]).filter(R=>String(R.taskId||"")===String(t.id||""));if(g.length===0)return e(Be,{title:a("noticesEmpty")});const N=R=>R==="error"?" dti-pill-err":R==="warn"?" dti-pill-warn":"";return e("div",{className:"dti-detail-pane"},g.map((R,z)=>e("div",{key:String(z),className:"dti-notice-row"},e(ct,{className:"dti-pill"+N(R.level)},R.level),e("span",{className:"dti-notice-title"},R.title),e("span",{className:"dti-card-meta"},R.detail))))});else if(o==="runs"){const v=l.state,f=v.items;v.status==="loading"&&f.length===0?x=e(Bt):v.status==="error"&&f.length===0?x=e("div",{className:"dti-error"},e("div",{className:"dti-error-text"},a("loadFailed",{message:v.error})),e(H,{className:"dti-btn",type:"button",onClick:()=>l.reload()},a("retry"))):f.length===0?x=e(Be,{title:a("noRunRecord")}):x=e("div",null,v.status==="error"?e(He,{message:v.error,code:v.code,onRetry:()=>l.reload()}):null,e("div",{className:"dti-run-flat"},f.map((g,N)=>e(gt,{key:String(g.runId||g.sessionId||N),run:g,onCancel:n,onOpenSession:s}))),e(je,{shown:f.length,total:v.total,hasMore:v.hasMore,onMore:l.loadMore,busy:l.loadingMore}))}else{const v=l.state.items,f=(U[V()].categories||{})[t.category]||t.category||"\u2014",g=t.origin==="builtin"?a("originBuiltin"):t.origin==="custom"?a("originCustom"):"\u2014",N=(u.data&&Array.isArray(u.data.modes)?u.data.modes:[]).find(m=>String(m.id)===String(t.mode)),R=t.mode?mt(t.mode,N&&(N.title||N.id)):a("autoMode"),z=p.data&&Array.isArray(p.data.workspaces)?p.data.workspaces:[],O=p.data&&typeof p.data.defaultWorkspace=="string"?p.data.defaultWorkspace:"",A=O?z.find(m=>String(m.id)===O):void 0,L=t.workspaceTitle||t.workspace||(A?String(A.title||A.path||O)+"\uFF08"+a("defaultTag")+"\uFF09":a("followDefault")),P=t.state==="dormant",I=P?a("notAdded"):t.status==="active"?a("enabled"):t.status==="ended"?a("ended"):a("paused"),q=P?a("noRunHint"):t.status==="active"?t.nextRunAt?le(t.nextRunAt):a("notRunYet"):t.status==="paused"?a("paused"):a("noRunHint"),D=P?{value:a("notRunYet"),tone:""}:Za(t.lastDeliveryStatus||(t.lastDelivery?t.lastDelivery.status:""));x=e(Va,{stats:[{label:a("status"),value:I,hint:g,size:"sm"},{label:a("nextRun"),value:q,hint:t.status==="active"?"":a("noAutoRun"),size:"sm"},{label:a("lastResult"),value:D.value,tone:D.tone,hint:t.lastDelivery?le(t.lastDelivery.deliveredAt):a("resultAfterRun"),size:"sm"},{label:a("schedule"),value:Yt(t),hint:[t.time,t.timeZone].filter(Boolean).join(" \xB7 "),size:"sm"}],runs:v.slice(0,3),runsLabel:a("recentRuns",{count:3}),emptyRunsLabel:a("noRunRecord"),onOpenRuns:()=>d("runs"),onOpenSession:s,onCancelRun:n,exec:[{label:a("runMode"),value:R},{label:a("workspace"),value:L},{label:a("category"),value:f}],tech:[{label:a("taskId"),value:t.id},{label:a("origin"),value:g},t.sourceBuiltinId?{label:a("templateId"),value:t.sourceBuiltinId}:null,{label:a("createdAtLabel"),value:t.createdAt?le(t.createdAt):""},{label:a("updatedAtLabel"),value:t.updatedAt?le(t.updatedAt):""}].filter(Boolean)})}return e("div",{className:"dti-detail"},e("div",null,e(H,{className:"dti-btn",type:"button",onClick:i},"\u2190 "+a("back"))),e("div",{className:"dti-detail-head"},e("div",{className:"dti-detail-titlerow"},e("div",{className:"dti-detail-identity"},e(ye,{category:ie(t),size:"lg"}),e("div",{className:"dti-detail-heading"},e("div",{className:"dti-detail-namerow"},e("h2",{className:"dti-detail-title"},t.title||t.id),e(ct,{className:"dti-pill "+(t.state==="dormant"?"dti-pill-warn":t.status==="active"?"dti-pill-ok":t.status==="ended"?"dti-pill-err":"dti-pill-warn")},t.state==="dormant"?a("notAdded"):t.status==="active"?a("enabled"):t.status==="ended"?a("ended"):a("paused"))),t.description?e("div",{className:"dti-detail-sub"},t.description):null)),e("div",{className:"dti-row-gap"},t.state==="dormant"?e(he,{label:a("addTemplate"),primary:!0,busyLabel:"\u2026",onClick:async()=>{await Y("/task/from-template",{templateId:t.sourceBuiltinId||t.id,title:t.title,description:t.description,instruction:t.instruction,category:t.category,...Vt(t)?{timing:Vt(t)}:{}}),i&&i(),n&&n()}}):null,t.state!=="dormant"&&e(he,{label:a("runNow"),primary:!0,busyLabel:a("running"),onClick:async()=>{await Y("/task/action",{id:t.id,action:"run"}),n&&n()}}),t.state!=="dormant"&&e(he,{label:t.status==="active"?a("pause"):a("resume"),onClick:async()=>{await Y("/task/action",{id:t.id,action:t.status==="active"?"pause":"resume"}),n&&n()}}),t.state!=="dormant"&&t.origin==="builtin"?e(he,{label:a("copyMine"),onClick:async()=>{await Y("/task/copy",{id:t.id}),i&&i(),n&&n()}}):null,t.state!=="dormant"&&t.origin==="builtin"?e(he,{label:a("hibernate"),onClick:async()=>{await Y("/task/hibernate",{id:t.id}),i&&i(),n&&n()}}):null,t.state==="dormant"||t.origin==="builtin"?null:e(he,{label:a("delete"),busyLabel:a("deleting"),onClick:async()=>{typeof window<"u"&&!window.confirm(a("deleteConfirm",{title:t.title||t.id}))||(await Y("/task/action",{id:t.id,action:"delete"}),i&&i(),n&&n())}}))),e("div",{className:"dti-card-meta"},ft(t))),e(Rt,{id:"dti-task-panes",value:o,options:T,label:a("overview"),disabled:!1,className:"dti-segmented",onChange:d}),x)}function Jt({task:t,onSaved:i}){const n=(t.origin||(t.builtin?"builtin":"custom"))==="builtin",s=U[V()].categories||{},o=t.effectiveLimits||{},[d,l]=c.useState(t.title||""),[w,u]=c.useState(t.description||""),[p,T]=c.useState(String(t.instruction||"")),[x,v]=c.useState(t.category||"daily"),[f,g]=c.useState(t.kind==="weekly"||t.category==="weekly"?"weekly":t.kind==="monthly"||t.category==="monthly"?"monthly":"daily"),[N,R]=c.useState(t.time||"08:00"),[z,O]=c.useState(t.timeZone||"Asia/Shanghai"),[A,L]=c.useState(t.workspace||""),[P,I]=c.useState(t.workspaceTitle||""),[q,D]=c.useState(t.mode||"dsh-dti-intel"),m=J("/workspaces",0),S=J("/modes",0),F=c.useRef(!1),E=c.useRef(!1);c.useEffect(()=>{if(t.state!=="dormant"||F.current)return;const h=m.data;if(!h||(F.current=!0,A))return;const B=typeof h.defaultWorkspace=="string"?h.defaultWorkspace:"";if(!B)return;const de=(Array.isArray(h.workspaces)?h.workspaces:[]).find(De=>String(De.id)===B);L(B),I(de?String(de.title||de.path||B):B)},[t.state,m.data,A]);const[G,Q]=c.useState(Array.isArray(t.weekdays)&&t.weekdays.length>0?t.weekdays:[1]),[b,M]=c.useState(t.dayOfMonth==="last"?"last":Number(t.dayOfMonth)>=1&&Number(t.dayOfMonth)<=31?Number(t.dayOfMonth):1),[k,_]=c.useState(()=>({inApp:t.notifications?.inApp!==!1,onFailure:t.notifications?.onFailure!==!1,onSuccess:t.notifications?.onSuccess!==!1,feishu:t.notifications?.feishu!==!1})),[j,Z]=c.useState(""),[X,ae]=c.useState(""),[vt,fe]=c.useState(""),ge=async()=>{ae("testing"),fe("");try{await Y("/feishu/test",{taskId:t.id,dryRun:!1}),ae("ok")}catch(h){ae("fail"),fe(h?.message||String(h))}},We=async h=>{const B={...k,[h]:!k[h]};_(B),Z("");try{await Y("/task/notifications",{id:t.id,notifications:B})}catch(K){_(k),Z(K?.message||String(K))}},[Me,yt]=c.useState(o.runTimeoutMinutes??60),[Ge,Ue]=c.useState(o.idleTimeoutMinutes??5),[Ze,Xt]=c.useState(o.maxSteps??300),[xe,wt]=c.useState(o.maxToolCalls??1200),[ne,se]=c.useState(""),[be,ve]=c.useState({}),[y,W]=c.useState(""),$=c.useRef(null),te=c.useRef(!1),Re=c.useRef(!1),Ce=c.useRef(null),Ve=c.useRef(!1),Ae=c.useRef({});Ae.current={title:d,description:w,prompt:p,category:x,freq:f,time:N,timeZone:z,workspace:A,workspaceTitle:P,mode:q,weekdays:G,dayOfMonth:b,runTimeout:Me,idleTimeout:Ge,maxSteps:Ze,maxToolCalls:xe};const si=(h=Ae.current)=>{const{freq:B,time:K,timeZone:de,weekdays:De,dayOfMonth:ze}=h,pe=K.length===5?K+":00":K;if(B==="once"){const[$e,ki]=K.split(":"),re=new Date;re.setHours(Number($e)||9,Number(ki)||0,0,0),re.getTime()<=Date.now()&&re.setDate(re.getDate()+1);const Qe=Ni=>String(Ni).padStart(2,"0");return{kind:"at",at:{date:re.getFullYear()+"-"+Qe(re.getMonth()+1)+"-"+Qe(re.getDate()),time:Qe(re.getHours())+":"+Qe(re.getMinutes())+":00",time_zone:de}}}const Ee=de||"Asia/Shanghai";if(B==="weekly")return{kind:"weekly",weekly:{time:pe,time_zone:Ee,weekdays:De}};if(B==="monthly"){const $e=ze==="last"?"last":Math.min(31,Math.max(1,Number(ze)||1));return{kind:"cron",cron:{expression:pe.split(":")[1]+" "+pe.split(":")[0]+" "+($e==="last"?"28":$e)+" * *",time_zone:Ee}}}return{kind:"daily",daily:{time:pe,time_zone:Ee}}},ea=t.state==="dormant"&&E.current===!1,oi=()=>{const h=Ae.current;return{id:t.id,title:h.title.trim(),prompt:h.prompt.trim(),description:h.description.trim(),kind:h.freq,category:h.category,timeZone:h.timeZone,workspace:ea?String(t.workspace||""):h.workspace,workspaceTitle:ea?String(t.workspaceTitle||""):h.workspaceTitle,mode:h.mode,timing:si(h),...h.freq==="monthly"?{dayOfMonth:h.dayOfMonth}:{},limits:{runTimeoutMinutes:Number(h.runTimeout),idleTimeoutMinutes:Number(h.idleTimeout),maxSteps:Number(h.maxSteps),maxToolCalls:Number(h.maxToolCalls)},...t.updatedAt?{expectedUpdatedAt:t.updatedAt}:{}}},kt={};d.trim().length===0&&(kt.title=a("titleRequired")),p.trim().length===0&&(kt.instruction=a("instructionRequired"));const ue=h=>be[h]===!0?kt[h]:void 0,ta=h=>ve(B=>B[h]===!0?B:{...B,[h]:!0}),di=()=>Ae.current.title.trim().length>0&&Ae.current.prompt.trim().length>0,Ye=async()=>{if($.current!==null&&(clearTimeout($.current),$.current=null),!di()){ve({title:!0,instruction:!0}),se("invalid");return}const h=oi(),B=JSON.stringify(h);if(Ce.current!==null&&Ce.current===B){se("error");return}if(te.current){Re.current=!0;return}te.current=!0,se("saving"),W("");try{await Y("/task/save",h),Ce.current=null,Ve.current=!1,se("saved"),i&&i()}catch(K){Ce.current=B,se("error"),W(K&&K.message?String(K.message):String(K||""))}finally{te.current=!1,Re.current&&(Re.current=!1,Ye())}},Ke=c.useRef(Ye);Ke.current=Ye;const li=()=>{Ce.current=null,Ye()},oe=()=>{Ve.current=!0,se(h=>h==="saving"?h:"pending"),$.current&&clearTimeout($.current),$.current=setTimeout(()=>{Ke.current()},600)};c.useEffect(()=>()=>{Ve.current&&Ke.current()},[]),c.useEffect(()=>{if(typeof document>"u")return;const h=()=>{document.visibilityState==="hidden"&&Ve.current&&Ke.current()};return document.addEventListener("visibilitychange",h),()=>document.removeEventListener("visibilitychange",h)},[]);const ci=()=>{const B=[[a("runTimeout"),Me,yt,5,120],[a("idleTimeout"),Ge,Ue,1,30],[a("maxSteps"),Ze,Xt,100,2e3],[a("maxToolCalls"),xe,wt,100,5e3]].map(([K,de,De,ze,pe])=>e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},K,e("span",{className:"dti-count"},ze+"\u2013"+pe)),e("input",{className:"dti-input",type:"number",value:de,min:ze,max:pe,onChange:Ee=>{De(Ee.target.value),oe()}})));return e("details",{className:"dti-advanced"},e("summary",{className:"dti-field-label"},a("advanced")),e("div",{className:"dti-limit-grid"},B))},ui=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("taskTitle"),e("span",{className:"dti-count"},String(d.length)+"/120")),e("input",{className:"dti-input",value:d,maxLength:120,"aria-invalid":ue("title")?"true":void 0,onChange:h=>{l(h.target.value),oe()},onBlur:()=>ta("title")}),ue("title")?e("span",{className:"dti-field-error",role:"alert"},ue("title")):null,n?e("span",{className:"dti-field-note"},a("builtinNote")):null),pi=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("categoryField")),n?e("select",{className:"dti-select dti-select-block",value:x,disabled:!0},e("option",{value:x},s[x]||x)):e("select",{className:"dti-select dti-select-block",value:x,onChange:h=>{v(h.target.value),oe()}},Object.keys(s).map(h=>e("option",{key:h,value:h},s[h])))),hi=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("taskDescription"),e("span",{className:"dti-count"},String(w.length)+"/500")),e("textarea",{className:"dti-textarea dti-textarea-sm",rows:1,value:w,placeholder:a("descriptionPlaceholder"),maxLength:500,onChange:h=>{u(h.target.value),oe()}})),mi=e("div",{className:"dti-field dti-field-grow"},e("span",{className:"dti-field-label"},a("taskPrompt")),e("div",{className:"dti-promptbox","data-invalid":ue("instruction")?"true":void 0},e(Da,{className:"dti-prompt-editor",value:p,placeholder:a("instructionPlaceholder"),ariaLabel:a("taskPrompt"),invalid:ue("instruction")?!0:void 0,onChange:h=>{T(h),oe()},onBlur:()=>ta("instruction")})),ue("instruction")?e("span",{className:"dti-field-error",role:"alert"},ue("instruction")):null),fi=m.data&&Array.isArray(m.data.workspaces)?m.data.workspaces:[],gi=m.data&&typeof m.data.defaultWorkspace=="string"?m.data.defaultWorkspace:"",xi=h=>{const B=h.title||h.path||String(h.id);return String(h.id)===gi?B+"\uFF08"+a("defaultTag")+"\uFF09":B},Je=fi.slice();A&&!Je.some(h=>String(h.id)===String(A))&&Je.push({id:A,title:P||A,path:""});const Nt=(S.data&&Array.isArray(S.data.modes)?S.data.modes:[]).slice();!Nt.some(h=>String(h.id)===String(q))&&q&&Nt.push({id:q,title:q});const bi=e("div",{className:"dti-field-row"},e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("workspace")),e("select",{className:"dti-select dti-select-block",value:A,onChange:h=>{const B=Je.find(K=>String(K.id)===h.target.value);E.current=!0,L(h.target.value),I(B?.title||""),oe()}},e("option",{value:""},a("followDefault")),Je.map(h=>e("option",{key:String(h.id),value:String(h.id)},xi(h))))),e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("mode")),e("select",{className:"dti-select dti-select-block",value:q,onChange:h=>{D(h.target.value),oe()}},Nt.map(h=>e("option",{key:String(h.id),value:String(h.id)},mt(h.id,h.title)))))),vi=h=>{h.freq!==void 0&&g(h.freq),h.time!==void 0&&R(h.time),h.timeZone!==void 0&&O(h.timeZone),h.weekdays!==void 0&&Q(h.weekdays),h.dayOfMonth!==void 0&&M(h.dayOfMonth),oe()},yi=e("div",{className:"dti-form-card"},e("div",{className:"dti-field"},e("span",{className:"dti-field-label"},a("trigger")),e(Wt,{freq:f,time:N,timeZone:z,weekdays:G,dayOfMonth:b,patch:vi}))),wi=[["inApp",a("notifyInApp")],["onFailure",a("notifyOnFailure")],["onSuccess",a("notifyOnSuccess")],["feishu",a("notifyFeishu")]].map(([h,B])=>e("div",{key:h,className:"dti-notify-row"},e("span",{className:"dti-notify-label"},B),e(Ct,{checked:k[h]===!0,onChange:()=>We(h),label:B})));return e("div",{className:"dti-form"},e("div",{className:"dti-form-grid"},e("div",{className:"dti-form-headrow"},ui,pi),e("div",{className:"dti-form-span"},hi),e("div",{className:"dti-form-split"},mi,e("div",{className:"dti-form-side"},bi,yi)),e("div",{className:"dti-form-span"},ci())),e("div",{className:"dti-form-section"},e("div",{className:"dti-section-label"},a("notifySection")),wi,k.feishu?e("div",{className:"dti-form-note"},a("notifyFeishuHint")):null,e("div",{className:"dti-form-actions"},e(H,{className:"dti-btn dti-btn-sm",type:"button",disabled:X==="testing",onClick:ge},a(X==="testing"?"testing":"testFeishu")),X==="ok"?e("span",{className:"dti-form-ok"},a("feishuOk")):null,X==="fail"?e("span",{className:"dti-action-error"},vt):null),j?e("span",{className:"dti-action-error"},j):null),e("div",{className:"dti-form-foot"},e("span",{className:"dti-card-meta"},a("autosaveHint")),ne==="pending"?e("span",{className:"dti-card-meta"},a("autosavePending")):null,ne==="saving"?e("span",{className:"dti-card-meta"},a("autosaving")):null,ne==="saved"?e("span",{className:"dti-form-ok"},a("autosaveSaved")):null,ne==="invalid"?e("span",{className:"dti-action-error"},a("autosaveInvalid")):null,ne==="error"?e("span",{className:"dti-action-error",role:"alert",title:y},y?a("autosaveFailed")+"\uFF1A"+y:a("autosaveFailed")):null,ne==="error"?e(H,{type:"button",className:"dti-btn dti-btn-sm",onClick:li},a("autosaveRetry")):null))}function Ya({task:t,onCancel:i,onOpen:r}){const[n,s]=c.useState(!1),[o,d]=c.useState(""),l=String(t.lastDelivery&&t.lastDelivery.targetSessionId||""),w=String(t.lastDelivery&&t.lastDelivery.deliveredAt||""),u=[w?a("runningSince")+" "+at(w):"",o||""].filter(Boolean).join(" \xB7 "),p=async v=>{if(v&&v.stopPropagation(),!(typeof window<"u"&&!window.confirm(a("cancelConfirm")))){s(!0),d("");try{await Y("/run/cancel",{sessionId:l}),i&&i()}catch(f){d(f&&f.message?f.message:a("cancelFailed"))}finally{s(!1)}}},T=typeof r=="function"?r:null,x=t.title||t.id;return e("div",{className:"dti-running-row"},e("span",{className:"dti-running-live"},e("span",{className:"dti-live-dot","aria-hidden":"true"}),a("runningNow")),T?e("button",{type:"button",className:"dti-running-title",onClick:()=>{T()}},x):e("span",{className:"dti-running-title dti-running-title-static"},x),u?e("span",{className:"dti-running-meta"},u):null,e("div",{className:"dti-running-actions"},e(H,{className:"dti-btn dti-btn-sm dti-btn-danger",type:"button",disabled:n||l.length===0,onClick:p},n?"\u2026":a("runCancel")),T?e(H,{className:"dti-btn dti-btn-sm",type:"button",onClick:v=>{v&&v.stopPropagation(),T()}},a("detail")):null))}function Ka({tasks:t,onOpen:i,onRefresh:r}){const n=(Array.isArray(t)?t:[]).filter(s=>s&&s.running);return n.length===0?null:e("div",{className:"dti-running-panel"},e("div",{className:"dti-running-list"},n.map(s=>e(Ya,{key:s.id,task:s,onCancel:()=>{r&&r()},onOpen:typeof i=="function"?()=>i(s):void 0}))))}function Ja({version:t,onOpen:i}){const[r,n]=c.useState(0);c.useEffect(()=>{const d=setInterval(()=>{typeof document<"u"&&document.visibilityState==="hidden"||n(l=>l+1)},5e3);return()=>clearInterval(d)},[]);const s=J("/tasks",Number(t||0)+r),o=Array.isArray(s.data&&s.data.tasks)?s.data.tasks:[];return e(Ka,{tasks:o,onOpen:i,onRefresh:()=>n(d=>d+1)})}function $t({version:t,onRefresh:i,onOpenSession:r,openTaskRequest:n}){const s=J("/tasks",t),[o,d]=c.useState(null),[l,w]=c.useState("all"),[u,p]=c.useState(""),[T,x]=c.useState("recent"),[v,f]=c.useState(()=>new Set),[g,N]=c.useState(""),R=20,[z,O]=c.useState(R),A=D=>f(m=>{const S=new Set(m);return S.has(D)?S.delete(D):S.add(D),S}),L=async D=>{const m=D.status==="active"?"pause":"resume";await Y("/task/action",{id:D.id,action:m}),i&&i()};c.useEffect(()=>{O(R)},[l,u,T]);const P=c.useRef(0);if(c.useEffect(()=>{const D=n,m=Number(D&&D.at||0);if(!D||!m||P.current===m)return;const F=(Array.isArray(s.data?.tasks)?s.data.tasks:[]).find(E=>String(E.id)===String(D.id));F&&(P.current=m,d(F))},[n,s.data]),o){const m=(Array.isArray(s.data?.tasks)?s.data.tasks:[]).find(S=>String(S.id)===String(o.id));return e(Kt,{task:m||o,version:t,onBack:()=>d(null),onChanged:i,onOpenSession:r})}const I=U[V()].categories||{},q=[e(ut,{state:s,onRetry:()=>location.reload(),skeleton:e(Ma)},D=>{if(D&&D.unavailable)return e(Be,{title:a("scheduleUnavailable")});const m=Array.isArray(D.tasks)?D.tasks:[],S=[];if(m.length===0)return S.push(e("div",{className:"dti-empty"},e("div",{className:"dti-empty-icon"},"\u2630"),e("div",{className:"dti-empty-title"},a("tasksEmpty")),e("div",{className:"dti-empty-hint"},a("tasksHint")),e("div",{className:"dti-empty-actions"},e("span",{className:"dti-card-meta"},a("tasksFromTemplateOnly"))))),e("div",{className:"dti-page-body"},S);const F={all:m.length};for(const k of m){const _=k.category||"daily";F[_]=(F[_]||0)+1}const E=["all",...Object.keys(I)],G=String(u||"").trim().toLowerCase(),b=[...m.filter(k=>l!=="all"&&(k.category||"daily")!==l?!1:G?[k.title,k.description,k.instruction].some(_=>String(_||"").toLowerCase().includes(G)):!0)];T==="title"?b.sort((k,_)=>String(k.title||"").localeCompare(String(_.title||""),"zh-Hans-CN")):T==="status"?b.sort((k,_)=>String(k.status||"").localeCompare(String(_.status||""))):b.sort((k,_)=>String(_.lastDelivery?.deliveredAt||"").localeCompare(String(k.lastDelivery?.deliveredAt||"")));const M=b;if(v.size>0){const k=async _=>{const j=[...v],Z=[];for(const X of j)try{await Y("/task/action",{id:X,action:_})}catch(ae){Z.push(String(ae?.message||ae))}if(Z.length>0){N(a("bulkFailed",{count:Z.length,total:j.length,reason:Z[0]})),f(new Set(j.slice(0,0))),i&&i();return}N(""),f(new Set),i&&i()};S.push(e("div",{className:"dti-bulk-bar"},e("span",{className:"dti-card-meta"},a("pickedCount",{count:v.size})),e(H,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>k("pause")},a("pause")),e(H,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>k("resume")},a("resume")),e(H,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>{f(new Set),N("")}},a("clearPicked")))),g&&S.push(e("div",{className:"dti-banner dti-banner-err"},e("span",{className:"dti-banner-text"},g)))}if(S.push(e("div",{className:"dti-task-filters"},e("div",{className:"dti-filter-row"},e("span",{className:"dti-card-meta"},a("sortBy")),[["recent",a("sortRecent")],["title",a("sortTitle")],["status",a("sortStatus")]].map(([k,_])=>e("button",{key:k,type:"button",className:"dti-filter"+(T===k?" dti-filter-on":""),onClick:()=>x(k)},_))),e("div",{className:"dti-type-filter-wrap"},e("select",{className:"dti-type-filter",value:l,"aria-label":a("filterLabel"),onChange:k=>w(k.target.value)},E.map(k=>e("option",{key:k,value:k},(k==="all"?a("filterAll"):I[k]||k)+" "+(F[k]||0)))),e(Mt,{className:"dti-type-filter-chev",size:12})),e("label",{className:"dti-search"},e(na,{size:13}),e("input",{type:"search",value:u,placeholder:a("searchPlaceholder"),"aria-label":a("searchPlaceholder"),onChange:k=>p(k.target.value)})))),M.length===0)S.push(e("div",{className:"dti-empty-hint"},a("noMatch"),e(H,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>{w("all"),p("")}},a("clearFilter"))));else{const k=(j,Z)=>e("button",{className:"dti-th"+(T===Z?" dti-th-on":""),type:"button",onClick:()=>x(Z),"aria-label":a("sortBy")+": "+j},j),_=[e("div",{className:"dti-table-head"},e("span",null,""),e("span",null,""),e("span",null,k(a("taskCol"),"title")),e("span",null,a("scheduleCol")),e("span",null,a("nextRunCol")),e("span",null,k(a("status"),"status")))];for(const j of M.slice(0,z))_.push(e(qa,{key:j.id||j.title,task:j,onOpen:d,onToggle:L,picked:v.has(j.id),onPick:()=>A(j.id),onRefresh:i}));S.push(e("div",{className:"dti-table"},_)),M.length>z&&S.push(e(je,{shown:z,total:M.length,hasMore:!0,onMore:()=>O(j=>j+R)}))}return e("div",{className:"dti-page-body"},S)}),e("div",{id:"dti-anchor-templates"},e(ai,{version:t,onRefresh:i,onOpen:d}))];return e("div",{className:"dti-tasks-page"},q)}function $a(t){const i=t.split(`
`);if(!i.some(o=>/^\s*〔.*〕\s*$/.test(o)))return t;const n=[];for(const o of i){const d=o.trim();/^〔.*〕$/.test(d)||/^(关键行|开头|末尾)：$/.test(d)||n.push(d.replace(/^·\s*/,""))}return n.join(`
`).trim()||t}function Qa(t){const i=String(t&&t.code||"");return i==="NO_ARTIFACT"?a("runErrNoArtifact"):i==="NO_TURN_BOUNDARY"?a("runErrNoTurnBoundary"):i==="unknown_after_restart"?a("runErrUnknownRestart"):i==="recovered_after_restart"?a("runErrRecovered",{status:String(t&&t.status||"")}):i==="SKIPPED_OVERLAP"?a("runErrSkippedOverlap"):$a(String(t&&t.message||""))}function Xa({item:t}){const[i,r]=c.useState(!1),n=Qa(t),s=n.length>160||n.includes(`
`);return e("div",{className:"dti-run-error","data-severity":t.severity||"error"},e("span",{className:"dti-run-errordot","aria-hidden":"true"}),e("span",{className:"dti-run-errorbody"},e("span",{className:"dti-run-errorhead"},t.tool?e("span",{className:"dti-run-errortool"},t.tool):null,t.call?e("span",{className:"dti-run-errorcall",title:t.call},t.call):null),e("span",{className:"dti-run-errorline"},e("span",{className:"dti-run-errormessage"+(s&&!i?" dti-clamped":""),onClick:s?()=>r(o=>!o):void 0},n))),t.code?e("code",{className:"dti-run-errorcode",title:t.code},t.code):null)}function gt({run:t,onCancel:i,onOpenSession:r}){const[n,s]=c.useState(!1),[o,d]=c.useState(!1),[l,w]=c.useState(""),u=String(t.status||"").toLowerCase(),p=["success","passed","ok","done"].includes(u)?"succeeded":["error","errored"].includes(u)?"failed":["timeout"].includes(u)?"timed_out":["cancelled"].includes(u)?"canceled":u,T=(U[V()].state||{})[p]||p,x=["running","starting","queued"].includes(p),v=["failed","timed_out","canceled","blocked_requires_user","unknown_after_restart"].includes(p),f=I=>{I&&I.stopPropagation(),s(q=>!q)},g=async()=>{d(!0),w("");try{await Y("/run/cancel",{sessionId:t.sessionId}),i&&i()}catch(I){w(I.message||a("cancelFailed"))}finally{d(!1)}},N=Array.isArray(t.errors)?t.errors.filter(I=>I&&I.message):[],R=Math.max(Number(t.errorCount)||0,N.length),z=N.length>0?N:R>0?[{severity:"error",message:t.message||T,code:""}]:[],O=String(t.trigger||""),A=/手动|manual/i.test(O)?a("triggerManual"):O?a("triggerScheduled"):"",L=R>0?e("button",{type:"button",className:"dti-run-errorbadge","data-tone":v?"error":"warn","aria-expanded":n?"true":"false",title:a(n?"hideErrorDetails":"showErrorDetails"),onClick:f},e("span",{"aria-hidden":"true"},"\u26A0"),a("errors",{count:R}),e("span",{className:"dti-run-errorchev","aria-hidden":"true"},n?"\u25BE":"\u25B8")):null,P=x&&t.sessionId?e(H,{className:"dti-btn dti-btn-sm dti-btn-danger",type:"button",disabled:o,onClick:I=>{I.stopPropagation(),!(typeof window<"u"&&!window.confirm(a("cancelConfirm")))&&g()}},o?"\u2026":a("runCancel")):t.sessionId&&r?e(H,{className:"dti-btn dti-btn-primary dti-btn-sm",type:"button",onClick:I=>{I.stopPropagation(),r(t.sessionId)}},"\u2197 "+a("openSession")):null;return e("div",{className:"dti-card dti-run-row"},e("div",{className:"dti-run-summary"},e("div",{className:"dti-run-main"},e("div",{className:"dti-run-titleline"},e("span",{className:"dti-card-title"},t.title||t.taskId||"\u2014"),e("span",{className:"dti-run-status","data-status":p},e("span",{className:"dti-run-statusdot","aria-hidden":"true"}),T)),e("div",{className:"dti-run-metaline"},e("span",{className:"dti-run-meta"},Dt(t.startedAt)+(A?" \xB7 "+A:"")),e("span",{className:"dti-run-meta"},a("duration")+" "+ka(t.durationMs)),e("span",{className:"dti-run-meta"},a("steps")+" "+(t.steps||0)+" \xB7 "+a("toolCalls")+" "+(t.toolCalls||0)),L)),e("div",{className:"dti-run-headactions"},P)),n&&z.length>0?e("div",{className:"dti-run-errors",role:"region","aria-label":a("errorDetailsLabel")},z.map((I,q)=>e(Xa,{key:String(q),item:I}))):null,l?e("div",{className:"dti-action-error"},l):null)}function Te(t,i){return{status:"ready",items:Array.isArray(t&&t[i])?t[i]:[],total:Number(t&&t.total)||0,hasMore:!!(t&&t.hasMore===!0),nextBefore:t&&typeof t.nextBefore=="string"?t.nextBefore:null,invalidCursor:!!(t&&t.invalidCursor===!0),error:"",code:"",counts:t&&t.counts&&typeof t.counts=="object"?t.counts:null,fromCache:!1}}const xt={status:"loading",items:[],total:0,hasMore:!1,nextBefore:null,invalidCursor:!1,error:"",code:"",counts:null,fromCache:!1};function bt(t,i,r,n){const s=Number(n)||40,o=N=>t+"&limit="+s+(N?"&before="+encodeURIComponent(N):""),d=o(""),[l,w]=c.useState(()=>{const N=ce(d);return N?{...Te(N.data,r),status:"revalidating",fromCache:!0}:xt}),u=c.useRef(""),p=c.useRef(!1),[T,x]=c.useState(!1),v=c.useCallback((N,R)=>{const z=o(N),O=R?null:ce(z);if(!R&&O?w({...Te(O.data,r),status:"revalidating",fromCache:!0}):R||w(xt),O&&!O.fromSnapshot&&i===0&&Date.now()-O.updatedAt<1e3){const A=Te(O.data,r);w({...A,fromCache:!0}),u.current=A.nextBefore||"";return}R&&(p.current=!0,x(!0)),Le(z,N==="").then(A=>{const L=Te(A,r),P=R&&!L.invalidCursor;w(I=>({...L,items:P?I.items.concat(L.items):L.items})),u.current=L.nextBefore||""}).catch(A=>{const L=A&&A.message?A.message:String(A),P=A&&A.code?A.code:"",I=ce(z);w(q=>R&&q.items.length>0?{...q,status:"error",error:L,code:P}:I?{...Te(I.data,r),status:"error",error:L,code:P,fromCache:!0}:{...xt,status:"error",error:L,code:P})}).finally(()=>{R&&(p.current=!1,x(!1))})},[t,r,s,i]);return c.useEffect(()=>{u.current="",v("",!1)},[v,i]),{state:l,loadMore:()=>{!u.current||p.current||v(u.current,!0)},reload:()=>v("",!1),loadingMore:T}}function ei({version:t,heatmap:i,pickedDay:r,onOpenSession:n}){const[s,o]=c.useState("all"),d="/runs?state="+s,{state:l,loadMore:w,reload:u,loadingMore:p}=bt(d,t,"runs",40),T=l.items.some(g=>["running","starting","queued"].includes(String(g.status||"").toLowerCase()));c.useEffect(()=>{if(!T)return;const g=setInterval(()=>u&&u(),5e3);return()=>clearInterval(g)},[T,u]);const x=l.counts||{all:l.total||0,active:0,succeeded:0,failed:0},v=[["all",a("runFilterAll"),x.all],["active",a("runFilterActive"),x.active],["succeeded",a("runFilterSucceeded"),x.succeeded],["failed",a("runFilterFailed"),x.failed]],f=[];if(i&&f.push(i),f.push(e("div",{className:"dti-runs-head"},e("div",{className:"dti-runs-headtext"},e("h2",{className:"dti-runs-title"},a("runsTitle")),e("span",{className:"dti-runs-hint"},a("runsHint"))),e("div",{className:"dti-run-filters",role:"group","aria-label":a("runFilterLabel")},v.map(([g,N,R])=>e("button",{key:g,type:"button",className:"dti-run-filter","aria-pressed":s===g?"true":"false",onClick:()=>o(g)},e("span",{className:"dti-run-filterlabel"},N),R>0?e("span",{className:"dti-run-filtercount"},String(R)):null))))),l.status==="loading")f.push(e(Ra));else if(l.status==="error"&&f.push(e(He,{message:l.error,code:l.code,onRetry:u})),l.items.length===0)l.status!=="error"&&f.push(e(Be,{title:a("noRunRecord"),hint:a("logsHint")}));else{const g=l.items.map((N,R)=>e(gt,{key:String(N.runId||N.sessionId||R),run:N,onCancel:u,onOpenSession:n}));f.push(e("div",{className:"dti-run-flat"},g)),f.push(e(je,{shown:l.items.length,total:l.total,hasMore:l.hasMore,onMore:w,busy:p}))}return e("div",{className:"dti-runs-page"},f)}function ti({open:t,onClose:i,onCreated:r}){const n=U[V()].categories||{},s=J("/workspaces",0),o=J("/modes",0),[d,l]=c.useState(""),[w,u]=c.useState(""),[p,T]=c.useState(""),[x,v]=c.useState("daily"),[f,g]=c.useState("09:00"),[N,R]=c.useState("Asia/Shanghai"),[z,O]=c.useState([1]),[A,L]=c.useState(1),[P,I]=c.useState(""),[q,D]=c.useState(""),m=c.useRef(!1),S=c.useRef(!1),[F,E]=c.useState("dsh-dti-intel"),[G,Q]=c.useState("research"),[b,M]=c.useState({runTimeoutMinutes:60,idleTimeoutMinutes:5,maxSteps:300,maxToolCalls:1200}),[k,_]=c.useState({inApp:!0,onFailure:!0,onSuccess:!0,feishu:!0}),[j,Z]=c.useState(!1),[X,ae]=c.useState(""),[vt,fe]=c.useState({});if(c.useEffect(()=>{t&&(l(a("newTaskDefaultTitle")),u(""),T(""),v("daily"),g("09:00"),R("Asia/Shanghai"),O([1]),L(1),I(""),D(""),m.current=!1,S.current=!1,E("dsh-dti-intel"),Q("research"),M({runTimeoutMinutes:60,idleTimeoutMinutes:5,maxSteps:300,maxToolCalls:1200}),_({inApp:!0,onFailure:!0,onSuccess:!0,feishu:!0}),Z(!1),ae(""),fe({}))},[t]),c.useEffect(()=>{if(!t||m.current)return;const y=s.data;if(!y||(m.current=!0,S.current||P))return;const W=typeof y.defaultWorkspace=="string"?y.defaultWorkspace:"";if(!W)return;const te=(Array.isArray(y.workspaces)?y.workspaces:[]).find(Re=>String(Re.id)===W);I(W),D(te?String(te.title||te.path||W):W)},[t,s.data,P]),!t)return null;const ge={};d.trim().length===0&&(ge.title=a("titleRequired")),p.trim().length===0&&(ge.instruction=a("instructionRequired"));const We=y=>vt[y]===!0?ge[y]:void 0,Me=y=>fe(W=>W[y]===!0?W:{...W,[y]:!0}),yt=async()=>{if(Object.keys(ge).length>0){fe({title:!0,instruction:!0});return}Z(!0),ae("");try{const y=await Y("/task/create",{title:d.trim(),description:w.trim(),instruction:p.trim(),category:G,mode:F,workspace:S.current?P:"",workspaceTitle:S.current?q:"",limits:b,trigger:{cadence:x,time:f,timeZone:N,...x==="weekly"?{weekdays:z}:{},...x==="monthly"?{dayOfMonth:A}:{}},notifications:k});r&&r(y.task||y.result||null)}catch(y){ae(y.message||a("createFailed"))}finally{Z(!1)}},Ge=y=>{y.freq!==void 0&&v(y.freq),y.time!==void 0&&g(y.time),y.timeZone!==void 0&&R(y.timeZone),y.weekdays!==void 0&&O(y.weekdays),y.dayOfMonth!==void 0&&L(y.dayOfMonth)},Ue=s.data&&Array.isArray(s.data.workspaces)?s.data.workspaces:[],Ze=s.data&&typeof s.data.defaultWorkspace=="string"?s.data.defaultWorkspace:"",xe=(o.data&&Array.isArray(o.data.modes)?o.data.modes:[]).slice();F&&!xe.some(y=>String(y.id)===String(F))&&xe.push({id:F,title:F});const wt=y=>{const W=y.title||y.path||String(y.id);return String(y.id)===Ze?W+"\uFF08"+a("defaultTag")+"\uFF09":W},ne=(y,W,$)=>e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},y,$?e("span",{className:"dti-count"},$):null),W),se=[["runTimeoutMinutes",a("runTimeout")],["idleTimeoutMinutes",a("idleTimeout")],["maxSteps",a("maxSteps")],["maxToolCalls",a("maxToolCalls")]].map(([y,W])=>e("label",{key:y,className:"dti-field"},e("span",{className:"dti-field-label"},W),e("input",{className:"dti-input",type:"number",value:b[y],onChange:$=>M(te=>({...te,[y]:Number($.target.value)}))}))),be=We("title"),ve=We("instruction");return e("div",{className:"dti-modal-backdrop",onMouseDown:y=>{!j&&y.target===y.currentTarget&&i()}},e("div",{className:"dti-modal dti-modal-new",role:"dialog","aria-modal":"true","aria-label":a("newTaskTitle")},e("div",{className:"dti-modal-head"},e("h2",{className:"dti-detail-title"},a("newTaskTitle")),e(H,{className:"dti-btn dti-btn-sm",type:"button",onClick:i,"aria-label":a("cancel")},"\xD7")),e("div",{className:"dti-modal-headline","data-invalid":be?"true":void 0},e(ye,{category:G,size:"lg"}),e("input",{className:"dti-input dti-modal-title",value:d,maxLength:120,placeholder:a("titlePlaceholder"),"aria-label":a("taskTitle"),"aria-invalid":be?"true":void 0,onChange:y=>l(y.target.value),onBlur:()=>Me("title")})),be?e("span",{className:"dti-field-error",role:"alert"},be):null,ne(a("descriptionField"),e("input",{className:"dti-input",value:w,maxLength:500,placeholder:a("descriptionPlaceholder"),onChange:y=>u(y.target.value)}),String(w.length)+"/500"),e("div",{className:"dti-modal-section"},e("span",{className:"dti-field-label"},a("trigger")),e(Wt,{freq:x,time:f,timeZone:N,weekdays:z,dayOfMonth:A,patch:Ge,disabled:j})),e("div",{className:"dti-modal-section"},e("span",{className:"dti-field-label"},a("instructionField")),e("textarea",{className:"dti-textarea",rows:8,value:p,placeholder:a("instructionPlaceholder"),"aria-invalid":ve?"true":void 0,onChange:y=>T(y.target.value),onBlur:()=>Me("instruction")}),e("div",{className:"dti-prompt-toolbar"},e("span",null,a("workspace")),e("select",{className:"dti-select",value:P,onChange:y=>{const W=Ue.find($=>String($.id)===y.target.value);S.current=!0,I(y.target.value),D(W?String(W.title||W.path||""):"")}},e("option",{value:""},a("followDefault")),Ue.map(y=>e("option",{key:String(y.id),value:String(y.id)},wt(y)))),e("span",null,a("categoryField")),e("select",{className:"dti-select",value:G,onChange:y=>Q(y.target.value)},Object.keys(n).map(y=>e("option",{key:y,value:y},n[y]))),e("span",null,a("mode")),e("select",{className:"dti-select",value:F,onChange:y=>E(y.target.value)},xe.map(y=>e("option",{key:String(y.id),value:String(y.id)},mt(y.id,y.title))))),ve?e("span",{className:"dti-field-error",role:"alert"},ve):null),e("details",{className:"dti-advanced"},e("summary",{className:"dti-field-label"},a("advanced")),e("div",{className:"dti-limit-grid"},se),e("p",{className:"dti-empty-hint"},a("tasksHint"))),e("div",{className:"dti-modal-section"},e("span",{className:"dti-field-label"},a("notifySection")),[["inApp",a("notifyInApp")],["onFailure",a("notifyOnFailure")],["onSuccess",a("notifyOnSuccess")],["feishu",a("notifyFeishu")]].map(([y,W])=>e("div",{key:y,className:"dti-notify-row"},e("span",{className:"dti-notify-label"},W),e(Ct,{checked:k[y]===!0,onChange:$=>_(te=>({...te,[y]:$})),label:W}))),e("p",{className:"dti-empty-hint"},a("notifyHint"))),X?e("div",{className:"dti-action-error",role:"alert"},X):null,e("div",{className:"dti-modal-actions"},e(H,{className:"dti-btn",type:"button",onClick:i,disabled:j},a("cancel")),e(H,{className:"dti-btn dti-btn-primary",type:"button",onClick:yt,disabled:j},a(j?"creating":"create")))))}function ai({version:t,onRefresh:i,onOpen:r}){const n=J("/templates",t);if(n.status==="error"&&!n.data)return null;const s=n.data&&Array.isArray(n.data.templates)?n.data.templates:[];return e("div",{className:"dti-tpl-section"},e("div",{className:"dti-section-label"},a("sectionTemplates")),s.length===0?e("div",{className:"dti-empty-hint"},n.data?.total>0?a("allTemplatesAdded"):a("noTemplatesHint")):e("div",{className:"dti-tpl-grid"},s.map(o=>e("div",{key:o.id,className:"dti-tpl-card"},e("button",{className:"dti-tpl-main",type:"button",onClick:()=>r&&r(o),"aria-label":o.title},e("div",{className:"dti-tpl-head"},e(ye,{category:ie(o),size:"sm"}),e("span",{className:"dti-tpl-title"},o.title),e("span",{className:"dti-cat dti-cat-"+ie(o)},(U[V()].categories||{})[ie(o)]||ie(o))),e("div",{className:"dti-tpl-summary"},o.description||"\u2014")),e("div",{className:"dti-tpl-foot"},e("span",{className:"dti-card-meta"},[o.origin==="builtin"?a("builtin"):a("manual"),ft(o)].filter(Boolean).join(" \xB7 ")),e(H,{className:"dti-btn dti-btn-primary dti-btn-sm",type:"button",onClick:()=>r&&r(o)},"+ "+a("addTemplate")))))))}function Qt(t){pa();const i=t&&typeof t.openSession=="function"?t.openSession:null,[r,n]=c.useState("board"),[s,o]=c.useState(0),[d,l]=c.useState(""),[w,u]=c.useState(""),[p,T]=c.useState(!1),[x,v]=c.useState(null),f=M=>{const k=String(M&&M.id||"");k&&(v({id:k,at:Date.now()}),n("tasks"))},g=[{value:"board",label:a("viewBoard")},{value:"tasks",label:a("viewTasks")},{value:"runs",label:a("viewRuns")}],[N,R]=ht("dti.rail.collapsed",!1),[z,O]=c.useState("0"),A=J("/reports?days="+(z||"0")+"&limit=20",s),L=c.useRef(0);L.current||(L.current=Se());const P=c.useRef(!1);c.useEffect(()=>{const M=Se(),k=st||ot;typeof window<"u"&&(window.__DTI_LAST_TIMING__={clickToMountMs:Math.max(0,M-k),mountToBoardMs:null,at:new Date().toISOString()})},[]),c.useEffect(()=>{if(P.current||!A.data)return;P.current=!0;const M=Se(),k=typeof window<"u"&&window.__DTI_LAST_TIMING__?window.__DTI_LAST_TIMING__:{};typeof window<"u"&&(window.__DTI_LAST_TIMING__={clickToMountMs:typeof k.clickToMountMs=="number"?k.clickToMountMs:Math.max(0,L.current-(st||ot)),mountToBoardMs:Math.max(0,M-L.current),at:new Date().toISOString()})},[A.data]);const I=()=>e("div",{id:"dti-anchor-heatmap",className:"dti-heat-full"},e(_a,{version:s})),q=r==="board"&&!d&&!A.data&&(A.status==="loading"||A.status==="revalidating");let D;r==="board"?D=d?e(Fa,{date:d,onBack:()=>l("")}):q?e(Ta,{railOpen:!N}):e(Ha,{version:s,days:z,onOpenReport:l,onGotoTasks:()=>n("tasks")}):r==="tasks"?D=e($t,{version:s,onRefresh:()=>o(M=>M+1),onOpenSession:i,openTaskRequest:x}):D=e(ei,{version:s,heatmap:I(),pickedDay:w,onOpenSession:i});const m=r==="board"&&!d,S=m?e(Pa,{version:s,days:z,onGotoTasks:()=>n("tasks")}):null,F=m?e("div",{className:"dti-filter-row dti-board-filter"},e("button",{type:"button",className:"dti-filter"+(z==="7"?" dti-filter-on":""),onClick:()=>O("7")},a("days7")),e("button",{type:"button",className:"dti-filter"+(z==="30"?" dti-filter-on":""),onClick:()=>O("30")},a("days30")),e("button",{type:"button",className:"dti-filter"+(z==="0"?" dti-filter-on":""),onClick:()=>O("0")},a("daysAll")),e(H,{type:"button",className:"dti-btn dti-btn-sm dti-force-refresh",onClick:xa},a("forceRefresh")),e(H,{type:"button",className:"dti-btn dti-btn-sm dti-rail-switch","aria-expanded":N?"false":"true","aria-controls":"dti-board-rail",onClick:()=>R(!N)},N?e(aa,{size:13}):e(ia,{size:13}),e("span",null,a(N?"showRail":"hideRail")))):null,E=m?e("div",{className:"dti-board-head"},F,S):null,G=m?e("div",{className:"dti-split","data-rail":N?"closed":"open"},e("div",{className:"dti-split-main"},D),e("div",{className:"dti-split-rail",id:"dti-board-rail",hidden:N},e(La,{version:s,days:z,onGotoTasks:()=>n("tasks"),onGotoRuns:()=>n("runs"),openSession:i}))):D,Q=q?D:G,b=()=>T(!0);return e("div",{className:"dti-page dti-root"+(d?" dti-page-narrow":"")},e("div",{className:"dti-page-head"},e("div",{className:"dti-page-titles"},e("h1",{className:"dti-page-title"},a("title")),e("div",{className:"dti-page-sub"},a("subtitle"))),e("div",{className:"dti-page-nav"},e(Rt,{id:"dti-page-tabs",value:r,options:g,label:a("title"),disabled:!1,className:"dti-segmented",onChange:M=>{It(),n(M),l(""),u(""),v(null)}})),e("div",{className:"dti-page-actions"},e(H,{className:"dti-btn dti-btn-primary dti-btn-native",type:"button",onClick:b},"+ "+a("newTask")))),e("div",{className:"dti-page-scroll"},e("div",{className:"dti-page-inner"},e(ya,{version:s,onRetry:()=>o(M=>M+1)}),e("div",{className:"dti-live-strip"},e(Ja,{version:s,onOpen:f})),q?null:E,Q)),e(ti,{open:p,onClose:()=>T(!1),onCreated:()=>{T(!1),n("tasks"),o(M=>M+1)}}))}const ii="dti.page";function ri(t){const i=()=>{try{t.locale.register(ii,{zh:U.zh,en:U.en})}catch{}},r=n=>{const s=String(n?.active||"");Ie=s==="zh"||s==="en"?s:null};try{i(),r(t.locale.getSnapshot()),t.on("locale/change",r)}catch{}}function ni(t){ri(t),t.slots.inject("sidebar.panellist",()=>t.slots.register({name:"sidebar.panellist",id:Xe,order:30,label:()=>a("panel")},Et)),t.slots.inject("main",()=>t.slots.register({name:"main",key:Xe,inject:()=>({openSession:i=>{try{const r=t.get?.("uiWorkspace");if(r&&typeof r.openSession=="function")return r.openSession(String(i)),!0}catch{}return!1}})},Qt));try{typeof requestIdleCallback=="function"?requestIdleCallback(Pe,{timeout:4e3}):typeof setTimeout=="function"&&setTimeout(Pe,2e3)}catch{try{typeof setTimeout=="function"&&setTimeout(Pe,2e3)}catch{}}}return ee.name="dti-daily-page",ee.apply=ni,ee.inject=["slots","locale"],ee.DtiDailyPage=Qt,ee.TaskDetail=Kt,ee.TasksView=$t,ee.TaskConfigForm=Jt,ee.DtiPanelIcon=Et,ee.PANEL_ID=Xe,ee.PAGE_ROUTE=Fe,ee.__lazyTest__={readSnapshot:lt,writeSnapshot:_t,snapshotKey:Oe,SNAPSHOT_KEY:rt,SNAPSHOT_VERSION:it,SNAPSHOT_TTL_MS:Ft,SNAPSHOT_MAX_BYTES:nt,clearPageCache:Ot,getPageCache:ce,startWarm:Pe,markTabClick:It},Tt.exports}});})();
