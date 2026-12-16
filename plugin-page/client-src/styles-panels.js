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
       viewport width is not the content width — a 1040px window leaves a 992px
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
    .dti-stat-btn:focus-visible, .dti-filter:focus-visible, .dti-menu-btn:focus-visible, .dti-menu-item:focus-visible, .dti-heat-cell:focus-visible {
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
