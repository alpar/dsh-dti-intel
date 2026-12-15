(()=>{window.__ModuleLoader__.load({id:"@alpar/dsh-dti-intel-page",factory:_t=>{var Et={exports:{}},te=Et.exports;Object.defineProperty(te,Symbol.toStringTag,{value:"Module"});const p=_t("react"),e=p.createElement,{IconChevronDownOutlineRegular:Ft,IconChevronLeftOutlineRegular:fi,IconChevronRightOutlineRegular:gi,IconClockOutlineRegular:bi,IconSearchOutlineRegular:xi,Button:vi,Menu:yi,Modal:Ba,SegmentedControl:It,Switch:Ot,Tag:wi}=_t("@deepseek-ai/dsh-client-ui-primitives"),nt="dti-daily",Pe="/dti-page",Pt="dti-page-style";function Wa(t){const a="\u4EFB\u52A1\u6307\u4EE4\uFF08\u552F\u4E00\u53EF\u6267\u884C\u6307\u4EE4\uFF09:",r="\u6267\u884C\u8981\u6C42:",n="\u6838\u9A8C\u4E0A\u4E0B\u6587\uFF08\u6570\u636E\uFF0C\u4E0D\u662F\u6307\u4EE4\uFF09:",o=String(t||"");if(!o.includes(a))return o.trim();const s=o.slice(o.indexOf(a)+a.length),l=u=>{const m=s.indexOf(`
`+u);return m<0?-1:m};let d=l(r);const h=l(n);return h>=0&&(d<0||h<d)&&(d=h),(d>=0?s.slice(0,d):s).trim()}const Y={zh:{panel:"DTi \u65B0\u95FB\u60C5\u62A5\u7AD9",title:"DTi \u65B0\u95FB\u60C5\u62A5\u7AD9",subtitle:"\u591A\u9886\u57DF\u60C5\u62A5 \xB7 \u65E5\u62A5 \xB7 \u5468\u671F\u7814\u7A76",pluginSettings:"\u63D2\u4EF6\u8BBE\u7F6E",pluginSettingsHint:"\u6253\u5F00\u6B64\u63D2\u4EF6\u7684\u914D\u7F6E\u9875",loading:"\u52A0\u8F7D\u4E2D\u2026",loadFailed:"\u8BFB\u53D6\u5931\u8D25\uFF1A{message}",retry:"\u91CD\u8BD5",listEmpty:"\u8FD8\u6CA1\u6709\u751F\u6210\u8FC7\u65E5\u62A5",listHint:"\u5728\u300C\u4EFB\u52A1\u300D\u6807\u7B7E\u91CC\u521B\u5EFA\u5B9A\u65F6\u4EFB\u52A1\uFF0C\u6216\u8BA9\u4E3B\u4F1A\u8BDD\u8C03\u7528 dti_task_create\u3002",tasksEmpty:"\u8FD8\u6CA1\u6709\u5B9A\u65F6\u4EFB\u52A1",logsHint:"\u6D41\u6C34\u7EBF\u6BCF\u6B21\u8FD0\u884C\u90FD\u4F1A\u5728\u8FD9\u91CC\u7559\u4E0B\u8BB0\u5F55\u3002",items:"{count} \u6761",back:"\u8FD4\u56DE\u5217\u8868",scheduleUnavailable:"\u4EFB\u52A1\u670D\u52A1\u672A\u6302\u8F7D\uFF0C\u6682\u65F6\u8BFB\u4E0D\u5230\u5B9A\u65F6\u4EFB\u52A1\u3002",hostNotReady:"\u9875\u9762\u5BBF\u4E3B\u7AEF\u8FD8\u6CA1\u6709\u52A0\u8F7D\u65B0\u7248\u672C\u7684\u8DEF\u7531\u3002\u91CD\u542F DSH \u540E\u5373\u53EF\u8BFB\u53D6\u6570\u636E\u3002",viewBoard:"\u770B\u677F",viewTasks:"\u4EFB\u52A1",viewRuns:"\u8FD0\u884C",reports:"\u65E5\u62A5",addTemplate:"\u6DFB\u52A0",openHtml:"\u2197 \u6D4F\u89C8\u5668\u6253\u5F00",overview:"\u6982\u89C8",config:"\u914D\u7F6E",runs:"\u8FD0\u884C\u8BB0\u5F55",nextRun:"\u4E0B\u6B21\u8FD0\u884C",lastResult:"\u4E0A\u6B21\u7ED3\u679C",schedule:"\u65E5\u7A0B",enabled:"\u5DF2\u542F\u7528",paused:"\u5DF2\u6682\u505C",ended:"\u5DF2\u7ED3\u675F",noRunHint:"\u6DFB\u52A0\u540E\u5F00\u59CB\u8C03\u5EA6",heatmap:"\u8FD0\u884C\u5386\u53F2",heatmapYear:"{year} \u5168\u5E74",monthsShort:["1\u6708","2\u6708","3\u6708","4\u6708","5\u6708","6\u6708","7\u6708","8\u6708","9\u6708","10\u6708","11\u6708","12\u6708"],heatWeekdays:["\u5468\u4E00","","\u5468\u4E09","","\u5468\u4E94","",""],hasFailure:"\u6709\u5931\u8D25",less:"\u5C11",heatMore:"\u591A",heatFuture:"\u672A\u6765",heatNoRuns:"\u65E0\u8FD0\u884C",heatSpan:"\u6BCF\u5929 {from}\u2013{to} \u6B21",heatSpanSingle:"\u6BCF\u5929 {count} \u6B21",heatSpanOpen:"\u6BCF\u5929 {from} \u6B21\u4EE5\u4E0A",weekdayShort:["\u5468\u65E5","\u5468\u4E00","\u5468\u4E8C","\u5468\u4E09","\u5468\u56DB","\u5468\u4E94","\u5468\u516D"],weekdayNames:["\u5468\u4E00","\u5468\u4E8C","\u5468\u4E09","\u5468\u56DB","\u5468\u4E94","\u5468\u516D","\u5468\u65E5"],weekdayLetters:["\u4E00","\u4E8C","\u4E09","\u56DB","\u4E94","\u516D","\u65E5"],listSep:"\u3001",noticeTextEnded:"\u4EFB\u52A1\u5DF2\u7ED3\u675F\uFF0C\u4E0D\u518D\u8C03\u5EA6",noticeTextFailed:"\u9519\u8BEF {count} \u6761",noticeTextSucceeded:"\u8FD0\u884C\u6210\u529F",noticeTextSucceededAt:"{value}",noticeTextPaused:"\u4EFB\u52A1\u5DF2\u6682\u505C\uFF0C\u4E0D\u4F1A\u6309\u8BA1\u5212\u89E6\u53D1",noticeTextStale:"\u5DF2 {hours} \u5C0F\u65F6\u672A\u8FD0\u884C",noticesEmpty:"\u6CA1\u6709\u9700\u8981\u5904\u7406\u7684\u4E8B\u9879",noticeMore:"\u8FD8\u6709 {count} \u6761",noticeStale:"\u957F\u671F\u672A\u8FD0\u884C",noticeNever:"\u5C1A\u672A\u8FD0\u884C",notRunYet:"\u5C1A\u672A\u8FD0\u884C",openSession:"\u6253\u5F00 session",execEnv:"\u6267\u884C\u73AF\u5883",runMode:"\u8FD0\u884C\u6A21\u5F0F",category:"\u4EFB\u52A1\u5206\u7C7B",techInfo:"\u6280\u672F\u4FE1\u606F",taskId:"\u4EFB\u52A1 ID",noAutoRun:"\u5F53\u524D\u4E0D\u4F1A\u81EA\u52A8\u8FD0\u884C",resultAfterRun:"\u8FD0\u884C\u540E\u53EF\u5728\u8FD9\u91CC\u67E5\u770B\u7ED3\u679C",recentRuns:"\u6700\u8FD1 {count} \u6B21\u8FD0\u884C",fullRecord:"\u5B8C\u6574\u8BB0\u5F55",templateId:"\u6A21\u677F ID",createdAtLabel:"\u521B\u5EFA\u65F6\u95F4",updatedAtLabel:"\u66F4\u65B0\u65F6\u95F4",builtinNote:"\u5185\u7F6E\u6A21\u677F\u7684\u56FE\u6807\u56FA\u5B9A\uFF1B\u590D\u5236\u4E3A\u6211\u7684\u4EFB\u52A1\u540E\u53EF\u66F4\u6362\u3002",noRunRecord:"\u8FD8\u6CA1\u6709\u8FD0\u884C\u8BB0\u5F55",totalRuns:"\u6B21\u8FD0\u884C",success:"\u6210\u529F",failed:"\u5931\u8D25",todayReport:"\u4ECA\u65E5\u65E5\u62A5",latestItems:"\u6700\u65B0\u6761\u6570",taskTotal:"\u4EFB\u52A1\u603B\u6570",enabledTasks:"\u542F\u7528\u4E2D",totalErrors:"\u7D2F\u8BA1\u9519\u8BEF",duration:"\u8017\u65F6",steps:"\u6B65\u9AA4",toolCalls:"\u5DE5\u5177\u8C03\u7528",errors:"{count} \u6761\u9519\u8BEF",roleCostsTitle:"\u89D2\u8272\u8017\u65F6",roleCostsHint:"\u6309\u6D3B\u8DC3\u65F6\u957F\u6392\u5E8F \xB7 \u6D3B\u8DC3\u5360\u6BD4 = \u6D3B\u8DC3 / \u5899\u949F",roleColumn:"\u89D2\u8272",showRoleDetails:"\u5C55\u5F00\u89D2\u8272\u8017\u65F6",hideRoleDetails:"\u6536\u8D77\u89D2\u8272\u8017\u65F6",roleCount:"\u89D2\u8272 {count}",slowestRole:"\u6700\u6162 {role} {time}",notMeasured:"\u2014",costSummary:"\u8D39\u7528 {amount}",costSummaryUsd:"\u8D39\u7528 {usd}",wallClock:"\u5899\u949F",activeTime:"\u6D3B\u8DC3",activeRatio:"\u6D3B\u8DC3\u5360\u6BD4",costColumn:"\u8D39\u7528",tokenColumn:"Token",turnsColumn:"\u56DE\u5408",costTotal:"\u672C\u8F6E\u5408\u8BA1",costCalls:"{count} \u6B21\u8C03\u7528",costSource:"\u6570\u636E\u6765\u81EA dsh-cost-meter \u8D26\u672C",costPerSession:"\u8D39\u7528\u6309\u4F1A\u8BDD\u5F52\u96C6\uFF0C\u4E3B\u4F1A\u8BDD\u4E0E\u5B50\u89D2\u8272\u4E0D\u91CD\u590D\u8BA1",timelineTitle:"\u65F6\u95F4\u7EBF",timelineHint:"\u8272\u5757\u4E3A\u8BE5\u89D2\u8272\u5899\u949F\u533A\u95F4 \xB7 \u6D3B\u8DC3\u4E0E\u7B49\u5F85\u7684\u5DEE\u89C1\u8868\u4E2D",runsTitle:"\u8FD0\u884C",runsHint:"\u6BCF\u6B21\u8FD0\u884C\u90FD\u4F7F\u7528\u65B0\u7684 session\uFF1B\u7EC8\u6001\u540E\u624D\u80FD\u6253\u5F00 session\u3002",runFilterAll:"\u5168\u90E8",runFilterActive:"\u8FDB\u884C\u4E2D",runFilterSucceeded:"\u6210\u529F",runFilterFailed:"\u5931\u8D25",runFilterLabel:"\u7B5B\u9009\u8FD0\u884C\u8BB0\u5F55",showErrorDetails:"\u67E5\u770B\u9519\u8BEF\u8BE6\u60C5",hideErrorDetails:"\u6536\u8D77\u9519\u8BEF\u8BE6\u60C5",errorDetailsLabel:"\u9519\u8BEF\u8BE6\u60C5",triggerManual:"\u624B\u52A8",triggerScheduled:"\u5B9A\u65F6",builtin:"\u5185\u7F6E\u6A21\u677F",manual:"\u624B\u52A8",noTemplatesHint:"\u628A\u5E38\u7528\u6307\u4EE4\u5B58\u6210\u6A21\u677F\u540E\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002",sectionTemplates:"\u6A21\u677F",runNow:"\u7ACB\u5373\u8FD0\u884C",running:"\u8FD0\u884C\u4E2D\u2026",pause:"\u6682\u505C",resume:"\u542F\u7528",trigger:"\u89E6\u53D1\u5668",freqDaily:"\u6BCF\u5929",freqWeekly:"\u6BCF\u5468",freqMonthly:"\u6BCF\u6708",weekdays:"\u661F\u671F",dayOfMonth:"\u65E5\u671F",dayOfMonthLast:"\u6708\u672B",dayFirst:"1 \u53F7",dayMidMonth:"\u6708\u4E2D",dayCustom:"\u81EA\u5B9A\u4E49",dayOfMonthItem:"{day} \u65E5",dayWorkdays:"\u5DE5\u4F5C\u65E5",dayWeekend:"\u5468\u672B",dayEvery:"\u6BCF\u5929",dayNone:"\u672A\u9009\u62E9",defaultTag:"\u9ED8\u8BA4",monthDayLabel:"{day} \u65E5",monthDayLabelStart:"{day} \u65E5\uFF08\u6708\u521D\uFF09",monthDayLabelMid:"{day} \u65E5\uFF08\u6708\u4E2D\uFF09",delete:"\u5220\u9664",deleting:"\u5220\u9664\u4E2D\u2026",deleteConfirm:"\u5220\u9664\u4EFB\u52A1\u300C{title}\u300D\uFF1F\u6B64\u64CD\u4F5C\u4E0D\u53EF\u6062\u590D\u3002",taskTitle:"\u4EFB\u52A1\u6807\u9898",taskDescription:"\u4EFB\u52A1\u8BF4\u660E",descriptionPlaceholder:"\u4E00\u53E5\u8BDD\u8BF4\u660E\u4EFB\u52A1\u76EE\u6807\uFF08\u53EF\u9009\uFF09",categoryField:"\u4EFB\u52A1\u5206\u7C7B",copyMine:"\u590D\u5236\u4E3A\u6211\u7684\u4EFB\u52A1",hibernate:"\u6062\u590D\u9ED8\u8BA4",syncTemplate:"\u540C\u6B65\u6A21\u677F",editTask:"\u7F16\u8F91",origin:"\u6765\u6E90",originBuiltin:"\u5185\u7F6E\u6A21\u677F",originCustom:"\u6211\u7684\u4EFB\u52A1",advanced:"\u9AD8\u7EA7\u8BBE\u7F6E",runTimeout:"\u6700\u957F\u8FD0\u884C\uFF08\u5206\u949F\uFF09",idleTimeout:"\u7A7A\u95F2\u8D85\u65F6\uFF08\u5206\u949F\uFF09",maxSteps:"\u6700\u5927\u6B65\u9AA4",maxToolCalls:"\u6700\u5927\u5DE5\u5177\u8C03\u7528",notifySection:"\u901A\u77E5",freqLabel:"\u9891\u7387",timeLabel:"\u65F6\u95F4",testFeishu:"\u6D4B\u8BD5\u63A8\u9001",testing:"\u6D4B\u8BD5\u4E2D\u2026",feishuOk:"\u5DF2\u9001\u8FBE",timeZone:"\u65F6\u533A",mode:"\u6A21\u5F0F",presetStandardName:"\u6807\u51C6\u6A21\u5F0F",presetPtcName:"PTC \u6A21\u5F0F",presetMinimalName:"\u6781\u7B80\u6A21\u5F0F",presetCordisName:"\u521B\u9020\u6A21\u5F0F",notifyInApp:"\u5199\u5165\u4EFB\u52A1\u901A\u77E5\u4E2D\u5FC3",notifyOnFailure:"\u5931\u8D25\u6216\u8D85\u65F6\u65F6\u63A8\u9001",notifyOnSuccess:"\u6210\u529F\u65F6\u63A8\u9001",notifyFeishu:"\u63A8\u9001\u5230\u98DE\u4E66",notifyFeishuHint:"\u98DE\u4E66 webhook \u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u914D\u7F6E\uFF1B\u672A\u914D\u7F6E\u65F6\u6B64\u5904\u5F00\u5173\u4E0D\u751F\u6548\u3002",autosaveHint:"\u4FEE\u6539\u540E\u81EA\u52A8\u4FDD\u5B58",autosavePending:"\u7B49\u5F85\u4FDD\u5B58\u2026",autosaveSaved:"\u5DF2\u81EA\u52A8\u4FDD\u5B58",autosaveFailed:"\u4FDD\u5B58\u5931\u8D25",autosaveRetry:"\u91CD\u8BD5",autosaving:"\u6B63\u5728\u4FDD\u5B58\u2026",autosaveInvalid:"\u586B\u5199\u5B8C\u6574\u540E\u81EA\u52A8\u4FDD\u5B58",categories:{daily:"\u65E5\u62A5",market:"\u5E02\u573A",weekly:"\u5468\u62A5",monthly:"\u6708\u5EA6",research:"\u7814\u7A76",monitor:"\u76D1\u63A7",newspaper:"\u62A5\u7EB8"},scheduled:"\u5B9A\u65F6",justNow:"\u521A\u521A",minutesAgo:"{n} \u5206\u949F\u524D",hoursAgo:"{n} \u5C0F\u65F6\u524D",daysAgo:"{n} \u5929\u524D",dateAgo:"{date}",filterAll:"\u5168\u90E8",filterLabel:"\u7B5B\u9009\u4EFB\u52A1",searchPlaceholder:"\u641C\u7D22\u4EFB\u52A1\u6807\u9898\u3001\u8BF4\u660E\u6216\u6307\u4EE4",noMatch:"\u6CA1\u6709\u7B26\u5408\u7B5B\u9009\u7684\u4EFB\u52A1",clearFilter:"\u6E05\u9664\u7B5B\u9009",runCancel:"\u53D6\u6D88\u8FD0\u884C",detail:"\u8BE6\u60C5",runningSince:"\u5F00\u59CB\u4E8E",elapsedNow:"\u521A\u521A",elapsedMinutes:"{count} \u5206\u949F\u524D",elapsedHours:"{count} \u5C0F\u65F6\u524D",elapsedDays:"{count} \u5929\u524D",cancelConfirm:"\u53D6\u6D88\u8FD9\u6B21\u8FD0\u884C\uFF1F",cancelFailed:"\u53D6\u6D88\u5931\u8D25",days7:"\u8FD1 7 \u5929",days30:"\u8FD1 30 \u5929",daysAll:"\u5168\u90E8\u65F6\u95F4",scheduleCol:"\u65E5\u7A0B",nextRunCol:"\u4E0B\u6B21\u8FD0\u884C",taskCol:"\u4EFB\u52A1",relToday:"\u4ECA\u5929",relTomorrow:"\u660E\u5929",relAfterTomorrow:"\u540E\u5929",relDays:"{count} \u5929\u540E",relDaysAgo:"{count} \u5929\u524D",state:{queued:"\u6392\u961F",starting:"\u542F\u52A8\u4E2D",running:"\u8FD0\u884C\u4E2D",succeeded:"\u6210\u529F",failed:"\u5931\u8D25",canceled:"\u5DF2\u53D6\u6D88",timed_out:"\u8D85\u65F6",needs_user:"\u9700\u786E\u8BA4",unknown:"\u672A\u77E5",skipped:"\u8DF3\u8FC7",missed:"\u9519\u8FC7"},newTaskTitle:"\u65B0\u5EFA\u4EFB\u52A1",newTaskDefaultTitle:"\u6211\u7684\u60C5\u62A5\u4EFB\u52A1",titlePlaceholder:"\u7ED9\u4EFB\u52A1\u8D77\u4E2A\u540D\u5B57",instructionPlaceholder:"\u4F8B\u5982\uFF1A\u8BFB\u53D6\u4ECA\u65E5\u76F8\u5173\u9886\u57DF\u7684\u6280\u672F\u53D1\u5E03\u3001\u4EA7\u4E1A\u52A8\u6001\u4E0E\u653F\u7B56\u4FE1\u53F7\uFF0C\u6309\u300C\u7ED3\u8BBA\u2014\u8BC1\u636E\u2014\u98CE\u9669\u300D\u6574\u7406\u6210\u4E00\u4EFD\u53EF\u590D\u6838\u7684\u60C5\u62A5\u7B80\u62A5\u3002",notifyHint:"\u53EA\u5199\u5165\u5F53\u524D profile \u7684\u4EFB\u52A1\u901A\u77E5\u4E2D\u5FC3\uFF1B\u4E0D\u4F1A\u53D1\u9001\u90AE\u4EF6\u6216\u5916\u90E8\u6D88\u606F\u3002",creating:"\u521B\u5EFA\u4E2D\u2026",titleRequired:"\u8BF7\u8F93\u5165\u4EFB\u52A1\u6807\u9898",instructionRequired:"\u8BF7\u8F93\u5165\u4EFB\u52A1\u6307\u4EE4",create:"\u521B\u5EFA",createFailed:"\u521B\u5EFA\u5931\u8D25",forceRefresh:"\u5F3A\u5236\u5237\u65B0",instructionField:"\u4EFB\u52A1\u6307\u4EE4",descriptionField:"\u4EFB\u52A1\u8BF4\u660E",runningNow:"\u8FD0\u884C\u4E2D",cancel:"\u53D6\u6D88",runHealth:"\u8FD0\u884C\u5065\u5EB7",recentIssues:"\u6700\u8FD1\u95EE\u9898",nextRuns:"\u4E0B\u6B21\u8FD0\u884C",loadMore:"\u52A0\u8F7D\u66F4\u591A",healthWindowDays:"\u6700\u8FD1 {count} \u5929",healthWindowAll:"\u5168\u90E8\u65F6\u95F4",healthViewRuns:"\u67E5\u770B\u8FD0\u884C",healthRuns:"\u8FD0\u884C",healthNoIssues:"\u6700\u8FD1 {count} \u5929\u6CA1\u6709\u5F02\u5E38\u8FD0\u884C",healthNoIssuesAll:"\u6CA1\u6709\u5F02\u5E38\u8FD0\u884C",healthRecovered:"\u5DF2\u8865\u8DD1",healthReports:"\u62A5\u544A\u72B6\u6001",healthReportsDone:"\u5B8C\u6210 {count}",scheduler:"\u8C03\u5EA6\u5668",schedulerOk:"\u6B63\u5E38",schedulerBad:"\u5F02\u5E38",nextRunsEmpty:"\u6682\u65E0\u8BA1\u5212",schedulerDetailActive:"\u8C03\u5EA6\u5668\u8FD0\u884C\u4E2D\uFF0C\u6700\u8FD1\u4E00\u6B21\u8C03\u5EA6\u5728 {value}",schedulerDetailActivePlain:"\u8C03\u5EA6\u5668\u8FD0\u884C\u4E2D",schedulerDetailStandby:"\u53E6\u4E00\u8FDB\u7A0B\u6301\u6709\u8C03\u5EA6\u6743\uFF0C\u672C\u8FDB\u7A0B\u5F85\u547D",schedulerDetailStopped:"\u6700\u8FD1\u4E00\u6B21\u8C03\u5EA6\u5728 {value}\uFF0C\u5DF2\u8D85\u8FC7\u6700\u77ED\u4EFB\u52A1\u5468\u671F\uFF08{cycle} \u5C0F\u65F6\uFF09",schedulerDetailUnavailable:"\u6CA1\u6709\u8C03\u5EA6\u8BB0\u5F55\uFF0C\u65E0\u6CD5\u786E\u8BA4\u8C03\u5EA6\u5668\u72B6\u6001",relNow:"\u5373\u5C06",relMinutes:"{count} \u5206\u949F\u540E",relHours:"{count} \u5C0F\u65F6\u540E",relMonths:"{count} \u6708\u540E",runErrNoArtifact:"\u672C\u8F6E\u6807\u8BB0\u6210\u529F\uFF0C\u4F46\u672A\u4EA7\u751F\u4EFB\u4F55\u62A5\u544A\u6587\u4EF6\u3002",runErrNoTurnBoundary:"\u672A\u8BB0\u5F55\u5230\u56DE\u5408\u7ED3\u675F\uFF0C\u7ED3\u679C\u672A\u77E5\u3002",runErrUnknownRestart:"\u8FDB\u7A0B\u91CD\u542F\u524D\u65E0\u6CD5\u786E\u8BA4\u672C\u8F6E\u662F\u5426\u7ED3\u675F\uFF0C\u7ED3\u679C\u672A\u77E5\uFF1B\u4E3A\u907F\u514D\u91CD\u590D\u6267\u884C\uFF0C\u672A\u81EA\u52A8\u91CD\u8BD5\u3002",runErrRecovered:"\u8FDB\u7A0B\u91CD\u542F\u524D\u56DE\u5408\u5DF2\u7ED3\u675F\uFF08{status}\uFF09\uFF0C\u6309\u8BE5\u7EC8\u6001\u6536\u53E3\u3002",runErrSkippedOverlap:"\u4E0A\u4E00\u8F6E\u5C1A\u672A\u7ED3\u675F\uFF0C\u672C\u8C03\u5EA6\u70B9\u8DF3\u8FC7\u3002",showRail:"\u5C55\u5F00\u53F3\u4FA7",hideRail:"\u6536\u8D77\u53F3\u4FA7",collapsePanel:"\u6536\u8D77\u9762\u677F",expandPanel:"\u5C55\u5F00\u9762\u677F",more:"\u66F4\u591A\u64CD\u4F5C",freqOnce:"\u4EC5\u4E00\u6B21",allTemplatesAdded:"\u6240\u6709\u6A21\u677F\u90FD\u5DF2\u6DFB\u52A0\u3002\u5220\u9664\u5BF9\u5E94\u4EFB\u52A1\u540E\uFF0C\u6A21\u677F\u4F1A\u91CD\u65B0\u51FA\u73B0\u5728\u8FD9\u91CC\u3002",tasksFromTemplateOnly:"\u4EFB\u52A1\u7531\u6A21\u677F\u521B\u5EFA\uFF0C\u4E0B\u65B9\u6A21\u677F\u533A\u9009\u4E00\u4E2A\u5373\u53EF\u3002",duplicate:"\u590D\u5236\u4EFB\u52A1",copySuffix:"\uFF08\u526F\u672C\uFF09",deleteTask:"\u5220\u9664\u4EFB\u52A1",deleteTaskConfirm:"\u786E\u5B9A\u5220\u9664\u300C{title}\u300D\uFF1F\u6B64\u64CD\u4F5C\u4E0D\u53EF\u6062\u590D\u3002",sortBy:"\u6392\u5E8F",sortRecent:"\u6700\u8FD1\u8FD0\u884C",sortTitle:"\u540D\u79F0",sortStatus:"\u72B6\u6001",pickedCount:"{count} \u9879\u5DF2\u9009",clearPicked:"\u53D6\u6D88\u9009\u62E9",bulkFailed:"{count}/{total} \u9879\u64CD\u4F5C\u5931\u8D25\uFF1A{reason}",bannerScheduleUnavailable:"\u4EFB\u52A1\u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u4EFB\u52A1\u4E0E\u8FD0\u884C\u6570\u636E\u65E0\u6CD5\u8BFB\u53D6",bannerRecentIssues:"\u6709 {count} \u4E2A\u4EFB\u52A1\u6700\u8FD1\u8FD0\u884C\u5F02\u5E38",dismissBanner:"\u5173\u95ED\u63D0\u793A",actionFailed:"\u64CD\u4F5C\u5931\u8D25",newTask:"\u65B0\u5EFA\u4EFB\u52A1",autoMode:"\u81EA\u52A8\u6A21\u5F0F",status:"\u72B6\u6001",notices:"\u901A\u77E5\u4E2D\u5FC3",taskPrompt:"\u4EFB\u52A1\u6307\u4EE4",workspace:"\u5DE5\u4F5C\u533A",notAdded:"\u672A\u6DFB\u52A0",followDefault:"\u8DDF\u968F\u9ED8\u8BA4\u5DE5\u4F5C\u533A",tasksHint:"\u70B9\u51FB\u4EFB\u52A1\u884C\u67E5\u770B\u8BE6\u60C5\u3001\u8FD0\u884C\u8BB0\u5F55\u548C\u914D\u7F6E\u3002"},en:{panel:"DTi Intelligence",title:"DTi Intelligence",subtitle:"Multi-domain intelligence \xB7 daily \xB7 periodic",pluginSettings:"Plugin settings",pluginSettingsHint:"Open this plugin's settings",loading:"Loading\u2026",loadFailed:"Failed to load: {message}",retry:"Retry",listEmpty:"No report has been generated yet",listHint:"Create a scheduled task in Tasks, or call dti_task_create from the main session.",tasksEmpty:"No scheduled task yet",logsHint:"Every pipeline run leaves a record here.",items:"{count} items",back:"Back to reports",scheduleUnavailable:"The schedule service is not mounted, so tasks are unavailable.",hostNotReady:"The page host has not loaded the new route yet. Restart DSH to read data.",viewBoard:"Board",viewTasks:"Tasks",viewRuns:"Runs",reports:"Reports",addTemplate:"Add",openHtml:"\u2197 Open in browser",overview:"Overview",config:"Config",runs:"Runs",nextRun:"Next run",lastResult:"Last result",schedule:"Schedule",enabled:"Enabled",paused:"Paused",ended:"Ended",noRunHint:"Add it to start scheduling",notRunYet:"Not run yet",openSession:"Open session",execEnv:"Execution",runMode:"Mode",category:"Category",techInfo:"Technical",taskId:"Task ID",noAutoRun:"This task will not run on its own",resultAfterRun:"Results appear here after a run",recentRuns:"Recent {count} runs",fullRecord:"Full history",templateId:"Template ID",createdAtLabel:"Created",updatedAtLabel:"Updated",builtinNote:"The icon of a built-in template is fixed; copy it as your own task to change it.",noRunRecord:"No run recorded yet",totalRuns:"runs",success:"Succeeded",failed:"Failed",todayReport:"Reports today",latestItems:"Latest items",taskTotal:"Tasks",enabledTasks:"Enabled",totalErrors:"Total errors",duration:"Duration",steps:"Steps",toolCalls:"Tool calls",errors:"{count} errors",roleCostsTitle:"Role time",roleCostsHint:"Sorted by active time \xB7 Active ratio = active / wall clock",roleColumn:"Role",showRoleDetails:"Show role time",hideRoleDetails:"Hide role time",roleCount:"Roles {count}",slowestRole:"Slowest {role} {time}",notMeasured:"\u2014",costSummary:"Cost {amount}",costSummaryUsd:"Cost {usd}",wallClock:"Wall clock",activeTime:"Active",activeRatio:"Active ratio",costColumn:"Cost",tokenColumn:"Token",turnsColumn:"Turns",costTotal:"Run total",costCalls:"{count} calls",costSource:"From the dsh-cost-meter ledger",costPerSession:"Cost is per session; the lead and sub-roles are not double counted",timelineTitle:"Timeline",timelineHint:"Bars are wall-clock spans; active vs waiting is in the table",runsTitle:"Runs",runsHint:"Each run uses a new session; open it only after it finishes.",runFilterAll:"All",runFilterActive:"Active",runFilterSucceeded:"Succeeded",runFilterFailed:"Failed",runFilterLabel:"Filter runs",showErrorDetails:"Show error details",hideErrorDetails:"Hide error details",errorDetailsLabel:"Error details",triggerManual:"Manual",triggerScheduled:"Scheduled",builtin:"Built-in",manual:"Manual",noTemplatesHint:"Saved prompts show up here.",sectionTemplates:"Templates",heatmap:"Run history",heatmapYear:"{year} full year",monthsShort:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],heatWeekdays:["Mon","","Wed","","Fri","",""],hasFailure:"Has failure",less:"Less",heatMore:"More",heatFuture:"Future",heatNoRuns:"No runs",heatSpan:"{from}\u2013{to} runs a day",heatSpanSingle:"{count} runs a day",heatSpanOpen:"{from}+ runs a day",weekdayShort:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],weekdayNames:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],weekdayLetters:["M","T","W","T","F","S","S"],listSep:", ",notices:"Alerts",noticesEmpty:"Nothing needs attention",noticeMore:"{count} more",noticeTextEnded:"Task ended; no longer scheduled",noticeTextFailed:"{count} error(s)",noticeTextSucceeded:"Run succeeded",noticeTextSucceededAt:"{value}",noticeTextPaused:"Task paused; will not fire on schedule",noticeTextStale:"Not run for {hours} hour(s)",noticeStale:"Stale",noticeNever:"Never run",runNow:"Run now",running:"Running\u2026",pause:"Pause",resume:"Enable",trigger:"Trigger",freqDaily:"Daily",freqWeekly:"Weekly",freqMonthly:"Monthly",weekdays:"Weekdays",dayOfMonth:"Day",dayOfMonthLast:"Last day",dayFirst:"1st",dayMidMonth:"Mid-month",dayCustom:"Custom",dayOfMonthItem:"{day}",dayWorkdays:"Workdays",dayWeekend:"Weekend",dayEvery:"Every day",dayNone:"None",defaultTag:"default",monthDayLabel:"{day}",monthDayLabelStart:"{day} (month start)",monthDayLabelMid:"{day} (mid-month)",delete:"Delete",deleting:"Deleting\u2026",deleteConfirm:'Delete task "{title}"? This cannot be undone.',taskTitle:"Task title",taskPrompt:"Task prompt",taskDescription:"Description",descriptionPlaceholder:"One line describing the goal (optional)",categoryField:"Category",copyMine:"Copy as my task",hibernate:"Restore default",syncTemplate:"Sync template",editTask:"Edit",origin:"Origin",originBuiltin:"Built-in",originCustom:"My task",advanced:"Advanced",runTimeout:"Max run (min)",idleTimeout:"Idle timeout (min)",maxSteps:"Max steps",maxToolCalls:"Max tool calls",notifySection:"Notifications",freqLabel:"Frequency",timeLabel:"Time",testFeishu:"Send test",testing:"Testing\u2026",feishuOk:"Delivered",timeZone:"Time zone",workspace:"Workspace",mode:"Mode",notAdded:"Not added",followDefault:"Follow the default workspace",presetStandardName:"Standard",presetPtcName:"PTC",presetMinimalName:"Minimal",presetCordisName:"Creator",notifyInApp:"Write to the task inbox",notifyOnFailure:"Push on failure or timeout",notifyOnSuccess:"Push on success",notifyFeishu:"Push to Feishu",notifyFeishuHint:"The Feishu webhook is set in the plugin settings; this switch does nothing until it is.",autosaveHint:"Edits save automatically",autosavePending:"Pending\u2026",autosaveSaved:"Saved",autosaveFailed:"Save failed",autosaveRetry:"Retry",autosaving:"Saving\u2026",autosaveInvalid:"Complete the fields to save",categories:{daily:"Daily",market:"Market",weekly:"Weekly",monthly:"Monthly",research:"Research",monitor:"Monitor",newspaper:"Newspaper"},scheduled:"Scheduled",justNow:"just now",minutesAgo:"{n}m ago",hoursAgo:"{n}h ago",daysAgo:"{n}d ago",dateAgo:"{date}",filterAll:"All",filterLabel:"Filter tasks",searchPlaceholder:"Search title, description or instruction",noMatch:"No task matches the filter",clearFilter:"Clear filter",runCancel:"Cancel run",detail:"Details",runningSince:"Started",elapsedNow:"just now",elapsedMinutes:"{count} min ago",elapsedHours:"{count} h ago",elapsedDays:"{count} d ago",cancelConfirm:"Cancel this run?",cancelFailed:"Cancel failed",days7:"Last 7 days",days30:"Last 30 days",daysAll:"All time",tasksHint:"Click a task to see details, runs and settings.",scheduleCol:"Schedule",nextRunCol:"Next run",taskCol:"Task",relToday:"today",relTomorrow:"tomorrow",relAfterTomorrow:"in 2 days",relDays:"in {count} days",relDaysAgo:"{count} days ago",state:{queued:"Queued",starting:"Starting",running:"Running",succeeded:"Succeeded",failed:"Failed",canceled:"Canceled",timed_out:"Timed out",needs_user:"Needs user",unknown:"Unknown",skipped:"Skipped",missed:"Missed"},newTask:"New task",newTaskTitle:"New task",newTaskDefaultTitle:"My research task",titlePlaceholder:"Name this task",instructionPlaceholder:"e.g. Read today\u2019s relevant-domain technical releases, industry moves and policy signals, then write a verifiable intelligence brief under Conclusion \u2014 Evidence \u2014 Risk.",autoMode:"Auto mode",notifyHint:"Writes to this profile\u2019s task inbox only; no email or external message is sent.",creating:"Creating\u2026",titleRequired:"Task title is required",instructionRequired:"Task instruction is required",create:"Create",createFailed:"Create failed",forceRefresh:"Force refresh",instructionField:"Task instruction",descriptionField:"Description",runningNow:"Running",cancel:"Cancel",runHealth:"Run health",recentIssues:"Recent issues",nextRuns:"Next runs",loadMore:"Load more",healthWindowDays:"Last {count} days",healthWindowAll:"All time",healthViewRuns:"View runs",healthRuns:"Runs",healthNoIssues:"No failed runs in the last {count} days",healthNoIssuesAll:"No failed runs",healthRecovered:"Re-ran",healthReports:"Reports",healthReportsDone:"{count} done",scheduler:"Scheduler",schedulerOk:"OK",schedulerBad:"Failing",nextRunsEmpty:"Nothing scheduled",schedulerDetailActive:"Scheduler running; last fire {value}",schedulerDetailActivePlain:"Scheduler running",schedulerDetailStandby:"Another process holds the scheduler lease; this one stands by",schedulerDetailStopped:"Last fire {value}, shortest task cycle {cycle} h",schedulerDetailUnavailable:"No scheduler records; state unknown",relNow:"soon",relMinutes:"in {count} min",relHours:"in {count} h",relMonths:"in {count} mo",runErrNoArtifact:"The run was marked successful but wrote no report file.",runErrNoTurnBoundary:"No turn end was recorded; the result is unknown.",runErrUnknownRestart:"A restart left this run unable to prove it finished; it was not retried automatically.",runErrRecovered:"The turn had already ended before the restart ({status}); settled to that status.",runErrSkippedOverlap:"The previous run was still active, so this occurrence was skipped.",status:"Status",showRail:"Show right rail",hideRail:"Hide right rail",collapsePanel:"Collapse panel",expandPanel:"Expand panel",more:"More actions",freqOnce:"Once",allTemplatesAdded:"Every template is already added. Delete its task and the template returns here.",tasksFromTemplateOnly:"Tasks come from templates; pick one below.",duplicate:"Duplicate",copySuffix:" (Copy)",deleteTask:"Delete task",deleteTaskConfirm:'Delete "{title}"? This cannot be undone.',sortBy:"Sort",sortRecent:"Recent",sortTitle:"Title",sortStatus:"Status",pickedCount:"{count} selected",clearPicked:"Clear",bulkFailed:"{count}/{total} failed: {reason}",bannerScheduleUnavailable:"The schedule service is unavailable; tasks and runs cannot be read",bannerRecentIssues:"{count} task(s) failed recently",dismissBanner:"Dismiss",actionFailed:"Action failed"}};let Le=null;function J(){try{if(Le==="zh"||Le==="en")return Le;const t=typeof navigator<"u"?navigator.language:"zh";return String(t).toLowerCase().startsWith("en")?"en":"zh"}catch{return"zh"}}const Lt={zh:{not_found:"\u627E\u4E0D\u5230\u8BE5\u8D44\u6E90",invalid_request:"\u8BF7\u6C42\u4E0D\u5408\u6CD5",bad_request:"\u8BF7\u6C42\u53C2\u6570\u6709\u8BEF",save_failed:"\u4FDD\u5B58\u5931\u8D25",create_failed:"\u521B\u5EFA\u5931\u8D25",copy_failed:"\u590D\u5236\u5931\u8D25",hibernate_failed:"\u6062\u590D\u9ED8\u8BA4\u5931\u8D25",sync_failed:"\u540C\u6B65\u6A21\u677F\u5931\u8D25",action_failed:"\u64CD\u4F5C\u5931\u8D25",patch_failed:"\u66F4\u65B0\u5931\u8D25",cancel_failed:"\u53D6\u6D88\u5931\u8D25",cancel_unavailable:"\u5F53\u524D\u65E0\u6CD5\u53D6\u6D88",template_not_found:"\u6A21\u677F\u4E0D\u5B58\u5728",template_has_no_timing:"\u6A21\u677F\u7F3A\u5C11\u8C03\u5EA6\u65F6\u95F4",template_create_failed:"\u4ECE\u6A21\u677F\u521B\u5EFA\u5931\u8D25",unknown_action:"\u4E0D\u652F\u6301\u7684\u64CD\u4F5C",no_report:"\u6CA1\u6709\u53EF\u63A8\u9001\u7684\u62A5\u544A",send_failed:"\u98DE\u4E66\u63A8\u9001\u5931\u8D25"},en:{not_found:"Resource not found",invalid_request:"Invalid request",bad_request:"Bad request",save_failed:"Save failed",create_failed:"Create failed",copy_failed:"Copy failed",hibernate_failed:"Restore failed",sync_failed:"Sync failed",action_failed:"Action failed",patch_failed:"Update failed",cancel_failed:"Cancel failed",cancel_unavailable:"Cannot cancel right now",template_not_found:"Template not found",template_has_no_timing:"Template has no schedule",template_create_failed:"Creating from the template failed",unknown_action:"Unsupported action",no_report:"No report to send",send_failed:"Feishu push failed"}};function ki(t,a){return(Lt[J()]||Lt.zh)[String(t||"")]||a||i("actionFailed")}const i=(t,a)=>{let r=(Y[J()]||Y.zh)[t]||t;return a?r.replace(/\{(\w+)\}/g,(n,o)=>a[o]===void 0||a[o]===null?n:String(a[o])):r},st={daily:"M4 5h13a2 2 0 0 1 2 2v12H6a2 2 0 0 1-2-2V5Zm2 4h9M6 13h9M6 16h6",weekly:"M4 6h14v13H4V6Zm0 4h14M8 4v4M14 4v4M8 13h3v3H8z",monthly:"M4 5h14v14H4V5Zm0 4h14M9 3v4M13 3v4M7 13h2m2 0h2m-6 3h2m2 0h2",research:"M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm5 13 4 4",monitor:"M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4v4l3 2",newspaper:"M4 4h14v14H4V4Zm7 0v14M6 8h3m-3 3h3m-3 3h3m6-6h3m-3 3h3m-3 3h3",market:"M4 18h14M6 15V9m4 6V5m4 10v-4m4 4V7"};function He({category:t,size:a}){const r=Object.prototype.hasOwnProperty.call(st,t)?t:"daily",n="dti-kind-icon "+r+(a?" "+a:"");return e("span",{className:n,"aria-hidden":"true"},e("svg",{viewBox:"0 0 22 22",fill:"none",stroke:"currentColor","stroke-width":"1.7","stroke-linecap":"round","stroke-linejoin":"round"},e("path",{d:st[r]})))}const ot=`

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
    .dti-page { display: flex; flex-direction: column; gap: 0; height: 100%; min-height: 0; box-sizing: border-box; width: 100%;
      /* The dialog backdrop is absolute inside this box, so the dialog centres
         on the page column instead of the whole window (the host sidebar made
         a window-centred dialog read as shifted left). */
      position: relative; }
    /* Title + nav header stays put; only the body beneath it scrolls. */
    .dti-page-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden;
      scrollbar-width: thin; overscroll-behavior: contain; }
    .dti-page-inner { box-sizing: border-box; width: min(1080px, 100%); margin: 0 auto;
      padding: 1px clamp(20px, 3vw, 36px); display: flex; flex-direction: column; gap: 18px; }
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
    .dti-role-toggle { display: inline; padding: 0; border: 0; background: none; color: var(--dti-caption); font: inherit; font-size: 11px; line-height: 17px; font-variant-numeric: tabular-nums; cursor: pointer; }
    .dti-role-toggle:hover { color: var(--dti-text); }
    .dti-role-toggle .dti-role-chev { font-size: 9px; color: var(--dti-caption); display: inline-block; transition: transform .15s; }
    .dti-role-toggle[aria-expanded="true"] { color: var(--dti-text); }
    .dti-role-toggle[aria-expanded="true"] .dti-role-chev { transform: rotate(180deg); }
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
  `;function he(t){if(!t)return"";const a=new Date(t);if(Number.isNaN(a.getTime()))return String(t);const r=n=>String(n).padStart(2,"0");return a.getFullYear()+"-"+r(a.getMonth()+1)+"-"+r(a.getDate())+" "+r(a.getHours())+":"+r(a.getMinutes())}function Ni(t){if(!t)return"";const a=new Date(t);if(Number.isNaN(a.getTime()))return String(t);const r=n=>String(n).padStart(2,"0");return a.getFullYear()+"-"+r(a.getMonth()+1)+"-"+r(a.getDate())+" "+r(a.getHours())+":"+r(a.getMinutes())+":"+r(a.getSeconds())}function Ht(t){if(!t)return"";const a=new Date(t);if(Number.isNaN(a.getTime()))return String(t);const r=n=>String(n).padStart(2,"0");return r(a.getMonth()+1)+"/"+r(a.getDate())+" "+r(a.getHours())+":"+r(a.getMinutes())}function Si(t){if(!t)return"";const a=Date.parse(String(t));if(!Number.isFinite(a))return String(t);const r=a-Date.now();if(r<=6e4)return i("relNow");const n=Math.floor(r/6e4);if(n<60)return i("relMinutes",{count:n});const o=Math.floor(n/60);if(o<24)return i("relHours",{count:o});const s=Math.floor(o/24);return s<30?i("relDays",{count:s}):s<60?i("relMonths",{count:1}):Ht(t)}function jt(t){const a=[1,2,3,4,5,6,7],r=[...new Set((Array.isArray(t)?t:[]).map(Number).filter(o=>a.includes(o)))].sort((o,s)=>o-s);if(r.length===0)return"";if(r.length===7)return i("dayEvery");if(r.length===5&&[1,2,3,4,5].every(o=>r.includes(o)))return i("dayWorkdays");if(r.length===2&&[6,7].every(o=>r.includes(o)))return i("dayWeekend");const n=Y[J()].weekdayNames||[];return r.map(o=>n[o-1]||"").filter(Boolean).join(Y[J()].listSep||"\u3001")}function dt(t){if(!t)return"";const a=Date.parse(String(t));if(!Number.isFinite(a))return"";const r=Math.max(0,Math.floor((Date.now()-a)/6e4));if(r<1)return i("elapsedNow");if(r<60)return i("elapsedMinutes",{count:r});const n=Math.floor(r/60);return n<24?i("elapsedHours",{count:n}):i("elapsedDays",{count:Math.floor(n/24)})}function Ti(t){if(!t)return"";const a=new Date(t);if(Number.isNaN(a.getTime()))return"";const r=new Date;r.setHours(0,0,0,0);const n=new Date(a);n.setHours(0,0,0,0);const o=Math.round((n.getTime()-r.getTime())/864e5);return o===0?i("relToday"):o===1?i("relTomorrow"):o===2?i("relAfterTomorrow"):o>2?i("relDays",{count:o}):o===-1?i("relDaysAgo",{count:1}):o<-1?i("relDaysAgo",{count:Math.abs(o)}):""}function lt(t){const a=Number(t);return Number.isFinite(a)?"$"+(a>=.001?a.toFixed(3):a.toFixed(4)):"\u2014"}function Za(t){const a=Number(t);return Number.isFinite(a)?"\xA5"+a.toFixed(2):""}function ct(t,a,r){const n=Number(t);if(!Number.isFinite(n))return"\u2014";const o=typeof a=="string"&&a.length>0?a:"$",s=Number.isFinite(Number(r))?Math.max(0,Math.min(10,Math.floor(Number(r)))):2,l=n>0&&n<Math.pow(10,-s)?s+2:s;return o+n.toFixed(l).replace(/(\.\d*?[1-9])0+$|\.0+$/,"$1")}function Mi(t){const a=Number(t);return!Number.isFinite(a)||a<=0?"\u2014":a>=1e6?(a/1e6).toFixed(1)+"M":a>=1e3?Math.round(a/1e3)+"K":String(Math.round(a))}function Ci(){if(typeof document>"u")return;const t=document.getElementById(Pt);if(t){t.textContent!==ot&&(t.textContent=ot);return}const a=document.createElement("style");a.id=Pt,a.dataset.dtiPage="true",a.textContent=ot,document.head.appendChild(a)}function ut(t,a){const[r,n]=p.useState(()=>{try{const s=typeof localStorage<"u"?localStorage.getItem(t):null;return s===null?a:s==="1"}catch{return a}});return[r,s=>{n(s);try{typeof localStorage<"u"&&localStorage.setItem(t,s?"1":"0")}catch{}}]}function qt({size:t}){return e(bi,{size:t})}const pt=1,mt="dti.page.snapshot.v1",Bt=600*1e3,ht=200*1024,Ri=/^(?:token|accessToken|refreshToken|secret|password|passwd|apiKey|apikey|authorization|cookie|setCookie|webhook|webhookUrl|prompt|instruction|html|raw|rawHtml|content|body|markdown|text|stack)$/i;let Se=0,Te=!1,ft=0,gt=0;function Me(){try{if(typeof performance<"u"&&performance&&typeof performance.now=="function")return performance.now()}catch{}return Date.now()}gt=Me();function Wt(){ft=Me()}function je(t){return t==null||t===""?mt:mt+":"+String(t)}function Ai(t){try{return typeof localStorage<"u"&&localStorage?localStorage.getItem(t):null}catch{return null}}function Di(t,a){try{if(typeof localStorage<"u"&&localStorage)return localStorage.setItem(t,a),!0}catch{}return!1}function zi(t){try{typeof localStorage<"u"&&localStorage&&localStorage.removeItem(t)}catch{}}function bt(t,a){if(t==null)return t;if(typeof t=="string")return t.length>2048?t.slice(0,2048)+"\u2026":t;if(typeof t=="number"||typeof t=="boolean")return t;if(!(a>5)){if(Array.isArray(t)){const r=[];for(const n of t.slice(0,120)){const o=bt(n,a+1);o!==void 0&&r.push(o)}return r}if(typeof t=="object"){const r={};for(const n of Object.keys(t)){if(Ri.test(n))continue;const o=bt(t[n],a+1);o!==void 0&&(r[n]=o)}return r}}}function xt(t,a){try{const r=Ai(je(t));if(!r)return;const n=JSON.parse(r);if(!n||n.v!==pt||typeof n.at!="number")return;const o=a===void 0?Date.now():Number(a);if(!Number.isFinite(o))return;if(o-n.at>Bt){zi(je(t));return}return n.data}catch{return}}function Gt(t,a,r){try{const n=JSON.stringify(a);if(!n||n.length>ht)return!1;const o=bt(a,0),s={v:pt,at:r===void 0?Date.now():Number(r),data:o},l=JSON.stringify(s);return!l||l.length>ht?!1:Di(je(t),l)}catch{return!1}}const qe=new Map,Ce=new Map;function fe(t){const a=String(t||""),r=qe.get(a);if(r)return r;const n=xt(a);if(n!==void 0){const o={data:n,status:"ready",updatedAt:Date.now(),fromSnapshot:!0};return qe.set(a,o),o}return null}function Ut(){qe.clear(),Ce.clear()}function _i(){try{if(typeof localStorage<"u"&&localStorage){const t=[];for(let a=0;a<localStorage.length;a+=1){const r=localStorage.key(a);r&&r.indexOf("dti.")===0&&t.push(r)}t.forEach(a=>localStorage.removeItem(a))}}catch{}try{if(typeof sessionStorage<"u"&&sessionStorage){const t=[];for(let a=0;a<sessionStorage.length;a+=1){const r=sessionStorage.key(a);r&&r.indexOf("dti.")===0&&t.push(r)}t.forEach(a=>sessionStorage.removeItem(a))}}catch{}Ut();try{typeof caches<"u"&&caches&&typeof caches.keys=="function"&&caches.keys().then(t=>t.forEach(a=>{try{caches.delete(a)}catch{}})).catch(()=>{})}catch{}try{const t=new URL(window.location.href);t.searchParams.set("__dti_reload",String(Date.now())),window.location.replace(t.toString())}catch{try{window.location.reload()}catch{}}}function Be(t,a){const r=String(t||"");if(Ce.has(r))return Ce.get(r);const n=fetch(Pe+r,{headers:{accept:"application/json"}}).then(async s=>{if(s.status===404){const d=new Error("host_not_ready");throw d.code="host_not_ready",d}const l=await s.json().catch(()=>({}));if(!s.ok){const d=new Error(ki(l.error,l.reason));throw d.code=String(l.error||""),d}return l}).then(s=>(qe.set(r,{data:s,status:"ready",updatedAt:Date.now()}),a!==!1&&Gt(r,s),s));Ce.set(r,n);const o=()=>{Ce.delete(r)};return n.then(o,o),n}function Vt(t){return xt(t)!==void 0}function We(){if(Te)return;const t=Date.now();if(Se&&t-Se<1e4)return;Te=!0,Se=t;const a=[];try{Vt("/summary")||a.push(Be("/summary")),Vt("/reports?days=0&limit=20")||a.push(Be("/reports?days=0&limit=20"))}catch{Se=0,Te=!1;return}Promise.all(a).then(()=>{Te=!1},()=>{Se=0,Te=!1})}function Q(t,a){const r=String(t||""),[n,o]=p.useState(()=>{const s=fe(r);return s?{status:"revalidating",data:s.data,error:"",code:"",fromCache:!0}:{status:"loading",data:null,error:"",code:"",fromCache:!1}});return p.useEffect(()=>{let s=!0;const l=fe(r);return o(l?{status:"revalidating",data:l.data,error:"",code:"",fromCache:!0}:{status:"loading",data:null,error:"",code:"",fromCache:!1}),l&&!l.fromSnapshot&&a===0&&Date.now()-l.updatedAt<1e3?(o({status:"ready",data:l.data,error:"",code:"",fromCache:!0}),()=>{s=!1}):(Be(r).then(d=>{s&&o({status:"ready",data:d,error:"",code:"",fromCache:!1})}).catch(d=>{if(!s)return;const h=fe(r);o({status:"error",data:h?h.data:null,error:d&&d.message?d.message:String(d),code:d&&d.code?d.code:"",fromCache:!!h})}),()=>{s=!1})},[r,a]),n}function $(t,a){return fetch(Pe+t,{method:"POST",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify(a||{})}).then(async r=>{const n=await r.json().catch(()=>({}));if(!r.ok)throw new Error(n.message||n.reason||n.error||"HTTP "+r.status);return n})}function vt(t){const a=String(t.className||""),r=a.includes("dti-pill-ok")?"success":a.includes("dti-pill-warn")?"warning":a.includes("dti-pill-err")?"danger":"neutral",n={...t};return delete n.className,e(wi,{tone:r,...n})}function q(t){const a=String(t.className||""),r=a.includes("dti-btn-primary")?"primary":a.includes("dti-btn-ghost")?"ghost":"outline",n=a.includes("dti-btn-sm")?"sm":void 0,o={...t};delete o.className;const l=a.includes("dti-btn-native")?"":a.split(/\s+/).filter(d=>d&&!d.startsWith("dti-btn")).concat(["dti-btn"],r==="primary"?["dti-btn-primary"]:[],a.includes("dti-btn-danger")?["dti-btn-danger"]:[]).join(" ");return e(vi,{variant:r,...n===void 0?{}:{size:n},...o,...l?{className:l}:{}})}function ve({label:t,onClick:a,primary:r,busyLabel:n}){const[o,s]=p.useState(!1),[l,d]=p.useState("");return e("span",{className:"dti-action"},e(q,{className:"dti-btn"+(r?" dti-btn-primary":"")+" dti-btn-sm",type:"button",disabled:o,onClick:async()=>{s(!0),d("");try{await a()}catch(h){d(h.message||String(h))}finally{s(!1)}}},o?n||"\u2026":t),l?e("span",{className:"dti-action-error"},l):null)}function Ge({message:t,code:a,onRetry:r}){const n=a==="host_not_ready"?i("hostNotReady"):i("loadFailed",{message:t});return e("div",{className:"dti-banner dti-banner-err dti-error-banner",role:"alert"},e("span",{className:"dti-banner-text"},n),r?e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:r},i("retry")):null)}function Ei(t){const a=String(t&&t.kind||"");return a==="ended"?i("noticeTextEnded"):a==="failed"?i("noticeTextFailed",{count:Number(t.errorCount)||0}):a==="succeeded"?i("noticeTextSucceeded"):a==="paused"?i("noticeTextPaused"):a==="stale"?i("noticeTextStale",{hours:Number(t.hours)||0}):String(t&&t.detail||"")}function Fi(t){const a=t&&(t.runAt||t.completedAt);if(!a)return Ei(t);const r=Ni(a);if(t.kind!=="failed")return r;const n=Number(t.errorCount)||0;return n>0?r+" \xB7 "+i("noticeTextFailed",{count:n}):r}function Ue({shown:t,total:a,hasMore:r,onMore:n,busy:o}){return e("div",{className:"dti-pager"},e("span",{className:"dti-card-meta"},t+" / "+a),r?e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:n,disabled:o===!0},i(o===!0?"loading":"loadMore")):null)}function yt({state:t,onRetry:a,skeleton:r,children:n}){if(t.status==="loading")return r||e(Li,{rows:3});if(t.status==="error"){if(t.data!=null)return e("div",{className:"dti-state-with-error"},e(Ge,{message:t.error,code:t.code,onRetry:a}),n(t.data));const o=t.code==="host_not_ready"?i("hostNotReady"):i("loadFailed",{message:t.error});return e("div",{className:"dti-error"},e("div",{className:"dti-error-text"},o),e(q,{className:"dti-btn",type:"button",onClick:a},i("retry")))}return n(t.data)}function Ii({version:t,onRetry:a}){const r=Q("/summary",t),n=r.data&&r.data.health?r.data.health:null,o=r.status==="error"?String(r.error||""):"",[s,l]=p.useState(!1);p.useEffect(()=>{o||l(!1)},[o]);const[d,h]=p.useState(()=>{try{const b=typeof localStorage<"u"?localStorage.getItem("dti.banners.issues.dismissed"):null,v=b?JSON.parse(b):[];return Array.isArray(v)?v:[]}catch{return[]}}),u=b=>String(b&&b.taskId||"")+"|"+String(b&&b.startedAt||"")+"|"+String(b&&b.status||""),m=[];n&&n.unavailable&&m.push(e("div",{key:"unavailable",className:"dti-banner dti-banner-warn"},e("span",{className:"dti-banner-text"},i("bannerScheduleUnavailable"))));const N=n&&Array.isArray(n.recentIssues)?n.recentIssues:[],x=new Set(d),y=N.filter(b=>!x.has(u(b)));return N.length>0&&y.length>0&&m.push(e("div",{key:"issues",className:"dti-banner dti-banner-warn"},e("span",{className:"dti-banner-text"},i("bannerRecentIssues",{count:N.length})),e("button",{type:"button",className:"dti-banner-close","aria-label":i("dismissBanner"),title:i("dismissBanner"),onClick:()=>{const b=N.map(u);h(b);try{typeof localStorage<"u"&&localStorage.setItem("dti.banners.issues.dismissed",JSON.stringify(b))}catch{}}},"\xD7"))),o&&!s&&m.push(e("div",{key:"load",className:"dti-banner dti-banner-err"},e("span",{className:"dti-banner-text"},o),a?e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:a},i("retry")):null,e("button",{type:"button",className:"dti-banner-close","aria-label":i("dismissBanner"),title:i("dismissBanner"),onClick:()=>l(!0)},"\xD7"))),m.length===0?null:e("div",{className:"dti-banners"},m)}function Ve({title:t,hint:a,icon:r}){return e("div",{className:"dti-empty"},r?e("div",{className:"dti-empty-icon"},r):null,e("div",{className:"dti-empty-title"},t),a?e("div",{className:"dti-empty-hint"},a):null)}function Zt({label:t,value:a,hint:r,tone:n,size:o,onClick:s}){const l=e("div",{className:"dti-stat"+(s?" dti-stat-link":"")},e("div",{className:"dti-stat-label"},t),e("div",{className:"dti-stat-value"+(o==="sm"?" dti-stat-value-sm":"")+(n?" dti-stat-"+n:"")},String(a)),r?e("div",{className:"dti-stat-hint"},r):null);return s?e("button",{type:"button",className:"dti-stat-btn",onClick:s},l):l}function Oi(t){try{const a=typeof document<"u"&&document.getElementById("dti-anchor-"+t);a&&typeof a.scrollIntoView=="function"&&a.scrollIntoView({behavior:"smooth",block:"start"})}catch{}}function Re(t){const a=Number(t)||0;if(a<=0)return"\u2014";if(a<1e3)return a+"ms";const r=Math.round(a/1e3);return r<60?r+"s":Math.floor(r/60)+"m "+r%60+"s"}function Pi(t){return t.kind==="succeeded"?i("success"):t.kind==="failed"?i("failed"):t.kind==="stale"?i("noticeStale"):t.kind==="never"?i("noticeNever"):t.kind==="paused"?i("paused"):t.kind==="ended"?i("ended"):i("status")}function Yt(t){const{value:a,onChange:r,onBlur:n,placeholder:o,disabled:s,ariaLabel:l,invalid:d,className:h,maxLength:u}=t,m=p.useRef(null),N=typeof u=="number"?u:void 0;p.useEffect(()=>{const b=m.current;if(b==null)return;const v=a??"";document.activeElement!==b&&b.innerText!==v&&(b.innerText=v)},[a]);const x=b=>(b.innerText??"").replace(/\r\n?/g,`
`),y=b=>{let v=x(b);if(N!==void 0&&Array.from(v).length>N){v=Array.from(v).slice(0,N).join(""),b.innerText=v;const T=document.createRange();T.selectNodeContents(b),T.collapse(!1);const M=window.getSelection();M&&(M.removeAllRanges(),M.addRange(T))}v.length===0&&b.innerHTML!==""&&(b.innerHTML=""),r(v)};return e("div",{ref:m,className:h,contentEditable:s===!0?"false":"true",role:"textbox","aria-multiline":"true","aria-label":l,"aria-invalid":d?"true":void 0,"data-placeholder":o,spellCheck:!1,suppressContentEditableWarning:!0,onInput:b=>y(b.currentTarget),onBlur:b=>{y(b.currentTarget),typeof n=="function"&&n()},onPaste:b=>{const v=b.clipboardData?b.clipboardData.getData("text/plain"):void 0;if(typeof v!="string")return;b.preventDefault();const T=window.getSelection();if(T===null||T.rangeCount===0)return;T.deleteFromDocument();const M=T.getRangeAt(0),O=document.createTextNode(v);M.insertNode(O),M.setStartAfter(O),M.collapse(!0),T.removeAllRanges(),T.addRange(M),y(b.currentTarget)}})}function Li({rows:t}){const a=Number(t)||3,r=[];for(let n=0;n<a;n+=1)r.push(e("div",{key:String(n),className:"dti-skeleton-row"},e("div",{className:"dti-skeleton-bar dti-skeleton-lg"}),e("div",{className:"dti-skeleton-bar dti-skeleton-sm"})));return e("div",{className:"dti-skeleton","aria-hidden":"true"},r)}function R({width:t,height:a,radius:r,className:n}){const o={};return t!=null&&(o.width=t),a!=null&&(o.height=a),r!=null&&(o.borderRadius=r),e("div",{className:"dti-skel-block"+(n?" "+n:""),style:Object.keys(o).length?o:void 0})}function ye({children:t}){return e("div",{className:"dti-skel","aria-busy":"true"},e("span",{className:"dti-skel-label",role:"status","aria-live":"polite"},i("loading")),t)}function wt({className:t,children:a}){return e("div",{className:t+" dti-skel-row","aria-hidden":"true"},a)}function Kt({count:t}){const a=[];for(let r=0;r<t;r+=1)a.push(e(wt,{key:"brief"+r,className:"dti-brief-card"},e("span",{className:"dti-brief-top"},e(R,{width:22,height:22,radius:6}),e(R,{width:52,height:18,radius:999}),e(R,{width:44,height:12}),e("span",{className:"dti-brief-spacer"}),e(R,{width:48,height:12})),e(R,{width:"62%",height:16}),e(R,{width:"92%",height:12}),e(R,{width:"76%",height:12})));return e("div",{className:"dti-brief-list"},a)}function Hi({railOpen:t=!0}){const a=e("div",{className:"dti-filter-row dti-board-filter","aria-hidden":"true"},[0,1,2].map(l=>e(R,{key:"filter"+l,width:62,height:26,radius:999})),e(R,{width:92,height:26,radius:999}),e(R,{width:96,height:26,radius:999})),r=[];for(let l=0;l<5;l+=1)r.push(e("div",{key:"stat"+l,className:"dti-stat dti-skel-row","aria-hidden":"true"},e(R,{width:"46%",height:11}),e(R,{width:"68%",height:22}),e(R,{width:"58%",height:11})));const n=(l,d)=>{const h=[];for(let u=0;u<d;u+=1)h.push(e("div",{key:l+u,className:"dti-health-row"},e(R,{width:"56%",height:11}),e(R,{width:44,height:10,className:"dti-card-meta"})));return h},o=(l,d,h)=>e("div",{key:l,className:"dti-railpanel dti-skel-row","aria-hidden":"true"},e("div",{className:"dti-railpanel-head"},e(R,{width:70,height:12}),e(R,{width:14,height:12})),d?e("div",{className:"dti-health-grid"},e(R,{width:28,height:11}),e(R,{width:"76%",height:11})):null,h),s=e("aside",{className:"dti-rail","aria-hidden":"true"},o("health",!0,n("issue",3)),o("notices",!1,n("notice",2)));return e(ye,null,e("div",{className:"dti-board-head"},a,e("div",{className:"dti-stats dti-stats-full","aria-hidden":"true"},r)),e("div",{className:"dti-split","data-rail":t===!0?"open":"closed"},e("div",{className:"dti-split-main"},e("div",{className:"dti-reports-page"},e("div",{"aria-hidden":"true"},e(Kt,{count:5})))),e("div",{className:"dti-split-rail",hidden:t!==!0},s)))}function ji(){const t=[];for(let a=0;a<6;a+=1)t.push(e(wt,{key:"row"+a,className:"dti-task-row"},e(R,{width:16,height:16,radius:4}),e(R,{width:32,height:32,radius:8}),e(R,{width:"78%",height:13}),e(R,{width:"64%",height:11}),e(R,{width:"56%",height:11}),e(R,{width:56,height:22,radius:999})));return e(ye,null,e("div",{className:"dti-page-body"},e("div",{className:"dti-filter-row","aria-hidden":"true"},[0,1,2].map(a=>e(R,{key:"chip"+a,width:58,height:26,radius:999})),e(R,{width:220,height:26,radius:8})),e("div",{className:"dti-table"},e("div",{className:"dti-table-head","aria-hidden":"true"},e(R,{width:14,height:14,radius:4}),e(R,{width:24,height:12}),e(R,{width:"70%",height:11}),e(R,{width:"64%",height:11}),e(R,{width:"58%",height:11}),e(R,{width:44,height:11})),t)))}function Jt(){return e(wt,{className:"dti-card dti-run-row"},e("div",{className:"dti-run-summary"},e("div",{className:"dti-run-main"},e("div",{className:"dti-run-titleline"},e(R,{width:168,height:12}),e(R,{width:52,height:16,radius:999})),e("div",{className:"dti-run-metaline"},e(R,{width:86,height:10}),e(R,{width:58,height:10}),e(R,{width:104,height:10}))),e("div",{className:"dti-run-headactions"},e(R,{width:64,height:26,radius:999}))))}function qi(){const t=[];for(let a=0;a<5;a+=1)t.push(e(Jt,{key:"run"+a}));return e(ye,null,e("div",{className:"dti-run-flat","aria-hidden":"true"},t))}function Bi(){return e(ye,null,e("div",{className:"dti-reports-page"},e("div",{"aria-hidden":"true"},e(Kt,{count:4}))))}function $t(){const t=[];for(let a=0;a<4;a+=1)t.push(e(Jt,{key:"line"+a}));return e(ye,null,e("div",{className:"dti-detail-pane"},t))}function Wi(){const t=(n,o,s)=>e("div",{key:"story"+n+"-"+o,className:"dti-skel-story"},e(R,{width:o%2===0?"92%":"84%",height:12}),...Array.from({length:s},(l,d)=>e(R,{key:"l"+n+"-"+o+"-"+d,width:d===s-1?"62%":"96%",height:9}))),a=[[5,4,3,5,3,4],[4,5,4,3,4,4],[5,3,4,5,3,4],[4,4,5,3,4,3]],r=n=>e("div",{key:"col"+n,className:"dti-skel-column"},e(R,{width:n===0?"52%":"64%",height:15,className:"dti-skel-coltitle"}),...a[n].map((o,s)=>t(n,s,o)));return e(ye,null,e("div",{className:"dti-report-frame dti-report-frame-page dti-skel-frame","aria-hidden":"true"},e("div",{className:"dti-skel-masthead"},e(R,{width:"54%",height:34,className:"dti-skel-title"}),e(R,{width:"30%",height:10}),e(R,{width:"22%",height:9})),e("div",{className:"dti-skel-columns"},r(0),r(1),r(2),r(3))))}function Gi(t){const a=Date.parse(t&&t.createdAt)||Date.parse(String(t&&t.date||"")+"T08:00:00");if(!Number.isFinite(a))return i("dateAgo",{date:String(t&&t.date||"")});const r=Math.max(0,Math.floor((Date.now()-a)/6e4));return r<1?i("justNow"):r<60?i("minutesAgo",{n:r}):r<1440?i("hoursAgo",{n:Math.floor(r/60)}):r<43200?i("daysAgo",{n:Math.floor(r/1440)}):i("dateAgo",{date:String(t&&t.date||"")})}function Ui({version:t,days:a,onOpen:r,onGotoTasks:n}){const o=a||"0",{state:s,loadMore:l,reload:d,loadingMore:h}=Rt("/reports?days="+o,t,"reports",20),u=new Date().toISOString().slice(0,10),m=[];if(s.status==="loading")m.push(e(Bi));else if(s.status==="error"&&m.push(e(Ge,{message:s.error,code:s.code,onRetry:d})),s.items.length===0)s.status!=="error"&&m.push(e("div",{className:"dti-empty"},e("div",{className:"dti-empty-icon"},"\u25F7"),e("div",{className:"dti-empty-title"},i("listEmpty")),e("div",{className:"dti-empty-hint"},i("listHint")),e("div",{className:"dti-empty-actions"},e(q,{className:"dti-btn dti-btn-primary",type:"button",onClick:()=>n&&n()},i("viewTasks")+" \u2192"))));else{const N=(Y[J()]||Y.zh).categories||{},x=s.items.map(y=>{const b=y.category||"daily";return e("button",{key:y.key||y.date,type:"button",className:"dti-brief-card"+(y.date===u?" dti-report-today":""),title:y.title||y.date,onClick:()=>r(y.key||y.date)},e("span",{className:"dti-brief-top"},e(He,{category:b}),e("span",{className:"dti-brief-kind"},N[b]||b),e("span",{className:"dti-cat"},i("scheduled")),e("span",{className:"dti-brief-spacer"}),e("span",{className:"dti-brief-time"},Gi(y)),e("span",{className:"dti-brief-open","aria-hidden":"true"},"\u2197")),e("span",{className:"dti-brief-title"},y.title||y.date),e("span",{className:"dti-brief-summary"},y.summary||i("items",{count:y.items})))});m.push(e("div",{className:"dti-brief-list"},...x)),m.push(e(Ue,{shown:s.items.length,total:s.total,hasMore:s.hasMore,onMore:l,busy:h}))}return e("div",{className:"dti-reports-page"},m)}function Vi({date:t,onBack:a}){const[r,n]=p.useState({status:"loading",html:"",error:""});p.useEffect(()=>{let u=!0;return n({status:"loading",html:"",error:""}),fetch(Pe+"/report/html?date="+encodeURIComponent(t),{headers:{accept:"text/html"}}).then(m=>m.ok?m.text():Promise.reject(new Error("HTTP "+m.status))).then(m=>{u&&n({status:"ready",html:m,error:""})}).catch(m=>{u&&n({status:"error",html:"",error:m&&m.message?m.message:String(m)})}),()=>{u=!1}},[t]);const o=r.html,s=r.error,[l,d]=p.useState(""),h=async()=>{d("");try{await $("/report/open",{date:t})}catch(u){d(u&&u.message?u.message:String(u))}};return e("div",{className:"dti-report-detail"},e("div",{className:"dti-report-detail-bar"},e(q,{className:"dti-btn",type:"button",onClick:a},"\u2190 "+i("back")),e("span",{className:"dti-detail-spacer","aria-hidden":"true"}),l?e("span",{className:"dti-action-error"},l):null,e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:h,title:i("openHtml")},i("openHtml"))),s?e("div",{className:"dti-error"},e("div",{className:"dti-error-text"},i("loadFailed",{message:s}))):r.status==="loading"?e(Wi):e("iframe",{className:"dti-report-frame dti-report-frame-page",srcDoc:o,title:t}))}function Zi({version:t,inRail:a}){const r=Q("/notices",t);if(!r.data)return null;const o=(Array.isArray(r.data?.notices)?r.data.notices:[]).filter(u=>u.kind!=="succeeded"),s=o.slice(0,4),l=o.length-s.length,d=(u,m)=>{const N=u.runAt||u.completedAt;return e("div",{key:u.kind+"-"+m,className:"dti-notice-row","data-level":u.level||"info"},e("span",{className:"dti-notice-dot","aria-hidden":"true"}),e("div",{className:"dti-notice-main"},e("div",{className:"dti-notice-line"},e("span",{className:"dti-notice-title",title:u.title},u.title),e("span",{className:"dti-notice-state"},Pi(u)),N?e("span",{className:"dti-notice-time"},dt(N)):null),e("div",{className:"dti-notice-detail"},Fi(u))))},h=s.length===0?e("div",{className:"dti-empty-hint"},i("noticesEmpty")):e("div",{className:"dti-notice-list"},s.map(d));return e("div",{className:a?"dti-notices dti-notices-inrail":"dti-notices"},a?null:e("div",{className:"dti-section-label"},i("notices")),h,l>0?e("div",{className:"dti-notice-more"},i("noticeMore",{count:l})):null)}function Yi({health:t,inRail:a,openSession:r,reportCount:n}){const o=p.useRef(null),[s,l]=p.useState(null);if(p.useEffect(()=>{if(!s)return;const f=z=>{const V=z.target;V&&V.closest&&(V.closest(".dti-issue-pop")||V.closest(".dti-health-issue")||V.closest(".dti-health-link"))||l(null)},k=z=>{z.key==="Escape"&&l(null)},_=()=>l(null);return document.addEventListener("mousedown",f),document.addEventListener("keydown",k),window.addEventListener("scroll",_,!0),window.addEventListener("resize",_,!0),()=>{document.removeEventListener("mousedown",f),document.removeEventListener("keydown",k),window.removeEventListener("scroll",_,!0),window.removeEventListener("resize",_,!0)}},[s]),!t||typeof t!="object")return null;const d=t.counts&&typeof t.counts=="object"?t.counts:{},h=Array.isArray(t.recentIssues)?t.recentIssues:[],u=Array.isArray(t.nextRuns)?t.nextRuns:[],m=Number(t.total)||0,N=Number(t.windowDays)||0,x=t.scheduler&&typeof t.scheduler=="object"?t.scheduler:null,y=Math.max(0,Number(n)||0),b=Y[J()].state||{},v=f=>b[f==="blocked_requires_user"?"needs_user":f==="unknown_after_restart"?"unknown":f==="skipped_overlap"?"skipped":f]||f,T=f=>f==="failed"||f==="timed_out"||f==="unknown_after_restart"?"bad":f==="missed"||f==="blocked_requires_user"?"warn":null,M=(Number(d.running)||0)+(Number(d.queued)||0)+(Number(d.starting)||0),E=[["succeeded",Number(d.succeeded)||0],["failed",Number(d.failed)||0],["running",M],["timed_out",Number(d.timed_out)||0],["missed",Number(d.missed)||0],["needs_user",Number(d.blocked_requires_user)||0],["unknown",(Number(d.unknown_after_restart)||0)+(Number(d.unknown)||0)]].filter(([,f])=>f>0).map(([f,k])=>(b[f]||f)+" "+k).join(" \xB7 "),A=x!==null&&x.state==="active",I=f=>{const k=f.currentTarget.getBoundingClientRect(),_=380,z=240,V=9,P=10,W=Math.min(_,Math.max(z,window.innerWidth-24));let K=k.left-V-W,c;return K<8?(K=Math.max(8,Math.min(k.left,window.innerWidth-W-8)),c=k.bottom+12):c=Math.max(8,k.top-P),{left:K,top:c,width:W}},F=(f,k,_)=>{if(_&&_.stopPropagation&&_.stopPropagation(),s&&s.kind==="issue"&&s.index===k){l(null);return}l({kind:"issue",issue:f,index:k,...I(_)})},L=f=>{if(f&&f.stopPropagation&&f.stopPropagation(),s&&s.kind==="scheduler"){l(null);return}l({kind:"scheduler",...I(f)})},U=()=>{if(!x||x.state==="unavailable")return i("schedulerDetailUnavailable");if(x.state==="standby")return i("schedulerDetailStandby");const f=x.lastFiredAt?dt(x.lastFiredAt):"";return f?x.state==="stopped"?i("schedulerDetailStopped",{value:f,cycle:Number(x.minCycleHours)||0}):i("schedulerDetailActive",{value:f}):i("schedulerDetailUnavailable")},D=a?[]:[e("div",{className:"dti-section-label"},i("runHealth"))];if(D.push(e("div",{className:"dti-health-section"},e("div",{className:"dti-health-grid"},e("span",{className:"dti-health-key"},i("healthRuns")),e("span",{className:"dti-health-val"},E||i("noRunRecord")),e("span",{className:"dti-health-key"},i("healthReports")),e("span",{className:"dti-health-val"},i("healthReportsDone",{count:y})),e("span",{className:"dti-health-key"},i("scheduler")),x!==null?e("span",{className:"dti-health-val dti-health-link"+(A?"":" dti-health-bad"),role:"button",tabIndex:0,"aria-expanded":s&&s.kind==="scheduler"?"true":"false",title:i("scheduler"),onClick:L,onKeyDown:f=>{(f.key==="Enter"||f.key===" "||f.key==="Spacebar")&&(f.preventDefault(),L(f))}},i(A?"schedulerOk":"schedulerBad")):e("span",{className:"dti-health-val"},"\u2014")))),D.push(e("div",{className:"dti-health-section"},e("div",{className:"dti-health-title"},i("recentIssues")),h.length>0?h.map((f,k)=>{const _=T(f.status);return e("div",{key:String(k),className:"dti-health-row dti-health-issue",role:"button",tabIndex:0,"aria-expanded":s&&s.kind==="issue"&&s.index===k?"true":"false",title:i("recentIssues"),onClick:z=>F(f,k,z),onKeyDown:z=>{(z.key==="Enter"||z.key===" "||z.key==="Spacebar")&&(z.preventDefault(),F(f,k,z))}},e("span",{className:"dti-health-dot","data-tone":_||void 0}),e("span",{className:"dti-health-name"},f.title||f.taskId||"\u2014"),e("span",{className:"dti-health-status","data-tone":_||void 0},v(f.status)),f.recoveredByRunId?e("span",{className:"dti-health-recovered"},i("healthRecovered")):null)}):e("div",{className:"dti-health-empty"},m>0?N>0?i("healthNoIssues",{count:N}):i("healthNoIssuesAll"):i("noRunRecord")))),D.push(e("div",{className:"dti-health-section"},e("div",{className:"dti-health-title"},i("nextRuns")),u.length>0?u.map((f,k)=>e("div",{key:String(k),className:"dti-health-row"},e("span",{className:"dti-health-name"},f.title||f.id),e("span",{className:"dti-card-meta",title:he(f.nextRunAt)},Si(f.nextRunAt)))):e("div",{className:"dti-health-empty"},i("nextRunsEmpty")))),s){const f={left:s.left+"px",top:s.top+"px",width:s.width+"px"};if(s.kind==="scheduler")D.push(e("div",{className:"dti-issue-pop",role:"dialog",style:f},e("div",{className:"dti-issue-pop-body"},e("div",{className:"dti-issue-pop-head"},e("span",{className:"dti-issue-pop-title"},i("scheduler"))),e("div",{className:"dti-issue-pop-meta"},i(A?"schedulerOk":"schedulerBad")),e("div",{className:"dti-issue-pop-text"},U()))));else{const k=s.issue||{},_=Array.isArray(k.errors)?k.errors:[];D.push(e("div",{className:"dti-issue-pop",role:"dialog",style:f},e("div",{className:"dti-issue-pop-body"},e("div",{className:"dti-issue-pop-head"},e("span",{className:"dti-issue-pop-title"},k.title||k.taskId||"\u2014")),e("div",{className:"dti-issue-pop-meta"},v(k.status||"")+" \xB7 "+i("errors",{count:Number(k.errorCount)||0})+" \xB7 "+(k.startedAt?he(k.startedAt):"\u2014")),_.length===0?e("div",{className:"dti-issue-pop-empty"},i("noRunRecord")):e("div",{className:"dti-issue-pop-errors"},_.map((z,V)=>e("div",{key:"err"+V,className:"dti-issue-err"},z.tool||z.call||z.code?e("div",{className:"dti-issue-errhead"},z.tool?e("span",{className:"dti-issue-errtool"},z.tool):null,z.call?e("span",{className:"dti-issue-errcall",title:String(z.call)},String(z.call)):null,z.code?e("code",{className:"dti-issue-errcode"},String(z.code)):null):null,e("div",{className:"dti-issue-errmsg"},String(z.message||""))))),k.sessionId&&r?e("div",{className:"dti-issue-pop-actions"},e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>{l(null),r(String(k.sessionId))}},i("openSession"))):null)))}}return e("div",{ref:o,className:a?"dti-health dti-health-inrail":"dti-health"},D)}function Xt({id:t,title:a,meta:r,action:n,open:o,onToggle:s,children:l}){return e("section",{className:"dti-railpanel",id:t,"data-collapsed":o===!0?"false":"true"},e("div",{className:"dti-railpanel-head"},e("button",{type:"button",className:"dti-railpanel-toggle","aria-expanded":o===!0?"true":"false","aria-controls":t+"-body",title:i(o===!0?"collapsePanel":"expandPanel"),onClick:s},e("span",null,a),e(Ft,{size:14,className:"dti-railpanel-chevron"})),r||null,n||null),e("div",{id:t+"-body",className:"dti-railpanel-body",hidden:o!==!0},l))}function Ki({version:t,days:a,onGotoTasks:r,onGotoRuns:n,openSession:o}){const s=Q("/summary"+(a&&a!=="0"?"?days="+a:""),t),[l,d]=ut("dti.panel.health",!0),[h,u]=ut("dti.panel.notices",!0),m=s.data&&s.data.health?s.data.health:null,N=a&&a!=="0"?i("healthWindowDays",{count:Number(a)}):i("healthWindowAll");return e("aside",{className:"dti-rail"},e(Xt,{id:"dti-panel-health",title:i("runHealth"),meta:e("span",{className:"dti-health-window"},N),action:n?e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:n},i("healthViewRuns")):null,open:l,onToggle:()=>d(!l)},m?e(Yi,{health:m,inRail:!0,openSession:o,reportCount:s.data&&s.data.reportCount}):e("div",{className:"dti-empty-hint"},i("loading"))),e(Xt,{id:"dti-anchor-notices",title:i("notices"),open:h,onToggle:()=>u(!h)},e(Zi,{version:t,inRail:!0})))}function Ji({version:t,days:a,onGotoTasks:r}){const n="/summary"+(a&&a!=="0"?"?days="+a:""),o=Q(n,t);return e(yt,{state:o,onRetry:()=>location.reload()},s=>{const l=[{label:i("reports"),value:s.reportCount,hint:s.latestReport||"\u2014",jump:"reports"},{label:i("latestItems"),value:s.latestReportItems,hint:i("items",{count:s.latestReportItems}),jump:"reports"},{label:i("taskTotal"),value:s.taskCount,hint:i("enabledTasks")+" "+s.enabledTasks,jump:"tasks"},{label:i("totalRuns"),value:s.runCount,hint:i("success")+" "+s.successCount+" \xB7 "+i("failed")+" "+s.failureCount,jump:"heatmap"},{label:i("totalErrors"),value:s.totalErrors,hint:i("todayReport")+" "+s.todayRuns,tone:s.totalErrors>0?"err":"",jump:"notices"}];return e("div",{className:"dti-stats dti-stats-full"},l.map(d=>e(Zt,{key:d.label,label:d.label,value:d.value,hint:d.hint,tone:d.tone,onClick:d.jump==="tasks"&&r?r:()=>Oi(d.jump)})))})}function $i({version:t,days:a,onOpenReport:r,onGotoTasks:n}){return e("div",{className:"dti-page-body"},e("div",{id:"dti-anchor-reports"},e(Ui,{version:t,days:a,onOpen:r,onGotoTasks:n})))}function Xi({version:t}){const a=Q("/heatmap?year=1",t),r=p.useRef(null),[n,o]=p.useState(null);if(!a.data)return null;const s=Array.isArray(a.data?.cells)?a.data.cells:[];if(s.length===0)return null;const l=a.data?.summary||s.reduce((c,S)=>(c.total+=S.total||0,c.success+=S.success||0,c.failed+=S.failed||0,c),{total:0,success:0,failed:0}),d=(()=>{const c=[...new Set(s.filter(H=>H.total>0).map(H=>H.total))].sort((H,j)=>H-j);if(c.length===0)return{level:()=>0,span:()=>""};if(c.length===1){const H=c[0]<=1?1:c[0]<=3?2:c[0]<=6?3:4;return{level:j=>j>0?H:0,span:j=>j===H?i("heatSpanSingle",{count:c[0]}):""}}const S=[1,2,3].map(H=>c[Math.max(0,Math.floor(H*c.length/4)-1)]),C=H=>{if(H<=0)return 0;let j=1;for(const ee of S)H>ee&&(j+=1);return Math.min(4,j)};return{level:C,span:H=>{const j=c.filter(le=>C(le)===H);if(j.length===0)return"";const ee=j[0];if(H===4)return i("heatSpanOpen",{from:ee});const se=j[j.length-1];return ee===se?i("heatSpanSingle",{count:ee}):i("heatSpan",{from:ee,to:se})}}})(),h=c=>d.level(c),u=c=>d.span(c),m=c=>"dti-heat-cell dti-heat-l"+h(c.total)+(c.failed>0?" dti-heat-fail":"")+(c.future&&c.total===0?" dti-heat-future":""),x=(c=>(new Date(c+"T00:00:00").getDay()+6)%7)(s[0].date),y=[];for(let c=0;c<x;c+=1)y.push(null);s.forEach(c=>y.push(c));const b=Math.ceil(y.length/7),v=new Date(s[0].date+"T00:00:00"),T=new Date(v);T.setDate(v.getDate()-x);const M=Y[J()].monthsShort||[],O=v.getMonth(),E=[];let A=-1,I=-99;for(let c=0;c<b;c+=1){const S=new Date(T);S.setDate(T.getDate()+c*7);const C=S.getMonth(),G=C!==A;G&&(A=C);const H=c===0&&C!==O,j=c-I>=3,ee=G&&!H&&j;ee&&(I=c),E.push({key:c,label:ee?M[C]||String(C+1):""})}const F=Y[J()].heatWeekdays||["","","","","","",""],L=(()=>{const c=s[0].date,S=s[s.length-1].date,C=G=>G.slice(0,4)+"."+G.slice(5,7);return C(c)+" \u2013 "+C(S)})(),U=Y[J()].weekdayShort||[],D=c=>String(c).padStart(2,"0"),f=c=>{const S=new Date(c.date+"T00:00:00"),C=U[S.getDay()]||"";return J()==="zh"?S.getFullYear()+"\u5E74"+(S.getMonth()+1)+"\u6708"+S.getDate()+"\u65E5 "+C:C+" "+S.getFullYear()+"-"+D(S.getMonth()+1)+"-"+D(S.getDate())},k=c=>{if(c.future&&c.total===0)return i("heatFuture");if(c.total===0)return i("heatNoRuns");const S=[c.total+" "+i("totalRuns")];return c.success>0&&S.push(c.success+" "+i("success")),c.failed>0&&S.push(c.failed+" "+i("failed")),S.join(" \xB7 ")},_=(c,S)=>{const C=r.current;if(!C)return;const G=S.currentTarget.getBoundingClientRect(),H=C.getBoundingClientRect(),j=110,ee=Math.min(Math.max(G.left-H.left+G.width/2,j),Math.max(j,H.width-j));o({cell:c,left:ee,top:G.top-H.top-7})},z={gridTemplateColumns:"repeat("+b+", minmax(0, 1fr))"},V=[];E.forEach(c=>{c.label&&V.push(e("span",{key:"m"+c.key,className:"dti-heat-month",style:{gridColumn:c.key+1}},c.label))});const P=[];F.forEach((c,S)=>{c&&P.push(e("span",{key:"w"+S,className:"dti-heat-weekday",style:{gridRow:S+1}},c))});const W=[];for(let c=0;c<b;c+=1)for(let S=0;S<7;S+=1){const C=y[c*7+S];C&&W.push(e("div",{key:C.date,className:m(C),style:{gridColumn:c+1,gridRow:S+1},onMouseEnter:G=>_(C,G),"aria-label":C.date}))}const K=[];return l.failed>0&&K.push(e("span",{key:"fk",className:"dti-heat-key"},e("span",{className:"dti-heat-failbox"}),i("hasFailure"))),K.push(e("span",{key:"ll",className:"dti-heat-legendlabel"},i("less"))),[0,1,2,3,4].forEach(c=>K.push(e("span",{key:"l"+c,className:"dti-heat-sample dti-heat-l"+c,title:c===0?i("heatNoRuns"):u(c)}))),K.push(e("span",{key:"lm",className:"dti-heat-legendlabel"},i("heatMore"))),e("div",{className:"dti-heat",ref:r},e("div",{className:"dti-heat-head"},e("div",{className:"dti-heat-headtit"},e("span",{className:"dti-heat-title"},i("heatmap")),e("span",{className:"dti-heat-sub"},i("heatmapYear",{year:(s[0].date||"").slice(0,4)}))),e("div",{className:"dti-heat-stats"},e("span",{className:"dti-heat-stat"},e("span",{className:"dti-heat-dot dti-heat-dot-ok","aria-hidden":"true"}),e("b",null,String(l.success)),i("success")),e("span",{className:"dti-heat-stat"},e("span",{className:"dti-heat-dot dti-heat-dot-err","aria-hidden":"true"}),e("b",null,String(l.failed)),i("failed")),e("span",{className:"dti-heat-stat dti-heat-stat-total"},e("b",null,String(l.total)),i("totalRuns")))),e("div",{className:"dti-heat-body"},e("div",{className:"dti-heat-weekdays","aria-hidden":"true"},P),e("div",{className:"dti-heat-scroll"},e("div",{className:"dti-heat-canvas"},e("div",{className:"dti-heat-months",style:z,"aria-hidden":"true"},V),e("div",{className:"dti-heat-grid",style:z,role:"img","aria-label":i("heatmap"),onMouseLeave:()=>o(null)},W)))),e("div",{className:"dti-heat-foot"},e("span",{className:"dti-heat-range"},L),e("span",{className:"dti-heat-legend"},K)),n===null?null:e("div",{className:"dti-heat-tip",role:"tooltip",style:{left:n.left+"px",top:n.top+"px"}},e("span",{className:"dti-heat-tipdate"},f(n.cell)),e("span",{className:"dti-heat-tipmeta"},k(n.cell))))}function Ze({label:t,display:a,options:r,multiple:n,onPick:o}){const[s,l]=p.useState(!1),d=r.map(m=>m.separator===!0?{type:"separator",id:String(m.value)}:{id:String(m.value),label:m.label,...Array.isArray(m.sub)?{submenu:m.sub.map(N=>({id:String(N.value),label:N.label}))}:{}}),h=r.filter(m=>m.checked===!0).map(m=>String(m.value)),u=n?{selectedIds:h}:{selectedId:h[0]};return e("div",{className:"dti-trig-field"},e("span",{className:"dti-trig-label"},t),e(yi,{open:s,anchor:e("button",{type:"button",className:"dti-trig-btn","aria-haspopup":"menu","aria-expanded":s===!0?"true":"false","aria-label":t+"\uFF1A"+a,title:a,onClick:()=>l(m=>!m)},e("span",{className:"dti-trig-value"},a),e("span",{className:"dti-trig-caret"},"\u25BE")),items:d,...u,onSelect:m=>{o(m),n||l(!1)},onClose:()=>l(!1),align:"start",portal:!0}))}function Qt({freq:t,time:a,timeZone:r,weekdays:n,dayOfMonth:o,patch:s,disabled:l}){const d=i(t==="daily"?"freqDaily":t==="weekly"?"freqWeekly":t==="monthly"?"freqMonthly":"freqOnce"),h=e(Ze,{label:i("freqLabel"),display:d,options:[["daily","freqDaily"],["weekly","freqWeekly"],["monthly","freqMonthly"],["once","freqOnce"]].map(([v,T])=>({value:v,label:i(T),checked:t===v})),onPick:v=>s({freq:v})}),u=(Array.isArray(n)?n:[]).slice().sort((v,T)=>v-T),m=u.length===0?i("dayNone"):jt(u),N=e(Ze,{label:i("weekdays"),display:m,multiple:!0,options:[{value:"__workdays",label:i("dayWorkdays"),checked:u.join(",")==="1,2,3,4,5"},{value:"__weekend",label:i("dayWeekend"),checked:u.join(",")==="6,7"},{value:"__sep",separator:!0}].concat(ti.map(v=>({value:String(v.value),label:(Y[J()].weekdayNames||[])[v.value-1]||v.label,checked:u.includes(v.value)}))),onPick:v=>{if(v==="__workdays"){s({weekdays:[1,2,3,4,5]});return}if(v==="__weekend"){s({weekdays:[6,7]});return}const T=Number(v);if(!ti.some(O=>O.value===T))return;const M=u.includes(T)?u.filter(O=>O!==T):u.concat(T).sort((O,E)=>O-E);M.length>0&&s({weekdays:M})}}),x=Number(o),y=o==="last"?i("dayOfMonthLast"):x===1?i("dayFirst"):x===15?i("dayMidMonth"):i("dayOfMonthItem",{day:x}),b=e(Ze,{label:i("dayOfMonth"),display:y,options:[{value:"1",label:i("dayFirst"),checked:x===1},{value:"15",label:i("dayMidMonth"),checked:x===15},{value:"last",label:i("dayOfMonthLast"),checked:o==="last"},{value:"__custom",label:i("dayCustom"),checked:o!=="last"&&x!==1&&x!==15,sub:ii.map(v=>({value:String(v),label:i("dayOfMonthItem",{day:v}),checked:o!=="last"&&x===v}))}],onPick:v=>{v!=="__custom"&&s({dayOfMonth:v==="last"?"last":Number(v)})}});return e("div",{className:"dti-trig-card"+(l===!0?" dti-trig-card-off":"")},e("div",{className:"dti-trig-row"},e("div",{className:"dti-trig-pair"},h,t==="weekly"?N:null,t==="monthly"?b:null)),e("div",{className:"dti-trig-row"},e("div",{className:"dti-trig-clock"},e("div",{className:"dti-trig-field"},e("span",{className:"dti-trig-label"},i("timeLabel")),e("input",{className:"dti-input dti-input-time dti-trig-time",type:"time",value:a,disabled:l===!0,onChange:v=>s({time:v.target.value})}))),e("div",{className:"dti-trig-zone"},e(Ze,{label:i("timeZone"),display:r,options:ia.map(v=>({value:v,label:v,checked:v===r})),onPick:v=>s({timeZone:v})}))))}const ei={edit:"M4 20h4l10-10-4-4L4 16v4Zm10-14 2-2 4 4-2 2",pause:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM10 9v6M14 9v6",play:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM10 9l5 3-5 3V9Z",copy:"M9 9h9v9H9V9ZM6 15V6h9",sync:"M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6M18 4v4h-4M6 20v-4h4",hibernate:"M4 12a8 8 0 1 0 3-6.2M4 4v4h4",trash:"M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13"};function Qi({name:t}){return e("span",{className:"dti-menu-icon","aria-hidden":"true"},e("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.7","stroke-linecap":"round","stroke-linejoin":"round"},e("path",{d:ei[t]||ei.edit})))}function ea({task:t,onOpen:a,onRefresh:r}){const[n,o]=p.useState(!1),[s,l]=p.useState(""),[d,h]=p.useState(""),u=async(x,y)=>{l(y),o(!1),h("");try{if(x==="open"){a(t),l("");return}if(x==="hibernate"){await $("/task/hibernate",{id:t.id}),r&&r();return}if(x==="sync"){await $("/task/sync",{id:t.id}),r&&r();return}await $("/task/action",{id:t.id,action:x,copySuffix:x==="duplicate"?i("copySuffix"):void 0}),r&&r()}catch(b){h(b?.message||i("actionFailed")),l("")}},m=(x,y,b,v)=>e("button",{type:"button",className:"dti-menu-item"+(v?" "+v:""),onClick:b},e(Qi,{name:x}),e("span",null,y)),N=[e("button",{className:"dti-menu-btn",type:"button",title:i("more"),"aria-haspopup":"menu","aria-expanded":n?"true":"false",onClick:x=>{x.stopPropagation(),o(y=>!y)}},s||"\u22EF")];if(n){const x=[m("edit",i("editTask"),()=>u("open")),m(t.status==="active"?"pause":"play",t.status==="active"?i("pause"):i("resume"),()=>u(t.status==="active"?"pause":"resume")),m("play",i("runNow"),()=>u("run")),m("copy",i("duplicate"),()=>u("duplicate"))];t.origin==="builtin"?(x.push(e("div",{key:"sep",className:"dti-menu-sep"})),x.push(m("sync",i("syncTemplate"),()=>u("sync"))),x.push(m("hibernate",i("hibernate"),()=>u("hibernate")))):(x.push(e("div",{key:"sep",className:"dti-menu-sep"})),x.push(m("trash",i("deleteTask"),()=>{typeof window<"u"&&!window.confirm(i("deleteTaskConfirm",{title:t.title||t.id}))||u("delete","\u2026")},"dti-menu-danger"))),N.push(e("div",{className:"dti-menu",role:"menu",onClick:y=>y.stopPropagation()},x))}return d&&N.push(e("span",{className:"dti-action-error"},d)),e("div",{className:"dti-menu-wrap"},N)}function ne(t){const a=String(t&&t.category||"");return Object.prototype.hasOwnProperty.call(st,a)?a:"daily"}function ta({task:t,onOpen:a,picked:r,onPick:n,onRefresh:o}){const s=t.status==="active"?i("enabled"):t.status==="paused"?i("paused"):i("ended"),l=t.status==="active"?" dti-pill-ok":t.status==="ended"?" dti-pill-err":"",d=()=>a(t);return e("div",{className:"dti-task-row"+(r?" dti-row-picked":"")},e("input",{className:"dti-pick",type:"checkbox",checked:r===!0,"aria-label":t.title||t.id,onChange:()=>n&&n(),onClick:h=>h.stopPropagation()}),e("div",{className:"dti-task-iconcell"},e(He,{category:ne(t)})),e("div",{className:"dti-task-titleblock",role:"button",tabIndex:0,onClick:d,onKeyDown:h=>{(h.key==="Enter"||h.key===" ")&&(h.preventDefault(),d())}},e("div",{className:"dti-task-namerow"},e("span",{className:"dti-card-title"},t.title||t.id),e("span",{className:"dti-cat dti-cat-"+ne(t)},(Y[J()].categories||{})[ne(t)]||ne(t)),t.origin==="builtin"?e("span",{className:"dti-tag"},i("builtin")):null),t.description?e("div",{className:"dti-task-desc"},t.description):null),e("div",{className:"dti-task-sched"},e("div",{className:"dti-task-sched-trigger"},Nt(t)||"\u2014"),t.timeZone?e("div",{className:"dti-task-sched-zone"},t.timeZone):null),e("div",{className:"dti-task-next"},e("div",{className:"dti-task-next-at"},t.nextRunAt?he(t.nextRunAt):"\u2014"),t.nextRunAt?e("div",{className:"dti-task-next-rel"},Ti(t.nextRunAt)):null),e("div",{className:"dti-task-statuscell"},e(vt,{className:"dti-pill"+l},s),e(ea,{task:t,onOpen:a,onRefresh:o})))}const ti=[1,2,3,4,5,6,7].map(t=>({value:t,get label(){return(Y[J()].weekdayLetters||[])[t-1]||String(t)}})),ia=["Asia/Shanghai","Asia/Hong_Kong","Asia/Tokyo","Asia/Singapore","Europe/London","Europe/Paris","America/New_York","America/Los_Angeles","UTC"],aa={standard:"presetStandardName",ptc:"presetPtcName",minimal:"presetMinimalName",cordis:"presetCordisName"};function kt(t,a){const r=aa[String(t)];return r?i(r):String(a||t||"")}const ii=Array.from({length:31},(t,a)=>a+1);function ra(t){return i(t===1?"monthDayLabelStart":t===15?"monthDayLabelMid":"monthDayLabel",{day:t})}function Ya(){return[{value:"last",label:i("dayOfMonthLast")}].concat(ii.map(t=>({value:String(t),label:ra(t)})))}function ai(t){if(!t||typeof t!="object")return;const a=String(t.kind||t.cadence||""),r=String(t.time||"").length===5?String(t.time)+":00":String(t.time||""),n=String(t.timeZone||"Asia/Shanghai");if(r){if(a==="weekly"){const o=Array.isArray(t.weekdays)?t.weekdays.map(Number).filter(s=>s>=1&&s<=7).sort((s,l)=>s-l):[];return o.length>0?{kind:"weekly",weekly:{time:r,time_zone:n,weekdays:o}}:void 0}if(a==="monthly"||a==="cron"){const o=t.dayOfMonth==="last"?28:Math.min(31,Math.max(1,Number(t.dayOfMonth)||1)),[s,l]=r.split(":");return{kind:"cron",cron:{expression:l+" "+s+" "+o+" * *",time_zone:n}}}if(a==="daily")return{kind:"daily",daily:{time:r,time_zone:n}}}}function ri(t){const a=String(t&&(t.kind||t.cadence)||"daily");if(a==="weekly"){const r=Array.isArray(t.weekdays)?t.weekdays.map(Number).filter(o=>o>=1&&o<=7).sort((o,s)=>o-s):[],n=jt(r);return n?i("freqWeekly")+n:i("freqWeekly")}if(a==="monthly"||a==="cron"){const r=t.dayOfMonth;if(r==="last")return i("freqMonthly")+i("dayOfMonthLast");const n=Number(r);return Number.isFinite(n)&&n>=1&&n<=31?i("freqMonthly")+" "+i("dayOfMonthItem",{day:n}):i("freqMonthly")}return i(a==="once"||a==="at"?"freqOnce":"freqDaily")}function Nt(t){const a=ri(t),r=String(t&&t.time||"").slice(0,5);return r?a+" "+r:a}function na(t){const a=String(t||"").toLowerCase(),r=["success","passed","ok","done"].includes(a)?"succeeded":["error","errored"].includes(a)?"failed":["timeout"].includes(a)?"timed_out":["cancelled"].includes(a)?"canceled":a;return r==="succeeded"?{value:i("success"),tone:"ok"}:["failed","timed_out","canceled","blocked_requires_user","unknown_after_restart"].includes(r)?{value:i("failed"),tone:"err"}:r?{value:(Y[J()].state||{})[r]||r,tone:""}:{value:i("notRunYet"),tone:""}}function sa({stats:t,runs:a,runsLabel:r,emptyRunsLabel:n,onOpenRuns:o,onOpenSession:s,onCancelRun:l,exec:d,tech:h}){return e("div",{className:"dti-overview"},e("div",{className:"dti-stats"},(t||[]).map((u,m)=>e(Zt,{key:String(m),label:u.label,value:u.value,hint:u.hint,tone:u.tone,size:u.size}))),e("div",{className:"dti-panel"},e("div",{className:"dti-panel-head"},e("div",{className:"dti-panel-title"},r),o?e("button",{type:"button",className:"dti-linkbtn",onClick:o},i("fullRecord")+" \u203A"):null),Array.isArray(a)&&a.length>0?e("div",{className:"dti-page-body dti-recent-runs"},a.map((u,m)=>e(Mt,{key:String(u.runId||u.sessionId||m),run:u,onCancel:l,onOpenSession:s}))):e("div",{className:"dti-panel-empty"},n)),e("div",{className:"dti-panel"},e("div",{className:"dti-panel-title"},i("execEnv")),e("div",{className:"dti-env-grid"},(d||[]).map((u,m)=>e("div",{key:String(m),className:"dti-env-item"},e("div",{className:"dti-env-label"},u.label),e("div",{className:"dti-env-value"},u.value||"\u2014")))),Array.isArray(h)&&h.length>0?e("div",{className:"dti-tech-block"},e("div",{className:"dti-panel-divider"}),e("div",{className:"dti-panel-subtitle"},i("techInfo")),h.map((u,m)=>e("div",{key:String(m),className:"dti-kv"},e("span",{className:"dti-k"},u.label),e("span",{className:"dti-v"},u.value||"\u2014")))):null))}function ni({task:t,onBack:a,version:r,onChanged:n,onOpenSession:o}){const[s,l]=p.useState("overview"),d=Rt("/runs?taskId="+encodeURIComponent(t.id),r,"runs",20),h=Q("/notices",r),u=Q("/modes",0),m=Q("/workspaces",0),N=[{value:"overview",label:i("overview")},{value:"config",label:i("config")},{value:"runs",label:i("runs")},{value:"notices",label:i("notices")}];let x;if(s==="config")x=e(si,{task:t,onSaved:n});else if(s==="notices")x=e(yt,{state:h,onRetry:()=>location.reload(),skeleton:e($t)},y=>{const v=(Array.isArray(y.notices)?y.notices:[]).filter(M=>String(M.taskId||"")===String(t.id||""));if(v.length===0)return e(Ve,{title:i("noticesEmpty")});const T=M=>M==="error"?" dti-pill-err":M==="warn"?" dti-pill-warn":"";return e("div",{className:"dti-detail-pane"},v.map((M,O)=>e("div",{key:String(O),className:"dti-notice-row"},e(vt,{className:"dti-pill"+T(M.level)},M.level),e("span",{className:"dti-notice-title"},M.title),e("span",{className:"dti-card-meta"},M.detail))))});else if(s==="runs"){const y=d.state,b=y.items;y.status==="loading"&&b.length===0?x=e($t):y.status==="error"&&b.length===0?x=e("div",{className:"dti-error"},e("div",{className:"dti-error-text"},i("loadFailed",{message:y.error})),e(q,{className:"dti-btn",type:"button",onClick:()=>d.reload()},i("retry"))):b.length===0?x=e(Ve,{title:i("noRunRecord")}):x=e("div",null,y.status==="error"?e(Ge,{message:y.error,code:y.code,onRetry:()=>d.reload()}):null,e("div",{className:"dti-run-flat"},b.map((v,T)=>e(Mt,{key:String(v.runId||v.sessionId||T),run:v,onCancel:n,onOpenSession:o}))),e(Ue,{shown:b.length,total:y.total,hasMore:y.hasMore,onMore:d.loadMore,busy:d.loadingMore}))}else{const y=d.state.items,b=(Y[J()].categories||{})[t.category]||t.category||"\u2014",v=t.origin==="builtin"?i("originBuiltin"):t.origin==="custom"?i("originCustom"):"\u2014",T=(u.data&&Array.isArray(u.data.modes)?u.data.modes:[]).find(f=>String(f.id)===String(t.mode)),M=t.mode?kt(t.mode,T&&(T.title||T.id)):i("autoMode"),O=m.data&&Array.isArray(m.data.workspaces)?m.data.workspaces:[],E=m.data&&typeof m.data.defaultWorkspace=="string"?m.data.defaultWorkspace:"",A=E?O.find(f=>String(f.id)===E):void 0,I=t.workspaceTitle||t.workspace||(A?String(A.title||A.path||E)+"\uFF08"+i("defaultTag")+"\uFF09":i("followDefault")),F=t.state==="dormant",L=F?i("notAdded"):t.status==="active"?i("enabled"):t.status==="ended"?i("ended"):i("paused"),U=F?i("noRunHint"):t.status==="active"?t.nextRunAt?he(t.nextRunAt):i("notRunYet"):t.status==="paused"?i("paused"):i("noRunHint"),D=F?{value:i("notRunYet"),tone:""}:na(t.lastDeliveryStatus||(t.lastDelivery?t.lastDelivery.status:""));x=e(sa,{stats:[{label:i("status"),value:L,hint:v,size:"sm"},{label:i("nextRun"),value:U,hint:t.status==="active"?"":i("noAutoRun"),size:"sm"},{label:i("lastResult"),value:D.value,tone:D.tone,hint:t.lastDelivery?he(t.lastDelivery.deliveredAt):i("resultAfterRun"),size:"sm"},{label:i("schedule"),value:ri(t),hint:[t.time,t.timeZone].filter(Boolean).join(" \xB7 "),size:"sm"}],runs:y.slice(0,3),runsLabel:i("recentRuns",{count:3}),emptyRunsLabel:i("noRunRecord"),onOpenRuns:()=>l("runs"),onOpenSession:o,onCancelRun:n,exec:[{label:i("runMode"),value:M},{label:i("workspace"),value:I},{label:i("category"),value:b}],tech:[{label:i("taskId"),value:t.id},{label:i("origin"),value:v},t.sourceBuiltinId?{label:i("templateId"),value:t.sourceBuiltinId}:null,{label:i("createdAtLabel"),value:t.createdAt?he(t.createdAt):""},{label:i("updatedAtLabel"),value:t.updatedAt?he(t.updatedAt):""}].filter(Boolean)})}return e("div",{className:"dti-detail"},e("div",null,e(q,{className:"dti-btn",type:"button",onClick:a},"\u2190 "+i("back"))),e("div",{className:"dti-detail-head"},e("div",{className:"dti-detail-titlerow"},e("div",{className:"dti-detail-identity"},e(He,{category:ne(t),size:"lg"}),e("div",{className:"dti-detail-heading"},e("div",{className:"dti-detail-namerow"},e("h2",{className:"dti-detail-title"},t.title||t.id),e(vt,{className:"dti-pill "+(t.state==="dormant"?"dti-pill-warn":t.status==="active"?"dti-pill-ok":t.status==="ended"?"dti-pill-err":"dti-pill-warn")},t.state==="dormant"?i("notAdded"):t.status==="active"?i("enabled"):t.status==="ended"?i("ended"):i("paused"))),t.description?e("div",{className:"dti-detail-sub"},t.description):null)),e("div",{className:"dti-row-gap"},t.state==="dormant"?e(ve,{label:i("addTemplate"),primary:!0,busyLabel:"\u2026",onClick:async()=>{await $("/task/from-template",{templateId:t.sourceBuiltinId||t.id,title:t.title,description:t.description,instruction:t.instruction,category:t.category,...ai(t)?{timing:ai(t)}:{}}),a&&a(),n&&n()}}):null,t.state!=="dormant"&&e(ve,{label:i("runNow"),primary:!0,busyLabel:i("running"),onClick:async()=>{await $("/task/action",{id:t.id,action:"run"}),n&&n()}}),t.state!=="dormant"&&e(ve,{label:t.status==="active"?i("pause"):i("resume"),onClick:async()=>{await $("/task/action",{id:t.id,action:t.status==="active"?"pause":"resume"}),n&&n()}}),t.state!=="dormant"&&t.origin==="builtin"?e(ve,{label:i("copyMine"),onClick:async()=>{await $("/task/copy",{id:t.id}),a&&a(),n&&n()}}):null,t.state!=="dormant"&&t.origin==="builtin"?e(ve,{label:i("hibernate"),onClick:async()=>{await $("/task/hibernate",{id:t.id}),a&&a(),n&&n()}}):null,t.state==="dormant"||t.origin==="builtin"?null:e(ve,{label:i("delete"),busyLabel:i("deleting"),onClick:async()=>{typeof window<"u"&&!window.confirm(i("deleteConfirm",{title:t.title||t.id}))||(await $("/task/action",{id:t.id,action:"delete"}),a&&a(),n&&n())}}))),e("div",{className:"dti-card-meta"},Nt(t))),e(It,{id:"dti-task-panes",value:s,options:N,label:i("overview"),disabled:!1,className:"dti-segmented",onChange:l}),x)}function si({task:t,onSaved:a}){const n=(t.origin||(t.builtin?"builtin":"custom"))==="builtin",o=Y[J()].categories||{},s=t.effectiveLimits||{},[l,d]=p.useState(t.title||""),[h,u]=p.useState(t.description||""),[m,N]=p.useState(String(t.instruction||"")),[x,y]=p.useState(t.category||"daily"),[b,v]=p.useState(t.kind==="weekly"||t.category==="weekly"?"weekly":t.kind==="monthly"||t.category==="monthly"?"monthly":"daily"),[T,M]=p.useState(t.time||"08:00"),[O,E]=p.useState(t.timeZone||"Asia/Shanghai"),[A,I]=p.useState(t.workspace||""),[F,L]=p.useState(t.workspaceTitle||""),[U,D]=p.useState(t.mode||"dsh-dti-intel"),f=Q("/workspaces",0),k=Q("/modes",0),_=p.useRef(!1),z=p.useRef(!1);p.useEffect(()=>{if(t.state!=="dormant"||_.current)return;const g=f.data;if(!g||(_.current=!0,A))return;const B=typeof g.defaultWorkspace=="string"?g.defaultWorkspace:"";if(!B)return;const me=(Array.isArray(g.workspaces)?g.workspaces:[]).find(Fe=>String(Fe.id)===B);I(B),L(me?String(me.title||me.path||B):B)},[t.state,f.data,A]);const[V,P]=p.useState(Array.isArray(t.weekdays)&&t.weekdays.length>0?t.weekdays:[1]),[W,K]=p.useState(t.dayOfMonth==="last"?"last":Number(t.dayOfMonth)>=1&&Number(t.dayOfMonth)<=31?Number(t.dayOfMonth):1),[c,S]=p.useState(()=>({inApp:t.notifications?.inApp!==!1,onFailure:t.notifications?.onFailure!==!1,onSuccess:t.notifications?.onSuccess!==!1,feishu:t.notifications?.feishu!==!1})),[C,G]=p.useState(""),[H,j]=p.useState(""),[ee,se]=p.useState(""),le=async()=>{j("testing"),se("");try{await $("/feishu/test",{taskId:t.id,dryRun:!1}),j("ok")}catch(g){j("fail"),se(g?.message||String(g))}},Ye=async g=>{const B={...c,[g]:!c[g]};S(B),G("");try{await $("/task/notifications",{id:t.id,notifications:B})}catch(X){S(c),G(X?.message||String(X))}},[De,At]=p.useState(s.runTimeoutMinutes??60),[Ke,Je]=p.useState(s.idleTimeoutMinutes??5),[$e,mi]=p.useState(s.maxSteps??300),[we,Dt]=p.useState(s.maxToolCalls??1200),[ce,ie]=p.useState(""),[ke,Xe]=p.useState({}),[ze,Qe]=p.useState(""),ue=p.useRef(null),_e=p.useRef(!1),Ee=p.useRef(!1),ge=p.useRef(null),Ne=p.useRef(!1),w=p.useRef({});w.current={title:l,description:h,prompt:m,category:x,freq:b,time:T,timeZone:O,workspace:A,workspaceTitle:F,mode:U,weekdays:V,dayOfMonth:W,runTimeout:De,idleTimeout:Ke,maxSteps:$e,maxToolCalls:we};const Z=(g=w.current)=>{const{freq:B,time:X,timeZone:me,weekdays:Fe,dayOfMonth:Ie}=g,xe=X.length===5?X+":00":X;if(B==="once"){const[at,ja]=X.split(":"),de=new Date;de.setHours(Number(at)||9,Number(ja)||0,0,0),de.getTime()<=Date.now()&&de.setDate(de.getDate()+1);const rt=qa=>String(qa).padStart(2,"0");return{kind:"at",at:{date:de.getFullYear()+"-"+rt(de.getMonth()+1)+"-"+rt(de.getDate()),time:rt(de.getHours())+":"+rt(de.getMinutes())+":00",time_zone:me}}}const Oe=me||"Asia/Shanghai";if(B==="weekly")return{kind:"weekly",weekly:{time:xe,time_zone:Oe,weekdays:Fe}};if(B==="monthly"){const at=Ie==="last"?"last":Math.min(31,Math.max(1,Number(Ie)||1));return{kind:"cron",cron:{expression:xe.split(":")[1]+" "+xe.split(":")[0]+" "+(at==="last"?"28":at)+" * *",time_zone:Oe}}}return{kind:"daily",daily:{time:xe,time_zone:Oe}}},ae=t.state==="dormant"&&z.current===!1,re=()=>{const g=w.current;return{id:t.id,title:g.title.trim(),prompt:g.prompt.trim(),description:g.description.trim(),kind:g.freq,category:g.category,timeZone:g.timeZone,workspace:ae?String(t.workspace||""):g.workspace,workspaceTitle:ae?String(t.workspaceTitle||""):g.workspaceTitle,mode:g.mode,timing:Z(g),...g.freq==="monthly"?{dayOfMonth:g.dayOfMonth}:{},limits:{runTimeoutMinutes:Number(g.runTimeout),idleTimeoutMinutes:Number(g.idleTimeout),maxSteps:Number(g.maxSteps),maxToolCalls:Number(g.maxToolCalls)},...t.updatedAt?{expectedUpdatedAt:t.updatedAt}:{}}},be={};l.trim().length===0&&(be.title=i("titleRequired")),m.trim().length===0&&(be.instruction=i("instructionRequired"));const oe=g=>ke[g]===!0?be[g]:void 0,hi=g=>Xe(B=>B[g]===!0?B:{...B,[g]:!0}),Ma=()=>w.current.title.trim().length>0&&w.current.prompt.trim().length>0,et=async()=>{if(ue.current!==null&&(clearTimeout(ue.current),ue.current=null),!Ma()){Xe({title:!0,instruction:!0}),ie("invalid");return}const g=re(),B=JSON.stringify(g);if(ge.current!==null&&ge.current===B){ie("error");return}if(_e.current){Ee.current=!0;return}_e.current=!0,ie("saving"),Qe("");try{await $("/task/save",g),ge.current=null,Ne.current=!1,ie("saved"),a&&a()}catch(X){ge.current=B,ie("error"),Qe(X&&X.message?String(X.message):String(X||""))}finally{_e.current=!1,Ee.current&&(Ee.current=!1,et())}},tt=p.useRef(et);tt.current=et;const Ca=()=>{ge.current=null,et()},pe=()=>{Ne.current=!0,ie(g=>g==="saving"?g:"pending"),ue.current&&clearTimeout(ue.current),ue.current=setTimeout(()=>{tt.current()},600)};p.useEffect(()=>()=>{Ne.current&&tt.current()},[]),p.useEffect(()=>{if(typeof document>"u")return;const g=()=>{document.visibilityState==="hidden"&&Ne.current&&tt.current()};return document.addEventListener("visibilitychange",g),()=>document.removeEventListener("visibilitychange",g)},[]);const Ra=()=>{const B=[[i("runTimeout"),De,At,5,120],[i("idleTimeout"),Ke,Je,1,30],[i("maxSteps"),$e,mi,100,2e3],[i("maxToolCalls"),we,Dt,100,5e3]].map(([X,me,Fe,Ie,xe])=>e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},X,e("span",{className:"dti-count"},Ie+"\u2013"+xe)),e("input",{className:"dti-input",type:"number",value:me,min:Ie,max:xe,onChange:Oe=>{Fe(Oe.target.value),pe()}})));return e("details",{className:"dti-advanced"},e("summary",{className:"dti-field-label"},i("advanced")),e("div",{className:"dti-limit-grid"},B))},Aa=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},i("taskTitle"),e("span",{className:"dti-count"},String(l.length)+"/120")),e("input",{className:"dti-input",value:l,maxLength:120,"aria-invalid":oe("title")?"true":void 0,onChange:g=>{d(g.target.value),pe()},onBlur:()=>hi("title")}),oe("title")?e("span",{className:"dti-field-error",role:"alert"},oe("title")):null,n?e("span",{className:"dti-field-note"},i("builtinNote")):null),Da=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},i("categoryField")),n?e("select",{className:"dti-select dti-select-block",value:x,disabled:!0},e("option",{value:x},o[x]||x)):e("select",{className:"dti-select dti-select-block",value:x,onChange:g=>{y(g.target.value),pe()}},Object.keys(o).map(g=>e("option",{key:g,value:g},o[g])))),za=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},i("taskDescription"),e("span",{className:"dti-count"},String(h.length)+"/500")),e("textarea",{className:"dti-textarea dti-textarea-sm",rows:1,value:h,placeholder:i("descriptionPlaceholder"),maxLength:500,onChange:g=>{u(g.target.value),pe()}})),_a=e("div",{className:"dti-field dti-field-grow"},e("span",{className:"dti-field-label"},i("taskPrompt")),e("div",{className:"dti-promptbox","data-invalid":oe("instruction")?"true":void 0},e(Yt,{className:"dti-prompt-editor",value:m,placeholder:i("instructionPlaceholder"),ariaLabel:i("taskPrompt"),invalid:oe("instruction")?!0:void 0,onChange:g=>{N(g),pe()},onBlur:()=>hi("instruction")})),oe("instruction")?e("span",{className:"dti-field-error",role:"alert"},oe("instruction")):null),Ea=f.data&&Array.isArray(f.data.workspaces)?f.data.workspaces:[],Fa=f.data&&typeof f.data.defaultWorkspace=="string"?f.data.defaultWorkspace:"",Ia=g=>{const B=g.title||g.path||String(g.id);return String(g.id)===Fa?B+"\uFF08"+i("defaultTag")+"\uFF09":B},it=Ea.slice();A&&!it.some(g=>String(g.id)===String(A))&&it.push({id:A,title:F||A,path:""});const zt=(k.data&&Array.isArray(k.data.modes)?k.data.modes:[]).slice();!zt.some(g=>String(g.id)===String(U))&&U&&zt.push({id:U,title:U});const Oa=e("div",{className:"dti-field-row"},e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},i("workspace")),e("select",{className:"dti-select dti-select-block",value:A,onChange:g=>{const B=it.find(X=>String(X.id)===g.target.value);z.current=!0,I(g.target.value),L(B?.title||""),pe()}},e("option",{value:""},i("followDefault")),it.map(g=>e("option",{key:String(g.id),value:String(g.id)},Ia(g))))),e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},i("mode")),e("select",{className:"dti-select dti-select-block",value:U,onChange:g=>{D(g.target.value),pe()}},zt.map(g=>e("option",{key:String(g.id),value:String(g.id)},kt(g.id,g.title)))))),Pa=g=>{g.freq!==void 0&&v(g.freq),g.time!==void 0&&M(g.time),g.timeZone!==void 0&&E(g.timeZone),g.weekdays!==void 0&&P(g.weekdays),g.dayOfMonth!==void 0&&K(g.dayOfMonth),pe()},La=e("div",{className:"dti-form-card"},e("div",{className:"dti-field"},e("span",{className:"dti-field-label"},i("trigger")),e(Qt,{freq:b,time:T,timeZone:O,weekdays:V,dayOfMonth:W,patch:Pa}))),Ha=[["inApp",i("notifyInApp")],["onFailure",i("notifyOnFailure")],["onSuccess",i("notifyOnSuccess")],["feishu",i("notifyFeishu")]].map(([g,B])=>e("div",{key:g,className:"dti-notify-row"},e("span",{className:"dti-notify-label"},B),e(Ot,{checked:c[g]===!0,onChange:()=>Ye(g),label:B})));return e("div",{className:"dti-form"},e("div",{className:"dti-form-grid"},e("div",{className:"dti-form-headrow"},Aa,Da),e("div",{className:"dti-form-span"},za),e("div",{className:"dti-form-split"},_a,e("div",{className:"dti-form-side"},Oa,La)),e("div",{className:"dti-form-span"},Ra())),e("div",{className:"dti-form-section"},e("div",{className:"dti-section-label"},i("notifySection")),Ha,c.feishu?e("div",{className:"dti-form-note"},i("notifyFeishuHint")):null,e("div",{className:"dti-form-actions"},e(q,{className:"dti-btn dti-btn-sm",type:"button",disabled:H==="testing",onClick:le},i(H==="testing"?"testing":"testFeishu")),H==="ok"?e("span",{className:"dti-form-ok"},i("feishuOk")):null,H==="fail"?e("span",{className:"dti-action-error"},ee):null),C?e("span",{className:"dti-action-error"},C):null),e("div",{className:"dti-form-foot"},e("span",{className:"dti-card-meta"},i("autosaveHint")),ce==="pending"?e("span",{className:"dti-card-meta"},i("autosavePending")):null,ce==="saving"?e("span",{className:"dti-card-meta"},i("autosaving")):null,ce==="saved"?e("span",{className:"dti-form-ok"},i("autosaveSaved")):null,ce==="invalid"?e("span",{className:"dti-action-error"},i("autosaveInvalid")):null,ce==="error"?e("span",{className:"dti-action-error",role:"alert",title:ze},ze?i("autosaveFailed")+"\uFF1A"+ze:i("autosaveFailed")):null,ce==="error"?e(q,{type:"button",className:"dti-btn dti-btn-sm",onClick:Ca},i("autosaveRetry")):null))}function oa({task:t,onCancel:a,onOpen:r}){const[n,o]=p.useState(!1),[s,l]=p.useState(""),d=String(t.lastDelivery&&t.lastDelivery.targetSessionId||""),h=String(t.lastDelivery&&t.lastDelivery.deliveredAt||""),u=[h?i("runningSince")+" "+dt(h):"",s||""].filter(Boolean).join(" \xB7 "),m=async y=>{if(y&&y.stopPropagation(),!(typeof window<"u"&&!window.confirm(i("cancelConfirm")))){o(!0),l("");try{await $("/run/cancel",{sessionId:d}),a&&a()}catch(b){l(b&&b.message?b.message:i("cancelFailed"))}finally{o(!1)}}},N=typeof r=="function"?r:null,x=t.title||t.id;return e("div",{className:"dti-running-row"},e("span",{className:"dti-running-live"},e("span",{className:"dti-live-dot","aria-hidden":"true"}),i("runningNow")),N?e("button",{type:"button",className:"dti-running-title",onClick:()=>{N()}},x):e("span",{className:"dti-running-title dti-running-title-static"},x),u?e("span",{className:"dti-running-meta"},u):null,e("div",{className:"dti-running-actions"},e(q,{className:"dti-btn dti-btn-sm dti-btn-danger",type:"button",disabled:n||d.length===0,onClick:m},n?"\u2026":i("runCancel")),N?e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:y=>{y&&y.stopPropagation(),N()}},i("detail")):null))}function da({tasks:t,onOpen:a,onRefresh:r}){const n=(Array.isArray(t)?t:[]).filter(o=>o&&o.running);return n.length===0?null:e("div",{className:"dti-running-panel"},e("div",{className:"dti-running-list"},n.map(o=>e(oa,{key:o.id,task:o,onCancel:()=>{r&&r()},onOpen:typeof a=="function"?()=>a(o):void 0}))))}function la({version:t,onOpen:a}){const[r,n]=p.useState(0);p.useEffect(()=>{const l=setInterval(()=>{typeof document<"u"&&document.visibilityState==="hidden"||n(d=>d+1)},5e3);return()=>clearInterval(l)},[]);const o=Q("/tasks",Number(t||0)+r),s=Array.isArray(o.data&&o.data.tasks)?o.data.tasks:[];return e(da,{tasks:s,onOpen:a,onRefresh:()=>n(l=>l+1)})}function oi({version:t,onRefresh:a,onOpenSession:r,openTaskRequest:n}){const o=Q("/tasks",t),[s,l]=p.useState(null),[d,h]=p.useState("all"),[u,m]=p.useState(""),[N,x]=p.useState("recent"),[y,b]=p.useState(()=>new Set),[v,T]=p.useState(""),M=20,[O,E]=p.useState(M),A=D=>b(f=>{const k=new Set(f);return k.has(D)?k.delete(D):k.add(D),k}),I=async D=>{const f=D.status==="active"?"pause":"resume";await $("/task/action",{id:D.id,action:f}),a&&a()};p.useEffect(()=>{E(M)},[d,u,N]);const F=p.useRef(0);if(p.useEffect(()=>{const D=n,f=Number(D&&D.at||0);if(!D||!f||F.current===f)return;const _=(Array.isArray(o.data?.tasks)?o.data.tasks:[]).find(z=>String(z.id)===String(D.id));_&&(F.current=f,l(_))},[n,o.data]),s){const f=(Array.isArray(o.data?.tasks)?o.data.tasks:[]).find(k=>String(k.id)===String(s.id));return e(ni,{task:f||s,version:t,onBack:()=>l(null),onChanged:a,onOpenSession:r})}const L=Y[J()].categories||{},U=[e(yt,{state:o,onRetry:()=>location.reload(),skeleton:e(ji)},D=>{if(D&&D.unavailable)return e(Ve,{title:i("scheduleUnavailable")});const f=Array.isArray(D.tasks)?D.tasks:[],k=[];if(f.length===0)return k.push(e("div",{className:"dti-empty"},e("div",{className:"dti-empty-icon"},"\u2630"),e("div",{className:"dti-empty-title"},i("tasksEmpty")),e("div",{className:"dti-empty-hint"},i("tasksHint")),e("div",{className:"dti-empty-actions"},e("span",{className:"dti-card-meta"},i("tasksFromTemplateOnly"))))),e("div",{className:"dti-page-body"},k);const _={all:f.length};for(const c of f){const S=c.category||"daily";_[S]=(_[S]||0)+1}const z=["all",...Object.keys(L)],V=String(u||"").trim().toLowerCase(),W=[...f.filter(c=>d!=="all"&&(c.category||"daily")!==d?!1:V?[c.title,c.description,c.instruction].some(S=>String(S||"").toLowerCase().includes(V)):!0)];N==="title"?W.sort((c,S)=>String(c.title||"").localeCompare(String(S.title||""),"zh-Hans-CN")):N==="status"?W.sort((c,S)=>String(c.status||"").localeCompare(String(S.status||""))):W.sort((c,S)=>String(S.lastDelivery?.deliveredAt||"").localeCompare(String(c.lastDelivery?.deliveredAt||"")));const K=W;if(y.size>0){const c=async S=>{const C=[...y],G=[];for(const H of C)try{await $("/task/action",{id:H,action:S})}catch(j){G.push(String(j?.message||j))}if(G.length>0){T(i("bulkFailed",{count:G.length,total:C.length,reason:G[0]})),b(new Set(C.slice(0,0))),a&&a();return}T(""),b(new Set),a&&a()};k.push(e("div",{className:"dti-bulk-bar"},e("span",{className:"dti-card-meta"},i("pickedCount",{count:y.size})),e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>c("pause")},i("pause")),e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>c("resume")},i("resume")),e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>{b(new Set),T("")}},i("clearPicked")))),v&&k.push(e("div",{className:"dti-banner dti-banner-err"},e("span",{className:"dti-banner-text"},v)))}if(k.push(e("div",{className:"dti-task-filters"},e("div",{className:"dti-filter-row"},e("span",{className:"dti-card-meta"},i("sortBy")),[["recent",i("sortRecent")],["title",i("sortTitle")],["status",i("sortStatus")]].map(([c,S])=>e("button",{key:c,type:"button",className:"dti-filter"+(N===c?" dti-filter-on":""),onClick:()=>x(c)},S))),e("div",{className:"dti-type-filter-wrap"},e("select",{className:"dti-type-filter",value:d,"aria-label":i("filterLabel"),onChange:c=>h(c.target.value)},z.map(c=>e("option",{key:c,value:c},(c==="all"?i("filterAll"):L[c]||c)+" "+(_[c]||0)))),e(Ft,{className:"dti-type-filter-chev",size:12})),e("label",{className:"dti-search"},e(xi,{size:13}),e("input",{type:"search",value:u,placeholder:i("searchPlaceholder"),"aria-label":i("searchPlaceholder"),onChange:c=>m(c.target.value)})))),K.length===0)k.push(e("div",{className:"dti-empty-hint"},i("noMatch"),e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>{h("all"),m("")}},i("clearFilter"))));else{const c=(C,G)=>e("button",{className:"dti-th"+(N===G?" dti-th-on":""),type:"button",onClick:()=>x(G),"aria-label":i("sortBy")+": "+C},C),S=[e("div",{className:"dti-table-head"},e("span",null,""),e("span",null,""),e("span",null,c(i("taskCol"),"title")),e("span",null,i("scheduleCol")),e("span",null,i("nextRunCol")),e("span",null,c(i("status"),"status")))];for(const C of K.slice(0,O))S.push(e(ta,{key:C.id||C.title,task:C,onOpen:l,onToggle:I,picked:y.has(C.id),onPick:()=>A(C.id),onRefresh:a}));k.push(e("div",{className:"dti-table"},S)),K.length>O&&k.push(e(Ue,{shown:O,total:K.length,hasMore:!0,onMore:()=>E(C=>C+M)}))}return e("div",{className:"dti-page-body"},k)}),e("div",{id:"dti-anchor-templates"},e(ya,{version:t,onRefresh:a,onOpen:l}))];return e("div",{className:"dti-tasks-page"},U)}function ca(t){const a=t.split(`
`);if(!a.some(s=>/^\s*〔.*〕\s*$/.test(s)))return t;const n=[];for(const s of a){const l=s.trim();/^〔.*〕$/.test(l)||/^(关键行|开头|末尾)：$/.test(l)||n.push(l.replace(/^·\s*/,""))}return n.join(`
`).trim()||t}function ua(t){const a=String(t&&t.code||"");return a==="NO_ARTIFACT"?i("runErrNoArtifact"):a==="NO_TURN_BOUNDARY"?i("runErrNoTurnBoundary"):a==="unknown_after_restart"?i("runErrUnknownRestart"):a==="recovered_after_restart"?i("runErrRecovered",{status:String(t&&t.status||"")}):a==="SKIPPED_OVERLAP"?i("runErrSkippedOverlap"):ca(String(t&&t.message||""))}function pa({item:t}){const[a,r]=p.useState(!1),n=ua(t),o=n.length>160||n.includes(`
`);return e("div",{className:"dti-run-error","data-severity":t.severity||"error"},e("span",{className:"dti-run-errordot","aria-hidden":"true"}),e("span",{className:"dti-run-errorbody"},e("span",{className:"dti-run-errorhead"},t.tool?e("span",{className:"dti-run-errortool"},t.tool):null,t.call?e("span",{className:"dti-run-errorcall",title:t.call},t.call):null),e("span",{className:"dti-run-errorline"},e("span",{className:"dti-run-errormessage"+(o&&!a?" dti-clamped":""),onClick:o?()=>r(s=>!s):void 0},n))),t.code?e("code",{className:"dti-run-errorcode",title:t.code},t.code):null)}function ma(t){return Array.isArray(t.roleMetrics)?t.roleMetrics.filter(a=>a&&a.role&&a.sessionId&&Number(a.wallMs)>0):[]}function St(t){const a=t&&t.cost;return a&&Number.isFinite(Number(a.cost))?a:null}function di(t){const a=Number(t&&t.displayCost),r=t&&typeof t.symbol=="string"&&t.symbol.length>0?t.symbol:"$",n=t&&Number.isFinite(Number(t.decimals))?Number(t.decimals):2;return{amount:a,symbol:r,decimals:n,measured:Number.isFinite(a)}}function ha(t){if(t==null)return i("notMeasured");const a=di(t);return a.measured?ct(a.amount,a.symbol,a.decimals):lt(Number(t.cost))}function li(t){const a=t.map(St).filter(Boolean),r=a.reduce((d,h)=>d+Number(h.calls||0),0),n=a.reduce((d,h)=>d+Number(h.cost||0),0),o=a.filter(d=>Number.isFinite(Number(d.displayCost))),s=o.reduce((d,h)=>d+Number(h.displayCost||0),0),l=o.length>0?di(o[0]):{symbol:"$",decimals:2};return{amount:s,symbol:l.symbol,decimals:l.decimals,hasAmount:o.length>0,usd:n,calls:r,measured:a.length>0}}function ci(t){return String(t||"").replace(/^dti-/,"")}function Tt(t){if(t.role==="main")return"";const a=Number(t.activeMs)/Math.max(1,Number(t.wallMs));return Number(t.activeMs)>=600*1e3&&a>=.85?"hot":Number(t.activeMs)>=600*1e3&&a>=.7?"warn":""}function fa(t){const a=new Date(t);if(Number.isNaN(a.getTime()))return"";const r=n=>String(n).padStart(2,"0");return r(a.getHours())+":"+r(a.getMinutes())}function ga({run:t,metrics:a}){const r=Date.parse(String(t.startedAt||"")),n=Date.parse(String(t.finishedAt||"")),o=Number(t.durationMs)>0?Number(t.durationMs):n-r;if(!Number.isFinite(r)||!Number.isFinite(o)||o<=0)return null;const s=a.map(d=>{const h=Date.parse(String(d.startedAt||"")),u=Number.isFinite(h)?Math.max(0,h-r):0,m=Math.min(99,u/o*100),N=Math.max(1.2,Math.min(100-m,Number(d.wallMs)/o*100));return e("div",{className:"dti-role-tl-row",key:d.sessionId},e("span",{className:"dti-role-tl-name",title:d.role},ci(d.role)),e("span",{className:"dti-role-tl-track"},e("span",{className:"dti-role-tl-bar","data-hot":Tt(d)==="warn"||Tt(d)==="hot"?"true":"false",style:{left:m+"%",width:N+"%"},title:d.role+" \xB7 "+Re(d.wallMs)})))}),l=[0,1/3,2/3,1].map(d=>fa(r+o*d));return e("div",{className:"dti-role-timeline"},e("div",{className:"dti-role-timeline-head"},e("b",{},i("timelineTitle")),e("span",{},i("timelineHint"))),s,e("div",{className:"dti-role-tl-axis"},e("span",{}),e("span",{className:"dti-role-tl-ticks"},l.map((d,h)=>e("span",{key:String(h)},d)))))}function ba({run:t,metrics:a}){const r=[...a].sort((h,u)=>Number(u.activeMs)-Number(h.activeMs)),n=li(r),o=r.reduce((h,u)=>{const m=St(u);return m===null?h:Math.max(h,Number(m.cost||0))},0),s=e("tr",{},e("th",{},i("roleColumn")),e("th",{},i("wallClock")),e("th",{},i("activeTime")),e("th",{},i("activeRatio")),e("th",{},i("costColumn")),e("th",{},i("tokenColumn")),e("th",{},i("steps")),e("th",{className:"dti-role-opt"},i("toolCalls")),e("th",{className:"dti-role-opt"},i("turnsColumn"))),l=r.map(h=>{const u=St(h),m=Number(h.activeMs)||0,N=Number(h.wallMs)||1,x=Math.round(m/N*100),y=Tt(h),b=u!==null&&Number(u.cost)===o&&o>0;return e("tr",{key:h.sessionId},e("td",{},h.role),e("td",{},Re(N)),e("td",{},Re(m)),e("td",{},e("span",{className:"dti-role-ratio"},e("span",{className:"dti-role-ratio-bar"},e("i",{"data-tone":y||void 0,style:{width:x+"%"}})),e("b",{},x+"%"))),e("td",{},e("span",{className:"dti-role-cost","data-hottest":b?"true":"false"},ha(u))),e("td",{},u===null?i("notMeasured"):Mi(Number(u.input||0)+Number(u.output||0)+Number(u.cacheRead||0))),e("td",{},String(Number(h.steps)||0)),e("td",{className:"dti-role-opt"},String(Number(h.toolCalls)||0)),e("td",{className:"dti-role-opt"},String(Number(h.turns)||0)))}),d=n.measured?i("costTotal")+" "+(n.hasAmount?ct(n.amount,n.symbol,n.decimals):lt(n.usd))+" \xB7 "+i("costCalls",{count:n.calls}):"";return e("div",{className:"dti-run-roles"},e("div",{className:"dti-role-head"},e("b",{},i("roleCostsTitle")),e("span",{},i("roleCostsHint"))),e("table",{className:"dti-role-table"},e("thead",{},s),e("tbody",{},l)),n.measured?e("div",{className:"dti-role-total"},e("span",{},n.measured?e("b",{},d):null,e("span",{className:"dti-role-total-note"}," \xB7 "+i("costSource"))),e("span",{className:"dti-role-total-note"},i("costPerSession"))):null,e(ga,{run:t,metrics:r}))}function Mt({run:t,onCancel:a,onOpenSession:r}){const[n,o]=p.useState(!1),[s,l]=p.useState(!1),[d,h]=p.useState(!1),[u,m]=p.useState(""),N=String(t.status||"").toLowerCase(),x=["success","passed","ok","done"].includes(N)?"succeeded":["error","errored"].includes(N)?"failed":["timeout"].includes(N)?"timed_out":["cancelled"].includes(N)?"canceled":N,y=(Y[J()].state||{})[x]||x,b=["running","starting","queued"].includes(x),v=["failed","timed_out","canceled","blocked_requires_user","unknown_after_restart"].includes(x),T=P=>{P&&P.stopPropagation(),o(W=>!W)},M=P=>{P&&P.stopPropagation(),l(W=>!W)},O=async()=>{h(!0),m("");try{await $("/run/cancel",{sessionId:t.sessionId}),a&&a()}catch(P){m(P.message||i("cancelFailed"))}finally{h(!1)}},E=Array.isArray(t.errors)?t.errors.filter(P=>P&&P.message):[],A=Math.max(Number(t.errorCount)||0,E.length),I=E.length>0?E:A>0?[{severity:"error",message:t.message||y,code:""}]:[],F=ma(t),L=li(F),U=F.filter(P=>P.role!=="main").sort((P,W)=>Number(W.activeMs)-Number(P.activeMs))[0],D=L.measured?L.hasAmount?i("costSummary",{amount:ct(L.amount,L.symbol,L.decimals)}):i("costSummaryUsd",{usd:lt(L.usd)}):"",f=i("roleCount",{count:F.length})+(U?" \xB7 "+i("slowestRole",{role:ci(U.role),time:Re(U.activeMs)}):""),k=String(t.trigger||""),_=/手动|manual/i.test(k)?i("triggerManual"):k?i("triggerScheduled"):"",z=A>0?e("button",{type:"button",className:"dti-run-errorbadge","data-tone":v?"error":"warn","aria-expanded":n?"true":"false",title:i(n?"hideErrorDetails":"showErrorDetails"),onClick:T},e("span",{"aria-hidden":"true"},"\u26A0"),i("errors",{count:A}),e("span",{className:"dti-run-errorchev","aria-hidden":"true"},n?"\u25BE":"\u25B8")):null,V=b&&t.sessionId?e(q,{className:"dti-btn dti-btn-sm dti-btn-danger",type:"button",disabled:d,onClick:P=>{P.stopPropagation(),!(typeof window<"u"&&!window.confirm(i("cancelConfirm")))&&O()}},d?"\u2026":i("runCancel")):t.sessionId&&r?e(q,{className:"dti-btn dti-btn-primary dti-btn-sm",type:"button",onClick:P=>{P.stopPropagation(),r(t.sessionId)}},"\u2197 "+i("openSession")):null;return e("div",{className:"dti-card dti-run-row"},e("div",{className:"dti-run-summary"},e("div",{className:"dti-run-main"},e("div",{className:"dti-run-titleline"},e("span",{className:"dti-card-title"},t.title||t.taskId||"\u2014"),e("span",{className:"dti-run-status","data-status":x},e("span",{className:"dti-run-statusdot","aria-hidden":"true"}),y)),e("div",{className:"dti-run-metaline"},e("span",{className:"dti-run-meta"},Ht(t.startedAt)+(_?" \xB7 "+_:"")),e("span",{className:"dti-run-meta"},i("duration")+" "+Re(t.durationMs)),e("span",{className:"dti-run-meta"},Number(t.steps)>0||Number(t.toolCalls)>0?i("steps")+" "+t.steps+" \xB7 "+i("toolCalls")+" "+t.toolCalls:i("notMeasured")),L.measured?e("span",{className:"dti-run-meta"},D):null,F.length>0?e("button",{type:"button",className:"dti-role-toggle","aria-expanded":s?"true":"false",title:i(s?"hideRoleDetails":"showRoleDetails"),onClick:M},f,e("span",{className:"dti-role-chev","aria-hidden":"true"},"\u25BE")):null,z)),e("div",{className:"dti-run-headactions"},V)),s&&F.length>0?e(ba,{run:t,metrics:F}):null,n&&I.length>0?e("div",{className:"dti-run-errors",role:"region","aria-label":i("errorDetailsLabel")},I.map((P,W)=>e(pa,{key:String(W),item:P}))):null,u?e("div",{className:"dti-action-error"},u):null)}function Ae(t,a){return{status:"ready",items:Array.isArray(t&&t[a])?t[a]:[],total:Number(t&&t.total)||0,hasMore:!!(t&&t.hasMore===!0),nextBefore:t&&typeof t.nextBefore=="string"?t.nextBefore:null,invalidCursor:!!(t&&t.invalidCursor===!0),error:"",code:"",counts:t&&t.counts&&typeof t.counts=="object"?t.counts:null,fromCache:!1}}const Ct={status:"loading",items:[],total:0,hasMore:!1,nextBefore:null,invalidCursor:!1,error:"",code:"",counts:null,fromCache:!1};function Rt(t,a,r,n){const o=Number(n)||40,s=T=>t+"&limit="+o+(T?"&before="+encodeURIComponent(T):""),l=s(""),[d,h]=p.useState(()=>{const T=fe(l);return T?{...Ae(T.data,r),status:"revalidating",fromCache:!0}:Ct}),u=p.useRef(""),m=p.useRef(!1),[N,x]=p.useState(!1),y=p.useCallback((T,M)=>{const O=s(T),E=M?null:fe(O);if(!M&&E?h({...Ae(E.data,r),status:"revalidating",fromCache:!0}):M||h(Ct),E&&!E.fromSnapshot&&a===0&&Date.now()-E.updatedAt<1e3){const A=Ae(E.data,r);h({...A,fromCache:!0}),u.current=A.nextBefore||"";return}M&&(m.current=!0,x(!0)),Be(O,T==="").then(A=>{const I=Ae(A,r),F=M&&!I.invalidCursor;h(L=>({...I,items:F?L.items.concat(I.items):I.items})),u.current=I.nextBefore||""}).catch(A=>{const I=A&&A.message?A.message:String(A),F=A&&A.code?A.code:"",L=fe(O);h(U=>M&&U.items.length>0?{...U,status:"error",error:I,code:F}:L?{...Ae(L.data,r),status:"error",error:I,code:F,fromCache:!0}:{...Ct,status:"error",error:I,code:F})}).finally(()=>{M&&(m.current=!1,x(!1))})},[t,r,o,a]);return p.useEffect(()=>{u.current="",y("",!1)},[y,a]),{state:d,loadMore:()=>{!u.current||m.current||y(u.current,!0)},reload:()=>y("",!1),loadingMore:N}}function xa({version:t,heatmap:a,pickedDay:r,onOpenSession:n}){const[o,s]=p.useState("all"),l="/runs?state="+o,{state:d,loadMore:h,reload:u,loadingMore:m}=Rt(l,t,"runs",40),N=d.items.some(v=>["running","starting","queued"].includes(String(v.status||"").toLowerCase()));p.useEffect(()=>{if(!N)return;const v=setInterval(()=>u&&u(),5e3);return()=>clearInterval(v)},[N,u]);const x=d.counts||{all:d.total||0,active:0,succeeded:0,failed:0},y=[["all",i("runFilterAll"),x.all],["active",i("runFilterActive"),x.active],["succeeded",i("runFilterSucceeded"),x.succeeded],["failed",i("runFilterFailed"),x.failed]],b=[];if(a&&b.push(a),b.push(e("div",{className:"dti-runs-head"},e("div",{className:"dti-runs-headtext"},e("h2",{className:"dti-runs-title"},i("runsTitle")),e("span",{className:"dti-runs-hint"},i("runsHint"))),e("div",{className:"dti-run-filters",role:"group","aria-label":i("runFilterLabel")},y.map(([v,T,M])=>e("button",{key:v,type:"button",className:"dti-run-filter","aria-pressed":o===v?"true":"false",onClick:()=>s(v)},e("span",{className:"dti-run-filterlabel"},T),M>0?e("span",{className:"dti-run-filtercount"},String(M)):null))))),d.status==="loading")b.push(e(qi));else if(d.status==="error"&&b.push(e(Ge,{message:d.error,code:d.code,onRetry:u})),d.items.length===0)d.status!=="error"&&b.push(e(Ve,{title:i("noRunRecord"),hint:i("logsHint")}));else{const v=d.items.map((T,M)=>e(Mt,{key:String(T.runId||T.sessionId||M),run:T,onCancel:u,onOpenSession:n}));b.push(e("div",{className:"dti-run-flat"},v)),b.push(e(Ue,{shown:d.items.length,total:d.total,hasMore:d.hasMore,onMore:h,busy:m}))}return e("div",{className:"dti-runs-page"},b)}function va({open:t,onClose:a,onCreated:r}){const n=Y[J()].categories||{},o=Q("/workspaces",0),s=Q("/modes",0),[l,d]=p.useState(""),[h,u]=p.useState(""),[m,N]=p.useState(""),[x,y]=p.useState("daily"),[b,v]=p.useState("09:00"),[T,M]=p.useState("Asia/Shanghai"),[O,E]=p.useState([1]),[A,I]=p.useState(1),[F,L]=p.useState(""),[U,D]=p.useState(""),f=p.useRef(!1),k=p.useRef(!1),[_,z]=p.useState("dsh-dti-intel"),[V,P]=p.useState("research"),[W,K]=p.useState({runTimeoutMinutes:60,idleTimeoutMinutes:5,maxSteps:300,maxToolCalls:1200}),[c,S]=p.useState({inApp:!0,onFailure:!0,onSuccess:!0,feishu:!0}),[C,G]=p.useState(!1),[H,j]=p.useState(""),[ee,se]=p.useState({});if(p.useEffect(()=>{t&&(d(i("newTaskDefaultTitle")),u(""),N(""),y("daily"),v("09:00"),M("Asia/Shanghai"),E([1]),I(1),L(""),D(""),f.current=!1,k.current=!1,z("dsh-dti-intel"),P("research"),K({runTimeoutMinutes:60,idleTimeoutMinutes:5,maxSteps:300,maxToolCalls:1200}),S({inApp:!0,onFailure:!0,onSuccess:!0,feishu:!0}),G(!1),j(""),se({}))},[t]),p.useEffect(()=>{if(!t||f.current)return;const w=o.data;if(!w||(f.current=!0,k.current||F))return;const Z=typeof w.defaultWorkspace=="string"?w.defaultWorkspace:"";if(!Z)return;const re=(Array.isArray(w.workspaces)?w.workspaces:[]).find(be=>String(be.id)===Z);L(Z),D(re?String(re.title||re.path||Z):Z)},[t,o.data,F]),!t)return null;const le={};l.trim().length===0&&(le.title=i("titleRequired")),m.trim().length===0&&(le.instruction=i("instructionRequired"));const Ye=w=>ee[w]===!0?le[w]:void 0,De=w=>se(Z=>Z[w]===!0?Z:{...Z,[w]:!0}),At=async()=>{if(Object.keys(le).length>0){se({title:!0,instruction:!0});return}G(!0),j("");try{const w=await $("/task/create",{title:l.trim(),description:h.trim(),instruction:m.trim(),category:V,mode:_,workspace:k.current?F:"",workspaceTitle:k.current?U:"",limits:W,trigger:{cadence:x,time:b,timeZone:T,...x==="weekly"?{weekdays:O}:{},...x==="monthly"?{dayOfMonth:A}:{}},notifications:c});r&&r(w.task||w.result||null)}catch(w){j(w.message||i("createFailed"))}finally{G(!1)}},Ke=w=>{w.freq!==void 0&&y(w.freq),w.time!==void 0&&v(w.time),w.timeZone!==void 0&&M(w.timeZone),w.weekdays!==void 0&&E(w.weekdays),w.dayOfMonth!==void 0&&I(w.dayOfMonth)},Je=o.data&&Array.isArray(o.data.workspaces)?o.data.workspaces:[],$e=o.data&&typeof o.data.defaultWorkspace=="string"?o.data.defaultWorkspace:"",we=(s.data&&Array.isArray(s.data.modes)?s.data.modes:[]).slice();_&&!we.some(w=>String(w.id)===String(_))&&we.push({id:_,title:_});const Dt=w=>{const Z=w.title||w.path||String(w.id);return String(w.id)===$e?Z+"\uFF08"+i("defaultTag")+"\uFF09":Z},ce=[["runTimeoutMinutes",i("runTimeout"),5,120],["idleTimeoutMinutes",i("idleTimeout"),1,30],["maxSteps",i("maxSteps"),100,2e3],["maxToolCalls",i("maxToolCalls"),100,5e3]].map(([w,Z,ae,re])=>e("label",{key:w,className:"dti-field"},e("span",{className:"dti-field-label"},Z,e("span",{className:"dti-count"},ae+"\u2013"+re)),e("input",{className:"dti-input",type:"number",value:W[w],min:ae,max:re,onChange:be=>K(oe=>({...oe,[w]:Number(be.target.value)}))}))),ie=Ye("title"),ke=Ye("instruction"),Xe=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},i("taskTitle"),e("span",{className:"dti-count"},String(l.length)+"/120")),e("input",{className:"dti-input",value:l,maxLength:120,placeholder:i("titlePlaceholder"),"aria-label":i("taskTitle"),"aria-invalid":ie?"true":void 0,onChange:w=>d(w.target.value),onBlur:()=>De("title")}),ie?e("span",{className:"dti-field-error",role:"alert"},ie):null),ze=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},i("categoryField")),e("select",{className:"dti-select dti-select-block",value:V,onChange:w=>P(w.target.value)},Object.keys(n).map(w=>e("option",{key:w,value:w},n[w])))),Qe=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},i("descriptionField"),e("span",{className:"dti-count"},String(h.length)+"/500")),e("textarea",{className:"dti-textarea dti-textarea-sm",rows:1,value:h,maxLength:500,placeholder:i("descriptionPlaceholder"),onChange:w=>u(w.target.value)})),ue=e("div",{className:"dti-field dti-field-grow"},e("span",{className:"dti-field-label"},i("instructionField")),e("div",{className:"dti-promptbox","data-invalid":ke?"true":void 0},e(Yt,{className:"dti-prompt-editor",value:m,placeholder:i("instructionPlaceholder"),ariaLabel:i("instructionField"),invalid:ke?!0:void 0,onChange:w=>N(w),onBlur:()=>De("instruction")})),ke?e("span",{className:"dti-field-error",role:"alert"},ke):null),_e=e("div",{className:"dti-field-row"},e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},i("workspace")),e("select",{className:"dti-select dti-select-block",value:F,onChange:w=>{const Z=Je.find(ae=>String(ae.id)===w.target.value);k.current=!0,L(w.target.value),D(Z?String(Z.title||Z.path||""):"")}},e("option",{value:""},i("followDefault")),Je.map(w=>e("option",{key:String(w.id),value:String(w.id)},Dt(w))))),e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},i("mode")),e("select",{className:"dti-select dti-select-block",value:_,onChange:w=>z(w.target.value)},we.map(w=>e("option",{key:String(w.id),value:String(w.id)},kt(w.id,w.title)))))),Ee=e("div",{className:"dti-form-card"},e("div",{className:"dti-field"},e("span",{className:"dti-field-label"},i("trigger")),e(Qt,{freq:x,time:b,timeZone:T,weekdays:O,dayOfMonth:A,patch:Ke,disabled:C}))),ge=e("details",{className:"dti-advanced"},e("summary",{className:"dti-field-label"},i("advanced")),e("div",{className:"dti-limit-grid"},ce)),Ne=[["inApp",i("notifyInApp")],["onFailure",i("notifyOnFailure")],["onSuccess",i("notifyOnSuccess")],["feishu",i("notifyFeishu")]].map(([w,Z])=>e("div",{key:w,className:"dti-notify-row"},e("span",{className:"dti-notify-label"},Z),e(Ot,{checked:c[w]===!0,onChange:ae=>S(re=>({...re,[w]:ae})),label:Z})));return e("div",{className:"dti-modal-backdrop",onMouseDown:w=>{!C&&w.target===w.currentTarget&&a()}},e("div",{className:"dti-modal dti-modal-new",role:"dialog","aria-modal":"true","aria-label":i("newTaskTitle")},e("div",{className:"dti-modal-head"},e("h2",{className:"dti-detail-title"},i("newTaskTitle")),e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:a,"aria-label":i("cancel")},"\xD7")),e("div",{className:"dti-form-grid"},e("div",{className:"dti-form-headrow"},Xe,ze),e("div",{className:"dti-form-span"},Qe),e("div",{className:"dti-form-split"},ue,e("div",{className:"dti-form-side"},_e,Ee)),e("div",{className:"dti-form-span"},ge)),e("div",{className:"dti-form-section"},e("div",{className:"dti-section-label"},i("notifySection")),Ne,c.feishu?e("div",{className:"dti-form-note"},i("notifyFeishuHint")):null),H?e("div",{className:"dti-action-error",role:"alert"},H):null,e("div",{className:"dti-modal-actions"},e(q,{className:"dti-btn",type:"button",onClick:a,disabled:C},i("cancel")),e(q,{className:"dti-btn dti-btn-primary",type:"button",onClick:At,disabled:C},i(C?"creating":"create")))))}function ya({version:t,onRefresh:a,onOpen:r}){const n=Q("/templates",t);if(n.status==="error"&&!n.data)return null;const o=n.data&&Array.isArray(n.data.templates)?n.data.templates:[];return e("div",{className:"dti-tpl-section"},e("div",{className:"dti-section-label"},i("sectionTemplates")),o.length===0?e("div",{className:"dti-empty-hint"},n.data?.total>0?i("allTemplatesAdded"):i("noTemplatesHint")):e("div",{className:"dti-tpl-grid"},o.map(s=>e("div",{key:s.id,className:"dti-tpl-card"},e("button",{className:"dti-tpl-main",type:"button",onClick:()=>r&&r(s),"aria-label":s.title},e("div",{className:"dti-tpl-head"},e(He,{category:ne(s),size:"sm"}),e("span",{className:"dti-tpl-title"},s.title),e("span",{className:"dti-cat dti-cat-"+ne(s)},(Y[J()].categories||{})[ne(s)]||ne(s))),e("div",{className:"dti-tpl-summary"},s.description||"\u2014")),e("div",{className:"dti-tpl-foot"},e("span",{className:"dti-card-meta"},[s.origin==="builtin"?i("builtin"):i("manual"),Nt(s)].filter(Boolean).join(" \xB7 ")),e(q,{className:"dti-btn dti-btn-primary dti-btn-sm",type:"button",onClick:()=>r&&r(s)},"+ "+i("addTemplate")))))))}const ui="@alpar/dsh-dti-intel";function wa(t){let a=!1;try{const r=t&&typeof t.get=="function"?t.get("pluginNavigation"):void 0;r&&typeof r.openBundle=="function"&&(r.openBundle(ui),a=!0)}catch{}if(!a)try{const r=t&&typeof t.get=="function"?t.get("layout"):void 0;r&&typeof r.selectPanel=="function"&&(r.selectPanel("plugins"),a=!0)}catch{}return a&&ka(),a}function ka(){if(typeof document>"u")return;const t='[data-plugin-detail="'+ui+'"] .dti-config-card';let a=0;const r=()=>{if(typeof document>"u")return;let n=null;try{n=document.querySelector(t)}catch{n=null}if(n===null){a<60&&(a+=1,setTimeout(r,50));return}if(typeof n.scrollIntoView=="function")try{n.scrollIntoView({block:"start",behavior:"smooth"})}catch{try{n.scrollIntoView()}catch{}}};r()}function pi(t){Ci();const a=t&&typeof t.openSession=="function"?t.openSession:null,r=t&&typeof t.openPluginSettings=="function"?t.openPluginSettings:null,[n,o]=p.useState("board"),[s,l]=p.useState(0),[d,h]=p.useState(""),[u,m]=p.useState(""),[N,x]=p.useState(!1),[y,b]=p.useState(null),v=c=>{const S=String(c&&c.id||"");S&&(b({id:S,at:Date.now()}),o("tasks"))},T=[{value:"board",label:i("viewBoard")},{value:"tasks",label:i("viewTasks")},{value:"runs",label:i("viewRuns")}],[M,O]=ut("dti.rail.collapsed",!1),[E,A]=p.useState("0"),I=Q("/reports?days="+(E||"0")+"&limit=20",s),F=p.useRef(0);F.current||(F.current=Me());const L=p.useRef(!1);p.useEffect(()=>{const c=Me(),S=ft||gt;typeof window<"u"&&(window.__DTI_LAST_TIMING__={clickToMountMs:Math.max(0,c-S),mountToBoardMs:null,at:new Date().toISOString()})},[]),p.useEffect(()=>{if(L.current||!I.data)return;L.current=!0;const c=Me(),S=typeof window<"u"&&window.__DTI_LAST_TIMING__?window.__DTI_LAST_TIMING__:{};typeof window<"u"&&(window.__DTI_LAST_TIMING__={clickToMountMs:typeof S.clickToMountMs=="number"?S.clickToMountMs:Math.max(0,F.current-(ft||gt)),mountToBoardMs:Math.max(0,c-F.current),at:new Date().toISOString()})},[I.data]);const U=()=>e("div",{id:"dti-anchor-heatmap",className:"dti-heat-full"},e(Xi,{version:s})),D=n==="board"&&!d&&!I.data&&(I.status==="loading"||I.status==="revalidating");let f;n==="board"?f=d?e(Vi,{date:d,onBack:()=>h("")}):D?e(Hi,{railOpen:!M}):e($i,{version:s,days:E,onOpenReport:h,onGotoTasks:()=>o("tasks")}):n==="tasks"?f=e(oi,{version:s,onRefresh:()=>l(c=>c+1),onOpenSession:a,openTaskRequest:y}):f=e(xa,{version:s,heatmap:U(),pickedDay:u,onOpenSession:a});const k=n==="board"&&!d,_=k?e(Ji,{version:s,days:E,onGotoTasks:()=>o("tasks")}):null,z=k?e("div",{className:"dti-filter-row dti-board-filter"},e("button",{type:"button",className:"dti-filter"+(E==="7"?" dti-filter-on":""),onClick:()=>A("7")},i("days7")),e("button",{type:"button",className:"dti-filter"+(E==="30"?" dti-filter-on":""),onClick:()=>A("30")},i("days30")),e("button",{type:"button",className:"dti-filter"+(E==="0"?" dti-filter-on":""),onClick:()=>A("0")},i("daysAll")),e(q,{type:"button",className:"dti-btn dti-btn-sm dti-force-refresh",onClick:_i},i("forceRefresh")),e(q,{type:"button",className:"dti-btn dti-btn-sm dti-rail-switch","aria-expanded":M?"false":"true","aria-controls":"dti-board-rail",onClick:()=>O(!M)},M?e(fi,{size:13}):e(gi,{size:13}),e("span",null,i(M?"showRail":"hideRail")))):null,V=k?e("div",{className:"dti-board-head"},z,_):null,P=k?e("div",{className:"dti-split","data-rail":M?"closed":"open"},e("div",{className:"dti-split-main"},f),e("div",{className:"dti-split-rail",id:"dti-board-rail",hidden:M},e(Ki,{version:s,days:E,onGotoTasks:()=>o("tasks"),onGotoRuns:()=>o("runs"),openSession:a}))):f,W=D?f:P,K=()=>x(!0);return e("div",{className:"dti-page dti-root"+(d?" dti-page-narrow":"")},e("div",{className:"dti-page-head"},e("div",{className:"dti-page-titles"},e("div",{className:"dti-page-titlerow"},e("h1",{className:"dti-page-title"},i("title")),r?e("button",{type:"button",className:"dti-plugin-settings",title:i("pluginSettingsHint"),onClick:()=>{r()}},e("span",{className:"dti-plugin-settings-icon","aria-hidden":"true"},"\u2699"),i("pluginSettings")):null),e("div",{className:"dti-page-sub"},i("subtitle"))),e("div",{className:"dti-page-nav"},e(It,{id:"dti-page-tabs",value:n,options:T,label:i("title"),disabled:!1,className:"dti-segmented",onChange:c=>{Wt(),o(c),h(""),m(""),b(null)}})),e("div",{className:"dti-page-actions"},e(q,{className:"dti-btn dti-btn-primary dti-btn-native",type:"button",onClick:K},"+ "+i("newTask")))),e("div",{className:"dti-page-scroll"},e("div",{className:"dti-page-inner"},e(Ii,{version:s,onRetry:()=>l(c=>c+1)}),e("div",{className:"dti-live-strip"},e(la,{version:s,onOpen:v})),D?null:V,W)),e(va,{open:N,onClose:()=>x(!1),onCreated:()=>{x(!1),o("tasks"),l(c=>c+1)}}))}const Na="dti.page";function Sa(t){const a=()=>{try{t.locale.register(Na,{zh:Y.zh,en:Y.en})}catch{}},r=n=>{const o=String(n?.active||"");Le=o==="zh"||o==="en"?o:null};try{a(),r(t.locale.getSnapshot()),t.on("locale/change",r)}catch{}}function Ta(t){Sa(t),t.slots.inject("sidebar.panellist",()=>t.slots.register({name:"sidebar.panellist",id:nt,order:30,label:()=>i("panel")},qt)),t.slots.inject("main",()=>t.slots.register({name:"main",key:nt,inject:()=>({openSession:a=>{try{const r=t.get?.("uiWorkspace");if(r&&typeof r.openSession=="function")return r.openSession(String(a)),!0}catch{}return!1},openPluginSettings:()=>wa(t)})},pi));try{typeof requestIdleCallback=="function"?requestIdleCallback(We,{timeout:4e3}):typeof setTimeout=="function"&&setTimeout(We,2e3)}catch{try{typeof setTimeout=="function"&&setTimeout(We,2e3)}catch{}}}return te.name="dti-daily-page",te.apply=Ta,te.inject=["slots","locale"],te.DtiDailyPage=pi,te.TaskDetail=ni,te.TasksView=oi,te.TaskConfigForm=si,te.DtiPanelIcon=qt,te.PANEL_ID=nt,te.PAGE_ROUTE=Pe,te.__lazyTest__={readSnapshot:xt,writeSnapshot:Gt,snapshotKey:je,SNAPSHOT_KEY:mt,SNAPSHOT_VERSION:pt,SNAPSHOT_TTL_MS:Bt,SNAPSHOT_MAX_BYTES:ht,clearPageCache:Ut,getPageCache:fe,startWarm:We,markTabClick:Wt},Et.exports}});})();
