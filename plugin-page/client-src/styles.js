  /**
   * The page stylesheet, assembled from three complete blocks.
   *
   * Each block is a standalone template string, so the split follows what the
   * rules do — tokens, components, panels — instead of cutting one string in
   * half to fit a line count. `format.js` still reads one `CSS` value.
   */
  const CSS = CSS_TOKENS + CSS_COMPONENTS + CSS_PANELS;
