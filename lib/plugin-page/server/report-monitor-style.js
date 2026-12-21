/**
 * Monitor report styles — the v4 "画报系列" visual language.
 *
 * Extracted from the approved monitor-report-redesign-v4 design so the renderer
 * and the design share one set of tokens (warm paper, navy/gold, round display
 * type, serif prose, dark night footer). Pure CSS text with no imports.
 */
export const MONITOR_HTML_STYLE = String.raw `
:root{
  --f-display:"Yuanti SC","YouYuan","幼圆","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif;
  --f-body:"Kaiti SC","STKaiti","KaiTi","楷体","FZKai-Z03","Songti SC","Noto Serif SC",serif;
  --f-serif:"Songti SC","Noto Serif SC","STSong","SimSun",serif;
  --f-ui:"PingFang SC","Hiragino Sans GB","Helvetica Neue","Segoe UI",Arial,sans-serif;
  --paper:#f7f3e8; --paper-2:#f2ebda; --card:#fffdf8; --card-2:#fff8ea;
  --ink:#3f3129; --ink-2:#6b5748; --ink-3:#8a6a4e;
  --line:rgba(120,90,60,.18); --line-2:rgba(120,90,60,.1); --line-strong:rgba(120,90,60,.32);
  --navy:#2b3766; --navy-2:#4a5f94; --navy-soft:#e9edf6; --navy-line:#c5cfe4;
  --gold:#b8862f; --gold-2:#f6dc8a; --gold-soft:#fbf0d2; --gold-line:#e7d3a0;
  --teal:#2d7a78; --teal-soft:#e2f0ee; --teal-line:#b5dbd7;
  --coral:#d8705a; --coral-soft:#fbe9e3; --coral-line:#f0c4b8;
  --rose:#c9555e; --rose-soft:#fbe9ea; --rose-line:#efc0c4;
  --grain:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.45 0 0 0 0 0.33 0 0 0 0 0.2 0 0 0 0.14 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:#15182b;color:var(--ink);font:14px/1.6 var(--f-ui);-webkit-font-smoothing:antialiased;padding-bottom:0}
::selection{background:var(--navy-2);color:#fff8ea}
button{font:inherit}
[hidden]{display:none!important}

/* ---------- motion ---------- */
@keyframes rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes tickIn{from{transform:scaleY(.25);opacity:0}to{transform:none;opacity:1}}
@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(45,122,120,.4)}70%{box-shadow:0 0 0 6px rgba(45,122,120,0)}100%{box-shadow:0 0 0 0 rgba(45,122,120,0)}}
.rv{animation:rise .65s cubic-bezier(.22,.7,.25,1) both;animation-delay:var(--d,0s)}
@media (prefers-reduced-motion:reduce){
  .rv,.t3-bar i,.pulse,.tick i{animation:none!important}
}

/* ---------- series sheet ---------- */
.report{
  --rp:44px;
  position:relative;isolation:isolate;
  width:100%;margin:0;
  background:var(--paper);border-radius:0;overflow:clip;
  box-shadow:0 30px 70px rgba(0,0,0,.5);
  color:var(--ink);font-family:var(--f-ui);font-size:13px;line-height:1.6;
}
.report::before{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;mix-blend-mode:multiply;opacity:.55;background:var(--grain)}
.report > *{position:relative;z-index:1}
.report *{min-width:0}

/* top bar (series sp-bar) */
.bar{position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:11px;padding:9px var(--rp);background:rgba(247,243,232,.9);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid rgba(120,90,60,.16)}
.emblem{flex:none;width:36px;height:36px;border-radius:50%;background:var(--navy);color:var(--gold-2);display:grid;place-items:center;box-shadow:0 4px 10px rgba(43,55,102,.25)}
.emblem svg{width:20px;height:20px}
.brand{font-family:var(--f-display);font-weight:700;font-size:20px;letter-spacing:.12em;color:#4a3226;white-space:nowrap}
.bar-sep{font-family:var(--f-display);font-size:15px;color:var(--line-strong)}
.bar-sub{font-family:var(--f-display);font-size:14px;letter-spacing:.14em;color:var(--ink-3);white-space:nowrap}
.bar-meta{font-family:var(--f-display);font-size:13px;letter-spacing:.12em;color:var(--ink-3);white-space:nowrap}
.bar-title{margin-left:auto;font-family:var(--f-display);font-size:14px;font-weight:700;letter-spacing:.1em;color:#4a3226;white-space:nowrap}
.bar-issue{margin-left:0;display:inline-flex;align-items:center;gap:6px;font-family:var(--f-display);font-size:13px;font-weight:700;letter-spacing:.14em;color:#4a3226;background:linear-gradient(135deg,#fff8ea 0%,#f3e6cf 100%);border:1px solid rgba(185,168,128,.5);border-radius:999px;padding:5px 13px;white-space:nowrap;box-shadow:0 4px 10px rgba(120,90,60,.1)}
.tools{margin-left:auto;display:flex;align-items:center;gap:10px}
.draft-tag{font-family:var(--f-display);font-weight:600;font-size:12px;letter-spacing:.14em;color:var(--gold);background:var(--gold-soft);border:1px solid var(--gold-line);border-radius:999px;padding:3px 11px;white-space:nowrap}
.tabs{display:flex;gap:2px;padding:3px;border-radius:999px;background:var(--card-2);border:1px solid rgba(120,90,60,.28)}
.tab{border:0;cursor:pointer;padding:5px 14px;border-radius:999px;font-family:var(--f-display);font-size:13px;font-weight:600;letter-spacing:.06em;color:var(--ink-2);background:transparent;white-space:nowrap;transition:background .16s,color .16s}
.tab:hover{color:#4a3226}
.tab.is-active{background:var(--navy-2);color:#fff8ea;box-shadow:0 2px 6px rgba(43,55,102,.25)}
.tab:focus-visible{outline:2px solid var(--gold);outline-offset:1px}

/* head (series sp-head) */
.head{padding:32px var(--rp) 22px;text-align:center;border-bottom:1px solid rgba(120,90,60,.14)}
.ribbon{display:inline-flex;align-items:center;gap:9px;font-family:var(--f-display);font-size:13px;font-weight:600;letter-spacing:.24em;text-indent:.24em;color:#4a3226;background:linear-gradient(135deg,#fff8ea 0%,#f3e6cf 100%);border:1px solid rgba(185,168,128,.5);border-radius:999px;padding:7px 20px 7px 16px;box-shadow:0 6px 14px rgba(120,90,60,.14),inset 0 1px 0 rgba(255,255,255,.7)}
.ribbon::before{content:"✦";color:#c9a24a;font-size:12px;letter-spacing:0;text-indent:0}
.head h1{margin:0;font-family:var(--f-display);font-weight:700;font-size:clamp(26px,3.4vw,38px);letter-spacing:.1em;line-height:1.35;color:#4a3226}
.head-meta{margin:10px 0 0;font-family:var(--f-display);font-size:13px;letter-spacing:.14em;color:var(--ink-3)}
.head-meta b{color:var(--ink-2);font-weight:600}
.head-meta i{font-style:normal;margin:0 8px;color:var(--line-strong)}
.tagline{margin:14px auto 0;max-width:1060px;font-family:var(--f-body);font-size:14.5px;line-height:1.85;letter-spacing:.04em;color:var(--ink-2)}
.tagline b{font-family:var(--f-display);font-weight:700;font-size:13px;letter-spacing:.16em;color:var(--navy-2);margin-right:7px}
.tagline--foot{margin:18px var(--rp) 0;max-width:none;padding:12px 0 0;border-top:1px dashed var(--line);font-size:13px;line-height:1.8;color:var(--ink-3)}

/* mast extra: status + notice */
.mast-extra{padding:18px var(--rp) 0}
.status{display:grid;grid-template-columns:auto 1fr 1fr;border:1px solid var(--line);border-radius:16px;background:var(--card);overflow:hidden;box-shadow:0 10px 26px -20px rgba(90,60,30,.45)}
.st-cell{display:flex;flex-direction:column;justify-content:space-between;gap:6px;padding:14px 18px;min-width:0}
.st-cell + .st-cell{border-left:1px solid var(--line-2)}
.st-cap{display:flex;align-items:center;gap:7px;font-family:var(--f-display);font-size:12.5px;font-weight:600;letter-spacing:.14em;color:var(--ink-3);white-space:nowrap}
.st-cap b{color:var(--teal);font-weight:700;letter-spacing:.04em}
.st-val{font-family:var(--f-display);font-size:15px;font-weight:700;letter-spacing:.05em;color:#4a3226;line-height:1.4;font-variant-numeric:tabular-nums;white-space:nowrap}
.st-val em{font-style:normal;color:var(--ink-3);font-weight:400;margin:0 5px}
.st-sub{font-family:var(--f-ui);font-size:10.5px;color:var(--ink-3);letter-spacing:.02em;white-space:nowrap}
.ticks{display:flex;gap:5px;padding-top:1px}
.tick{display:flex;flex-direction:column;align-items:center;gap:3px;width:31px}
.tick b{font:600 9.5px/1.2 var(--f-ui);color:var(--ink-2)}
.tick i{display:block;width:100%;height:15px;border-radius:5px;background:linear-gradient(180deg,#5b70a8,#4a5f94);box-shadow:0 1px 2px rgba(43,55,102,.22);transform-origin:bottom;animation:tickIn .5s cubic-bezier(.22,.7,.25,1) both}
.tick em{font:500 9px/1.2 var(--f-ui);color:var(--ink-3);font-style:normal}
.tick:nth-child(1) i{animation-delay:.42s}
.tick:nth-child(2) i{animation-delay:.46s}
.tick:nth-child(3) i{animation-delay:.5s}
.tick:nth-child(4) i{animation-delay:.54s}
.tick:nth-child(5) i{animation-delay:.58s}
.tick:nth-child(6) i{animation-delay:.62s}
.tick:nth-child(7) i{animation-delay:.66s}

.notice{display:flex;align-items:flex-start;gap:10px;margin-top:10px;padding:11px 15px;border-radius:14px;font-family:var(--f-body);font-size:13.5px;line-height:1.75;letter-spacing:.02em}
.notice p{margin:0}
.notice strong{font-family:var(--f-display);font-weight:700;letter-spacing:.08em;margin-right:6px}
.notice--info{background:linear-gradient(135deg,#fff8ea,#f6ecd4);border:1px solid rgba(185,168,128,.55);color:var(--ink-2)}
.notice--info strong{color:#4a3226}
.notice-mark{flex:none;width:20px;height:20px;border-radius:50%;background:var(--navy);color:var(--gold-2);font:700 11px/20px var(--f-display);text-align:center;margin-top:2px}
.notice--plain{margin-top:12px;background:var(--card-2);border:1px solid var(--line);color:var(--ink-2)}
.notice--plain .notice-mark{background:var(--gold);color:#fff8ea}

/* ---------- sections (series sp-h) ---------- */
.sec{margin-top:46px;padding:0 var(--rp)}
.sec-head{display:flex;align-items:center;gap:12px;margin-bottom:18px}
.sec-icon{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--card-2);color:var(--sec,#4a5f94);box-shadow:0 6px 14px rgba(90,60,30,.14)}
.sec-icon svg{width:22px;height:22px}
.sec-titles{display:flex;align-items:baseline;gap:10px;flex:none}
.sec-titles h2{margin:0;font-family:var(--f-display);font-weight:700;font-size:23px;letter-spacing:.2em;color:#4a3226;line-height:1.3}
.sec-rule{flex:1;height:0;border-top:2px dashed color-mix(in srgb, var(--sec,#4a5f94) 42%, #e6dcc8)}
.sec-hint{flex:none;font-family:var(--f-ui);font-size:11px;letter-spacing:.06em;color:var(--ink-3);white-space:nowrap}

/* ---------- overview card: KPI band + distribution ---------- */
.overview{border:1px solid var(--line);border-radius:20px;overflow:hidden;background:var(--card);box-shadow:0 12px 28px -20px rgba(90,60,30,.45)}
.kpis{display:grid;grid-template-columns:1.35fr repeat(4,minmax(0,1fr))}
.kpis--four{grid-template-columns:1.35fr repeat(3,minmax(0,1fr))}
.kpi{position:relative;display:flex;flex-direction:column;gap:4px;padding:20px 20px 18px;border-left:1px solid var(--line-2);min-width:0}
.kpi:first-child{border-left:0}
.kpi--total{background:linear-gradient(140deg,#2b3766 0%,#3a568c 100%);color:#fff8ea;border-left:0;overflow:hidden}
.kpi--total::after{content:"";position:absolute;right:-36px;top:-36px;width:126px;height:126px;border-radius:50%;background:rgba(246,220,138,.12);pointer-events:none}
.kpi--total::before{content:"✦";position:absolute;right:18px;top:13px;color:var(--gold-2);font-size:13px;opacity:.9;pointer-events:none}
.kpi--tender{--c:#4a5f94} .kpi--award{--c:#2d7a78} .kpi--mixed{--c:#b8862f} .kpi--corr{--c:#d8705a} .kpi--patent{--c:#2b3766}
.kpi-label{display:flex;align-items:center;gap:7px;font-family:var(--f-display);font-size:13px;font-weight:600;letter-spacing:.08em;color:var(--ink-2)}
.kpi--total .kpi-label{color:rgba(255,248,234,.82)}
.kpi-num{margin:2px 0;font-family:var(--f-display);font-weight:700;font-size:52px;line-height:1.05;letter-spacing:-.01em;color:#4a3226;font-variant-numeric:tabular-nums}
.kpi-num small{margin-left:5px;font-family:var(--f-ui);font-size:11px;font-weight:500;letter-spacing:.04em;color:var(--ink-3)}
.kpi--total .kpi-num{font-size:60px;color:var(--gold-2)}
.kpi--total .kpi-num small{color:rgba(255,248,234,.7)}
.kpi-foot{margin-top:auto;font-family:var(--f-ui);font-size:10.5px;line-height:1.5;color:var(--ink-3)}
.kpi--total .kpi-foot{color:rgba(255,248,234,.62)}
.dot{width:8px;height:8px;border-radius:50%;display:inline-block;background:var(--dot,#4a5f94);flex:none}
.dot--tender{--dot:#4a5f94} .dot--award{--dot:#2d7a78} .dot--mixed{--dot:#b8862f} .dot--corr{--dot:#d8705a} .dot--patent{--dot:#2b3766}

.dist{display:flex;align-items:center;gap:14px;padding:13px 20px;border-top:1px solid var(--line-2);background:#fbf7ec}
.dist-label{flex:none;font-family:var(--f-display);font-size:12.5px;font-weight:600;letter-spacing:.14em;color:var(--ink-3);white-space:nowrap}
.dist-bar{flex:1;display:flex;gap:4px;height:22px;min-width:0}
.dist-bar i{display:flex;align-items:center;justify-content:center;border-radius:999px;background:var(--c);color:#fff8ea;font:700 10px/1 var(--f-display);font-style:normal;letter-spacing:.04em;min-width:34px;white-space:nowrap}
.dist-total{flex:none;font-family:var(--f-display);font-size:12.5px;font-weight:600;letter-spacing:.08em;color:var(--ink-2);white-space:nowrap}

/* ---------- top3 ---------- */
.top3{margin-top:14px;border:1px solid var(--line);border-radius:20px;background:var(--card);padding:18px 22px 20px;box-shadow:0 12px 28px -20px rgba(90,60,30,.45)}
.t3-head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:16px}
.t3-label{display:inline-flex;align-items:center;gap:7px;font-family:var(--f-display);font-weight:700;font-size:14px;letter-spacing:.14em;color:#4a3226}
.t3-label::before{content:"✦";color:var(--gold);font-size:11px}
.t3-sub{font-family:var(--f-ui);font-size:11px;color:var(--ink-3)}
.t3-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}
.t3-list li{min-width:0;padding-left:24px;border-left:1px solid var(--line-2)}
.t3-list li:first-child{padding-left:0;border-left:0}
.t3-top{display:flex;align-items:baseline;gap:9px}
.t3-rank{flex:none;font-family:var(--f-display);font-weight:700;font-size:12px;color:var(--gold);background:var(--gold-soft);border:1px solid var(--gold-line);border-radius:999px;padding:1px 8px}
.t3-amt{font-family:var(--f-display);font-weight:700;font-size:27px;line-height:1.15;color:#4a3226;font-variant-numeric:tabular-nums;white-space:nowrap}
.t3-amt small{font-family:var(--f-ui);font-size:11px;font-weight:500;color:var(--ink-3);margin-left:3px}
.t3-proj{margin:9px 0 0;font-family:var(--f-serif);font-weight:700;font-size:13px;line-height:1.6;color:var(--ink);letter-spacing:.01em}
.t3-note{margin:2px 0 0;font-family:var(--f-body);font-size:12.5px;line-height:1.5;color:var(--ink-3)}
.t3-bar{margin-top:12px;height:5px;border-radius:999px;background:#efe7d4;overflow:hidden}
.t3-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#4a5f94,#6b80b5);transform-origin:left;animation:grow 1s cubic-bezier(.22,.7,.25,1) both;animation-delay:.5s}

/* ---------- index pills (toc) ---------- */
.toc{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 4px}
.toc a{display:inline-flex;align-items:center;gap:7px;padding:6px 15px;border:1px solid rgba(120,90,60,.28);border-radius:999px;background:var(--card-2);color:var(--ink-2);text-decoration:none;font-family:var(--f-display);font-size:13px;font-weight:600;letter-spacing:.06em;line-height:1.5;transition:border-color .16s,color .16s,box-shadow .16s,transform .16s}
.toc a b{font-weight:700;color:#4a3226;font-variant-numeric:tabular-nums}
.toc a:hover{border-color:var(--navy-2);color:var(--navy-2);box-shadow:0 4px 10px -4px rgba(43,55,102,.25);transform:translateY(-1px)}
.toc a:hover b{color:var(--navy-2)}

/* ---------- groups + tables ---------- */
.group{margin-top:26px;scroll-margin-top:80px}
.group--tender{--c:#4a5f94;--c-soft:#e9edf6;--c-line:#c5cfe4}
.group--award{--c:#2d7a78;--c-soft:#e2f0ee;--c-line:#b5dbd7}
.group--mixed{--c:#b8862f;--c-soft:#fbf0d2;--c-line:#e7d3a0}
.group--corr{--c:#d8705a;--c-soft:#fbe9e3;--c-line:#f0c4b8}
.group--patent{--c:#2b3766;--c-soft:#e6e9f2;--c-line:#bcc5dc}
.group-head{display:flex;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap}
.group-title{display:flex;align-items:center;gap:10px;min-width:0}
.group-letter{flex:none;width:28px;height:28px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--c);color:#fff8ea;font-family:var(--f-display);font-weight:700;font-size:13px;box-shadow:0 3px 8px -2px var(--c-line)}
.group-title h3{margin:0;font-family:var(--f-display);font-weight:700;font-size:16px;line-height:1.4;letter-spacing:.1em;color:#4a3226}
.group-count{margin-left:auto;font-family:var(--f-display);font-size:12px;font-weight:600;letter-spacing:.06em;color:var(--ink-3);padding:2px 11px;border:1px solid var(--line);border-radius:999px;background:var(--card-2);white-space:nowrap}
.table-wrap{border:1px solid var(--line);border-radius:16px;overflow-x:auto;background:var(--card);box-shadow:0 12px 26px -20px rgba(90,60,30,.4)}
table.mr-table{width:100%;border-collapse:collapse;table-layout:fixed;font-family:var(--f-ui);font-size:11.8px;line-height:1.58}
.mr-table th{background:#f7f1e1;color:var(--ink-3);font:600 10.5px/1.4 var(--f-ui);letter-spacing:.06em;text-align:left;padding:11px 10px;border-bottom:1px solid var(--line);white-space:nowrap;vertical-align:middle}
.mr-table td{padding:12px 10px;border-top:1px solid var(--line-2);vertical-align:top}
.mr-table tbody tr:first-child td{border-top:0}
.mr-table tbody tr{transition:background .14s}
.mr-table tbody tr:hover{background:#fdf8ee;background:color-mix(in srgb, var(--c,#4a5f94) 5%, #fffdf8)}
.mr-table .num{font:600 10.5px/1.9 var(--f-ui);color:var(--ink-3)}
.mr-table .right{text-align:right}
.mr-table .proj-title{display:block;font-family:var(--f-serif);font-weight:700;color:var(--ink);line-height:1.55;font-size:13px;letter-spacing:.01em}
.mr-table .proj-code{display:block;margin-top:3px;font:500 10px/1.45 var(--f-ui);color:var(--ink-3);letter-spacing:.03em;word-break:break-word;overflow-wrap:anywhere}
.mr-table .who{display:block;color:var(--ink);font-size:11.6px;line-height:1.5}
.mr-table .where{display:block;margin-top:1px;color:var(--ink-3);font-size:10.3px;line-height:1.45}
.mr-table .amt strong{display:block;font:700 12px/1.5 var(--f-ui);font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--ink)}
.mr-table .amt small{font:500 10px var(--f-ui);color:var(--ink-3);margin-left:2px}
.mr-table .amt em{display:block;margin-top:2px;font-style:normal;font-weight:400;font-size:10.1px;line-height:1.5;color:var(--ink-3);white-space:normal}
.mr-table .dates{font:500 10.5px/1.6 var(--f-ui);color:var(--ink-2);font-variant-numeric:tabular-nums}
.mr-table .dates span{display:block;white-space:nowrap}
.mr-table .dates i{font-style:normal;color:var(--ink-3);font-size:9.6px;margin-right:4px}
.mr-table .summary{color:var(--ink-2);font-size:11.1px;line-height:1.62}
.mr-table .source a{color:var(--navy-2);text-decoration:none;font:600 10.6px/1.55 var(--f-ui);display:inline-block;white-space:normal;overflow-wrap:anywhere;word-break:break-word;border-bottom:1px solid transparent;transition:border-color .15s,color .15s}
.mr-table .source a:hover{border-bottom-color:var(--navy-2);color:var(--navy)}
.mr-table .source a::after{content:" ↗";font-size:9px}
.mr-table .chg-type{display:inline-block;margin:0 0 3px;font:600 10px/1.65 var(--f-display);letter-spacing:.04em;padding:1px 8px;border-radius:999px;background:var(--coral-soft);color:#b5543f;border:1px solid var(--coral-line)}

/* ---------- deadline ledger ---------- */
.deadlines{border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--card);box-shadow:0 12px 26px -20px rgba(90,60,30,.4)}
.dl-row{display:grid;grid-template-columns:104px minmax(0,1fr) 96px 72px 100px 76px;align-items:center;gap:12px;padding:12px 16px;border-top:1px solid var(--line-2);position:relative;transition:background .14s}
.dl-head{border-top:0;background:#f7f1e1;font-family:var(--f-display);font-weight:600;font-size:12px;letter-spacing:.1em;color:var(--ink-3);padding:11px 16px;border-bottom:1px solid var(--line)}
.dl-date{display:flex;align-items:baseline;gap:6px;font-variant-numeric:tabular-nums;white-space:nowrap}
.dl-date strong{font-family:var(--f-display);font-weight:700;font-size:18px;line-height:1.1;color:#4a3226}
.dl-date span{font-family:var(--f-ui);font-size:9.8px;color:var(--ink-3)}
.dl-proj{font-size:11.8px;line-height:1.5;font-weight:500;color:var(--ink)}
.dl-amt{text-align:right;font-family:var(--f-ui);font-weight:600;font-size:10.8px;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--ink-2)}
.dl-region{font-size:10.8px;color:var(--ink-3)}
.dl-track{position:relative;height:10px;background:repeating-linear-gradient(90deg, rgba(120,90,60,.32) 0 1px, transparent 1px 16.666%) center/100% 6px no-repeat}
.dl-track::before{content:"";position:absolute;left:0;right:0;top:50%;height:1px;background:var(--line)}
.dl-track i{position:absolute;top:50%;left:var(--p);width:9px;height:9px;border-radius:50%;transform:translate(-50%,-50%);background:var(--navy-2);box-shadow:0 0 0 2px var(--card)}
.dl-badge{justify-self:end;font-family:var(--f-display);font-weight:600;font-size:12px;letter-spacing:.04em;border-radius:999px;padding:2px 11px;white-space:nowrap;background:#f4eedf;color:var(--ink-2);border:1px solid transparent}
.dl-row.is-urgent{background:#fdf1ef;box-shadow:inset 3px 0 0 var(--rose)}
.dl-row.is-urgent .dl-date strong{color:var(--rose)}
.dl-row.is-urgent .dl-track i{background:var(--rose)}
.dl-row.is-urgent .dl-badge{background:var(--rose-soft);color:var(--rose);border-color:var(--rose-line);font-weight:700}
.dl-foot{margin:10px 2px 0;font-family:var(--f-body);font-size:12.5px;color:var(--ink-3);line-height:1.7}

/* ---------- sources + keywords ---------- */
.source-grid{display:grid;grid-template-columns:1fr 1.4fr;gap:14px}
.source-panel{border:1px solid var(--line);border-radius:16px;padding:17px 19px 16px;background:var(--card);box-shadow:0 12px 26px -20px rgba(90,60,30,.4)}
.mini-h{margin:0 0 12px;display:flex;align-items:center;gap:8px;font-family:var(--f-display);font-weight:700;font-size:15px;letter-spacing:.12em;color:#4a3226}
.mini-h::before{content:"✦";color:var(--gold);font-size:11px;flex:none}
.source-panel:nth-child(2) .mini-h::before{color:var(--teal)}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{display:inline-block;font-family:var(--f-ui);font-size:10.8px;line-height:1.75;padding:2px 11px;border:1px solid var(--line);border-radius:999px;background:var(--card-2);color:var(--ink-2);transition:border-color .15s,color .15s}
.chip:hover{border-color:var(--navy-2);color:var(--navy-2)}
.chip--key{color:#fff8ea;border-color:var(--navy-2);background:var(--navy-2);font-weight:600}
.kw-row{display:flex;gap:10px;align-items:flex-start;margin-top:8px}
.kw-row:first-of-type{margin-top:0}
.kw-label{flex:none;width:70px;font-family:var(--f-display);font-weight:600;font-size:12px;letter-spacing:.08em;color:var(--ink-3);padding-top:3px}
.small-note{margin:10px 0 0;font-family:var(--f-body);font-size:12.5px;color:var(--ink-3);line-height:1.7}

/* ---------- quality ---------- */
.quality-alert{display:flex;align-items:flex-start;gap:10px;background:var(--rose-soft);border:1px solid var(--rose-line);border-radius:14px;padding:12px 15px;font-family:var(--f-body);font-size:13.5px;line-height:1.75;color:#9c3d46;margin-bottom:12px}
.alert-ico{flex:none;width:20px;height:20px;border-radius:50%;background:var(--rose);color:#fff8ea;font:700 11px/20px var(--f-display);text-align:center;margin-top:2px}
.quality-alert p{margin:0}
.quality-alert strong{font-family:var(--f-display);font-weight:700;letter-spacing:.08em;margin-right:6px}
.quality-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:12px}
.quality-list li{display:flex;gap:10px;border:1px solid var(--line);border-radius:14px;padding:13px 15px;background:var(--card);font-family:var(--f-body);font-size:13.5px;line-height:1.7;color:var(--ink-2);box-shadow:0 10px 22px -20px rgba(90,60,30,.4)}
.q-no{flex:none;font-family:var(--f-display);font-weight:700;font-size:12px;color:var(--gold);letter-spacing:.04em;line-height:1.95}
.q-body strong{font-family:var(--f-display);font-weight:700;letter-spacing:.06em;color:var(--ink);margin-right:5px}

/* ---------- series footer card (sp-foot) ---------- */
.foot{padding:36px var(--rp) 28px}
.foot-card{position:relative;isolation:isolate;overflow:hidden;border-radius:26px;padding:28px 30px 22px;border:1px solid rgba(255,255,255,.16);background:linear-gradient(135deg,#222f5b 0%,#2c3f73 52%,#3a568c 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 20px 44px rgba(35,48,92,.28);font-family:var(--f-display);color:#f6efdd}
.foot-decor{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}
.foot-inner{position:relative;z-index:2;display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:12px;align-items:end}
.foot-copy{text-align:left}
.foot-badge{display:inline-block;font-size:12.5px;letter-spacing:.22em;color:var(--gold-2);background:rgba(246,220,138,.14);border:1px solid rgba(246,220,138,.34);border-radius:999px;padding:5px 14px 5px 16px;margin-bottom:14px}
.foot-night{font-family:var(--f-display);font-size:24px;letter-spacing:.26em;color:#fff8ea;margin:0 0 10px;font-weight:700}
.foot-sub{font-family:var(--f-ui);font-size:12.5px;letter-spacing:.04em;line-height:1.8;color:rgba(246,239,221,.82);margin:0}
.foot-art{display:flex;justify-content:flex-end;align-items:flex-end}
.foot-art svg{width:220px;max-width:92%;height:auto;filter:drop-shadow(0 10px 18px rgba(10,18,40,.35))}
.foot-meta{margin:16px 0 0;text-align:center;font-family:var(--f-display);font-size:13px;letter-spacing:.2em;color:var(--ink-3)}

/* ---------- stage note + design notes ---------- */
.stage-note{width:min(1280px,calc(100% - 40px));margin:16px auto 0;font-family:var(--f-body);font-size:13px;color:#9aa1bf;line-height:1.8}
.stage-note b{color:var(--gold-2)}

.notes{position:relative;isolation:isolate;overflow:clip;width:min(1280px,calc(100% - 40px));margin:22px auto 0;border-radius:18px;background:var(--paper);padding:28px 34px 30px;box-shadow:0 24px 60px rgba(0,0,0,.45)}
.notes::before{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;mix-blend-mode:multiply;opacity:.55;background:var(--grain)}
.notes > *{position:relative;z-index:1}
.dn-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid var(--line)}
.dn-tag{display:inline-block;font-family:var(--f-display);font-size:12px;font-weight:700;letter-spacing:.16em;color:var(--gold);background:var(--gold-soft);border:1px solid var(--gold-line);border-radius:999px;padding:2px 11px}
.dn-head h2{margin:0;font-family:var(--f-display);font-size:21px;font-weight:700;letter-spacing:.12em;color:#4a3226}
.dn-head .dn-sub{font-family:var(--f-ui);font-size:11px;color:var(--ink-3);letter-spacing:.04em}
.dn-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px 30px}
.dn-card h3{display:flex;align-items:baseline;gap:8px;margin:0 0 5px;font-family:var(--f-display);font-size:14px;font-weight:700;letter-spacing:.1em;color:#4a3226}
.dn-card h3 span{font-family:var(--f-ui);font-size:9.5px;font-weight:600;letter-spacing:.08em;color:var(--ink-3)}
.dn-card p{margin:0;font-family:var(--f-body);font-size:13.5px;line-height:1.85;color:var(--ink-2);letter-spacing:.02em}
.dn-card code{font-family:var(--f-ui);font-size:11px;background:var(--card-2);border:1px solid var(--line);border-radius:6px;padding:1px 5px;color:var(--navy-2)}
.dn-palette{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.dn-swatch{display:inline-flex;align-items:center;gap:6px;font-family:var(--f-ui);font-weight:600;font-size:10.5px;color:var(--ink-2);border:1px solid var(--line);border-radius:999px;padding:2px 10px 2px 6px;background:var(--card);white-space:nowrap}
.dn-swatch i{width:12px;height:12px;border-radius:50%;background:var(--c);border:1px solid rgba(90,60,30,.18);flex:none}
.dn-questions{margin-top:16px;padding:12px 15px;border-radius:14px;background:var(--card-2);border:1px solid var(--line);font-family:var(--f-body);font-size:13.5px;line-height:1.8;color:var(--ink-2)}
.dn-questions strong{font-family:var(--f-display);font-weight:700;letter-spacing:.06em;color:#4a3226}
.dn-questions code{font-family:var(--f-ui);font-size:11px;background:var(--card);border:1px solid var(--line);border-radius:6px;padding:1px 5px}

/* ---------- responsive ---------- */
@media (max-width:1080px){
  .st-cell{padding:14px 16px}
  .st-val{font-size:14px}
  .st-sub{font-size:10px}
  .kpi{padding:16px 16px 14px}
  .kpi-label{font-size:11.5px;letter-spacing:.02em;white-space:nowrap}
  .kpi-foot{font-size:10px}
  .kpi-num{font-size:44px}
  .kpi--total .kpi-num{font-size:54px}
  .t3-list{gap:16px}
  .t3-list li{padding-left:16px}
  .dl-row{grid-template-columns:100px minmax(0,1fr) 96px 62px 74px;gap:10px}
  .dl-track{display:none}
  .dl-head span:nth-child(5){display:none}
}
@media (max-width:760px){
  .report,.notes,.stage-note{width:100%}
  .report{--rp:20px}
  .notes{padding:20px 16px 22px;border-radius:14px}
  .stage-note{font-size:12px}
  .kpis,.kpis--four{grid-template-columns:repeat(2,minmax(0,1fr))!important}
  .kpi--total{grid-column:1/-1}
  .kpi:nth-child(even){border-left:0}
  .kpi:nth-child(n+4){border-top:1px solid var(--line-2)}
  .kpis--four .kpi:nth-child(3){border-top:1px solid var(--line-2)}
  .t3-list{grid-template-columns:1fr;gap:16px}
  .t3-list li{padding-left:0;border-left:0;padding-top:16px;border-top:1px solid var(--line-2)}
  .t3-list li:first-child{padding-top:0;border-top:0}
  .source-grid{grid-template-columns:1fr}
  .bar{flex-wrap:wrap;gap:6px 10px;padding:9px 16px}
  .brand{font-size:17px}
  .bar-meta,.draft-tag{display:none}
  .bar-title{font-size:11.5px;letter-spacing:.04em}
  .bar-issue{font-size:11.5px;letter-spacing:.1em;padding:4px 10px}
  .bar-sub{font-size:13px;letter-spacing:.1em}
  .tools{margin-left:auto}
  .tab{padding:5px 11px;font-size:12.5px}
  .head{padding:24px 16px 18px}
  .ribbon{font-size:12px;letter-spacing:.16em;text-indent:.16em;padding:6px 16px 6px 12px}
  .head h1{font-size:clamp(22px,6.4vw,32px);letter-spacing:.06em}
  .head-meta{font-size:11.5px;letter-spacing:.08em;line-height:1.9}
  .head-meta i{margin:0 5px}
  .tagline{font-size:13.5px;line-height:1.85}
  .mast-extra{padding:14px 16px 0}
  .status{grid-template-columns:1fr}
  .st-cell + .st-cell{border-left:0;border-top:1px solid var(--line-2)}
  .st-cell:first-child{border-bottom:0}
  .ticks{gap:6px}
  .sec{margin-top:34px}
  .sec-head{flex-wrap:wrap;gap:8px 10px;margin-bottom:14px}
  .sec-icon{width:36px;height:36px}
  .sec-icon svg{width:19px;height:19px}
  .sec-titles h2{font-size:19px;letter-spacing:.14em}
  .sec-rule{display:none}
  .sec-hint{margin-left:0;width:100%;white-space:normal}
  .kpi{padding:14px 14px 12px}
  .kpi--total{padding:16px 16px 14px}
  .kpi-num{font-size:36px}
  .kpi--total .kpi-num{font-size:46px}
  .dist{padding:11px 14px;gap:10px}
  .dist-label,.dist-total{display:none}
  .dist-bar{height:20px}
  .top3{padding:14px 16px 16px}
  .t3-amt{font-size:22px}
  .group-count{margin-left:0}
  /* tables collapse to per-row cards */
  .table-wrap{border:0;border-radius:0;overflow:visible;background:transparent;box-shadow:none}
  table.mr-table{display:block;table-layout:auto}
  .mr-table thead{display:none}
  .mr-table tbody{display:block}
  .mr-table tr{display:block;border:1px solid var(--line);border-left:3px solid var(--c,#4a5f94);border-radius:13px;margin-bottom:10px;padding:11px 13px;background:var(--card);box-shadow:0 8px 18px -16px rgba(90,60,30,.4)}
  .mr-table td{display:block;border:0!important;padding:2px 0;text-align:left!important}
  .mr-table td.num{font-size:10px;margin-bottom:2px}
  .mr-table td::before{content:attr(data-label);display:inline-block;min-width:70px;margin-right:6px;font:600 9.8px/1.6 var(--f-display);letter-spacing:.04em;color:var(--ink-3)}
  .mr-table td.cell-title::before,.mr-table td.num::before{display:none}
  .mr-table .amt strong{display:inline;white-space:normal}
  .mr-table .amt em{display:inline;margin-left:4px}
  .mr-table .dates span{display:inline;margin-right:10px}
  .mr-table .source a{white-space:normal}
  .dl-row.dl-head{display:none}
  .dl-row{display:flex;flex-wrap:wrap;gap:4px 10px;padding:11px 14px}
  .dl-proj{flex:1 1 100%;order:3}
  .dl-amt{text-align:left;margin-left:auto}
  .dl-track{display:none}
  .quality-list{grid-template-columns:1fr}
  .dn-grid{grid-template-columns:1fr}
  .foot{padding:28px 16px 22px}
  .foot-card{padding:22px 18px 18px;border-radius:20px}
  .foot-inner{grid-template-columns:1fr;gap:10px}
  .foot-copy{text-align:center}
  .foot-night{font-size:20px;letter-spacing:.18em}
  .foot-art{justify-content:center}
  .foot-art svg{width:170px}
  .foot-meta{font-size:11.5px;letter-spacing:.12em;line-height:1.9}
}
@media print{
  body{background:#fff;padding:0}
  .notes,.stage-note{display:none!important}
  .report{width:auto;margin:0;border-radius:0;box-shadow:none;display:block!important}
  .report[data-view]{display:block!important}
  .bar{position:static;backdrop-filter:none}
  .rv,.t3-bar i,.tick i{animation:none!important}
  *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  @page{size:A4 landscape;margin:10mm}
}
`;
