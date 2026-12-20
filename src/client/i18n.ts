/**
 * dsh-mcp-registry — panel copy (0.3.52 slice).
 *
 * The inline `DICT` that used to live in `client/index.ts` moves here, together
 * with the panel's own keys. `t()` reads the module-level language; the host
 * locale service is read SOFT (`ctx.get('locale')`) so old host lines that do
 * not provide it keep working from inline detection.
 */

export const NS = 'dsh-mcp-registry'

/** Any BCP-47-ish UI locale tag. DICT still ships zh/en; other tags read English chrome. */
export type Lang = string

/** zh is the source of truth; en is required to cover every key. */
export const DICT: Record<string, { zh: string; en: string }> = {
  famTitle: { zh: 'MCP 注册表', en: 'MCP Registry' },
  addBtn: { zh: '添加', en: 'Add' },
  addHeading: { zh: '手动添加连接器', en: 'Add a connector manually' },
  idLabel: { zh: 'ID（必填，字母/数字/_/-）', en: 'ID (required: letters/digits/_/-)' },
  nameLabel: { zh: '名称', en: 'Name' },
  commandLabel: { zh: '命令（stdio）', en: 'Command (stdio)' },
  argsLabel: { zh: '参数（空格分隔）', en: 'Args (space-separated)' },
  urlLabel: { zh: 'URL（streamable-http）', en: 'URL (streamable-http)' },
  transportLabel: { zh: '传输方式', en: 'Transport' },
  envLabel: { zh: '环境变量 JSON（可选）', en: 'Env JSON (optional)' },
  addSubmit: { zh: '创建', en: 'Create' },
  addCancel: { zh: '取消', en: 'Cancel' },
  addDone: { zh: '已创建（停用+待确认）— 探活后确认启用', en: 'Created (disabled + unconfirmed) — probe, then confirm' },
  addHint: { zh: 'stdio 填命令+参数；远程填 URL。ID 冲突会被拒绝。', en: 'stdio: command+args; remote: URL. Conflicting ids are rejected.' },
  removeBtn: { zh: '删除', en: 'Remove' },
  removeConfirm: { zh: '确认删除', en: 'Confirm remove' },
  removed: { zh: '已删除', en: 'Removed' },
  permPanel: { zh: '权限', en: 'Permissions' },
  permFollow: { zh: '跟随模式默认', en: 'Follow mode default' },
  permAllow: { zh: '放行', en: 'Allow' },
  permReview: { zh: '审查', en: 'Review' },
  permOffline: { zh: '已下线', en: 'off-tree' },
  permDestructive: { zh: '破坏性 — 授权层强制审查，放行无效', en: 'destructive — authz forces review; allow is ineffective' },
  permReadOnly: { zh: '只读', en: 'read-only' },
  permLoadFail: { zh: '工具树预读失败', en: 'tool listing failed' },
  permProbeFirst: { zh: '先探活/确认启用后再预读；也可手动输入工具名', en: 'probe/confirm first; or type a tool name manually' },
  permManualTool: { zh: '手动加工具名', en: 'manual tool name' },
  permCommit: { zh: '权限已更新', en: 'permissions updated' },
  syncPending: { zh: '同步中', en: 'syncing' },
  syncRetry: { zh: '重试中', en: 'retrying' },
  syncFail: { zh: '同步失败', en: 'sync failed' },
  manualTool: { zh: '手动工具', en: 'manual' },
  cfgUnavailable: {
    zh: '配置字段此宿主线不可读（configForms 缺席，老线常态）——连接器管理不受影响；配置可经 cordis.patch.yml 本条目 config 修改。',
    en: 'Config fields unreadable on this host line (no configForms) — connector management is unaffected; edit this entry\'s config in cordis.patch.yml.',
  },
  familyTitle: { zh: '起子插件设置', en: 'Plugin Family Settings' },
  cardDesc: { zh: 'MCP 连接器与桥接工具的受治理注册表', en: 'Governed registry for MCP connectors and bridged tools' },
  gCore: { zh: '注册表与授权', en: 'Registry & authorization' },
  enabled: { zh: '总开关', en: 'Master switch' },
  enabledDesc: { zh: '关闭后 mcp_bridge_call 拒绝调用、状态工具报告禁用（注册表数据不受影响）。', en: 'Off = mcp_bridge_call refuses and the status tool reports disabled (registry data is untouched).' },
  defaultPermissionMode: { zh: '默认授权模式', en: 'Default permission mode' },
  defaultPermissionModeDesc: { zh: 'review-all（安全默认）：agent 调用一律返回 needs_review，直到你显式放行；allowlist：仅显式放行的工具静默执行；allow-all：默认放行全部工具，破坏性工具和显式标记「审查」的工具除外。', en: 'review-all (safe default): agent calls return needs_review until granted; allowlist: only granted tools run silently; allow-all: every tool runs unless it is destructive or explicitly marked for review.' },
  probeTimeoutMs: { zh: '探活超时 (ms)', en: 'Probe timeout (ms)' },
  probeTimeoutMsDesc: { zh: '一次 MCP initialize 握手的超时。', en: 'Timeout for one MCP initialize handshake.' },
  modeReviewAll: { zh: '全部审查', en: 'Review all' },
  modeAllowlist: { zh: '白名单放行', en: 'Allowlist' },
  modeAllowAll: { zh: '默认放行', en: 'Allow all' },
  gConnectors: { zh: '连接器', en: 'Connectors' },
  refresh: { zh: '刷新', en: 'Refresh' },
  importBtn: { zh: '导入', en: 'Import' },
  importTitle: { zh: '导入 mcpServers JSON（导入后默认停用+待确认）', en: 'Import mcpServers JSON (lands disabled + unconfirmed)' },
  importConfirm: { zh: '确认导入', en: 'Import' },
  importCancel: { zh: '取消', en: 'Cancel' },
  exportBtn: { zh: '导出（脱敏）', en: 'Export (redacted)' },
  empty: { zh: '还没有连接器 — 粘贴 mcpServers JSON 导入，或在会话里运行 /mcp-reg。', en: 'No connectors yet — paste mcpServers JSON to import, or run /mcp-reg in a session.' },
  damaged: { zh: '注册表文件损坏（fail-closed）：', en: 'Registry file damaged (fail-closed): ' },
  probe: { zh: '探活', en: 'Probe' },
  confirm: { zh: '确认', en: 'Confirm' },
  enable: { zh: '启用', en: 'Enable' },
  disable: { zh: '停用', en: 'Disable' },
  grants: { zh: '放行', en: 'grants' },
  // 工具授权块（0.3.21）：一次性导入的连接器可能带几百条 grant，平铺成 chip 墙会把
  // 整张设置卡淹没 —— 默认折叠，按连接器记忆展开状态。
  toolsGrants: { zh: '工具授权', en: 'Tool grants' },
  grantsNone: { zh: '无工具授权', en: 'no tool grants' },
  grantAllowShort: { zh: '放行', en: 'allow' },
  toolList: { zh: '工具列表', en: 'Tool list' },
  expand: { zh: '展开', en: 'Expand' },
  collapse: { zh: '折叠', en: 'Collapse' },
  expandAll: { zh: '全部展开', en: 'Expand all' },
  collapseAll: { zh: '全部折叠', en: 'Collapse all' },
  grantPlaceholder: { zh: '输入工具名后回车=放行', en: 'tool name + Enter = grant' },
  trust: { zh: '信任 readOnlyHint', en: 'trust readOnlyHint' },
  alive: { zh: '存活', en: 'alive' },
  down: { zh: '失败', en: 'down' },
  unprobed: { zh: '未探活', en: 'unprobed' },
  unconfirmed: { zh: '待确认', en: 'unconfirmed' },
  plainHttp: { zh: '明文 HTTP（白名单放行）', en: 'plain http (allowlisted)' },
  working: { zh: '…', en: '…' },
  // ── panel shell (0.3.52+) ─────────────────────────────────────────────
  panelTitle: { zh: 'MCP 面板', en: 'MCP panel' },
  panelSubtitle: { zh: '连接器与工具的统一视图', en: 'Connectors and tools in one view' },
  tabOverview: { zh: '总览', en: 'Overview' },
  tabConnectors: { zh: '连接器', en: 'Connectors' },
  tabTools: { zh: '工具', en: 'Tools' },
  tabDiagnostics: { zh: '诊断', en: 'Diagnostics' },
  tabPolicy: { zh: '策略', en: 'Policy' },
  tabSettings: { zh: '设置', en: 'Settings' },
  searchPlaceholder: { zh: '搜索连接器或工具', en: 'Search connectors or tools' },
  filterAll: { zh: '全部', en: 'All' },
  filterAlive: { zh: '存活', en: 'Alive' },
  filterDown: { zh: '失败', en: 'Down' },
  filterUnprobed: { zh: '未探活', en: 'Unprobed' },
  stateLoading: { zh: '加载中…', en: 'Loading…' },
  stateEmpty: { zh: '没有匹配项', en: 'Nothing matches' },
  stateError: { zh: '加载失败：{message}', en: 'Failed to load: {message}' },
  retryHint: { zh: '点「重试」再试一次；仍失败请检查网关日志', en: 'Retry once; if it still fails, check the gateway log' },
  retry: { zh: '重试', en: 'Retry' },
  close: { zh: '关闭', en: 'Close' },
  countBadge: { zh: '{count}', en: '{count}' },
  // ── overview view (0.3.55+) ───────────────────────────────────────────
  ovConnectors: { zh: '连接', en: 'Connectors' },
  ovTools: { zh: '工具', en: 'Tools' },
  ovAnomalies: { zh: '异常', en: 'Anomalies' },
  ovRecentFailures: { zh: '最近失败', en: 'Recent failures' },
  ovNoFailures: { zh: '暂无不健康的连接器', en: 'No unhealthy connectors' },
  ovProbeAll: { zh: '探活全部', en: 'Probe all' },
  ovImport: { zh: '导入连接器', en: 'Import connector' },
  ovEmptyHint: { zh: '还没有连接器：先导入一个，或从设置里载入示例', en: 'No connectors yet — import one or load a sample in settings' },
  ovStale: { zh: '上次刷新失败，这里显示的是上一次成功的数据', en: 'Last refresh failed; this is the previous good snapshot' },
  ovDamaged: { zh: '注册表文件损坏（fail-closed）：计数仅为文件内容', en: 'Registry file damaged (fail-closed): counts reflect the file only' },
  probeFailGeneric: { zh: '探活失败', en: 'probe failed' },
  sortDefault: { zh: '默认顺序', en: 'Source order' },
  sortName: { zh: '按名称', en: 'By name' },
  sortState: { zh: '按状态', en: 'By state' },
  cSort: { zh: '排序', en: 'Sort' },
  connNoMatch: { zh: '没有匹配的连接器', en: 'No connector matches' },
  connRemoveHint: { zh: '再点一次「确认删除」才会真正移除该连接器', en: 'Click "Confirm remove" again to actually remove this connector' },
  connEmptyHint: { zh: '还没有连接器——先在概览页导入，或从工具柜安装一个。', en: 'No connectors yet — import on the overview tab, or install one from the shelf.' },
  ioValidate: { zh: '校验', en: 'Validate' },
  ioApply: { zh: '应用导入', en: 'Apply import' },
  ioNotValidated: { zh: '还没有校验——粘贴 mcpServers JSON 后点「校验」。', en: 'Not validated yet — paste mcpServers JSON, then Validate.' },
  ioApplyBlocked: { zh: '校验未通过，整份输入被拒绝，不会写入任何连接器。', en: 'Validation failed; the whole input is rejected and nothing is written.' },
  ioAdded: { zh: '新增', en: 'added' },
  ioUpdated: { zh: '更新', en: 'updated' },
  ioSkipped: { zh: '跳过', en: 'skipped' },
  ioNothingToDo: { zh: '这份输入没有可导入的条目。', en: 'This input has nothing to import.' },
  ioConflict: { zh: '同 id 但目标不同——保留本地，不覆盖', en: 'same id, different target — local row kept, not overwritten' },
  ioApplied: { zh: '已应用：新增 {added}／更新 {updated}／跳过 {skipped}', en: 'Applied: added {added} / updated {updated} / skipped {skipped}' },
  ioRedacted: { zh: '已脱敏：env/headers 的值掩码为 ********，authToken 永不导出。', en: 'Redacted: env/headers values mask to ********, authToken is never exported.' },
  ioCopy: { zh: '复制', en: 'Copy' },
  ioCopied: { zh: '已复制', en: 'Copied' },
  toolsAllow: { zh: '允许', en: 'Allow' },
  toolsReview: { zh: '待审', en: 'Review' },
  toolsStatusAll: { zh: '全部', en: 'All' },
  toolsEmpty: { zh: '还没有工具缓存', en: 'No cached tools yet' },
  toolsEmptyHint: { zh: '先在「连接」页对某条连接点一次「列工具」，检索只读这份缓存', en: 'List tools on a connector first; this tab only reads that cache' },
  toolsNoMatch: { zh: '没有匹配的工具', en: 'No matching tool' },
  toolsNeverListed: { zh: '未列过', en: 'never listed' },
  toolsCachedSeconds: { zh: '{n} 秒前的缓存', en: 'cached {n}s ago' },
  toolsCachedMinutes: { zh: '{n} 分钟前的缓存', en: 'cached {n}m ago' },
  toolsCachedHours: { zh: '{n} 小时前的缓存', en: 'cached {n}h ago' },
  toolsCachedDays: { zh: '{n} 天前的缓存', en: 'cached {n}d ago' },
  toolsNoSchema: { zh: '这条工具没有参数 schema', en: 'This tool declares no parameter schema' },
  toolsRequired: { zh: '必填', en: 'required' },
  toolsSchemaMore: { zh: '只显示前 {n} 个参数', en: 'showing the first {n} parameters' },
  diagPhaseReady: { zh: '就绪', en: 'ready' },
  diagPhaseDown: { zh: '不通', en: 'down' },
  diagPhaseUnknown: { zh: '未知', en: 'unknown' },
  diagFilterAll: { zh: '全部', en: 'All' },
  diagStageProbe: { zh: '检查', en: 'probe' },
  diagStageHandshake: { zh: '握手', en: 'handshake' },
  diagStageReady: { zh: '就绪', en: 'ready' },
  diagStageDone: { zh: '完成', en: 'done' },
  diagStageFailed: { zh: '失败', en: 'failed' },
  diagStagePending: { zh: '未开始', en: 'pending' },
  diagStageUnknown: { zh: '不确定', en: 'unknown' },
  diagNever: { zh: '从未', en: 'never' },
  diagJustNow: { zh: '刚刚', en: 'just now' },
  diagAgeMinutes: { zh: '{n} 分钟前', en: '{n}m ago' },
  diagAgeHours: { zh: '{n} 小时前', en: '{n}h ago' },
  diagAgeDays: { zh: '{n} 天前', en: '{n}d ago' },
  diagLastSuccess: { zh: '最近成功：{age}', en: 'Last success: {age}' },
  diagChecked: { zh: '最近检查：{age}', en: 'Checked: {age}' },
  diagReprobe: { zh: '重新探活', en: 'Probe again' },
  diagProbeAll: { zh: '全部探活', en: 'Probe all' },
  diagNoSuggestion: { zh: '这条连接没有给出建议动作', en: 'No suggested action was reported for this connector' },
  diagEmpty: { zh: '还没有连接可诊断', en: 'No connectors to diagnose yet' },
  diagEmptyHint: { zh: '先在「连接」页加一条连接，诊断页会显示它的握手阶段', en: 'Add a connector first; this tab shows its handshake stages' },
  diagNoMatch: { zh: '没有符合该阶段的连接', en: 'No connector in that phase' },
  policyAllow: { zh: '允许', en: 'allow' },
  policyReview: { zh: '复核', en: 'review' },
  policyGrants: { zh: '{n} 条工具例外', en: '{n} tool exceptions' },
  policyPlaintext: { zh: '明文 http：连接层会拒绝', en: 'plaintext http: the connection layer refuses it' },
  policyTrust: { zh: '信任只读声明', en: 'trust read-only claim' },
  policyOrderHint: { zh: '判定顺序：工具规则 > 服务模式 > 连接层 > 默认复核（默认复核最严）', en: 'order: tool rule > server mode > connection layer > default review' },
  policyNoTools: { zh: '还没有工具清单：先探活或列工具，再逐条授权', en: 'No tool listing yet — probe or list tools first, then grant per tool' },
  policyNoChange: { zh: '草稿与当前策略一致，没有可提交的改动', en: 'The draft matches the current policy — nothing to submit' },
  policyPreviewTitle: { zh: '预览：{n} 条工具判定会变化', en: 'Preview: {n} tool verdicts change' },
  policySubmit: { zh: '提交策略', en: 'Submit policy' },
  policyDiscard: { zh: '丢弃草稿', en: 'Discard draft' },
  policyEmpty: { zh: '还没有连接可配置策略', en: 'No connector to configure yet' },
  policyEmptyHint: { zh: '先在「连接」页加一条连接，策略页按连接/服务/工具三层编辑', en: 'Add a connector first; policy is edited per connection, server and tool' },
  policyConflict: { zh: '这条连接已被别处改动（revision 不一致）：草稿已回滚，请重新选择后再改', en: 'This connector changed elsewhere (stale revision): the draft was rolled back' },
  policyScopeTool: { zh: '工具规则', en: 'tool rule' },
  policyScopeServer: { zh: '服务模式', en: 'server mode' },
  policyScopeConnection: { zh: '连接层', en: 'connection layer' },
  policyScopeDefault: { zh: '默认复核', en: 'default review' },
  gLazy: { zh: "工具按需加载", en: "Lazy tool loading" },
  gNet: { zh: "明文 HTTP 授权", en: "Plain http grants" },
  lazyNativeTools: { zh: "按需加载原生工具", en: "Lazy-load native tools" },
  lazyNativeToolsDesc: { zh: "把非核心的原生工具 schema 从常驻提示里收起来，改为经 tool_discover / tool_activate 按需揭示；MCP 工具不受影响。默认关闭。", en: "Folds non-core native tool schemas out of the prompt and reveals them via tool_discover / tool_activate. MCP tools are untouched. Off by default." },
  lazyEagerIndex: { zh: "注入隐藏工具索引", en: "Inject the hidden-tool index" },
  lazyEagerIndexDesc: { zh: "按需加载开启时生效：开（默认）把隐藏工具的名字与一句话摘要压进提示，模型可直接激活；关则必须先 tool_discover。", en: "With lazy loading on: true (default) puts a name + one-line index of hidden tools in the prompt; false keeps the prompt O(1) and requires tool_discover first." },
  lazyKeepAlways: { zh: "常驻揭示的工具名", en: "Always-eager tool names" },
  lazyKeepAlwaysDesc: { zh: "这些原生工具即使在按需加载下也保持常驻声明；留空表示全部收起（列上核心工具可省一轮往返）。", en: "Native tools that stay eagerly declared even under lazy loading. Empty hides every non-registry tool." },
  lazyDescriptionLimit: { zh: "目录摘要长度上限", en: "Catalog description limit" },
  lazyDescriptionLimitDesc: { zh: "tool_discover 目录里每条工具描述的最大字符数（超出截断，激活后返回完整 schema）。", en: "Max characters of each description in the tool_discover catalog (full schemas return on activation)." },
  plainHttpAllowlist: { zh: "明文 HTTP 主机白名单", en: "Plain-http host grants" },
  plainHttpAllowlistDesc: { zh: "允许明文 http 连接的主机：精确主机名、不超过 /8 的 IPv4 CIDR，或 *.后缀。留空则只允许回环。169.254.0.0/16 与 0.0.0.0 永远不可加入。", en: "Hosts allowed for plain http: exact host, IPv4 CIDR no wider than /8, or *.suffix. Empty keeps loopback-only. 169.254.0.0/16 and 0.0.0.0 can never be listed." },
  settingsOn: { zh: "已开启", en: "On" },
  settingsOff: { zh: "已关闭", en: "Off" },
  settingsReadOnly: { zh: "当前配置只读：宿主尚未允许写入，下面的开关只显示现值。", en: "This config is read-only right now: the host does not allow writes, so the switches only show the current value." },
  settingsListHint: { zh: "逗号或空格分隔", en: "Comma or space separated" },
  settingsBadValue: { zh: "存储值不合法，这里显示默认值 {v}", en: "The stored value is invalid; showing the default {v}" },
  settingsBadValues: { zh: "配置里有 {n} 项存储值不合法，已按默认值显示", en: "{n} stored config values are invalid and shown as defaults" },
  settingsSyncFailed: { zh: "写回失败：{msg}", en: "Write failed: {msg}" },
  settingsAdvancedShow: { zh: "高级设置（{n} 项）", en: "Advanced settings ({n})" },
  settingsAdvancedHide: { zh: "收起高级设置（{n} 项）", en: "Hide advanced settings ({n})" },
  settingsBasicCount: { zh: "常用 {n} 项", en: "{n} basic settings" },
  panelBack: { zh: '返回', en: 'Back' },
  tdRequired: { zh: '必填', en: 'required' },
  tdDefault: { zh: '默认 {v}', en: 'default {v}' },
  tdCyclic: { zh: '循环引用，已停止展开', en: 'cycle detected; not expanded again' },
  tdTruncated: { zh: '层级过深，已裁剪', en: 'too deep; clipped' },
  tdNoTool: { zh: '没有选中的工具', en: 'No tool selected' },
  tdNoSchema: { zh: '这次缓存里没有参数结构', en: 'No parameter schema in this cache' },
  tdSource: { zh: '来源连接：{v}', en: 'From connector: {v}' },
  tdFieldCount: { zh: '{n} 个字段，其中 {r} 个必填', en: '{n} fields, {r} required' },
  guideTitle: { zh: '三步开始使用', en: 'Get started in three steps' },
  guideHint: { zh: '先选一个连接，再发现它的工具，最后跑一次诊断', en: 'Pick a connector, discover its tools, then run one probe' },
  guide_connect: { zh: '选连接', en: 'Pick a connector' },
  guide_discover: { zh: '发现工具', en: 'Discover its tools' },
  guide_diagnose: { zh: '发起诊断', en: 'Run a probe' },
  guideSkip: { zh: '跳过', en: 'Skip' },
  guideDone: { zh: '知道了', en: 'Got it' },
  guideFinished: { zh: '引导已完成', en: 'Guide already finished' },
  guideNoWorkspace: { zh: '本宿主没有工作区，暂无可管理的连接', en: 'This host has no workspace, so there is nothing to manage yet' },
  // ── connector market (0.3.89–0.3.92) ──────────────────────────────────
  mktTabMarket: { zh: '市场', en: 'Market' },
  mktTabConnected: { zh: '已连接', en: 'Connected' },
  mktSegmentsLabel: { zh: '连接器分段', en: 'Connector sections' },
  mktSearch: { zh: '搜索连接器或场景…', en: 'Search connectors or use cases…' },
  mktAll: { zh: '全部', en: 'All' },
  mktRecommended: { zh: '推荐', en: 'Featured' },
  mktShowAll: { zh: '查看全部 {count} 个', en: 'View all {count}' },
  mktGroupCount: { zh: '{count} 个', en: '{count}' },
  mktCategoriesLabel: { zh: '分类', en: 'Categories' },
  mktSourceBundled: { zh: '内置目录', en: 'Built-in catalog' },
  mktSourceRemote: { zh: '远程目录', en: 'Remote catalog' },
  mktLoading: { zh: '正在加载连接器市场…', en: 'Loading the connector market…' },
  mktLoadError: { zh: '连接器市场加载失败', en: 'Failed to load the connector market' },
  mktErrorAdvice: { zh: '检查网络或 catalogUrl 配置后重试；内置目录仍可离线使用。', en: 'Check the network or catalogUrl, then retry; built-in entries remain available offline.' },
  mktEmptyTitle: { zh: '市场里还没有可用的连接器', en: 'No connectors in the market yet' },
  mktEmptyHint: { zh: '配置远程目录源（catalogUrl），或先手动添加一个连接器。', en: 'Configure a remote catalogUrl or add a connector manually.' },
  mktAddConnector: { zh: '添加连接器', en: 'Add connector' },
  mktNoMatchTitle: { zh: '没有匹配的连接器', en: 'No matching connectors' },
  mktNoMatchHint: { zh: '换个关键词，或切回「全部」查看更多连接器。', en: 'Try another keyword or switch back to All.' },
  mktConnectedEmptyTitle: { zh: '还没有已连接的连接器', en: 'No connected connectors yet' },
  mktConnectedEmptyHint: { zh: '到「市场」选一个连接器，连接后会出现在这里。', en: 'Pick one from Market; it appears here after connecting.' },
  mktAuthNone: { zh: '无需认证', en: 'No auth' },
  mktAuthBearer: { zh: 'Bearer', en: 'Bearer' },
  mktConnect: { zh: '连接', en: 'Connect' },
  mktConfig: { zh: '配置', en: 'Configure' },
  mktDetail: { zh: '详情', en: 'Details' },
  mktTags: { zh: '标签', en: 'Tags' },
  mktServers: { zh: '服务器', en: 'Server' },
  mktAuthMode: { zh: '认证方式', en: 'Authentication' },
  mktHomepage: { zh: '主页', en: 'Homepage' },
  mktTokenLabel: { zh: 'Bearer Token', en: 'Bearer token' },
  mktTokenPlaceholder: { zh: '粘贴访问令牌（仅保存在本机连接器配置）', en: 'Paste an access token (stored only in the local connector config)' },
  mktTokenRequired: { zh: 'Bearer 连接需要先填写 Token', en: 'This Bearer connector needs a token before connecting' },
  mktNotConnectable: { zh: '该目录条目的传输方式或认证方式暂不可连接', en: 'This catalog entry has an unsupported transport or auth mode' },
  mktConnectFailed: { zh: '连接失败：{message}', en: 'Connect failed: {message}' },
  mktDetailLoading: { zh: '正在加载连接器详情…', en: 'Loading connector details…' },
  mktOriginal: { zh: '原文', en: 'Original' },
}

/** Current language; set by `bindLocale` or `setLang`. */
let lang: Lang = 'en'

/**
 * Canonical tag for the active UI language. `zh-*` / `en-*` collapse onto the
 * two dictionaries; other well-formed tags (ja, pt-BR, …) stay intact so
 * content-level i18n can use them while `t()` keeps falling back to English.
 */
function canonicalLang(tag: unknown): Lang {
  const raw = typeof tag === 'string' ? tag.trim().replace(/_/g, '-') : ''
  if (raw === '') return 'en'
  const lower = raw.toLowerCase()
  if (lower === 'zh' || lower.startsWith('zh-')) return 'zh'
  if (lower === 'en' || lower.startsWith('en-')) return 'en'
  return /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(raw) ? raw : 'en'
}

/** Map any locale tag (`zh-CN`, `en-US`, `ja`) onto the two dictionaries — unknown tags read English. */
export function normalizeLang(tag: unknown): Lang {
  return canonicalLang(tag) === 'zh' ? 'zh' : 'en'
}

/** Detect the language from a navigator-like object (safe outside a browser). */
export function detectLang(nav?: { language?: string }): Lang {
  try {
    const source = nav ?? (globalThis as any).navigator
    return canonicalLang(source?.language)
  } catch {
    return 'en'
  }
}

lang = detectLang()

/** Switch the active language (returns the canonical tag; unknown tags fall back to en in DICT). */
export function setLang(next: unknown): Lang {
  lang = canonicalLang(next)
  return lang
}

/** Read the active language. */
export function getLang(): Lang {
  return lang
}

/**
 * Translate a key. Unknown keys fall back to the key itself (never throws),
 * and `{name}` placeholders are filled from `params`.
 */
export function t(key: string, params?: Record<string, string | number>): string {
  const entry = DICT[key]
  const template = entry ? (lang === 'zh' ? entry.zh : entry.en) : key
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in params ? String(params[name]) : whole))
}

/** Back-compat alias for the old inline helper. */
export const wt = t

/** Host locale surface this module rides (read soft, never injected). */
export interface LocaleServiceLike {
  get?(): unknown
  current?: unknown
  lang?: unknown
  subscribe?(listener: (value: unknown) => void): (() => void) | void
  onChange?(listener: (value: unknown) => void): (() => void) | void
}

/** Host context surface: only `get(name)` is probed, and only softly. */
export interface CtxLike { get?(name: string): unknown }

/**
 * Bind the host locale service when the session provides one.
 * @param ctx - host context; a `locale` service is read through `ctx.get`.
 * @returns disposer that detaches the subscription (no-op when absent).
 */
export function bindLocale(ctx?: CtxLike): () => void {
  let off: (() => void) | undefined
  try {
    const service = (typeof ctx?.get === 'function' ? ctx.get('locale') : undefined) as LocaleServiceLike | undefined
    if (!service || typeof service !== 'object') return () => {}
    const read = (value: unknown): void => {
      if (typeof value === 'string') { setLang(value); return }
      if (value && typeof value === 'object') {
        const rec = value as { lang?: unknown; current?: unknown }
        setLang(rec.lang ?? rec.current)
      }
    }
    read(typeof service.get === 'function' ? service.get() : (service.lang ?? service.current))
    const subscribe = service.subscribe ?? service.onChange
    if (typeof subscribe === 'function') {
      const detach = subscribe.call(service, read)
      if (typeof detach === 'function') off = detach
    }
  } catch {
    // Old host line: no locale service. Inline detection stays in charge.
  }
  let done = false
  return () => {
    if (done) return
    done = true
    try { off?.() } catch { /* detach must not throw */ }
  }
}
