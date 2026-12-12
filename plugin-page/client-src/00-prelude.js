window.__ModuleLoader__.load({ id: '@alpar/dsh-dti-intel-page', factory: require => {
  var module = { exports: {} };
  var exports = module.exports;
  Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

  const React = require('react');
  const h = React.createElement;
  // Host primitives first: modal, switch and the common icons come from the
  // same package the reference plugin uses, so the look and keyboard behaviour
  // stay host-native instead of being rebuilt here.
  const {
    IconChevronDownOutlineRegular, IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular,
    IconClockOutlineRegular, IconSearchOutlineRegular,
    Button, Menu, Modal, SegmentedControl, Switch, Tag,
  } = require('@deepseek-ai/dsh-client-ui-primitives');
