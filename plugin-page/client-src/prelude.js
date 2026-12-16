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
