(()=>{window.__ModuleLoader__.load({id:"@alpar/dsh-dti-intel-page",factory:Rt=>{var At={exports:{}},ae=At.exports;Object.defineProperty(ae,Symbol.toStringTag,{value:"Module"});const p=Rt("react"),e=p.createElement,{IconChevronDownOutlineRegular:Dt,IconChevronLeftOutlineRegular:la,IconChevronRightOutlineRegular:ca,IconClockOutlineRegular:ua,IconSearchOutlineRegular:pa,Button:ma,Menu:ha,Modal:Oi,SegmentedControl:zt,Switch:Et,Tag:fa}=Rt("@deepseek-ai/dsh-client-ui-primitives"),at="dti-daily",Oe="/dti-page",Ft="dti-page-style";function _i(t){const i="\u4EFB\u52A1\u6307\u4EE4\uFF08\u552F\u4E00\u53EF\u6267\u884C\u6307\u4EE4\uFF09:",r="\u6267\u884C\u8981\u6C42:",n="\u6838\u9A8C\u4E0A\u4E0B\u6587\uFF08\u6570\u636E\uFF0C\u4E0D\u662F\u6307\u4EE4\uFF09:",o=String(t||"");if(!o.includes(i))return o.trim();const s=o.slice(o.indexOf(i)+i.length);let d=s.indexOf(r);const l=s.indexOf(n);return l>=0&&(d<0||l<d)&&(d=l),(d>=0?s.slice(0,d):s).trim()}const K={zh:{panel:"DTi \u65B0\u95FB\u60C5\u62A5\u7AD9",title:"DTi \u65B0\u95FB\u60C5\u62A5\u7AD9",subtitle:"\u591A\u9886\u57DF\u60C5\u62A5 \xB7 \u65E5\u62A5 \xB7 \u5468\u671F\u7814\u7A76",loading:"\u52A0\u8F7D\u4E2D\u2026",loadFailed:"\u8BFB\u53D6\u5931\u8D25\uFF1A{message}",retry:"\u91CD\u8BD5",listEmpty:"\u8FD8\u6CA1\u6709\u751F\u6210\u8FC7\u65E5\u62A5",listHint:"\u5728\u300C\u4EFB\u52A1\u300D\u6807\u7B7E\u91CC\u521B\u5EFA\u5B9A\u65F6\u4EFB\u52A1\uFF0C\u6216\u8BA9\u4E3B\u4F1A\u8BDD\u8C03\u7528 dti_task_create\u3002",tasksEmpty:"\u8FD8\u6CA1\u6709\u5B9A\u65F6\u4EFB\u52A1",logsHint:"\u6D41\u6C34\u7EBF\u6BCF\u6B21\u8FD0\u884C\u90FD\u4F1A\u5728\u8FD9\u91CC\u7559\u4E0B\u8BB0\u5F55\u3002",items:"{count} \u6761",back:"\u8FD4\u56DE\u5217\u8868",scheduleUnavailable:"\u4EFB\u52A1\u670D\u52A1\u672A\u6302\u8F7D\uFF0C\u6682\u65F6\u8BFB\u4E0D\u5230\u5B9A\u65F6\u4EFB\u52A1\u3002",hostNotReady:"\u9875\u9762\u5BBF\u4E3B\u7AEF\u8FD8\u6CA1\u6709\u52A0\u8F7D\u65B0\u7248\u672C\u7684\u8DEF\u7531\u3002\u91CD\u542F DSH \u540E\u5373\u53EF\u8BFB\u53D6\u6570\u636E\u3002",viewBoard:"\u770B\u677F",viewTasks:"\u4EFB\u52A1",viewRuns:"\u8FD0\u884C",reports:"\u65E5\u62A5",addTemplate:"\u6DFB\u52A0",openHtml:"\u2197 \u6D4F\u89C8\u5668\u6253\u5F00",overview:"\u6982\u89C8",config:"\u914D\u7F6E",runs:"\u8FD0\u884C\u8BB0\u5F55",nextRun:"\u4E0B\u6B21\u8FD0\u884C",lastResult:"\u4E0A\u6B21\u7ED3\u679C",schedule:"\u65E5\u7A0B",enabled:"\u5DF2\u542F\u7528",paused:"\u5DF2\u6682\u505C",ended:"\u5DF2\u7ED3\u675F",noRunHint:"\u6DFB\u52A0\u540E\u5F00\u59CB\u8C03\u5EA6",heatmap:"\u8FD0\u884C\u5386\u53F2",heatmapYear:"{year} \u5168\u5E74",monthsShort:["1\u6708","2\u6708","3\u6708","4\u6708","5\u6708","6\u6708","7\u6708","8\u6708","9\u6708","10\u6708","11\u6708","12\u6708"],heatWeekdays:["\u5468\u4E00","","\u5468\u4E09","","\u5468\u4E94","",""],hasFailure:"\u6709\u5931\u8D25",less:"\u5C11",heatMore:"\u591A",heatFuture:"\u672A\u6765",heatNoRuns:"\u65E0\u8FD0\u884C",heatSpan:"\u6BCF\u5929 {from}\u2013{to} \u6B21",heatSpanSingle:"\u6BCF\u5929 {count} \u6B21",heatSpanOpen:"\u6BCF\u5929 {from} \u6B21\u4EE5\u4E0A",weekdayShort:["\u5468\u65E5","\u5468\u4E00","\u5468\u4E8C","\u5468\u4E09","\u5468\u56DB","\u5468\u4E94","\u5468\u516D"],weekdayNames:["\u5468\u4E00","\u5468\u4E8C","\u5468\u4E09","\u5468\u56DB","\u5468\u4E94","\u5468\u516D","\u5468\u65E5"],weekdayLetters:["\u4E00","\u4E8C","\u4E09","\u56DB","\u4E94","\u516D","\u65E5"],listSep:"\u3001",noticeTextEnded:"\u4EFB\u52A1\u5DF2\u7ED3\u675F\uFF0C\u4E0D\u518D\u8C03\u5EA6",noticeTextFailed:"\u9519\u8BEF {count} \u6761",noticeTextSucceeded:"\u8FD0\u884C\u6210\u529F",noticeTextSucceededAt:"{value}",noticeTextPaused:"\u4EFB\u52A1\u5DF2\u6682\u505C\uFF0C\u4E0D\u4F1A\u6309\u8BA1\u5212\u89E6\u53D1",noticeTextStale:"\u5DF2 {hours} \u5C0F\u65F6\u672A\u8FD0\u884C",noticesEmpty:"\u6CA1\u6709\u9700\u8981\u5904\u7406\u7684\u4E8B\u9879",noticeMore:"\u8FD8\u6709 {count} \u6761",noticeStale:"\u957F\u671F\u672A\u8FD0\u884C",noticeNever:"\u5C1A\u672A\u8FD0\u884C",notRunYet:"\u5C1A\u672A\u8FD0\u884C",openSession:"\u6253\u5F00 session",execEnv:"\u6267\u884C\u73AF\u5883",runMode:"\u8FD0\u884C\u6A21\u5F0F",category:"\u4EFB\u52A1\u5206\u7C7B",techInfo:"\u6280\u672F\u4FE1\u606F",taskId:"\u4EFB\u52A1 ID",noAutoRun:"\u5F53\u524D\u4E0D\u4F1A\u81EA\u52A8\u8FD0\u884C",resultAfterRun:"\u8FD0\u884C\u540E\u53EF\u5728\u8FD9\u91CC\u67E5\u770B\u7ED3\u679C",recentRuns:"\u6700\u8FD1 {count} \u6B21\u8FD0\u884C",fullRecord:"\u5B8C\u6574\u8BB0\u5F55",templateId:"\u6A21\u677F ID",createdAtLabel:"\u521B\u5EFA\u65F6\u95F4",updatedAtLabel:"\u66F4\u65B0\u65F6\u95F4",builtinNote:"\u5185\u7F6E\u6A21\u677F\u7684\u56FE\u6807\u56FA\u5B9A\uFF1B\u590D\u5236\u4E3A\u6211\u7684\u4EFB\u52A1\u540E\u53EF\u66F4\u6362\u3002",noRunRecord:"\u8FD8\u6CA1\u6709\u8FD0\u884C\u8BB0\u5F55",totalRuns:"\u6B21\u8FD0\u884C",success:"\u6210\u529F",failed:"\u5931\u8D25",todayReport:"\u4ECA\u65E5\u65E5\u62A5",latestItems:"\u6700\u65B0\u6761\u6570",taskTotal:"\u4EFB\u52A1\u603B\u6570",enabledTasks:"\u542F\u7528\u4E2D",totalErrors:"\u7D2F\u8BA1\u9519\u8BEF",duration:"\u8017\u65F6",steps:"\u6B65\u9AA4",toolCalls:"\u5DE5\u5177\u8C03\u7528",errors:"{count} \u6761\u9519\u8BEF",roleCostsTitle:"\u89D2\u8272\u8017\u65F6",roleCostsHint:"\u6309\u6D3B\u8DC3\u65F6\u957F\u6392\u5E8F \xB7 \u6D3B\u8DC3\u5360\u6BD4 = \u6D3B\u8DC3 / \u5899\u949F",roleColumn:"\u89D2\u8272",showRoleDetails:"\u5C55\u5F00\u89D2\u8272\u8017\u65F6",hideRoleDetails:"\u6536\u8D77\u89D2\u8272\u8017\u65F6",roleCount:"\u89D2\u8272 {count}",slowestRole:"\u6700\u6162 {role} {time}",notMeasured:"\u2014",costSummary:"\u8D39\u7528 {usd} \xB7 {cny}",costSummaryUsd:"\u8D39\u7528 {usd}",wallClock:"\u5899\u949F",activeTime:"\u6D3B\u8DC3",activeRatio:"\u6D3B\u8DC3\u5360\u6BD4",costColumn:"\u8D39\u7528",tokenColumn:"Token",turnsColumn:"\u56DE\u5408",costTotal:"\u672C\u8F6E\u5408\u8BA1",costCalls:"{count} \u6B21\u8C03\u7528",costSource:"\u6570\u636E\u6765\u81EA dsh-cost-meter \u8D26\u672C",costPerSession:"\u8D39\u7528\u6309\u4F1A\u8BDD\u5F52\u96C6\uFF0C\u4E3B\u4F1A\u8BDD\u4E0E\u5B50\u89D2\u8272\u4E0D\u91CD\u590D\u8BA1",timelineTitle:"\u65F6\u95F4\u7EBF",timelineHint:"\u8272\u5757\u4E3A\u8BE5\u89D2\u8272\u5899\u949F\u533A\u95F4 \xB7 \u6D3B\u8DC3\u4E0E\u7B49\u5F85\u7684\u5DEE\u89C1\u8868\u4E2D",runsTitle:"\u8FD0\u884C",runsHint:"\u6BCF\u6B21\u8FD0\u884C\u90FD\u4F7F\u7528\u65B0\u7684 session\uFF1B\u7EC8\u6001\u540E\u624D\u80FD\u6253\u5F00 session\u3002",runFilterAll:"\u5168\u90E8",runFilterActive:"\u8FDB\u884C\u4E2D",runFilterSucceeded:"\u6210\u529F",runFilterFailed:"\u5931\u8D25",runFilterLabel:"\u7B5B\u9009\u8FD0\u884C\u8BB0\u5F55",showErrorDetails:"\u67E5\u770B\u9519\u8BEF\u8BE6\u60C5",hideErrorDetails:"\u6536\u8D77\u9519\u8BEF\u8BE6\u60C5",errorDetailsLabel:"\u9519\u8BEF\u8BE6\u60C5",triggerManual:"\u624B\u52A8",triggerScheduled:"\u5B9A\u65F6",builtin:"\u5185\u7F6E\u6A21\u677F",manual:"\u624B\u52A8",noTemplatesHint:"\u628A\u5E38\u7528\u6307\u4EE4\u5B58\u6210\u6A21\u677F\u540E\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002",sectionTemplates:"\u6A21\u677F",runNow:"\u7ACB\u5373\u8FD0\u884C",running:"\u8FD0\u884C\u4E2D\u2026",pause:"\u6682\u505C",resume:"\u542F\u7528",trigger:"\u89E6\u53D1\u5668",freqDaily:"\u6BCF\u5929",freqWeekly:"\u6BCF\u5468",freqMonthly:"\u6BCF\u6708",weekdays:"\u661F\u671F",dayOfMonth:"\u65E5\u671F",dayOfMonthLast:"\u6708\u672B",dayFirst:"1 \u53F7",dayMidMonth:"\u6708\u4E2D",dayCustom:"\u81EA\u5B9A\u4E49",dayOfMonthItem:"{day} \u65E5",dayWorkdays:"\u5DE5\u4F5C\u65E5",dayWeekend:"\u5468\u672B",dayEvery:"\u6BCF\u5929",dayNone:"\u672A\u9009\u62E9",defaultTag:"\u9ED8\u8BA4",monthDayLabel:"{day} \u65E5",monthDayLabelStart:"{day} \u65E5\uFF08\u6708\u521D\uFF09",monthDayLabelMid:"{day} \u65E5\uFF08\u6708\u4E2D\uFF09",delete:"\u5220\u9664",deleting:"\u5220\u9664\u4E2D\u2026",deleteConfirm:"\u5220\u9664\u4EFB\u52A1\u300C{title}\u300D\uFF1F\u6B64\u64CD\u4F5C\u4E0D\u53EF\u6062\u590D\u3002",taskTitle:"\u4EFB\u52A1\u6807\u9898",taskDescription:"\u4EFB\u52A1\u8BF4\u660E",descriptionPlaceholder:"\u4E00\u53E5\u8BDD\u8BF4\u660E\u4EFB\u52A1\u76EE\u6807\uFF08\u53EF\u9009\uFF09",categoryField:"\u4EFB\u52A1\u5206\u7C7B",copyMine:"\u590D\u5236\u4E3A\u6211\u7684\u4EFB\u52A1",hibernate:"\u6062\u590D\u9ED8\u8BA4",syncTemplate:"\u540C\u6B65\u6A21\u677F",editTask:"\u7F16\u8F91",origin:"\u6765\u6E90",originBuiltin:"\u5185\u7F6E\u6A21\u677F",originCustom:"\u6211\u7684\u4EFB\u52A1",advanced:"\u9AD8\u7EA7\u8BBE\u7F6E",runTimeout:"\u6700\u957F\u8FD0\u884C\uFF08\u5206\u949F\uFF09",idleTimeout:"\u7A7A\u95F2\u8D85\u65F6\uFF08\u5206\u949F\uFF09",maxSteps:"\u6700\u5927\u6B65\u9AA4",maxToolCalls:"\u6700\u5927\u5DE5\u5177\u8C03\u7528",notifySection:"\u901A\u77E5",freqLabel:"\u9891\u7387",timeLabel:"\u65F6\u95F4",testFeishu:"\u6D4B\u8BD5\u63A8\u9001",testing:"\u6D4B\u8BD5\u4E2D\u2026",feishuOk:"\u5DF2\u9001\u8FBE",timeZone:"\u65F6\u533A",mode:"\u6A21\u5F0F",presetStandardName:"\u6807\u51C6\u6A21\u5F0F",presetPtcName:"PTC \u6A21\u5F0F",presetMinimalName:"\u6781\u7B80\u6A21\u5F0F",presetCordisName:"\u521B\u9020\u6A21\u5F0F",notifyInApp:"\u5199\u5165\u4EFB\u52A1\u901A\u77E5\u4E2D\u5FC3",notifyOnFailure:"\u5931\u8D25\u6216\u8D85\u65F6\u65F6\u63A8\u9001",notifyOnSuccess:"\u6210\u529F\u65F6\u63A8\u9001",notifyFeishu:"\u63A8\u9001\u5230\u98DE\u4E66",notifyFeishuHint:"\u98DE\u4E66 webhook \u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u914D\u7F6E\uFF1B\u672A\u914D\u7F6E\u65F6\u6B64\u5904\u5F00\u5173\u4E0D\u751F\u6548\u3002",autosaveHint:"\u4FEE\u6539\u540E\u81EA\u52A8\u4FDD\u5B58",autosavePending:"\u7B49\u5F85\u4FDD\u5B58\u2026",autosaveSaved:"\u5DF2\u81EA\u52A8\u4FDD\u5B58",autosaveFailed:"\u4FDD\u5B58\u5931\u8D25",autosaveRetry:"\u91CD\u8BD5",autosaving:"\u6B63\u5728\u4FDD\u5B58\u2026",autosaveInvalid:"\u586B\u5199\u5B8C\u6574\u540E\u81EA\u52A8\u4FDD\u5B58",categories:{daily:"\u65E5\u62A5",market:"\u5E02\u573A",weekly:"\u5468\u62A5",monthly:"\u6708\u5EA6",research:"\u7814\u7A76",monitor:"\u76D1\u63A7",newspaper:"\u62A5\u7EB8"},scheduled:"\u5B9A\u65F6",justNow:"\u521A\u521A",minutesAgo:"{n} \u5206\u949F\u524D",hoursAgo:"{n} \u5C0F\u65F6\u524D",daysAgo:"{n} \u5929\u524D",dateAgo:"{date}",filterAll:"\u5168\u90E8",filterLabel:"\u7B5B\u9009\u4EFB\u52A1",searchPlaceholder:"\u641C\u7D22\u4EFB\u52A1\u6807\u9898\u3001\u8BF4\u660E\u6216\u6307\u4EE4",noMatch:"\u6CA1\u6709\u7B26\u5408\u7B5B\u9009\u7684\u4EFB\u52A1",clearFilter:"\u6E05\u9664\u7B5B\u9009",runCancel:"\u53D6\u6D88\u8FD0\u884C",detail:"\u8BE6\u60C5",runningSince:"\u5F00\u59CB\u4E8E",elapsedNow:"\u521A\u521A",elapsedMinutes:"{count} \u5206\u949F\u524D",elapsedHours:"{count} \u5C0F\u65F6\u524D",elapsedDays:"{count} \u5929\u524D",cancelConfirm:"\u53D6\u6D88\u8FD9\u6B21\u8FD0\u884C\uFF1F",cancelFailed:"\u53D6\u6D88\u5931\u8D25",days7:"\u8FD1 7 \u5929",days30:"\u8FD1 30 \u5929",daysAll:"\u5168\u90E8\u65F6\u95F4",scheduleCol:"\u65E5\u7A0B",nextRunCol:"\u4E0B\u6B21\u8FD0\u884C",taskCol:"\u4EFB\u52A1",relToday:"\u4ECA\u5929",relTomorrow:"\u660E\u5929",relAfterTomorrow:"\u540E\u5929",relDays:"{count} \u5929\u540E",relDaysAgo:"{count} \u5929\u524D",state:{queued:"\u6392\u961F",starting:"\u542F\u52A8\u4E2D",running:"\u8FD0\u884C\u4E2D",succeeded:"\u6210\u529F",failed:"\u5931\u8D25",canceled:"\u5DF2\u53D6\u6D88",timed_out:"\u8D85\u65F6",needs_user:"\u9700\u786E\u8BA4",unknown:"\u672A\u77E5",skipped:"\u8DF3\u8FC7",missed:"\u9519\u8FC7"},newTaskTitle:"\u65B0\u5EFA\u60C5\u62A5\u4EFB\u52A1",newTaskDefaultTitle:"\u6211\u7684\u60C5\u62A5\u4EFB\u52A1",titlePlaceholder:"\u7ED9\u4EFB\u52A1\u8D77\u4E2A\u540D\u5B57",instructionPlaceholder:"\u4F8B\u5982\uFF1A\u8BFB\u53D6\u4ECA\u65E5\u76F8\u5173\u9886\u57DF\u7684\u6280\u672F\u53D1\u5E03\u3001\u4EA7\u4E1A\u52A8\u6001\u4E0E\u653F\u7B56\u4FE1\u53F7\uFF0C\u6309\u300C\u7ED3\u8BBA\u2014\u8BC1\u636E\u2014\u98CE\u9669\u300D\u6574\u7406\u6210\u4E00\u4EFD\u53EF\u590D\u6838\u7684\u60C5\u62A5\u7B80\u62A5\u3002",notifyHint:"\u53EA\u5199\u5165\u5F53\u524D profile \u7684\u4EFB\u52A1\u901A\u77E5\u4E2D\u5FC3\uFF1B\u4E0D\u4F1A\u53D1\u9001\u90AE\u4EF6\u6216\u5916\u90E8\u6D88\u606F\u3002",creating:"\u521B\u5EFA\u4E2D\u2026",titleRequired:"\u8BF7\u8F93\u5165\u4EFB\u52A1\u6807\u9898",instructionRequired:"\u8BF7\u8F93\u5165\u4EFB\u52A1\u6307\u4EE4",create:"\u521B\u5EFA",createFailed:"\u521B\u5EFA\u5931\u8D25",forceRefresh:"\u5F3A\u5236\u5237\u65B0",instructionField:"\u4EFB\u52A1\u6307\u4EE4",descriptionField:"\u4EFB\u52A1\u8BF4\u660E",runningNow:"\u8FD0\u884C\u4E2D",cancel:"\u53D6\u6D88",runHealth:"\u8FD0\u884C\u5065\u5EB7",recentIssues:"\u6700\u8FD1\u95EE\u9898",nextRuns:"\u4E0B\u6B21\u8FD0\u884C",loadMore:"\u52A0\u8F7D\u66F4\u591A",healthWindowDays:"\u6700\u8FD1 {count} \u5929",healthWindowAll:"\u5168\u90E8\u65F6\u95F4",healthViewRuns:"\u67E5\u770B\u8FD0\u884C",healthRuns:"\u8FD0\u884C",healthNoIssues:"\u6700\u8FD1 {count} \u5929\u6CA1\u6709\u5F02\u5E38\u8FD0\u884C",healthNoIssuesAll:"\u6CA1\u6709\u5F02\u5E38\u8FD0\u884C",healthRecovered:"\u5DF2\u8865\u8DD1",healthReports:"\u62A5\u544A\u72B6\u6001",healthReportsDone:"\u5B8C\u6210 {count}",scheduler:"\u8C03\u5EA6\u5668",schedulerOk:"\u6B63\u5E38",schedulerBad:"\u5F02\u5E38",nextRunsEmpty:"\u6682\u65E0\u8BA1\u5212",schedulerDetailActive:"\u8C03\u5EA6\u5668\u8FD0\u884C\u4E2D\uFF0C\u6700\u8FD1\u4E00\u6B21\u8C03\u5EA6\u5728 {value}",schedulerDetailActivePlain:"\u8C03\u5EA6\u5668\u8FD0\u884C\u4E2D",schedulerDetailStandby:"\u53E6\u4E00\u8FDB\u7A0B\u6301\u6709\u8C03\u5EA6\u6743\uFF0C\u672C\u8FDB\u7A0B\u5F85\u547D",schedulerDetailStopped:"\u6700\u8FD1\u4E00\u6B21\u8C03\u5EA6\u5728 {value}\uFF0C\u5DF2\u8D85\u8FC7\u6700\u77ED\u4EFB\u52A1\u5468\u671F\uFF08{cycle} \u5C0F\u65F6\uFF09",schedulerDetailUnavailable:"\u6CA1\u6709\u8C03\u5EA6\u8BB0\u5F55\uFF0C\u65E0\u6CD5\u786E\u8BA4\u8C03\u5EA6\u5668\u72B6\u6001",relNow:"\u5373\u5C06",relMinutes:"{count} \u5206\u949F\u540E",relHours:"{count} \u5C0F\u65F6\u540E",relMonths:"{count} \u6708\u540E",runErrNoArtifact:"\u672C\u8F6E\u6807\u8BB0\u6210\u529F\uFF0C\u4F46\u672A\u4EA7\u751F\u4EFB\u4F55\u62A5\u544A\u6587\u4EF6\u3002",runErrNoTurnBoundary:"\u672A\u8BB0\u5F55\u5230\u56DE\u5408\u7ED3\u675F\uFF0C\u7ED3\u679C\u672A\u77E5\u3002",runErrUnknownRestart:"\u8FDB\u7A0B\u91CD\u542F\u524D\u65E0\u6CD5\u786E\u8BA4\u672C\u8F6E\u662F\u5426\u7ED3\u675F\uFF0C\u7ED3\u679C\u672A\u77E5\uFF1B\u4E3A\u907F\u514D\u91CD\u590D\u6267\u884C\uFF0C\u672A\u81EA\u52A8\u91CD\u8BD5\u3002",runErrRecovered:"\u8FDB\u7A0B\u91CD\u542F\u524D\u56DE\u5408\u5DF2\u7ED3\u675F\uFF08{status}\uFF09\uFF0C\u6309\u8BE5\u7EC8\u6001\u6536\u53E3\u3002",runErrSkippedOverlap:"\u4E0A\u4E00\u8F6E\u5C1A\u672A\u7ED3\u675F\uFF0C\u672C\u8C03\u5EA6\u70B9\u8DF3\u8FC7\u3002",showRail:"\u5C55\u5F00\u53F3\u4FA7",hideRail:"\u6536\u8D77\u53F3\u4FA7",collapsePanel:"\u6536\u8D77\u9762\u677F",expandPanel:"\u5C55\u5F00\u9762\u677F",more:"\u66F4\u591A\u64CD\u4F5C",freqOnce:"\u4EC5\u4E00\u6B21",allTemplatesAdded:"\u6240\u6709\u6A21\u677F\u90FD\u5DF2\u6DFB\u52A0\u3002\u5220\u9664\u5BF9\u5E94\u4EFB\u52A1\u540E\uFF0C\u6A21\u677F\u4F1A\u91CD\u65B0\u51FA\u73B0\u5728\u8FD9\u91CC\u3002",tasksFromTemplateOnly:"\u4EFB\u52A1\u7531\u6A21\u677F\u521B\u5EFA\uFF0C\u4E0B\u65B9\u6A21\u677F\u533A\u9009\u4E00\u4E2A\u5373\u53EF\u3002",duplicate:"\u590D\u5236\u4EFB\u52A1",copySuffix:"\uFF08\u526F\u672C\uFF09",deleteTask:"\u5220\u9664\u4EFB\u52A1",deleteTaskConfirm:"\u786E\u5B9A\u5220\u9664\u300C{title}\u300D\uFF1F\u6B64\u64CD\u4F5C\u4E0D\u53EF\u6062\u590D\u3002",sortBy:"\u6392\u5E8F",sortRecent:"\u6700\u8FD1\u8FD0\u884C",sortTitle:"\u540D\u79F0",sortStatus:"\u72B6\u6001",pickedCount:"{count} \u9879\u5DF2\u9009",clearPicked:"\u53D6\u6D88\u9009\u62E9",bulkFailed:"{count}/{total} \u9879\u64CD\u4F5C\u5931\u8D25\uFF1A{reason}",bannerScheduleUnavailable:"\u4EFB\u52A1\u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u4EFB\u52A1\u4E0E\u8FD0\u884C\u6570\u636E\u65E0\u6CD5\u8BFB\u53D6",bannerRecentIssues:"\u6709 {count} \u4E2A\u4EFB\u52A1\u6700\u8FD1\u8FD0\u884C\u5F02\u5E38",dismissBanner:"\u5173\u95ED\u63D0\u793A",actionFailed:"\u64CD\u4F5C\u5931\u8D25",newTask:"\u65B0\u5EFA\u4EFB\u52A1",autoMode:"\u81EA\u52A8\u6A21\u5F0F",status:"\u72B6\u6001",notices:"\u901A\u77E5\u4E2D\u5FC3",taskPrompt:"\u4EFB\u52A1\u6307\u4EE4",workspace:"\u5DE5\u4F5C\u533A",notAdded:"\u672A\u6DFB\u52A0",followDefault:"\u8DDF\u968F\u9ED8\u8BA4\u5DE5\u4F5C\u533A",tasksHint:"\u70B9\u51FB\u4EFB\u52A1\u884C\u67E5\u770B\u8BE6\u60C5\u3001\u8FD0\u884C\u8BB0\u5F55\u548C\u914D\u7F6E\u3002"},en:{panel:"DTi Intelligence",title:"DTi Intelligence",subtitle:"Multi-domain intelligence \xB7 daily \xB7 periodic",loading:"Loading\u2026",loadFailed:"Failed to load: {message}",retry:"Retry",listEmpty:"No report has been generated yet",listHint:"Create a scheduled task in Tasks, or call dti_task_create from the main session.",tasksEmpty:"No scheduled task yet",logsHint:"Every pipeline run leaves a record here.",items:"{count} items",back:"Back to reports",scheduleUnavailable:"The schedule service is not mounted, so tasks are unavailable.",hostNotReady:"The page host has not loaded the new route yet. Restart DSH to read data.",viewBoard:"Board",viewTasks:"Tasks",viewRuns:"Runs",reports:"Reports",addTemplate:"Add",openHtml:"\u2197 Open in browser",overview:"Overview",config:"Config",runs:"Runs",nextRun:"Next run",lastResult:"Last result",schedule:"Schedule",enabled:"Enabled",paused:"Paused",ended:"Ended",noRunHint:"Add it to start scheduling",notRunYet:"Not run yet",openSession:"Open session",execEnv:"Execution",runMode:"Mode",category:"Category",techInfo:"Technical",taskId:"Task ID",noAutoRun:"This task will not run on its own",resultAfterRun:"Results appear here after a run",recentRuns:"Recent {count} runs",fullRecord:"Full history",templateId:"Template ID",createdAtLabel:"Created",updatedAtLabel:"Updated",builtinNote:"The icon of a built-in template is fixed; copy it as your own task to change it.",noRunRecord:"No run recorded yet",totalRuns:"runs",success:"Succeeded",failed:"Failed",todayReport:"Reports today",latestItems:"Latest items",taskTotal:"Tasks",enabledTasks:"Enabled",totalErrors:"Total errors",duration:"Duration",steps:"Steps",toolCalls:"Tool calls",errors:"{count} errors",roleCostsTitle:"Role time",roleCostsHint:"Sorted by active time \xB7 Active ratio = active / wall clock",roleColumn:"Role",showRoleDetails:"Show role time",hideRoleDetails:"Hide role time",roleCount:"Roles {count}",slowestRole:"Slowest {role} {time}",notMeasured:"\u2014",costSummary:"Cost {usd} \xB7 {cny}",costSummaryUsd:"Cost {usd}",wallClock:"Wall clock",activeTime:"Active",activeRatio:"Active ratio",costColumn:"Cost",tokenColumn:"Token",turnsColumn:"Turns",costTotal:"Run total",costCalls:"{count} calls",costSource:"From the dsh-cost-meter ledger",costPerSession:"Cost is per session; the lead and sub-roles are not double counted",timelineTitle:"Timeline",timelineHint:"Bars are wall-clock spans; active vs waiting is in the table",runsTitle:"Runs",runsHint:"Each run uses a new session; open it only after it finishes.",runFilterAll:"All",runFilterActive:"Active",runFilterSucceeded:"Succeeded",runFilterFailed:"Failed",runFilterLabel:"Filter runs",showErrorDetails:"Show error details",hideErrorDetails:"Hide error details",errorDetailsLabel:"Error details",triggerManual:"Manual",triggerScheduled:"Scheduled",builtin:"Built-in",manual:"Manual",noTemplatesHint:"Saved prompts show up here.",sectionTemplates:"Templates",heatmap:"Run history",heatmapYear:"{year} full year",monthsShort:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],heatWeekdays:["Mon","","Wed","","Fri","",""],hasFailure:"Has failure",less:"Less",heatMore:"More",heatFuture:"Future",heatNoRuns:"No runs",heatSpan:"{from}\u2013{to} runs a day",heatSpanSingle:"{count} runs a day",heatSpanOpen:"{from}+ runs a day",weekdayShort:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],weekdayNames:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],weekdayLetters:["M","T","W","T","F","S","S"],listSep:", ",notices:"Alerts",noticesEmpty:"Nothing needs attention",noticeMore:"{count} more",noticeTextEnded:"Task ended; no longer scheduled",noticeTextFailed:"{count} error(s)",noticeTextSucceeded:"Run succeeded",noticeTextSucceededAt:"{value}",noticeTextPaused:"Task paused; will not fire on schedule",noticeTextStale:"Not run for {hours} hour(s)",noticeStale:"Stale",noticeNever:"Never run",runNow:"Run now",running:"Running\u2026",pause:"Pause",resume:"Enable",trigger:"Trigger",freqDaily:"Daily",freqWeekly:"Weekly",freqMonthly:"Monthly",weekdays:"Weekdays",dayOfMonth:"Day",dayOfMonthLast:"Last day",dayFirst:"1st",dayMidMonth:"Mid-month",dayCustom:"Custom",dayOfMonthItem:"{day}",dayWorkdays:"Workdays",dayWeekend:"Weekend",dayEvery:"Every day",dayNone:"None",defaultTag:"default",monthDayLabel:"{day}",monthDayLabelStart:"{day} (month start)",monthDayLabelMid:"{day} (mid-month)",delete:"Delete",deleting:"Deleting\u2026",deleteConfirm:'Delete task "{title}"? This cannot be undone.',taskTitle:"Task title",taskPrompt:"Task prompt",taskDescription:"Description",descriptionPlaceholder:"One line describing the goal (optional)",categoryField:"Category",copyMine:"Copy as my task",hibernate:"Restore default",syncTemplate:"Sync template",editTask:"Edit",origin:"Origin",originBuiltin:"Built-in",originCustom:"My task",advanced:"Advanced",runTimeout:"Max run (min)",idleTimeout:"Idle timeout (min)",maxSteps:"Max steps",maxToolCalls:"Max tool calls",notifySection:"Notifications",freqLabel:"Frequency",timeLabel:"Time",testFeishu:"Send test",testing:"Testing\u2026",feishuOk:"Delivered",timeZone:"Time zone",workspace:"Workspace",mode:"Mode",notAdded:"Not added",followDefault:"Follow the default workspace",presetStandardName:"Standard",presetPtcName:"PTC",presetMinimalName:"Minimal",presetCordisName:"Creator",notifyInApp:"Write to the task inbox",notifyOnFailure:"Push on failure or timeout",notifyOnSuccess:"Push on success",notifyFeishu:"Push to Feishu",notifyFeishuHint:"The Feishu webhook is set in the plugin settings; this switch does nothing until it is.",autosaveHint:"Edits save automatically",autosavePending:"Pending\u2026",autosaveSaved:"Saved",autosaveFailed:"Save failed",autosaveRetry:"Retry",autosaving:"Saving\u2026",autosaveInvalid:"Complete the fields to save",categories:{daily:"Daily",market:"Market",weekly:"Weekly",monthly:"Monthly",research:"Research",monitor:"Monitor",newspaper:"Newspaper"},scheduled:"Scheduled",justNow:"just now",minutesAgo:"{n}m ago",hoursAgo:"{n}h ago",daysAgo:"{n}d ago",dateAgo:"{date}",filterAll:"All",filterLabel:"Filter tasks",searchPlaceholder:"Search title, description or instruction",noMatch:"No task matches the filter",clearFilter:"Clear filter",runCancel:"Cancel run",detail:"Details",runningSince:"Started",elapsedNow:"just now",elapsedMinutes:"{count} min ago",elapsedHours:"{count} h ago",elapsedDays:"{count} d ago",cancelConfirm:"Cancel this run?",cancelFailed:"Cancel failed",days7:"Last 7 days",days30:"Last 30 days",daysAll:"All time",tasksHint:"Click a task to see details, runs and settings.",scheduleCol:"Schedule",nextRunCol:"Next run",taskCol:"Task",relToday:"today",relTomorrow:"tomorrow",relAfterTomorrow:"in 2 days",relDays:"in {count} days",relDaysAgo:"{count} days ago",state:{queued:"Queued",starting:"Starting",running:"Running",succeeded:"Succeeded",failed:"Failed",canceled:"Canceled",timed_out:"Timed out",needs_user:"Needs user",unknown:"Unknown",skipped:"Skipped",missed:"Missed"},newTask:"New task",newTaskTitle:"New research task",newTaskDefaultTitle:"My research task",titlePlaceholder:"Name this task",instructionPlaceholder:"e.g. Read today\u2019s relevant-domain technical releases, industry moves and policy signals, then write a verifiable intelligence brief under Conclusion \u2014 Evidence \u2014 Risk.",autoMode:"Auto mode",notifyHint:"Writes to this profile\u2019s task inbox only; no email or external message is sent.",creating:"Creating\u2026",titleRequired:"Task title is required",instructionRequired:"Task instruction is required",create:"Create",createFailed:"Create failed",forceRefresh:"Force refresh",instructionField:"Task instruction",descriptionField:"Description",runningNow:"Running",cancel:"Cancel",runHealth:"Run health",recentIssues:"Recent issues",nextRuns:"Next runs",loadMore:"Load more",healthWindowDays:"Last {count} days",healthWindowAll:"All time",healthViewRuns:"View runs",healthRuns:"Runs",healthNoIssues:"No failed runs in the last {count} days",healthNoIssuesAll:"No failed runs",healthRecovered:"Re-ran",healthReports:"Reports",healthReportsDone:"{count} done",scheduler:"Scheduler",schedulerOk:"OK",schedulerBad:"Failing",nextRunsEmpty:"Nothing scheduled",schedulerDetailActive:"Scheduler running; last fire {value}",schedulerDetailActivePlain:"Scheduler running",schedulerDetailStandby:"Another process holds the scheduler lease; this one stands by",schedulerDetailStopped:"Last fire {value}, shortest task cycle {cycle} h",schedulerDetailUnavailable:"No scheduler records; state unknown",relNow:"soon",relMinutes:"in {count} min",relHours:"in {count} h",relMonths:"in {count} mo",runErrNoArtifact:"The run was marked successful but wrote no report file.",runErrNoTurnBoundary:"No turn end was recorded; the result is unknown.",runErrUnknownRestart:"A restart left this run unable to prove it finished; it was not retried automatically.",runErrRecovered:"The turn had already ended before the restart ({status}); settled to that status.",runErrSkippedOverlap:"The previous run was still active, so this occurrence was skipped.",status:"Status",showRail:"Show right rail",hideRail:"Hide right rail",collapsePanel:"Collapse panel",expandPanel:"Expand panel",more:"More actions",freqOnce:"Once",allTemplatesAdded:"Every template is already added. Delete its task and the template returns here.",tasksFromTemplateOnly:"Tasks come from templates; pick one below.",duplicate:"Duplicate",copySuffix:" (Copy)",deleteTask:"Delete task",deleteTaskConfirm:'Delete "{title}"? This cannot be undone.',sortBy:"Sort",sortRecent:"Recent",sortTitle:"Title",sortStatus:"Status",pickedCount:"{count} selected",clearPicked:"Clear",bulkFailed:"{count}/{total} failed: {reason}",bannerScheduleUnavailable:"The schedule service is unavailable; tasks and runs cannot be read",bannerRecentIssues:"{count} task(s) failed recently",dismissBanner:"Dismiss",actionFailed:"Action failed"}};let _e=null;function J(){try{if(_e==="zh"||_e==="en")return _e;const t=typeof navigator<"u"?navigator.language:"zh";return String(t).toLowerCase().startsWith("en")?"en":"zh"}catch{return"zh"}}const a=(t,i)=>{let r=(K[J()]||K.zh)[t]||t;return i?r.replace(/\{(\w+)\}/g,(n,o)=>i[o]===void 0||i[o]===null?n:String(i[o])):r},it={daily:"M4 5h13a2 2 0 0 1 2 2v12H6a2 2 0 0 1-2-2V5Zm2 4h9M6 13h9M6 16h6",weekly:"M4 6h14v13H4V6Zm0 4h14M8 4v4M14 4v4M8 13h3v3H8z",monthly:"M4 5h14v14H4V5Zm0 4h14M9 3v4M13 3v4M7 13h2m2 0h2m-6 3h2m2 0h2",research:"M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm5 13 4 4",monitor:"M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4v4l3 2",newspaper:"M4 4h14v14H4V4Zm7 0v14M6 8h3m-3 3h3m-3 3h3m6-6h3m-3 3h3m-3 3h3",market:"M4 18h14M6 15V9m4 6V5m4 10v-4m4 4V7"};function we({category:t,size:i}){const r=Object.prototype.hasOwnProperty.call(it,t)?t:"daily",n="dti-kind-icon "+r+(i?" "+i:"");return e("span",{className:n,"aria-hidden":"true"},e("svg",{viewBox:"0 0 22 22",fill:"none",stroke:"currentColor","stroke-width":"1.7","stroke-linecap":"round","stroke-linejoin":"round"},e("path",{d:it[r]})))}const rt=`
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
  `;function pe(t){if(!t)return"";const i=new Date(t);if(Number.isNaN(i.getTime()))return String(t);const r=n=>String(n).padStart(2,"0");return i.getFullYear()+"-"+r(i.getMonth()+1)+"-"+r(i.getDate())+" "+r(i.getHours())+":"+r(i.getMinutes())}function ga(t){if(!t)return"";const i=new Date(t);if(Number.isNaN(i.getTime()))return String(t);const r=n=>String(n).padStart(2,"0");return i.getFullYear()+"-"+r(i.getMonth()+1)+"-"+r(i.getDate())+" "+r(i.getHours())+":"+r(i.getMinutes())+":"+r(i.getSeconds())}function It(t){if(!t)return"";const i=new Date(t);if(Number.isNaN(i.getTime()))return String(t);const r=n=>String(n).padStart(2,"0");return r(i.getMonth()+1)+"/"+r(i.getDate())+" "+r(i.getHours())+":"+r(i.getMinutes())}function xa(t){if(!t)return"";const i=Date.parse(String(t));if(!Number.isFinite(i))return String(t);const r=i-Date.now();if(r<=6e4)return a("relNow");const n=Math.floor(r/6e4);if(n<60)return a("relMinutes",{count:n});const o=Math.floor(n/60);if(o<24)return a("relHours",{count:o});const s=Math.floor(o/24);return s<30?a("relDays",{count:s}):s<60?a("relMonths",{count:1}):It(t)}function Ot(t){const i=[1,2,3,4,5,6,7],r=[...new Set((Array.isArray(t)?t:[]).map(Number).filter(o=>i.includes(o)))].sort((o,s)=>o-s);if(r.length===0)return"";if(r.length===7)return a("dayEvery");if(r.length===5&&[1,2,3,4,5].every(o=>r.includes(o)))return a("dayWorkdays");if(r.length===2&&[6,7].every(o=>r.includes(o)))return a("dayWeekend");const n=K[J()].weekdayNames||[];return r.map(o=>n[o-1]||"").filter(Boolean).join(K[J()].listSep||"\u3001")}function nt(t){if(!t)return"";const i=Date.parse(String(t));if(!Number.isFinite(i))return"";const r=Math.max(0,Math.floor((Date.now()-i)/6e4));if(r<1)return a("elapsedNow");if(r<60)return a("elapsedMinutes",{count:r});const n=Math.floor(r/60);return n<24?a("elapsedHours",{count:n}):a("elapsedDays",{count:Math.floor(n/24)})}function ba(t){if(!t)return"";const i=new Date(t);if(Number.isNaN(i.getTime()))return"";const r=new Date;r.setHours(0,0,0,0);const n=new Date(i);n.setHours(0,0,0,0);const o=Math.round((n.getTime()-r.getTime())/864e5);return o===0?a("relToday"):o===1?a("relTomorrow"):o===2?a("relAfterTomorrow"):o>2?a("relDays",{count:o}):o===-1?a("relDaysAgo",{count:1}):o<-1?a("relDaysAgo",{count:Math.abs(o)}):""}function Le(t){const i=Number(t);return Number.isFinite(i)?"$"+(i>=.001?i.toFixed(3):i.toFixed(4)):"\u2014"}function _t(t){const i=Number(t);return Number.isFinite(i)?"\xA5"+i.toFixed(2):""}function va(t){const i=Number(t);return!Number.isFinite(i)||i<=0?"\u2014":i>=1e6?(i/1e6).toFixed(1)+"M":i>=1e3?Math.round(i/1e3)+"K":String(Math.round(i))}function ya(){if(typeof document>"u")return;const t=document.getElementById(Ft);if(t){t.textContent!==rt&&(t.textContent=rt);return}const i=document.createElement("style");i.id=Ft,i.dataset.dtiPage="true",i.textContent=rt,document.head.appendChild(i)}function Lt({size:t}){return e(ua,{size:t})}const Pe=new Map,ke=new Map,st=1,ot="dti.page.snapshot.v1",Pt=600*1e3,dt=200*1024,wa=/^(?:token|accessToken|refreshToken|secret|password|passwd|apiKey|apikey|authorization|cookie|setCookie|webhook|webhookUrl|prompt|instruction|html|raw|rawHtml|content|body|markdown|text|stack)$/i;let Ne=0,Se=!1,lt=0,ct=0;function Te(){try{if(typeof performance<"u"&&performance&&typeof performance.now=="function")return performance.now()}catch{}return Date.now()}ct=Te();function Ht(){lt=Te()}function He(t){return t==null||t===""?ot:ot+":"+String(t)}function ka(t){try{return typeof localStorage<"u"&&localStorage?localStorage.getItem(t):null}catch{return null}}function Na(t,i){try{if(typeof localStorage<"u"&&localStorage)return localStorage.setItem(t,i),!0}catch{}return!1}function Sa(t){try{typeof localStorage<"u"&&localStorage&&localStorage.removeItem(t)}catch{}}function ut(t,i){if(t==null)return t;if(typeof t=="string")return t.length>2048?t.slice(0,2048)+"\u2026":t;if(typeof t=="number"||typeof t=="boolean")return t;if(!(i>5)){if(Array.isArray(t)){const r=[];for(const n of t.slice(0,120)){const o=ut(n,i+1);o!==void 0&&r.push(o)}return r}if(typeof t=="object"){const r={};for(const n of Object.keys(t)){if(wa.test(n))continue;const o=ut(t[n],i+1);o!==void 0&&(r[n]=o)}return r}}}function pt(t,i){try{const r=ka(He(t));if(!r)return;const n=JSON.parse(r);if(!n||n.v!==st||typeof n.at!="number")return;const o=i===void 0?Date.now():Number(i);if(!Number.isFinite(o))return;if(o-n.at>Pt){Sa(He(t));return}return n.data}catch{return}}function jt(t,i,r){try{const n=JSON.stringify(i);if(!n||n.length>dt)return!1;const o=ut(i,0),s={v:st,at:r===void 0?Date.now():Number(r),data:o},d=JSON.stringify(s);return!d||d.length>dt?!1:Na(He(t),d)}catch{return!1}}function me(t){const i=String(t||""),r=Pe.get(i);if(r)return r;const n=pt(i);if(n!==void 0){const o={data:n,status:"ready",updatedAt:Date.now(),fromSnapshot:!0};return Pe.set(i,o),o}return null}function Bt(){Pe.clear(),ke.clear()}function Ta(){try{if(typeof localStorage<"u"&&localStorage){const t=[];for(let i=0;i<localStorage.length;i+=1){const r=localStorage.key(i);r&&r.indexOf("dti.")===0&&t.push(r)}t.forEach(i=>localStorage.removeItem(i))}}catch{}try{if(typeof sessionStorage<"u"&&sessionStorage){const t=[];for(let i=0;i<sessionStorage.length;i+=1){const r=sessionStorage.key(i);r&&r.indexOf("dti.")===0&&t.push(r)}t.forEach(i=>sessionStorage.removeItem(i))}}catch{}Bt();try{typeof caches<"u"&&caches&&typeof caches.keys=="function"&&caches.keys().then(t=>t.forEach(i=>{try{caches.delete(i)}catch{}})).catch(()=>{})}catch{}try{const t=new URL(window.location.href);t.searchParams.set("__dti_reload",String(Date.now())),window.location.replace(t.toString())}catch{try{window.location.reload()}catch{}}}function je(t,i){const r=String(t||"");if(ke.has(r))return ke.get(r);const n=fetch(Oe+r,{headers:{accept:"application/json"}}).then(async s=>{if(s.status===404){const l=new Error("host_not_ready");throw l.code="host_not_ready",l}const d=await s.json().catch(()=>({}));if(!s.ok)throw new Error(d.reason||d.error||"HTTP "+s.status);return d}).then(s=>(Pe.set(r,{data:s,status:"ready",updatedAt:Date.now()}),i!==!1&&jt(r,s),s));ke.set(r,n);const o=()=>{ke.delete(r)};return n.then(o,o),n}function qt(t){return pt(t)!==void 0}function Be(){if(Se)return;const t=Date.now();if(Ne&&t-Ne<1e4)return;Se=!0,Ne=t;const i=[];try{qt("/summary")||i.push(je("/summary")),qt("/reports?days=0&limit=20")||i.push(je("/reports?days=0&limit=20"))}catch{Ne=0,Se=!1;return}Promise.all(i).then(()=>{Se=!1},()=>{Ne=0,Se=!1})}function X(t,i){const r=String(t||""),[n,o]=p.useState(()=>{const s=me(r);return s?{status:"revalidating",data:s.data,error:"",code:"",fromCache:!0}:{status:"loading",data:null,error:"",code:"",fromCache:!1}});return p.useEffect(()=>{let s=!0;const d=me(r);return o(d?{status:"revalidating",data:d.data,error:"",code:"",fromCache:!0}:{status:"loading",data:null,error:"",code:"",fromCache:!1}),d&&!d.fromSnapshot&&i===0&&Date.now()-d.updatedAt<1e3?(o({status:"ready",data:d.data,error:"",code:"",fromCache:!0}),()=>{s=!1}):(je(r).then(l=>{s&&o({status:"ready",data:l,error:"",code:"",fromCache:!1})}).catch(l=>{if(!s)return;const h=me(r);o({status:"error",data:h?h.data:null,error:l&&l.message?l.message:String(l),code:l&&l.code?l.code:"",fromCache:!!h})}),()=>{s=!1})},[r,i]),n}function $(t,i){return fetch(Oe+t,{method:"POST",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify(i||{})}).then(async r=>{const n=await r.json().catch(()=>({}));if(!r.ok)throw new Error(n.message||n.reason||n.error||"HTTP "+r.status);return n})}function mt(t){const i=String(t.className||""),r=i.includes("dti-pill-ok")?"success":i.includes("dti-pill-warn")?"warning":i.includes("dti-pill-err")?"danger":"neutral",n={...t};return delete n.className,e(fa,{tone:r,...n})}function q(t){const i=String(t.className||""),r=i.includes("dti-btn-primary")?"primary":i.includes("dti-btn-ghost")?"ghost":"outline",n=i.includes("dti-btn-sm")?"sm":void 0,o={...t};delete o.className;const d=i.includes("dti-btn-native")?"":i.split(/\s+/).filter(l=>l&&!l.startsWith("dti-btn")).concat(["dti-btn"],r==="primary"?["dti-btn-primary"]:[],i.includes("dti-btn-danger")?["dti-btn-danger"]:[]).join(" ");return e(ma,{variant:r,...n===void 0?{}:{size:n},...o,...d?{className:d}:{}})}function ge({label:t,onClick:i,primary:r,busyLabel:n}){const[o,s]=p.useState(!1),[d,l]=p.useState("");return e("span",{className:"dti-action"},e(q,{className:"dti-btn"+(r?" dti-btn-primary":"")+" dti-btn-sm",type:"button",disabled:o,onClick:async()=>{s(!0),l("");try{await i()}catch(h){l(h.message||String(h))}finally{s(!1)}}},o?n||"\u2026":t),d?e("span",{className:"dti-action-error"},d):null)}function qe({message:t,code:i,onRetry:r}){const n=i==="host_not_ready"?a("hostNotReady"):a("loadFailed",{message:t});return e("div",{className:"dti-banner dti-banner-err dti-error-banner",role:"alert"},e("span",{className:"dti-banner-text"},n),r?e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:r},a("retry")):null)}function Ma(t){const i=String(t&&t.kind||"");return i==="ended"?a("noticeTextEnded"):i==="failed"?a("noticeTextFailed",{count:Number(t.errorCount)||0}):i==="succeeded"?a("noticeTextSucceeded"):i==="paused"?a("noticeTextPaused"):i==="stale"?a("noticeTextStale",{hours:Number(t.hours)||0}):String(t&&t.detail||"")}function Ca(t){const i=t&&(t.runAt||t.completedAt);if(!i)return Ma(t);const r=ga(i);if(t.kind!=="failed")return r;const n=Number(t.errorCount)||0;return n>0?r+" \xB7 "+a("noticeTextFailed",{count:n}):r}function We({shown:t,total:i,hasMore:r,onMore:n,busy:o}){return e("div",{className:"dti-pager"},e("span",{className:"dti-card-meta"},t+" / "+i),r?e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:n,disabled:o===!0},a(o===!0?"loading":"loadMore")):null)}function ht({state:t,onRetry:i,skeleton:r,children:n}){if(t.status==="loading")return r||e(za,{rows:3});if(t.status==="error"){if(t.data!=null)return e("div",{className:"dti-state-with-error"},e(qe,{message:t.error,code:t.code,onRetry:i}),n(t.data));const o=t.code==="host_not_ready"?a("hostNotReady"):a("loadFailed",{message:t.error});return e("div",{className:"dti-error"},e("div",{className:"dti-error-text"},o),e(q,{className:"dti-btn",type:"button",onClick:i},a("retry")))}return n(t.data)}function Ra({version:t,onRetry:i}){const r=X("/summary",t),n=r.data&&r.data.health?r.data.health:null,o=r.status==="error"?String(r.error||""):"",[s,d]=p.useState(!1);p.useEffect(()=>{o||d(!1)},[o]);const[l,h]=p.useState(()=>{try{const x=typeof localStorage<"u"?localStorage.getItem("dti.banners.issues.dismissed"):null,v=x?JSON.parse(x):[];return Array.isArray(v)?v:[]}catch{return[]}}),u=x=>String(x&&x.taskId||"")+"|"+String(x&&x.startedAt||"")+"|"+String(x&&x.status||""),m=[];n&&n.unavailable&&m.push(e("div",{key:"unavailable",className:"dti-banner dti-banner-warn"},e("span",{className:"dti-banner-text"},a("bannerScheduleUnavailable"))));const N=n&&Array.isArray(n.recentIssues)?n.recentIssues:[],b=new Set(l),y=N.filter(x=>!b.has(u(x)));return N.length>0&&y.length>0&&m.push(e("div",{key:"issues",className:"dti-banner dti-banner-warn"},e("span",{className:"dti-banner-text"},a("bannerRecentIssues",{count:N.length})),e("button",{type:"button",className:"dti-banner-close","aria-label":a("dismissBanner"),title:a("dismissBanner"),onClick:()=>{const x=N.map(u);h(x);try{typeof localStorage<"u"&&localStorage.setItem("dti.banners.issues.dismissed",JSON.stringify(x))}catch{}}},"\xD7"))),o&&!s&&m.push(e("div",{key:"load",className:"dti-banner dti-banner-err"},e("span",{className:"dti-banner-text"},o),i?e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:i},a("retry")):null,e("button",{type:"button",className:"dti-banner-close","aria-label":a("dismissBanner"),title:a("dismissBanner"),onClick:()=>d(!0)},"\xD7"))),m.length===0?null:e("div",{className:"dti-banners"},m)}function Ge({title:t,hint:i,icon:r}){return e("div",{className:"dti-empty"},r?e("div",{className:"dti-empty-icon"},r):null,e("div",{className:"dti-empty-title"},t),i?e("div",{className:"dti-empty-hint"},i):null)}function Wt({label:t,value:i,hint:r,tone:n,size:o,onClick:s}){const d=e("div",{className:"dti-stat"+(s?" dti-stat-link":"")},e("div",{className:"dti-stat-label"},t),e("div",{className:"dti-stat-value"+(o==="sm"?" dti-stat-value-sm":"")+(n?" dti-stat-"+n:"")},String(i)),r?e("div",{className:"dti-stat-hint"},r):null);return s?e("button",{type:"button",className:"dti-stat-btn",onClick:s},d):d}function Aa(t){try{const i=typeof document<"u"&&document.getElementById("dti-anchor-"+t);i&&typeof i.scrollIntoView=="function"&&i.scrollIntoView({behavior:"smooth",block:"start"})}catch{}}function Me(t){const i=Number(t)||0;if(i<=0)return"\u2014";if(i<1e3)return i+"ms";const r=Math.round(i/1e3);return r<60?r+"s":Math.floor(r/60)+"m "+r%60+"s"}function Da(t){return t.kind==="succeeded"?a("success"):t.kind==="failed"?a("failed"):t.kind==="stale"?a("noticeStale"):t.kind==="never"?a("noticeNever"):t.kind==="paused"?a("paused"):t.kind==="ended"?a("ended"):a("status")}function za({rows:t}){const i=Number(t)||3,r=[];for(let n=0;n<i;n+=1)r.push(e("div",{key:String(n),className:"dti-skeleton-row"},e("div",{className:"dti-skeleton-bar dti-skeleton-lg"}),e("div",{className:"dti-skeleton-bar dti-skeleton-sm"})));return e("div",{className:"dti-skeleton","aria-hidden":"true"},r)}function A({width:t,height:i,radius:r,className:n}){const o={};return t!=null&&(o.width=t),i!=null&&(o.height=i),r!=null&&(o.borderRadius=r),e("div",{className:"dti-skel-block"+(n?" "+n:""),style:Object.keys(o).length?o:void 0})}function xe({children:t}){return e("div",{className:"dti-skel","aria-busy":"true"},e("span",{className:"dti-skel-label",role:"status","aria-live":"polite"},a("loading")),t)}function ft({className:t,children:i}){return e("div",{className:t+" dti-skel-row","aria-hidden":"true"},i)}function Gt({count:t}){const i=[];for(let r=0;r<t;r+=1)i.push(e(ft,{key:"brief"+r,className:"dti-brief-card"},e("span",{className:"dti-brief-top"},e(A,{width:22,height:22,radius:6}),e(A,{width:52,height:18,radius:999}),e(A,{width:44,height:12}),e("span",{className:"dti-brief-spacer"}),e(A,{width:48,height:12})),e(A,{width:"62%",height:16}),e(A,{width:"92%",height:12}),e(A,{width:"76%",height:12})));return e("div",{className:"dti-brief-list"},i)}function Ea({railOpen:t=!0}){const i=e("div",{className:"dti-filter-row dti-board-filter","aria-hidden":"true"},[0,1,2].map(d=>e(A,{key:"filter"+d,width:62,height:26,radius:999})),e(A,{width:92,height:26,radius:999}),e(A,{width:96,height:26,radius:999})),r=[];for(let d=0;d<5;d+=1)r.push(e("div",{key:"stat"+d,className:"dti-stat dti-skel-row","aria-hidden":"true"},e(A,{width:"46%",height:11}),e(A,{width:"68%",height:22}),e(A,{width:"58%",height:11})));const n=(d,l)=>{const h=[];for(let u=0;u<l;u+=1)h.push(e("div",{key:d+u,className:"dti-health-row"},e(A,{width:"56%",height:11}),e(A,{width:44,height:10,className:"dti-card-meta"})));return h},o=(d,l,h)=>e("div",{key:d,className:"dti-railpanel dti-skel-row","aria-hidden":"true"},e("div",{className:"dti-railpanel-head"},e(A,{width:70,height:12}),e(A,{width:14,height:12})),l?e("div",{className:"dti-health-grid"},e(A,{width:28,height:11}),e(A,{width:"76%",height:11})):null,h),s=e("aside",{className:"dti-rail","aria-hidden":"true"},o("health",!0,n("issue",3)),o("notices",!1,n("notice",2)));return e(xe,null,e("div",{className:"dti-board-head"},i,e("div",{className:"dti-stats dti-stats-full","aria-hidden":"true"},r)),e("div",{className:"dti-split","data-rail":t===!0?"open":"closed"},e("div",{className:"dti-split-main"},e("div",{className:"dti-reports-page"},e("div",{"aria-hidden":"true"},e(Gt,{count:5})))),e("div",{className:"dti-split-rail",hidden:t!==!0},s)))}function Fa(){const t=[];for(let i=0;i<6;i+=1)t.push(e(ft,{key:"row"+i,className:"dti-task-row"},e(A,{width:16,height:16,radius:4}),e(A,{width:32,height:32,radius:8}),e(A,{width:"78%",height:13}),e(A,{width:"64%",height:11}),e(A,{width:"56%",height:11}),e(A,{width:56,height:22,radius:999})));return e(xe,null,e("div",{className:"dti-page-body"},e("div",{className:"dti-filter-row","aria-hidden":"true"},[0,1,2].map(i=>e(A,{key:"chip"+i,width:58,height:26,radius:999})),e(A,{width:220,height:26,radius:8})),e("div",{className:"dti-table"},e("div",{className:"dti-table-head","aria-hidden":"true"},e(A,{width:14,height:14,radius:4}),e(A,{width:24,height:12}),e(A,{width:"70%",height:11}),e(A,{width:"64%",height:11}),e(A,{width:"58%",height:11}),e(A,{width:44,height:11})),t)))}function Ut(){return e(ft,{className:"dti-card dti-run-row"},e("div",{className:"dti-run-summary"},e("div",{className:"dti-run-main"},e("div",{className:"dti-run-titleline"},e(A,{width:168,height:12}),e(A,{width:52,height:16,radius:999})),e("div",{className:"dti-run-metaline"},e(A,{width:86,height:10}),e(A,{width:58,height:10}),e(A,{width:104,height:10}))),e("div",{className:"dti-run-headactions"},e(A,{width:64,height:26,radius:999}))))}function Ia(){const t=[];for(let i=0;i<5;i+=1)t.push(e(Ut,{key:"run"+i}));return e(xe,null,e("div",{className:"dti-run-flat","aria-hidden":"true"},t))}function Oa(){return e(xe,null,e("div",{className:"dti-reports-page"},e("div",{"aria-hidden":"true"},e(Gt,{count:4}))))}function Zt(){const t=[];for(let i=0;i<4;i+=1)t.push(e(Ut,{key:"line"+i}));return e(xe,null,e("div",{className:"dti-detail-pane"},t))}function _a(){const t=(n,o,s)=>e("div",{key:"story"+n+"-"+o,className:"dti-skel-story"},e(A,{width:o%2===0?"92%":"84%",height:12}),...Array.from({length:s},(d,l)=>e(A,{key:"l"+n+"-"+o+"-"+l,width:l===s-1?"62%":"96%",height:9}))),i=[[5,4,3,5,3,4],[4,5,4,3,4,4],[5,3,4,5,3,4],[4,4,5,3,4,3]],r=n=>e("div",{key:"col"+n,className:"dti-skel-column"},e(A,{width:n===0?"52%":"64%",height:15,className:"dti-skel-coltitle"}),...i[n].map((o,s)=>t(n,s,o)));return e(xe,null,e("div",{className:"dti-report-frame dti-report-frame-page dti-skel-frame","aria-hidden":"true"},e("div",{className:"dti-skel-masthead"},e(A,{width:"54%",height:34,className:"dti-skel-title"}),e(A,{width:"30%",height:10}),e(A,{width:"22%",height:9})),e("div",{className:"dti-skel-columns"},r(0),r(1),r(2),r(3))))}function La(t){const{value:i,onChange:r,onBlur:n,placeholder:o,disabled:s,ariaLabel:d,invalid:l,className:h,maxLength:u}=t,m=p.useRef(null),N=typeof u=="number"?u:void 0;p.useEffect(()=>{const x=m.current;if(x==null)return;const v=i??"";document.activeElement!==x&&x.innerText!==v&&(x.innerText=v)},[i]);const b=x=>(x.innerText??"").replace(/\r\n?/g,`
`),y=x=>{let v=b(x);if(N!==void 0&&Array.from(v).length>N){v=Array.from(v).slice(0,N).join(""),x.innerText=v;const k=document.createRange();k.selectNodeContents(x),k.collapse(!1);const M=window.getSelection();M&&(M.removeAllRanges(),M.addRange(k))}v.length===0&&x.innerHTML!==""&&(x.innerHTML=""),r(v)};return e("div",{ref:m,className:h,contentEditable:s===!0?"false":"true",role:"textbox","aria-multiline":"true","aria-label":d,"aria-invalid":l?"true":void 0,"data-placeholder":o,spellCheck:!1,suppressContentEditableWarning:!0,onInput:x=>y(x.currentTarget),onBlur:x=>{y(x.currentTarget),typeof n=="function"&&n()},onPaste:x=>{const v=x.clipboardData?x.clipboardData.getData("text/plain"):void 0;if(typeof v!="string")return;x.preventDefault();const k=window.getSelection();if(k===null||k.rangeCount===0)return;k.deleteFromDocument();const M=k.getRangeAt(0),F=document.createTextNode(v);M.insertNode(F),M.setStartAfter(F),M.collapse(!0),k.removeAllRanges(),k.addRange(M),y(x.currentTarget)}})}function Pa(t){const i=Date.parse(t&&t.createdAt)||Date.parse(String(t&&t.date||"")+"T08:00:00");if(!Number.isFinite(i))return a("dateAgo",{date:String(t&&t.date||"")});const r=Math.max(0,Math.floor((Date.now()-i)/6e4));return r<1?a("justNow"):r<60?a("minutesAgo",{n:r}):r<1440?a("hoursAgo",{n:Math.floor(r/60)}):r<43200?a("daysAgo",{n:Math.floor(r/1440)}):a("dateAgo",{date:String(t&&t.date||"")})}function Ha({version:t,days:i,onOpen:r,onGotoTasks:n}){const o=i||"0",{state:s,loadMore:d,reload:l,loadingMore:h}=Nt("/reports?days="+o,t,"reports",20),u=new Date().toISOString().slice(0,10),m=[];if(s.status==="loading")m.push(e(Oa));else if(s.status==="error"&&m.push(e(qe,{message:s.error,code:s.code,onRetry:l})),s.items.length===0)s.status!=="error"&&m.push(e("div",{className:"dti-empty"},e("div",{className:"dti-empty-icon"},"\u25F7"),e("div",{className:"dti-empty-title"},a("listEmpty")),e("div",{className:"dti-empty-hint"},a("listHint")),e("div",{className:"dti-empty-actions"},e(q,{className:"dti-btn dti-btn-primary",type:"button",onClick:()=>n&&n()},a("viewTasks")+" \u2192"))));else{const N=(K[J()]||K.zh).categories||{},b=s.items.map(y=>{const x=y.category||"daily";return e("button",{key:y.key||y.date,type:"button",className:"dti-brief-card"+(y.date===u?" dti-report-today":""),title:y.title||y.date,onClick:()=>r(y.key||y.date)},e("span",{className:"dti-brief-top"},e(we,{category:x}),e("span",{className:"dti-brief-kind"},N[x]||x),e("span",{className:"dti-cat"},a("scheduled")),e("span",{className:"dti-brief-spacer"}),e("span",{className:"dti-brief-time"},Pa(y)),e("span",{className:"dti-brief-open","aria-hidden":"true"},"\u2197")),e("span",{className:"dti-brief-title"},y.title||y.date),e("span",{className:"dti-brief-summary"},y.summary||a("items",{count:y.items})))});m.push(e("div",{className:"dti-brief-list"},...b)),m.push(e(We,{shown:s.items.length,total:s.total,hasMore:s.hasMore,onMore:d,busy:h}))}return e("div",{className:"dti-reports-page"},m)}function ja({date:t,onBack:i}){const[r,n]=p.useState({status:"loading",html:"",error:""});p.useEffect(()=>{let u=!0;return n({status:"loading",html:"",error:""}),fetch(Oe+"/report/html?date="+encodeURIComponent(t),{headers:{accept:"text/html"}}).then(m=>m.ok?m.text():Promise.reject(new Error("HTTP "+m.status))).then(m=>{u&&n({status:"ready",html:m,error:""})}).catch(m=>{u&&n({status:"error",html:"",error:m&&m.message?m.message:String(m)})}),()=>{u=!1}},[t]);const o=r.html,s=r.error,[d,l]=p.useState(""),h=async()=>{l("");try{await $("/report/open",{date:t})}catch(u){l(u&&u.message?u.message:String(u))}};return e("div",{className:"dti-report-detail"},e("div",{className:"dti-report-detail-bar"},e(q,{className:"dti-btn",type:"button",onClick:i},"\u2190 "+a("back")),e("span",{className:"dti-detail-spacer","aria-hidden":"true"}),d?e("span",{className:"dti-action-error"},d):null,e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:h,title:a("openHtml")},a("openHtml"))),s?e("div",{className:"dti-error"},e("div",{className:"dti-error-text"},a("loadFailed",{message:s}))):r.status==="loading"?e(_a):e("iframe",{className:"dti-report-frame dti-report-frame-page",srcDoc:o,title:t}))}function Ba({version:t,inRail:i}){const r=X("/notices",t);if(!r.data)return null;const o=(Array.isArray(r.data?.notices)?r.data.notices:[]).filter(u=>u.kind!=="succeeded"),s=o.slice(0,4),d=o.length-s.length,l=(u,m)=>{const N=u.runAt||u.completedAt;return e("div",{key:u.kind+"-"+m,className:"dti-notice-row","data-level":u.level||"info"},e("span",{className:"dti-notice-dot","aria-hidden":"true"}),e("div",{className:"dti-notice-main"},e("div",{className:"dti-notice-line"},e("span",{className:"dti-notice-title",title:u.title},u.title),e("span",{className:"dti-notice-state"},Da(u)),N?e("span",{className:"dti-notice-time"},nt(N)):null),e("div",{className:"dti-notice-detail"},Ca(u))))},h=s.length===0?e("div",{className:"dti-empty-hint"},a("noticesEmpty")):e("div",{className:"dti-notice-list"},s.map(l));return e("div",{className:i?"dti-notices dti-notices-inrail":"dti-notices"},i?null:e("div",{className:"dti-section-label"},a("notices")),h,d>0?e("div",{className:"dti-notice-more"},a("noticeMore",{count:d})):null)}function qa({health:t,inRail:i,openSession:r,reportCount:n}){const o=p.useRef(null),[s,d]=p.useState(null);if(p.useEffect(()=>{if(!s)return;const g=z=>{const V=z.target;V&&V.closest&&(V.closest(".dti-issue-pop")||V.closest(".dti-health-issue")||V.closest(".dti-health-link"))||d(null)},S=z=>{z.key==="Escape"&&d(null)},E=()=>d(null);return document.addEventListener("mousedown",g),document.addEventListener("keydown",S),window.addEventListener("scroll",E,!0),window.addEventListener("resize",E,!0),()=>{document.removeEventListener("mousedown",g),document.removeEventListener("keydown",S),window.removeEventListener("scroll",E,!0),window.removeEventListener("resize",E,!0)}},[s]),!t||typeof t!="object")return null;const l=t.counts&&typeof t.counts=="object"?t.counts:{},h=Array.isArray(t.recentIssues)?t.recentIssues:[],u=Array.isArray(t.nextRuns)?t.nextRuns:[],m=Number(t.total)||0,N=Number(t.windowDays)||0,b=t.scheduler&&typeof t.scheduler=="object"?t.scheduler:null,y=Math.max(0,Number(n)||0),x=K[J()].state||{},v=g=>x[g==="blocked_requires_user"?"needs_user":g==="unknown_after_restart"?"unknown":g==="skipped_overlap"?"skipped":g]||g,k=g=>g==="failed"||g==="timed_out"||g==="unknown_after_restart"?"bad":g==="missed"||g==="blocked_requires_user"?"warn":null,M=(Number(l.running)||0)+(Number(l.queued)||0)+(Number(l.starting)||0),_=[["succeeded",Number(l.succeeded)||0],["failed",Number(l.failed)||0],["running",M],["timed_out",Number(l.timed_out)||0],["missed",Number(l.missed)||0],["needs_user",Number(l.blocked_requires_user)||0],["unknown",(Number(l.unknown_after_restart)||0)+(Number(l.unknown)||0)]].filter(([,g])=>g>0).map(([g,S])=>(x[g]||g)+" "+S).join(" \xB7 "),C=b!==null&&b.state==="active",L=g=>{const S=g.currentTarget.getBoundingClientRect(),E=380,z=240,V=9,P=10,U=Math.min(E,Math.max(z,window.innerWidth-24));let O=S.left-V-U,c;return O<8?(O=Math.max(8,Math.min(S.left,window.innerWidth-U-8)),c=S.bottom+12):c=Math.max(8,S.top-P),{left:O,top:c,width:U}},I=(g,S,E)=>{if(E&&E.stopPropagation&&E.stopPropagation(),s&&s.kind==="issue"&&s.index===S){d(null);return}d({kind:"issue",issue:g,index:S,...L(E)})},j=g=>{if(g&&g.stopPropagation&&g.stopPropagation(),s&&s.kind==="scheduler"){d(null);return}d({kind:"scheduler",...L(g)})},G=()=>{if(!b||b.state==="unavailable")return a("schedulerDetailUnavailable");if(b.state==="standby")return a("schedulerDetailStandby");const g=b.lastFiredAt?nt(b.lastFiredAt):"";return g?b.state==="stopped"?a("schedulerDetailStopped",{value:g,cycle:Number(b.minCycleHours)||0}):a("schedulerDetailActive",{value:g}):a("schedulerDetailUnavailable")},D=i?[]:[e("div",{className:"dti-section-label"},a("runHealth"))];if(D.push(e("div",{className:"dti-health-section"},e("div",{className:"dti-health-grid"},e("span",{className:"dti-health-key"},a("healthRuns")),e("span",{className:"dti-health-val"},_||a("noRunRecord")),e("span",{className:"dti-health-key"},a("healthReports")),e("span",{className:"dti-health-val"},a("healthReportsDone",{count:y})),e("span",{className:"dti-health-key"},a("scheduler")),b!==null?e("span",{className:"dti-health-val dti-health-link"+(C?"":" dti-health-bad"),role:"button",tabIndex:0,"aria-expanded":s&&s.kind==="scheduler"?"true":"false",title:a("scheduler"),onClick:j,onKeyDown:g=>{(g.key==="Enter"||g.key===" "||g.key==="Spacebar")&&(g.preventDefault(),j(g))}},a(C?"schedulerOk":"schedulerBad")):e("span",{className:"dti-health-val"},"\u2014")))),D.push(e("div",{className:"dti-health-section"},e("div",{className:"dti-health-title"},a("recentIssues")),h.length>0?h.map((g,S)=>{const E=k(g.status);return e("div",{key:String(S),className:"dti-health-row dti-health-issue",role:"button",tabIndex:0,"aria-expanded":s&&s.kind==="issue"&&s.index===S?"true":"false",title:a("recentIssues"),onClick:z=>I(g,S,z),onKeyDown:z=>{(z.key==="Enter"||z.key===" "||z.key==="Spacebar")&&(z.preventDefault(),I(g,S,z))}},e("span",{className:"dti-health-dot","data-tone":E||void 0}),e("span",{className:"dti-health-name"},g.title||g.taskId||"\u2014"),e("span",{className:"dti-health-status","data-tone":E||void 0},v(g.status)),g.recoveredByRunId?e("span",{className:"dti-health-recovered"},a("healthRecovered")):null)}):e("div",{className:"dti-health-empty"},m>0?N>0?a("healthNoIssues",{count:N}):a("healthNoIssuesAll"):a("noRunRecord")))),D.push(e("div",{className:"dti-health-section"},e("div",{className:"dti-health-title"},a("nextRuns")),u.length>0?u.map((g,S)=>e("div",{key:String(S),className:"dti-health-row"},e("span",{className:"dti-health-name"},g.title||g.id),e("span",{className:"dti-card-meta",title:pe(g.nextRunAt)},xa(g.nextRunAt)))):e("div",{className:"dti-health-empty"},a("nextRunsEmpty")))),s){const g={left:s.left+"px",top:s.top+"px",width:s.width+"px"};if(s.kind==="scheduler")D.push(e("div",{className:"dti-issue-pop",role:"dialog",style:g},e("div",{className:"dti-issue-pop-body"},e("div",{className:"dti-issue-pop-head"},e("span",{className:"dti-issue-pop-title"},a("scheduler"))),e("div",{className:"dti-issue-pop-meta"},a(C?"schedulerOk":"schedulerBad")),e("div",{className:"dti-issue-pop-text"},G()))));else{const S=s.issue||{},E=Array.isArray(S.errors)?S.errors:[];D.push(e("div",{className:"dti-issue-pop",role:"dialog",style:g},e("div",{className:"dti-issue-pop-body"},e("div",{className:"dti-issue-pop-head"},e("span",{className:"dti-issue-pop-title"},S.title||S.taskId||"\u2014")),e("div",{className:"dti-issue-pop-meta"},v(S.status||"")+" \xB7 "+a("errors",{count:Number(S.errorCount)||0})+" \xB7 "+(S.startedAt?pe(S.startedAt):"\u2014")),E.length===0?e("div",{className:"dti-issue-pop-empty"},a("noRunRecord")):e("div",{className:"dti-issue-pop-errors"},E.map((z,V)=>e("div",{key:"err"+V,className:"dti-issue-err"},z.tool||z.call||z.code?e("div",{className:"dti-issue-errhead"},z.tool?e("span",{className:"dti-issue-errtool"},z.tool):null,z.call?e("span",{className:"dti-issue-errcall",title:String(z.call)},String(z.call)):null,z.code?e("code",{className:"dti-issue-errcode"},String(z.code)):null):null,e("div",{className:"dti-issue-errmsg"},String(z.message||""))))),S.sessionId&&r?e("div",{className:"dti-issue-pop-actions"},e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>{d(null),r(String(S.sessionId))}},a("openSession"))):null)))}}return e("div",{ref:o,className:i?"dti-health dti-health-inrail":"dti-health"},D)}function Vt({id:t,title:i,meta:r,action:n,open:o,onToggle:s,children:d}){return e("section",{className:"dti-railpanel",id:t,"data-collapsed":o===!0?"false":"true"},e("div",{className:"dti-railpanel-head"},e("button",{type:"button",className:"dti-railpanel-toggle","aria-expanded":o===!0?"true":"false","aria-controls":t+"-body",title:a(o===!0?"collapsePanel":"expandPanel"),onClick:s},e("span",null,i),e(Dt,{size:14,className:"dti-railpanel-chevron"})),r||null,n||null),e("div",{id:t+"-body",className:"dti-railpanel-body",hidden:o!==!0},d))}function Wa({version:t,days:i,onGotoTasks:r,onGotoRuns:n,openSession:o}){const s=X("/summary"+(i&&i!=="0"?"?days="+i:""),t),[d,l]=gt("dti.panel.health",!0),[h,u]=gt("dti.panel.notices",!0),m=s.data&&s.data.health?s.data.health:null,N=i&&i!=="0"?a("healthWindowDays",{count:Number(i)}):a("healthWindowAll");return e("aside",{className:"dti-rail"},e(Vt,{id:"dti-panel-health",title:a("runHealth"),meta:e("span",{className:"dti-health-window"},N),action:n?e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:n},a("healthViewRuns")):null,open:d,onToggle:()=>l(!d)},m?e(qa,{health:m,inRail:!0,openSession:o,reportCount:s.data&&s.data.reportCount}):e("div",{className:"dti-empty-hint"},a("loading"))),e(Vt,{id:"dti-anchor-notices",title:a("notices"),open:h,onToggle:()=>u(!h)},e(Ba,{version:t,inRail:!0})))}function Ga({version:t,days:i,onGotoTasks:r}){const n="/summary"+(i&&i!=="0"?"?days="+i:""),o=X(n,t);return e(ht,{state:o,onRetry:()=>location.reload()},s=>{const d=[{label:a("reports"),value:s.reportCount,hint:s.latestReport||"\u2014",jump:"reports"},{label:a("latestItems"),value:s.latestReportItems,hint:a("items",{count:s.latestReportItems}),jump:"reports"},{label:a("taskTotal"),value:s.taskCount,hint:a("enabledTasks")+" "+s.enabledTasks,jump:"tasks"},{label:a("totalRuns"),value:s.runCount,hint:a("success")+" "+s.successCount+" \xB7 "+a("failed")+" "+s.failureCount,jump:"heatmap"},{label:a("totalErrors"),value:s.totalErrors,hint:a("todayReport")+" "+s.todayRuns,tone:s.totalErrors>0?"err":"",jump:"notices"}];return e("div",{className:"dti-stats dti-stats-full"},d.map(l=>e(Wt,{key:l.label,label:l.label,value:l.value,hint:l.hint,tone:l.tone,onClick:l.jump==="tasks"&&r?r:()=>Aa(l.jump)})))})}function Ua({version:t,days:i,onOpenReport:r,onGotoTasks:n}){return e("div",{className:"dti-page-body"},e("div",{id:"dti-anchor-reports"},e(Ha,{version:t,days:i,onOpen:r,onGotoTasks:n})))}function gt(t,i){const[r,n]=p.useState(()=>{try{const s=typeof localStorage<"u"?localStorage.getItem(t):null;return s===null?i:s==="1"}catch{return i}});return[r,s=>{n(s);try{typeof localStorage<"u"&&localStorage.setItem(t,s?"1":"0")}catch{}}]}function Za({version:t}){const i=X("/heatmap?year=1",t),r=p.useRef(null),[n,o]=p.useState(null);if(!i.data)return null;const s=Array.isArray(i.data?.cells)?i.data.cells:[];if(s.length===0)return null;const d=i.data?.summary||s.reduce((c,T)=>(c.total+=T.total||0,c.success+=T.success||0,c.failed+=T.failed||0,c),{total:0,success:0,failed:0}),l=(()=>{const c=[...new Set(s.filter(H=>H.total>0).map(H=>H.total))].sort((H,B)=>H-B);if(c.length===0)return{level:()=>0,span:()=>""};if(c.length===1){const H=c[0]<=1?1:c[0]<=3?2:c[0]<=6?3:4;return{level:B=>B>0?H:0,span:B=>B===H?a("heatSpanSingle",{count:c[0]}):""}}const T=[1,2,3].map(H=>c[Math.max(0,Math.floor(H*c.length/4)-1)]),R=H=>{if(H<=0)return 0;let B=1;for(const te of T)H>te&&(B+=1);return Math.min(4,B)};return{level:R,span:H=>{const B=c.filter(oe=>R(oe)===H);if(B.length===0)return"";const te=B[0];if(H===4)return a("heatSpanOpen",{from:te});const ne=B[B.length-1];return te===ne?a("heatSpanSingle",{count:te}):a("heatSpan",{from:te,to:ne})}}})(),h=c=>l.level(c),u=c=>l.span(c),m=c=>"dti-heat-cell dti-heat-l"+h(c.total)+(c.failed>0?" dti-heat-fail":"")+(c.future&&c.total===0?" dti-heat-future":""),b=(c=>(new Date(c+"T00:00:00").getDay()+6)%7)(s[0].date),y=[];for(let c=0;c<b;c+=1)y.push(null);s.forEach(c=>y.push(c));const x=Math.ceil(y.length/7),v=new Date(s[0].date+"T00:00:00"),k=new Date(v);k.setDate(v.getDate()-b);const M=K[J()].monthsShort||[],F=v.getMonth(),_=[];let C=-1,L=-99;for(let c=0;c<x;c+=1){const T=new Date(k);T.setDate(k.getDate()+c*7);const R=T.getMonth(),Z=R!==C;Z&&(C=R);const H=c===0&&R!==F,B=c-L>=3,te=Z&&!H&&B;te&&(L=c),_.push({key:c,label:te?M[R]||String(R+1):""})}const I=K[J()].heatWeekdays||["","","","","","",""],j=(()=>{const c=s[0].date,T=s[s.length-1].date,R=Z=>Z.slice(0,4)+"."+Z.slice(5,7);return R(c)+" \u2013 "+R(T)})(),G=K[J()].weekdayShort||[],D=c=>String(c).padStart(2,"0"),g=c=>{const T=new Date(c.date+"T00:00:00"),R=G[T.getDay()]||"";return J()==="zh"?T.getFullYear()+"\u5E74"+(T.getMonth()+1)+"\u6708"+T.getDate()+"\u65E5 "+R:R+" "+T.getFullYear()+"-"+D(T.getMonth()+1)+"-"+D(T.getDate())},S=c=>{if(c.future&&c.total===0)return a("heatFuture");if(c.total===0)return a("heatNoRuns");const T=[c.total+" "+a("totalRuns")];return c.success>0&&T.push(c.success+" "+a("success")),c.failed>0&&T.push(c.failed+" "+a("failed")),T.join(" \xB7 ")},E=(c,T)=>{const R=r.current;if(!R)return;const Z=T.currentTarget.getBoundingClientRect(),H=R.getBoundingClientRect(),B=110,te=Math.min(Math.max(Z.left-H.left+Z.width/2,B),Math.max(B,H.width-B));o({cell:c,left:te,top:Z.top-H.top-7})},z={gridTemplateColumns:"repeat("+x+", minmax(0, 1fr))"},V=[];_.forEach(c=>{c.label&&V.push(e("span",{key:"m"+c.key,className:"dti-heat-month",style:{gridColumn:c.key+1}},c.label))});const P=[];I.forEach((c,T)=>{c&&P.push(e("span",{key:"w"+T,className:"dti-heat-weekday",style:{gridRow:T+1}},c))});const U=[];for(let c=0;c<x;c+=1)for(let T=0;T<7;T+=1){const R=y[c*7+T];R&&U.push(e("div",{key:R.date,className:m(R),style:{gridColumn:c+1,gridRow:T+1},onMouseEnter:Z=>E(R,Z),"aria-label":R.date}))}const O=[];return d.failed>0&&O.push(e("span",{key:"fk",className:"dti-heat-key"},e("span",{className:"dti-heat-failbox"}),a("hasFailure"))),O.push(e("span",{key:"ll",className:"dti-heat-legendlabel"},a("less"))),[0,1,2,3,4].forEach(c=>O.push(e("span",{key:"l"+c,className:"dti-heat-sample dti-heat-l"+c,title:c===0?a("heatNoRuns"):u(c)}))),O.push(e("span",{key:"lm",className:"dti-heat-legendlabel"},a("heatMore"))),e("div",{className:"dti-heat",ref:r},e("div",{className:"dti-heat-head"},e("div",{className:"dti-heat-headtit"},e("span",{className:"dti-heat-title"},a("heatmap")),e("span",{className:"dti-heat-sub"},a("heatmapYear",{year:(s[0].date||"").slice(0,4)}))),e("div",{className:"dti-heat-stats"},e("span",{className:"dti-heat-stat"},e("span",{className:"dti-heat-dot dti-heat-dot-ok","aria-hidden":"true"}),e("b",null,String(d.success)),a("success")),e("span",{className:"dti-heat-stat"},e("span",{className:"dti-heat-dot dti-heat-dot-err","aria-hidden":"true"}),e("b",null,String(d.failed)),a("failed")),e("span",{className:"dti-heat-stat dti-heat-stat-total"},e("b",null,String(d.total)),a("totalRuns")))),e("div",{className:"dti-heat-body"},e("div",{className:"dti-heat-weekdays","aria-hidden":"true"},P),e("div",{className:"dti-heat-scroll"},e("div",{className:"dti-heat-canvas"},e("div",{className:"dti-heat-months",style:z,"aria-hidden":"true"},V),e("div",{className:"dti-heat-grid",style:z,role:"img","aria-label":a("heatmap"),onMouseLeave:()=>o(null)},U)))),e("div",{className:"dti-heat-foot"},e("span",{className:"dti-heat-range"},j),e("span",{className:"dti-heat-legend"},O)),n===null?null:e("div",{className:"dti-heat-tip",role:"tooltip",style:{left:n.left+"px",top:n.top+"px"}},e("span",{className:"dti-heat-tipdate"},g(n.cell)),e("span",{className:"dti-heat-tipmeta"},S(n.cell))))}function Ue({label:t,display:i,options:r,multiple:n,onPick:o}){const[s,d]=p.useState(!1),l=r.map(m=>m.separator===!0?{type:"separator",id:String(m.value)}:{id:String(m.value),label:m.label,...Array.isArray(m.sub)?{submenu:m.sub.map(N=>({id:String(N.value),label:N.label}))}:{}}),h=r.filter(m=>m.checked===!0).map(m=>String(m.value)),u=n?{selectedIds:h}:{selectedId:h[0]};return e("div",{className:"dti-trig-field"},e("span",{className:"dti-trig-label"},t),e(ha,{open:s,anchor:e("button",{type:"button",className:"dti-trig-btn","aria-haspopup":"menu","aria-expanded":s===!0?"true":"false","aria-label":t+"\uFF1A"+i,title:i,onClick:()=>d(m=>!m)},e("span",{className:"dti-trig-value"},i),e("span",{className:"dti-trig-caret"},"\u25BE")),items:l,...u,onSelect:m=>{o(m),n||d(!1)},onClose:()=>d(!1),align:"start",portal:!0}))}function Yt({freq:t,time:i,timeZone:r,weekdays:n,dayOfMonth:o,patch:s,disabled:d}){const l=a(t==="daily"?"freqDaily":t==="weekly"?"freqWeekly":t==="monthly"?"freqMonthly":"freqOnce"),h=e(Ue,{label:a("freqLabel"),display:l,options:[["daily","freqDaily"],["weekly","freqWeekly"],["monthly","freqMonthly"],["once","freqOnce"]].map(([v,k])=>({value:v,label:a(k),checked:t===v})),onPick:v=>s({freq:v})}),u=(Array.isArray(n)?n:[]).slice().sort((v,k)=>v-k),m=u.length===0?a("dayNone"):Ot(u),N=e(Ue,{label:a("weekdays"),display:m,multiple:!0,options:[{value:"__workdays",label:a("dayWorkdays"),checked:u.join(",")==="1,2,3,4,5"},{value:"__weekend",label:a("dayWeekend"),checked:u.join(",")==="6,7"},{value:"__sep",separator:!0}].concat(Jt.map(v=>({value:String(v.value),label:(K[J()].weekdayNames||[])[v.value-1]||v.label,checked:u.includes(v.value)}))),onPick:v=>{if(v==="__workdays"){s({weekdays:[1,2,3,4,5]});return}if(v==="__weekend"){s({weekdays:[6,7]});return}const k=Number(v);if(!Jt.some(F=>F.value===k))return;const M=u.includes(k)?u.filter(F=>F!==k):u.concat(k).sort((F,_)=>F-_);M.length>0&&s({weekdays:M})}}),b=Number(o),y=o==="last"?a("dayOfMonthLast"):b===1?a("dayFirst"):b===15?a("dayMidMonth"):a("dayOfMonthItem",{day:b}),x=e(Ue,{label:a("dayOfMonth"),display:y,options:[{value:"1",label:a("dayFirst"),checked:b===1},{value:"15",label:a("dayMidMonth"),checked:b===15},{value:"last",label:a("dayOfMonthLast"),checked:o==="last"},{value:"__custom",label:a("dayCustom"),checked:o!=="last"&&b!==1&&b!==15,sub:$t.map(v=>({value:String(v),label:a("dayOfMonthItem",{day:v}),checked:o!=="last"&&b===v}))}],onPick:v=>{v!=="__custom"&&s({dayOfMonth:v==="last"?"last":Number(v)})}});return e("div",{className:"dti-trig-card"+(d===!0?" dti-trig-card-off":"")},e("div",{className:"dti-trig-row"},e("div",{className:"dti-trig-pair"},h,t==="weekly"?N:null,t==="monthly"?x:null),e("div",{className:"dti-trig-clock"},e("div",{className:"dti-trig-field"},e("span",{className:"dti-trig-label"},a("timeLabel")),e("input",{className:"dti-input dti-input-time dti-trig-time",type:"time",value:i,disabled:d===!0,onChange:v=>s({time:v.target.value})})))),e("div",{className:"dti-trig-row"},e(Ue,{label:a("timeZone"),display:r,options:Ja.map(v=>({value:v,label:v,checked:v===r})),onPick:v=>s({timeZone:v})})))}const Kt={edit:"M4 20h4l10-10-4-4L4 16v4Zm10-14 2-2 4 4-2 2",pause:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM10 9v6M14 9v6",play:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM10 9l5 3-5 3V9Z",copy:"M9 9h9v9H9V9ZM6 15V6h9",sync:"M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6M18 4v4h-4M6 20v-4h4",hibernate:"M4 12a8 8 0 1 0 3-6.2M4 4v4h4",trash:"M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13"};function Va({name:t}){return e("span",{className:"dti-menu-icon","aria-hidden":"true"},e("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.7","stroke-linecap":"round","stroke-linejoin":"round"},e("path",{d:Kt[t]||Kt.edit})))}function Ya({task:t,onOpen:i,onRefresh:r}){const[n,o]=p.useState(!1),[s,d]=p.useState(""),[l,h]=p.useState(""),u=async(b,y)=>{d(y),o(!1),h("");try{if(b==="open"){i(t),d("");return}if(b==="hibernate"){await $("/task/hibernate",{id:t.id}),r&&r();return}if(b==="sync"){await $("/task/sync",{id:t.id}),r&&r();return}await $("/task/action",{id:t.id,action:b,copySuffix:b==="duplicate"?a("copySuffix"):void 0}),r&&r()}catch(x){h(x?.message||a("actionFailed")),d("")}},m=(b,y,x,v)=>e("button",{type:"button",className:"dti-menu-item"+(v?" "+v:""),onClick:x},e(Va,{name:b}),e("span",null,y)),N=[e("button",{className:"dti-menu-btn",type:"button",title:a("more"),"aria-haspopup":"menu","aria-expanded":n?"true":"false",onClick:b=>{b.stopPropagation(),o(y=>!y)}},s||"\u22EF")];if(n){const b=[m("edit",a("editTask"),()=>u("open")),m(t.status==="active"?"pause":"play",t.status==="active"?a("pause"):a("resume"),()=>u(t.status==="active"?"pause":"resume")),m("play",a("runNow"),()=>u("run")),m("copy",a("duplicate"),()=>u("duplicate"))];t.origin==="builtin"?(b.push(e("div",{key:"sep",className:"dti-menu-sep"})),b.push(m("sync",a("syncTemplate"),()=>u("sync"))),b.push(m("hibernate",a("hibernate"),()=>u("hibernate")))):(b.push(e("div",{key:"sep",className:"dti-menu-sep"})),b.push(m("trash",a("deleteTask"),()=>{typeof window<"u"&&!window.confirm(a("deleteTaskConfirm",{title:t.title||t.id}))||u("delete","\u2026")},"dti-menu-danger"))),N.push(e("div",{className:"dti-menu",role:"menu",onClick:y=>y.stopPropagation()},b))}return l&&N.push(e("span",{className:"dti-action-error"},l)),e("div",{className:"dti-menu-wrap"},N)}function re(t){const i=String(t&&t.category||"");return Object.prototype.hasOwnProperty.call(it,i)?i:"daily"}function Ka({task:t,onOpen:i,picked:r,onPick:n,onRefresh:o}){const s=t.status==="active"?a("enabled"):t.status==="paused"?a("paused"):a("ended"),d=t.status==="active"?" dti-pill-ok":t.status==="ended"?" dti-pill-err":"",l=()=>i(t);return e("div",{className:"dti-task-row"+(r?" dti-row-picked":"")},e("input",{className:"dti-pick",type:"checkbox",checked:r===!0,"aria-label":t.title||t.id,onChange:()=>n&&n(),onClick:h=>h.stopPropagation()}),e("div",{className:"dti-task-iconcell"},e(we,{category:re(t)})),e("div",{className:"dti-task-titleblock",role:"button",tabIndex:0,onClick:l,onKeyDown:h=>{(h.key==="Enter"||h.key===" ")&&(h.preventDefault(),l())}},e("div",{className:"dti-task-namerow"},e("span",{className:"dti-card-title"},t.title||t.id),e("span",{className:"dti-cat dti-cat-"+re(t)},(K[J()].categories||{})[re(t)]||re(t)),t.origin==="builtin"?e("span",{className:"dti-tag"},a("builtin")):null),t.description?e("div",{className:"dti-task-desc"},t.description):null),e("div",{className:"dti-task-sched"},e("div",{className:"dti-task-sched-trigger"},bt(t)||"\u2014"),t.timeZone?e("div",{className:"dti-task-sched-zone"},t.timeZone):null),e("div",{className:"dti-task-next"},e("div",{className:"dti-task-next-at"},t.nextRunAt?pe(t.nextRunAt):"\u2014"),t.nextRunAt?e("div",{className:"dti-task-next-rel"},ba(t.nextRunAt)):null),e("div",{className:"dti-task-statuscell"},e(mt,{className:"dti-pill"+d},s),e(Ya,{task:t,onOpen:i,onRefresh:o})))}const Jt=[1,2,3,4,5,6,7].map(t=>({value:t,get label(){return(K[J()].weekdayLetters||[])[t-1]||String(t)}})),Ja=["Asia/Shanghai","Asia/Hong_Kong","Asia/Tokyo","Asia/Singapore","Europe/London","Europe/Paris","America/New_York","America/Los_Angeles","UTC"],$a={standard:"presetStandardName",ptc:"presetPtcName",minimal:"presetMinimalName",cordis:"presetCordisName"};function xt(t,i){const r=$a[String(t)];return r?a(r):String(i||t||"")}const $t=Array.from({length:31},(t,i)=>i+1);function Qa(t){return a(t===1?"monthDayLabelStart":t===15?"monthDayLabelMid":"monthDayLabel",{day:t})}function Li(){return[{value:"last",label:a("dayOfMonthLast")}].concat($t.map(t=>({value:String(t),label:Qa(t)})))}function Qt(t){if(!t||typeof t!="object")return;const i=String(t.kind||t.cadence||""),r=String(t.time||"").length===5?String(t.time)+":00":String(t.time||""),n=String(t.timeZone||"Asia/Shanghai");if(r){if(i==="weekly"){const o=Array.isArray(t.weekdays)?t.weekdays.map(Number).filter(s=>s>=1&&s<=7).sort((s,d)=>s-d):[];return o.length>0?{kind:"weekly",weekly:{time:r,time_zone:n,weekdays:o}}:void 0}if(i==="monthly"||i==="cron"){const o=t.dayOfMonth==="last"?28:Math.min(31,Math.max(1,Number(t.dayOfMonth)||1)),[s,d]=r.split(":");return{kind:"cron",cron:{expression:d+" "+s+" "+o+" * *",time_zone:n}}}if(i==="daily")return{kind:"daily",daily:{time:r,time_zone:n}}}}function Xt(t){const i=String(t&&(t.kind||t.cadence)||"daily");if(i==="weekly"){const r=Array.isArray(t.weekdays)?t.weekdays.map(Number).filter(o=>o>=1&&o<=7).sort((o,s)=>o-s):[],n=Ot(r);return n?a("freqWeekly")+n:a("freqWeekly")}if(i==="monthly"||i==="cron"){const r=t.dayOfMonth;if(r==="last")return a("freqMonthly")+a("dayOfMonthLast");const n=Number(r);return Number.isFinite(n)&&n>=1&&n<=31?a("freqMonthly")+" "+a("dayOfMonthItem",{day:n}):a("freqMonthly")}return a(i==="once"||i==="at"?"freqOnce":"freqDaily")}function bt(t){const i=Xt(t),r=String(t&&t.time||"").slice(0,5);return r?i+" "+r:i}function Xa(t){const i=String(t||"").toLowerCase(),r=["success","passed","ok","done"].includes(i)?"succeeded":["error","errored"].includes(i)?"failed":["timeout"].includes(i)?"timed_out":["cancelled"].includes(i)?"canceled":i;return r==="succeeded"?{value:a("success"),tone:"ok"}:["failed","timed_out","canceled","blocked_requires_user","unknown_after_restart"].includes(r)?{value:a("failed"),tone:"err"}:r?{value:(K[J()].state||{})[r]||r,tone:""}:{value:a("notRunYet"),tone:""}}function ei({stats:t,runs:i,runsLabel:r,emptyRunsLabel:n,onOpenRuns:o,onOpenSession:s,onCancelRun:d,exec:l,tech:h}){return e("div",{className:"dti-overview"},e("div",{className:"dti-stats"},(t||[]).map((u,m)=>e(Wt,{key:String(m),label:u.label,value:u.value,hint:u.hint,tone:u.tone,size:u.size}))),e("div",{className:"dti-panel"},e("div",{className:"dti-panel-head"},e("div",{className:"dti-panel-title"},r),o?e("button",{type:"button",className:"dti-linkbtn",onClick:o},a("fullRecord")+" \u203A"):null),Array.isArray(i)&&i.length>0?e("div",{className:"dti-page-body dti-recent-runs"},i.map((u,m)=>e(wt,{key:String(u.runId||u.sessionId||m),run:u,onCancel:d,onOpenSession:s}))):e("div",{className:"dti-panel-empty"},n)),e("div",{className:"dti-panel"},e("div",{className:"dti-panel-title"},a("execEnv")),e("div",{className:"dti-env-grid"},(l||[]).map((u,m)=>e("div",{key:String(m),className:"dti-env-item"},e("div",{className:"dti-env-label"},u.label),e("div",{className:"dti-env-value"},u.value||"\u2014")))),Array.isArray(h)&&h.length>0?e("div",{className:"dti-tech-block"},e("div",{className:"dti-panel-divider"}),e("div",{className:"dti-panel-subtitle"},a("techInfo")),h.map((u,m)=>e("div",{key:String(m),className:"dti-kv"},e("span",{className:"dti-k"},u.label),e("span",{className:"dti-v"},u.value||"\u2014")))):null))}function ea({task:t,onBack:i,version:r,onChanged:n,onOpenSession:o}){const[s,d]=p.useState("overview"),l=Nt("/runs?taskId="+encodeURIComponent(t.id),r,"runs",20),h=X("/notices",r),u=X("/modes",0),m=X("/workspaces",0),N=[{value:"overview",label:a("overview")},{value:"config",label:a("config")},{value:"runs",label:a("runs")},{value:"notices",label:a("notices")}];let b;if(s==="config")b=e(ta,{task:t,onSaved:n});else if(s==="notices")b=e(ht,{state:h,onRetry:()=>location.reload(),skeleton:e(Zt)},y=>{const v=(Array.isArray(y.notices)?y.notices:[]).filter(M=>String(M.taskId||"")===String(t.id||""));if(v.length===0)return e(Ge,{title:a("noticesEmpty")});const k=M=>M==="error"?" dti-pill-err":M==="warn"?" dti-pill-warn":"";return e("div",{className:"dti-detail-pane"},v.map((M,F)=>e("div",{key:String(F),className:"dti-notice-row"},e(mt,{className:"dti-pill"+k(M.level)},M.level),e("span",{className:"dti-notice-title"},M.title),e("span",{className:"dti-card-meta"},M.detail))))});else if(s==="runs"){const y=l.state,x=y.items;y.status==="loading"&&x.length===0?b=e(Zt):y.status==="error"&&x.length===0?b=e("div",{className:"dti-error"},e("div",{className:"dti-error-text"},a("loadFailed",{message:y.error})),e(q,{className:"dti-btn",type:"button",onClick:()=>l.reload()},a("retry"))):x.length===0?b=e(Ge,{title:a("noRunRecord")}):b=e("div",null,y.status==="error"?e(qe,{message:y.error,code:y.code,onRetry:()=>l.reload()}):null,e("div",{className:"dti-run-flat"},x.map((v,k)=>e(wt,{key:String(v.runId||v.sessionId||k),run:v,onCancel:n,onOpenSession:o}))),e(We,{shown:x.length,total:y.total,hasMore:y.hasMore,onMore:l.loadMore,busy:l.loadingMore}))}else{const y=l.state.items,x=(K[J()].categories||{})[t.category]||t.category||"\u2014",v=t.origin==="builtin"?a("originBuiltin"):t.origin==="custom"?a("originCustom"):"\u2014",k=(u.data&&Array.isArray(u.data.modes)?u.data.modes:[]).find(g=>String(g.id)===String(t.mode)),M=t.mode?xt(t.mode,k&&(k.title||k.id)):a("autoMode"),F=m.data&&Array.isArray(m.data.workspaces)?m.data.workspaces:[],_=m.data&&typeof m.data.defaultWorkspace=="string"?m.data.defaultWorkspace:"",C=_?F.find(g=>String(g.id)===_):void 0,L=t.workspaceTitle||t.workspace||(C?String(C.title||C.path||_)+"\uFF08"+a("defaultTag")+"\uFF09":a("followDefault")),I=t.state==="dormant",j=I?a("notAdded"):t.status==="active"?a("enabled"):t.status==="ended"?a("ended"):a("paused"),G=I?a("noRunHint"):t.status==="active"?t.nextRunAt?pe(t.nextRunAt):a("notRunYet"):t.status==="paused"?a("paused"):a("noRunHint"),D=I?{value:a("notRunYet"),tone:""}:Xa(t.lastDeliveryStatus||(t.lastDelivery?t.lastDelivery.status:""));b=e(ei,{stats:[{label:a("status"),value:j,hint:v,size:"sm"},{label:a("nextRun"),value:G,hint:t.status==="active"?"":a("noAutoRun"),size:"sm"},{label:a("lastResult"),value:D.value,tone:D.tone,hint:t.lastDelivery?pe(t.lastDelivery.deliveredAt):a("resultAfterRun"),size:"sm"},{label:a("schedule"),value:Xt(t),hint:[t.time,t.timeZone].filter(Boolean).join(" \xB7 "),size:"sm"}],runs:y.slice(0,3),runsLabel:a("recentRuns",{count:3}),emptyRunsLabel:a("noRunRecord"),onOpenRuns:()=>d("runs"),onOpenSession:o,onCancelRun:n,exec:[{label:a("runMode"),value:M},{label:a("workspace"),value:L},{label:a("category"),value:x}],tech:[{label:a("taskId"),value:t.id},{label:a("origin"),value:v},t.sourceBuiltinId?{label:a("templateId"),value:t.sourceBuiltinId}:null,{label:a("createdAtLabel"),value:t.createdAt?pe(t.createdAt):""},{label:a("updatedAtLabel"),value:t.updatedAt?pe(t.updatedAt):""}].filter(Boolean)})}return e("div",{className:"dti-detail"},e("div",null,e(q,{className:"dti-btn",type:"button",onClick:i},"\u2190 "+a("back"))),e("div",{className:"dti-detail-head"},e("div",{className:"dti-detail-titlerow"},e("div",{className:"dti-detail-identity"},e(we,{category:re(t),size:"lg"}),e("div",{className:"dti-detail-heading"},e("div",{className:"dti-detail-namerow"},e("h2",{className:"dti-detail-title"},t.title||t.id),e(mt,{className:"dti-pill "+(t.state==="dormant"?"dti-pill-warn":t.status==="active"?"dti-pill-ok":t.status==="ended"?"dti-pill-err":"dti-pill-warn")},t.state==="dormant"?a("notAdded"):t.status==="active"?a("enabled"):t.status==="ended"?a("ended"):a("paused"))),t.description?e("div",{className:"dti-detail-sub"},t.description):null)),e("div",{className:"dti-row-gap"},t.state==="dormant"?e(ge,{label:a("addTemplate"),primary:!0,busyLabel:"\u2026",onClick:async()=>{await $("/task/from-template",{templateId:t.sourceBuiltinId||t.id,title:t.title,description:t.description,instruction:t.instruction,category:t.category,...Qt(t)?{timing:Qt(t)}:{}}),i&&i(),n&&n()}}):null,t.state!=="dormant"&&e(ge,{label:a("runNow"),primary:!0,busyLabel:a("running"),onClick:async()=>{await $("/task/action",{id:t.id,action:"run"}),n&&n()}}),t.state!=="dormant"&&e(ge,{label:t.status==="active"?a("pause"):a("resume"),onClick:async()=>{await $("/task/action",{id:t.id,action:t.status==="active"?"pause":"resume"}),n&&n()}}),t.state!=="dormant"&&t.origin==="builtin"?e(ge,{label:a("copyMine"),onClick:async()=>{await $("/task/copy",{id:t.id}),i&&i(),n&&n()}}):null,t.state!=="dormant"&&t.origin==="builtin"?e(ge,{label:a("hibernate"),onClick:async()=>{await $("/task/hibernate",{id:t.id}),i&&i(),n&&n()}}):null,t.state==="dormant"||t.origin==="builtin"?null:e(ge,{label:a("delete"),busyLabel:a("deleting"),onClick:async()=>{typeof window<"u"&&!window.confirm(a("deleteConfirm",{title:t.title||t.id}))||(await $("/task/action",{id:t.id,action:"delete"}),i&&i(),n&&n())}}))),e("div",{className:"dti-card-meta"},bt(t))),e(zt,{id:"dti-task-panes",value:s,options:N,label:a("overview"),disabled:!1,className:"dti-segmented",onChange:d}),b)}function ta({task:t,onSaved:i}){const n=(t.origin||(t.builtin?"builtin":"custom"))==="builtin",o=K[J()].categories||{},s=t.effectiveLimits||{},[d,l]=p.useState(t.title||""),[h,u]=p.useState(t.description||""),[m,N]=p.useState(String(t.instruction||"")),[b,y]=p.useState(t.category||"daily"),[x,v]=p.useState(t.kind==="weekly"||t.category==="weekly"?"weekly":t.kind==="monthly"||t.category==="monthly"?"monthly":"daily"),[k,M]=p.useState(t.time||"08:00"),[F,_]=p.useState(t.timeZone||"Asia/Shanghai"),[C,L]=p.useState(t.workspace||""),[I,j]=p.useState(t.workspaceTitle||""),[G,D]=p.useState(t.mode||"dsh-dti-intel"),g=X("/workspaces",0),S=X("/modes",0),E=p.useRef(!1),z=p.useRef(!1);p.useEffect(()=>{if(t.state!=="dormant"||E.current)return;const f=g.data;if(!f||(E.current=!0,C))return;const W=typeof f.defaultWorkspace=="string"?f.defaultWorkspace:"";if(!W)return;const ue=(Array.isArray(f.workspaces)?f.workspaces:[]).find(Ee=>String(Ee.id)===W);L(W),j(ue?String(ue.title||ue.path||W):W)},[t.state,g.data,C]);const[V,P]=p.useState(Array.isArray(t.weekdays)&&t.weekdays.length>0?t.weekdays:[1]),[U,O]=p.useState(t.dayOfMonth==="last"?"last":Number(t.dayOfMonth)>=1&&Number(t.dayOfMonth)<=31?Number(t.dayOfMonth):1),[c,T]=p.useState(()=>({inApp:t.notifications?.inApp!==!1,onFailure:t.notifications?.onFailure!==!1,onSuccess:t.notifications?.onSuccess!==!1,feishu:t.notifications?.feishu!==!1})),[R,Z]=p.useState(""),[H,B]=p.useState(""),[te,ne]=p.useState(""),oe=async()=>{B("testing"),ne("");try{await $("/feishu/test",{taskId:t.id,dryRun:!1}),B("ok")}catch(f){B("fail"),ne(f?.message||String(f))}},Ze=async f=>{const W={...c,[f]:!c[f]};T(W),Z("");try{await $("/task/notifications",{id:t.id,notifications:W})}catch(Q){T(c),Z(Q?.message||String(Q))}},[Re,St]=p.useState(s.runTimeoutMinutes??60),[Ve,Ye]=p.useState(s.idleTimeoutMinutes??5),[Ke,sa]=p.useState(s.maxSteps??300),[be,Tt]=p.useState(s.maxToolCalls??1200),[de,le]=p.useState(""),[ve,ye]=p.useState({}),[w,Y]=p.useState(""),ee=p.useRef(null),ie=p.useRef(!1),Ae=p.useRef(!1),De=p.useRef(null),Je=p.useRef(!1),ze=p.useRef({});ze.current={title:d,description:h,prompt:m,category:b,freq:x,time:k,timeZone:F,workspace:C,workspaceTitle:I,mode:G,weekdays:V,dayOfMonth:U,runTimeout:Re,idleTimeout:Ve,maxSteps:Ke,maxToolCalls:be};const xi=(f=ze.current)=>{const{freq:W,time:Q,timeZone:ue,weekdays:Ee,dayOfMonth:Fe}=f,fe=Q.length===5?Q+":00":Q;if(W==="once"){const[et,Fi]=Q.split(":"),se=new Date;se.setHours(Number(et)||9,Number(Fi)||0,0,0),se.getTime()<=Date.now()&&se.setDate(se.getDate()+1);const tt=Ii=>String(Ii).padStart(2,"0");return{kind:"at",at:{date:se.getFullYear()+"-"+tt(se.getMonth()+1)+"-"+tt(se.getDate()),time:tt(se.getHours())+":"+tt(se.getMinutes())+":00",time_zone:ue}}}const Ie=ue||"Asia/Shanghai";if(W==="weekly")return{kind:"weekly",weekly:{time:fe,time_zone:Ie,weekdays:Ee}};if(W==="monthly"){const et=Fe==="last"?"last":Math.min(31,Math.max(1,Number(Fe)||1));return{kind:"cron",cron:{expression:fe.split(":")[1]+" "+fe.split(":")[0]+" "+(et==="last"?"28":et)+" * *",time_zone:Ie}}}return{kind:"daily",daily:{time:fe,time_zone:Ie}}},oa=t.state==="dormant"&&z.current===!1,bi=()=>{const f=ze.current;return{id:t.id,title:f.title.trim(),prompt:f.prompt.trim(),description:f.description.trim(),kind:f.freq,category:f.category,timeZone:f.timeZone,workspace:oa?String(t.workspace||""):f.workspace,workspaceTitle:oa?String(t.workspaceTitle||""):f.workspaceTitle,mode:f.mode,timing:xi(f),...f.freq==="monthly"?{dayOfMonth:f.dayOfMonth}:{},limits:{runTimeoutMinutes:Number(f.runTimeout),idleTimeoutMinutes:Number(f.idleTimeout),maxSteps:Number(f.maxSteps),maxToolCalls:Number(f.maxToolCalls)},...t.updatedAt?{expectedUpdatedAt:t.updatedAt}:{}}},Mt={};d.trim().length===0&&(Mt.title=a("titleRequired")),m.trim().length===0&&(Mt.instruction=a("instructionRequired"));const he=f=>ve[f]===!0?Mt[f]:void 0,da=f=>ye(W=>W[f]===!0?W:{...W,[f]:!0}),vi=()=>ze.current.title.trim().length>0&&ze.current.prompt.trim().length>0,$e=async()=>{if(ee.current!==null&&(clearTimeout(ee.current),ee.current=null),!vi()){ye({title:!0,instruction:!0}),le("invalid");return}const f=bi(),W=JSON.stringify(f);if(De.current!==null&&De.current===W){le("error");return}if(ie.current){Ae.current=!0;return}ie.current=!0,le("saving"),Y("");try{await $("/task/save",f),De.current=null,Je.current=!1,le("saved"),i&&i()}catch(Q){De.current=W,le("error"),Y(Q&&Q.message?String(Q.message):String(Q||""))}finally{ie.current=!1,Ae.current&&(Ae.current=!1,$e())}},Qe=p.useRef($e);Qe.current=$e;const yi=()=>{De.current=null,$e()},ce=()=>{Je.current=!0,le(f=>f==="saving"?f:"pending"),ee.current&&clearTimeout(ee.current),ee.current=setTimeout(()=>{Qe.current()},600)};p.useEffect(()=>()=>{Je.current&&Qe.current()},[]),p.useEffect(()=>{if(typeof document>"u")return;const f=()=>{document.visibilityState==="hidden"&&Je.current&&Qe.current()};return document.addEventListener("visibilitychange",f),()=>document.removeEventListener("visibilitychange",f)},[]);const wi=()=>{const W=[[a("runTimeout"),Re,St,5,120],[a("idleTimeout"),Ve,Ye,1,30],[a("maxSteps"),Ke,sa,100,2e3],[a("maxToolCalls"),be,Tt,100,5e3]].map(([Q,ue,Ee,Fe,fe])=>e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},Q,e("span",{className:"dti-count"},Fe+"\u2013"+fe)),e("input",{className:"dti-input",type:"number",value:ue,min:Fe,max:fe,onChange:Ie=>{Ee(Ie.target.value),ce()}})));return e("details",{className:"dti-advanced"},e("summary",{className:"dti-field-label"},a("advanced")),e("div",{className:"dti-limit-grid"},W))},ki=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("taskTitle"),e("span",{className:"dti-count"},String(d.length)+"/120")),e("input",{className:"dti-input",value:d,maxLength:120,"aria-invalid":he("title")?"true":void 0,onChange:f=>{l(f.target.value),ce()},onBlur:()=>da("title")}),he("title")?e("span",{className:"dti-field-error",role:"alert"},he("title")):null,n?e("span",{className:"dti-field-note"},a("builtinNote")):null),Ni=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("categoryField")),n?e("select",{className:"dti-select dti-select-block",value:b,disabled:!0},e("option",{value:b},o[b]||b)):e("select",{className:"dti-select dti-select-block",value:b,onChange:f=>{y(f.target.value),ce()}},Object.keys(o).map(f=>e("option",{key:f,value:f},o[f])))),Si=e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("taskDescription"),e("span",{className:"dti-count"},String(h.length)+"/500")),e("textarea",{className:"dti-textarea dti-textarea-sm",rows:1,value:h,placeholder:a("descriptionPlaceholder"),maxLength:500,onChange:f=>{u(f.target.value),ce()}})),Ti=e("div",{className:"dti-field dti-field-grow"},e("span",{className:"dti-field-label"},a("taskPrompt")),e("div",{className:"dti-promptbox","data-invalid":he("instruction")?"true":void 0},e(La,{className:"dti-prompt-editor",value:m,placeholder:a("instructionPlaceholder"),ariaLabel:a("taskPrompt"),invalid:he("instruction")?!0:void 0,onChange:f=>{N(f),ce()},onBlur:()=>da("instruction")})),he("instruction")?e("span",{className:"dti-field-error",role:"alert"},he("instruction")):null),Mi=g.data&&Array.isArray(g.data.workspaces)?g.data.workspaces:[],Ci=g.data&&typeof g.data.defaultWorkspace=="string"?g.data.defaultWorkspace:"",Ri=f=>{const W=f.title||f.path||String(f.id);return String(f.id)===Ci?W+"\uFF08"+a("defaultTag")+"\uFF09":W},Xe=Mi.slice();C&&!Xe.some(f=>String(f.id)===String(C))&&Xe.push({id:C,title:I||C,path:""});const Ct=(S.data&&Array.isArray(S.data.modes)?S.data.modes:[]).slice();!Ct.some(f=>String(f.id)===String(G))&&G&&Ct.push({id:G,title:G});const Ai=e("div",{className:"dti-field-row"},e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("workspace")),e("select",{className:"dti-select dti-select-block",value:C,onChange:f=>{const W=Xe.find(Q=>String(Q.id)===f.target.value);z.current=!0,L(f.target.value),j(W?.title||""),ce()}},e("option",{value:""},a("followDefault")),Xe.map(f=>e("option",{key:String(f.id),value:String(f.id)},Ri(f))))),e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},a("mode")),e("select",{className:"dti-select dti-select-block",value:G,onChange:f=>{D(f.target.value),ce()}},Ct.map(f=>e("option",{key:String(f.id),value:String(f.id)},xt(f.id,f.title)))))),Di=f=>{f.freq!==void 0&&v(f.freq),f.time!==void 0&&M(f.time),f.timeZone!==void 0&&_(f.timeZone),f.weekdays!==void 0&&P(f.weekdays),f.dayOfMonth!==void 0&&O(f.dayOfMonth),ce()},zi=e("div",{className:"dti-form-card"},e("div",{className:"dti-field"},e("span",{className:"dti-field-label"},a("trigger")),e(Yt,{freq:x,time:k,timeZone:F,weekdays:V,dayOfMonth:U,patch:Di}))),Ei=[["inApp",a("notifyInApp")],["onFailure",a("notifyOnFailure")],["onSuccess",a("notifyOnSuccess")],["feishu",a("notifyFeishu")]].map(([f,W])=>e("div",{key:f,className:"dti-notify-row"},e("span",{className:"dti-notify-label"},W),e(Et,{checked:c[f]===!0,onChange:()=>Ze(f),label:W})));return e("div",{className:"dti-form"},e("div",{className:"dti-form-grid"},e("div",{className:"dti-form-headrow"},ki,Ni),e("div",{className:"dti-form-span"},Si),e("div",{className:"dti-form-split"},Ti,e("div",{className:"dti-form-side"},Ai,zi)),e("div",{className:"dti-form-span"},wi())),e("div",{className:"dti-form-section"},e("div",{className:"dti-section-label"},a("notifySection")),Ei,c.feishu?e("div",{className:"dti-form-note"},a("notifyFeishuHint")):null,e("div",{className:"dti-form-actions"},e(q,{className:"dti-btn dti-btn-sm",type:"button",disabled:H==="testing",onClick:oe},a(H==="testing"?"testing":"testFeishu")),H==="ok"?e("span",{className:"dti-form-ok"},a("feishuOk")):null,H==="fail"?e("span",{className:"dti-action-error"},te):null),R?e("span",{className:"dti-action-error"},R):null),e("div",{className:"dti-form-foot"},e("span",{className:"dti-card-meta"},a("autosaveHint")),de==="pending"?e("span",{className:"dti-card-meta"},a("autosavePending")):null,de==="saving"?e("span",{className:"dti-card-meta"},a("autosaving")):null,de==="saved"?e("span",{className:"dti-form-ok"},a("autosaveSaved")):null,de==="invalid"?e("span",{className:"dti-action-error"},a("autosaveInvalid")):null,de==="error"?e("span",{className:"dti-action-error",role:"alert",title:w},w?a("autosaveFailed")+"\uFF1A"+w:a("autosaveFailed")):null,de==="error"?e(q,{type:"button",className:"dti-btn dti-btn-sm",onClick:yi},a("autosaveRetry")):null))}function ti({task:t,onCancel:i,onOpen:r}){const[n,o]=p.useState(!1),[s,d]=p.useState(""),l=String(t.lastDelivery&&t.lastDelivery.targetSessionId||""),h=String(t.lastDelivery&&t.lastDelivery.deliveredAt||""),u=[h?a("runningSince")+" "+nt(h):"",s||""].filter(Boolean).join(" \xB7 "),m=async y=>{if(y&&y.stopPropagation(),!(typeof window<"u"&&!window.confirm(a("cancelConfirm")))){o(!0),d("");try{await $("/run/cancel",{sessionId:l}),i&&i()}catch(x){d(x&&x.message?x.message:a("cancelFailed"))}finally{o(!1)}}},N=typeof r=="function"?r:null,b=t.title||t.id;return e("div",{className:"dti-running-row"},e("span",{className:"dti-running-live"},e("span",{className:"dti-live-dot","aria-hidden":"true"}),a("runningNow")),N?e("button",{type:"button",className:"dti-running-title",onClick:()=>{N()}},b):e("span",{className:"dti-running-title dti-running-title-static"},b),u?e("span",{className:"dti-running-meta"},u):null,e("div",{className:"dti-running-actions"},e(q,{className:"dti-btn dti-btn-sm dti-btn-danger",type:"button",disabled:n||l.length===0,onClick:m},n?"\u2026":a("runCancel")),N?e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:y=>{y&&y.stopPropagation(),N()}},a("detail")):null))}function ai({tasks:t,onOpen:i,onRefresh:r}){const n=(Array.isArray(t)?t:[]).filter(o=>o&&o.running);return n.length===0?null:e("div",{className:"dti-running-panel"},e("div",{className:"dti-running-list"},n.map(o=>e(ti,{key:o.id,task:o,onCancel:()=>{r&&r()},onOpen:typeof i=="function"?()=>i(o):void 0}))))}function ii({version:t,onOpen:i}){const[r,n]=p.useState(0);p.useEffect(()=>{const d=setInterval(()=>{typeof document<"u"&&document.visibilityState==="hidden"||n(l=>l+1)},5e3);return()=>clearInterval(d)},[]);const o=X("/tasks",Number(t||0)+r),s=Array.isArray(o.data&&o.data.tasks)?o.data.tasks:[];return e(ai,{tasks:s,onOpen:i,onRefresh:()=>n(d=>d+1)})}function aa({version:t,onRefresh:i,onOpenSession:r,openTaskRequest:n}){const o=X("/tasks",t),[s,d]=p.useState(null),[l,h]=p.useState("all"),[u,m]=p.useState(""),[N,b]=p.useState("recent"),[y,x]=p.useState(()=>new Set),[v,k]=p.useState(""),M=20,[F,_]=p.useState(M),C=D=>x(g=>{const S=new Set(g);return S.has(D)?S.delete(D):S.add(D),S}),L=async D=>{const g=D.status==="active"?"pause":"resume";await $("/task/action",{id:D.id,action:g}),i&&i()};p.useEffect(()=>{_(M)},[l,u,N]);const I=p.useRef(0);if(p.useEffect(()=>{const D=n,g=Number(D&&D.at||0);if(!D||!g||I.current===g)return;const E=(Array.isArray(o.data?.tasks)?o.data.tasks:[]).find(z=>String(z.id)===String(D.id));E&&(I.current=g,d(E))},[n,o.data]),s){const g=(Array.isArray(o.data?.tasks)?o.data.tasks:[]).find(S=>String(S.id)===String(s.id));return e(ea,{task:g||s,version:t,onBack:()=>d(null),onChanged:i,onOpenSession:r})}const j=K[J()].categories||{},G=[e(ht,{state:o,onRetry:()=>location.reload(),skeleton:e(Fa)},D=>{if(D&&D.unavailable)return e(Ge,{title:a("scheduleUnavailable")});const g=Array.isArray(D.tasks)?D.tasks:[],S=[];if(g.length===0)return S.push(e("div",{className:"dti-empty"},e("div",{className:"dti-empty-icon"},"\u2630"),e("div",{className:"dti-empty-title"},a("tasksEmpty")),e("div",{className:"dti-empty-hint"},a("tasksHint")),e("div",{className:"dti-empty-actions"},e("span",{className:"dti-card-meta"},a("tasksFromTemplateOnly"))))),e("div",{className:"dti-page-body"},S);const E={all:g.length};for(const c of g){const T=c.category||"daily";E[T]=(E[T]||0)+1}const z=["all",...Object.keys(j)],V=String(u||"").trim().toLowerCase(),U=[...g.filter(c=>l!=="all"&&(c.category||"daily")!==l?!1:V?[c.title,c.description,c.instruction].some(T=>String(T||"").toLowerCase().includes(V)):!0)];N==="title"?U.sort((c,T)=>String(c.title||"").localeCompare(String(T.title||""),"zh-Hans-CN")):N==="status"?U.sort((c,T)=>String(c.status||"").localeCompare(String(T.status||""))):U.sort((c,T)=>String(T.lastDelivery?.deliveredAt||"").localeCompare(String(c.lastDelivery?.deliveredAt||"")));const O=U;if(y.size>0){const c=async T=>{const R=[...y],Z=[];for(const H of R)try{await $("/task/action",{id:H,action:T})}catch(B){Z.push(String(B?.message||B))}if(Z.length>0){k(a("bulkFailed",{count:Z.length,total:R.length,reason:Z[0]})),x(new Set(R.slice(0,0))),i&&i();return}k(""),x(new Set),i&&i()};S.push(e("div",{className:"dti-bulk-bar"},e("span",{className:"dti-card-meta"},a("pickedCount",{count:y.size})),e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>c("pause")},a("pause")),e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>c("resume")},a("resume")),e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>{x(new Set),k("")}},a("clearPicked")))),v&&S.push(e("div",{className:"dti-banner dti-banner-err"},e("span",{className:"dti-banner-text"},v)))}if(S.push(e("div",{className:"dti-task-filters"},e("div",{className:"dti-filter-row"},e("span",{className:"dti-card-meta"},a("sortBy")),[["recent",a("sortRecent")],["title",a("sortTitle")],["status",a("sortStatus")]].map(([c,T])=>e("button",{key:c,type:"button",className:"dti-filter"+(N===c?" dti-filter-on":""),onClick:()=>b(c)},T))),e("div",{className:"dti-type-filter-wrap"},e("select",{className:"dti-type-filter",value:l,"aria-label":a("filterLabel"),onChange:c=>h(c.target.value)},z.map(c=>e("option",{key:c,value:c},(c==="all"?a("filterAll"):j[c]||c)+" "+(E[c]||0)))),e(Dt,{className:"dti-type-filter-chev",size:12})),e("label",{className:"dti-search"},e(pa,{size:13}),e("input",{type:"search",value:u,placeholder:a("searchPlaceholder"),"aria-label":a("searchPlaceholder"),onChange:c=>m(c.target.value)})))),O.length===0)S.push(e("div",{className:"dti-empty-hint"},a("noMatch"),e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:()=>{h("all"),m("")}},a("clearFilter"))));else{const c=(R,Z)=>e("button",{className:"dti-th"+(N===Z?" dti-th-on":""),type:"button",onClick:()=>b(Z),"aria-label":a("sortBy")+": "+R},R),T=[e("div",{className:"dti-table-head"},e("span",null,""),e("span",null,""),e("span",null,c(a("taskCol"),"title")),e("span",null,a("scheduleCol")),e("span",null,a("nextRunCol")),e("span",null,c(a("status"),"status")))];for(const R of O.slice(0,F))T.push(e(Ka,{key:R.id||R.title,task:R,onOpen:d,onToggle:L,picked:y.has(R.id),onPick:()=>C(R.id),onRefresh:i}));S.push(e("div",{className:"dti-table"},T)),O.length>F&&S.push(e(We,{shown:F,total:O.length,hasMore:!0,onMore:()=>_(R=>R+M)}))}return e("div",{className:"dti-page-body"},S)}),e("div",{id:"dti-anchor-templates"},e(mi,{version:t,onRefresh:i,onOpen:d}))];return e("div",{className:"dti-tasks-page"},G)}function ri(t){const i=t.split(`
`);if(!i.some(s=>/^\s*〔.*〕\s*$/.test(s)))return t;const n=[];for(const s of i){const d=s.trim();/^〔.*〕$/.test(d)||/^(关键行|开头|末尾)：$/.test(d)||n.push(d.replace(/^·\s*/,""))}return n.join(`
`).trim()||t}function ni(t){const i=String(t&&t.code||"");return i==="NO_ARTIFACT"?a("runErrNoArtifact"):i==="NO_TURN_BOUNDARY"?a("runErrNoTurnBoundary"):i==="unknown_after_restart"?a("runErrUnknownRestart"):i==="recovered_after_restart"?a("runErrRecovered",{status:String(t&&t.status||"")}):i==="SKIPPED_OVERLAP"?a("runErrSkippedOverlap"):ri(String(t&&t.message||""))}function si({item:t}){const[i,r]=p.useState(!1),n=ni(t),o=n.length>160||n.includes(`
`);return e("div",{className:"dti-run-error","data-severity":t.severity||"error"},e("span",{className:"dti-run-errordot","aria-hidden":"true"}),e("span",{className:"dti-run-errorbody"},e("span",{className:"dti-run-errorhead"},t.tool?e("span",{className:"dti-run-errortool"},t.tool):null,t.call?e("span",{className:"dti-run-errorcall",title:t.call},t.call):null),e("span",{className:"dti-run-errorline"},e("span",{className:"dti-run-errormessage"+(o&&!i?" dti-clamped":""),onClick:o?()=>r(s=>!s):void 0},n))),t.code?e("code",{className:"dti-run-errorcode",title:t.code},t.code):null)}function oi(t){return Array.isArray(t.roleMetrics)?t.roleMetrics.filter(i=>i&&i.role&&i.sessionId&&Number(i.wallMs)>0):[]}function vt(t){const i=t&&t.cost;return i&&Number.isFinite(Number(i.cost))?i:null}function ia(t){const i=t.map(vt).filter(Boolean),r=i.reduce((s,d)=>s+Number(d.cost||0),0),n=i.reduce((s,d)=>s+Number(d.calls||0),0),o=i.length>0&&i.every(s=>Number.isFinite(Number(s.costCny)))?i.reduce((s,d)=>s+Number(d.costCny||0),0):null;return{usd:r,cny:o,calls:n,measured:i.length>0}}function ra(t){return String(t||"").replace(/^dti-/,"")}function yt(t){if(t.role==="main")return"";const i=Number(t.activeMs)/Math.max(1,Number(t.wallMs));return Number(t.activeMs)>=600*1e3&&i>=.85?"hot":Number(t.activeMs)>=600*1e3&&i>=.7?"warn":""}function di(t){const i=new Date(t);if(Number.isNaN(i.getTime()))return"";const r=n=>String(n).padStart(2,"0");return r(i.getHours())+":"+r(i.getMinutes())}function li({run:t,metrics:i}){const r=Date.parse(String(t.startedAt||"")),n=Date.parse(String(t.finishedAt||"")),o=Number(t.durationMs)>0?Number(t.durationMs):n-r;if(!Number.isFinite(r)||!Number.isFinite(o)||o<=0)return null;const s=i.map(l=>{const h=Date.parse(String(l.startedAt||"")),u=Number.isFinite(h)?Math.max(0,h-r):0,m=Math.min(99,u/o*100),N=Math.max(1.2,Math.min(100-m,Number(l.wallMs)/o*100));return e("div",{className:"dti-role-tl-row",key:l.sessionId},e("span",{className:"dti-role-tl-name",title:l.role},ra(l.role)),e("span",{className:"dti-role-tl-track"},e("span",{className:"dti-role-tl-bar","data-hot":yt(l)==="warn"||yt(l)==="hot"?"true":"false",style:{left:m+"%",width:N+"%"},title:l.role+" \xB7 "+Me(l.wallMs)})))}),d=[0,1/3,2/3,1].map(l=>di(r+o*l));return e("div",{className:"dti-role-timeline"},e("div",{className:"dti-role-timeline-head"},e("b",{},a("timelineTitle")),e("span",{},a("timelineHint"))),s,e("div",{className:"dti-role-tl-axis"},e("span",{}),e("span",{className:"dti-role-tl-ticks"},d.map((l,h)=>e("span",{key:String(h)},l)))))}function ci({run:t,metrics:i}){const r=[...i].sort((h,u)=>Number(u.activeMs)-Number(h.activeMs)),n=ia(r),o=r.reduce((h,u)=>{const m=vt(u);return m===null?h:Math.max(h,Number(m.cost||0))},0),s=e("tr",{},e("th",{},a("roleColumn")),e("th",{},a("wallClock")),e("th",{},a("activeTime")),e("th",{},a("activeRatio")),e("th",{},a("costColumn")),e("th",{},a("tokenColumn")),e("th",{},a("steps")),e("th",{className:"dti-role-opt"},a("toolCalls")),e("th",{className:"dti-role-opt"},a("turnsColumn"))),d=r.map(h=>{const u=vt(h),m=Number(h.activeMs)||0,N=Number(h.wallMs)||1,b=Math.round(m/N*100),y=yt(h),x=u!==null&&Number(u.cost)===o&&o>0;return e("tr",{key:h.sessionId},e("td",{},h.role),e("td",{},Me(N)),e("td",{},Me(m)),e("td",{},e("span",{className:"dti-role-ratio"},e("span",{className:"dti-role-ratio-bar"},e("i",{"data-tone":y||void 0,style:{width:b+"%"}})),e("b",{},b+"%"))),e("td",{},e("span",{className:"dti-role-cost","data-hottest":x?"true":"false"},u===null?a("notMeasured"):Le(u.cost))),e("td",{},u===null?a("notMeasured"):va(Number(u.input||0)+Number(u.output||0)+Number(u.cacheRead||0))),e("td",{},String(Number(h.steps)||0)),e("td",{className:"dti-role-opt"},String(Number(h.toolCalls)||0)),e("td",{className:"dti-role-opt"},String(Number(h.turns)||0)))}),l=n.measured?a("costTotal")+" "+Le(n.usd)+(n.cny===null?"":" \xB7 "+_t(n.cny))+" \xB7 "+a("costCalls",{count:n.calls}):"";return e("div",{className:"dti-run-roles"},e("div",{className:"dti-role-head"},e("b",{},a("roleCostsTitle")),e("span",{},a("roleCostsHint"))),e("table",{className:"dti-role-table"},e("thead",{},s),e("tbody",{},d)),n.measured?e("div",{className:"dti-role-total"},e("span",{},n.measured?e("b",{},l):null,e("span",{className:"dti-role-total-note"}," \xB7 "+a("costSource"))),e("span",{className:"dti-role-total-note"},a("costPerSession"))):null,e(li,{run:t,metrics:r}))}function wt({run:t,onCancel:i,onOpenSession:r}){const[n,o]=p.useState(!1),[s,d]=p.useState(!1),[l,h]=p.useState(!1),[u,m]=p.useState(""),N=String(t.status||"").toLowerCase(),b=["success","passed","ok","done"].includes(N)?"succeeded":["error","errored"].includes(N)?"failed":["timeout"].includes(N)?"timed_out":["cancelled"].includes(N)?"canceled":N,y=(K[J()].state||{})[b]||b,x=["running","starting","queued"].includes(b),v=["failed","timed_out","canceled","blocked_requires_user","unknown_after_restart"].includes(b),k=P=>{P&&P.stopPropagation(),o(U=>!U)},M=P=>{P&&P.stopPropagation(),d(U=>!U)},F=async()=>{h(!0),m("");try{await $("/run/cancel",{sessionId:t.sessionId}),i&&i()}catch(P){m(P.message||a("cancelFailed"))}finally{h(!1)}},_=Array.isArray(t.errors)?t.errors.filter(P=>P&&P.message):[],C=Math.max(Number(t.errorCount)||0,_.length),L=_.length>0?_:C>0?[{severity:"error",message:t.message||y,code:""}]:[],I=oi(t),j=ia(I),G=I.filter(P=>P.role!=="main").sort((P,U)=>Number(U.activeMs)-Number(P.activeMs))[0],D=j.measured?j.cny===null?a("costSummaryUsd",{usd:Le(j.usd)}):a("costSummary",{usd:Le(j.usd),cny:_t(j.cny)}):"",g=a("roleCount",{count:I.length})+(G?" \xB7 "+a("slowestRole",{role:ra(G.role),time:Me(G.activeMs)}):""),S=String(t.trigger||""),E=/手动|manual/i.test(S)?a("triggerManual"):S?a("triggerScheduled"):"",z=C>0?e("button",{type:"button",className:"dti-run-errorbadge","data-tone":v?"error":"warn","aria-expanded":n?"true":"false",title:a(n?"hideErrorDetails":"showErrorDetails"),onClick:k},e("span",{"aria-hidden":"true"},"\u26A0"),a("errors",{count:C}),e("span",{className:"dti-run-errorchev","aria-hidden":"true"},n?"\u25BE":"\u25B8")):null,V=x&&t.sessionId?e(q,{className:"dti-btn dti-btn-sm dti-btn-danger",type:"button",disabled:l,onClick:P=>{P.stopPropagation(),!(typeof window<"u"&&!window.confirm(a("cancelConfirm")))&&F()}},l?"\u2026":a("runCancel")):t.sessionId&&r?e(q,{className:"dti-btn dti-btn-primary dti-btn-sm",type:"button",onClick:P=>{P.stopPropagation(),r(t.sessionId)}},"\u2197 "+a("openSession")):null;return e("div",{className:"dti-card dti-run-row"},e("div",{className:"dti-run-summary"},e("div",{className:"dti-run-main"},e("div",{className:"dti-run-titleline"},e("span",{className:"dti-card-title"},t.title||t.taskId||"\u2014"),e("span",{className:"dti-run-status","data-status":b},e("span",{className:"dti-run-statusdot","aria-hidden":"true"}),y)),e("div",{className:"dti-run-metaline"},e("span",{className:"dti-run-meta"},It(t.startedAt)+(E?" \xB7 "+E:"")),e("span",{className:"dti-run-meta"},a("duration")+" "+Me(t.durationMs)),e("span",{className:"dti-run-meta"},Number(t.steps)>0||Number(t.toolCalls)>0?a("steps")+" "+t.steps+" \xB7 "+a("toolCalls")+" "+t.toolCalls:a("notMeasured")),j.measured?e("span",{className:"dti-run-meta"},D):null,I.length>0?e("button",{type:"button",className:"dti-role-toggle","aria-expanded":s?"true":"false",title:a(s?"hideRoleDetails":"showRoleDetails"),onClick:M},g,e("span",{className:"dti-role-chev","aria-hidden":"true"},"\u25BE")):null,z)),e("div",{className:"dti-run-headactions"},V)),s&&I.length>0?e(ci,{run:t,metrics:I}):null,n&&L.length>0?e("div",{className:"dti-run-errors",role:"region","aria-label":a("errorDetailsLabel")},L.map((P,U)=>e(si,{key:String(U),item:P}))):null,u?e("div",{className:"dti-action-error"},u):null)}function Ce(t,i){return{status:"ready",items:Array.isArray(t&&t[i])?t[i]:[],total:Number(t&&t.total)||0,hasMore:!!(t&&t.hasMore===!0),nextBefore:t&&typeof t.nextBefore=="string"?t.nextBefore:null,invalidCursor:!!(t&&t.invalidCursor===!0),error:"",code:"",counts:t&&t.counts&&typeof t.counts=="object"?t.counts:null,fromCache:!1}}const kt={status:"loading",items:[],total:0,hasMore:!1,nextBefore:null,invalidCursor:!1,error:"",code:"",counts:null,fromCache:!1};function Nt(t,i,r,n){const o=Number(n)||40,s=k=>t+"&limit="+o+(k?"&before="+encodeURIComponent(k):""),d=s(""),[l,h]=p.useState(()=>{const k=me(d);return k?{...Ce(k.data,r),status:"revalidating",fromCache:!0}:kt}),u=p.useRef(""),m=p.useRef(!1),[N,b]=p.useState(!1),y=p.useCallback((k,M)=>{const F=s(k),_=M?null:me(F);if(!M&&_?h({...Ce(_.data,r),status:"revalidating",fromCache:!0}):M||h(kt),_&&!_.fromSnapshot&&i===0&&Date.now()-_.updatedAt<1e3){const C=Ce(_.data,r);h({...C,fromCache:!0}),u.current=C.nextBefore||"";return}M&&(m.current=!0,b(!0)),je(F,k==="").then(C=>{const L=Ce(C,r),I=M&&!L.invalidCursor;h(j=>({...L,items:I?j.items.concat(L.items):L.items})),u.current=L.nextBefore||""}).catch(C=>{const L=C&&C.message?C.message:String(C),I=C&&C.code?C.code:"",j=me(F);h(G=>M&&G.items.length>0?{...G,status:"error",error:L,code:I}:j?{...Ce(j.data,r),status:"error",error:L,code:I,fromCache:!0}:{...kt,status:"error",error:L,code:I})}).finally(()=>{M&&(m.current=!1,b(!1))})},[t,r,o,i]);return p.useEffect(()=>{u.current="",y("",!1)},[y,i]),{state:l,loadMore:()=>{!u.current||m.current||y(u.current,!0)},reload:()=>y("",!1),loadingMore:N}}function ui({version:t,heatmap:i,pickedDay:r,onOpenSession:n}){const[o,s]=p.useState("all"),d="/runs?state="+o,{state:l,loadMore:h,reload:u,loadingMore:m}=Nt(d,t,"runs",40),N=l.items.some(v=>["running","starting","queued"].includes(String(v.status||"").toLowerCase()));p.useEffect(()=>{if(!N)return;const v=setInterval(()=>u&&u(),5e3);return()=>clearInterval(v)},[N,u]);const b=l.counts||{all:l.total||0,active:0,succeeded:0,failed:0},y=[["all",a("runFilterAll"),b.all],["active",a("runFilterActive"),b.active],["succeeded",a("runFilterSucceeded"),b.succeeded],["failed",a("runFilterFailed"),b.failed]],x=[];if(i&&x.push(i),x.push(e("div",{className:"dti-runs-head"},e("div",{className:"dti-runs-headtext"},e("h2",{className:"dti-runs-title"},a("runsTitle")),e("span",{className:"dti-runs-hint"},a("runsHint"))),e("div",{className:"dti-run-filters",role:"group","aria-label":a("runFilterLabel")},y.map(([v,k,M])=>e("button",{key:v,type:"button",className:"dti-run-filter","aria-pressed":o===v?"true":"false",onClick:()=>s(v)},e("span",{className:"dti-run-filterlabel"},k),M>0?e("span",{className:"dti-run-filtercount"},String(M)):null))))),l.status==="loading")x.push(e(Ia));else if(l.status==="error"&&x.push(e(qe,{message:l.error,code:l.code,onRetry:u})),l.items.length===0)l.status!=="error"&&x.push(e(Ge,{title:a("noRunRecord"),hint:a("logsHint")}));else{const v=l.items.map((k,M)=>e(wt,{key:String(k.runId||k.sessionId||M),run:k,onCancel:u,onOpenSession:n}));x.push(e("div",{className:"dti-run-flat"},v)),x.push(e(We,{shown:l.items.length,total:l.total,hasMore:l.hasMore,onMore:h,busy:m}))}return e("div",{className:"dti-runs-page"},x)}function pi({open:t,onClose:i,onCreated:r}){const n=K[J()].categories||{},o=X("/workspaces",0),s=X("/modes",0),[d,l]=p.useState(""),[h,u]=p.useState(""),[m,N]=p.useState(""),[b,y]=p.useState("daily"),[x,v]=p.useState("09:00"),[k,M]=p.useState("Asia/Shanghai"),[F,_]=p.useState([1]),[C,L]=p.useState(1),[I,j]=p.useState(""),[G,D]=p.useState(""),g=p.useRef(!1),S=p.useRef(!1),[E,z]=p.useState("dsh-dti-intel"),[V,P]=p.useState("research"),[U,O]=p.useState({runTimeoutMinutes:60,idleTimeoutMinutes:5,maxSteps:300,maxToolCalls:1200}),[c,T]=p.useState({inApp:!0,onFailure:!0,onSuccess:!0,feishu:!0}),[R,Z]=p.useState(!1),[H,B]=p.useState(""),[te,ne]=p.useState({});if(p.useEffect(()=>{t&&(l(a("newTaskDefaultTitle")),u(""),N(""),y("daily"),v("09:00"),M("Asia/Shanghai"),_([1]),L(1),j(""),D(""),g.current=!1,S.current=!1,z("dsh-dti-intel"),P("research"),O({runTimeoutMinutes:60,idleTimeoutMinutes:5,maxSteps:300,maxToolCalls:1200}),T({inApp:!0,onFailure:!0,onSuccess:!0,feishu:!0}),Z(!1),B(""),ne({}))},[t]),p.useEffect(()=>{if(!t||g.current)return;const w=o.data;if(!w||(g.current=!0,S.current||I))return;const Y=typeof w.defaultWorkspace=="string"?w.defaultWorkspace:"";if(!Y)return;const ie=(Array.isArray(w.workspaces)?w.workspaces:[]).find(Ae=>String(Ae.id)===Y);j(Y),D(ie?String(ie.title||ie.path||Y):Y)},[t,o.data,I]),!t)return null;const oe={};d.trim().length===0&&(oe.title=a("titleRequired")),m.trim().length===0&&(oe.instruction=a("instructionRequired"));const Ze=w=>te[w]===!0?oe[w]:void 0,Re=w=>ne(Y=>Y[w]===!0?Y:{...Y,[w]:!0}),St=async()=>{if(Object.keys(oe).length>0){ne({title:!0,instruction:!0});return}Z(!0),B("");try{const w=await $("/task/create",{title:d.trim(),description:h.trim(),instruction:m.trim(),category:V,mode:E,workspace:S.current?I:"",workspaceTitle:S.current?G:"",limits:U,trigger:{cadence:b,time:x,timeZone:k,...b==="weekly"?{weekdays:F}:{},...b==="monthly"?{dayOfMonth:C}:{}},notifications:c});r&&r(w.task||w.result||null)}catch(w){B(w.message||a("createFailed"))}finally{Z(!1)}},Ve=w=>{w.freq!==void 0&&y(w.freq),w.time!==void 0&&v(w.time),w.timeZone!==void 0&&M(w.timeZone),w.weekdays!==void 0&&_(w.weekdays),w.dayOfMonth!==void 0&&L(w.dayOfMonth)},Ye=o.data&&Array.isArray(o.data.workspaces)?o.data.workspaces:[],Ke=o.data&&typeof o.data.defaultWorkspace=="string"?o.data.defaultWorkspace:"",be=(s.data&&Array.isArray(s.data.modes)?s.data.modes:[]).slice();E&&!be.some(w=>String(w.id)===String(E))&&be.push({id:E,title:E});const Tt=w=>{const Y=w.title||w.path||String(w.id);return String(w.id)===Ke?Y+"\uFF08"+a("defaultTag")+"\uFF09":Y},de=(w,Y,ee)=>e("label",{className:"dti-field"},e("span",{className:"dti-field-label"},w,ee?e("span",{className:"dti-count"},ee):null),Y),le=[["runTimeoutMinutes",a("runTimeout")],["idleTimeoutMinutes",a("idleTimeout")],["maxSteps",a("maxSteps")],["maxToolCalls",a("maxToolCalls")]].map(([w,Y])=>e("label",{key:w,className:"dti-field"},e("span",{className:"dti-field-label"},Y),e("input",{className:"dti-input",type:"number",value:U[w],onChange:ee=>O(ie=>({...ie,[w]:Number(ee.target.value)}))}))),ve=Ze("title"),ye=Ze("instruction");return e("div",{className:"dti-modal-backdrop",onMouseDown:w=>{!R&&w.target===w.currentTarget&&i()}},e("div",{className:"dti-modal dti-modal-new",role:"dialog","aria-modal":"true","aria-label":a("newTaskTitle")},e("div",{className:"dti-modal-head"},e("h2",{className:"dti-detail-title"},a("newTaskTitle")),e(q,{className:"dti-btn dti-btn-sm",type:"button",onClick:i,"aria-label":a("cancel")},"\xD7")),e("div",{className:"dti-modal-headline","data-invalid":ve?"true":void 0},e(we,{category:V,size:"lg"}),e("input",{className:"dti-input dti-modal-title",value:d,maxLength:120,placeholder:a("titlePlaceholder"),"aria-label":a("taskTitle"),"aria-invalid":ve?"true":void 0,onChange:w=>l(w.target.value),onBlur:()=>Re("title")})),ve?e("span",{className:"dti-field-error",role:"alert"},ve):null,de(a("descriptionField"),e("input",{className:"dti-input",value:h,maxLength:500,placeholder:a("descriptionPlaceholder"),onChange:w=>u(w.target.value)}),String(h.length)+"/500"),e("div",{className:"dti-modal-section"},e("span",{className:"dti-field-label"},a("trigger")),e(Yt,{freq:b,time:x,timeZone:k,weekdays:F,dayOfMonth:C,patch:Ve,disabled:R})),e("div",{className:"dti-modal-section"},e("span",{className:"dti-field-label"},a("instructionField")),e("textarea",{className:"dti-textarea",rows:8,value:m,placeholder:a("instructionPlaceholder"),"aria-invalid":ye?"true":void 0,onChange:w=>N(w.target.value),onBlur:()=>Re("instruction")}),e("div",{className:"dti-prompt-toolbar"},e("span",null,a("workspace")),e("select",{className:"dti-select",value:I,onChange:w=>{const Y=Ye.find(ee=>String(ee.id)===w.target.value);S.current=!0,j(w.target.value),D(Y?String(Y.title||Y.path||""):"")}},e("option",{value:""},a("followDefault")),Ye.map(w=>e("option",{key:String(w.id),value:String(w.id)},Tt(w)))),e("span",null,a("categoryField")),e("select",{className:"dti-select",value:V,onChange:w=>P(w.target.value)},Object.keys(n).map(w=>e("option",{key:w,value:w},n[w]))),e("span",null,a("mode")),e("select",{className:"dti-select",value:E,onChange:w=>z(w.target.value)},be.map(w=>e("option",{key:String(w.id),value:String(w.id)},xt(w.id,w.title))))),ye?e("span",{className:"dti-field-error",role:"alert"},ye):null),e("details",{className:"dti-advanced"},e("summary",{className:"dti-field-label"},a("advanced")),e("div",{className:"dti-limit-grid"},le),e("p",{className:"dti-empty-hint"},a("tasksHint"))),e("div",{className:"dti-modal-section"},e("span",{className:"dti-field-label"},a("notifySection")),[["inApp",a("notifyInApp")],["onFailure",a("notifyOnFailure")],["onSuccess",a("notifyOnSuccess")],["feishu",a("notifyFeishu")]].map(([w,Y])=>e("div",{key:w,className:"dti-notify-row"},e("span",{className:"dti-notify-label"},Y),e(Et,{checked:c[w]===!0,onChange:ee=>T(ie=>({...ie,[w]:ee})),label:Y}))),e("p",{className:"dti-empty-hint"},a("notifyHint"))),H?e("div",{className:"dti-action-error",role:"alert"},H):null,e("div",{className:"dti-modal-actions"},e(q,{className:"dti-btn",type:"button",onClick:i,disabled:R},a("cancel")),e(q,{className:"dti-btn dti-btn-primary",type:"button",onClick:St,disabled:R},a(R?"creating":"create")))))}function mi({version:t,onRefresh:i,onOpen:r}){const n=X("/templates",t);if(n.status==="error"&&!n.data)return null;const o=n.data&&Array.isArray(n.data.templates)?n.data.templates:[];return e("div",{className:"dti-tpl-section"},e("div",{className:"dti-section-label"},a("sectionTemplates")),o.length===0?e("div",{className:"dti-empty-hint"},n.data?.total>0?a("allTemplatesAdded"):a("noTemplatesHint")):e("div",{className:"dti-tpl-grid"},o.map(s=>e("div",{key:s.id,className:"dti-tpl-card"},e("button",{className:"dti-tpl-main",type:"button",onClick:()=>r&&r(s),"aria-label":s.title},e("div",{className:"dti-tpl-head"},e(we,{category:re(s),size:"sm"}),e("span",{className:"dti-tpl-title"},s.title),e("span",{className:"dti-cat dti-cat-"+re(s)},(K[J()].categories||{})[re(s)]||re(s))),e("div",{className:"dti-tpl-summary"},s.description||"\u2014")),e("div",{className:"dti-tpl-foot"},e("span",{className:"dti-card-meta"},[s.origin==="builtin"?a("builtin"):a("manual"),bt(s)].filter(Boolean).join(" \xB7 ")),e(q,{className:"dti-btn dti-btn-primary dti-btn-sm",type:"button",onClick:()=>r&&r(s)},"+ "+a("addTemplate")))))))}function na(t){ya();const i=t&&typeof t.openSession=="function"?t.openSession:null,[r,n]=p.useState("board"),[o,s]=p.useState(0),[d,l]=p.useState(""),[h,u]=p.useState(""),[m,N]=p.useState(!1),[b,y]=p.useState(null),x=O=>{const c=String(O&&O.id||"");c&&(y({id:c,at:Date.now()}),n("tasks"))},v=[{value:"board",label:a("viewBoard")},{value:"tasks",label:a("viewTasks")},{value:"runs",label:a("viewRuns")}],[k,M]=gt("dti.rail.collapsed",!1),[F,_]=p.useState("0"),C=X("/reports?days="+(F||"0")+"&limit=20",o),L=p.useRef(0);L.current||(L.current=Te());const I=p.useRef(!1);p.useEffect(()=>{const O=Te(),c=lt||ct;typeof window<"u"&&(window.__DTI_LAST_TIMING__={clickToMountMs:Math.max(0,O-c),mountToBoardMs:null,at:new Date().toISOString()})},[]),p.useEffect(()=>{if(I.current||!C.data)return;I.current=!0;const O=Te(),c=typeof window<"u"&&window.__DTI_LAST_TIMING__?window.__DTI_LAST_TIMING__:{};typeof window<"u"&&(window.__DTI_LAST_TIMING__={clickToMountMs:typeof c.clickToMountMs=="number"?c.clickToMountMs:Math.max(0,L.current-(lt||ct)),mountToBoardMs:Math.max(0,O-L.current),at:new Date().toISOString()})},[C.data]);const j=()=>e("div",{id:"dti-anchor-heatmap",className:"dti-heat-full"},e(Za,{version:o})),G=r==="board"&&!d&&!C.data&&(C.status==="loading"||C.status==="revalidating");let D;r==="board"?D=d?e(ja,{date:d,onBack:()=>l("")}):G?e(Ea,{railOpen:!k}):e(Ua,{version:o,days:F,onOpenReport:l,onGotoTasks:()=>n("tasks")}):r==="tasks"?D=e(aa,{version:o,onRefresh:()=>s(O=>O+1),onOpenSession:i,openTaskRequest:b}):D=e(ui,{version:o,heatmap:j(),pickedDay:h,onOpenSession:i});const g=r==="board"&&!d,S=g?e(Ga,{version:o,days:F,onGotoTasks:()=>n("tasks")}):null,E=g?e("div",{className:"dti-filter-row dti-board-filter"},e("button",{type:"button",className:"dti-filter"+(F==="7"?" dti-filter-on":""),onClick:()=>_("7")},a("days7")),e("button",{type:"button",className:"dti-filter"+(F==="30"?" dti-filter-on":""),onClick:()=>_("30")},a("days30")),e("button",{type:"button",className:"dti-filter"+(F==="0"?" dti-filter-on":""),onClick:()=>_("0")},a("daysAll")),e(q,{type:"button",className:"dti-btn dti-btn-sm dti-force-refresh",onClick:Ta},a("forceRefresh")),e(q,{type:"button",className:"dti-btn dti-btn-sm dti-rail-switch","aria-expanded":k?"false":"true","aria-controls":"dti-board-rail",onClick:()=>M(!k)},k?e(la,{size:13}):e(ca,{size:13}),e("span",null,a(k?"showRail":"hideRail")))):null,z=g?e("div",{className:"dti-board-head"},E,S):null,V=g?e("div",{className:"dti-split","data-rail":k?"closed":"open"},e("div",{className:"dti-split-main"},D),e("div",{className:"dti-split-rail",id:"dti-board-rail",hidden:k},e(Wa,{version:o,days:F,onGotoTasks:()=>n("tasks"),onGotoRuns:()=>n("runs"),openSession:i}))):D,P=G?D:V,U=()=>N(!0);return e("div",{className:"dti-page dti-root"+(d?" dti-page-narrow":"")},e("div",{className:"dti-page-head"},e("div",{className:"dti-page-titles"},e("h1",{className:"dti-page-title"},a("title")),e("div",{className:"dti-page-sub"},a("subtitle"))),e("div",{className:"dti-page-nav"},e(zt,{id:"dti-page-tabs",value:r,options:v,label:a("title"),disabled:!1,className:"dti-segmented",onChange:O=>{Ht(),n(O),l(""),u(""),y(null)}})),e("div",{className:"dti-page-actions"},e(q,{className:"dti-btn dti-btn-primary dti-btn-native",type:"button",onClick:U},"+ "+a("newTask")))),e("div",{className:"dti-page-scroll"},e("div",{className:"dti-page-inner"},e(Ra,{version:o,onRetry:()=>s(O=>O+1)}),e("div",{className:"dti-live-strip"},e(ii,{version:o,onOpen:x})),G?null:z,P)),e(pi,{open:m,onClose:()=>N(!1),onCreated:()=>{N(!1),n("tasks"),s(O=>O+1)}}))}const hi="dti.page";function fi(t){const i=()=>{try{t.locale.register(hi,{zh:K.zh,en:K.en})}catch{}},r=n=>{const o=String(n?.active||"");_e=o==="zh"||o==="en"?o:null};try{i(),r(t.locale.getSnapshot()),t.on("locale/change",r)}catch{}}function gi(t){fi(t),t.slots.inject("sidebar.panellist",()=>t.slots.register({name:"sidebar.panellist",id:at,order:30,label:()=>a("panel")},Lt)),t.slots.inject("main",()=>t.slots.register({name:"main",key:at,inject:()=>({openSession:i=>{try{const r=t.get?.("uiWorkspace");if(r&&typeof r.openSession=="function")return r.openSession(String(i)),!0}catch{}return!1}})},na));try{typeof requestIdleCallback=="function"?requestIdleCallback(Be,{timeout:4e3}):typeof setTimeout=="function"&&setTimeout(Be,2e3)}catch{try{typeof setTimeout=="function"&&setTimeout(Be,2e3)}catch{}}}return ae.name="dti-daily-page",ae.apply=gi,ae.inject=["slots","locale"],ae.DtiDailyPage=na,ae.TaskDetail=ea,ae.TasksView=aa,ae.TaskConfigForm=ta,ae.DtiPanelIcon=Lt,ae.PANEL_ID=at,ae.PAGE_ROUTE=Oe,ae.__lazyTest__={readSnapshot:pt,writeSnapshot:jt,snapshotKey:He,SNAPSHOT_KEY:ot,SNAPSHOT_VERSION:st,SNAPSHOT_TTL_MS:Pt,SNAPSHOT_MAX_BYTES:dt,clearPageCache:Bt,getPageCache:me,startWarm:Be,markTabClick:Ht},At.exports}});})();
