window.__ModuleLoader__.load({id: '@alpar/dsh-dti-intel', factory: require => {
  var module = { exports: {} };
  var exports = module.exports;
  Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
  const React = require('react');
  const h = React.createElement;
  const {
    SettingsForm, SettingsFormModel, SegmentedControl, Switch,
  } = require('@deepseek-ai/dsh-client-ui-primitives');
  // The host's own secret control: same frame, badge, hint spacing and 8px rhythm
  // as every other plugin settings page, so this tab cannot drift from the host.
  const { Button, SettingsSecretField } = require('@deepseek-ai/dsh-client-ui-primitives');
  const ENTRY_ID = 'dti-config';
  const BUNDLE_NAME = '@alpar/dsh-dti-intel';
  const LOCALE_NS = 'settings.dti';
  // The Feishu IM plugin that actually delivers pushes via its app mode.
  const FEISHU_IM_PACKAGE = 'dsh-plugin-feishu-im';
  const FEISHU_IM_REPO = 'https://github.com/drliuhuan/dsh-plugin-feishu-im#readme';
  // Everything the runtime leans on at task time: push, cost metering and web
  // search. Each entry carries its own docs link so a missing plugin points at
  // that plugin's page, never at another plugin's.
  const DEPENDENCIES = [
    { pkg: FEISHU_IM_PACKAGE, repo: FEISHU_IM_REPO },
    { pkg: 'dsh-cost-meter', repo: 'https://github.com/Han-1413141/dsh-cost-meter#readme' },
    { pkg: 'dsh-free-search', repo: 'https://github.com/DDDMUC/dsh-free-search#readme' },
  ];
  const DEPENDENCY_PACKAGES = DEPENDENCIES.map(entry => entry.pkg);

  const DEFAULTS = {
    pushEnabled: true, feishuHomeChatId: '', defaultWorkspace: '',
    runTimeoutMinutes: 60, idleTimeoutMinutes: 5, maxSteps: 300, maxToolCalls: 1200, inAppNotify: true,
  };

  // The client bundle cannot import lib/automation/i18n.js (fixed factory), so
  // the lookup lives here too. test/i18n.test.mjs asserts both copies agree.
  const LOCALE_TABLES = {"zh":{"meta":{"locale":"zh","name":"简体中文","title":"DTi 新闻情报站","description":"通用情报站：多角色编排，产出日报与周期性研究报告。","detail":"plugin-page/README.zh.md"},"card":{"title":"DTi 新闻情报站","unavailable":"dti-config 配置命名空间不可用","saving":"保存中…","saved":"配置已保存","saveFailed":"保存失败：{message}","readOnly":"当前为只读模式，无法修改配置","discard":"放弃修改","pluginUnavailable":"该插件当前未加载，暂时无法配置。","readOnlyNote":"本部署的设置为只读。","saveFailedRetry":"没有保存成功，请再试一次。","heading":"DTi 配置","headingHint":"推送、单次运行上限与依赖检测集中在这里。","tabsLabel":"配置分区","tabPush":"推送","componentsTitle":"包含的组件","componentsHint":"组件清单由 DSH 绘制，显示在下方。"},"fields":{"pushEnabled":{"label":"启用推送","hint":"总开关；关闭后所有任务都不推送飞书"},"feishuHomeChatId":{"label":"飞书群 ID","hint":"oc_ 开头的 chat_id；留空用 feishu-im 插件默认群"}},"tools":{"templateList":"列出插件内置的自动化模板。","templatePreview":"用给定变量渲染一个模板，返回最终任务提示词。","taskCreate":"基于模板创建定时任务，写入本地任务表并由 DTI 调度器执行。","taskList":"列出本地任务表中的定时任务；休眠的模板不会出现在列表里。","secretStatus":"查询飞书 App Secret 是否已配置，只返回配置状态、可写性和掩码。","secretSet":"只写方式写入飞书 App Secret，绝不返回明文。","secretClear":"删除已存储的飞书 App Secret。"},"errors":{"unknownTemplate":"未知模板：{id}","unresolvedVars":"模板变量未解析：{vars}","invalidSecret":"密钥格式非法：长度需 8–256 且不含空白字符","emptyRef":"凭据引用名为空","missingTemplateMeta":"模板 {file} 缺少 id/title/cadence/agentPreset","unsupportedCadence":"不支持的调度周期：{cadence}","upstreamFailed":"{label} 调用失败：{message}"},"params":{"templateId":"模板 id，取自 dti_template_list。","date":"运行日期 YYYY-MM-DD。","runId":"运行 id。","week":"ISO 周标签。","month":"月份 YYYY-MM。","pipelineRoot":"流水线根目录覆盖值。","firstDate":"首次运行日期 YYYY-MM-DD。","firstRunId":"首次运行的运行 id。","cwd":"创建会话使用的工作目录。","active":"true 只看启用任务；false 只看停用任务。","ref":"凭据引用名，默认 FEISHU_APP_SECRET。","secretValue":"明文密钥，写入一次且永不回显。"},"logs":{"taskCreated":"已创建定时任务","taskListed":"已列出定时任务","templateRendered":"已渲染模板","secretWritten":"密钥已写入","secretCleared":"密钥已清除","toolFailed":"工具执行失败"}},"en":{"meta":{"locale":"en","name":"English","title":"DTi Intelligence","description":"A general intelligence station: multi-role orchestration for daily and periodic research reports.","detail":"plugin-page/README.en.md"},"card":{"title":"DTi Intelligence","unavailable":"dti-config namespace is unavailable","saving":"Saving…","saved":"Settings saved","saveFailed":"Save failed: {message}","readOnly":"Read-only mode; settings cannot be changed","discard":"Discard changes","pluginUnavailable":"This plugin is not loaded, so it cannot be configured yet.","readOnlyNote":"Settings are read-only in this deployment.","saveFailedRetry":"The save did not go through; please try again.","heading":"DTi Settings","headingHint":"Push, per-run limits and dependency checks live here.","tabsLabel":"Settings sections","tabPush":"Push","componentsTitle":"Components","componentsHint":"The component list is drawn by DSH and appears below."},"fields":{"pushEnabled":{"label":"Enable push","hint":"Master switch; when off, no task pushes to Feishu"},"feishuHomeChatId":{"label":"Feishu chat ID","hint":"chat_id starting with oc_; blank uses the feishu-im default chat"}},"tools":{"templateList":"List the automation templates bundled with this plugin.","templatePreview":"Render one bundled automation template with variables and return the exact task prompt.","taskCreate":"Create a scheduled automation task from a bundled template, stored in the local task table and run by the DTI scheduler.","taskList":"List tasks in the local task table; hibernated templates do not appear.","secretStatus":"Report whether the Feishu app secret is configured; returns only configured, writable and a mask.","secretSet":"Write-only setter for the Feishu app secret. Never returns the plaintext; only a fixed mask.","secretClear":"Remove the stored Feishu app secret. Returns only configured=false."},"errors":{"unknownTemplate":"unknown template: {id}","unresolvedVars":"unresolved template variables: {vars}","invalidSecret":"invalid secret: length must be 8-256 and contain no whitespace","emptyRef":"credential reference name is empty","missingTemplateMeta":"template {file} is missing id/title/cadence/agentPreset","unsupportedCadence":"unsupported cadence: {cadence}","upstreamFailed":"{label} failed: {message}"},"params":{"templateId":"Template id from dti_template_list.","date":"Run date YYYY-MM-DD.","runId":"Run id.","week":"ISO week label.","month":"Month label YYYY-MM.","pipelineRoot":"Pipeline root override.","firstDate":"First run date YYYY-MM-DD.","firstRunId":"Run id for the first occurrence.","cwd":"Workspace directory for created sessions.","active":"Only active tasks when true; only inactive when false.","ref":"Credential reference name; defaults to FEISHU_APP_SECRET.","secretValue":"Plaintext secret; written once and never returned."},"logs":{"taskCreated":"scheduled task created","taskListed":"scheduled tasks listed","templateRendered":"template rendered","secretWritten":"secret written","secretCleared":"secret cleared","toolFailed":"tool failed"}}};

  // Connection tab copy lives apart from the schema-driven field labels: these
  // strings describe the plugin-detection workflow, not a config field.
  const CONNECT_COPY = {
    zh: {
      tabGeneral: '通用',
      tabEnv: '环境检测',
      tabCredentials: '凭据',
      autoSaveHint: '修改后自动保存',
      limitsTitle: '单次运行上限',
      runTimeoutMin: '最长运行时间（分钟）',
      idleTimeoutMin: '空闲超时（分钟）',
      maxStepsLabel: '最大步骤',
      maxToolCallsLabel: '最大工具调用',
      notifyTitle: '通知',
      notifyInAppLabel: '写入应用内通知',
      notifyInAppHint: '运行结束、失败或超时后，在应用内通知里留一条记录。',
      pushSectionTitle: '推送',
      defaultWorkspaceLabel: '默认工作区',
      defaultWorkspaceHint: '任务模板创建任务时使用；留空则跟随默认工作区。',
      workspaceFollowDefault: '跟随默认工作区',
      chatIdLabel: '飞书群 ID', chatIdHint: '飞书推送发送到的群，oc_ 开头。留空则用 feishu-im 插件默认绑定的群。',
      envTitle: '环境依赖检测', envHint: '以下插件分别负责推送、费用计量与联网检索；缺失时对应功能会降级或失败。',
      pluginInstallDocs: '查看安装说明', pluginRecheck: '重新检测', pluginChecking: '检测中…',
      depDetected: '已检测到', depMissing: '未检测到',
      recheckAllOk: '依赖检测完成，所需插件均已就绪',
      recheckMissingList: '未检测到：{list}',
      recheckFailed: '检测失败：{message}',
      credTitle: '数据源凭据',
      credHint: '密钥经 DSH 凭据库加密存储，只写入不回显；采集脚本按引用名读取，不经环境变量或命令行。',
      credConfigured: '已配置',
      credMissing: '未配置',
      credSave: '保存',
      credClear: '清除',
      credSaved: '凭据已写入',
      credCleared: '凭据已清除',
      credFailed: '保存失败：{message}',
      credPlaceholder: '粘贴 token，保存后不再显示',
      credEmpty: '未填写',
      credNoService: '当前宿未提供凭据服务，无法保存',
      credLoading: '读取凭据状态…',
      credLabel: 'GitHub 访问令牌',
      credGitHubHint: '读取 GitHub release 对象的一手来源；配置后配额从 60 次/小时升到 5000 次/小时。',
      credPlaceholderHint: '在此粘贴 token',
      credDocs: '查看创建说明',
    },
    en: {
      tabGeneral: 'General',
      tabEnv: 'Environment check',
      tabCredentials: 'Credentials',
      autoSaveHint: 'Changes save automatically',
      limitsTitle: 'Per-run limits',
      runTimeoutMin: 'Max run time (minutes)',
      idleTimeoutMin: 'Idle timeout (minutes)',
      maxStepsLabel: 'Max steps',
      maxToolCallsLabel: 'Max tool calls',
      notifyTitle: 'Notifications',
      notifyInAppLabel: 'Write in-app notifications',
      notifyInAppHint: 'After a run ends, fails or times out, leave a record in the in-app notice center.',
      pushSectionTitle: 'Push',
      defaultWorkspaceLabel: 'Default workspace',
      defaultWorkspaceHint: 'Used when a task is created from a template; blank follows the default workspace.',
      workspaceFollowDefault: 'Follow the default workspace',
      chatIdLabel: 'Feishu chat ID', chatIdHint: 'The chat that receives Feishu pushes, starting with oc_. Leave blank to use the feishu-im plugin default chat.',
      envTitle: 'Dependency check', envHint: 'These plugins power push, cost metering and web search; when one is missing its feature degrades or fails.',
      pluginInstallDocs: 'Installation guide', pluginRecheck: 'Recheck', pluginChecking: 'Checking…',
      depDetected: 'Detected', depMissing: 'Not detected',
      recheckAllOk: 'Dependency check passed: all required plugins are present',
      recheckMissingList: 'Not detected: {list}',
      recheckFailed: 'Check failed: {message}',
      credTitle: 'Data source credentials',
      credHint: 'Secrets live in the encrypted DSH credential store. They are written once and never echoed; collectors resolve them by reference, not through environment variables or the command line.',
      credConfigured: 'Configured',
      credMissing: 'Not configured',
      credSave: 'Save',
      credClear: 'Clear',
      credSaved: 'Credential saved',
      credCleared: 'Credential cleared',
      credFailed: 'Save failed: {message}',
      credPlaceholder: 'Paste the token; it is hidden after saving',
      credEmpty: 'Not set',
      credNoService: 'This host exposes no credential service, so it cannot be saved',
      credLoading: 'Reading credential status…',
      credLabel: 'GitHub access token',
      credGitHubHint: 'Reads GitHub release objects first-hand; raises the quota from 60 to 5000 requests per hour.',
      credPlaceholderHint: 'Paste the token here',
      credDocs: 'How to create one',
    },
  };
  function ct(key, vars) {
    const table = CONNECT_COPY[currentLocale] || CONNECT_COPY.zh;
    let text = table[key];
    if (typeof text !== 'string') text = CONNECT_COPY.zh[key];
    if (typeof text !== 'string') return key;
    if (!vars) return text;
    return text.replace(/\{(\w+)\}/g, (whole, name) => (vars[name] === undefined || vars[name] === null ? whole : String(vars[name])));
  }
  const PAGE_ROUTE = '/dti-page';
  let currentLocale = 'zh';
  function digLocale(table, path) {
    let node = table;
    for (const part of String(path).split('.')) {
      if (node == null || typeof node !== 'object') return undefined;
      node = node[part];
    }
    return node;
  }
  function t(key, vars) {
    let text = digLocale(LOCALE_TABLES[currentLocale] || LOCALE_TABLES.zh, key);
    if (typeof text !== 'string') text = digLocale(LOCALE_TABLES.zh, key);
    if (typeof text !== 'string') return key;
    if (!vars) return text;
    return text.replace(/\{(\w+)\}/g, (whole, name) => (vars[name] === undefined || vars[name] === null ? whole : String(vars[name])));
  }

  const TABS_ID = 'dti-config-tabs';
  const STYLE_ID = 'dti-config-style';

  const CSS = `
    .dti-config-card { display: flex; flex-direction: column; gap: 12px; }
    .dti-config-head { display: flex; flex-direction: column; gap: 4px; }
    .dti-config-title { color: var(--dsw-alias-label-primary); font-size: 14px; font-weight: 600; line-height: 22px; }
    .dti-config-sub { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
    .dti-config-panel { display: flex; flex-direction: column; gap: 12px; }
    /* hidden must beat the flex display above, or both tab panels stay visible. */
    .dti-config-panel[hidden] { display: none; }
    /* The host's component rows are the "components" tab: hidden on any other
       tab, and left to the host (drawn below the card) while that tab is active. */
    [data-plugin-detail]:has(.dti-config-card:not([data-dti-config-tab="components"])) section[data-plugin-rows] { display: none; }
    .dti-config-panel[data-dti-config-panel="components"] { margin-bottom: -20px; }
    .dti-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
    .dti-field { display: flex; flex-direction: column; gap: 4px; }
    .dti-field-label { color: var(--dsw-alias-label-primary); font-size: 12.5px; line-height: 20px; }
    .dti-field-hint { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 11.5px; line-height: 17px; }
    .dti-input { height: 30px; padding: 0 8px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 6px;
      background: var(--dsw-alias-bg-body); color: var(--dsw-alias-label-primary); font-size: 12.5px; outline: none; }
    .dti-input:focus { border-color: var(--dsw-alias-border-focus); }
    .dti-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; }
    .dti-switch-row { display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 10px 0; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
    .dti-switch-text { display: flex; flex-direction: column; gap: 2px; }
    .dti-btn { display: inline-flex; align-items: center; justify-content: center; height: 28px; padding: 0 10px;
      border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 6px; background: var(--dsw-alias-bg-module-platform);
      color: var(--dsw-alias-label-primary); font-size: 12px; text-decoration: none; cursor: pointer; }
    .dti-btn:disabled { opacity: 0.5; cursor: default; }
    .dti-message { font-size: 12px; line-height: 18px; }
    .dti-message[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }
    .dti-message[data-tone="ok"] { color: var(--dsw-alias-state-success-primary); }
    .dti-conn-card { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px;
      border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-module-platform); }
    .dti-conn-head { display: flex; align-items: center; gap: 8px; }
    .dti-conn-title { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 500; line-height: 20px; }
    .dti-dot { width: 8px; height: 8px; flex: none; border-radius: 50%; background: var(--dsw-alias-label-tertiary); }
    .dti-dot[data-on="true"] { background: var(--dsw-alias-state-success-primary); }
    .dti-conn-badge { display: inline-flex; align-items: center; height: 20px; padding: 0 8px; margin-left: auto;
      border-radius: 999px; background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-secondary);
      font-size: 11px; line-height: 16px; }
    .dti-conn-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .dti-block { display: flex; flex-direction: column; gap: 8px; }
    .dti-block + .dti-block { padding-top: 14px; border-top: 0.5px solid var(--dsw-alias-border-l2); }
    .dti-section-head { margin: 0; color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 600; line-height: 20px; }
    .dti-dep-list { display: flex; flex-direction: column; gap: 6px; }
    .dti-dep-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .dti-dep-name { color: var(--dsw-alias-label-primary); font-size: 12.5px; line-height: 18px;
      font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace); }
    .dti-dep-badge { display: inline-flex; align-items: center; height: 20px; padding: 0 8px; margin-left: auto;
      border-radius: 999px; background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-secondary);
      font-size: 11px; line-height: 16px; }
    .dti-dep-badge[data-on="true"] { color: var(--dsw-alias-state-success-primary); }
    .dti-dep-badge[data-on="false"] { color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warning-primary)); }
    .dti-dep-docs { flex: none; margin-left: 8px; color: var(--dsw-alias-state-business-primary);
      font-size: 11.5px; line-height: 17px; text-decoration: none; white-space: nowrap; }
    .dti-dep-docs:hover { text-decoration: underline; }
    /* Credential rows sit on the page's shared block rhythm (gap 8, no card):
       a card of its own read as a second, foreign UI next to the other tabs. */
    .dti-cred-row { display: flex; flex-direction: column; gap: 8px; }
    /* The host secret field labels at 13px/500; every other row on this page
       labels at 12.5px/400, so align it inside the row only — never globally. */
    .dti-cred-row label { font-size: 12.5px; font-weight: 400; color: var(--dsw-alias-label-primary); }
    .dti-cred-row p { font-size: 11.5px; line-height: 17px; color: var(--dsw-alias-label-tertiary); }

  `;

  function ensureStyle() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.dataset.dtiConfig = 'true';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function field(label, control, hint, htmlFor) {
    return h('div', { className: 'dti-field' },
      htmlFor
        ? h('label', { className: 'dti-field-label', htmlFor }, label)
        : h('div', { className: 'dti-field-label' }, label),
      control,
      hint ? h('p', { className: 'dti-field-hint' }, hint) : null
    );
  }

  function switchRow(label, hint, checked, disabled, onChange) {
    return h('div', { className: 'dti-switch-row' },
      h('div', { className: 'dti-switch-text' },
        h('div', { className: 'dti-field-label' }, label),
        hint ? h('p', { className: 'dti-field-hint' }, hint) : null),
      h(Switch, { label, checked, disabled, onChange })
    );
  }

  function textInput(id, value, onStage, onCommit, disabled, extra) {
    return h('input', {
      id, className: 'dti-input', type: 'text', defaultValue: value, disabled,
      onChange: event => onStage(event.target.value),
      onBlur: event => onCommit(event.target.value, event.target),
      ...(extra || {}),
    });
  }

  function validatePreference(key, raw) {
    return { ok: true, value: String(raw) };
  }

  const NUMERIC_LIMIT_KEYS = ['runTimeoutMinutes', 'idleTimeoutMinutes', 'maxSteps', 'maxToolCalls'];
  function coercePreference(key, raw) {
    if (key === 'pushEnabled' || key === 'inAppNotify') return raw === true || raw === 'true';
    if (NUMERIC_LIMIT_KEYS.includes(key)) {
      const value = Number(raw);
      return Number.isFinite(value) ? Math.trunc(value) : 0;
    }
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return String(raw ?? '');
  }

  function DtiCard(props) {
    ensureStyle();
    const state = props.useDtiCard(snapshot => snapshot);
    const cfg = state.config || DEFAULTS;
    const [message, setMessage] = React.useState({ text: '', tone: 'plain' });
    // The dependency check owns its own result line: it belongs inside the
    // Environment-check card, not at the card's bottom with the save hints.
    const [envMessage, setEnvMessage] = React.useState({ text: '', tone: 'plain' });
    const [tab, setTab] = React.useState('general');
    const [pluginState, setPluginState] = React.useState({ status: 'loading', installed: {} });
    const [pushOn, setPushOn] = React.useState(cfg.pushEnabled !== false);
    const [chatId, setChatId] = React.useState(cfg.feishuHomeChatId || '');
    const [defaultWorkspace, setDefaultWorkspace] = React.useState(cfg.defaultWorkspace || '');
    const [limits, setLimits] = React.useState({
      runTimeoutMinutes: cfg.runTimeoutMinutes ?? 60,
      idleTimeoutMinutes: cfg.idleTimeoutMinutes ?? 5,
      maxSteps: cfg.maxSteps ?? 300,
      maxToolCalls: cfg.maxToolCalls ?? 1200,
    });
    const [inAppNotify, setInAppNotify] = React.useState(cfg.inAppNotify !== false);
    const [rowCount, setRowCount] = React.useState(null);
    const [workspaces, setWorkspaces] = React.useState([]);
    // Credential tab state. Rows come from the page routes (status + mask only);
    // the input holds a value until it is saved and is never filled by a read.
    const [credRows, setCredRows] = React.useState([]);
    const [credDraft, setCredDraft] = React.useState({});
    const [credMsg, setCredMsg] = React.useState({ text: '', tone: 'plain' });
    const saveTimers = React.useRef({});
    // Patches still waiting on their debounce. They live outside the timer
    // closure so leaving the panel can flush them instead of dropping the edit.
    const pendingPatches = React.useRef({});
    // persist lives below the early return, so the flush path reaches it through
    // a ref. Hooks must stay above that return or their count changes per render.
    const persistRef = React.useRef(null);
    const flushKey = key => {
      const entry = pendingPatches.current[key];
      if (!entry) return;
      if (saveTimers.current[key]) { clearTimeout(saveTimers.current[key]); saveTimers.current[key] = null; }
      delete pendingPatches.current[key];
      const run = persistRef.current;
      if (typeof run === 'function') void run(key, entry.patch, entry.rollback);
    };
    const flushAll = () => { Object.keys(pendingPatches.current).forEach(flushKey); };
    // Closing the settings panel or hiding the tab must persist whatever is
    // still inside a debounce window; clearing the timers alone dropped it.
    React.useEffect(() => () => { flushAll(); }, []);
    React.useEffect(() => {
      if (typeof document === 'undefined') return undefined;
      const onHide = () => { if (document.visibilityState === 'hidden') flushAll(); };
      document.addEventListener('visibilitychange', onHide);
      return () => document.removeEventListener('visibilitychange', onHide);
    }, []);

    const checkPlugin = async () => {
      setPluginState(current => ({ ...current, status: 'loading' }));
      try {
        const result = await props.checkPlugin();
        setPluginState({ status: 'ready', installed: result && typeof result === 'object' ? result : {} });
      } catch {
        setPluginState({ status: 'ready', installed: {} });
      }
    };
    React.useEffect(() => { void checkPlugin(); }, [props.checkPlugin]);
    React.useEffect(() => { setPushOn(cfg.pushEnabled !== false); }, [cfg.pushEnabled]);
    React.useEffect(() => { setChatId(cfg.feishuHomeChatId || ''); }, [cfg.feishuHomeChatId]);
    React.useEffect(() => { setDefaultWorkspace(cfg.defaultWorkspace || ''); }, [cfg.defaultWorkspace]);
    React.useEffect(() => {
      setLimits({
        runTimeoutMinutes: cfg.runTimeoutMinutes ?? 60,
        idleTimeoutMinutes: cfg.idleTimeoutMinutes ?? 5,
        maxSteps: cfg.maxSteps ?? 300,
        maxToolCalls: cfg.maxToolCalls ?? 1200,
      });
    }, [cfg.runTimeoutMinutes, cfg.idleTimeoutMinutes, cfg.maxSteps, cfg.maxToolCalls]);
    React.useEffect(() => { setInAppNotify(cfg.inAppNotify !== false); }, [cfg.inAppNotify]);
    React.useEffect(() => {
      let alive = true;
      void (async () => {
        try {
          const res = await fetch(PAGE_ROUTE + '/workspaces', { headers: { accept: 'application/json' } });
          const body = await res.json().catch(() => ({}));
          if (alive) setWorkspaces(Array.isArray(body.workspaces) ? body.workspaces : []);
        } catch { if (alive) setWorkspaces([]); }
      })();
      return () => { alive = false; };
    }, []);
    React.useEffect(() => { let alive = true; void (async () => { try { const count = await props.bundleRowCount(); if (alive) setRowCount(typeof count === 'number' ? count : null); } catch { if (alive) setRowCount(null); } })(); return () => { alive = false; }; }, [props.bundleRowCount]);

    if (props.view === 'summary') return t('card.title');

    const unavailable = state.available === false;
    const readOnly = state.configWritable === false;
    const disabled = readOnly || unavailable;

    // One auto-save path for every field: edits persist without a Save button.
    const persist = async (key, patch, rollback) => {
      delete pendingPatches.current[key];
      try {
        await props.saveConfig(patch);
        setMessage({ text: t('card.saved'), tone: 'plain' });
      } catch (error) {
        if (rollback) rollback();
        setMessage({ text: t('card.saveFailed', { message: String((error && error.message) || error) }), tone: 'error' });
      }
    };
    persistRef.current = persist;
    const scheduleSave = (key, patch, delay, rollback) => {
      if (disabled) return;
      setMessage({ text: '', tone: 'plain' });
      pendingPatches.current[key] = { patch, rollback };
      if (saveTimers.current[key]) clearTimeout(saveTimers.current[key]);
      saveTimers.current[key] = setTimeout(() => { void persist(key, patch, rollback); }, delay);
    };
    const onTogglePush = value => {
      if (disabled) return;
      setPushOn(value);
      scheduleSave('push', { pushEnabled: value }, 1200, () => setPushOn(!value));
    };
    const onChatIdChange = value => {
      setChatId(value);
      scheduleSave('chat', { feishuHomeChatId: value }, 800);
    };
    const onWorkspaceChange = value => {
      setDefaultWorkspace(value);
      scheduleSave('workspace', { defaultWorkspace: value }, 0);
    };
    const onLimitChange = (key, raw) => {
      const value = Number(raw);
      const next = Number.isFinite(value) ? Math.trunc(value) : 0;
      setLimits(current => ({ ...current, [key]: next }));
      scheduleSave('limit-' + key, { [key]: next }, 800);
    };
    const onNotifyToggle = value => {
      setInAppNotify(value);
      scheduleSave('notify', { inAppNotify: value }, 300);
    };
    const onRecheck = async () => {
      setEnvMessage({ text: '', tone: 'plain' });
      setPluginState(current => ({ ...current, status: 'loading' }));
      try {
        const result = await props.checkPlugin();
        const installed = result && typeof result === 'object' ? result : {};
        setPluginState({ status: 'ready', installed });
        const missing = DEPENDENCIES.filter(entry => installed[entry.pkg] !== true).map(entry => entry.pkg);
        if (missing.length === 0) {
          setEnvMessage({ text: ct('recheckAllOk'), tone: 'ok' });
        } else {
          const sep = currentLocale === 'zh' ? '、' : ', ';
          setEnvMessage({ text: ct('recheckMissingList', { list: missing.join(sep) }), tone: 'error' });
        }
      } catch (error) {
        setPluginState({ status: 'ready', installed: {} });
        setEnvMessage({ text: ct('recheckFailed', { message: String((error && error.message) || error) }), tone: 'error' });
      }
    };
    const limitField = (key, label) => h('label', { className: 'dti-field' },
      h('span', { className: 'dti-field-label' }, label),
      h('input', {
        className: 'dti-input', type: 'number', value: limits[key], disabled,
        onChange: event => onLimitChange(key, event.target.value),
      }));
    const reloadRowCount = async () => {
      try { const count = await props.bundleRowCount(); setRowCount(typeof count === 'number' ? count : null); } catch { /* retry on next switch */ }
    };
    // Credential reads and writes go through the page host, which owns the
    // encrypted store. A read returns status and a mask, never the value, so
    // the input stays empty and the operator can only write or clear.
    const loadCredentials = async () => {
      try {
        const res = await fetch(PAGE_ROUTE + '/credentials', { headers: { accept: 'application/json' } });
        const body = await res.json().catch(() => ({}));
        setCredRows(Array.isArray(body.rows) ? body.rows : []);
      } catch {
        setCredRows([]);
        setCredMsg({ text: ct('credNoService'), tone: 'error' });
      }
    };
    const saveCredential = async ref => {
      const value = String(credDraft[ref] || '').trim();
      if (value.length === 0) {
        setCredMsg({ text: ct('credEmpty'), tone: 'error' });
        return;
      }
      setCredMsg({ text: '', tone: 'plain' });
      try {
        const res = await fetch(PAGE_ROUTE + '/credentials/set', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ref, value }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok || body.ok !== true) throw new Error(body.reason || body.error || String(res.status));
        setCredDraft(current => ({ ...current, [ref]: '' }));
        setCredRows(current => current.map(row => (row.ref === ref ? body.row : row)));
        setCredMsg({ text: ct('credSaved'), tone: 'ok' });
      } catch (error) {
        setCredMsg({ text: ct('credFailed', { message: String((error && error.message) || error) }), tone: 'error' });
      }
    };
    const clearCredential = async ref => {
      setCredMsg({ text: '', tone: 'plain' });
      try {
        const res = await fetch(PAGE_ROUTE + '/credentials/clear', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ref }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok || body.ok !== true) throw new Error(body.reason || body.error || String(res.status));
        setCredRows(current => current.map(row => (row.ref === ref ? body.row : row)));
        setCredMsg({ text: ct('credCleared'), tone: 'ok' });
      } catch (error) {
        setCredMsg({ text: ct('credFailed', { message: String((error && error.message) || error) }), tone: 'error' });
      }
    };

    // One credential row on the same block rhythm as every other settings row:
    // the host secret field carries its own label, badge and hint, and the action
    // sits under it. No card of its own — a card here read as a second UI.
    const credentialRow = entry => h('div', { className: 'dti-cred-row', key: entry.ref },
      h(SettingsSecretField, {
        id: 'dti-cred-' + entry.ref,
        label: entry.ref === 'GITHUB_TOKEN' ? ct('credLabel') : (entry.label || entry.ref),
        hint: entry.ref === 'GITHUB_TOKEN' ? ct('credGitHubHint') : entry.purpose,
        text: credDraft[entry.ref] || '',
        configured: entry.configured === true,
        stateLabel: entry.configured ? ct('credConfigured') : ct('credMissing'),
        disabled: disabled || entry.writable === false,
        onEdit: value => setCredDraft(current => ({ ...current, [entry.ref]: value })),
      }),
      h('div', { className: 'dti-cred-actions' },
        h('button', {
          className: 'dti-btn', type: 'button',
          disabled: disabled || entry.writable === false,
          onClick: () => void saveCredential(entry.ref),
        }, ct('credSave')),
        entry.configured
          ? h('button', {
              className: 'dti-btn', type: 'button',
              disabled: disabled || entry.writable === false,
              onClick: () => void clearCredential(entry.ref),
            }, ct('credClear'))
          : null));

    const withCount = (label, count) => Number.isInteger(count) ? label + ' ' + count : label;
    const tabOptions = [
      { value: 'general', label: ct('tabGeneral') },
      { value: 'env', label: ct('tabEnv') },
      { value: 'credentials', label: ct('tabCredentials') },
      { value: 'components', label: withCount(t('card.componentsTitle'), rowCount) },
    ];
    const panel = (value, children) => h('section', {
      id: TABS_ID + '-' + value + '-panel',
      role: 'tabpanel',
      'aria-labelledby': TABS_ID + '-' + value,
      className: 'dti-config-panel',
      'data-dti-config-panel': value,
      hidden: tab !== value,
    }, ...children);

    return h('div', { className: 'dti-config-card', 'data-dti-config-tab': tab },
      h('div', { className: 'dti-config-head' },
        h('div', { className: 'dti-config-title' }, t('card.heading')),
        h('div', { className: 'dti-config-sub' }, t('card.headingHint'))),
      h(SegmentedControl, {
        id: TABS_ID,
        value: tab,
        options: tabOptions,
        label: t('card.tabsLabel'),
        disabled: false,
        onChange: next => {
          setTab(next);
          if (next === 'components') void reloadRowCount();
          // The credential rows are status-only reads; refresh them on entry so
          // the page never shows a stale "configured" after another window saved.
          if (next === 'credentials') void loadCredentials();
        },
      }),

      panel('credentials', [
        h('div', { className: 'dti-block' },
          h('div', { className: 'dti-section-head' }, ct('credTitle')),
          h('p', { className: 'dti-field-hint' }, ct('credHint')),
          credRows.length === 0
            ? h('p', { className: 'dti-field-hint' }, ct('credLoading'))
            : credRows.map(credentialRow),
          credMsg.text
            ? h('div', { className: 'dti-message', 'data-tone': credMsg.tone }, credMsg.text)
            : null),
      ]),
      panel('env', [
        h('div', { className: 'dti-conn-card' },
          h('div', { className: 'dti-conn-head' },
            h('span', { className: 'dti-conn-title' }, ct('envTitle'))),
          h('p', { className: 'dti-field-hint' }, ct('envHint')),
          h('div', { className: 'dti-dep-list' },
            DEPENDENCIES.map(entry => {
              const pkg = entry.pkg;
              const ready = pluginState.installed && pluginState.installed[pkg] === true;
              const settled = pluginState.status !== 'loading';
              return h('div', { className: 'dti-dep-row', key: pkg },
                h('span', { className: 'dti-dot', 'data-on': ready ? 'true' : 'false' }),
                h('span', { className: 'dti-dep-name' }, pkg),
                // A missing plugin offers its own install guide; a present one
                // has nothing to install, so the link stays out of the row.
                settled && !ready
                  ? h('a', {
                      className: 'dti-dep-docs',
                      href: entry.repo,
                      target: '_blank',
                      rel: 'noopener noreferrer',
                      title: ct('pluginInstallDocs'),
                    }, ct('pluginInstallDocs'))
                  : null,
                h('span', { className: 'dti-dep-badge', 'data-on': ready ? 'true' : 'false' },
                  !settled ? ct('pluginChecking')
                    : (ready ? ct('depDetected') : ct('depMissing'))));
            })),
          envMessage.text
            ? h('div', { className: 'dti-message', 'data-tone': envMessage.tone }, envMessage.text)
            : null,
          h('div', { className: 'dti-conn-actions' },
            h('button', { className: 'dti-btn', type: 'button', disabled: pluginState.status === 'loading', onClick: onRecheck }, ct('pluginRecheck')))),
      ]),
      panel('general', [
        h('div', { className: 'dti-block' },
          h('div', { className: 'dti-section-head' }, ct('defaultWorkspaceLabel')),
          h('select', {
            className: 'dti-input', value: defaultWorkspace, disabled,
            'aria-label': ct('defaultWorkspaceLabel'),
            onChange: event => onWorkspaceChange(event.target.value),
          },
            h('option', { value: '' }, ct('workspaceFollowDefault')),
            workspaces.map(row => h('option', { key: String(row.id), value: String(row.id) },
              row.title || row.path || String(row.id)))),
          h('p', { className: 'dti-field-hint' }, ct('defaultWorkspaceHint'))),
        h('div', { className: 'dti-block' },
          h('div', { className: 'dti-section-head' }, ct('limitsTitle')),
          h('div', { className: 'dti-grid' },
            limitField('runTimeoutMinutes', ct('runTimeoutMin')),
            limitField('idleTimeoutMinutes', ct('idleTimeoutMin')),
            limitField('maxSteps', ct('maxStepsLabel')),
            limitField('maxToolCalls', ct('maxToolCallsLabel')))),
        h('div', { className: 'dti-block' },
          h('div', { className: 'dti-section-head' }, ct('notifyTitle')),
          switchRow(ct('notifyInAppLabel'), ct('notifyInAppHint'), inAppNotify, disabled, onNotifyToggle)),
        h('div', { className: 'dti-block' },
          h('div', { className: 'dti-section-head' }, ct('pushSectionTitle')),
          switchRow(t('fields.pushEnabled.label'), t('fields.pushEnabled.hint'), pushOn, disabled, onTogglePush),
          field(ct('chatIdLabel'), h('input', {
            id: 'dti-conn-chatId', className: 'dti-input', type: 'text',
            value: chatId, disabled,
            onChange: event => onChatIdChange(event.target.value),
          }), ct('chatIdHint'), 'dti-conn-chatId')),
      ]),
      panel('components', [
        h('span', { className: 'dti-sr-only' }, t('card.componentsHint')),
      ]),
      message.text ? h('div', { className: 'dti-message', 'data-tone': message.tone }, message.text) : null,
      unavailable ? h('p', { className: 'dti-field-hint' }, t('card.pluginUnavailable'))
        : (readOnly ? h('p', { className: 'dti-field-hint' }, t('card.readOnlyNote'))
          : h('p', { className: 'dti-field-hint' }, ct('autoSaveHint'))));
  }

  function apply(ctx) {
    ctx.effect(() => ctx.locale.register(LOCALE_NS, { zh: LOCALE_TABLES.zh, en: LOCALE_TABLES.en }), 'dti-config: dictionaries');
    ctx.effect(() => {
      const applySnapshot = snapshot => {
        const active = String(snapshot?.active || '');
        currentLocale = active === 'zh' || active === 'en' ? active : 'zh';
      };
      try { applySnapshot(ctx.locale.getSnapshot()); } catch {}
      ctx.on('locale/change', applySnapshot);
      return () => {};
    }, 'dti-config: locale sync');
    const form = ctx.configForms.get(ENTRY_ID);
    const configFields = ['pushEnabled', 'feishuHomeChatId', 'defaultWorkspace', 'runTimeoutMinutes', 'idleTimeoutMinutes', 'maxSteps', 'maxToolCalls', 'inAppNotify'].map(field => ({
      field,
      write: async (text) => {
        const checked = validatePreference(field, String(text).trim());
        await form.set(field, coercePreference(field, checked.value));
        return true;
      },
    }));
    const model = new SettingsFormModel(form, [], configFields);
    const projection = () => {
      const snapshot = form.getSnapshot();
      return {
        ...model.shell(),
        config: { ...DEFAULTS, ...(snapshot.value || {}) },
        configStatus: snapshot.status,
        configWritable: snapshot.writable !== false,
      };
    };
    const store = model.bind(projection);
    ctx.effect(() => () => model.dispose(), 'dti-config: form model');
    ctx.effect(() => form.subscribe(() => { store.set(projection()); }), 'dti-config: form subscription');
    store.set(projection());

    const checkPlugin = async () => {
      const pm = ctx.remote && ctx.remote.pluginManager;
      if (!pm || typeof pm.listBundles !== 'function') return {};
      try {
        // The remote enforces exactly one argument; a bare listBundles() throws
        // "expected 1 argument(s), got 0" and would read as "nothing installed".
        const answer = await pm.listBundles({});
        const bundles = answer && answer.ok === true ? (answer.value || []) : [];
        const names = new Set(bundles.map(b => b && b.name).filter(Boolean));
        const installed = {};
        for (const pkg of DEPENDENCY_PACKAGES) installed[pkg] = names.has(pkg);
        return installed;
      } catch {
        return {};
      }
    };
    const readBundleRowCount = async () => {
      const pm = ctx.remote && ctx.remote.pluginManager;
      if (!pm || typeof pm.listBundles !== 'function') return null;
      try {
        const answer = await pm.listBundles({});
        const bundles = answer && answer.ok === true ? (answer.value || []) : [];
        const bundle = bundles.find(b => b && b.name === BUNDLE_NAME);
        return bundle && Array.isArray(bundle.rows) ? bundle.rows.length : null;
      } catch {
        return null;
      }
    };
    ctx.effect(() => ctx.remote.$on('plugin-manager/changed', () => { void checkPlugin(); }), 'dti-config: plugin install events');

    ctx.effect(() => ctx.configForms.whileServed([ENTRY_ID], () =>
      ctx.slots.inject('plugins.bundle.config', () =>
        ctx.slots.register({
          name: 'plugins.bundle.config',
          key: BUNDLE_NAME,
          locale: LOCALE_NS,
          inject: () => ({
            hooks: { dtiCard: store },
            ...model.actions(),
            checkPlugin,
            bundleRowCount: readBundleRowCount,
            saveConfig: async patch => {
              for (const [key, value] of Object.entries(patch)) {
                await form.set(key, coercePreference(key, value));
              }
            }
          })
        }, DtiCard)
      )
    ), 'dti-config: page');
  }
  exports.apply = apply;
  exports.__test__ = { CONNECT_COPY };
  exports.inject = ['slots', 'configForms', 'remote', 'remote.pluginManager', 'locale'];
  return module.exports;
} });
