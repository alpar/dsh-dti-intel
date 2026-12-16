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
