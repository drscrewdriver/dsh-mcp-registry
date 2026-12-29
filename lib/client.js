window.__ModuleLoader__.load({ id: "dsh-mcp-registry", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;

//#region src/client/i18n.ts
/**
* dsh-mcp-registry — panel copy (0.3.52 slice).
*
* The inline `DICT` that used to live in `client/index.ts` moves here, together
* with the panel's own keys. `t()` reads the module-level language; the host
* locale service is read SOFT (`ctx.get('locale')`) so old host lines that do
* not provide it keep working from inline detection.
*/
const NS = "dsh-mcp-registry";
/** zh is the source of truth; en is required to cover every key. */
const DICT = {
	famTitle: {
		zh: "MCP 注册表",
		en: "MCP Registry"
	},
	addBtn: {
		zh: "添加",
		en: "Add"
	},
	addHeading: {
		zh: "手动添加连接器",
		en: "Add a connector manually"
	},
	idLabel: {
		zh: "ID（必填，字母/数字/_/-）",
		en: "ID (required: letters/digits/_/-)"
	},
	nameLabel: {
		zh: "名称",
		en: "Name"
	},
	commandLabel: {
		zh: "命令（stdio）",
		en: "Command (stdio)"
	},
	argsLabel: {
		zh: "参数（空格分隔）",
		en: "Args (space-separated)"
	},
	urlLabel: {
		zh: "URL（streamable-http）",
		en: "URL (streamable-http)"
	},
	transportLabel: {
		zh: "传输方式",
		en: "Transport"
	},
	envLabel: {
		zh: "环境变量 JSON（可选）",
		en: "Env JSON (optional)"
	},
	addSubmit: {
		zh: "创建",
		en: "Create"
	},
	addCancel: {
		zh: "取消",
		en: "Cancel"
	},
	addDone: {
		zh: "已创建（停用+待确认）— 探活后确认启用",
		en: "Created (disabled + unconfirmed) — probe, then confirm"
	},
	addHint: {
		zh: "stdio 填命令+参数；远程填 URL。ID 冲突会被拒绝。",
		en: "stdio: command+args; remote: URL. Conflicting ids are rejected."
	},
	removeBtn: {
		zh: "删除",
		en: "Remove"
	},
	removeConfirm: {
		zh: "确认删除",
		en: "Confirm remove"
	},
	removed: {
		zh: "已删除",
		en: "Removed"
	},
	permPanel: {
		zh: "权限",
		en: "Permissions"
	},
	permFollow: {
		zh: "跟随模式默认",
		en: "Follow mode default"
	},
	permAllow: {
		zh: "放行",
		en: "Allow"
	},
	permReview: {
		zh: "审查",
		en: "Review"
	},
	permOffline: {
		zh: "已下线",
		en: "off-tree"
	},
	permDestructive: {
		zh: "破坏性 — 授权层强制审查，放行无效",
		en: "destructive — authz forces review; allow is ineffective"
	},
	permReadOnly: {
		zh: "只读",
		en: "read-only"
	},
	permLoadFail: {
		zh: "工具树预读失败",
		en: "tool listing failed"
	},
	permProbeFirst: {
		zh: "先探活/确认启用后再预读；也可手动输入工具名",
		en: "probe/confirm first; or type a tool name manually"
	},
	permManualTool: {
		zh: "手动加工具名",
		en: "manual tool name"
	},
	permCommit: {
		zh: "权限已更新",
		en: "permissions updated"
	},
	syncPending: {
		zh: "同步中",
		en: "syncing"
	},
	syncRetry: {
		zh: "重试中",
		en: "retrying"
	},
	syncFail: {
		zh: "同步失败",
		en: "sync failed"
	},
	manualTool: {
		zh: "手动工具",
		en: "manual"
	},
	cfgUnavailable: {
		zh: "配置字段此宿主线不可读（configForms 缺席，老线常态）——连接器管理不受影响；配置可经 cordis.patch.yml 本条目 config 修改。",
		en: "Config fields unreadable on this host line (no configForms) — connector management is unaffected; edit this entry's config in cordis.patch.yml."
	},
	familyTitle: {
		zh: "起子插件设置",
		en: "Plugin Family Settings"
	},
	cardDesc: {
		zh: "MCP 连接器与桥接工具的受治理注册表",
		en: "Governed registry for MCP connectors and bridged tools"
	},
	gCore: {
		zh: "注册表与授权",
		en: "Registry & authorization"
	},
	enabled: {
		zh: "总开关",
		en: "Master switch"
	},
	enabledDesc: {
		zh: "关闭后 mcp_bridge_call 拒绝调用、状态工具报告禁用（注册表数据不受影响）。",
		en: "Off = mcp_bridge_call refuses and the status tool reports disabled (registry data is untouched)."
	},
	defaultPermissionMode: {
		zh: "默认授权模式",
		en: "Default permission mode"
	},
	defaultPermissionModeDesc: {
		zh: "review-all（安全默认）：agent 调用一律返回 needs_review，直到你显式放行；allowlist：仅显式放行的工具静默执行；allow-all：默认放行全部工具，破坏性工具和显式标记「审查」的工具除外。",
		en: "review-all (safe default): agent calls return needs_review until granted; allowlist: only granted tools run silently; allow-all: every tool runs unless it is destructive or explicitly marked for review."
	},
	probeTimeoutMs: {
		zh: "探活超时 (ms)",
		en: "Probe timeout (ms)"
	},
	probeTimeoutMsDesc: {
		zh: "一次 MCP initialize 握手的超时。",
		en: "Timeout for one MCP initialize handshake."
	},
	modeReviewAll: {
		zh: "全部审查",
		en: "Review all"
	},
	modeAllowlist: {
		zh: "白名单放行",
		en: "Allowlist"
	},
	modeAllowAll: {
		zh: "默认放行",
		en: "Allow all"
	},
	gConnectors: {
		zh: "连接器",
		en: "Connectors"
	},
	refresh: {
		zh: "刷新",
		en: "Refresh"
	},
	importBtn: {
		zh: "导入",
		en: "Import"
	},
	importTitle: {
		zh: "导入 mcpServers JSON（导入后默认停用+待确认）",
		en: "Import mcpServers JSON (lands disabled + unconfirmed)"
	},
	importConfirm: {
		zh: "确认导入",
		en: "Import"
	},
	importCancel: {
		zh: "取消",
		en: "Cancel"
	},
	exportBtn: {
		zh: "导出（脱敏）",
		en: "Export (redacted)"
	},
	empty: {
		zh: "还没有连接器 — 粘贴 mcpServers JSON 导入，或在会话里运行 /mcp-reg。",
		en: "No connectors yet — paste mcpServers JSON to import, or run /mcp-reg in a session."
	},
	damaged: {
		zh: "注册表文件损坏（fail-closed）：",
		en: "Registry file damaged (fail-closed): "
	},
	probe: {
		zh: "探活",
		en: "Probe"
	},
	confirm: {
		zh: "确认",
		en: "Confirm"
	},
	enable: {
		zh: "启用",
		en: "Enable"
	},
	disable: {
		zh: "停用",
		en: "Disable"
	},
	grants: {
		zh: "放行",
		en: "grants"
	},
	toolsGrants: {
		zh: "工具授权",
		en: "Tool grants"
	},
	grantsNone: {
		zh: "无工具授权",
		en: "no tool grants"
	},
	grantAllowShort: {
		zh: "放行",
		en: "allow"
	},
	toolList: {
		zh: "工具列表",
		en: "Tool list"
	},
	expand: {
		zh: "展开",
		en: "Expand"
	},
	collapse: {
		zh: "折叠",
		en: "Collapse"
	},
	expandAll: {
		zh: "全部展开",
		en: "Expand all"
	},
	collapseAll: {
		zh: "全部折叠",
		en: "Collapse all"
	},
	grantPlaceholder: {
		zh: "输入工具名后回车=放行",
		en: "tool name + Enter = grant"
	},
	trust: {
		zh: "信任 readOnlyHint",
		en: "trust readOnlyHint"
	},
	alive: {
		zh: "存活",
		en: "alive"
	},
	down: {
		zh: "失败",
		en: "down"
	},
	unprobed: {
		zh: "未探活",
		en: "unprobed"
	},
	unconfirmed: {
		zh: "待确认",
		en: "unconfirmed"
	},
	plainHttp: {
		zh: "明文 HTTP（白名单放行）",
		en: "plain http (allowlisted)"
	},
	working: {
		zh: "…",
		en: "…"
	},
	panelTitle: {
		zh: "MCP 面板",
		en: "MCP panel"
	},
	panelSubtitle: {
		zh: "连接器与工具的统一视图",
		en: "Connectors and tools in one view"
	},
	tabOverview: {
		zh: "总览",
		en: "Overview"
	},
	tabConnectors: {
		zh: "连接器",
		en: "Connectors"
	},
	tabTools: {
		zh: "工具",
		en: "Tools"
	},
	tabDiagnostics: {
		zh: "诊断",
		en: "Diagnostics"
	},
	tabPolicy: {
		zh: "策略",
		en: "Policy"
	},
	tabSettings: {
		zh: "设置",
		en: "Settings"
	},
	searchPlaceholder: {
		zh: "搜索连接器或工具",
		en: "Search connectors or tools"
	},
	filterAll: {
		zh: "全部",
		en: "All"
	},
	filterAlive: {
		zh: "存活",
		en: "Alive"
	},
	filterDown: {
		zh: "失败",
		en: "Down"
	},
	filterUnprobed: {
		zh: "未探活",
		en: "Unprobed"
	},
	stateLoading: {
		zh: "加载中…",
		en: "Loading…"
	},
	stateEmpty: {
		zh: "没有匹配项",
		en: "Nothing matches"
	},
	stateError: {
		zh: "加载失败：{message}",
		en: "Failed to load: {message}"
	},
	retryHint: {
		zh: "点「重试」再试一次；仍失败请检查网关日志",
		en: "Retry once; if it still fails, check the gateway log"
	},
	retry: {
		zh: "重试",
		en: "Retry"
	},
	close: {
		zh: "关闭",
		en: "Close"
	},
	countBadge: {
		zh: "{count}",
		en: "{count}"
	},
	ovConnectors: {
		zh: "连接",
		en: "Connectors"
	},
	ovTools: {
		zh: "工具",
		en: "Tools"
	},
	ovAnomalies: {
		zh: "异常",
		en: "Anomalies"
	},
	ovRecentFailures: {
		zh: "最近失败",
		en: "Recent failures"
	},
	ovNoFailures: {
		zh: "暂无不健康的连接器",
		en: "No unhealthy connectors"
	},
	ovProbeAll: {
		zh: "探活全部",
		en: "Probe all"
	},
	ovImport: {
		zh: "导入连接器",
		en: "Import connector"
	},
	ovEmptyHint: {
		zh: "还没有连接器：先导入一个，或从设置里载入示例",
		en: "No connectors yet — import one or load a sample in settings"
	},
	ovStale: {
		zh: "上次刷新失败，这里显示的是上一次成功的数据",
		en: "Last refresh failed; this is the previous good snapshot"
	},
	ovDamaged: {
		zh: "注册表文件损坏（fail-closed）：计数仅为文件内容",
		en: "Registry file damaged (fail-closed): counts reflect the file only"
	},
	probeFailGeneric: {
		zh: "探活失败",
		en: "probe failed"
	},
	sortDefault: {
		zh: "默认顺序",
		en: "Source order"
	},
	sortName: {
		zh: "按名称",
		en: "By name"
	},
	sortState: {
		zh: "按状态",
		en: "By state"
	},
	cSort: {
		zh: "排序",
		en: "Sort"
	},
	connNoMatch: {
		zh: "没有匹配的连接器",
		en: "No connector matches"
	},
	connRemoveHint: {
		zh: "再点一次「确认删除」才会真正移除该连接器",
		en: "Click \"Confirm remove\" again to actually remove this connector"
	},
	connEmptyHint: {
		zh: "还没有连接器——先在概览页导入，或从工具柜安装一个。",
		en: "No connectors yet — import on the overview tab, or install one from the shelf."
	},
	ioValidate: {
		zh: "校验",
		en: "Validate"
	},
	ioApply: {
		zh: "应用导入",
		en: "Apply import"
	},
	ioNotValidated: {
		zh: "还没有校验——粘贴 mcpServers JSON 后点「校验」。",
		en: "Not validated yet — paste mcpServers JSON, then Validate."
	},
	ioApplyBlocked: {
		zh: "校验未通过，整份输入被拒绝，不会写入任何连接器。",
		en: "Validation failed; the whole input is rejected and nothing is written."
	},
	ioAdded: {
		zh: "新增",
		en: "added"
	},
	ioUpdated: {
		zh: "更新",
		en: "updated"
	},
	ioSkipped: {
		zh: "跳过",
		en: "skipped"
	},
	ioNothingToDo: {
		zh: "这份输入没有可导入的条目。",
		en: "This input has nothing to import."
	},
	ioConflict: {
		zh: "同 id 但目标不同——保留本地，不覆盖",
		en: "same id, different target — local row kept, not overwritten"
	},
	ioApplied: {
		zh: "已应用：新增 {added}／更新 {updated}／跳过 {skipped}",
		en: "Applied: added {added} / updated {updated} / skipped {skipped}"
	},
	ioRedacted: {
		zh: "已脱敏：env/headers 的值掩码为 ********，authToken 永不导出。",
		en: "Redacted: env/headers values mask to ********, authToken is never exported."
	},
	ioCopy: {
		zh: "复制",
		en: "Copy"
	},
	ioCopied: {
		zh: "已复制",
		en: "Copied"
	},
	toolsAllow: {
		zh: "允许",
		en: "Allow"
	},
	toolsReview: {
		zh: "待审",
		en: "Review"
	},
	toolsStatusAll: {
		zh: "全部",
		en: "All"
	},
	toolsEmpty: {
		zh: "还没有工具缓存",
		en: "No cached tools yet"
	},
	toolsEmptyHint: {
		zh: "先在「连接」页对某条连接点一次「列工具」，检索只读这份缓存",
		en: "List tools on a connector first; this tab only reads that cache"
	},
	toolsNoMatch: {
		zh: "没有匹配的工具",
		en: "No matching tool"
	},
	toolsNeverListed: {
		zh: "未列过",
		en: "never listed"
	},
	toolsCachedSeconds: {
		zh: "{n} 秒前的缓存",
		en: "cached {n}s ago"
	},
	toolsCachedMinutes: {
		zh: "{n} 分钟前的缓存",
		en: "cached {n}m ago"
	},
	toolsCachedHours: {
		zh: "{n} 小时前的缓存",
		en: "cached {n}h ago"
	},
	toolsCachedDays: {
		zh: "{n} 天前的缓存",
		en: "cached {n}d ago"
	},
	toolsNoSchema: {
		zh: "这条工具没有参数 schema",
		en: "This tool declares no parameter schema"
	},
	toolsRequired: {
		zh: "必填",
		en: "required"
	},
	toolsSchemaMore: {
		zh: "只显示前 {n} 个参数",
		en: "showing the first {n} parameters"
	},
	diagPhaseReady: {
		zh: "就绪",
		en: "ready"
	},
	diagPhaseDown: {
		zh: "不通",
		en: "down"
	},
	diagPhaseUnknown: {
		zh: "未知",
		en: "unknown"
	},
	diagFilterAll: {
		zh: "全部",
		en: "All"
	},
	diagStageProbe: {
		zh: "检查",
		en: "probe"
	},
	diagStageHandshake: {
		zh: "握手",
		en: "handshake"
	},
	diagStageReady: {
		zh: "就绪",
		en: "ready"
	},
	diagStageDone: {
		zh: "完成",
		en: "done"
	},
	diagStageFailed: {
		zh: "失败",
		en: "failed"
	},
	diagStagePending: {
		zh: "未开始",
		en: "pending"
	},
	diagStageUnknown: {
		zh: "不确定",
		en: "unknown"
	},
	diagNever: {
		zh: "从未",
		en: "never"
	},
	diagJustNow: {
		zh: "刚刚",
		en: "just now"
	},
	diagAgeMinutes: {
		zh: "{n} 分钟前",
		en: "{n}m ago"
	},
	diagAgeHours: {
		zh: "{n} 小时前",
		en: "{n}h ago"
	},
	diagAgeDays: {
		zh: "{n} 天前",
		en: "{n}d ago"
	},
	diagLastSuccess: {
		zh: "最近成功：{age}",
		en: "Last success: {age}"
	},
	diagChecked: {
		zh: "最近检查：{age}",
		en: "Checked: {age}"
	},
	diagReprobe: {
		zh: "重新探活",
		en: "Probe again"
	},
	diagProbeAll: {
		zh: "全部探活",
		en: "Probe all"
	},
	diagNoSuggestion: {
		zh: "这条连接没有给出建议动作",
		en: "No suggested action was reported for this connector"
	},
	diagEmpty: {
		zh: "还没有连接可诊断",
		en: "No connectors to diagnose yet"
	},
	diagEmptyHint: {
		zh: "先在「连接」页加一条连接，诊断页会显示它的握手阶段",
		en: "Add a connector first; this tab shows its handshake stages"
	},
	diagNoMatch: {
		zh: "没有符合该阶段的连接",
		en: "No connector in that phase"
	},
	policyAllow: {
		zh: "允许",
		en: "allow"
	},
	policyReview: {
		zh: "复核",
		en: "review"
	},
	policyGrants: {
		zh: "{n} 条工具例外",
		en: "{n} tool exceptions"
	},
	policyPlaintext: {
		zh: "明文 http：连接层会拒绝",
		en: "plaintext http: the connection layer refuses it"
	},
	policyTrust: {
		zh: "信任只读声明",
		en: "trust read-only claim"
	},
	policyOrderHint: {
		zh: "判定顺序：工具规则 > 服务模式 > 连接层 > 默认复核（默认复核最严）",
		en: "order: tool rule > server mode > connection layer > default review"
	},
	policyNoTools: {
		zh: "还没有工具清单：先探活或列工具，再逐条授权",
		en: "No tool listing yet — probe or list tools first, then grant per tool"
	},
	policyNoChange: {
		zh: "草稿与当前策略一致，没有可提交的改动",
		en: "The draft matches the current policy — nothing to submit"
	},
	policyPreviewTitle: {
		zh: "预览：{n} 条工具判定会变化",
		en: "Preview: {n} tool verdicts change"
	},
	policySubmit: {
		zh: "提交策略",
		en: "Submit policy"
	},
	policyDiscard: {
		zh: "丢弃草稿",
		en: "Discard draft"
	},
	policyEmpty: {
		zh: "还没有连接可配置策略",
		en: "No connector to configure yet"
	},
	policyEmptyHint: {
		zh: "先在「连接」页加一条连接，策略页按连接/服务/工具三层编辑",
		en: "Add a connector first; policy is edited per connection, server and tool"
	},
	policyConflict: {
		zh: "这条连接已被别处改动（revision 不一致）：草稿已回滚，请重新选择后再改",
		en: "This connector changed elsewhere (stale revision): the draft was rolled back"
	},
	policyScopeTool: {
		zh: "工具规则",
		en: "tool rule"
	},
	policyScopeServer: {
		zh: "服务模式",
		en: "server mode"
	},
	policyScopeConnection: {
		zh: "连接层",
		en: "connection layer"
	},
	policyScopeDefault: {
		zh: "默认复核",
		en: "default review"
	},
	gLazy: {
		zh: "工具按需加载",
		en: "Lazy tool loading"
	},
	gNet: {
		zh: "明文 HTTP 授权",
		en: "Plain http grants"
	},
	lazyNativeTools: {
		zh: "按需加载原生工具",
		en: "Lazy-load native tools"
	},
	lazyNativeToolsDesc: {
		zh: "把非核心的原生工具 schema 从常驻提示里收起来，改为经 tool_discover / tool_activate 按需揭示；MCP 工具不受影响。默认关闭。",
		en: "Folds non-core native tool schemas out of the prompt and reveals them via tool_discover / tool_activate. MCP tools are untouched. Off by default."
	},
	lazyEagerIndex: {
		zh: "注入隐藏工具索引",
		en: "Inject the hidden-tool index"
	},
	lazyEagerIndexDesc: {
		zh: "按需加载开启时生效：开（默认）把隐藏工具的名字与一句话摘要压进提示，模型可直接激活；关则必须先 tool_discover。",
		en: "With lazy loading on: true (default) puts a name + one-line index of hidden tools in the prompt; false keeps the prompt O(1) and requires tool_discover first."
	},
	lazyKeepAlways: {
		zh: "常驻揭示的工具名",
		en: "Always-eager tool names"
	},
	lazyKeepAlwaysDesc: {
		zh: "这些原生工具即使在按需加载下也保持常驻声明；留空表示全部收起（列上核心工具可省一轮往返）。",
		en: "Native tools that stay eagerly declared even under lazy loading. Empty hides every non-registry tool."
	},
	lazyDescriptionLimit: {
		zh: "目录摘要长度上限",
		en: "Catalog description limit"
	},
	lazyDescriptionLimitDesc: {
		zh: "tool_discover 目录里每条工具描述的最大字符数（超出截断，激活后返回完整 schema）。",
		en: "Max characters of each description in the tool_discover catalog (full schemas return on activation)."
	},
	plainHttpAllowlist: {
		zh: "明文 HTTP 主机白名单",
		en: "Plain-http host grants"
	},
	plainHttpAllowlistDesc: {
		zh: "允许明文 http 连接的主机：精确主机名、不超过 /8 的 IPv4 CIDR，或 *.后缀。留空则只允许回环。169.254.0.0/16 与 0.0.0.0 永远不可加入。",
		en: "Hosts allowed for plain http: exact host, IPv4 CIDR no wider than /8, or *.suffix. Empty keeps loopback-only. 169.254.0.0/16 and 0.0.0.0 can never be listed."
	},
	settingsOn: {
		zh: "已开启",
		en: "On"
	},
	settingsOff: {
		zh: "已关闭",
		en: "Off"
	},
	settingsReadOnly: {
		zh: "当前配置只读：宿主尚未允许写入，下面的开关只显示现值。",
		en: "This config is read-only right now: the host does not allow writes, so the switches only show the current value."
	},
	settingsListHint: {
		zh: "逗号或空格分隔",
		en: "Comma or space separated"
	},
	settingsBadValue: {
		zh: "存储值不合法，这里显示默认值 {v}",
		en: "The stored value is invalid; showing the default {v}"
	},
	settingsBadValues: {
		zh: "配置里有 {n} 项存储值不合法，已按默认值显示",
		en: "{n} stored config values are invalid and shown as defaults"
	},
	settingsSyncFailed: {
		zh: "写回失败：{msg}",
		en: "Write failed: {msg}"
	},
	settingsAdvancedShow: {
		zh: "高级设置（{n} 项）",
		en: "Advanced settings ({n})"
	},
	settingsAdvancedHide: {
		zh: "收起高级设置（{n} 项）",
		en: "Hide advanced settings ({n})"
	},
	settingsBasicCount: {
		zh: "常用 {n} 项",
		en: "{n} basic settings"
	},
	panelBack: {
		zh: "返回",
		en: "Back"
	},
	tdRequired: {
		zh: "必填",
		en: "required"
	},
	tdDefault: {
		zh: "默认 {v}",
		en: "default {v}"
	},
	tdCyclic: {
		zh: "循环引用，已停止展开",
		en: "cycle detected; not expanded again"
	},
	tdTruncated: {
		zh: "层级过深，已裁剪",
		en: "too deep; clipped"
	},
	tdNoTool: {
		zh: "没有选中的工具",
		en: "No tool selected"
	},
	tdNoSchema: {
		zh: "这次缓存里没有参数结构",
		en: "No parameter schema in this cache"
	},
	tdSource: {
		zh: "来源连接：{v}",
		en: "From connector: {v}"
	},
	tdFieldCount: {
		zh: "{n} 个字段，其中 {r} 个必填",
		en: "{n} fields, {r} required"
	},
	guideTitle: {
		zh: "三步开始使用",
		en: "Get started in three steps"
	},
	guideHint: {
		zh: "先选一个连接，再发现它的工具，最后跑一次诊断",
		en: "Pick a connector, discover its tools, then run one probe"
	},
	guide_connect: {
		zh: "选连接",
		en: "Pick a connector"
	},
	guide_discover: {
		zh: "发现工具",
		en: "Discover its tools"
	},
	guide_diagnose: {
		zh: "发起诊断",
		en: "Run a probe"
	},
	guideSkip: {
		zh: "跳过",
		en: "Skip"
	},
	guideDone: {
		zh: "知道了",
		en: "Got it"
	},
	guideFinished: {
		zh: "引导已完成",
		en: "Guide already finished"
	},
	guideNoWorkspace: {
		zh: "本宿主没有工作区，暂无可管理的连接",
		en: "This host has no workspace, so there is nothing to manage yet"
	},
	mktTabMarket: {
		zh: "市场",
		en: "Market"
	},
	mktTabConnected: {
		zh: "已连接",
		en: "Connected"
	},
	mktSegmentsLabel: {
		zh: "连接器分段",
		en: "Connector sections"
	},
	mktSearch: {
		zh: "搜索连接器或场景…",
		en: "Search connectors or use cases…"
	},
	mktAll: {
		zh: "全部",
		en: "All"
	},
	mktRecommended: {
		zh: "推荐",
		en: "Featured"
	},
	mktShowAll: {
		zh: "查看全部 {count} 个",
		en: "View all {count}"
	},
	mktGroupCount: {
		zh: "{count} 个",
		en: "{count}"
	},
	mktCategoriesLabel: {
		zh: "分类",
		en: "Categories"
	},
	mktSourceBundled: {
		zh: "内置目录",
		en: "Built-in catalog"
	},
	mktSourceRemote: {
		zh: "远程目录",
		en: "Remote catalog"
	},
	mktLoading: {
		zh: "正在加载连接器市场…",
		en: "Loading the connector market…"
	},
	mktLoadError: {
		zh: "连接器市场加载失败",
		en: "Failed to load the connector market"
	},
	mktErrorAdvice: {
		zh: "检查网络或 catalogUrl 配置后重试；内置目录仍可离线使用。",
		en: "Check the network or catalogUrl, then retry; built-in entries remain available offline."
	},
	mktEmptyTitle: {
		zh: "市场里还没有可用的连接器",
		en: "No connectors in the market yet"
	},
	mktEmptyHint: {
		zh: "配置远程目录源（catalogUrl），或先手动添加一个连接器。",
		en: "Configure a remote catalogUrl or add a connector manually."
	},
	mktAddConnector: {
		zh: "添加连接器",
		en: "Add connector"
	},
	mktNoMatchTitle: {
		zh: "没有匹配的连接器",
		en: "No matching connectors"
	},
	mktNoMatchHint: {
		zh: "换个关键词，或切回「全部」查看更多连接器。",
		en: "Try another keyword or switch back to All."
	},
	mktConnectedEmptyTitle: {
		zh: "还没有已连接的连接器",
		en: "No connected connectors yet"
	},
	mktConnectedEmptyHint: {
		zh: "到「市场」选一个连接器，连接后会出现在这里。",
		en: "Pick one from Market; it appears here after connecting."
	},
	mktAuthNone: {
		zh: "无需认证",
		en: "No auth"
	},
	mktAuthBearer: {
		zh: "Bearer",
		en: "Bearer"
	},
	mktConnect: {
		zh: "连接",
		en: "Connect"
	},
	mktConfig: {
		zh: "配置",
		en: "Configure"
	},
	mktDetail: {
		zh: "详情",
		en: "Details"
	},
	mktTags: {
		zh: "标签",
		en: "Tags"
	},
	mktServers: {
		zh: "服务器",
		en: "Server"
	},
	mktAuthMode: {
		zh: "认证方式",
		en: "Authentication"
	},
	mktHomepage: {
		zh: "主页",
		en: "Homepage"
	},
	mktTokenLabel: {
		zh: "Bearer Token",
		en: "Bearer token"
	},
	mktTokenPlaceholder: {
		zh: "粘贴访问令牌（仅保存在本机连接器配置）",
		en: "Paste an access token (stored only in the local connector config)"
	},
	mktTokenRequired: {
		zh: "Bearer 连接需要先填写 Token",
		en: "This Bearer connector needs a token before connecting"
	},
	mktNotConnectable: {
		zh: "该目录条目的传输方式或认证方式暂不可连接",
		en: "This catalog entry has an unsupported transport or auth mode"
	},
	mktConnectFailed: {
		zh: "连接失败：{message}",
		en: "Connect failed: {message}"
	},
	mktDetailLoading: {
		zh: "正在加载连接器详情…",
		en: "Loading connector details…"
	},
	mktOriginal: {
		zh: "原文",
		en: "Original"
	}
};
/** Current language; set by `bindLocale` or `setLang`. */
let lang = "en";
/**
* Canonical tag for the active UI language. `zh-*` / `en-*` collapse onto the
* two dictionaries; other well-formed tags (ja, pt-BR, …) stay intact so
* content-level i18n can use them while `t()` keeps falling back to English.
*/
function canonicalLang(tag) {
	const raw = typeof tag === "string" ? tag.trim().replace(/_/g, "-") : "";
	if (raw === "") return "en";
	const lower = raw.toLowerCase();
	if (lower === "zh" || lower.startsWith("zh-")) return "zh";
	if (lower === "en" || lower.startsWith("en-")) return "en";
	return /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(raw) ? raw : "en";
}
/** Detect the language from a navigator-like object (safe outside a browser). */
function detectLang(nav) {
	try {
		return canonicalLang((nav ?? globalThis.navigator)?.language);
	} catch {
		return "en";
	}
}
lang = detectLang();
/** Read the active language. */
function getLang() {
	return lang;
}
/**
* Translate a key. Unknown keys fall back to the key itself (never throws),
* and `{name}` placeholders are filled from `params`.
*/
function t(key, params) {
	const entry = DICT[key];
	const template = entry ? lang === "zh" ? entry.zh : entry.en : key;
	if (!params) return template;
	return template.replace(/\{(\w+)\}/g, (whole, name$1) => name$1 in params ? String(params[name$1]) : whole);
}

//#endregion
//#region src/client/mount-sheet.ts
/**
* dsh-mcp-registry — mount/root constraints shared with the panel theme (0.3.94 slice).
*
* The panel is mounted through a `.mcr_mount` wrapper. The host's slot renderer adds
* an anonymous `<div>` between `.mcr_mount` and `.mcr_root`; without a height/flex
* rule on that intermediate wrapper the chain breaks there, so `.mcr_root` grows to
* its content height, `.mcr_scroll`'s clientHeight equals its scrollHeight, and the
* host's own `overflow:hidden` clips the market instead of letting it scroll. Live
* 0.3.94 DOM proved the wrapper is a plain block (computed 1640x1101 in a 1080 viewport).
*
* Keeping these rules in their own module gives the slice one source file to mirror:
* `src/client/theme.ts` already owns the 0.3.51 panel sheet and must not be re-mapped.
*/
/** Mount + root rules spliced in front of the panel sheet. */
const MOUNT_SHEET = [
	".mcr_mount{box-sizing:border-box;display:flex;flex-direction:column;flex:1 1 0%;min-width:0;min-height:0;height:100%;width:100%}",
	".mcr_mount>div{box-sizing:border-box;display:flex;flex-direction:column;flex:1 1 auto;min-width:0;min-height:0;height:100%;width:100%}",
	".mcr_root{box-sizing:border-box;container-type:inline-size;display:flex;flex-direction:column;min-height:0;flex:1 1 auto;height:auto;max-height:100%;overflow:hidden;gap:8px;padding:12px 14px;color:var(--dsw-alias-label-primary,inherit);background:var(--dsw-alias-bg-base,transparent);font:inherit;font-size:13px;line-height:1.5}"
];

//#endregion
//#region src/client/theme.ts
/** Class vocabulary for the panel shell (all prefixed `mcr_`). */
const CLASS = {
	root: "mcr_root",
	header: "mcr_header",
	title: "mcr_title",
	sub: "mcr_sub",
	tabbar: "mcr_tabbar",
	tab: "mcr_tab",
	toolbar: "mcr_toolbar",
	search: "mcr_search",
	chip: "mcr_chip",
	list: "mcr_list",
	row: "mcr_row",
	badge: "mcr_badge",
	empty: "mcr_empty",
	body: "mcr_body",
	scroll: "mcr_scroll",
	narrow: "mcr_narrow",
	head: "mcr_head",
	icon: "mcr_icon",
	tabActive: "mcr_tab_active",
	tabLabel: "mcr_tab_label",
	tabIcon: "mcr_tab_icon",
	count: "mcr_tab_count",
	close: "mcr_close",
	actions: "mcr_actions",
	state: "mcr_state",
	stateMsg: "mcr_state_msg",
	stateHint: "mcr_state_hint",
	retry: "mcr_retry",
	spin: "mcr_spin"
};
const STYLE_ID$1 = "mcr-panel-theme";
const SHEET = [
	...MOUNT_SHEET,
	".mcr_header{box-sizing:border-box;display:flex;align-items:flex-start;gap:8px;min-width:0}",
	".mcr_title{margin:0;font-size:15px;font-weight:600;line-height:1.3;color:var(--dsw-alias-label-primary,inherit);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
	".mcr_sub{margin:0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));overflow:hidden;text-overflow:ellipsis}",
	".mcr_tabbar{box-sizing:border-box;display:flex;align-items:center;gap:4px;min-width:0;border-bottom:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.25));padding-bottom:2px}",
	".mcr_tab{box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;font:inherit;font-size:12px;color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9));cursor:pointer;white-space:nowrap}",
	".mcr_tab:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.1))}",
	".mcr_tab[aria-selected=true]{color:var(--dsw-alias-label-primary,inherit);font-weight:600;background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06));box-shadow:inset 0 -2px 0 var(--dsw-alias-brand-primary,rgba(127,127,127,.5))}",
	".mcr_tab:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary,rgba(127,127,127,.6)));outline-offset:2px}",
	".mcr_toolbar{box-sizing:border-box;display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}",
	".mcr_search{box-sizing:border-box;flex:1 1 160px;min-width:0;height:28px;padding:0 10px;font:inherit;font-size:12px;color:var(--dsw-alias-label-primary,inherit);border-radius:var(--dsw-radius-sm,8px);border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));background:var(--dsw-alias-bg-module-platform,rgba(127,127,127,.08))}",
	".mcr_chip{box-sizing:border-box;display:inline-flex;align-items:center;gap:4px;flex:none;height:24px;padding:0 8px;white-space:nowrap;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));border-radius:999px;background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06));color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9));font:inherit;font-size:12px;cursor:pointer}",
	".mcr_chip[aria-pressed=true]{color:var(--dsw-alias-label-primary,inherit);font-weight:600;background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));box-shadow:inset 0 0 0 1px var(--dsw-alias-button-ghost-active-border,transparent)}",
	".mcr_chip:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary,rgba(127,127,127,.6)));outline-offset:2px}",
	".mcr_list{box-sizing:border-box;display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none;min-width:0}",
	".mcr_row{box-sizing:border-box;display:flex;align-items:center;gap:8px;min-width:0;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.2));border-radius:var(--dsw-radius-lg,10px);background:var(--dsw-alias-bg-layer-1,transparent);cursor:pointer}",
	".mcr_row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.1))}",
	".mcr_row:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary,rgba(127,127,127,.6)));outline-offset:2px}",
	".mcr_badge{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-on-color,var(--dsw-alias-bg-base,transparent));background:var(--dsw-alias-brand-primary,rgba(127,127,127,.6))}",
	".mcr_badge:empty{display:none}",
	".mcr_empty{box-sizing:border-box;display:flex;flex-direction:column;gap:4px;padding:16px 8px;text-align:center;font-size:12px;color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8))}",
	".mcr_body{box-sizing:border-box;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:8px}",
	".mcr_scroll{box-sizing:border-box;flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding-right:2px}",
	"@container (max-width:640px){.mcr_root{padding:10px}.mcr_tabbar{gap:2px}.mcr_tab{padding:0 6px;font-size:11px}.mcr_list{flex-direction:column}.mcr_row{padding:8px}}",
	"@supports not (container-type:inline-size){@media (max-width:640px){.mcr_root{padding:10px}.mcr_tabbar{gap:2px}.mcr_tab{padding:0 6px;font-size:11px}.mcr_list{flex-direction:column}.mcr_row{padding:8px}}}",
	".mcr_narrow{padding:10px}",
	".mcr_head{box-sizing:border-box;display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}",
	".mcr_icon{display:inline-flex;align-items:center;justify-content:center;font-size:13px;line-height:1;color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9))}",
	".mcr_tab_active{color:var(--dsw-alias-label-primary,inherit);background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.10));font-weight:600;box-shadow:inset 0 -2px 0 var(--dsw-alias-state-business-primary,rgba(64,158,255,.9))}",
	".mcr_tab_label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
	".mcr_narrow .mcr_tab_label{display:none}",
	".mcr_narrow .mcr_tab_icon{gap:0;padding:0 6px}",
	".mcr_tab_count{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:8px;font-size:10px;font-weight:600;line-height:1;color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9));background:var(--dsw-alias-bg-module-platform,rgba(127,127,127,.12))}",
	".mcr_close{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;flex:0 0 auto;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));font:inherit;cursor:pointer}",
	".mcr_close:hover{background:var(--dsw-alias-bg-module-platform,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,inherit)}",
	".mcr_actions{box-sizing:border-box;display:flex;align-items:center;gap:4px;margin-left:auto;flex:0 0 auto}",
	".mcr_state{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:96px;padding:24px 12px;text-align:center}",
	".mcr_state_msg{margin:0;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9))}",
	".mcr_state_hint{margin:0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8))}",
	".mcr_retry{box-sizing:border-box;height:26px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary,inherit);font:inherit;font-size:12px;cursor:pointer}",
	".mcr_retry:hover{background:var(--dsw-alias-bg-module-platform,rgba(127,127,127,.12))}",
	".mcr_spin{box-sizing:border-box;width:16px;height:16px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));border-top-color:var(--dsw-alias-state-business-primary,rgba(64,158,255,.9));animation:mcr_spin .9s linear infinite}",
	"@keyframes mcr_spin{to{transform:rotate(360deg)}}",
	"@media (prefers-reduced-motion:reduce){.mcr_spin{animation:none}}"
];
/** The full stylesheet as one string (exported for assertions). */
const THEME_STYLES = SHEET.join("");
const injected$11 = /* @__PURE__ */ new WeakMap();
/**
* Inject the panel stylesheet once per document (idempotent).
* @param doc - Document-like host; defaults to the global document.
* @returns disposer that removes the stylesheet after the last reference.
*/
function injectThemeStyles(doc) {
	const host = doc ?? globalThis.document;
	if (!host || typeof host.createElement !== "function" || !host.head) return () => {};
	const key = host;
	let live = injected$11.get(key);
	if (!live) {
		const node = host.createElement("style");
		node.id = STYLE_ID$1;
		node.textContent = THEME_STYLES;
		host.head.appendChild(node);
		live = {
			node,
			refs: 0
		};
		injected$11.set(key, live);
	}
	const record = live;
	record.refs += 1;
	let done = false;
	return () => {
		if (done) return;
		done = true;
		record.refs -= 1;
		if (record.refs > 0) return;
		injected$11.delete(key);
		removeNode(host, record.node);
	};
}
function removeNode(host, node) {
	if (typeof node?.remove === "function") {
		node.remove();
		return;
	}
	if (node?.parentNode && typeof node.parentNode.removeChild === "function") {
		node.parentNode.removeChild(node);
		return;
	}
	host.head?.removeChild?.(node);
}

//#endregion
//#region src/client/theme-attach.ts
/** The document this render should style: the explicit one, else the global. */
function resolveDoc(doc) {
	if (doc) return doc;
	return globalThis.document;
}
/**
* Attach the panel stylesheet once for this render.
*
* @returns a disposer that releases exactly one reference; safe to call twice,
*   and a no-op when no document is reachable (headless render).
*/
function attachTheme(doc) {
	const host = resolveDoc(doc);
	if (!host) return () => {};
	let released = false;
	let detach;
	try {
		detach = injectThemeStyles(host);
	} catch {
		return () => {};
	}
	return () => {
		if (released) return;
		released = true;
		try {
			detach?.();
		} catch {}
	};
}

//#endregion
//#region src/client/shell.ts
/** Tabs collapse to an icon rail at or below this width. */
const NARROW_BREAKPOINT = 640;
/** Build one node; `null`/`false` children are dropped so callers can inline `cond ? x : null`. */
function h(tag, props, ...children) {
	return {
		tag,
		props: props ? { ...props } : {},
		children: flatten(children)
	};
}
function txt(value) {
	return {
		tag: "#text",
		props: {},
		children: [String(value)]
	};
}
function flatten(values) {
	const out = [];
	for (const value of values) {
		if (value === null || value === void 0 || value === false) continue;
		if (Array.isArray(value)) {
			out.push(...flatten(value));
			continue;
		}
		if (typeof value === "string" || typeof value === "number") {
			out.push(String(value));
			continue;
		}
		out.push(value);
	}
	return out;
}
function classes(...names) {
	return names.filter((name$1) => typeof name$1 === "string" && name$1.length > 0).join(" ");
}
/** The panel frame: header, tab strip, scrollable body, close affordance. */
function PageShell(props) {
	const narrow = props.narrow === true;
	const tabs = props.tabs ?? [];
	const active = props.active ?? tabs[0]?.id;
	const closeLabel = props.closeLabel ?? t("close");
	const header = props.header ?? h("header", { class: CLASS.header }, props.icon ? h("span", {
		class: CLASS.icon,
		"aria-hidden": "true"
	}, props.icon) : null, h("div", { class: CLASS.head }, h("h1", {
		class: CLASS.title,
		title: props.title
	}, props.title), props.subtitle ? h("p", {
		class: CLASS.sub,
		title: props.subtitle
	}, props.subtitle) : null), props.actions && props.actions.length > 0 ? h("div", { class: CLASS.actions }, ...props.actions) : null, props.onClose ? h("button", {
		type: "button",
		class: CLASS.close,
		title: closeLabel,
		"aria-label": closeLabel,
		onClick: () => {
			props.onClose?.();
		}
	}, "✕") : null);
	const tabbar = props.tabbar !== void 0 ? props.tabbar : tabs.length > 0 ? h("div", {
		class: CLASS.tabbar,
		role: "tablist"
	}, ...tabs.map((tab) => tabButton(tab, active, narrow, props.onTab))) : null;
	const body = h("div", {
		class: props.fill ? CLASS.scroll : CLASS.body,
		role: "tabpanel",
		id: active ? `mcr_panel_${active}` : void 0,
		"aria-labelledby": active ? `mcr_tab_${active}` : void 0
	}, ...props.children ?? []);
	return h("div", {
		class: classes(CLASS.root, narrow && CLASS.narrow),
		"data-narrow": narrow ? "true" : "false"
	}, header, tabbar, body);
}
function tabButton(tab, active, narrow, onTab) {
	const on = tab.id === active;
	const badge = typeof tab.count === "number" ? h("span", {
		class: CLASS.count,
		"data-tone": tab.tone ?? "idle"
	}, String(tab.count)) : null;
	return h("button", {
		type: "button",
		role: "tab",
		id: `mcr_tab_${tab.id}`,
		class: classes(CLASS.tab, on && CLASS.tabActive, narrow && CLASS.tabIcon),
		"aria-selected": on ? "true" : "false",
		"aria-controls": `mcr_panel_${tab.id}`,
		title: tab.label,
		"aria-label": tab.label,
		onClick: () => {
			onTab?.(tab.id);
		}
	}, tab.icon ? h("span", {
		class: CLASS.icon,
		"aria-hidden": "true"
	}, tab.icon) : null, h("span", { class: CLASS.tabLabel }, tab.label), badge);
}
/** Nothing to show, but not an error. */
function EmptyState(props = {}) {
	return h("div", {
		class: CLASS.state,
		"data-state": "empty"
	}, h("p", { class: CLASS.stateMsg }, props.message ?? t("empty")), props.hint ? h("p", { class: CLASS.stateHint }, props.hint) : null, props.action ?? null);
}
/** First paint before the status call lands (and during a probe). */
function LoadingState(props = {}) {
	return h("div", {
		class: CLASS.state,
		"data-state": "loading",
		role: "status"
	}, h("span", {
		class: CLASS.spin,
		"aria-hidden": "true"
	}), h("p", { class: CLASS.stateMsg }, props.label ?? t("stateLoading")));
}
/** Failure with an optional one-click retry; the row keeps its last good data. */
function ErrorState(props = {}) {
	return h("div", {
		class: CLASS.state,
		"data-state": "error",
		role: "alert"
	}, h("p", { class: CLASS.stateMsg }, props.message ?? t("stateError")), props.hint ? h("p", { class: CLASS.stateHint }, props.hint) : null, props.onRetry ? h("button", {
		type: "button",
		class: CLASS.retry,
		onClick: () => {
			props.onRetry?.();
		}
	}, props.retryLabel ?? t("retry")) : null);
}
/** Instantiate a description as live nodes. */
function render(node, doc) {
	if (node.tag === "#text") {
		const value = node.children.map((child) => typeof child === "string" ? child : "").join("");
		if (typeof doc.createTextNode === "function") return doc.createTextNode(value);
		const span = doc.createElement("span");
		span.textContent = value;
		return span;
	}
	const el = doc.createElement(node.tag);
	applyProps(el, node.props);
	for (const child of node.children) {
		if (typeof child === "string") {
			el.appendChild(typeof doc.createTextNode === "function" ? doc.createTextNode(child) : fallbackText(child, doc));
			continue;
		}
		el.appendChild(render(child, doc));
	}
	return el;
}
function fallbackText(value, doc) {
	const span = doc.createElement("span");
	span.textContent = value;
	return span;
}
function applyProps(el, props) {
	for (const [key, value] of Object.entries(props)) {
		if (value === void 0 || value === null || value === false) continue;
		if (key === "class") {
			el.className = String(value);
			continue;
		}
		if (key === "textContent") {
			el.textContent = String(value);
			continue;
		}
		if (key.startsWith("on") && typeof value === "function") {
			el.addEventListener?.(key.slice(2).toLowerCase(), value);
			continue;
		}
		if (typeof el[key] !== "function" && el[key] !== void 0) {
			el[key] = value;
			continue;
		}
		el.setAttribute?.(key, String(value));
	}
}

//#endregion
//#region src/client/views/connectors.ts
const STATUS_FILTERS = [
	"all",
	"alive",
	"down",
	"unprobed"
];
const SORT_KEYS = [
	"none",
	"name",
	"state"
];
/** Rank used by the state sort; failures lead so a broken row cannot hide. */
const STATE_RANK = {
	down: 0,
	unprobed: 1,
	alive: 2
};
/** Which badge a row earns from its last probe. */
function rowState(row) {
	const probe = row.probe;
	if (!probe) return "unprobed";
	return probe.ok ? "alive" : "down";
}
/** The semantic tone for that state; rows and badges share it. */
function rowTone$1(row) {
	const state = rowState(row);
	if (state === "alive") return "ok";
	if (state === "down") return "err";
	return "idle";
}
/** Display label, falling back to the id so a row is never nameless. */
function rowLabel(row) {
	return row.name && row.name.length > 0 ? row.name : row.id;
}
/** Every tool name a row contributes, whichever map the host filled in. */
function toolNames(row) {
	const names = /* @__PURE__ */ new Set();
	for (const name$1 of row.grantedTools ?? []) names.add(name$1);
	for (const name$1 of Object.keys(row.toolPermissions ?? {})) names.add(name$1);
	return [...names];
}
/** Does one row match a already-lowercased query? */
function rowMatches(row, query) {
	if (query.length === 0) return true;
	return [
		row.id,
		rowLabel(row),
		row.target ?? "",
		row.transport ?? "",
		...toolNames(row)
	].join("\n").toLowerCase().includes(query);
}
/** Filter, then order. Never mutates the input and never drops rows silently. */
function filterRows(rows, options = {}) {
	const query = (options.query ?? "").trim().toLowerCase();
	const status = options.status ?? "all";
	const sort = options.sort ?? "none";
	const kept = rows.filter((row) => (status === "all" || rowState(row) === status) && rowMatches(row, query));
	if (sort === "none") return kept;
	const label = (row) => rowLabel(row).toLowerCase();
	return kept.slice().sort((a, b) => {
		if (sort === "state") {
			const rank = STATE_RANK[rowState(a)] - STATE_RANK[rowState(b)];
			if (rank !== 0) return rank;
		}
		const la = label(a);
		const lb = label(b);
		if (la !== lb) return la < lb ? -1 : 1;
		if (a.id === b.id) return 0;
		return a.id < b.id ? -1 : 1;
	});
}
function chipButton(label, action, onPress, options = {}) {
	const props = {
		class: CLASS.chip,
		type: "button",
		"data-action": action,
		"aria-pressed": options.pressed === true ? "true" : "false",
		onClick: () => {
			onPress?.();
		}
	};
	if (options.disabled === true || !onPress) props.disabled = true;
	if (options.tone) props["data-tone"] = options.tone;
	if (options.title) props.title = options.title;
	return h("button", props, txt(label));
}
function filterChip(label, filter, active, onPick) {
	return chipButton(label, `filter-${filter}`, onPick ? () => onPick(filter) : void 0, {
		pressed: active,
		disabled: !onPick
	});
}
function sortChip(label, key, active, onPick) {
	return chipButton(label, `sort-${key}`, onPick ? () => onPick(key) : void 0, {
		pressed: active,
		disabled: !onPick
	});
}
function filterLabel(filter) {
	if (filter === "all") return t("filterAll");
	if (filter === "alive") return t("filterAlive");
	if (filter === "down") return t("filterDown");
	return t("filterUnprobed");
}
function sortLabel(key) {
	if (key === "name") return t("sortName");
	if (key === "state") return t("sortState");
	return t("sortDefault");
}
function rowNode(row, props) {
	const state = rowState(row);
	const tone = rowTone$1(row);
	const isExpanded = (props.expanded ?? []).includes(row.id);
	const isProbing = (props.probing ?? []).includes(row.id);
	const isArmed = props.pendingRemove === row.id;
	const label = rowLabel(row);
	const parts = [];
	parts.push(h("span", {
		class: CLASS.badge,
		"data-badge": "state",
		"data-tone": tone
	}, txt(t(state))));
	if (row.pendingConfirmation === true) parts.push(h("span", {
		class: CLASS.badge,
		"data-badge": "unconfirmed",
		"data-tone": "warn"
	}, txt(t("unconfirmed"))));
	if (row.enabled === false) parts.push(h("span", {
		class: CLASS.badge,
		"data-badge": "disabled",
		"data-tone": "idle"
	}, txt(t("disable"))));
	const head = [h("span", {
		class: CLASS.stateMsg,
		"data-cell": "label"
	}, txt(label))];
	if (row.target && row.target.length > 0) head.push(h("span", {
		class: CLASS.stateHint,
		"data-cell": "target",
		title: row.target
	}, txt(row.target)));
	if (row.transport && row.transport.length > 0) head.push(h("span", {
		class: CLASS.stateHint,
		"data-cell": "transport"
	}, txt(row.transport)));
	parts.push(h("div", { class: CLASS.head }, ...head));
	const removePress = isArmed ? props.onRemove ? () => props.onRemove?.(row.id) : void 0 : props.onArmRemove ? () => props.onArmRemove?.(row.id) : void 0;
	const actions = [
		chipButton(isProbing ? t("syncPending") : t("probe"), "probe", isProbing || !props.onProbe ? void 0 : () => props.onProbe?.(row.id)),
		chipButton(row.enabled === false ? t("enable") : t("disable"), "toggle", props.onToggle ? () => props.onToggle?.(row.id, row.enabled === false) : void 0),
		chipButton(isExpanded ? t("collapse") : t("expand"), "expand", props.onToggleExpand ? () => props.onToggleExpand?.(row.id) : void 0, { pressed: isExpanded }),
		chipButton(isArmed ? t("removeConfirm") : t("removeBtn"), isArmed ? "remove-confirmed" : "remove", removePress, { tone: isArmed ? "err" : void 0 })
	];
	parts.push(h("div", {
		class: CLASS.actions,
		"data-cell": "actions"
	}, ...actions));
	if (isArmed) parts.push(h("span", {
		class: CLASS.stateHint,
		"data-cell": "remove-hint",
		"data-tone": "err"
	}, txt(t("connRemoveHint"))));
	return h("div", {
		class: CLASS.row,
		"data-row": row.id,
		"data-state": state,
		"data-tone": tone,
		"data-expanded": isExpanded ? "true" : "false"
	}, ...parts);
}
function detailNode(row) {
	const tools = toolNames(row);
	const children = [h("span", { class: CLASS.head }, txt(t("toolsGrants")))];
	if (tools.length === 0) children.push(h("span", {
		class: CLASS.stateHint,
		"data-cell": "no-tools"
	}, txt(t("grantsNone"))));
	else children.push(h("div", { class: CLASS.list }, ...tools.map((name$1) => h("span", {
		class: CLASS.chip,
		"data-tool": name$1
	}, txt(name$1)))));
	return h("div", {
		class: CLASS.stateHint,
		"data-detail": row.id,
		"data-tools": String(tools.length)
	}, ...children);
}
function Connectors(props) {
	const snapshot = props.snapshot;
	const rows = snapshot.rows;
	if (snapshot.loading && rows.length === 0) return LoadingState({ label: t("stateLoading") });
	if (snapshot.error && rows.length === 0) return ErrorState({
		message: snapshot.error,
		hint: t("retryHint"),
		onRetry: props.onRefresh,
		retryLabel: t("retry")
	});
	const status = props.status ?? "all";
	const sort = props.sort ?? "none";
	const query = props.query ?? "";
	const shown = filterRows(rows, {
		query,
		status,
		sort
	});
	const notices = [];
	if (snapshot.staleAt !== null) notices.push(h("p", {
		class: CLASS.stateHint,
		"data-state": "stale"
	}, txt(t("ovStale"))));
	if (snapshot.damaged) notices.push(h("p", {
		class: CLASS.stateHint,
		"data-state": "damaged"
	}, txt(t("ovDamaged"))));
	const search = h("input", {
		class: CLASS.search,
		type: "search",
		value: query,
		placeholder: t("searchPlaceholder"),
		"data-action": "search",
		onInput: (event) => {
			props.onQuery?.(String(event?.target?.value ?? ""));
		},
		onChange: (event) => {
			props.onQuery?.(String(event?.target?.value ?? ""));
		}
	});
	const toolbar = h("div", { class: CLASS.toolbar }, search, ...STATUS_FILTERS.map((filter) => filterChip(filterLabel(filter), filter, status === filter, props.onStatus)), h("span", {
		class: CLASS.chip,
		"data-cell": "count"
	}, txt(`${shown.length}/${rows.length}`)));
	const sortbar = h("div", { class: CLASS.toolbar }, h("span", {
		class: CLASS.stateHint,
		"data-cell": "sort-label"
	}, txt(t("cSort"))), ...SORT_KEYS.map((key) => sortChip(sortLabel(key), key, sort === key, props.onSort)), chipButton(t("refresh"), "refresh", props.onRefresh));
	const body = [];
	if (rows.length === 0) body.push(EmptyState({
		message: t("stateEmpty"),
		hint: t("connEmptyHint")
	}));
	else if (shown.length === 0) body.push(EmptyState({
		message: t("connNoMatch"),
		hint: t("stateEmpty"),
		action: chipButton(t("filterAll"), "clear-filters", props.onClearFilters ? () => props.onClearFilters?.() : void 0)
	}));
	else {
		const items = [];
		for (const row of shown) {
			items.push(rowNode(row, props));
			if ((props.expanded ?? []).includes(row.id)) items.push(detailNode(row));
		}
		body.push(h("div", { class: CLASS.list }, ...items));
	}
	const chrome = rows.length === 0 ? [] : [toolbar, sortbar];
	return h("div", {
		class: CLASS.body,
		"data-view": "connectors",
		"data-count": String(shown.length)
	}, ...notices, ...chrome, ...body);
}

//#endregion
//#region src/client/visual/tokens.ts
/** The six-step type scale, four radii, three elevations and motion contract. */
const VISUAL = {
	type: {
		xs: "11px",
		sm: "12px",
		base: "13px",
		md: "15px",
		lg: "18px",
		xl: "24px"
	},
	line: {
		xs: "16px",
		sm: "18px",
		base: "20px",
		md: "22px",
		xl: "32px"
	},
	weight: {
		regular: 400,
		medium: 500,
		semibold: 600
	},
	space: {
		2: "2px",
		4: "4px",
		6: "6px",
		8: "8px",
		12: "12px",
		16: "16px",
		20: "20px",
		24: "24px",
		32: "32px"
	},
	radius: {
		sm: "8px",
		md: "12px",
		lg: "16px",
		pill: "999px"
	},
	elevation: {
		e1: "var(--dsw-alias-elevation-1, 0 1px 2px rgba(15,23,42,.06), 0 1px 1px rgba(15,23,42,.04))",
		e2: "var(--dsw-alias-elevation-2, 0 4px 12px rgba(15,23,42,.10), 0 1px 2px rgba(15,23,42,.06))",
		e3: "var(--dsw-alias-elevation-3, 0 12px 32px rgba(15,23,42,.16), 0 2px 6px rgba(15,23,42,.08))"
	},
	motion: {
		hover: "120ms",
		enter: "180ms",
		progress: "200ms",
		reduce: "0ms",
		easing: "cubic-bezier(.2,.8,.2,1)"
	},
	grid: {
		template: "repeat(auto-fill, minmax(280px, 1fr))",
		minCard: "280px",
		gap: "12px"
	}
};
const RAW_COLOUR = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/;
/**
* Throw when a stylesheet carries a raw colour outside a `var(...)` fallback.
* Fallbacks inside `var(--token, ...)` are the one legal host-token pattern.
*/
function assertNoRawColor(css) {
	const hit = css.replace(/var\((?:[^()]|\([^()]*\))*\)/g, "").match(RAW_COLOUR);
	if (hit) throw new Error("visual tokens contain a raw colour: " + hit[0]);
	return css;
}

//#endregion
//#region src/client/visual/primitives.ts
const BUTTON = {
	base: "mcr_v2_btn",
	primary: "mcr_v2_btn_primary",
	ghost: "mcr_v2_btn_ghost",
	danger: "mcr_v2_btn_danger",
	icon: "mcr_v2_btn_icon"
};
const BADGE_TONES = [
	"ok",
	"warn",
	"err",
	"idle",
	"info"
];
const BADGE = {
	base: "mcr_v2_badge",
	tones: {
		ok: "mcr_v2_badge_ok",
		warn: "mcr_v2_badge_warn",
		err: "mcr_v2_badge_err",
		idle: "mcr_v2_badge_idle",
		info: "mcr_v2_badge_info"
	}
};
/** Badge surfaces: soft tertiary background + strong primary text. */
const BADGE_TONE_TOKENS = {
	ok: {
		bg: "var(--dsw-alias-state-success-tertiary, rgba(103,194,58,.14))",
		fg: "var(--dsw-alias-state-success-primary, rgba(103,194,58,.95))"
	},
	warn: {
		bg: "var(--dsw-alias-state-warn-tertiary, rgba(230,162,60,.14))",
		fg: "var(--dsw-alias-state-warn-primary, rgba(230,162,60,.95))"
	},
	err: {
		bg: "var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.14))",
		fg: "var(--dsw-alias-state-error-primary, rgba(245,108,108,.95))"
	},
	idle: {
		bg: "var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08))",
		fg: "var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))"
	},
	info: {
		bg: "var(--dsw-alias-state-business-tertiary, rgba(64,158,255,.14))",
		fg: "var(--dsw-alias-state-business-primary, rgba(64,158,255,.95))"
	}
};
const CHIP = "mcr_v2_chip";
const LEADING = "mcr_v2_leading";
const DIVIDER = "mcr_v2_divider";
const SKELETON = {
	base: "mcr_v2_skeleton",
	row: "mcr_v2_skeleton_row",
	card: "mcr_v2_skeleton_card",
	text: "mcr_v2_skeleton_text"
};
const KBD = "mcr_v2_kbd";
const SPINNER = "mcr_v2_spinner";
/** The class names that each carry the four interaction states. */
const PRIMITIVE_ROOTS = [
	BUTTON.base,
	BADGE.base,
	CHIP,
	LEADING,
	DIVIDER,
	SKELETON.base,
	KBD,
	SPINNER
];
const SKELETON_SIZE = {
	row: 40,
	card: 132,
	text: 18
};
function buttonClass(variant = "base") {
	return variant === "base" ? BUTTON.base : `${BUTTON.base} ${BUTTON[variant]}`;
}
function skeletonClass(kind = "text") {
	return `${SKELETON.base} ${SKELETON[kind]}`;
}
const FOCUS_RING = "outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px";
const HOVER_BG = "var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10))";
const ACTIVE_BG = "var(--dsw-alias-bg-layer-3, rgba(127,127,127,.16))";
function motionDeclarations() {
	const m = VISUAL.motion;
	return `transition:background-color ${m.hover} ${m.easing},border-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing},opacity ${m.hover} ${m.easing}`;
}
/** Complete primitive stylesheet (host tokens + fallbacks only). */
function primitivesCss() {
	const v = VISUAL;
	const rules = [];
	const add = (selector, body) => {
		rules.push(`${selector}{${body}}`);
	};
	add(`.${BUTTON.base}`, [
		"box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:" + v.space[6],
		"height:32px;padding:0 " + v.space[12] + ";border:1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35))",
		"border-radius:" + v.radius.sm + ";background:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.06))",
		"color:var(--dsw-alias-label-primary, inherit);font:inherit;font-size:" + v.type.sm + ";font-weight:" + v.weight.medium + ";line-height:" + v.line.sm,
		"cursor:pointer;" + motionDeclarations()
	].join(";") + ";");
	add(`.${BUTTON.base}:hover`, `background-color:${HOVER_BG};border-color:var(--dsw-alias-border-l3, rgba(127,127,127,.45))`);
	add(`.${BUTTON.base}:active`, `background-color:${ACTIVE_BG}`);
	add(`.${BUTTON.base}:focus-visible`, FOCUS_RING);
	add(`.${BUTTON.base}[disabled]`, "opacity:.5;cursor:not-allowed");
	add(`.${BUTTON.primary}`, "background:var(--dsw-alias-brand-primary, rgba(64,158,255,.92));border-color:transparent;color:var(--dsw-alias-label-on-color, var(--dsw-alias-bg-base, #fff))");
	add(`.${BUTTON.primary}:hover`, "background-color:var(--dsw-alias-state-business-primary, rgba(64,158,255,.95))");
	add(`.${BUTTON.primary}:active`, "background-color:var(--dsw-alias-brand-primary, rgba(64,158,255,.92));opacity:.86");
	add(`.${BUTTON.ghost}`, "background:transparent;border-color:transparent");
	add(`.${BUTTON.ghost}:hover`, `background-color:${HOVER_BG}`);
	add(`.${BUTTON.ghost}:active`, `background-color:${ACTIVE_BG}`);
	add(`.${BUTTON.danger}`, "background:var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.14));border-color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.45));color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95))");
	add(`.${BUTTON.danger}:hover`, "background-color:var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.22));border-color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.85))");
	add(`.${BUTTON.danger}:active`, "background-color:var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.14));opacity:.82");
	add(`.${BUTTON.icon}`, "width:32px;padding:0;background:transparent;border-color:transparent");
	add(`.${BUTTON.icon}:hover`, `background-color:${HOVER_BG}`);
	add(`.${BUTTON.icon}:active`, `background-color:${ACTIVE_BG}`);
	add(`.${BADGE.base}`, [
		"box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:" + v.space[4],
		"min-width:16px;height:18px;padding:0 " + v.space[6] + ";border-radius:" + v.radius.pill,
		"font-size:" + v.type.xs + ";font-weight:" + v.weight.medium + ";line-height:" + v.line.xs + ";white-space:nowrap",
		motionDeclarations()
	].join(";") + ";");
	add(`.${BADGE.base}:hover`, "box-shadow:0 0 0 1px var(--dsw-alias-border-l2, rgba(127,127,127,.35))");
	add(`.${BADGE.base}:active`, "opacity:.86");
	add(`.${BADGE.base}:focus-visible`, FOCUS_RING);
	add(`.${BADGE.base}[disabled]`, "opacity:.5");
	for (const tone of BADGE_TONES) {
		const token = BADGE_TONE_TOKENS[tone];
		add(`.${BADGE.tones[tone]}`, `background:${token.bg};color:${token.fg}`);
	}
	add(`.${CHIP}`, [
		"box-sizing:border-box;display:inline-flex;align-items:center;gap:" + v.space[4],
		"height:24px;padding:0 " + v.space[8] + ";border:1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35))",
		"border-radius:" + v.radius.pill + ";background:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.06))",
		"color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font:inherit;font-size:" + v.type.sm + ";line-height:" + v.line.sm + ";cursor:pointer;white-space:nowrap",
		motionDeclarations()
	].join(";") + ";");
	add(`.${CHIP}:hover`, `background-color:${HOVER_BG}`);
	add(`.${CHIP}:active`, `background-color:${ACTIVE_BG}`);
	add(`.${CHIP}[aria-pressed='true']`, "color:var(--dsw-alias-label-primary, inherit);font-weight:" + v.weight.semibold + ";background:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12));box-shadow:inset 0 0 0 1px var(--dsw-alias-button-ghost-active-border, transparent)");
	add(`.${CHIP}:focus-visible`, FOCUS_RING);
	add(`.${CHIP}[disabled]`, "opacity:.5;cursor:not-allowed");
	add(`.${LEADING}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;flex:none;border-radius:${v.radius.sm};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));${motionDeclarations()}`);
	add(`.${LEADING}:hover`, `background-color:${HOVER_BG}`);
	add(`.${LEADING}:active`, `background-color:${ACTIVE_BG}`);
	add(`.${LEADING}:focus-visible`, FOCUS_RING);
	add(`.${LEADING}[disabled]`, "opacity:.5");
	add(`.${DIVIDER}`, `height:1px;width:100%;margin:0;border:0;background:var(--dsw-alias-border-l1, rgba(127,127,127,.2));${motionDeclarations()}`);
	add(`.${DIVIDER}:hover`, "background-color:var(--dsw-alias-border-l2, rgba(127,127,127,.35))");
	add(`.${DIVIDER}:active`, "background-color:var(--dsw-alias-border-l3, rgba(127,127,127,.45))");
	add(`.${DIVIDER}:focus-visible`, FOCUS_RING);
	add(`.${DIVIDER}[disabled]`, "opacity:.5");
	add(`.${SKELETON.base}`, [
		"box-sizing:border-box;display:block;width:100%;border-radius:" + v.radius.md,
		"background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.12))",
		"animation:mcr_v2_pulse 1.4s ease-in-out infinite;" + motionDeclarations()
	].join(";") + ";");
	add(`.${SKELETON.base}:hover`, "opacity:.92");
	add(`.${SKELETON.base}:active`, "opacity:.86");
	add(`.${SKELETON.base}:focus-visible`, FOCUS_RING);
	add(`.${SKELETON.base}[disabled]`, "opacity:.5;animation:none");
	add(`.${SKELETON.row}`, `height:${SKELETON_SIZE.row}px;border-radius:${v.radius.md}`);
	add(`.${SKELETON.card}`, `height:${SKELETON_SIZE.card}px;border-radius:${v.radius.md}`);
	add(`.${SKELETON.text}`, `height:${SKELETON_SIZE.text}px;border-radius:${v.radius.sm}`);
	add(`.${KBD}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 ${v.space[4]};border:1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35));border-radius:${v.radius.sm};background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:${v.type.xs};line-height:${v.line.xs};${motionDeclarations()}`);
	add(`.${KBD}:hover`, `background-color:${HOVER_BG}`);
	add(`.${KBD}:active`, `background-color:${ACTIVE_BG}`);
	add(`.${KBD}:focus-visible`, FOCUS_RING);
	add(`.${KBD}[disabled]`, "opacity:.5");
	add(`.${SPINNER}`, `box-sizing:border-box;width:16px;height:16px;border-radius:${v.radius.pill};border:2px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35));border-top-color:var(--dsw-alias-state-business-primary, rgba(64,158,255,.9));animation:mcr_v2_spin .9s linear infinite;${motionDeclarations()}`);
	add(`.${SPINNER}:hover`, "opacity:1");
	add(`.${SPINNER}:active`, "opacity:.86");
	add(`.${SPINNER}:focus-visible`, FOCUS_RING);
	add(`.${SPINNER}[disabled]`, "opacity:.4;animation:none");
	rules.push("@keyframes mcr_v2_pulse{0%,100%{opacity:.55}50%{opacity:1}}");
	rules.push("@keyframes mcr_v2_spin{to{transform:rotate(360deg)}}");
	rules.push("@media (prefers-reduced-motion:reduce){." + SKELETON.base + "{animation:none}.mcr_v2_spinner{animation:none}}");
	return assertNoRawColor(rules.join("\n"));
}
const PRIMITIVES_CSS = primitivesCss();

//#endregion
//#region src/client/visual/skin-market.ts
const SKIN_MARKET_STYLE_ID = "mcr-v2-skin-market-style";
const SKIN_MARKET = {
	root: "mcr_v2_market",
	toolbar: "mcr_v2_market_toolbar",
	search: "mcr_v2_market_search",
	segments: "mcr_v2_market_segments",
	segment: "mcr_v2_market_segment",
	segmentActive: "mcr_v2_market_segment_active",
	chips: "mcr_v2_market_chips",
	chip: "mcr_v2_market_chip",
	chipActive: "mcr_v2_market_chip_active",
	content: "mcr_v2_market_content",
	section: "mcr_v2_market_section",
	sectionHead: "mcr_v2_market_section_head",
	sectionTitle: "mcr_v2_market_section_title",
	sectionCount: "mcr_v2_market_section_count",
	sectionMore: "mcr_v2_market_section_more",
	grid: "mcr_v2_market_grid",
	card: "mcr_v2_market_card",
	cardFeatured: "mcr_v2_market_card_featured",
	cardHead: "mcr_v2_market_card_head",
	cardTitles: "mcr_v2_market_card_titles",
	lead: "mcr_v2_market_lead",
	title: "mcr_v2_market_title",
	vendor: "mcr_v2_market_vendor",
	summary: "mcr_v2_market_summary",
	badges: "mcr_v2_market_badges",
	badge: "mcr_v2_market_badge",
	actions: "mcr_v2_market_actions",
	detail: "mcr_v2_market_detail",
	detailMeta: "mcr_v2_market_detail_meta",
	detailLabel: "mcr_v2_market_detail_label",
	detailValue: "mcr_v2_market_detail_value",
	detailDesc: "mcr_v2_market_detail_desc",
	detailSection: "mcr_v2_market_detail_section",
	detailTags: "mcr_v2_market_detail_tags",
	tag: "mcr_v2_market_tag",
	detailServers: "mcr_v2_market_detail_servers",
	server: "mcr_v2_market_server",
	tokenRow: "mcr_v2_market_token_row",
	tokenInput: "mcr_v2_market_token_input",
	detailActions: "mcr_v2_market_detail_actions"
};
function marketSkinCss() {
	const v = VISUAL;
	const m = v.motion;
	const rules = [];
	const add = (selector, body) => {
		rules.push(`${selector}{${body}}`);
	};
	const focus = "outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px";
	const hoverBg = "var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10))";
	const border = "var(--dsw-alias-border-l1, rgba(127,127,127,.2))";
	const borderHover = "var(--dsw-alias-border-l2, rgba(127,127,127,.35))";
	const s = SKIN_MARKET;
	add(`.${s.root}`, "box-sizing:border-box;display:flex;flex-direction:column;gap:" + v.space[12] + ";min-width:0;container-type:inline-size");
	add(`.${s.toolbar}`, "display:flex;align-items:center;flex-wrap:wrap;gap:" + v.space[8] + ";min-width:0");
	add(`.${s.search}`, [
		"box-sizing:border-box;flex:1 1 200px;min-width:0;height:32px;padding:0 " + v.space[12],
		"border:1px solid " + borderHover + ";border-radius:" + v.radius.sm,
		"background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08));color:var(--dsw-alias-label-primary, inherit)",
		"font:inherit;font-size:" + v.type.sm + ";line-height:" + v.line.sm,
		`transition:border-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing}`
	].join(";") + ";");
	add(`.${s.search}:focus-visible`, focus);
	add(`.${s.segments}`, "display:inline-flex;align-self:flex-start;gap:" + v.space[2] + ";padding:" + v.space[2] + ";border-radius:" + v.radius.pill + ";background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08));min-width:0");
	add(`.${s.segment}`, [
		"box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 " + v.space[12],
		"border:0;border-radius:" + v.radius.pill + ";background:transparent;color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))",
		"font:inherit;font-size:" + v.type.sm + ";line-height:" + v.line.sm + ";cursor:pointer;white-space:nowrap",
		`transition:background-color ${m.hover} ${m.easing},color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing}`
	].join(";") + ";");
	add(`.${s.segment}:hover`, "background-color:" + hoverBg);
	add(`.${s.segment}:focus-visible`, focus);
	add(`.${s.segment}[aria-selected='true']`, "background:var(--dsw-alias-bg-layer-1, transparent);color:var(--dsw-alias-label-primary, inherit);font-weight:" + v.weight.semibold + ";box-shadow:" + v.elevation.e1);
	add(`.${s.segmentActive}`, "background:var(--dsw-alias-bg-layer-1, transparent);color:var(--dsw-alias-label-primary, inherit);font-weight:" + v.weight.semibold + ";box-shadow:" + v.elevation.e1);
	add(`.${s.chips}`, "display:flex;align-items:center;flex-wrap:wrap;gap:" + v.space[6] + ";min-width:0");
	add(`.${s.chip}`, [
		"box-sizing:border-box;display:inline-flex;align-items:center;gap:" + v.space[4] + ";height:26px;padding:0 " + v.space[8],
		"border:1px solid " + borderHover + ";border-radius:" + v.radius.pill,
		"background:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.06));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))",
		"font:inherit;font-size:" + v.type.sm + ";line-height:" + v.line.sm + ";cursor:pointer;white-space:nowrap",
		`transition:background-color ${m.hover} ${m.easing},color ${m.hover} ${m.easing},border-color ${m.hover} ${m.easing}`
	].join(";") + ";");
	add(`.${s.chip}:hover`, "background-color:" + hoverBg);
	add(`.${s.chip}:focus-visible`, focus);
	add(`.${s.chip}[aria-pressed='true']`, "border-color:transparent;background:" + hoverBg + ";color:var(--dsw-alias-label-primary, inherit);font-weight:" + v.weight.semibold);
	add(`.${s.chipActive}`, "border-color:transparent;background:" + hoverBg + ";color:var(--dsw-alias-label-primary, inherit);font-weight:" + v.weight.semibold);
	add(`.${s.content}`, "display:flex;flex-direction:column;gap:" + v.space[16] + ";min-width:0");
	add(`.${s.section}`, "display:flex;flex-direction:column;gap:" + v.space[8] + ";min-width:0");
	add(`.${s.sectionHead}`, "display:flex;align-items:center;gap:" + v.space[8] + ";min-width:0");
	add(`.${s.sectionTitle}`, "margin:0;font-size:" + v.type.md + ";font-weight:" + v.weight.semibold + ";line-height:" + v.line.md + ";color:var(--dsw-alias-label-primary, inherit)");
	add(`.${s.sectionCount}`, "font-size:" + v.type.sm + ";line-height:" + v.line.sm + ";color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))");
	add(`.${s.sectionMore}`, "margin-left:auto;box-sizing:border-box;display:inline-flex;align-items:center;height:24px;padding:0 " + v.space[8] + ";border:0;border-radius:" + v.radius.sm + ";background:transparent;color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font:inherit;font-size:" + v.type.sm + ";cursor:pointer;transition:background-color " + m.hover + " " + m.easing);
	add(`.${s.sectionMore}:hover`, "background-color:" + hoverBg + ";color:var(--dsw-alias-label-primary, inherit)");
	add(`.${s.sectionMore}:focus-visible`, focus);
	add(`.${s.grid}`, "box-sizing:border-box;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:" + v.grid.gap + ";min-width:0");
	add(`.${s.card}`, [
		"box-sizing:border-box;position:relative;display:flex;flex-direction:column;gap:" + v.space[8],
		"min-width:0;min-height:132px;padding:14px 16px;border:1px solid " + border + ";border-radius:" + v.radius.md,
		"background:var(--dsw-alias-bg-layer-1, transparent);color:var(--dsw-alias-label-primary, inherit);cursor:pointer",
		`transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing},border-color ${m.hover} ${m.easing},opacity ${m.hover} ${m.easing}`
	].join(";") + ";");
	add(`.${s.card}:hover`, "background-color:" + hoverBg + ";box-shadow:" + v.elevation.e1 + ";border-color:var(--dsw-alias-border-l2, rgba(127,127,127,.35))");
	add(`.${s.card}:active`, "opacity:.94");
	add(`.${s.card}:focus-visible`, focus);
	add(`.${s.card}:focus-within`, focus);
	add(`.${s.card}[disabled]`, "opacity:.5;cursor:not-allowed");
	add(`.${s.cardFeatured}`, "border-color:var(--dsw-alias-state-warn-primary, rgba(230,162,60,.65))");
	add(`.${s.card}[data-featured='true']`, "border-color:var(--dsw-alias-state-warn-primary, rgba(230,162,60,.65))");
	add(`.${s.cardHead}`, "display:flex;align-items:flex-start;gap:" + v.space[12] + ";min-width:0");
	add(`.${s.cardTitles}`, "display:flex;flex-direction:column;gap:" + v.space[2] + ";min-width:0;flex:1 1 auto");
	add(`.${s.lead}`, "box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:36px;height:36px;border-radius:" + v.radius.md + ";background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.10));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:" + v.type.md + ";font-weight:" + v.weight.semibold + ";line-height:" + v.line.md + ";overflow:hidden");
	add(`.${s.title}`, "margin:0;font-size:" + v.type.md + ";font-weight:" + v.weight.semibold + ";line-height:" + v.line.md + ";color:var(--dsw-alias-label-primary, inherit);overflow:hidden;text-overflow:ellipsis;white-space:nowrap");
	add(`.${s.vendor}`, "margin:0;font-size:" + v.type.sm + ";line-height:" + v.line.sm + ";color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));overflow:hidden;text-overflow:ellipsis;white-space:nowrap");
	add(`.${s.summary}`, "margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:" + v.type.base + ";line-height:" + v.line.base + ";color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));word-break:break-word");
	add(`.${s.badges}`, "display:flex;align-items:center;flex-wrap:wrap;gap:" + v.space[4] + ";min-width:0");
	add(`.${s.badge}`, "box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:18px;padding:0 " + v.space[6] + ";border-radius:" + v.radius.pill + ";background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.10));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:" + v.type.xs + ";font-weight:" + v.weight.medium + ";line-height:" + v.line.xs + ";white-space:nowrap");
	add(`.${s.badge}[data-tone='category']`, "background:var(--dsw-alias-state-business-tertiary, rgba(64,158,255,.14));color:var(--dsw-alias-state-business-primary, rgba(64,158,255,.95))");
	add(`.${s.actions}`, "display:flex;align-items:center;gap:" + v.space[8] + ";margin-top:auto;padding-top:" + v.space[4] + ";min-width:0");
	add(`.${s.detail}`, "display:flex;flex-direction:column;gap:" + v.space[12] + ";min-width:0");
	add(`.${s.detailMeta}`, "display:flex;flex-wrap:wrap;align-items:center;gap:" + v.space[8] + ";font-size:" + v.type.sm + ";line-height:" + v.line.sm + ";color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))");
	add(`.${s.detailLabel}`, "margin:0;font-size:" + v.type.sm + ";font-weight:" + v.weight.semibold + ";line-height:" + v.line.sm + ";color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))");
	add(`.${s.detailValue}`, "margin:0;font-size:" + v.type.base + ";line-height:" + v.line.base + ";color:var(--dsw-alias-label-primary, inherit);word-break:break-word");
	add(`.${s.detailDesc}`, "margin:0;font-size:" + v.type.base + ";line-height:" + v.line.base + ";color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));white-space:pre-wrap;word-break:break-word");
	add(`.${s.detailSection}`, "display:flex;flex-direction:column;gap:" + v.space[6] + ";min-width:0");
	add(`.${s.detailTags}`, "display:flex;flex-wrap:wrap;gap:" + v.space[4] + ";min-width:0");
	add(`.${s.tag}`, "display:inline-flex;align-items:center;height:20px;padding:0 " + v.space[8] + ";border-radius:" + v.radius.pill + ";background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.10));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:" + v.type.xs + ";line-height:" + v.line.xs);
	add(`.${s.detailServers}`, "display:flex;flex-direction:column;gap:" + v.space[4] + ";min-width:0");
	add(`.${s.server}`, "box-sizing:border-box;padding:" + v.space[8] + ";border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-radius:" + v.radius.sm + ";background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.06));font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:" + v.type.sm + ";line-height:" + v.line.sm + ";color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));word-break:break-all");
	add(`.${s.tokenRow}`, "display:flex;flex-direction:column;gap:" + v.space[4] + ";min-width:0");
	add(`.${s.tokenInput}`, "box-sizing:border-box;width:100%;height:32px;padding:0 " + v.space[12] + ";border:1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35));border-radius:" + v.radius.sm + ";background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08));color:var(--dsw-alias-label-primary, inherit);font:inherit;font-size:" + v.type.sm);
	add(`.${s.tokenInput}:focus-visible`, focus);
	add(`.${s.detailActions}`, "display:flex;align-items:center;gap:" + v.space[8] + ";padding-top:" + v.space[4]);
	rules.push(`@container (max-width:959px){.${s.grid}{grid-template-columns:repeat(2,minmax(0,1fr))}}`);
	rules.push(`@container (max-width:639px){.${s.grid}{grid-template-columns:1fr}}`);
	rules.push(`@supports not (container-type:inline-size){@media (max-width:959px){.${s.grid}{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:639px){.${s.grid}{grid-template-columns:1fr}}}`);
	rules.push(`@media (prefers-reduced-motion:reduce){.${s.root},.${s.root} *{transition-duration:${m.reduce} !important;animation:none !important}}`);
	return assertNoRawColor(rules.join("\n"));
}
const MARKET_SKIN_CSS = marketSkinCss();
const injected$10 = /* @__PURE__ */ new WeakMap();
/** Inject the market stylesheet once per document; disposers are idempotent and ref-counted. */
function injectMarketStyles(doc) {
	const host = doc ?? globalThis.document;
	if (!host || typeof host.createElement !== "function" || !host.head) return () => {};
	const key = host;
	let live = injected$10.get(key);
	if (!live) {
		const node = host.createElement("style");
		node.id = SKIN_MARKET_STYLE_ID;
		node.textContent = marketSkinCss();
		host.head.appendChild(node);
		live = {
			node,
			refs: 0
		};
		injected$10.set(key, live);
	}
	const record = live;
	record.refs += 1;
	let released = false;
	return () => {
		if (released) return;
		released = true;
		record.refs -= 1;
		if (record.refs > 0) return;
		injected$10.delete(key);
		try {
			const parent = record.node.parentNode;
			if (parent && typeof parent.removeChild === "function") parent.removeChild(record.node);
		} catch {}
	};
}

//#endregion
//#region src/client/visual/card.ts
const GRID_TEMPLATE = VISUAL.grid.template;
/** Shared card metrics so skeletons and real cards line up to the pixel. */
const CARD_METRICS = {
	paddingX: 16,
	paddingY: 14,
	gap: 6,
	lead: 36,
	radius: VISUAL.radius.md,
	minHeight: 132
};
function cardHeight() {
	return CARD_METRICS.minHeight;
}
const CARD = {
	base: "mcr_v2_card",
	clickable: "mcr_v2_card_clickable",
	lead: "mcr_v2_card_lead",
	title: "mcr_v2_card_title",
	meta: "mcr_v2_card_meta",
	desc: "mcr_v2_card_desc",
	footer: "mcr_v2_card_footer",
	link: "mcr_v2_card_link",
	grid: "mcr_v2_grid"
};
function cardCss() {
	const v = VISUAL;
	const m = v.motion;
	const rules = [];
	const add = (selector, body) => {
		rules.push(`${selector}{${body}}`);
	};
	add(`.${CARD.base}`, [
		"box-sizing:border-box;position:relative;display:flex;flex-direction:column;gap:" + CARD_METRICS.gap + "px",
		`padding:${CARD_METRICS.paddingY}px ${CARD_METRICS.paddingX}px;min-height:${CARD_METRICS.minHeight}px`,
		"border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-radius:" + CARD_METRICS.radius,
		"background:var(--dsw-alias-bg-layer-1, transparent);color:var(--dsw-alias-label-primary, inherit)",
		`transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing},border-color ${m.hover} ${m.easing},opacity ${m.hover} ${m.easing}`
	].join(";") + ";");
	add(`.${CARD.base}:hover`, `background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));box-shadow:${v.elevation.e1};border-color:var(--dsw-alias-border-l2, rgba(127,127,127,.35))`);
	add(`.${CARD.base}:active`, "background-color:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.12));opacity:.94");
	add(`.${CARD.base}:focus-within`, "outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px");
	add(`.${CARD.base}[disabled]`, "opacity:.5;pointer-events:none");
	add(`.${CARD.clickable}`, "cursor:pointer");
	add(`.${CARD.clickable}::after`, "content:'';position:absolute;inset:0;border-radius:inherit");
	add(`.${CARD.link}`, "color:inherit;text-decoration:none");
	add(`.${CARD.link}::after`, "content:'';position:absolute;inset:0;border-radius:inherit");
	add(`.${CARD.link}:focus-visible`, "outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px");
	add(`.${CARD.lead}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:${CARD_METRICS.lead}px;height:${CARD_METRICS.lead}px;border-radius:${v.radius.md};background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.10));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:${v.type.md};font-weight:${v.weight.semibold};line-height:${v.line.md};overflow:hidden`);
	add(`.${CARD.title}`, `margin:0;font-size:${v.type.md};font-weight:${v.weight.semibold};line-height:${v.line.md};color:var(--dsw-alias-label-primary, inherit);overflow:hidden;text-overflow:ellipsis;white-space:nowrap`);
	add(`.${CARD.meta}`, `margin:0;display:flex;align-items:center;gap:${v.space[6]};font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));min-width:0`);
	add(`.${CARD.desc}`, `margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:${v.type.base};line-height:${v.line.base};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))`);
	add(`.${CARD.footer}`, `display:flex;align-items:center;gap:${v.space[8]};margin-top:auto;padding-top:${v.space[4]};min-width:0`);
	add(`.${CARD.grid}`, `box-sizing:border-box;display:grid;grid-template-columns:${GRID_TEMPLATE};gap:${v.grid.gap};min-width:0`);
	rules.push(`@container (max-width:959px){.${CARD.grid}{grid-template-columns:repeat(2,minmax(0,1fr))}}`);
	rules.push(`@container (max-width:639px){.${CARD.grid}{grid-template-columns:1fr}}`);
	rules.push(`@supports not (container-type:inline-size){@media (max-width:959px){.${CARD.grid}{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:639px){.${CARD.grid}{grid-template-columns:1fr}}}`);
	return assertNoRawColor(rules.join("\n"));
}
const CARD_CSS = cardCss();

//#endregion
//#region src/client/visual/row.ts
const ROW_HEIGHT = 40;
const ROW_METRICS = {
	height: ROW_HEIGHT,
	lead: 20,
	gap: 8,
	paddingX: 10
};
const ROW = {
	base: "mcr_v2_row",
	selected: "mcr_v2_row_selected",
	lead: "mcr_v2_row_lead",
	main: "mcr_v2_row_main",
	title: "mcr_v2_row_title",
	sub: "mcr_v2_row_sub",
	trailing: "mcr_v2_row_trailing"
};
function rowCss() {
	const v = VISUAL;
	const m = v.motion;
	const rules = [];
	const add = (selector, body) => {
		rules.push(`${selector}{${body}}`);
	};
	add(`.${ROW.base}`, [
		"box-sizing:border-box;position:relative;display:flex;align-items:center;gap:" + ROW_METRICS.gap + "px",
		`height:${ROW_HEIGHT}px;min-height:${ROW_HEIGHT}px;padding:0 ${ROW_METRICS.paddingX}px;min-width:0`,
		`border:0;border-radius:${v.radius.sm};background:transparent;color:var(--dsw-alias-label-primary, inherit);font:inherit;cursor:pointer`,
		`transition:background-color ${m.hover} ${m.easing},opacity ${m.hover} ${m.easing}`
	].join(";") + ";");
	add(`.${ROW.base}:hover`, "background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10))");
	add(`.${ROW.base}:active`, "opacity:.86");
	add(`.${ROW.base}:focus-visible`, "outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px");
	add(`.${ROW.base}[disabled]`, "opacity:.5;cursor:not-allowed");
	add(`.${ROW.selected}`, "background:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.10));font-weight:" + v.weight.medium);
	add(`.${ROW.selected}::before`, "content:'';position:absolute;left:0;top:6px;bottom:6px;width:2px;border-radius:" + v.radius.pill + ";background:var(--dsw-alias-brand-primary, rgba(127,127,127,.6))");
	add(`.${ROW.lead}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:${ROW_METRICS.lead}px;height:${ROW_METRICS.lead}px;border-radius:${v.radius.sm};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:${v.type.sm};line-height:${v.line.sm};overflow:hidden`);
	add(`.${ROW.main}`, "display:flex;flex-direction:column;justify-content:center;gap:" + v.space[2] + ";flex:1 1 auto;min-width:0");
	add(`.${ROW.title}`, `margin:0;font-size:${v.type.base};font-weight:${v.weight.medium};line-height:${v.line.base};color:var(--dsw-alias-label-primary, inherit);overflow:hidden;text-overflow:ellipsis;white-space:nowrap`);
	add(`.${ROW.sub}`, `margin:0;font-size:${v.type.sm};font-weight:${v.weight.regular};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));overflow:hidden;text-overflow:ellipsis;white-space:nowrap`);
	add(`.${ROW.trailing}`, `display:inline-flex;align-items:center;gap:${v.space[6]};flex:none;margin-left:auto;min-width:0;font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))`);
	return assertNoRawColor(rules.join("\n"));
}
const ROW_CSS = rowCss();

//#endregion
//#region src/client/visual/states.ts
const ERROR_DEFAULT_ADVICE_KEY = "retry-then-check-connection";
const STATE = {
	empty: "mcr_v2_state_empty",
	emptyIcon: "mcr_v2_state_empty_icon",
	emptyTitle: "mcr_v2_state_empty_title",
	emptyHint: "mcr_v2_state_empty_hint",
	error: "mcr_v2_state_error",
	errorTitle: "mcr_v2_state_error_title",
	errorReason: "mcr_v2_state_error_reason",
	errorAdvice: "mcr_v2_state_error_advice",
	errorRetry: "mcr_v2_state_error_retry"
};
function EmptyVisual(props) {
	return h("div", {
		class: STATE.empty,
		role: "status",
		"data-state": "empty"
	}, h("span", {
		class: STATE.emptyIcon,
		"aria-hidden": "true"
	}, props.icon ?? "∅"), h("p", { class: STATE.emptyTitle }, props.title), props.hint ? h("p", { class: STATE.emptyHint }, props.hint) : null, props.actionLabel && props.onAction ? h("button", {
		type: "button",
		class: buttonClass("primary"),
		onClick: props.onAction
	}, props.actionLabel) : null);
}
function SkeletonVisual(kind = "text") {
	return h("div", {
		class: skeletonClass(kind),
		"data-skeleton": kind,
		"aria-hidden": "true"
	});
}
function ErrorVisual(props) {
	const adviceKey = props.adviceKey && props.adviceKey.length > 0 ? props.adviceKey : ERROR_DEFAULT_ADVICE_KEY;
	return h("div", {
		class: STATE.error,
		role: "alert",
		"data-state": "error"
	}, props.title ? h("p", { class: STATE.errorTitle }, props.title) : null, h("p", { class: STATE.errorReason }, props.reason), h("p", {
		class: STATE.errorAdvice,
		"data-advice-key": adviceKey
	}, props.advice ?? adviceKey), props.onRetry && props.retryLabel ? h("button", {
		type: "button",
		class: `${buttonClass("ghost")} ${STATE.errorRetry}`,
		onClick: props.onRetry
	}, props.retryLabel) : null);
}
function statesCss() {
	const v = VISUAL;
	const rules = [];
	const add = (selector, body) => {
		rules.push(`${selector}{${body}}`);
	};
	add(`.${STATE.empty}`, `box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${v.space[8]};min-height:160px;padding:${v.space[24]} ${v.space[12]};text-align:center`);
	add(`.${STATE.emptyIcon}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:${v.radius.pill};background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.10));color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));font-size:${v.type.lg};line-height:${v.line.xl}`);
	add(`.${STATE.emptyTitle}`, `margin:0;font-size:${v.type.md};font-weight:${v.weight.semibold};line-height:${v.line.md};color:var(--dsw-alias-label-primary, inherit)`);
	add(`.${STATE.emptyHint}`, `margin:0;max-width:360px;font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))`);
	add(`.${STATE.error}`, `box-sizing:border-box;display:flex;flex-direction:column;align-items:flex-start;gap:${v.space[6]};padding:${v.space[16]};border:1px solid var(--dsw-alias-state-error-primary, rgba(245,108,108,.45));border-radius:${v.radius.md};background:var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.10))`);
	add(`.${STATE.errorTitle}`, `margin:0;font-size:${v.type.base};font-weight:${v.weight.semibold};line-height:${v.line.base};color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95))`);
	add(`.${STATE.errorReason}`, `margin:0;font-size:${v.type.base};line-height:${v.line.base};color:var(--dsw-alias-label-primary, inherit);word-break:break-word`);
	add(`.${STATE.errorAdvice}`, `margin:0;font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))`);
	add(`.${STATE.errorRetry}`, "align-self:flex-start");
	return assertNoRawColor(rules.join("\n"));
}
const STATES_CSS = statesCss();

//#endregion
//#region src/core/ids.ts
/**
* Ids and key-safety helpers.
*
* `sanitizeId` is the single gate for every persisted identifier. Note the
* explicit proto-key denylist: `__proto__` matches the character class, and an
* id is only ever stored as a VALUE, but defense in depth is cheap here — a
* denylisted id can never drift into a record-key position through a future
* refactor.
*/
const ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
/** Keys that must never become own-properties via assignment (proto pollution). */
const UNSAFE_KEYS = new Set([
	"__proto__",
	"constructor",
	"prototype"
]);
function sanitizeId(raw) {
	if (typeof raw !== "string") return null;
	const trimmed = raw.trim();
	if (!ID_RE.test(trimmed)) return null;
	if (UNSAFE_KEYS.has(trimmed.toLowerCase())) return null;
	return trimmed;
}
function isUnsafeKey(key) {
	return UNSAFE_KEYS.has(key);
}
/**
* Assign `key` onto a plain object only when the key is safe. Returns whether
* the assignment happened. Used for every dynamic-key write (toolPermissions,
* env, headers) so a hostile import can never reach the prototype machinery —
* `obj[key] = v` with key `__proto__` silently mutates the prototype instead
* of creating an own property.
*/
function safeAssign(target, key, value) {
	if (isUnsafeKey(key)) return false;
	Object.defineProperty(target, key, {
		value,
		writable: true,
		enumerable: true,
		configurable: true
	});
	return true;
}
/** Deep check: does any reachable own key of this parsed JSON value look like a proto key? */
function hasUnsafeKeyDeep(value, depth = 0) {
	if (depth > 8 || value === null || typeof value !== "object") return false;
	if (Array.isArray(value)) return value.some((item) => hasUnsafeKeyDeep(item, depth + 1));
	for (const key of Object.keys(value)) {
		if (isUnsafeKey(key)) return true;
		if (hasUnsafeKeyDeep(value[key], depth + 1)) return true;
	}
	return false;
}

//#endregion
//#region src/market/catalog.ts
const TRANSPORTS = new Set(["stdio", "streamable-http"]);
const AUTH_MODES = new Set(["none", "bearer"]);
const ENV_KEY$1 = /^[A-Za-z_][A-Za-z0-9_]*$/;
const HEADER_KEY$1 = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
const MAX_ENTRIES = 512;
const MAX_LIST = 64;
const LOCALE_KEY = /^[a-z]{2}(-[A-Z]{2})?$/;
const I18N_MAX_LOCALES = 64;
const I18N_TEXT_MAX = {
	name: 80,
	summary: 320,
	description: 4e3
};
const I18N_TAG_ITEM_MAX = 64;
const I18N_TAG_LIST_MAX = 64;
function obj(value) {
	return value !== null && typeof value === "object" && !Array.isArray(value) ? value : null;
}
function str$1(value, max) {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	return trimmed.length <= max ? trimmed : null;
}
function stringMap(value, keyPattern) {
	if (value === void 0 || value === null) return {};
	const record = obj(value);
	if (!record) return null;
	const keys = Object.keys(record);
	if (keys.length > MAX_LIST) return null;
	const out = {};
	for (const key of keys) {
		if (!keyPattern.test(key)) return null;
		const val = record[key];
		if (typeof val !== "string" || val.length > 4096) return null;
		safeAssign(out, key, val);
	}
	return out;
}
function stringList(value, itemMax, listMax) {
	if (value === void 0 || value === null) return [];
	if (!Array.isArray(value) || value.length > listMax) return null;
	const out = [];
	for (const item of value) {
		if (typeof item !== "string") return null;
		const trimmed = item.trim();
		if (trimmed === "" || trimmed.length > itemMax) return null;
		out.push(trimmed);
	}
	return out;
}
function httpUrl(value) {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	if (trimmed === "" || trimmed.length > 2048) return null;
	try {
		const parsed = new URL(trimmed);
		return parsed.protocol === "https:" || parsed.protocol === "http:" ? trimmed : null;
	} catch {
		return null;
	}
}
/** Normalize one locale bucket: invalid or over-limit fields are dropped, never the entry. */
function catalogText$1(value) {
	const rec = obj(value);
	if (!rec) return null;
	const out = {};
	for (const field of [
		"name",
		"summary",
		"description"
	]) {
		if (rec[field] === void 0 || rec[field] === null) continue;
		const text = str$1(rec[field], I18N_TEXT_MAX[field]);
		if (text !== null && text !== "") out[field] = text;
	}
	if (rec.tags !== void 0 && rec.tags !== null) {
		const tags = stringList(rec.tags, I18N_TAG_ITEM_MAX, I18N_TAG_LIST_MAX);
		if (tags !== null && tags.length > 0) out.tags = tags;
	}
	return Object.keys(out).length > 0 ? out : null;
}
/** Normalize the optional i18n map. Bad locale keys/buckets are skipped silently. */
function i18nMap(value) {
	const rec = obj(value);
	if (!rec) return null;
	const out = {};
	for (const key of Object.keys(rec)) {
		if (Object.keys(out).length >= I18N_MAX_LOCALES) break;
		if (!LOCALE_KEY.test(key)) continue;
		const text = catalogText$1(rec[key]);
		if (text) safeAssign(out, key, text);
	}
	return Object.keys(out).length > 0 ? out : null;
}
function normalizeEntry(raw) {
	const rec = obj(raw);
	if (!rec) return null;
	const id = sanitizeId(rec.id);
	if (!id) return null;
	const name$1 = str$1(rec.name, 128);
	const vendor = str$1(rec.vendor, 128);
	const summary = str$1(rec.summary, 320);
	const category = str$1(rec.category, 80);
	if (!name$1 || !vendor || !summary || !category) return null;
	const description = rec.description === void 0 || rec.description === null ? summary : str$1(rec.description, 8e3);
	if (description === null || description === "") return null;
	const transport = typeof rec.transport === "string" && TRANSPORTS.has(rec.transport) ? rec.transport : null;
	if (!transport) return null;
	const authRaw = rec.auth === void 0 || rec.auth === null ? "none" : rec.auth;
	if (typeof authRaw !== "string" || !AUTH_MODES.has(authRaw)) return null;
	const auth = authRaw;
	const tags = stringList(rec.tags, 40, 24);
	if (!tags) return null;
	const published = rec.published === void 0 || rec.published === null ? "" : str$1(rec.published, 40);
	if (published === null) return null;
	const homepage = rec.homepage === void 0 || rec.homepage === null || rec.homepage === "" ? "" : httpUrl(rec.homepage);
	if (homepage === null) return null;
	const i18n = i18nMap(rec.i18n);
	if (transport === "streamable-http") {
		const url = httpUrl(rec.url);
		if (!url) return null;
		const headers = stringMap(rec.headers, HEADER_KEY$1);
		if (!headers) return null;
		return {
			id,
			name: name$1,
			vendor,
			summary,
			description,
			category,
			tags,
			featured: rec.featured === true,
			published,
			homepage,
			transport,
			url,
			command: "",
			args: [],
			headers,
			auth,
			env: {},
			...i18n ? { i18n } : {}
		};
	}
	const command = str$1(rec.command, 512);
	if (!command) return null;
	const args = stringList(rec.args, 512, MAX_LIST);
	if (!args) return null;
	if (/\s/.test(command) && args.length === 0) return null;
	const env = stringMap(rec.env, ENV_KEY$1);
	if (!env) return null;
	return {
		id,
		name: name$1,
		vendor,
		summary,
		description,
		category,
		tags,
		featured: rec.featured === true,
		published,
		homepage,
		transport,
		url: "",
		command,
		args,
		headers: {},
		auth,
		env,
		...i18n ? { i18n } : {}
	};
}
/** Validate untrusted catalog input. Malformed or duplicate-id entries are dropped and counted. */
function validateCatalog(raw) {
	const root = obj(raw);
	const list = Array.isArray(raw) ? raw : Array.isArray(root?.entries) ? root.entries : [];
	if (list.length > MAX_ENTRIES) return {
		entries: [],
		dropped: list.length
	};
	const entries = [];
	const seen = /* @__PURE__ */ new Set();
	let dropped = 0;
	for (const item of list) {
		const entry = normalizeEntry(item);
		if (!entry || seen.has(entry.id)) {
			dropped += 1;
			continue;
		}
		seen.add(entry.id);
		entries.push(entry);
	}
	return {
		entries,
		dropped
	};
}
function categoryCounts(entries) {
	const counts = {};
	for (const entry of entries) safeAssign(counts, entry.category, (counts[entry.category] ?? 0) + 1);
	return counts;
}
function listCatalog(entries, options = {}) {
	const query = (options.query ?? "").trim().toLowerCase();
	const category = (options.category ?? "").trim();
	return entries.filter((entry) => {
		if (category !== "" && category !== "all" && entry.category !== category) return false;
		if (query === "") return true;
		return [
			entry.name,
			entry.vendor,
			entry.summary,
			entry.description,
			entry.category,
			...entry.tags
		].join(" ").toLowerCase().includes(query);
	});
}
function isConnectable(entry) {
	if (!entry) return false;
	if (entry.auth !== "none" && entry.auth !== "bearer") return false;
	if (entry.transport === "streamable-http") return httpUrl(entry.url) !== null;
	if (entry.transport === "stdio") return typeof entry.command === "string" && entry.command.trim() !== "";
	return false;
}
/** Map a validated catalog entry to the raw connector draft consumed by add. */
function entryToConnector(entry, token = "") {
	return {
		name: entry.name,
		transport: entry.transport,
		url: entry.url,
		command: entry.command,
		args: [...entry.args],
		env: { ...entry.env },
		headers: { ...entry.headers },
		authType: entry.auth,
		authToken: entry.auth === "bearer" ? token : ""
	};
}
const BUNDLED_CATALOG = validateCatalog([
	{
		id: "filesystem",
		name: "Filesystem",
		vendor: "Model Context Protocol",
		i18n: { zh: {
			name: "文件系统",
			summary: "在明确允许的目录内读取、搜索和编辑文件。",
			description: "官方本地文件系统 MCP 服务器。通过 npx 运行，提供文件读取、写入、目录浏览与搜索，所有操作仅限参数指定的目录。",
			tags: [
				"文件",
				"本地",
				"官方"
			]
		} },
		summary: "Read, search and edit files inside directories you explicitly allow.",
		description: "Official local filesystem MCP server. It runs through npx and exposes file reads, writes, directory listing and search bounded to the directories passed as arguments.",
		category: "开发工具",
		tags: [
			"files",
			"local",
			"official"
		],
		featured: true,
		published: "2026-12-17",
		homepage: "https://github.com/modelcontextprotocol/servers",
		transport: "stdio",
		command: "npx",
		args: [
			"-y",
			"@modelcontextprotocol/server-filesystem",
			"."
		],
		auth: "none"
	},
	{
		id: "memory",
		name: "Memory",
		vendor: "Model Context Protocol",
		i18n: { zh: {
			name: "记忆",
			summary: "跨会话保留的持久化知识图谱记忆。",
			description: "官方知识图谱记忆服务器。在本地存储实体、关系与观察记录，后续会话无需重述上下文即可回忆。",
			tags: [
				"记忆",
				"知识图谱",
				"官方"
			]
		} },
		summary: "Persistent knowledge graph memory that survives across conversations.",
		description: "Official knowledge-graph memory server. Store entities, relations and observations locally so later sessions can recall them without restating context.",
		category: "效率工具",
		tags: [
			"memory",
			"knowledge-graph",
			"official"
		],
		featured: true,
		published: "2026-12-17",
		homepage: "https://github.com/modelcontextprotocol/servers",
		transport: "stdio",
		command: "npx",
		args: ["-y", "@modelcontextprotocol/server-memory"],
		auth: "none"
	},
	{
		id: "sequential-thinking",
		name: "Sequential Thinking",
		vendor: "Model Context Protocol",
		i18n: { zh: {
			name: "顺序思考",
			summary: "可修订、可分支的结构化逐步推理。",
			description: "官方顺序思考服务器。将难题拆解为带编号的思考步骤，修订先前的步骤，并在给出最终答案前探索替代分支。",
			tags: [
				"推理",
				"规划",
				"官方"
			]
		} },
		summary: "Structured step-by-step reasoning with revision and branching.",
		description: "Official sequential thinking server. Break a hard problem into numbered thoughts, revise earlier steps, and explore alternative branches before committing to an answer.",
		category: "效率工具",
		tags: [
			"reasoning",
			"planning",
			"official"
		],
		featured: false,
		published: "2026-12-17",
		homepage: "https://github.com/modelcontextprotocol/servers",
		transport: "stdio",
		command: "npx",
		args: ["-y", "@modelcontextprotocol/server-sequential-thinking"],
		auth: "none"
	},
	{
		id: "playwright",
		name: "Playwright",
		vendor: "Microsoft",
		i18n: { zh: {
			name: "Playwright 浏览器",
			summary: "驱动真实浏览器：导航、检查页面、点击、输入和截图。",
			description: "Playwright MCP 通过无障碍快照为智能体提供浏览器自动化能力。适用于验证 Web 界面、复现点击和提取页面状态，无需脆弱的 CSS 选择器。",
			tags: [
				"浏览器",
				"测试",
				"自动化"
			]
		} },
		summary: "Drive a real browser: navigate, inspect pages, click, type and screenshot.",
		description: "Playwright MCP gives agents browser automation through accessibility snapshots. Useful for verifying web UIs, reproducing clicks and extracting page state without fragile selectors.",
		category: "开发工具",
		tags: [
			"browser",
			"testing",
			"automation"
		],
		featured: false,
		published: "2026-12-17",
		homepage: "https://github.com/microsoft/playwright-mcp",
		transport: "stdio",
		command: "npx",
		args: ["-y", "@playwright/mcp@latest"],
		auth: "none"
	},
	{
		id: "context7",
		name: "Context7",
		vendor: "Upstash",
		i18n: { zh: {
			name: "Context7 文档",
			summary: "为编程智能体提供最新的库文档与代码示例。",
			description: "Context7 解析库名称并返回当前文档与代码片段，减少基于过时训练数据得出的回答。此预设使用托管的 streamable HTTP 端点；基本使用无需账号。",
			tags: [
				"文档",
				"编程",
				"远程"
			]
		} },
		summary: "Up-to-date library documentation and code examples for coding agents.",
		description: "Context7 resolves a library name and returns current documentation and snippets, reducing answers built on stale training data. This preset uses the hosted streamable HTTP endpoint; no account is required for basic use.",
		category: "知识检索",
		tags: [
			"docs",
			"coding",
			"remote"
		],
		featured: true,
		published: "2026-12-17",
		homepage: "https://context7.com",
		transport: "streamable-http",
		url: "https://mcp.context7.com/mcp",
		auth: "none"
	},
	{
		id: "deepwiki",
		name: "DeepWiki",
		vendor: "Devin",
		i18n: { zh: {
			name: "DeepWiki 仓库百科",
			summary: "就任意公开 GitHub 仓库提问，并阅读生成的文档。",
			description: "DeepWiki MCP 将 GitHub 仓库映射为可搜索的生成式文档与有源码依据的回答。托管端点通过 streamable HTTP 运行，基本查询无需令牌。",
			tags: [
				"GitHub",
				"文档",
				"远程"
			]
		} },
		summary: "Ask questions about any public GitHub repository and read generated docs.",
		description: "DeepWiki MCP maps a GitHub repository to searchable generated documentation and source-grounded answers. The hosted endpoint runs over streamable HTTP and basic queries need no token.",
		category: "知识检索",
		tags: [
			"github",
			"docs",
			"remote"
		],
		featured: false,
		published: "2026-12-17",
		homepage: "https://deepwiki.com",
		transport: "streamable-http",
		url: "https://mcp.deepwiki.com/mcp",
		auth: "none"
	}
]).entries;

//#endregion
//#region src/market/catalog-text.ts
function normalizeTag(value) {
	return typeof value === "string" ? value.trim().replace(/_/g, "-").toLowerCase() : "";
}
/** Exact tag first, then its base language, then any regional variant of that base. */
function localeBucket(i18n, lang$1) {
	if (!i18n) return void 0;
	const tag = normalizeTag(lang$1);
	if (tag === "") return void 0;
	const keys = Object.keys(i18n);
	const base = tag.split("-")[0] ?? tag;
	const wanted = tag === base ? [base] : [tag, base];
	for (const candidate of wanted) {
		const hit = keys.find((key) => key.toLowerCase() === candidate);
		if (hit !== void 0) return i18n[hit];
	}
	if (tag === base) {
		const hit = keys.find((key) => key.toLowerCase().split("-")[0] === base);
		if (hit !== void 0) return i18n[hit];
	}
}
function filled(value) {
	return typeof value === "string" && value.trim() !== "";
}
/** Resolve one entry's displayed copy for a UI language; missing fields fall back independently. */
function catalogText(entry, lang$1) {
	const bucket = localeBucket(entry.i18n, lang$1);
	return {
		name: bucket && filled(bucket.name) ? bucket.name : entry.name,
		summary: bucket && filled(bucket.summary) ? bucket.summary : entry.summary,
		description: bucket && filled(bucket.description) ? bucket.description : entry.description,
		tags: bucket && Array.isArray(bucket.tags) && bucket.tags.length > 0 ? [...bucket.tags] : [...entry.tags],
		localized: bucket !== void 0 && (filled(bucket.name) || filled(bucket.summary) || filled(bucket.description) || Array.isArray(bucket.tags) && bucket.tags.length > 0)
	};
}

//#endregion
//#region src/client/views/market.ts
/** Group entries by category, preserving first-seen category and entry order. */
function marketGroups(entries) {
	const map = /* @__PURE__ */ new Map();
	for (const entry of entries) {
		const bucket = map.get(entry.category);
		if (bucket) bucket.push(entry);
		else map.set(entry.category, [entry]);
	}
	return [...map].map(([category, list]) => ({
		category,
		entries: list,
		count: list.length
	}));
}
const MARKET_LABELS_ZH = {
	marketTab: "市场",
	connectedTab: "已连接",
	segmentsLabel: "连接器分段",
	searchPlaceholder: "搜索连接器或场景…",
	refresh: "刷新",
	all: "全部",
	recommended: "推荐",
	showAll: "查看全部 {count} 个",
	groupCount: "{count} 个",
	categoriesLabel: "分类",
	sourceBundled: "内置目录",
	sourceRemote: "远程目录",
	loading: "正在加载连接器市场…",
	loadErrorTitle: "连接器市场加载失败",
	errorAdvice: "检查网络或 catalogUrl 配置后重试；内置目录仍可离线使用。",
	retry: "重试",
	emptyTitle: "市场里还没有可用的连接器",
	emptyHint: "配置远程目录源（catalogUrl），或先手动添加一个连接器。",
	addConnector: "添加连接器",
	noMatchTitle: "没有匹配的连接器",
	noMatchHint: "换个关键词，或切回「全部」查看更多连接器。",
	connectedEmptyTitle: "还没有已连接的连接器",
	connectedEmptyHint: "到「市场」选一个连接器，连接后会出现在这里。",
	authNone: "无需认证",
	authBearer: "Bearer",
	connect: "连接",
	config: "配置",
	detail: "详情",
	tags: "标签",
	servers: "服务器",
	authMode: "认证方式",
	homepage: "主页",
	tokenLabel: "Bearer Token",
	tokenPlaceholder: "粘贴访问令牌（仅保存在本机连接器配置）",
	original: "原文"
};
const MARKET_GROUP_PREVIEW = 4;
function resolveLabels(labels) {
	return {
		...MARKET_LABELS_ZH,
		...labels ?? {}
	};
}
function withCount(template, count) {
	return template.replace(/\{count\}/g, String(count));
}
function initialOf(entry, displayName) {
	const name$1 = (displayName || entry.vendor || entry.id).trim();
	return name$1.length > 0 ? name$1.slice(0, 1).toUpperCase() : "?";
}
function authLabel(entry, labels) {
	return entry.auth === "bearer" ? labels.authBearer : labels.authNone;
}
function segmentButton(id, label, count, active, onPick) {
	return h("button", {
		type: "button",
		role: "tab",
		class: `${SKIN_MARKET.segment}${active ? " " + SKIN_MARKET.segmentActive : ""}`,
		"aria-selected": active ? "true" : "false",
		"data-action": `market-segment-${id}`,
		"data-count": String(count),
		onClick: () => {
			onPick?.(id);
		}
	}, label, h("span", { class: SKIN_MARKET.sectionCount }, String(count)));
}
function cardNode(entry, props, labels) {
	const copy = catalogText(entry, getLang());
	const untranslated = !copy.localized && getLang() !== "en";
	const connected = (props.connectedIds ?? []).includes(entry.id);
	const stop = (event) => {
		event?.stopPropagation?.();
	};
	const open = () => {
		props.onOpen?.(entry);
	};
	const primary = (event) => {
		stop(event);
		if (connected) {
			props.onConfig?.(entry.id);
			return;
		}
		if (entry.auth === "bearer" || !props.onConnect) {
			open();
			return;
		}
		props.onConnect(entry, "");
	};
	return h("article", {
		class: `${SKIN_MARKET.card}${entry.featured ? " " + SKIN_MARKET.cardFeatured : ""}`,
		"data-entry": entry.id,
		"data-featured": entry.featured ? "true" : void 0,
		tabIndex: 0,
		"aria-label": copy.name,
		onClick: open,
		onKeyDown: (event) => {
			if (event?.key === "Enter" || event?.key === " ") {
				event.preventDefault?.();
				open();
			}
		}
	}, h("div", { class: SKIN_MARKET.cardHead }, h("span", {
		class: SKIN_MARKET.lead,
		"aria-hidden": "true"
	}, initialOf(entry, copy.name)), h("div", { class: SKIN_MARKET.cardTitles }, h("h3", {
		class: SKIN_MARKET.title,
		title: copy.name
	}, copy.name), h("p", { class: SKIN_MARKET.vendor }, entry.vendor))), h("p", { class: SKIN_MARKET.summary }, copy.summary), h("div", { class: SKIN_MARKET.badges }, h("span", {
		class: SKIN_MARKET.badge,
		"data-tone": "category",
		"data-badge": "category"
	}, entry.category), h("span", {
		class: SKIN_MARKET.badge,
		"data-tone": "auth",
		"data-badge": "auth"
	}, authLabel(entry, labels)), untranslated ? h("span", {
		class: SKIN_MARKET.badge,
		"data-badge": "original"
	}, labels.original) : null), h("div", { class: SKIN_MARKET.actions }, h("button", {
		type: "button",
		class: buttonClass("ghost"),
		"data-action": "market-detail",
		"data-entry": entry.id,
		onClick: (event) => {
			stop(event);
			open();
		}
	}, labels.detail), h("button", {
		type: "button",
		class: buttonClass("primary"),
		"data-action": connected ? "market-config" : "market-connect",
		"data-entry": entry.id,
		disabled: !isConnectable(entry) ? true : void 0,
		onClick: primary
	}, connected ? labels.config : labels.connect)));
}
function gridNode(entries, props, labels, group) {
	return h("div", {
		class: SKIN_MARKET.grid,
		"data-group": group
	}, ...entries.map((entry) => cardNode(entry, props, labels)));
}
function sectionNode(title, entries, props, labels, options = {}) {
	const preview = options.preview ?? MARKET_GROUP_PREVIEW;
	const shown = options.more ? entries.slice(0, Math.max(0, preview)) : entries;
	const moreNode = options.more && options.group !== void 0 ? h("button", {
		type: "button",
		class: SKIN_MARKET.sectionMore,
		"data-action": "market-show-all",
		"data-category": options.group,
		onClick: () => {
			(props.onShowAll ?? props.onCategory)?.(options.group);
		}
	}, withCount(labels.showAll, entries.length)) : null;
	return h("section", {
		class: SKIN_MARKET.section,
		"data-section": options.group ?? title
	}, h("div", { class: SKIN_MARKET.sectionHead }, h("h3", { class: SKIN_MARKET.sectionTitle }, title), h("span", { class: SKIN_MARKET.sectionCount }, withCount(labels.groupCount, entries.length)), moreNode), gridNode(shown, props, labels, options.group));
}
function MarketView(props) {
	const labels = resolveLabels(props.labels);
	const all = props.entries ?? [];
	const segment = props.segment ?? "market";
	const connectedIds = props.connectedIds ?? [];
	const segments = h("div", {
		class: SKIN_MARKET.segments,
		role: "tablist",
		"aria-label": labels.segmentsLabel
	}, segmentButton("market", labels.marketTab, all.length, segment === "market", props.onSegment), segmentButton("connected", labels.connectedTab, connectedIds.length, segment === "connected", props.onSegment));
	if (segment === "connected") return h("div", {
		class: SKIN_MARKET.root,
		"data-view": "market",
		"data-segment": "connected"
	}, segments, h("div", {
		class: SKIN_MARKET.content,
		"data-panel": "connected"
	}, props.connectedContent ?? EmptyVisual({
		title: labels.connectedEmptyTitle,
		hint: labels.connectedEmptyHint
	})));
	if (props.loading && all.length === 0) {
		const skeletons = Array.from({ length: 6 }, () => SkeletonVisual("card"));
		return h("div", {
			class: SKIN_MARKET.root,
			"data-view": "market",
			"data-segment": "market",
			"data-state": "loading"
		}, segments, h("div", {
			class: SKIN_MARKET.content,
			"data-panel": "market",
			role: "status",
			"aria-label": labels.loading
		}, h("div", {
			class: SKIN_MARKET.grid,
			"data-skeleton-count": "6"
		}, ...skeletons)));
	}
	const error = typeof props.error === "string" && props.error.length > 0 ? props.error : null;
	if (error && all.length === 0) return h("div", {
		class: SKIN_MARKET.root,
		"data-view": "market",
		"data-segment": "market",
		"data-state": "error"
	}, segments, h("div", {
		class: SKIN_MARKET.content,
		"data-panel": "market"
	}, ErrorVisual({
		title: labels.loadErrorTitle,
		reason: error,
		advice: labels.errorAdvice,
		retryLabel: labels.retry,
		onRetry: props.onRetry
	})));
	if (all.length === 0) return h("div", {
		class: SKIN_MARKET.root,
		"data-view": "market",
		"data-segment": "market",
		"data-state": "empty"
	}, segments, h("div", {
		class: SKIN_MARKET.content,
		"data-panel": "market"
	}, EmptyVisual({
		title: labels.emptyTitle,
		hint: labels.emptyHint,
		actionLabel: props.onAdd ? labels.addConnector : void 0,
		onAction: props.onAdd
	})));
	const query = props.query ?? "";
	const selected = props.category ?? "all";
	const counts = props.categories ?? categoryCounts(all);
	const chips = [
		{
			key: "all",
			label: labels.all,
			count: all.length
		},
		{
			key: "featured",
			label: labels.recommended,
			count: all.filter((entry) => entry.featured).length
		},
		...Object.keys(counts).map((category) => ({
			key: category,
			label: category,
			count: counts[category] ?? 0
		}))
	];
	const activeCategory = selected === "all" || selected === "featured" || Object.prototype.hasOwnProperty.call(counts, selected) ? selected : "all";
	let scoped = listCatalog(all, {
		query,
		category: activeCategory === "all" || activeCategory === "featured" ? "all" : activeCategory
	});
	if (activeCategory === "featured") scoped = scoped.filter((entry) => entry.featured);
	const search = h("input", {
		type: "search",
		class: SKIN_MARKET.search,
		value: query,
		placeholder: labels.searchPlaceholder,
		"aria-label": labels.searchPlaceholder,
		"data-action": "market-search",
		onInput: (event) => {
			props.onQuery?.(String(event?.target?.value ?? ""));
		},
		onChange: (event) => {
			props.onQuery?.(String(event?.target?.value ?? ""));
		}
	});
	const sourceLabel = props.source === "remote" ? labels.sourceRemote : props.source === "bundled" ? labels.sourceBundled : "";
	const toolbar = h("div", { class: SKIN_MARKET.toolbar }, search, h("button", {
		type: "button",
		class: buttonClass("ghost"),
		"data-action": "market-refresh",
		onClick: () => {
			props.onRefresh?.();
		}
	}, labels.refresh), sourceLabel ? h("span", {
		class: SKIN_MARKET.sectionCount,
		"data-role": "market-source"
	}, sourceLabel) : null);
	const chipRow = h("div", {
		class: SKIN_MARKET.chips,
		role: "group",
		"aria-label": labels.categoriesLabel
	}, ...chips.map((chip) => h("button", {
		type: "button",
		class: `${SKIN_MARKET.chip}${activeCategory === chip.key ? " " + SKIN_MARKET.chipActive : ""}`,
		"aria-pressed": activeCategory === chip.key ? "true" : "false",
		"data-action": `market-chip-${chip.key}`,
		"data-category": chip.key,
		"data-count": String(chip.count),
		onClick: () => {
			props.onCategory?.(chip.key);
		}
	}, chip.label, h("span", { class: SKIN_MARKET.sectionCount }, String(chip.count)))));
	const errorBanner = error ? ErrorVisual({
		title: labels.loadErrorTitle,
		reason: error,
		advice: labels.errorAdvice,
		retryLabel: labels.retry,
		onRetry: props.onRetry
	}) : null;
	const sections = [];
	if (scoped.length === 0) sections.push(EmptyVisual({
		title: labels.noMatchTitle,
		hint: labels.noMatchHint,
		actionLabel: activeCategory !== "all" && query === "" ? labels.all : void 0,
		onAction: activeCategory !== "all" && query === "" ? () => {
			props.onCategory?.("all");
		} : void 0
	}));
	else if (activeCategory === "featured") sections.push(sectionNode(labels.recommended, scoped, props, labels));
	else if (activeCategory !== "all") sections.push(sectionNode(activeCategory, scoped, props, labels, { group: activeCategory }));
	else {
		const featured = scoped.filter((entry) => entry.featured);
		if (featured.length > 0) sections.push(sectionNode(labels.recommended, featured, props, labels, { group: "featured" }));
		const preview = Number.isFinite(props.previewLimit) && (props.previewLimit ?? 0) > 0 ? props.previewLimit : MARKET_GROUP_PREVIEW;
		for (const group of marketGroups(scoped)) sections.push(sectionNode(group.category, group.entries, props, labels, {
			group: group.category,
			more: true,
			preview
		}));
	}
	return h("div", {
		class: SKIN_MARKET.root,
		"data-view": "market",
		"data-segment": "market"
	}, segments, h("div", {
		class: SKIN_MARKET.content,
		"data-panel": "market"
	}, errorBanner, toolbar, chipRow, ...sections));
}
/** Drawer body for one catalog entry (the panel wraps this in DrawerVisual). */
function MarketDetail(props) {
	const entry = props.entry;
	const labels = resolveLabels(props.labels);
	const copy = catalogText(entry, getLang());
	const untranslated = !copy.localized && getLang() !== "en";
	const token = props.token ?? "";
	const connected = props.connected === true;
	const needsToken = entry.auth === "bearer" && !connected;
	const disabled = !isConnectable(entry) || needsToken && token.trim() === "";
	const serverText = entry.transport === "streamable-http" ? entry.url : [entry.command, ...entry.args].filter(Boolean).join(" ");
	const liveConnect = () => {
		if (disabled) return;
		if (connected) {
			props.onConfig?.(entry.id);
			return;
		}
		props.onConnect?.(entry, token.trim());
	};
	const tokenRow = needsToken ? h("label", { class: SKIN_MARKET.tokenRow }, h("span", { class: SKIN_MARKET.detailLabel }, labels.tokenLabel), h("input", {
		type: "password",
		class: SKIN_MARKET.tokenInput,
		value: token,
		placeholder: labels.tokenPlaceholder,
		"aria-label": labels.tokenLabel,
		autocomplete: "off",
		"data-action": "market-token",
		onInput: (event) => {
			props.onToken?.(String(event?.target?.value ?? ""));
		},
		onChange: (event) => {
			props.onToken?.(String(event?.target?.value ?? ""));
		}
	})) : null;
	return h("div", {
		class: SKIN_MARKET.detail,
		"data-market-detail": entry.id,
		"data-auth": entry.auth,
		"data-connected": connected ? "true" : "false"
	}, h("div", { class: SKIN_MARKET.detailMeta }, h("span", {
		class: SKIN_MARKET.badge,
		"data-tone": "category"
	}, entry.category), h("span", {
		class: SKIN_MARKET.badge,
		"data-tone": "auth"
	}, authLabel(entry, labels)), untranslated ? h("span", {
		class: SKIN_MARKET.badge,
		"data-badge": "original"
	}, labels.original) : null, h("span", {}, entry.vendor)), h("p", { class: SKIN_MARKET.detailDesc }, copy.description), copy.tags.length > 0 ? h("div", { class: SKIN_MARKET.detailSection }, h("p", { class: SKIN_MARKET.detailLabel }, labels.tags), h("div", { class: SKIN_MARKET.detailTags }, ...copy.tags.map((tag) => h("span", { class: SKIN_MARKET.tag }, tag)))) : null, h("div", { class: SKIN_MARKET.detailSection }, h("p", { class: SKIN_MARKET.detailLabel }, labels.servers), h("div", { class: SKIN_MARKET.detailServers }, h("code", {
		class: SKIN_MARKET.server,
		"data-transport": entry.transport
	}, serverText))), h("div", { class: SKIN_MARKET.detailSection }, h("p", { class: SKIN_MARKET.detailLabel }, labels.authMode), h("p", {
		class: SKIN_MARKET.detailValue,
		"data-auth-mode": entry.auth
	}, authLabel(entry, labels))), entry.homepage !== "" ? h("div", { class: SKIN_MARKET.detailSection }, h("p", { class: SKIN_MARKET.detailLabel }, labels.homepage), h("a", {
		class: SKIN_MARKET.detailValue,
		href: entry.homepage,
		target: "_blank",
		rel: "noreferrer noopener"
	}, entry.homepage)) : null, tokenRow, props.error ? ErrorVisual({
		reason: props.error,
		advice: labels.errorAdvice
	}) : null, h("div", { class: SKIN_MARKET.detailActions }, h("button", {
		type: "button",
		class: buttonClass("primary"),
		"data-action": connected ? "market-config" : "market-connect",
		"data-entry": entry.id,
		disabled: disabled || props.busy === true ? true : void 0,
		onClick: liveConnect
	}, connected ? labels.config : labels.connect)));
}

//#endregion
//#region src/client/visual/primitive-inject.ts
const PRIMITIVES_STYLE_ID = "mcr-v2-primitives-style";
const injected$9 = /* @__PURE__ */ new WeakMap();
/** Inject the primitive stylesheet once per document; disposers are idempotent and ref-counted. */
function injectPrimitivesStyles(doc) {
	const host = doc ?? globalThis.document;
	if (!host || typeof host.createElement !== "function" || !host.head) return () => {};
	const key = host;
	let live = injected$9.get(key);
	if (!live) {
		const node = host.createElement("style");
		node.id = PRIMITIVES_STYLE_ID;
		node.textContent = primitivesCss();
		host.head.appendChild(node);
		live = {
			node,
			refs: 0
		};
		injected$9.set(key, live);
	}
	const record = live;
	record.refs += 1;
	let released = false;
	return () => {
		if (released) return;
		released = true;
		record.refs -= 1;
		if (record.refs > 0) return;
		injected$9.delete(key);
		try {
			const parent = record.node.parentNode;
			if (parent && typeof parent.removeChild === "function") parent.removeChild(record.node);
		} catch {}
	};
}

//#endregion
//#region src/client/views/diagnostics.ts
const PHASE_FILTERS = [
	"all",
	"down",
	"unknown",
	"ready"
];
/** The code the host uses for a connector that has never been probed. */
const UNPROBED_CODE = "E_UNPROBED";
function finiteTime(value) {
	return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}
/** The detail object, or null when the row carries none. */
function probeDetail(row) {
	const probe = row.probe;
	return probe !== null && typeof probe === "object" ? probe : null;
}
/** Display label, falling back to the id so a row is never nameless. */
function rowLabel$3(row) {
	return row.name && row.name.length > 0 ? row.name : row.id;
}
/** Fail-closed phase: anything this build cannot read as ready or down is unknown. */
function phaseOf(row) {
	const detail = probeDetail(row);
	if (detail === null) return "unknown";
	if (detail.phase === "ready") {
		const code = detail.code;
		return typeof code === "string" && code !== "" ? "unknown" : "ready";
	}
	return detail.phase === "down" ? "down" : "unknown";
}
function phaseTone(phase) {
	return phase === "ready" ? "ok" : phase === "down" ? "err" : "warn";
}
function phaseLabel(phase) {
	return t(phase === "ready" ? "diagPhaseReady" : phase === "down" ? "diagPhaseDown" : "diagPhaseUnknown");
}
function stageLabel(key) {
	return t(key === "probe" ? "diagStageProbe" : key === "handshake" ? "diagStageHandshake" : "diagStageReady");
}
function stageStateLabel(state) {
	return t(state === "done" ? "diagStageDone" : state === "failed" ? "diagStageFailed" : state === "pending" ? "diagStagePending" : "diagStageUnknown");
}
/** A failed stage is an error, never a warning: it is a verdict, not a doubt. */
function stageTone(state) {
	if (state === "done") return "ok";
	if (state === "failed") return "err";
	if (state === "pending") return "idle";
	return "warn";
}
/**
* The three-step timeline. A handshake verdict (ready or down) proves the
* probe ran; without one, an unprobed connector stays `pending` and any other
* unknown stays `unknown` — never `done`.
*/
function stageStates(row) {
	const detail = probeDetail(row);
	const phase = phaseOf(row);
	return [
		{
			key: "probe",
			state: phase === "ready" || phase === "down" ? "done" : detail === null || detail.code === UNPROBED_CODE ? "pending" : "unknown"
		},
		{
			key: "handshake",
			state: phase === "ready" ? "done" : phase === "down" ? "failed" : "unknown"
		},
		{
			key: "ready",
			state: phase === "ready" ? "done" : phase === "down" ? "pending" : "unknown"
		}
	];
}
/** How long ago a stamp was taken, in the loosest useful unit. */
function ageLabel(at, now) {
	const stamp = finiteTime(at);
	if (stamp === null) return t("diagNever");
	const delta = Math.max(0, now - stamp);
	if (delta < 6e4) return t("diagJustNow");
	if (delta < 36e5) return t("diagAgeMinutes", { n: Math.round(delta / 6e4) });
	if (delta < 864e5) return t("diagAgeHours", { n: Math.round(delta / 36e5) });
	return t("diagAgeDays", { n: Math.round(delta / 864e5) });
}
/** The operator-facing suggestion; a missing one is said out loud, never guessed. */
function suggestionOf(row) {
	const detail = probeDetail(row);
	const suggestion = detail === null ? void 0 : detail.suggestion;
	return typeof suggestion === "string" && suggestion.length > 0 ? suggestion : t("diagNoSuggestion");
}
/** The failure code, or null when the row carries none. */
function codeOf(row) {
	const detail = probeDetail(row);
	const code = detail === null ? void 0 : detail.code;
	return typeof code === "string" && code !== "" ? code : null;
}
/** Last successful handshake stamp, or null. */
function lastSuccessOf(row) {
	const detail = probeDetail(row);
	return detail === null ? null : finiteTime(detail.lastSuccessAt);
}
/** When the outcome was taken, or null. */
function checkedAtOf(row) {
	const detail = probeDetail(row);
	return detail === null ? null : finiteTime(detail.checkedAt);
}
/** Filter by phase; 'all' (or anything unrecognised) keeps every row. */
function filterDiagnostics(rows, phase = "all") {
	if (phase === "all") return [...rows];
	return rows.filter((row) => phaseOf(row) === phase);
}
/** The ones that need a human first: down, then unknown, then ready (stable). */
function sortDiagnostics(rows) {
	const rank = (row) => {
		const phase = phaseOf(row);
		return phase === "down" ? 0 : phase === "unknown" ? 1 : 2;
	};
	return rows.map((row, index) => ({
		row,
		index,
		rank: rank(row)
	})).sort((a, b) => a.rank - b.rank || a.index - b.index).map((entry) => entry.row);
}
function countPhases(rows) {
	const counts = {
		ready: 0,
		down: 0,
		unknown: 0,
		total: rows.length
	};
	for (const row of rows) counts[phaseOf(row)] += 1;
	return counts;
}
/** One connector: verdict, timeline, code, next action, ages and the re-probe button. */
function DiagnosticsItem(row, props) {
	const now = props.now ?? Date.now();
	const phase = phaseOf(row);
	const tone = phaseTone(phase);
	const code = codeOf(row);
	const steps = stageStates(row);
	return h("div", {
		class: CLASS.row,
		"data-tone": tone,
		"data-id": row.id,
		"data-phase": phase
	}, h("span", {
		class: CLASS.state,
		"data-tone": tone
	}, txt(phaseLabel(phase))), h("span", { class: CLASS.title }, txt(rowLabel$3(row))), code === null ? null : h("span", { class: CLASS.badge }, txt(code)), h("div", { class: CLASS.body }, h("ul", { class: CLASS.list }, ...steps.map((step) => h("li", {
		class: CLASS.row,
		"data-stage": step.key,
		"data-stage-state": step.state,
		"data-tone": stageTone(step.state)
	}, h("span", { class: CLASS.state }, txt(stageLabel(step.key))), h("span", { class: CLASS.sub }, txt(stageStateLabel(step.state)))))), h("p", { class: CLASS.sub }, txt(suggestionOf(row))), h("p", { class: CLASS.sub }, txt(`${t("diagLastSuccess", { age: ageLabel(lastSuccessOf(row), now) })} · ${t("diagChecked", { age: ageLabel(checkedAtOf(row), now) })}`)), h("button", {
		class: CLASS.chip,
		type: "button",
		"data-action": "probe",
		"aria-label": `${t("diagReprobe")} ${rowLabel$3(row)}`,
		onClick: () => props.onProbe?.(row.id)
	}, txt(t("diagReprobe")))));
}
/** The whole tab: phase chips with counts, the probe-all action, and every row. */
function Diagnostics(props) {
	const { snapshot } = props;
	if (snapshot.damaged) return h("div", { class: CLASS.root }, ErrorState({ message: snapshot.damaged }));
	if (snapshot.loading && snapshot.rows.length === 0) return h("div", { class: CLASS.root }, LoadingState());
	if (snapshot.error && snapshot.rows.length === 0) return h("div", { class: CLASS.root }, ErrorState({ message: snapshot.error }));
	const counts = countPhases(snapshot.rows);
	const phase = props.phase ?? "all";
	const rows = sortDiagnostics(filterDiagnostics(snapshot.rows, phase));
	const countOf = (key) => key === "all" ? counts.total : counts[key];
	const toolbar = h("div", { class: CLASS.toolbar }, ...PHASE_FILTERS.map((key) => h("button", {
		class: CLASS.chip,
		type: "button",
		"data-filter": key,
		"aria-pressed": phase === key ? "true" : "false",
		onClick: () => props.onPhase?.(key)
	}, txt(`${key === "all" ? t("diagFilterAll") : phaseLabel(key)} ${countOf(key)}`))), snapshot.rows.length === 0 ? null : h("button", {
		class: CLASS.chip,
		type: "button",
		"data-action": "probe-all",
		onClick: () => props.onProbeAll?.()
	}, txt(t("diagProbeAll"))));
	const body = rows.length === 0 ? EmptyState({
		message: snapshot.rows.length === 0 ? t("diagEmpty") : t("diagNoMatch"),
		hint: snapshot.rows.length === 0 ? t("diagEmptyHint") : void 0
	}) : h("div", { class: CLASS.list }, ...rows.map((row) => DiagnosticsItem(row, props)));
	return h("div", { class: CLASS.root }, toolbar, body);
}

//#endregion
//#region src/core/plain-http.ts
/**
* Broadest CIDR a user may grant. `/8` already covers a whole RFC1918 block;
* anything wider (notably `/0`) is a typo-shaped "allow everything" and is
* rejected rather than honoured.
*/
const MIN_ALLOWLIST_PREFIX = 8;
const OCTET = "(25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)";
const IPV4_RE = /* @__PURE__ */ new RegExp(`^${OCTET}\\.${OCTET}\\.${OCTET}\\.${OCTET}$`);
const CIDR_RE = /* @__PURE__ */ new RegExp(`^${OCTET}\\.${OCTET}\\.${OCTET}\\.${OCTET}/(\\d{1,2})$`);
const HOST_RE = /^[a-z0-9._-]+$/i;
/** `192.168.1.23` -> 3232235807; anything not a dotted-quad IPv4 -> null. */
function parseIpv4(host) {
	const m = IPV4_RE.exec(host);
	if (!m) return null;
	const parts = [
		m[1],
		m[2],
		m[3],
		m[4]
	];
	let n = 0;
	for (const p of parts) {
		const oct = Number(p);
		if (!Number.isFinite(oct) || oct > 255) return null;
		n = n * 256 + oct;
	}
	return n;
}
/** Hosts on the never-plaintext floor. Compared as raw hosts, not via the allowlist. */
function isForbiddenPlainHttpHost(host) {
	const h$1 = normalizeHost(host);
	if (h$1 === "0.0.0.0") return true;
	return h$1.startsWith("169.254.");
}
/**
* Loopback hosts, single source of truth. `model.ts` imports this for its own
* write-time rule so the dependency runs one way (policy -> model): a rule that
* lives in the validator and is re-implemented by the policy is how the two
* enforcement seams drift apart.
*/
function isLoopbackHost(hostname) {
	const h$1 = hostname.toLowerCase().replace(/\.$/, "");
	return h$1 === "localhost" || h$1 === "::1" || h$1 === "[::1]" || /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h$1);
}
/** Lowercase, drop the root-label dot and any IPv6 bracket pair. */
function normalizeHost(host) {
	return host.trim().toLowerCase().replace(/\.$/, "").replace(/^\[|\]$/g, "");
}
/** Validate one allowlist entry's shape: exact host, IPv4 CIDR (>= /8), or `*.suffix`. */
function checkAllowlistEntry(raw) {
	if (typeof raw !== "string") return {
		ok: false,
		code: "malformed-allowlist-entry",
		entry: String(raw ?? ""),
		reason: "entry is not a string"
	};
	const entry = raw.trim();
	if (entry === "") return {
		ok: false,
		code: "malformed-allowlist-entry",
		entry: raw,
		reason: "entry is empty"
	};
	if (entry.startsWith("*.")) {
		const suffix = entry.slice(2);
		if (suffix === "" || !HOST_RE.test(suffix)) return {
			ok: false,
			code: "malformed-allowlist-entry",
			entry,
			reason: "wildcard needs a suffix host, e.g. \"*.lan\""
		};
		return {
			ok: true,
			entry
		};
	}
	const cidr = CIDR_RE.exec(entry);
	if (cidr) {
		const prefix = Number(cidr[5]);
		if (prefix > 32) return {
			ok: false,
			code: "malformed-allowlist-entry",
			entry,
			reason: "IPv4 prefix exceeds 32"
		};
		if (prefix < MIN_ALLOWLIST_PREFIX) return {
			ok: false,
			code: "malformed-allowlist-entry",
			entry,
			reason: `IPv4 prefix must be /${MIN_ALLOWLIST_PREFIX} or narrower — a wider range is an "allow everything" typo`
		};
		return {
			ok: true,
			entry
		};
	}
	if (entry.includes("/")) return {
		ok: false,
		code: "malformed-allowlist-entry",
		entry,
		reason: "a \"/\" entry must be IPv4 CIDR like 192.168.1.0/24"
	};
	if (!HOST_RE.test(entry)) return {
		ok: false,
		code: "malformed-allowlist-entry",
		entry,
		reason: "expected a host, IPv4 CIDR, or \"*.suffix\""
	};
	return {
		ok: true,
		entry
	};
}
/** Deduped, trimmed, non-empty entries — what the runtime actually matches against. */
function normalizeAllowlist(entries) {
	if (!Array.isArray(entries)) return [];
	const out = [];
	for (const raw of entries) {
		if (typeof raw !== "string") continue;
		const e = raw.trim();
		if (e !== "" && !out.includes(e)) out.push(e);
	}
	return out;
}
/**
* Is this hostname granted a plaintext http connection?
* Short-circuit order is the policy: loopback (always fine) -> floor (never fine)
* -> exact host -> IPv4 CIDR -> `*.suffix`.
*/
function isAllowedPlainHttpHost(hostname, allowlist) {
	const host = normalizeHost(hostname);
	if (host === "") return false;
	if (isLoopbackHost(host)) return true;
	if (isForbiddenPlainHttpHost(host)) return false;
	for (const raw of allowlist) {
		const entry = raw.trim();
		if (entry === "") continue;
		if (entry.startsWith("*.")) {
			const suffix = normalizeHost(entry.slice(2));
			if (host.endsWith(`.${suffix}`)) return true;
			continue;
		}
		const cidr = CIDR_RE.exec(entry);
		if (cidr) {
			const base = parseIpv4(`${cidr[1]}.${cidr[2]}.${cidr[3]}.${cidr[4]}`);
			const prefix = Number(cidr[5]);
			if (base === null || prefix > 32) continue;
			const target = parseIpv4(host);
			if (target === null) continue;
			const mask = prefix === 0 ? 0 : 4294967295 << 32 - prefix >>> 0;
			if ((target & mask) >>> 0 === (base & mask) >>> 0) return true;
			continue;
		}
		if (normalizeHost(entry) === host) return true;
	}
	return false;
}
/**
* Does this connector target a NON-loopback plaintext http endpoint?
* Takes a string origin/URL (write path, display path) or a record shape.
* `https`/`wss` and stdio rows are never "plain http".
*/
function isPlainHttpTarget(target) {
	const value = (target ?? "").trim();
	if (!value.toLowerCase().startsWith("http://")) return false;
	let host;
	try {
		host = new URL(value).hostname;
	} catch {
		host = value.slice(7).split("/")[0]?.split(":")[0] ?? "";
	}
	if (host === "") return false;
	return !isLoopbackHost(host);
}
/** Record-shaped form of the same question, for the two enforcement seams. */
function isPlainHttpRecord(record) {
	return record.transport === "streamable-http" && isPlainHttpTarget(record.url);
}
/** The host a user would have to grant — echoed back in every rejection message. */
function hostOfPlainHttpTarget(target) {
	const value = (target ?? "").trim();
	try {
		return normalizeHost(new URL(value).hostname);
	} catch {
		return normalizeHost(value.replace(/^https?:\/\//, "").split("/")[0]?.split(":")[0] ?? value);
	}
}

//#endregion
//#region src/core/model.ts
/** Error carrying a stable code so UIs can translate without parsing prose. */
var McpRecordError = class extends Error {
	code;
	constructor(code, message) {
		super(message);
		this.code = code;
	}
};
const ENV_KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;
const HEADER_KEY = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
const PERMISSION_MODES$1 = new Set([
	"review-all",
	"allowlist",
	"allow-all"
]);
const TOOL_PERMISSIONS = new Set(["allow", "review"]);
const CAP = {
	id: 64,
	name: 128,
	url: 2048,
	command: 512,
	arg: 512,
	argsCount: 64,
	envEntries: 64,
	envValue: 4096,
	headerEntries: 64,
	token: 4096,
	toolName: 256
};
function normalizePermissionMode(value) {
	return typeof value === "string" && PERMISSION_MODES$1.has(value) ? value : "review-all";
}
/** Unknown values → undefined (caller falls back to the strictest default). */
function normalizeToolPermission(value) {
	return typeof value === "string" && TOOL_PERMISSIONS.has(value) ? value : void 0;
}
function str(value) {
	return typeof value === "string" ? value.trim() : "";
}
function stringRecord(value, keyPattern, errPrefix) {
	if (value === void 0 || value === null) return {};
	if (typeof value !== "object" || Array.isArray(value)) throw new McpRecordError("record-not-object", `${errPrefix} must be an object`);
	const source = value;
	const entries = Object.keys(source);
	if (entries.length > CAP.envEntries) throw new McpRecordError("too-many-entries", `${errPrefix} exceeds ${CAP.envEntries} entries`);
	const out = {};
	for (const key of entries) {
		if (isUnsafeKey(key) || !keyPattern.test(key)) throw new McpRecordError("invalid-key", `${errPrefix} has an invalid key: ${JSON.stringify(key.slice(0, 32))}`);
		const val = source[key];
		if (typeof val !== "string") throw new McpRecordError("value-not-string", `${errPrefix}.${key} must be a string`);
		if (val.length > CAP.envValue) throw new McpRecordError("value-too-long", `${errPrefix}.${key} exceeds ${CAP.envValue} chars`);
		safeAssign(out, key, val);
	}
	return out;
}
/**
* Normalize one raw connector value (settings row or import entry) into a
* ConnectorRecord. Throws McpRecordError with a stable code on any malformed
* input — this function NEVER silently drops or repairs user data.
*
* `plainHttpAllowlist` gates the NON-loopback plaintext http case only; absent
* or empty is the historical loopback-only rule. It is an early, actionable
* error surface — the enforcement boundary is `bridge.ts`, because a hand-edited
* registry.json reaches a record without ever passing through here.
*/
function normalizeConnectorInput(id, raw, opts) {
	const safeId = sanitizeId(id);
	if (!safeId) throw new McpRecordError("invalid-id", `connector id ${JSON.stringify(String(id ?? "").slice(0, 32))} is not a valid id ([a-zA-Z0-9_-]{1,64})`);
	if (raw === null || typeof raw !== "object" || Array.isArray(raw)) throw new McpRecordError("not-an-object", `connector "${safeId}" must be an object`);
	const rawRec = raw;
	const url = str(rawRec.url);
	const command = str(rawRec.command);
	const typeRaw = str(rawRec.transport) || str(rawRec.type);
	let transport;
	if (typeRaw === "stdio") transport = "stdio";
	else if (typeRaw === "streamable-http" || typeRaw === "streamableHttp" || typeRaw === "streamable-http" || typeRaw === "sse" || typeRaw === "http" || typeRaw === "remote") transport = "streamable-http";
	else if (url) transport = "streamable-http";
	else if (command) transport = "stdio";
	else throw new McpRecordError("no-target", `connector "${safeId}" has neither url nor command`);
	let args = [];
	if (rawRec.args !== void 0 && rawRec.args !== null) {
		if (!Array.isArray(rawRec.args)) throw new McpRecordError("args-not-array", `connector "${safeId}": args must be a JSON array of strings (got ${Array.isArray(rawRec.args) ? "array" : typeof rawRec.args}). A string like "-y mcp-server" is rejected because splitting it silently is how glued-args bugs are born — split it into ["-y", "mcp-server"].`);
		if (rawRec.args.length > CAP.argsCount) throw new McpRecordError("too-many-args", `connector "${safeId}": args exceeds ${CAP.argsCount} entries`);
		args = rawRec.args.map((item, i) => {
			if (typeof item !== "string") throw new McpRecordError("args-non-string", `connector "${safeId}": args[${i}] is ${typeof item}, expected string`);
			if (item.length > CAP.arg) throw new McpRecordError("arg-too-long", `connector "${safeId}": args[${i}] exceeds ${CAP.arg} chars`);
			return item;
		});
	}
	let finalUrl = "";
	let finalCommand = "";
	if (transport === "streamable-http") {
		if (!url) throw new McpRecordError("missing-url", `connector "${safeId}" is missing url`);
		if (url.length > CAP.url) throw new McpRecordError("url-too-long", `connector "${safeId}": url exceeds ${CAP.url} chars`);
		let parsed;
		try {
			parsed = new URL(url);
		} catch {
			throw new McpRecordError("invalid-url", `connector "${safeId}": url does not parse`);
		}
		if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new McpRecordError("url-scheme", `connector "${safeId}": only http/https urls are supported`);
		if (parsed.protocol === "http:" && !isLoopbackHost(parsed.hostname)) {
			const host = parsed.hostname;
			if (isForbiddenPlainHttpHost(host)) throw new McpRecordError("http-plain-forbidden", `connector "${safeId}": ${hostOfPlainHttpTarget(url)} is on the never-plaintext floor (link-local 169.254.0.0/16 and 0.0.0.0) and cannot be granted by plainHttpAllowlist`);
			if (!isAllowedPlainHttpHost(host, opts.plainHttpAllowlist ?? [])) throw new McpRecordError("http-non-loopback", `connector "${safeId}": plain http is only allowed for loopback hosts; use https, or add "${hostOfPlainHttpTarget(url)}" to plainHttpAllowlist to grant this host`);
		}
		finalUrl = url;
	} else {
		if (!command) throw new McpRecordError("missing-command", `connector "${safeId}" is missing command`);
		if (command.length > CAP.command) throw new McpRecordError("command-too-long", `connector "${safeId}": command exceeds ${CAP.command} chars`);
		if (/\s/.test(command) && args.length === 0) throw new McpRecordError("command-has-whitespace", `connector "${safeId}": command contains whitespace and args is empty. Put the executable in command and each argument in the args array — e.g. {"command": "npx", "args": ["-y", "mcp-server-example"]}.`);
		finalCommand = command;
	}
	const toolPermissions = {};
	if (rawRec.toolPermissions !== void 0 && rawRec.toolPermissions !== null) {
		if (typeof rawRec.toolPermissions !== "object" || Array.isArray(rawRec.toolPermissions)) throw new McpRecordError("policy-not-object", `connector "${safeId}": toolPermissions must be an object`);
		for (const [toolName, perm] of Object.entries(rawRec.toolPermissions)) {
			if (!toolName || toolName.length > CAP.toolName) continue;
			const normalized = normalizeToolPermission(perm);
			if (normalized === void 0) continue;
			safeAssign(toolPermissions, toolName, normalized);
		}
	}
	const authToken = str(rawRec.authToken) || str(rawRec.authorizationToken);
	if (authToken.length > CAP.token) throw new McpRecordError("token-too-long", `connector "${safeId}": auth token exceeds ${CAP.token} chars`);
	const authType = str(rawRec.authType) === "bearer" || authToken ? "bearer" : "none";
	const env = stringRecord(rawRec.env, ENV_KEY, `connector "${safeId}" env`);
	const headers = stringRecord(rawRec.headers, HEADER_KEY, `connector "${safeId}" headers`);
	const name$1 = str(rawRec.name) || safeId;
	if (name$1.length > CAP.name) throw new McpRecordError("name-too-long", `connector "${safeId}": name exceeds ${CAP.name} chars`);
	return {
		id: safeId,
		name: name$1,
		transport,
		url: finalUrl,
		command: finalCommand,
		args,
		cwd: str(rawRec.cwd),
		env,
		headers,
		authType,
		authToken,
		enabled: opts.provenance === "import" ? rawRec.enabled === true : rawRec.enabled !== false,
		pendingConfirmation: opts.provenance === "import" ? true : rawRec.pendingConfirmation === true,
		provenance: opts.provenance,
		permissionMode: normalizePermissionMode(rawRec.permissionMode),
		toolPermissions,
		trustReadOnlyHint: rawRec.trustReadOnlyHint === true,
		createdAt: opts.now,
		updatedAt: opts.now,
		schemaVersion: 1
	};
}

//#endregion
//#region src/io/import.ts
var McpImportError = class extends Error {
	connectorId;
	code;
	constructor(connectorId, code, message) {
		super(message);
		this.connectorId = connectorId;
		this.code = code;
	}
};
function importMcpJson(text, opts) {
	let parsed;
	try {
		parsed = JSON.parse(text);
	} catch (e) {
		throw new McpImportError("*", "invalid-json", `input is not valid JSON: ${e.message}`);
	}
	if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) throw new McpImportError("*", "not-an-object", "MCP JSON must be an object like {\"mcpServers\": {\"<id>\": {...}}}");
	const servers = parsed.mcpServers;
	if (servers === void 0 || servers === null || typeof servers !== "object" || Array.isArray(servers)) throw new McpImportError("*", "missing-mcpServers", "MCP JSON must contain a \"mcpServers\" object");
	if (hasUnsafeKeyDeep(servers)) throw new McpImportError("*", "proto-pollution", "input contains __proto__/constructor/prototype keys — rejected entirely");
	const entries = Object.entries(servers);
	if (entries.length === 0) throw new McpImportError("*", "empty", "mcpServers is empty — nothing to import");
	return { records: entries.map(([id, raw]) => normalizeConnectorInput(id, raw, {
		provenance: opts.provenance ?? "import",
		now: opts.now,
		plainHttpAllowlist: opts.plainHttpAllowlist
	})) };
}

//#endregion
//#region src/client/views/io.ts
const CONFLICT = "conflict";
/** The identity an import compares: stdio by command+args, remote by url. */
function recordFingerprint(record) {
	if (record.transport === "stdio") return `stdio:${record.command} ${record.args.join(" ")}`.trim();
	return `http:${record.url}`;
}
/** The same identity for a row that is already registered. */
function rowFingerprint(row) {
	return `${row.transport ?? ""}:${row.target ?? ""}`;
}
/**
* Validate pasted JSON without letting the host parser throw at the view.
*
* `now` is a parameter so a caller (and a test) can pin the record timestamps.
*/
function validateImport(text, now = Date.now()) {
	try {
		return {
			ok: true,
			records: importMcpJson(text, { now }).records,
			error: null
		};
	} catch (error) {
		if (error instanceof McpImportError) return {
			ok: false,
			records: [],
			error: {
				id: error.connectorId,
				code: error.code,
				message: error.message
			}
		};
		return {
			ok: false,
			records: [],
			error: {
				id: "*",
				code: "unknown",
				message: error.message
			}
		};
	}
}
/**
* Turn a payload into a reviewable plan against the rows already registered.
*
* A known id whose fingerprint differs is a CONFLICT and is skipped; the same
* id with the same target counts as updated (re-import is idempotent).
*/
function planImport(text, rows, now = Date.now()) {
	const validation = validateImport(text, now);
	const counts = {
		added: 0,
		updated: 0,
		skipped: 0
	};
	if (!validation.ok || !validation.error) {
		if (!validation.ok) return {
			ok: false,
			error: validation.error,
			items: [],
			apply: [],
			counts
		};
	}
	const existing = /* @__PURE__ */ new Map();
	for (const row of rows) existing.set(row.id, row);
	const items = [];
	const apply$1 = [];
	for (const record of validation.records) {
		const known = existing.get(record.id);
		if (!known) {
			counts.added += 1;
			items.push({
				id: record.id,
				action: "added"
			});
			apply$1.push(record);
			continue;
		}
		if (rowFingerprint(known) === recordFingerprint(record)) {
			counts.updated += 1;
			items.push({
				id: record.id,
				action: "updated"
			});
			apply$1.push(record);
			continue;
		}
		counts.skipped += 1;
		items.push({
			id: record.id,
			action: "skipped",
			reason: CONFLICT
		});
	}
	return {
		ok: true,
		error: null,
		items,
		apply: apply$1,
		counts
	};
}
function button(label, action, onPress, disabled = false) {
	const props = {
		class: CLASS.chip,
		type: "button",
		"data-action": action
	};
	if (disabled || !onPress) props.disabled = true;
	props.onClick = () => {
		onPress?.();
	};
	return h("button", props, txt(label));
}
function tally(label, value, tone) {
	return h("span", {
		class: CLASS.chip,
		"data-tone": tone,
		"data-count": label
	}, txt(`${label} ${value}`));
}
function errorBlock(error) {
	return h("div", {
		class: CLASS.row,
		"data-import-error": error.code,
		"data-tone": "err"
	}, h("span", {
		class: CLASS.badge,
		"data-tone": "err"
	}, txt(error.code)), h("span", { class: CLASS.stateMsg }, txt(error.message)), h("span", { class: CLASS.stateHint }, txt(error.id)));
}
function Io(props) {
	const plan = props.plan ?? null;
	const importText = props.importText ?? "";
	const exportText = props.exportText ?? "";
	const body = [];
	body.push(h("div", { class: CLASS.head }, txt(t("importTitle"))));
	body.push(h("textarea", {
		class: CLASS.search,
		rows: 6,
		"data-action": "import-input",
		placeholder: "{\"mcpServers\": {\"<id>\": { ... }}}",
		value: importText,
		onInput: (event) => {
			props.onImportText?.(String(event?.target?.value ?? ""));
		}
	}));
	body.push(h("div", { class: CLASS.toolbar }, button(t("ioValidate"), "validate-import", props.onValidate), button(t("ioApply"), "apply-import", props.onApply, props.applying === true || plan === null || !plan.ok)));
	if (plan === null) body.push(h("p", {
		class: CLASS.stateHint,
		"data-cell": "plan-empty"
	}, txt(t("ioNotValidated"))));
	else if (!plan.ok && plan.error) {
		body.push(errorBlock(plan.error));
		body.push(h("p", {
			class: CLASS.stateHint,
			"data-cell": "apply-blocked",
			"data-tone": "err"
		}, txt(t("ioApplyBlocked"))));
	} else {
		body.push(h("div", { class: CLASS.toolbar }, tally(t("ioAdded"), plan.counts.added, plan.counts.added > 0 ? "ok" : "idle"), tally(t("ioUpdated"), plan.counts.updated, plan.counts.updated > 0 ? "info" : "idle"), tally(t("ioSkipped"), plan.counts.skipped, plan.counts.skipped > 0 ? "warn" : "idle")));
		if (plan.items.length === 0) body.push(h("p", {
			class: CLASS.stateHint,
			"data-cell": "plan-empty"
		}, txt(t("ioNothingToDo"))));
		else body.push(h("div", { class: CLASS.list }, ...plan.items.map((item) => h("div", {
			class: CLASS.row,
			"data-item": item.id,
			"data-action-kind": item.action,
			"data-tone": item.action === "skipped" ? "warn" : item.action === "added" ? "ok" : "info"
		}, h("span", { class: CLASS.badge }, txt(item.action)), h("span", { class: CLASS.stateMsg }, txt(item.id)), item.reason ? h("span", {
			class: CLASS.stateHint,
			"data-reason": item.reason
		}, txt(t("ioConflict"))) : null))));
	}
	if (props.applied) body.push(h("p", {
		class: CLASS.stateHint,
		"data-cell": "applied"
	}, txt(t("ioApplied", {
		added: props.applied.added,
		updated: props.applied.updated,
		skipped: props.applied.skipped
	}))));
	body.push(h("div", { class: CLASS.head }, txt(t("exportBtn"))));
	body.push(h("p", {
		class: CLASS.stateHint,
		"data-cell": "redaction"
	}, txt(t("ioRedacted"))));
	body.push(h("textarea", {
		class: CLASS.search,
		rows: 6,
		readonly: true,
		"data-action": "export-output",
		value: exportText
	}));
	body.push(h("div", { class: CLASS.toolbar }, button(t("ioCopy"), "copy-export", props.onCopy ? () => props.onCopy?.(exportText) : void 0, exportText.length === 0), props.copied === true ? h("span", {
		class: CLASS.stateHint,
		"data-cell": "copied"
	}, txt(t("ioCopied"))) : null));
	return h("div", {
		class: CLASS.body,
		"data-view": "io"
	}, ...body);
}

//#endregion
//#region src/client/views/overview.ts
/** How many failed probes the overview lists. */
const FAILURE_LIMIT = 3;
/** Unique tool names a row contributes, whichever map the host filled in. */
function toolNames$1(row) {
	const names = /* @__PURE__ */ new Set();
	for (const name$1 of row.grantedTools ?? []) names.add(name$1);
	for (const name$1 of Object.keys(row.toolPermissions ?? {})) names.add(name$1);
	return [...names];
}
/** A row needs attention when its last probe failed or a grant is pending. */
function isAnomaly(row) {
	if (row.probe?.ok === false) return true;
	return row.pendingConfirmation === true;
}
function countRows(rows) {
	let tools = 0;
	let anomalies = 0;
	for (const row of rows) {
		tools += toolNames$1(row).length;
		if (isAnomaly(row)) anomalies += 1;
	}
	return {
		connectors: rows.length,
		tools,
		anomalies
	};
}
/** Failed probes in source order, capped so the tab stays scannable. */
function recentFailures(rows, limit = FAILURE_LIMIT) {
	const out = [];
	for (const row of rows) {
		if (out.length >= limit) break;
		const probe = row.probe;
		if (!probe || probe.ok !== false) continue;
		out.push({
			id: row.id,
			label: row.name && row.name.length > 0 ? row.name : row.id,
			code: probe.code ?? "",
			message: probe.message ?? probe.code ?? t("probeFailGeneric")
		});
	}
	return out;
}
function stat(label, value, tone) {
	const props = {
		class: CLASS.chip,
		"data-stat": label
	};
	if (tone) props["data-tone"] = tone;
	return h("div", props, h("span", { class: CLASS.stateMsg }, txt(value)), h("span", { class: CLASS.badge }, txt(label)));
}
function actionButton(label, onPress, disabled) {
	return h("button", {
		class: CLASS.chip,
		type: "button",
		"data-action": label,
		disabled: disabled || !onPress,
		onClick: () => {
			onPress?.();
		}
	}, txt(label));
}
function Overview(props) {
	const snapshot = props.snapshot;
	const rows = snapshot.rows;
	if (snapshot.loading && rows.length === 0) return LoadingState({ label: t("stateLoading") });
	if (snapshot.error && rows.length === 0) return ErrorState({
		message: snapshot.error,
		hint: t("retryHint"),
		onRetry: props.onRefresh,
		retryLabel: t("retry")
	});
	const counts = countRows(rows);
	const failures = recentFailures(rows);
	const notices = [];
	if (snapshot.staleAt !== null) notices.push(h("p", {
		class: CLASS.stateHint,
		"data-state": "stale"
	}, txt(t("ovStale"))));
	if (snapshot.damaged) notices.push(h("p", {
		class: CLASS.stateHint,
		"data-state": "damaged"
	}, txt(t("ovDamaged"))));
	const body = [];
	if (rows.length === 0) body.push(EmptyState({
		message: t("stateEmpty"),
		hint: t("ovEmptyHint"),
		action: actionButton(t("ovImport"), props.onImport, false)
	}));
	else {
		body.push(h("div", { class: CLASS.toolbar }, stat(t("ovConnectors"), counts.connectors), stat(t("ovTools"), counts.tools), stat(t("ovAnomalies"), counts.anomalies, counts.anomalies > 0 ? "err" : "ok")));
		body.push(h("div", { class: CLASS.toolbar }, actionButton(t("ovProbeAll"), props.onProbeAll, props.probing === true), actionButton(t("ovImport"), props.onImport, false), actionButton(t("refresh"), props.onRefresh, false)));
		body.push(h("div", { class: CLASS.head }, txt(t("ovRecentFailures"))));
		if (failures.length === 0) body.push(h("p", {
			class: CLASS.stateHint,
			"data-state": "no-failures"
		}, txt(t("ovNoFailures"))));
		else body.push(h("div", { class: CLASS.list }, ...failures.map((failure) => h("div", {
			class: CLASS.row,
			"data-row": failure.id,
			"data-tone": "err"
		}, h("span", { class: CLASS.badge }, txt(failure.code)), h("span", { class: CLASS.stateMsg }, txt(failure.label)), h("span", { class: CLASS.stateHint }, txt(failure.message))))));
	}
	return h("div", {
		class: CLASS.body,
		"data-view": "overview"
	}, ...notices, ...body);
}

//#endregion
//#region src/client/views/policy.ts
const PERMISSION_MODES = [
	"review-all",
	"allowlist",
	"allow-all"
];
/** Host normalisation: anything unrecognised is the strictest mode. */
function modeOf(value) {
	return typeof value === "string" && PERMISSION_MODES.includes(value) ? value : "review-all";
}
/** Per-tool grants; unknown values are dropped, never coerced. */
function grantsOf(connector) {
	const raw = connector.toolPermissions;
	const grants = {};
	if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return grants;
	for (const [tool, value] of Object.entries(raw)) {
		if (tool.trim() === "") continue;
		if (value === "allow" || value === "review") grants[tool.trim()] = value;
	}
	return grants;
}
function policyOf(connector) {
	return {
		mode: modeOf(connector.permissionMode),
		trustReadOnly: connector.trustReadOnlyHint === true,
		grants: grantsOf(connector)
	};
}
/** Display label, falling back to the id so a row is never nameless. */
function rowLabel$2(connector) {
	return connector.name && connector.name.length > 0 ? connector.name : connector.id;
}
/** The connection layer: a plaintext remote route is refused at connect time. */
function isPlaintextRoute(connector) {
	return isPlainHttpRecord({
		transport: typeof connector.transport === "string" ? connector.transport : "",
		url: typeof connector.url === "string" ? connector.url : ""
	});
}
function annotationsOf(evidence) {
	if (!evidence || evidence.listed !== true) return null;
	const annotations = evidence.annotations;
	if (annotations === null || typeof annotations !== "object") return null;
	return {
		destructive: annotations.destructiveHint === true,
		readOnly: annotations.readOnlyHint === true
	};
}
/**
* Mirror of `resolveToolAccess` that also names the layer that decided. The
* verdict half is checked against the host implementation by the parity test;
* the scope half is what the panel's order hint renders.
*/
function traceAccess(connector, tool, evidence) {
	const view = policyOf(connector);
	const annotations = annotationsOf(evidence);
	const grant = view.grants[tool];
	if (view.mode === "allow-all") {
		if (annotations?.destructive === true) return {
			scope: "tool",
			verdict: "review"
		};
		if (grant === "review") return {
			scope: "tool",
			verdict: "review"
		};
		return {
			scope: "server",
			verdict: "allow"
		};
	}
	if (view.mode !== "allowlist") return {
		scope: "server",
		verdict: "review"
	};
	if (annotations?.destructive === true) return {
		scope: "tool",
		verdict: "review"
	};
	if (grant === "allow") return {
		scope: "tool",
		verdict: "allow"
	};
	if (grant === "review") return {
		scope: "tool",
		verdict: "review"
	};
	if (view.trustReadOnly === true && annotations?.readOnly === true) return {
		scope: "server",
		verdict: "allow"
	};
	return {
		scope: "default",
		verdict: "review"
	};
}
function effectiveAccess(connector, tool, evidence) {
	return traceAccess(connector, tool, evidence).verdict;
}
function draftOf(connector) {
	const view = policyOf(connector);
	return {
		mode: view.mode,
		trustReadOnly: view.trustReadOnly,
		grants: { ...view.grants }
	};
}
function withMode(draft, mode) {
	return {
		...draft,
		mode
	};
}
function withTrust(draft, trustReadOnly) {
	return {
		...draft,
		trustReadOnly
	};
}
/** Set or clear one tool grant; always returns a new draft. */
function withGrant(draft, tool, grant) {
	const grants = { ...draft.grants };
	if (grant === "unset") delete grants[tool];
	else grants[tool] = grant;
	return {
		...draft,
		grants
	};
}
/** The connector the draft would produce — used to preview verdicts before committing. */
function connectorOfDraft(connector, draft) {
	return {
		...connector,
		permissionMode: draft.mode,
		trustReadOnlyHint: draft.trustReadOnly,
		toolPermissions: draft.grants
	};
}
/** Which tools would change verdict, and to what. Unchanged tools are omitted. */
function previewOf(connector, draft, tools, evidence) {
	const next = connectorOfDraft(connector, draft);
	const rows = [];
	for (const tool of tools) {
		const before = effectiveAccess(connector, tool, evidence?.[tool]);
		const after = effectiveAccess(next, tool, evidence?.[tool]);
		if (before === after) continue;
		rows.push({
			tool,
			before,
			after,
			changed: true
		});
	}
	return rows;
}
/** The exact `policy` route body the draft implies, or null when nothing changed. */
function patchOf(connector, draft) {
	const current = policyOf(connector);
	const patch = {};
	if (draft.mode !== current.mode) patch.permissionMode = draft.mode;
	if (draft.trustReadOnly !== current.trustReadOnly) patch.trustReadOnlyHint = draft.trustReadOnly;
	const keys = new Set([...Object.keys(current.grants), ...Object.keys(draft.grants)]);
	let grantsChanged = false;
	for (const key of keys) {
		if (current.grants[key] === draft.grants[key]) continue;
		grantsChanged = true;
		break;
	}
	if (grantsChanged) if (Object.keys(draft.grants).length === 0) patch.revoke = "*";
	else patch.toolPermissions = { ...draft.grants };
	return Object.keys(patch).length === 0 ? null : patch;
}
/** Refuse a commit planned against an older connector stamp. */
function guardCommit(connector, expectedUpdatedAt) {
	const current = connector.updatedAt;
	if (typeof current !== "number" || typeof expectedUpdatedAt !== "number") return {
		ok: false,
		reason: "stale"
	};
	return current === expectedUpdatedAt ? { ok: true } : {
		ok: false,
		reason: "stale"
	};
}
function accessTone(access) {
	return access === "allow" ? "ok" : "warn";
}
function accessLabel(access) {
	return t(access === "allow" ? "policyAllow" : "policyReview");
}
function ConnectorRow(connector, props) {
	const view = policyOf(connector);
	return h("div", {
		class: CLASS.row,
		"data-id": connector.id,
		"data-mode": view.mode,
		role: "button",
		tabindex: "0",
		onClick: () => props.onSelect?.(connector.id)
	}, h("span", { class: CLASS.title }, txt(rowLabel$2(connector))), h("span", { class: CLASS.badge }, txt(view.mode)), h("span", { class: CLASS.sub }, txt(t("policyGrants", { n: Object.keys(view.grants).length }))), isPlaintextRoute(connector) ? h("span", {
		class: CLASS.state,
		"data-tone": "err"
	}, txt(t("policyPlaintext"))) : null);
}
function Editor(connector, draft, props) {
	const tools = props.tools ?? [];
	const preview = previewOf(connector, draft, tools, props.evidence);
	const patch = patchOf(connector, draft);
	return h("div", {
		class: CLASS.body,
		"data-editor": connector.id
	}, h("div", { class: CLASS.toolbar }, ...PERMISSION_MODES.map((mode) => h("button", {
		class: CLASS.chip,
		type: "button",
		"data-mode": mode,
		"aria-pressed": draft.mode === mode ? "true" : "false",
		onClick: () => props.onMode?.(mode)
	}, txt(mode))), h("button", {
		class: CLASS.chip,
		type: "button",
		"data-trust": draft.trustReadOnly ? "on" : "off",
		"aria-pressed": draft.trustReadOnly ? "true" : "false",
		onClick: () => props.onTrust?.(!draft.trustReadOnly)
	}, txt(t("policyTrust")))), h("p", { class: CLASS.sub }, txt(t("policyOrderHint"))), tools.length === 0 ? h("p", { class: CLASS.empty }, txt(t("policyNoTools"))) : h("ul", { class: CLASS.list }, ...tools.map((tool) => h("li", {
		class: CLASS.row,
		"data-tool": tool,
		"data-grant": draft.grants[tool] ?? "unset"
	}, h("span", { class: CLASS.title }, txt(tool)), h("span", { class: CLASS.badge }, txt(draft.grants[tool] ?? "unset")), ...[
		"allow",
		"review",
		"unset"
	].map((grant) => h("button", {
		class: CLASS.chip,
		type: "button",
		"data-grant-action": grant,
		"aria-pressed": (draft.grants[tool] ?? "unset") === grant ? "true" : "false",
		onClick: () => props.onGrant?.(tool, grant)
	}, txt(grant)))))), h("div", {
		class: CLASS.list,
		"data-preview": "true"
	}, preview.length === 0 ? h("p", { class: CLASS.empty }, txt(t("policyNoChange"))) : h("div", {}, h("p", { class: CLASS.sub }, txt(t("policyPreviewTitle", { n: preview.length }))), ...preview.map((row) => h("p", {
		class: CLASS.row,
		"data-preview-tool": row.tool
	}, h("span", { class: CLASS.title }, txt(row.tool)), h("span", {
		class: CLASS.state,
		"data-tone": accessTone(row.before)
	}, txt(accessLabel(row.before))), h("span", { class: CLASS.sub }, txt("→")), h("span", {
		class: CLASS.state,
		"data-tone": accessTone(row.after)
	}, txt(accessLabel(row.after))))))), props.conflict ? h("p", {
		class: CLASS.state,
		"data-tone": "err",
		"data-conflict": "true"
	}, txt(props.conflict)) : null, h("div", { class: CLASS.actions }, h("button", {
		class: CLASS.chip,
		type: "button",
		"data-action": "submit",
		"aria-disabled": patch === null ? "true" : "false",
		onClick: () => {
			if (patch !== null) props.onSubmit?.();
		}
	}, txt(t("policySubmit"))), h("button", {
		class: CLASS.chip,
		type: "button",
		"data-action": "discard",
		onClick: () => props.onDiscard?.()
	}, txt(t("policyDiscard")))));
}
/** The tab: a connector list, or the editor for the selected connector. */
function Policy(props) {
	const { snapshot } = props;
	if (snapshot.damaged) return h("div", { class: CLASS.root }, ErrorState({ message: snapshot.damaged }));
	if (snapshot.loading && snapshot.rows.length === 0) return h("div", { class: CLASS.root }, LoadingState());
	if (snapshot.error && snapshot.rows.length === 0) return h("div", { class: CLASS.root }, ErrorState({ message: snapshot.error }));
	if (snapshot.rows.length === 0) return h("div", { class: CLASS.root }, EmptyState({
		message: t("policyEmpty"),
		hint: t("policyEmptyHint")
	}));
	const selected = props.selected === void 0 || props.selected === null ? null : snapshot.rows.find((row) => row.id === props.selected) ?? null;
	if (selected === null) return h("div", { class: CLASS.root }, h("div", { class: CLASS.list }, ...snapshot.rows.map((row) => ConnectorRow(row, props))));
	const draft = props.draft ?? draftOf(selected);
	return h("div", { class: CLASS.root }, h("div", { class: CLASS.header }, h("h3", { class: CLASS.title }, txt(rowLabel$2(selected))), h("span", { class: CLASS.sub }, txt(selected.id))), Editor(selected, draft, props));
}

//#endregion
//#region src/client/views/settings.ts
const SETTINGS_GROUPS = [
	{
		gk: "gCore",
		advanced: false,
		fields: [
			{
				k: "enabled",
				kind: "bool",
				lk: "enabled",
				dk: "enabledDesc",
				def: true
			},
			{
				k: "defaultPermissionMode",
				kind: "sel",
				lk: "defaultPermissionMode",
				dk: "defaultPermissionModeDesc",
				options: [
					"review-all",
					"allowlist",
					"allow-all"
				],
				optionLabels: {
					"review-all": "modeReviewAll",
					allowlist: "modeAllowlist",
					"allow-all": "modeAllowAll"
				},
				def: "review-all"
			},
			{
				k: "probeTimeoutMs",
				kind: "num",
				lk: "probeTimeoutMs",
				dk: "probeTimeoutMsDesc",
				min: 200,
				max: 3e4,
				step: 100,
				def: 3e3
			}
		]
	},
	{
		gk: "gLazy",
		advanced: true,
		fields: [
			{
				k: "lazyNativeTools",
				kind: "bool",
				lk: "lazyNativeTools",
				dk: "lazyNativeToolsDesc",
				def: false
			},
			{
				k: "lazyEagerIndex",
				kind: "bool",
				lk: "lazyEagerIndex",
				dk: "lazyEagerIndexDesc",
				def: true
			},
			{
				k: "lazyKeepAlways",
				kind: "list",
				lk: "lazyKeepAlways",
				dk: "lazyKeepAlwaysDesc",
				def: []
			},
			{
				k: "lazyDescriptionLimit",
				kind: "num",
				lk: "lazyDescriptionLimit",
				dk: "lazyDescriptionLimitDesc",
				min: 20,
				max: 2e3,
				step: 10,
				def: 160
			}
		]
	},
	{
		gk: "gNet",
		advanced: true,
		fields: [{
			k: "plainHttpAllowlist",
			kind: "list",
			lk: "plainHttpAllowlist",
			dk: "plainHttpAllowlistDesc",
			def: []
		}]
	}
];
function settingFields() {
	return SETTINGS_GROUPS.flatMap((group) => group.fields);
}
const DEFAULTS = Object.freeze(Object.fromEntries(settingFields().map((field) => [field.k, field.def])));
/** Split a grant/tool list on commas or whitespace; order kept, duplicates gone. */
function parseList(raw) {
	const out = [];
	for (const part of raw.split(/[\s,]+/)) {
		const item = part.trim();
		if (item === "" || out.includes(item)) continue;
		out.push(item);
	}
	return out;
}
/** One grant entry names a host on the never-plaintext floor. */
function isForbiddenEntry(entry) {
	return isForbiddenPlainHttpHost(entry.startsWith("*.") ? entry.slice(2) : entry.split("/")[0] ?? entry);
}
/**
* Validate one edit. A refusal carries the reason; nothing here ever invents a
* value (no clamping, no boolean-from-string), because a repaired write hides a
* user mistake behind a setting the user never chose.
*/
function coerce(field, raw) {
	if (field.kind === "bool") {
		if (typeof raw !== "boolean") return {
			ok: false,
			error: "not-a-boolean"
		};
		return {
			ok: true,
			value: raw
		};
	}
	if (field.kind === "num") {
		const n = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN;
		if (!Number.isFinite(n)) return {
			ok: false,
			error: "not-a-number"
		};
		if (field.min !== void 0 && n < field.min || field.max !== void 0 && n > field.max) return {
			ok: false,
			error: "out-of-range"
		};
		return {
			ok: true,
			value: n
		};
	}
	if (field.kind === "sel") {
		const options = field.options ?? [];
		if (typeof raw !== "string" || !options.includes(raw)) return {
			ok: false,
			error: "not-an-option"
		};
		return {
			ok: true,
			value: raw
		};
	}
	const entries = typeof raw === "string" ? parseList(raw) : Array.isArray(raw) ? raw : [];
	for (const entry of entries) {
		const check = checkAllowlistEntry(entry);
		if (check.ok !== true) return {
			ok: false,
			error: "forbidden-entry:" + String(entry)
		};
		if (isForbiddenEntry(check.entry)) return {
			ok: false,
			error: "forbidden-entry:" + check.entry
		};
	}
	return {
		ok: true,
		value: normalizeAllowlist(entries)
	};
}
/** Project the raw config onto the known fields, defaulting the rest. */
function readSettings(raw) {
	const src = raw !== null && typeof raw === "object" ? raw : {};
	const value = {};
	const bad = [];
	for (const field of settingFields()) {
		const got = src[field.k];
		if (got === void 0 || got === null) {
			value[field.k] = field.def;
			continue;
		}
		if (field.kind === "list" && Array.isArray(got) && got.length === 0) {
			value[field.k] = [];
			continue;
		}
		const checked = coerce(field, got);
		if (checked.ok) value[field.k] = checked.value;
		else {
			value[field.k] = field.def;
			bad.push(field.k);
		}
	}
	return {
		value,
		bad
	};
}
function labelOf(field) {
	return t(field.lk);
}
function commit(field, raw, props) {
	const checked = coerce(field, raw);
	if (!checked.ok) {
		props.onInvalid?.(field.k, checked.error);
		return;
	}
	props.onSet?.(field.k, checked.value);
}
function BoolControl(field, value, writable, props) {
	const on = value === true;
	return h("button", {
		class: CLASS.chip,
		type: "button",
		"data-toggle": field.k,
		"aria-pressed": on ? "true" : "false",
		"aria-disabled": writable ? "false" : "true",
		onClick: () => {
			if (writable) commit(field, !on, props);
		}
	}, txt(t(on ? "settingsOn" : "settingsOff")));
}
function SelectControl(field, value, writable, props) {
	const options = field.options ?? [];
	return h("div", {
		class: CLASS.toolbar,
		"data-select": field.k
	}, ...options.map((option) => h("button", {
		class: CLASS.chip,
		type: "button",
		"data-option": option,
		"aria-pressed": value === option ? "true" : "false",
		"aria-disabled": writable ? "false" : "true",
		onClick: () => {
			if (writable) commit(field, option, props);
		}
	}, txt(field.optionLabels?.[option] ? t(field.optionLabels[option]) : option))));
}
function NumberControl(field, value, writable, props) {
	return h("input", {
		class: CLASS.search,
		type: "number",
		"data-number": field.k,
		min: field.min === void 0 ? null : String(field.min),
		max: field.max === void 0 ? null : String(field.max),
		step: field.step === void 0 ? null : String(field.step),
		value: String(value),
		disabled: !writable,
		onChange: (event) => {
			commit(field, event?.target?.value, props);
		}
	});
}
function ListControl(field, value, writable, props) {
	const entries = Array.isArray(value) ? value : [];
	return h("input", {
		class: CLASS.search,
		type: "text",
		"data-list": field.k,
		value: entries.join(", "),
		placeholder: t("settingsListHint"),
		disabled: !writable,
		onChange: (event) => {
			commit(field, event?.target?.value ?? "", props);
		}
	});
}
function Control(field, value, writable, props) {
	if (field.kind === "bool") return BoolControl(field, value, writable, props);
	if (field.kind === "sel") return SelectControl(field, value, writable, props);
	if (field.kind === "num") return NumberControl(field, value, writable, props);
	return ListControl(field, value, writable, props);
}
function FieldRow(field, read, props) {
	const writable = props.writable === true && props.scopeReady !== false;
	const value = read.value[field.k] ?? field.def;
	const status = props.status?.[field.k];
	const malformed = read.bad.includes(field.k);
	const failure = status && status.phase === "failed" ? t("settingsSyncFailed", { msg: status.error ?? "" }) : null;
	return h("div", {
		class: CLASS.body,
		"data-key": field.k,
		"data-kind": field.kind
	}, h("span", { class: CLASS.title }, txt(labelOf(field))), field.dk ? h("p", { class: CLASS.sub }, txt(t(field.dk))) : null, Control(field, value, writable, props), malformed ? h("p", {
		class: CLASS.state,
		"data-tone": "warn",
		"data-malformed": "true"
	}, txt(t("settingsBadValue", { v: String(value) }))) : null, failure ? h("p", {
		class: CLASS.state,
		"data-tone": "err",
		"data-sync": "failed"
	}, txt(failure)) : null);
}
function GroupBlock(group, read, props) {
	return h("div", {
		class: CLASS.list,
		"data-group": group.gk
	}, h("span", { class: CLASS.sub }, txt(t(group.gk))), ...group.fields.map((field) => FieldRow(field, read, props)));
}
/** The tab: basic groups always, advanced groups behind one toggle. */
function Settings(props = {}) {
	if (props.scopeReady === false) return h("div", { class: CLASS.root }, h("p", { class: CLASS.empty }, txt(t("cfgUnavailable"))));
	const read = readSettings(props.value);
	const open = props.advancedOpen === true;
	const advanced = SETTINGS_GROUPS.filter((group) => group.advanced).flatMap((group) => group.fields);
	const basic = SETTINGS_GROUPS.filter((group) => !group.advanced);
	const shown = SETTINGS_GROUPS.filter((group) => !group.advanced || open);
	return h("div", {
		class: CLASS.root,
		"data-advanced": open ? "open" : "closed"
	}, props.writable === true ? null : h("p", {
		class: CLASS.sub,
		"data-readonly": "true"
	}, txt(t("settingsReadOnly"))), read.bad.length > 0 ? h("p", {
		class: CLASS.state,
		"data-tone": "warn",
		"data-bad-count": String(read.bad.length)
	}, txt(t("settingsBadValues", { n: read.bad.length }))) : null, ...shown.map((group) => GroupBlock(group, read, props)), h("button", {
		class: CLASS.chip,
		type: "button",
		"data-action": "advanced",
		"aria-pressed": open ? "true" : "false",
		onClick: () => props.onToggleAdvanced?.(!open)
	}, txt(t(open ? "settingsAdvancedHide" : "settingsAdvancedShow", { n: advanced.length }))), h("span", {
		class: CLASS.sub,
		"data-count": String(basic.reduce((n, group) => n + group.fields.length, 0))
	}, txt(t("settingsBasicCount", { n: basic.reduce((n, group) => n + group.fields.length, 0) }))));
}
/**
* The `dsh-family.tab` and `plugins.bundle.config` cards mount OUTSIDE the main
* panel, so `attachTheme()` (called only from `createPanel`) never styles them.
* Rendering the panel's `Settings()` there produced bare `.mcr_*` nodes with no
* rules — a flat list that looked nothing like the other family plugins. This
* skin is deliberately self-contained: one injected stylesheet, a card/row/
* switch vocabulary, and host alias tokens only. `Settings()` above stays the
* panel's own view; both share `SETTINGS_GROUPS`, `readSettings` and `coerce`.
*/
const SCARD = {
	root: "mcr_scard",
	open: "mcr_scard_open",
	header: "mcr_scard_header",
	headText: "mcr_scard_headtext",
	name: "mcr_scard_name",
	desc: "mcr_scard_desc",
	chevron: "mcr_scard_chevron",
	chevronOpen: "mcr_scard_chevron_open",
	body: "mcr_scard_body",
	group: "mcr_scard_group",
	groupTitle: "mcr_scard_grouptitle",
	row: "mcr_scard_row",
	rowText: "mcr_scard_rowtext",
	rowTextWide: "mcr_scard_rowtext_wide",
	title: "mcr_scard_title",
	switch: "mcr_scard_switch",
	track: "mcr_scard_track",
	thumb: "mcr_scard_thumb",
	control: "mcr_scard_control",
	selectWrap: "mcr_scard_selectwrap",
	selectChevron: "mcr_scard_selectchevron",
	chip: "mcr_scard_chip",
	hint: "mcr_scard_hint",
	readonly: "mcr_scard_readonly",
	warn: "mcr_scard_warn",
	err: "mcr_scard_err",
	star: "mcr_scard_star"
};
/** Every colour is a host alias with a neutral fallback, so dark shells stay dark. */
const SETTINGS_CARD_CSS = `
.mcr_scard{box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));background:var(--dsw-alias-bg-layer-3,rgba(127,127,127,.05));border-radius:var(--dsw-radius-lg,16px);transition:border-color .16s,background .16s}
.mcr_scard:hover{border-color:var(--dsw-alias-label-dimmed,var(--dsw-alias-label-tertiary,rgba(127,127,127,.8)))}
.mcr_scard_open{background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.08))}
.mcr_scard_header{appearance:none;width:100%;font:inherit;color:inherit;text-align:left;cursor:pointer;background:transparent;border:0;border-radius:var(--dsw-radius-lg,16px);display:flex;align-items:center;gap:12px;padding:14px 16px}
.mcr_scard_header:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,rgba(64,158,255,.9)));outline-offset:2px}
.mcr_scard_headtext{flex:1 1 0%;min-width:0;display:flex;flex-direction:column;gap:4px}
.mcr_scard_name{color:var(--dsw-alias-label-primary,inherit);font-size:15px;font-weight:600;line-height:1.4}
.mcr_scard_desc{color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));font-size:13px;line-height:1.5}
.mcr_scard_chevron{flex:none;color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));font-size:12px;transition:transform .16s}
.mcr_scard_chevron_open{transform:rotate(180deg)}
.mcr_scard_body{border-top:.5px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));margin:0 16px;padding:4px 0 12px}
.mcr_scard_group{display:flex;flex-direction:column;padding:8px 0 2px}
.mcr_scard_group+.mcr_scard_group{border-top:.5px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35))}
.mcr_scard_grouptitle{color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9));font-size:11px;font-weight:600;letter-spacing:.04em;padding:6px 0}
.mcr_scard_row{display:flex;align-items:center;gap:8px;padding:12px 0;border-bottom:.5px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35))}
.mcr_scard_row:last-child{border-bottom:0}
.mcr_scard_rowtext{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;padding-right:48px}
.mcr_scard_rowtext_wide{padding-right:0}
.mcr_scard_title{color:var(--dsw-alias-label-primary,inherit);font-size:13px;font-weight:500;line-height:1.5}
.mcr_scard_switch{position:relative;width:36px;height:20px;flex:none}
.mcr_scard_switch>input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:pointer}
.mcr_scard_switch>input:disabled{cursor:not-allowed}
.mcr_scard_track{position:absolute;inset:0;border-radius:999px;background:var(--dsw-alias-border-l3,rgba(127,127,127,.5));transition:background .16s}
.mcr_scard_switch>input:checked+.mcr_scard_track{background:var(--dsw-alias-brand-primary,var(--dsw-alias-button-primary-fill,rgba(64,158,255,.9)))}
.mcr_scard_thumb{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-bg-base,#fff));box-shadow:var(--dsw-alias-elevation-1,0 1px 2px rgba(15,23,42,.06));transition:transform .16s}
.mcr_scard_switch>input:checked~.mcr_scard_thumb{transform:translateX(16px)}
.mcr_scard_switch>input:focus-visible~.mcr_scard_track{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,rgba(64,158,255,.9)));outline-offset:2px}
.mcr_scard_control{box-sizing:border-box;appearance:none;min-width:0;width:100%;height:34px;padding:0 12px;margin-top:8px;font:inherit;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-primary,inherit);background:var(--dsw-alias-bg-layer-3,rgba(127,127,127,.06));border:.5px solid var(--dsw-alias-border-l4,rgba(127,127,127,.35));border-radius:var(--dsw-radius-md,12px);transition:border-color .16s,background .16s}
.mcr_scard_control:focus-visible{outline:none;border-color:var(--dsw-alias-state-business-primary,rgba(64,158,255,.9))}
.mcr_scard_control:disabled{color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));cursor:default;opacity:.6}
.mcr_scard_selectwrap{position:relative;display:block;margin-top:8px}
.mcr_scard_selectwrap>.mcr_scard_control{margin-top:0;padding-right:34px;cursor:pointer}
.mcr_scard_selectchevron{position:absolute;top:50%;right:10px;transform:translateY(-50%);color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));pointer-events:none}
.mcr_scard_chip{box-sizing:border-box;display:inline-flex;align-items:center;height:28px;padding:0 12px;margin-top:12px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));border-radius:var(--dsw-radius-pill,999px);background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06));color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9));font:inherit;font-size:12px;cursor:pointer}
.mcr_scard_chip:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,rgba(64,158,255,.9)));outline-offset:2px}
.mcr_scard_hint{color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));font-size:12px;line-height:1.5;margin:6px 0 0}
.mcr_scard_readonly{color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));font-size:12px;margin:8px 0 0}
.mcr_scard_warn{color:var(--dsw-alias-state-warn-primary,rgba(230,162,60,.95));font-size:12px;margin:8px 0 0}
.mcr_scard_err{color:var(--dsw-alias-state-error-primary,rgba(245,108,108,.95));font-size:12px;margin:4px 0 0}
.mcr_scard_star{display:block}
@container (max-width:639px){.mcr_scard_header{padding:12px}.mcr_scard_body{margin:0 12px}.mcr_scard_rowtext{padding-right:0}}
@media (prefers-reduced-motion:reduce){.mcr_scard,.mcr_scard_track,.mcr_scard_thumb,.mcr_scard_chevron{transition-duration:0ms}}
`;
const CARD_STYLE_ATTR = "data-plugin-css";
const CARD_STYLE_VALUE = "mcp-registry-settings-card";
let cardCssInjected = false;
/**
* Inject the card sheet once into the document that actually owns the card.
* The card is mounted on a settings surface, where the panel's `attachTheme`
* never runs — without this call the `.mcr_scard_*` classes style nothing.
*/
function injectSettingsCardCss(doc) {
	if (cardCssInjected) return () => {};
	const host = doc ?? globalThis.document;
	if (!host || typeof host.createElement !== "function" || !host.head) return () => {};
	try {
		if (host.querySelector?.("style[" + CARD_STYLE_ATTR + "=\"mcp-registry-settings-card\"]")) {
			cardCssInjected = true;
			return () => {};
		}
		const node = host.createElement("style");
		node.setAttribute?.(CARD_STYLE_ATTR, CARD_STYLE_VALUE);
		node.textContent = SETTINGS_CARD_CSS;
		host.head.appendChild(node);
		cardCssInjected = true;
	} catch {}
	return () => {};
}
function cardSwitch(field, value, writable, props) {
	const on = value === true;
	return h("label", { class: SCARD.switch }, h("input", {
		type: "checkbox",
		"data-toggle": field.k,
		checked: on,
		disabled: !writable,
		onChange: (event) => {
			if (writable) commit(field, event?.target?.checked === true, props);
		}
	}), h("span", { class: SCARD.track }), h("span", { class: SCARD.thumb }));
}
function cardControl(field, value, writable, props) {
	if (field.kind === "bool") return cardSwitch(field, value, writable, props);
	if (field.kind === "sel") {
		const options = field.options ?? [];
		return h("span", { class: SCARD.selectWrap }, h("select", {
			class: SCARD.control,
			"data-select": field.k,
			disabled: !writable,
			onChange: (event) => {
				commit(field, event?.target?.value, props);
			}
		}, ...options.map((option) => h("option", {
			value: option,
			selected: value === option
		}, txt(field.optionLabels?.[option] ? t(field.optionLabels[option]) : option)))), h("span", {
			class: SCARD.selectChevron,
			"aria-hidden": "true"
		}, txt("▾")));
	}
	const isList = field.kind === "list";
	return h("input", {
		class: SCARD.control,
		type: isList ? "text" : "number",
		"data-number": isList ? void 0 : field.k,
		"data-list": isList ? field.k : void 0,
		min: field.min === void 0 ? void 0 : String(field.min),
		max: field.max === void 0 ? void 0 : String(field.max),
		step: field.step === void 0 ? void 0 : String(field.step),
		value: isList ? Array.isArray(value) ? value.join(", ") : "" : String(value),
		placeholder: isList ? t("settingsListHint") : void 0,
		disabled: !writable,
		onChange: (event) => {
			commit(field, event?.target?.value ?? "", props);
		}
	});
}
function cardRow(field, read, props) {
	const writable = props.writable === true && props.scopeReady !== false;
	const value = read.value[field.k] ?? field.def;
	const status = props.status?.[field.k];
	const malformed = read.bad.includes(field.k);
	const failure = status && status.phase === "failed" ? t("settingsSyncFailed", { msg: status.error ?? "" }) : null;
	const wide = field.kind !== "bool";
	return h("div", {
		class: SCARD.row,
		"data-key": field.k,
		"data-kind": field.kind
	}, h("div", { class: wide ? SCARD.rowText + " " + SCARD.rowTextWide : SCARD.rowText }, h("span", { class: SCARD.title }, txt(labelOf(field))), field.dk ? h("span", { class: SCARD.desc }, txt(t(field.dk))) : null, wide ? cardControl(field, value, writable, props) : null, malformed ? h("span", {
		class: SCARD.warn,
		"data-malformed": "true"
	}, txt(t("settingsBadValue", { v: String(value) }))) : null, failure ? h("span", {
		class: SCARD.err,
		"data-sync": "failed"
	}, txt(failure)) : null), wide ? null : cardSwitch(field, value, writable, props));
}
/** The card shape used by `dsh-family.tab` and `plugins.bundle.config`. */
function SettingsCardView(props = {}) {
	const open = props.cardOpen !== false;
	const header = h("button", {
		class: SCARD.header,
		type: "button",
		"aria-expanded": open ? "true" : "false",
		"data-action": "card-toggle",
		onClick: () => props.onToggleCard?.(!open)
	}, h("span", { class: SCARD.headText }, h("span", { class: SCARD.name }, txt(props.title ?? t("famTitle"))), h("span", { class: SCARD.desc }, txt(props.subtitle ?? t("cardDesc")))), h("span", {
		class: open ? SCARD.chevron + " " + SCARD.chevronOpen : SCARD.chevron,
		"aria-hidden": "true"
	}, txt("▾")));
	if (props.scopeReady === false) return h("div", {
		class: SCARD.root,
		"data-card-open": "false"
	}, header, h("div", { class: SCARD.body }, h("p", {
		class: SCARD.hint,
		"data-cfg-unavailable": "true"
	}, txt(t("cfgUnavailable")))));
	const read = readSettings(props.value);
	const advancedOpen = props.advancedOpen === true;
	const advanced = SETTINGS_GROUPS.filter((group) => group.advanced).flatMap((group) => group.fields);
	const basic = SETTINGS_GROUPS.filter((group) => !group.advanced).flatMap((group) => group.fields);
	const shown = SETTINGS_GROUPS.filter((group) => !group.advanced || advancedOpen);
	const body = h("div", { class: SCARD.body }, props.writable === true ? null : h("p", {
		class: SCARD.readonly,
		"data-readonly": "true"
	}, txt(t("settingsReadOnly"))), read.bad.length > 0 ? h("p", {
		class: SCARD.warn,
		"data-tone": "warn",
		"data-bad-count": String(read.bad.length)
	}, txt(t("settingsBadValues", { n: read.bad.length }))) : null, ...shown.map((group) => h("div", {
		class: SCARD.group,
		"data-group": group.gk
	}, h("span", { class: SCARD.groupTitle }, txt(t(group.gk))), ...group.fields.map((field) => cardRow(field, read, props)))), h("button", {
		class: SCARD.chip,
		type: "button",
		"data-action": "advanced",
		"aria-pressed": advancedOpen ? "true" : "false",
		onClick: () => props.onToggleAdvanced?.(!advancedOpen)
	}, txt(t(advancedOpen ? "settingsAdvancedHide" : "settingsAdvancedShow", { n: advanced.length }))), h("span", {
		class: SCARD.hint,
		"data-count": String(basic.length)
	}, txt(t("settingsBasicCount", { n: basic.length }))), h("span", {
		class: SCARD.star,
		"data-star-slot": "true"
	}));
	return h("div", {
		class: open ? SCARD.root + " " + SCARD.open : SCARD.root,
		"data-card-open": open ? "true" : "false",
		"data-advanced": advancedOpen ? "open" : "closed"
	}, header, open ? body : null);
}

//#endregion
//#region src/client/views/tools.ts
const TOOL_STATUSES = [
	"all",
	"allow",
	"review"
];
/** How long ago a listing produced this row, in the loosest useful unit. */
function cachedLabel(cachedAt, now) {
	if (typeof cachedAt !== "number" || !Number.isFinite(cachedAt) || cachedAt <= 0) return t("toolsNeverListed");
	const delta = Math.max(0, now - cachedAt);
	if (delta < 6e4) return t("toolsCachedSeconds", { n: Math.round(delta / 1e3) });
	if (delta < 36e5) return t("toolsCachedMinutes", { n: Math.round(delta / 6e4) });
	if (delta < 864e5) return t("toolsCachedHours", { n: Math.round(delta / 36e5) });
	return t("toolsCachedDays", { n: Math.round(delta / 864e5) });
}
/** The verdict a row carries; anything unknown falls closed to 'review'. */
function rowStatus(row) {
	return row.status === "allow" ? "allow" : "review";
}
/** Semantic tone for a verdict: a grant is ok, a review is a warning. */
function rowTone(row) {
	return rowStatus(row) === "allow" ? "ok" : "warn";
}
/** Display label, falling back to the id so a row is never nameless. */
function rowLabel$1(row) {
	return row.tool && row.tool.length > 0 ? row.tool : row.id;
}
/** Connector label used by the row (and the connector filter). */
function rowConnector(row) {
	return row.connectorId && row.connectorId.length > 0 ? row.connectorId : "";
}
/**
* Case-insensitive substring match over the tool name, the connector id and the
* source. Filters compose; an empty query keeps every row (and never mutates
* the input array).
*/
function filterToolRows(rows, filter = {}) {
	const query = typeof filter.query === "string" ? filter.query.trim().toLowerCase() : "";
	const connector = typeof filter.connector === "string" ? filter.connector : "";
	const status = filter.status === "allow" || filter.status === "review" ? filter.status : void 0;
	return rows.filter((row) => {
		if (connector !== "" && rowConnector(row) !== connector) return false;
		if (status !== void 0 && rowStatus(row) !== status) return false;
		if (query === "") return true;
		return [
			rowLabel$1(row),
			rowConnector(row),
			typeof row.source === "string" ? row.source : ""
		].join(" ").toLowerCase().includes(query);
	});
}
/** Every connector id the rows mention, first-seen order, for the filter chips. */
function connectorIds(rows) {
	const seen = [];
	for (const row of rows) {
		const id = rowConnector(row);
		if (id !== "" && !seen.includes(id)) seen.push(id);
	}
	return seen;
}
/**
* Trim a JSON Schema into displayable property rows. Only `properties` is read;
* nesting inside a property is summarised by its `type`, never expanded (a
* recursive schema would otherwise render forever).
*/
function schemaFields(schema, limit = 6) {
	const source = schema !== null && typeof schema === "object" ? schema : {};
	const properties = source.properties !== null && typeof source.properties === "object" && !Array.isArray(source.properties) ? source.properties : {};
	const required = Array.isArray(source.required) ? source.required.filter((v) => typeof v === "string") : [];
	const names = Object.keys(properties);
	const kept = names.slice(0, Math.max(0, limit));
	return {
		fields: kept.map((name$1) => {
			const spec = properties[name$1];
			const record = spec !== null && typeof spec === "object" ? spec : {};
			const type = typeof record.type === "string" ? record.type : "any";
			const description = typeof record.description === "string" ? record.description : "";
			return {
				name: name$1,
				text: description === "" ? type : `${type} — ${description}`
			};
		}),
		truncated: names.length > kept.length,
		required
	};
}
/** One row: name, connector, verdict badge, cache age and the expand toggle. */
function ToolItem(row, props) {
	const expanded = props.expanded === row.id;
	const tone = rowTone(row);
	const age = cachedLabel(row.cachedAt, props.now ?? Date.now());
	const detail = expanded ? schemaFields(row.schema ?? row.parameters) : null;
	return h("div", {
		class: CLASS.row,
		"data-tone": tone,
		"data-id": row.id,
		role: "button",
		tabindex: "0",
		"aria-expanded": expanded ? "true" : "false",
		onClick: () => props.onExpand?.(expanded ? null : row.id)
	}, h("span", {
		class: CLASS.state,
		"data-tone": tone
	}, txt(t(rowStatus(row) === "allow" ? "toolsAllow" : "toolsReview"))), h("span", { class: CLASS.title }, txt(rowLabel$1(row))), rowConnector(row) === "" ? null : h("span", { class: CLASS.sub }, txt(rowConnector(row))), h("span", { class: CLASS.badge }, txt(age)), detail === null ? null : h("div", { class: CLASS.body }, detail.fields.length === 0 ? h("p", { class: CLASS.empty }, txt(t("toolsNoSchema"))) : h("ul", { class: CLASS.list }, ...detail.fields.map((field) => h("li", { class: CLASS.row }, h("span", { class: CLASS.state }, txt(field.name)), h("span", { class: CLASS.sub }, txt(field.text)), detail.required.includes(field.name) ? h("span", { class: CLASS.badge }, txt(t("toolsRequired"))) : null)), detail.truncated ? h("li", { class: CLASS.empty }, txt(t("toolsSchemaMore", { n: detail.fields.length }))) : null)));
}
/** The whole tab: toolbar, filters, rows, and the three panel states. */
function Tools(props) {
	const { snapshot } = props;
	if (snapshot.damaged) return h("div", { class: CLASS.root }, ErrorState({ message: snapshot.damaged }));
	if (snapshot.loading && snapshot.rows.length === 0) return h("div", { class: CLASS.root }, LoadingState());
	if (snapshot.error && snapshot.rows.length === 0) return h("div", { class: CLASS.root }, ErrorState({ message: snapshot.error }));
	const rows = filterToolRows(snapshot.rows, {
		query: props.query,
		connector: props.connector,
		status: props.status
	});
	const ids = connectorIds(snapshot.rows);
	const status = props.status ?? "all";
	const toolbar = h("div", { class: CLASS.toolbar }, h("input", {
		class: CLASS.search,
		type: "search",
		value: props.query ?? "",
		placeholder: t("searchPlaceholder"),
		"aria-label": t("searchPlaceholder"),
		onInput: (event) => {
			const target = event;
			props.onQuery?.(typeof target.target?.value === "string" ? target.target.value : "");
		}
	}), ...TOOL_STATUSES.map((key) => h("button", {
		class: CLASS.chip,
		type: "button",
		"data-filter": key,
		"aria-pressed": status === key ? "true" : "false",
		onClick: () => props.onStatus?.(key)
	}, txt(key === "all" ? t("toolsStatusAll") : key === "allow" ? t("toolsAllow") : t("toolsReview")))), ...ids.map((id) => h("button", {
		class: CLASS.chip,
		type: "button",
		"data-connector": id,
		"aria-pressed": props.connector === id ? "true" : "false",
		onClick: () => props.onConnector?.(props.connector === id ? "" : id)
	}, txt(id))));
	const body = rows.length === 0 ? EmptyState({
		message: snapshot.rows.length === 0 ? t("toolsEmpty") : t("toolsNoMatch"),
		hint: snapshot.rows.length === 0 ? t("toolsEmptyHint") : void 0
	}) : h("div", { class: CLASS.list }, ...rows.map((row) => ToolItem(row, props)));
	return h("div", { class: CLASS.root }, toolbar, body);
}

//#endregion
//#region src/client/visual/header.ts
const HEADER_STYLE_ID = "mcr-v2-header-style";
const HEADER = {
	base: "mcr_v2_header",
	icon: "mcr_v2_header_icon",
	head: "mcr_v2_header_head",
	title: "mcr_v2_header_title",
	subtitle: "mcr_v2_header_sub",
	actions: "mcr_v2_header_actions",
	close: "mcr_v2_header_close"
};
const TABS = {
	bar: "mcr_v2_tabbar",
	underline: "mcr_v2_tabbar_underline",
	pills: "mcr_v2_tabbar_pills",
	narrow: "mcr_v2_tabbar_narrow",
	tab: "mcr_v2_tab",
	tabNarrow: "mcr_v2_tab_narrow",
	active: "mcr_v2_tab_active",
	icon: "mcr_v2_tab_icon",
	label: "mcr_v2_tab_label",
	count: "mcr_v2_tab_count"
};
/** Underline or pills variant, plus the narrow icon-rail switch. */
function tabbarClass(variant = "underline", narrow = false) {
	const names = [TABS.bar, variant === "pills" ? TABS.pills : TABS.underline];
	if (narrow) names.push(TABS.narrow);
	return names.join(" ");
}
/** Zero / missing counts never render a badge. */
function tabCountBadge(count, tone = "idle") {
	if (count === void 0 || count === null || !Number.isFinite(count) || count === 0) return null;
	return h("span", {
		class: TABS.count,
		"data-tone": tone
	}, String(count));
}
function HeaderVisual(props) {
	const actions = props.actions ?? [];
	return h("header", { class: HEADER.base }, props.icon ? h("span", {
		class: HEADER.icon,
		"aria-hidden": "true"
	}, props.icon) : null, h("div", { class: HEADER.head }, h("h1", {
		class: HEADER.title,
		title: props.title
	}, props.title), props.subtitle ? h("p", {
		class: HEADER.subtitle,
		title: props.subtitle
	}, props.subtitle) : null), actions.length > 0 ? h("div", { class: HEADER.actions }, ...actions) : null, props.onClose ? h("button", {
		type: "button",
		class: HEADER.close,
		title: props.closeLabel ?? "关闭",
		"aria-label": props.closeLabel ?? "关闭",
		onClick: () => {
			props.onClose?.();
		}
	}, "✕") : null);
}
function TabBarVisual(props) {
	const variant = props.variant ?? "underline";
	const narrow = props.narrow === true;
	return h("div", {
		class: tabbarClass(variant, narrow),
		role: "tablist",
		"data-variant": variant
	}, ...props.tabs.map((tab) => {
		const on = tab.id === props.active;
		const badge = tabCountBadge(tab.count, tab.tone ?? "idle");
		return h("button", {
			type: "button",
			role: "tab",
			id: `mcr_tab_${tab.id}`,
			class: [
				TABS.tab,
				on ? TABS.active : "",
				narrow ? TABS.tabNarrow : ""
			].filter(Boolean).join(" "),
			"aria-selected": on ? "true" : "false",
			"aria-controls": `mcr_panel_${tab.id}`,
			title: tab.label,
			"aria-label": tab.label,
			onClick: () => {
				props.onTab?.(tab.id);
			}
		}, tab.icon ? h("span", {
			class: TABS.icon,
			"aria-hidden": "true"
		}, tab.icon) : null, h("span", { class: TABS.label }, tab.label), badge);
	}));
}
function headerCss() {
	const v = VISUAL;
	const m = v.motion;
	const rules = [];
	const add = (selector, body) => {
		rules.push(`${selector}{${body}}`);
	};
	const focus = "outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px";
	add(`.${HEADER.base}`, `box-sizing:border-box;display:flex;align-items:flex-start;gap:${v.space[8]};min-width:0`);
	add(`.${HEADER.icon}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:20px;height:20px;border-radius:${v.radius.sm};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:${v.type.lg};line-height:${v.line.md}`);
	add(`.${HEADER.head}`, "box-sizing:border-box;display:flex;flex-direction:column;gap:2px;flex:1 1 auto;min-width:0");
	add(`.${HEADER.title}`, `margin:0;font-size:${v.type.lg};font-weight:${v.weight.semibold};line-height:${v.line.md};color:var(--dsw-alias-label-primary, inherit);overflow:hidden;text-overflow:ellipsis;white-space:nowrap`);
	add(`.${HEADER.subtitle}`, `margin:0;font-size:${v.type.sm};font-weight:${v.weight.regular};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));overflow:hidden;text-overflow:ellipsis;white-space:nowrap`);
	add(`.${HEADER.actions}`, "display:flex;align-items:center;gap:4px;flex:none;margin-left:auto");
	add(`.${HEADER.close}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;border:0;border-radius:${v.radius.sm};background:transparent;color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));font:inherit;cursor:pointer;transition:background-color ${m.hover} ${m.easing},opacity ${m.hover} ${m.easing}`);
	add(`.${HEADER.close}:hover`, "background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));color:var(--dsw-alias-label-primary, inherit)");
	add(`.${HEADER.close}:active`, "opacity:.86");
	add(`.${HEADER.close}:focus-visible`, focus);
	add(`.${HEADER.close}[disabled]`, "opacity:.5;cursor:not-allowed");
	add(`.${TABS.bar}`, `box-sizing:border-box;position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:${v.space[4]};min-width:0;border-bottom:1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.25));padding-bottom:2px;background:var(--dsw-alias-bg-base, transparent)`);
	add(`.${TABS.tab}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:${v.space[6]};height:28px;padding:0 ${v.space[12]};border:0;border-radius:${v.radius.sm};background:transparent;color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font:inherit;font-size:${v.type.sm};font-weight:${v.weight.regular};line-height:${v.line.sm};cursor:pointer;white-space:nowrap;transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing},color ${m.hover} ${m.easing}`);
	add(`.${TABS.tab}:hover`, "background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10))");
	add(`.${TABS.tab}:active`, "opacity:.86");
	add(`.${TABS.tab}:focus-visible`, focus);
	add(`.${TABS.tab}[disabled]`, "opacity:.5;cursor:not-allowed");
	add(`.${TABS.underline} .${TABS.active}`, "color:var(--dsw-alias-label-primary, inherit);font-weight:" + v.weight.semibold + ";box-shadow:inset 0 -2px 0 var(--dsw-alias-brand-primary, rgba(127,127,127,.6))");
	add(`.${TABS.pills} .${TABS.tab}`, `border-radius:${v.radius.pill}`);
	add(`.${TABS.pills} .${TABS.active}`, "color:var(--dsw-alias-label-primary, inherit);font-weight:" + v.weight.semibold + ";background:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.10));box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l2, rgba(127,127,127,.35))");
	add(`.${TABS.icon}`, "display:inline-flex;align-items:center;justify-content:center;font-size:13px;line-height:1;color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))");
	add(`.${TABS.label}`, "overflow:hidden;text-overflow:ellipsis;white-space:nowrap");
	add(`.${TABS.count}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 ${v.space[4]};border-radius:${v.radius.pill};font-size:${v.type.xs};font-weight:${v.weight.semibold};line-height:1;color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.12))`);
	add(`.${TABS.count}:empty`, "display:none");
	add(`.${TABS.narrow} .${TABS.label}`, "display:none");
	add(`.${TABS.tabNarrow}`, `padding:0 ${v.space[6]}`);
	return assertNoRawColor(rules.join("\n"));
}
const HEADER_CSS = headerCss();
const injected$8 = /* @__PURE__ */ new WeakMap();
/**
* Inject the header/tab stylesheet once per document (refcounted); returns a
* disposer so panel.destroy() releases exactly this render's reference.
*/
function injectHeaderStyles(doc) {
	const host = doc ?? globalThis.document;
	if (!host || typeof host.createElement !== "function" || !host.head) return () => {};
	const key = host;
	let live = injected$8.get(key);
	if (!live) {
		const node = host.createElement("style");
		node.id = HEADER_STYLE_ID;
		node.textContent = headerCss();
		host.head.appendChild(node);
		live = {
			node,
			refs: 0
		};
		injected$8.set(key, live);
	}
	const record = live;
	record.refs += 1;
	let released = false;
	return () => {
		if (released) return;
		released = true;
		record.refs -= 1;
		if (record.refs > 0) return;
		injected$8.delete(key);
		try {
			const parent = record.node.parentNode;
			if (parent && typeof parent.removeChild === "function") parent.removeChild(record.node);
		} catch {}
	};
}

//#endregion
//#region src/client/visual/drawer.ts
const DRAWER_STYLE_ID = "mcr-v2-drawer-style";
const DRAWER = {
	overlay: "mcr_v2_drawer_overlay",
	panel: "mcr_v2_drawer",
	header: "mcr_v2_drawer_header",
	title: "mcr_v2_drawer_title",
	close: "mcr_v2_drawer_close",
	body: "mcr_v2_drawer_body"
};
/** Return focus to the element that opened the drawer. */
function restoreFocus(previous) {
	if (!previous || typeof previous.focus !== "function") return false;
	try {
		previous.focus();
		return true;
	} catch {
		return false;
	}
}
function DrawerVisual(props) {
	if (props.open === false) return null;
	return h("div", {
		class: DRAWER.overlay,
		"data-state": "open",
		onClick: () => {
			props.onClose?.();
		}
	}, h("aside", {
		class: DRAWER.panel,
		role: "dialog",
		"aria-modal": "true",
		"aria-label": props.title,
		onClick: (event) => {
			event?.stopPropagation?.();
		}
	}, h("header", { class: DRAWER.header }, h("h2", { class: DRAWER.title }, props.title), props.onClose ? h("button", {
		type: "button",
		class: DRAWER.close,
		title: props.closeLabel ?? "关闭",
		"aria-label": props.closeLabel ?? "关闭",
		onClick: () => {
			props.onClose?.();
		}
	}, "✕") : null), h("div", { class: DRAWER.body }, ...props.children ?? [])));
}
function drawerCss() {
	const v = VISUAL;
	const m = v.motion;
	const rules = [];
	const add = (selector, body) => {
		rules.push(`${selector}{${body}}`);
	};
	const focus = "outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px";
	add(`.${DRAWER.overlay}`, `position:absolute;inset:0;z-index:20;display:flex;justify-content:flex-end;background:var(--dsw-alias-bg-overlay, rgba(15,23,42,.45));transition:opacity ${m.enter} ${m.easing}`);
	add(`.${DRAWER.panel}`, `box-sizing:border-box;position:relative;display:flex;flex-direction:column;gap:${v.space[8]};width:420px;max-width:100%;height:100%;padding:${v.space[16]};background:var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base, #fff));color:var(--dsw-alias-label-primary, inherit);border-left:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));box-shadow:${v.elevation.e3};transform:translateX(0);transition:transform ${m.enter} ${m.easing};animation:mcr_v2_drawer_enter ${m.enter} ${m.easing}`);
	add(`.${DRAWER.header}`, "display:flex;align-items:center;gap:" + v.space[8] + ";min-width:0");
	add(`.${DRAWER.title}`, `margin:0;flex:1 1 auto;min-width:0;font-size:${v.type.md};font-weight:${v.weight.semibold};line-height:${v.line.md};color:var(--dsw-alias-label-primary, inherit);overflow:hidden;text-overflow:ellipsis;white-space:nowrap`);
	add(`.${DRAWER.close}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;border:0;border-radius:${v.radius.sm};background:transparent;color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));font:inherit;cursor:pointer;transition:background-color ${m.hover} ${m.easing},opacity ${m.hover} ${m.easing}`);
	add(`.${DRAWER.close}:hover`, "background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));color:var(--dsw-alias-label-primary, inherit)");
	add(`.${DRAWER.close}:active`, "opacity:.86");
	add(`.${DRAWER.close}:focus-visible`, focus);
	add(`.${DRAWER.close}[disabled]`, "opacity:.5;cursor:not-allowed");
	add(`.${DRAWER.body}`, "flex:1 1 auto;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:" + v.space[8]);
	rules.push("@keyframes mcr_v2_drawer_enter{from{transform:translateX(100%);opacity:.6}to{transform:translateX(0);opacity:1}}");
	rules.push("@media (max-width:639px){." + DRAWER.overlay + " ." + DRAWER.panel + "{width:100%}}");
	rules.push("@container (max-width:639px){." + DRAWER.overlay + " ." + DRAWER.panel + "{width:100%}}");
	rules.push("@media (prefers-reduced-motion:reduce){." + DRAWER.overlay + "{transition-duration:" + m.reduce + ";animation:none}." + DRAWER.panel + "{transition-duration:" + m.reduce + ";animation:none}}");
	return assertNoRawColor(rules.join("\n"));
}
const DRAWER_CSS = drawerCss();
const injected$7 = /* @__PURE__ */ new WeakMap();
function injectDrawerStyles(doc) {
	const host = doc ?? globalThis.document;
	if (!host || typeof host.createElement !== "function" || !host.head) return () => {};
	const key = host;
	let live = injected$7.get(key);
	if (!live) {
		const node = host.createElement("style");
		node.id = DRAWER_STYLE_ID;
		node.textContent = drawerCss();
		host.head.appendChild(node);
		live = {
			node,
			refs: 0
		};
		injected$7.set(key, live);
	}
	const record = live;
	record.refs += 1;
	let released = false;
	return () => {
		if (released) return;
		released = true;
		record.refs -= 1;
		if (record.refs > 0) return;
		injected$7.delete(key);
		try {
			const parent = record.node.parentNode;
			if (parent && typeof parent.removeChild === "function") parent.removeChild(record.node);
		} catch {}
	};
}

//#endregion
//#region src/client/visual/skin-connectors.ts
const SKIN_CONNECTORS_STYLE_ID = "mcr-v2-skin-connectors-style";
const SKIN = {
	root: "mcr_v2_connectors",
	card: "mcr_v2_connector_card",
	dot: "mcr_v2_status_dot",
	dotOk: "mcr_v2_status_dot_ok",
	dotPending: "mcr_v2_status_dot_pending",
	dotFailed: "mcr_v2_status_dot_failed",
	toolBadge: "mcr_v2_tool_badge",
	probeAction: "mcr_v2_connector_probe"
};
/** Success / pending confirmation / failure; unprobed rows count as pending. */
function connectorStatus(row) {
	if (row.pendingConfirmation === true) return "pending";
	if (row.probe && row.probe.ok === true) return "ok";
	if (row.probe && row.probe.ok === false) return "failed";
	return "pending";
}
function statusDotClass(status) {
	const tone = status === "ok" ? SKIN.dotOk : status === "failed" ? SKIN.dotFailed : SKIN.dotPending;
	return `${SKIN.dot} ${tone}`;
}
function connectorToolCount(row) {
	const names = /* @__PURE__ */ new Set();
	for (const name$1 of row.grantedTools ?? []) names.add(name$1);
	for (const name$1 of Object.keys(row.toolPermissions ?? {})) names.add(name$1);
	return names.size;
}
function toolCountBadge(row) {
	const count = connectorToolCount(row);
	return h("span", {
		class: SKIN.toolBadge,
		"data-tools": String(count),
		title: String(count)
	}, String(count));
}
/** Four view branches so loading/error/empty are explicit, not vague fallthroughs. */
function connectorViewState(snapshot) {
	const rows = snapshot.rows ?? [];
	if (snapshot.loading && rows.length === 0) return "loading";
	if (snapshot.error && rows.length === 0) return "error";
	if (rows.length === 0) return "empty";
	return "ready";
}
/**
* Patch exactly one row from a probe outcome. The snapshot revision increments
* once; every other row keeps its identity. No full status refresh is issued.
*/
function applyProbeOutcome(snapshot, id, outcome) {
	const index = snapshot.rows.findIndex((row$1) => row$1.id === id);
	if (index < 0) return snapshot;
	const row = snapshot.rows[index];
	const probe = {
		ok: outcome.ok === true,
		...typeof outcome.code === "string" ? { code: outcome.code } : {},
		...typeof outcome.message === "string" ? { message: outcome.message } : {},
		...typeof outcome.latencyMs === "number" ? { latencyMs: outcome.latencyMs } : {}
	};
	const rows = snapshot.rows.slice();
	rows[index] = {
		...row,
		probe
	};
	return {
		...snapshot,
		rows,
		revision: snapshot.revision + 1,
		loading: false
	};
}
function cloneSkinned(node, rows) {
	const props = { ...node.props };
	let children = node.children.map((child) => typeof child === "string" ? child : cloneSkinned(child, rows));
	const classes$1 = (typeof props.class === "string" ? props.class : "").split(/\s+/).filter(Boolean);
	if (props["data-action"] === "probe") {
		if (!classes$1.includes(SKIN.probeAction)) classes$1.push(SKIN.probeAction);
		props.class = classes$1.join(" ");
	}
	if (classes$1.includes(CLASS.row) && typeof props["data-row"] === "string") {
		const row = rows.get(props["data-row"]);
		if (row) {
			const status = connectorStatus(row);
			if (!classes$1.includes(SKIN.card)) classes$1.push(SKIN.card);
			props.class = classes$1.join(" ");
			props["data-status"] = status;
			children = [h("span", {
				class: statusDotClass(status),
				"aria-hidden": "true"
			}), ...children];
			const headIndex = children.findIndex((child) => typeof child !== "string" && String(child.props.class ?? "").split(/\s+/).includes(CLASS.head));
			if (headIndex >= 0) {
				const head = children[headIndex];
				children[headIndex] = {
					...head,
					children: [...head.children, toolCountBadge(row)]
				};
			}
		}
	}
	return {
		...node,
		props,
		children
	};
}
function skinConnectors(tree, rows, snapshot) {
	const skinned = cloneSkinned(tree, new Map(rows.map((row) => [row.id, row])));
	return h("div", {
		class: SKIN.root,
		"data-view": "connectors-skin",
		"data-view-state": connectorViewState(snapshot)
	}, skinned);
}
function connectorSkinCss() {
	const v = VISUAL;
	const m = v.motion;
	const rules = [];
	const add = (selector, body) => {
		rules.push(`${selector}{${body}}`);
	};
	add(`.${SKIN.root}`, "box-sizing:border-box;min-width:0;container-type:inline-size");
	add(`.${SKIN.root} .${CLASS.list}`, `display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:${v.grid.gap}`);
	add(`.${SKIN.card}`, [
		"box-sizing:border-box;position:relative;flex-wrap:wrap;align-items:flex-start;gap:" + v.space[8],
		`min-height:${cardHeight()}px;padding:${CARD_METRICS.paddingY}px ${CARD_METRICS.paddingX}px;border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-radius:${CARD_METRICS.radius}`,
		"background:var(--dsw-alias-bg-layer-1, transparent)",
		`transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing},border-color ${m.hover} ${m.easing}`
	].join(";") + ";");
	add(`.${SKIN.card}:hover`, `background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));box-shadow:${v.elevation.e1};border-color:var(--dsw-alias-border-l2, rgba(127,127,127,.35))`);
	add(`.${SKIN.card}[data-status='failed']`, "border-color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.45));background:var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.10))");
	add(`.${SKIN.dot}`, `box-sizing:border-box;display:inline-block;flex:none;width:8px;height:8px;margin-top:6px;border-radius:${v.radius.pill}`);
	add(`.${SKIN.dotOk}`, "background:var(--dsw-alias-state-success-primary, rgba(103,194,58,.95))");
	add(`.${SKIN.dotPending}`, "background:var(--dsw-alias-state-warn-primary, rgba(230,162,60,.95))");
	add(`.${SKIN.dotFailed}`, "background:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95))");
	add(`.${SKIN.toolBadge}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 ${v.space[6]};margin-left:auto;border-radius:${v.radius.pill};background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.12));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:${v.type.xs};font-weight:${v.weight.semibold};line-height:1`);
	add(`.${SKIN.probeAction}`, `min-height:24px;border-radius:${v.radius.sm}`);
	rules.push(`@container (max-width:959px){.${SKIN.root} .${CLASS.list}{grid-template-columns:repeat(2,minmax(0,1fr))}}`);
	rules.push(`@container (max-width:639px){.${SKIN.root} .${CLASS.list}{grid-template-columns:1fr}}`);
	rules.push(`@supports not (container-type:inline-size){@media (max-width:959px){.${SKIN.root} .${CLASS.list}{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:639px){.${SKIN.root} .${CLASS.list}{grid-template-columns:1fr}}}`);
	return assertNoRawColor(rules.join("\n"));
}
const CONNECTOR_SKIN_CSS = connectorSkinCss();
const injected$6 = /* @__PURE__ */ new WeakMap();
function injectSkinConnectorsStyles(doc) {
	const host = doc ?? globalThis.document;
	if (!host || typeof host.createElement !== "function" || !host.head) return () => {};
	const key = host;
	let live = injected$6.get(key);
	if (!live) {
		const node = host.createElement("style");
		node.id = SKIN_CONNECTORS_STYLE_ID;
		node.textContent = connectorSkinCss();
		host.head.appendChild(node);
		live = {
			node,
			refs: 0
		};
		injected$6.set(key, live);
	}
	const record = live;
	record.refs += 1;
	let released = false;
	return () => {
		if (released) return;
		released = true;
		record.refs -= 1;
		if (record.refs > 0) return;
		injected$6.delete(key);
		try {
			const parent = record.node.parentNode;
			if (parent && typeof parent.removeChild === "function") parent.removeChild(record.node);
		} catch {}
	};
}

//#endregion
//#region src/client/visual/skin-overview.ts
const SKIN_OVERVIEW_STYLE_ID = "mcr-v2-skin-overview-style";
const SKIN_OVERVIEW = {
	root: "mcr_v2_overview",
	kpiGrid: "mcr_v2_kpi_grid",
	kpi: "mcr_v2_kpi",
	kpiValue: "mcr_v2_kpi_value",
	kpiLabel: "mcr_v2_kpi_label",
	anomalyList: "mcr_v2_anomaly_list",
	anomalyRow: "mcr_v2_anomaly_row"
};
/** Deterministic KPI formatting: rounded, thousands-grouped, invalid -> 0. */
function formatKpi(value) {
	const n = typeof value === "number" ? value : Number(value);
	if (!Number.isFinite(n)) return "0";
	const rounded = Math.round(n);
	return (rounded < 0 ? "-" : "") + String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
/** 3 auth/permission, 2 timeout/connection/http, 1 everything else. */
function anomalySeverity(entry) {
	if (typeof entry.severity === "number" && Number.isFinite(entry.severity)) return entry.severity;
	const code = String(entry.code ?? "") + " " + String(entry.message ?? "");
	if (/E_(AUTH|PERM|FORBID)|\b40[13]\b/i.test(code)) return 3;
	if (/E_(TIMEOUT|CONN|HTTP|TLS|DNS)|\b5\d\d\b|timeout|refused/i.test(code)) return 2;
	return 1;
}
function textOf(node) {
	if (typeof node === "string") return node;
	if (!node) return "";
	return node.children.map((child) => textOf(child)).join("").trim();
}
function isStat(node) {
	return typeof node !== "string" && node.props?.["data-stat"] !== void 0;
}
function isAnomalyRow(node) {
	return typeof node !== "string" && node.props?.["data-row"] !== void 0;
}
function skinStat(node) {
	const valueNode = node.children.find((child) => typeof child !== "string" && String(child.props.class ?? "").split(/\s+/).includes(CLASS.stateMsg));
	const labelNode = node.children.find((child) => typeof child !== "string" && String(child.props.class ?? "").split(/\s+/).includes(CLASS.badge));
	const raw = textOf(valueNode);
	const tone = typeof node.props["data-tone"] === "string" ? node.props["data-tone"] : void 0;
	const props = {
		class: SKIN_OVERVIEW.kpi,
		"data-kpi": String(node.props["data-stat"])
	};
	if (tone !== void 0) props["data-tone"] = tone;
	return h("div", props, h("span", { class: SKIN_OVERVIEW.kpiValue }, formatKpi(raw)), h("span", { class: SKIN_OVERVIEW.kpiLabel }, textOf(labelNode) || String(node.props["data-stat"])));
}
function cloneNode$3(node, codeById) {
	if (typeof node === "string") return node;
	if (isStat(node)) return skinStat(node);
	const props = { ...node.props };
	const classText = String(props.class ?? "");
	if (props["data-view"] === "overview") props.class = classText.includes(SKIN_OVERVIEW.root) ? classText : `${classText} ${SKIN_OVERVIEW.root}`.trim();
	const rawChildren = node.children;
	let children = rawChildren.map((child) => cloneNode$3(child, codeById));
	if (rawChildren.length > 0 && rawChildren.every(isStat)) children = [h("div", { class: SKIN_OVERVIEW.kpiGrid }, ...children)];
	else if (rawChildren.length > 0 && rawChildren.every(isAnomalyRow)) {
		const items = children.map((child, index) => {
			const original = rawChildren[index];
			const id = String(original.props["data-row"] ?? "");
			const severity = anomalySeverity({ code: codeById.get(id) ?? textOf(original.children[0]) });
			const nextProps = { ...child.props };
			const cls = String(nextProps.class ?? "");
			if (!cls.split(/\s+/).includes(SKIN_OVERVIEW.anomalyRow)) nextProps.class = `${cls} ${SKIN_OVERVIEW.anomalyRow}`.trim();
			nextProps["data-severity"] = String(severity);
			return {
				node: {
					...child,
					props: nextProps
				},
				severity,
				index
			};
		});
		items.sort((a, b) => b.severity - a.severity || a.index - b.index);
		children = items.map((item) => item.node);
	}
	return {
		...node,
		props,
		children
	};
}
/** Wrap an Overview VNode with KPI cards and severity-sorted anomaly rows. */
function skinOverview(tree, failures = []) {
	return cloneNode$3(tree, new Map(failures.map((entry) => [entry.id, entry.code])));
}
function overviewSkinCss() {
	const v = VISUAL;
	const m = v.motion;
	const rules = [];
	const add = (selector, body) => {
		rules.push(`${selector}{${body}}`);
	};
	add(`.${SKIN_OVERVIEW.root}`, "box-sizing:border-box;min-width:0;container-type:inline-size");
	add(`.${SKIN_OVERVIEW.kpiGrid}`, `display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${v.grid.gap};min-width:0`);
	add(`.${SKIN_OVERVIEW.kpi}`, `box-sizing:border-box;display:flex;flex-direction:column;align-items:flex-start;gap:${v.space[4]};padding:${v.space[16]};border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-radius:${v.radius.md};background:var(--dsw-alias-bg-layer-1, transparent);transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing}`);
	add(`.${SKIN_OVERVIEW.kpi}:hover`, `background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));box-shadow:${v.elevation.e1}`);
	add(`.${SKIN_OVERVIEW.kpiValue}`, `font-size:${v.type.xl};font-weight:${v.weight.semibold};line-height:${v.line.xl};color:var(--dsw-alias-label-primary, inherit)`);
	add(`.${SKIN_OVERVIEW.kpi}[data-tone='err'] .${SKIN_OVERVIEW.kpiValue}`, "color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95))");
	add(`.${SKIN_OVERVIEW.kpi}[data-tone='ok'] .${SKIN_OVERVIEW.kpiValue}`, "color:var(--dsw-alias-state-success-primary, rgba(103,194,58,.95))");
	add(`.${SKIN_OVERVIEW.kpiLabel}`, `font-size:${v.type.sm};font-weight:${v.weight.regular};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))`);
	add(`.${SKIN_OVERVIEW.anomalyRow}`, `box-sizing:border-box;display:flex;align-items:center;gap:${v.space[8]};min-height:40px;padding:${v.space[8]} ${v.space[12]};border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-left-width:3px;border-radius:${v.radius.sm};background:var(--dsw-alias-bg-layer-1, transparent);transition:background-color ${m.hover} ${m.easing}`);
	add(`.${SKIN_OVERVIEW.anomalyRow}:hover`, "background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10))");
	add(`.${SKIN_OVERVIEW.anomalyRow}[data-severity='3']`, "border-left-color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95))");
	add(`.${SKIN_OVERVIEW.anomalyRow}[data-severity='2']`, "border-left-color:var(--dsw-alias-state-warn-primary, rgba(230,162,60,.95))");
	add(`.${SKIN_OVERVIEW.anomalyRow}[data-severity='1']`, "border-left-color:var(--dsw-alias-border-l2, rgba(127,127,127,.35))");
	rules.push(`@container (max-width:959px){.${SKIN_OVERVIEW.kpiGrid}{grid-template-columns:repeat(2,minmax(0,1fr))}}`);
	rules.push(`@container (max-width:639px){.${SKIN_OVERVIEW.kpiGrid}{grid-template-columns:1fr}}`);
	rules.push(`@supports not (container-type:inline-size){@media (max-width:959px){.${SKIN_OVERVIEW.kpiGrid}{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:639px){.${SKIN_OVERVIEW.kpiGrid}{grid-template-columns:1fr}}}`);
	return assertNoRawColor(rules.join("\n"));
}
const OVERVIEW_SKIN_CSS = overviewSkinCss();
const injected$5 = /* @__PURE__ */ new WeakMap();
function injectSkinOverviewStyles(doc) {
	const host = doc ?? globalThis.document;
	if (!host || typeof host.createElement !== "function" || !host.head) return () => {};
	const key = host;
	let live = injected$5.get(key);
	if (!live) {
		const node = host.createElement("style");
		node.id = SKIN_OVERVIEW_STYLE_ID;
		node.textContent = overviewSkinCss();
		host.head.appendChild(node);
		live = {
			node,
			refs: 0
		};
		injected$5.set(key, live);
	}
	const record = live;
	record.refs += 1;
	let released = false;
	return () => {
		if (released) return;
		released = true;
		record.refs -= 1;
		if (record.refs > 0) return;
		injected$5.delete(key);
		try {
			const parent = record.node.parentNode;
			if (parent && typeof parent.removeChild === "function") parent.removeChild(record.node);
		} catch {}
	};
}

//#endregion
//#region src/client/visual/skin-tools.ts
const SKIN_TOOLS_STYLE_ID = "mcr-v2-skin-tools-style";
const PARAM_MAX_DEPTH = 3;
const SKIN_TOOLS = {
	root: "mcr_v2_tools",
	card: "mcr_v2_tool_card",
	paramTree: "mcr_v2_param_tree",
	param: "mcr_v2_param",
	paramName: "mcr_v2_param_name",
	paramType: "mcr_v2_param_type",
	paramDesc: "mcr_v2_param_desc",
	required: "mcr_v2_param_required",
	cycle: "mcr_v2_param_cycle",
	missing: "mcr_v2_param_missing"
};
function dash(value) {
	return typeof value === "string" && value.trim() !== "" ? value : "—";
}
function typeOf(spec) {
	if (typeof spec.type === "string" && spec.type.trim() !== "") return spec.type;
	if (Array.isArray(spec.type) && spec.type.length > 0) return spec.type.map(String).join(" | ");
	return "—";
}
function childSpecs(spec) {
	if (spec.properties !== null && typeof spec.properties === "object" && !Array.isArray(spec.properties)) return spec.properties;
	if (spec.items !== null && typeof spec.items === "object" && !Array.isArray(spec.items)) return { items: spec.items };
	return {};
}
function paramNode(name$1, spec, required, level, ancestors, maxDepth) {
	const record = spec !== null && typeof spec === "object" ? spec : {};
	if (ancestors.has(record)) return {
		name: dash(name$1),
		type: "cycle",
		description: "—",
		required,
		level,
		cycle: true,
		children: []
	};
	const node = {
		name: dash(name$1),
		type: typeOf(record),
		description: dash(record.description),
		required,
		level,
		children: []
	};
	if (level < maxDepth) {
		const children = childSpecs(record);
		const names = Object.keys(children);
		if (names.length > 0) {
			ancestors.add(record);
			const requiredList = Array.isArray(record.required) ? record.required.filter((v) => typeof v === "string") : [];
			node.children = names.map((childName) => paramNode(childName, children[childName], requiredList.includes(childName), level + 1, ancestors, maxDepth));
			ancestors.delete(record);
		}
	}
	return node;
}
/** Build up to three levels of parameter nodes; cycles become a marker node. */
function paramTree(schema, maxDepth = PARAM_MAX_DEPTH) {
	if (schema === null || schema === void 0 || typeof schema !== "object") return [{
		name: "—",
		type: "—",
		description: "—",
		required: false,
		level: 1,
		missing: true,
		children: []
	}];
	const root = schema;
	const properties = childSpecs(root);
	const names = Object.keys(properties);
	if (names.length === 0) return [{
		name: "—",
		type: typeOf(root),
		description: dash(root.description),
		required: false,
		level: 1,
		missing: true,
		children: []
	}];
	const required = Array.isArray(root.required) ? root.required.filter((v) => typeof v === "string") : [];
	const ancestors = /* @__PURE__ */ new WeakSet();
	ancestors.add(root);
	const nodes = names.map((name$1) => paramNode(name$1, properties[name$1], required.includes(name$1), 1, ancestors, Math.max(1, maxDepth)));
	ancestors.delete(root);
	return nodes;
}
function paramVNode(node) {
	const props = {
		class: [
			SKIN_TOOLS.param,
			`mcr_v2_param_l${Math.min(3, Math.max(1, node.level))}`,
			node.required ? SKIN_TOOLS.required : "",
			node.missing ? SKIN_TOOLS.missing : "",
			node.cycle ? SKIN_TOOLS.cycle : ""
		].filter(Boolean).join(" "),
		"data-level": String(node.level),
		"data-required": node.required ? "true" : "false"
	};
	if (node.missing) props["data-missing"] = "true";
	if (node.cycle) props["data-cycle"] = "true";
	return h("div", props, h("span", { class: SKIN_TOOLS.paramName }, node.name), h("span", { class: SKIN_TOOLS.paramType }, node.type), node.required ? h("span", {
		class: SKIN_TOOLS.required,
		"aria-label": "required"
	}, "*") : null, node.description === "—" ? null : h("span", { class: SKIN_TOOLS.paramDesc }, node.description), node.children.length > 0 ? h("div", { class: SKIN_TOOLS.paramTree }, ...node.children.map(paramVNode)) : null);
}
function renderParamTree(nodes) {
	return h("div", {
		class: SKIN_TOOLS.paramTree,
		"data-param-tree": "true"
	}, ...nodes.map(paramVNode));
}
function cloneNode$2(node, rows) {
	if (typeof node === "string") return node;
	const props = { ...node.props };
	const classes$1 = String(props.class ?? "").split(/\s+/).filter(Boolean);
	let children = node.children.map((child) => cloneNode$2(child, rows));
	if (typeof props["data-id"] === "string" && classes$1.includes(CLASS.row)) {
		const row = rows.get(props["data-id"]);
		if (row) {
			if (!classes$1.includes(SKIN_TOOLS.card)) classes$1.push(SKIN_TOOLS.card);
			props.class = classes$1.join(" ");
			props["data-tool"] = row.tool ?? row.id;
			if (props["aria-expanded"] === "true") {
				const tree = paramTree(row.schema ?? row.parameters);
				children = [...children, renderParamTree(tree)];
			}
		}
	}
	return {
		...node,
		props,
		children
	};
}
function skinTools(tree, rows) {
	const cloned = cloneNode$2(tree, new Map(rows.map((row) => [row.id, row])));
	return h("div", {
		class: SKIN_TOOLS.root,
		"data-view": "tools-skin"
	}, cloned);
}
function toolsSkinCss() {
	const v = VISUAL;
	const m = v.motion;
	const rules = [];
	const add = (selector, body) => {
		rules.push(`${selector}{${body}}`);
	};
	add(`.${SKIN_TOOLS.root}`, "box-sizing:border-box;min-width:0;container-type:inline-size");
	add(`.${SKIN_TOOLS.root} .${CLASS.list}`, `display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${v.grid.gap};min-width:0`);
	add(`.${SKIN_TOOLS.card}`, [
		"box-sizing:border-box;position:relative;flex-direction:column;align-items:flex-start;gap:" + v.space[6],
		`min-height:${cardHeight()}px;padding:${CARD_METRICS.paddingY}px ${CARD_METRICS.paddingX}px;border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-radius:${CARD_METRICS.radius};background:var(--dsw-alias-bg-layer-1, transparent)`,
		`transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing},border-color ${m.hover} ${m.easing}`
	].join(";") + ";");
	add(`.${SKIN_TOOLS.card}:hover`, `background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));box-shadow:${v.elevation.e1};border-color:var(--dsw-alias-border-l3, rgba(127,127,127,.45))`);
	add(`.${SKIN_TOOLS.paramTree}`, `display:flex;flex-direction:column;gap:${v.space[4]};width:100%;min-width:0`);
	add(`.${SKIN_TOOLS.param}`, `box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:${v.space[6]};font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))`);
	add(".mcr_v2_param_l1", "padding-left:0");
	add(".mcr_v2_param_l2", "padding-left:12px");
	add(".mcr_v2_param_l3", "padding-left:24px");
	add(`.${SKIN_TOOLS.paramName}`, `font-weight:${v.weight.medium};color:var(--dsw-alias-label-primary, inherit)`);
	add(`.${SKIN_TOOLS.paramType}`, "color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))");
	add(`.${SKIN_TOOLS.paramDesc}`, "color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));min-width:0;word-break:break-word");
	add(`.${SKIN_TOOLS.required}`, "color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95));font-weight:" + v.weight.semibold);
	add(`.${SKIN_TOOLS.missing}`, "color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))");
	add(`.${SKIN_TOOLS.cycle}`, "color:var(--dsw-alias-state-warn-primary, rgba(230,162,60,.95))");
	rules.push(`@container (max-width:959px){.${SKIN_TOOLS.root} .${CLASS.list}{grid-template-columns:repeat(2,minmax(0,1fr))}}`);
	rules.push(`@container (max-width:639px){.${SKIN_TOOLS.root} .${CLASS.list}{grid-template-columns:1fr}}`);
	rules.push(`@supports not (container-type:inline-size){@media (max-width:959px){.${SKIN_TOOLS.root} .${CLASS.list}{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:639px){.${SKIN_TOOLS.root} .${CLASS.list}{grid-template-columns:1fr}}}`);
	return assertNoRawColor(rules.join("\n"));
}
const TOOLS_SKIN_CSS = toolsSkinCss();
const injected$4 = /* @__PURE__ */ new WeakMap();
function injectSkinToolsStyles(doc) {
	const host = doc ?? globalThis.document;
	if (!host || typeof host.createElement !== "function" || !host.head) return () => {};
	const key = host;
	let live = injected$4.get(key);
	if (!live) {
		const node = host.createElement("style");
		node.id = SKIN_TOOLS_STYLE_ID;
		node.textContent = toolsSkinCss();
		host.head.appendChild(node);
		live = {
			node,
			refs: 0
		};
		injected$4.set(key, live);
	}
	const record = live;
	record.refs += 1;
	let released = false;
	return () => {
		if (released) return;
		released = true;
		record.refs -= 1;
		if (record.refs > 0) return;
		injected$4.delete(key);
		try {
			const parent = record.node.parentNode;
			if (parent && typeof parent.removeChild === "function") parent.removeChild(record.node);
		} catch {}
	};
}

//#endregion
//#region src/client/visual/skin-diagnostics.ts
const SKIN_DIAGNOSTICS_STYLE_ID = "mcr-v2-skin-diagnostics-style";
const STAGE_ORDER = [
	"probe",
	"handshake",
	"ready"
];
const SKIN_DIAGNOSTICS = {
	root: "mcr_v2_diagnostics",
	card: "mcr_v2_diag_card",
	timeline: "mcr_v2_diag_timeline",
	stage: "mcr_v2_diag_stage",
	code: "mcr_v2_diag_code",
	suggestion: "mcr_v2_diag_suggestion",
	lastSuccess: "mcr_v2_diag_last_success"
};
function stageIndex(key) {
	const at = STAGE_ORDER.indexOf(key);
	return at < 0 ? STAGE_ORDER.length : at;
}
/** Canonical probe -> handshake -> ready order; unknown keys stay last and stable. */
function orderedStages(steps) {
	return steps.map((step, index) => ({
		step,
		index,
		order: stageIndex(step.key)
	})).sort((a, b) => a.order - b.order || a.index - b.index).map((entry) => entry.step);
}
function cloneNode$1(node) {
	if (typeof node === "string") return node;
	const props = { ...node.props };
	const classes$1 = String(props.class ?? "").split(/\s+/).filter(Boolean);
	let children = node.children.map(cloneNode$1);
	if (typeof props["data-id"] === "string" && typeof props["data-phase"] === "string") {
		if (!classes$1.includes(SKIN_DIAGNOSTICS.card)) classes$1.push(SKIN_DIAGNOSTICS.card);
		props.class = classes$1.join(" ");
	}
	if (props["data-stage"] !== void 0 && typeof props["data-stage-state"] === "string") {
		const toneClass = `mcr_v2_diag_stage_${props["data-stage-state"] === "done" ? "ok" : props["data-stage-state"] === "failed" ? "err" : props["data-stage-state"] === "pending" ? "idle" : "warn"}`;
		for (const extra of [SKIN_DIAGNOSTICS.stage, toneClass]) if (!classes$1.includes(extra)) classes$1.push(extra);
		props.class = classes$1.join(" ");
	}
	if (classes$1.includes(CLASS.badge) && typeof props["data-code"] !== "string") {
		if (!classes$1.includes(SKIN_DIAGNOSTICS.code)) classes$1.push(SKIN_DIAGNOSTICS.code);
		props.class = classes$1.join(" ");
	}
	if (rawStageChildren(node)) children = orderedStages(children.filter((c) => typeof c !== "string").map((c) => ({
		key: String(c.props["data-stage"]),
		node: c
	}))).map((entry) => entry.node);
	else if (classes$1.includes(CLASS.list) && children.some((c) => typeof c !== "string" && c.props["data-stage"] !== void 0)) children = orderedStages(children.filter((c) => typeof c !== "string").map((c) => ({
		key: String(c.props["data-stage"]),
		node: c
	}))).map((entry) => entry.node);
	return {
		...node,
		props,
		children
	};
}
function rawStageChildren(node) {
	return node.children.length > 0 && node.children.every((child) => typeof child !== "string" && child.props["data-stage"] !== void 0);
}
function skinDiagnostics(tree) {
	const cloned = cloneNode$1(tree);
	return h("div", {
		class: SKIN_DIAGNOSTICS.root,
		"data-view": "diagnostics-skin"
	}, cloned);
}
function diagnosticsSkinCss() {
	const v = VISUAL;
	const m = v.motion;
	const rules = [];
	const add = (selector, body) => {
		rules.push(`${selector}{${body}}`);
	};
	add(`.${SKIN_DIAGNOSTICS.root}`, "box-sizing:border-box;min-width:0;container-type:inline-size");
	add(`.${SKIN_DIAGNOSTICS.card}`, [
		"box-sizing:border-box;position:relative;flex-direction:column;align-items:stretch;gap:" + v.space[6],
		`min-height:${cardHeight()}px;padding:${CARD_METRICS.paddingY}px ${CARD_METRICS.paddingX}px;border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-radius:${CARD_METRICS.radius};background:var(--dsw-alias-bg-layer-1, transparent)`,
		`transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing}`
	].join(";") + ";");
	add(`.${SKIN_DIAGNOSTICS.card}:hover`, `background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));box-shadow:${v.elevation.e1}`);
	add(`.${SKIN_DIAGNOSTICS.card} .${CLASS.list}`, `display:flex;flex-wrap:wrap;align-items:center;gap:${v.space[8]}`);
	add(`.${SKIN_DIAGNOSTICS.stage}`, `box-sizing:border-box;display:inline-flex;align-items:center;gap:${v.space[4]};min-height:24px;padding:0 ${v.space[8]};border:1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35));border-radius:${v.radius.pill};font-size:${v.type.sm};line-height:${v.line.sm}`);
	add(".mcr_v2_diag_stage_ok", "color:var(--dsw-alias-state-success-primary, rgba(103,194,58,.95));background:var(--dsw-alias-state-success-tertiary, rgba(103,194,58,.14))");
	add(".mcr_v2_diag_stage_err", "color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95));background:var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.14))");
	add(".mcr_v2_diag_stage_warn", "color:var(--dsw-alias-state-warn-primary, rgba(230,162,60,.95));background:var(--dsw-alias-state-warn-tertiary, rgba(230,162,60,.14))");
	add(".mcr_v2_diag_stage_idle", "color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08))");
	add(`.${SKIN_DIAGNOSTICS.code}`, `box-sizing:border-box;display:inline-flex;align-items:center;height:18px;padding:0 ${v.space[6]};border-radius:${v.radius.pill};font-size:${v.type.xs};line-height:${v.line.xs};background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))`);
	add(`.${SKIN_DIAGNOSTICS.card} .${CLASS.sub}`, `margin:0;font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))`);
	rules.push(`@media (max-width:639px){.${SKIN_DIAGNOSTICS.card}{padding:${v.space[12]}}}`);
	rules.push(`@media (prefers-reduced-motion:reduce){.${SKIN_DIAGNOSTICS.card}{transition-duration:${m.reduce}}}`);
	return assertNoRawColor(rules.join("\n"));
}
const DIAGNOSTICS_SKIN_CSS = diagnosticsSkinCss();
const injected$3 = /* @__PURE__ */ new WeakMap();
function injectSkinDiagnosticsStyles(doc) {
	const host = doc ?? globalThis.document;
	if (!host || typeof host.createElement !== "function" || !host.head) return () => {};
	const key = host;
	let live = injected$3.get(key);
	if (!live) {
		const node = host.createElement("style");
		node.id = SKIN_DIAGNOSTICS_STYLE_ID;
		node.textContent = diagnosticsSkinCss();
		host.head.appendChild(node);
		live = {
			node,
			refs: 0
		};
		injected$3.set(key, live);
	}
	const record = live;
	record.refs += 1;
	let released = false;
	return () => {
		if (released) return;
		released = true;
		record.refs -= 1;
		if (record.refs > 0) return;
		injected$3.delete(key);
		try {
			const parent = record.node.parentNode;
			if (parent && typeof parent.removeChild === "function") parent.removeChild(record.node);
		} catch {}
	};
}

//#endregion
//#region src/client/visual/skin-policy.ts
const SKIN_POLICY_STYLE_ID = "mcr-v2-skin-policy-style";
const SKIN_POLICY = {
	root: "mcr_v2_policy",
	card: "mcr_v2_policy_card",
	layerGroup: "mcr_v2_layer_group",
	layerItem: "mcr_v2_layer_item",
	preview: "mcr_v2_policy_preview",
	actions: "mcr_v2_policy_actions",
	rollback: "mcr_v2_policy_rollback"
};
const POLICY_GROUPS = [
	"connection",
	"server",
	"tool"
];
/** Consistent indentation for the three layers: connection 0, server 12, tool 24. */
function layerIndent(scope) {
	if (scope === "connection") return 0;
	if (scope === "server") return 12;
	if (scope === "tool") return 24;
	return 0;
}
/** Discard/rollback is available only when there is a dirty draft and nothing is saving. */
function rollbackDisabled(state = {}) {
	return state.saving === true || state.previewLoading === true || state.dirty !== true;
}
function renderLayerGroups() {
	return h("div", { class: SKIN_POLICY.layerGroup }, ...POLICY_GROUPS.map((scope) => h("span", {
		class: `${SKIN_POLICY.layerItem} mcr_v2_layer_indent_${layerIndent(scope) / 12}`,
		"data-scope": scope,
		style: `margin-left:${layerIndent(scope)}px`
	}, scope === "connection" ? "Connection" : scope === "server" ? "Server" : "Tool")));
}
function cloneNode(node, state) {
	if (typeof node === "string") return node;
	const props = { ...node.props };
	const classes$1 = String(props.class ?? "").split(/\s+/).filter(Boolean);
	let children = node.children.map((child) => cloneNode(child, state));
	if (typeof props["data-id"] === "string" && classes$1.includes(CLASS.row)) {
		if (!classes$1.includes(SKIN_POLICY.card)) classes$1.push(SKIN_POLICY.card);
		props.class = classes$1.join(" ");
	}
	if (typeof props["data-editor"] === "string") children = [renderLayerGroups(), ...children];
	if (props["data-preview"] === "true") {
		if (!classes$1.includes(SKIN_POLICY.preview)) classes$1.push(SKIN_POLICY.preview);
		props.class = classes$1.join(" ");
	}
	if (classes$1.includes(CLASS.actions)) {
		if (!classes$1.includes(SKIN_POLICY.actions)) classes$1.push(SKIN_POLICY.actions);
		props.class = classes$1.join(" ");
		children = children.map((child) => {
			if (typeof child === "string" || child.props["data-action"] !== "discard") return child;
			const discProps = { ...child.props };
			const cls = String(discProps.class ?? "");
			if (!cls.split(/\s+/).includes(SKIN_POLICY.rollback)) discProps.class = `${cls} ${SKIN_POLICY.rollback}`.trim();
			if (rollbackDisabled(state)) {
				discProps["disabled"] = true;
				discProps["aria-disabled"] = "true";
			}
			return {
				...child,
				props: discProps
			};
		});
	}
	return {
		...node,
		props,
		children
	};
}
function skinPolicy(tree, state = {}) {
	return h("div", {
		class: SKIN_POLICY.root,
		"data-view": "policy-skin"
	}, cloneNode(tree, state));
}
function policySkinCss() {
	const v = VISUAL;
	const m = v.motion;
	const rules = [];
	const add = (selector, body) => {
		rules.push(`${selector}{${body}}`);
	};
	add(`.${SKIN_POLICY.root}`, "box-sizing:border-box;min-width:0;container-type:inline-size");
	add(`.${SKIN_POLICY.card}`, `box-sizing:border-box;padding:${v.space[12]} ${v.space[16]};border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-radius:${v.radius.md};background:var(--dsw-alias-bg-layer-1, transparent);transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing}`);
	add(`.${SKIN_POLICY.card}:hover`, `background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));box-shadow:${v.elevation.e1}`);
	add(`.${SKIN_POLICY.layerGroup}`, `display:flex;flex-wrap:wrap;align-items:center;gap:${v.space[8]};margin-bottom:${v.space[8]}`);
	add(`.${SKIN_POLICY.layerItem}`, `box-sizing:border-box;display:inline-flex;align-items:center;height:22px;padding:0 ${v.space[8]};border-radius:${v.radius.pill};border:1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35));font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))`);
	add(".mcr_v2_layer_indent_0", "margin-left:0");
	add(".mcr_v2_layer_indent_1", "margin-left:12px");
	add(".mcr_v2_layer_indent_2", "margin-left:24px");
	add(`.${SKIN_POLICY.preview}`, `box-sizing:border-box;display:flex;flex-direction:column;gap:${v.space[6]};padding:${v.space[12]};border:1px dashed var(--dsw-alias-border-l2, rgba(127,127,127,.35));border-radius:${v.radius.sm};background:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.06))`);
	add(`.${SKIN_POLICY.actions}`, `display:flex;justify-content:flex-end;align-items:center;gap:${v.space[8]};margin-top:${v.space[8]}`);
	add(`.${SKIN_POLICY.rollback}[disabled]`, "opacity:.5;cursor:not-allowed");
	rules.push(`@container (max-width:639px){.${SKIN_POLICY.card}{padding:${v.space[12]}}}`);
	rules.push(`@media (prefers-reduced-motion:reduce){.${SKIN_POLICY.card}{transition-duration:${m.reduce}}}`);
	return assertNoRawColor(rules.join("\n"));
}
const POLICY_SKIN_CSS = policySkinCss();
const injected$2 = /* @__PURE__ */ new WeakMap();
function injectSkinPolicyStyles(doc) {
	const host = doc ?? globalThis.document;
	if (!host || typeof host.createElement !== "function" || !host.head) return () => {};
	const key = host;
	let live = injected$2.get(key);
	if (!live) {
		const node = host.createElement("style");
		node.id = SKIN_POLICY_STYLE_ID;
		node.textContent = policySkinCss();
		host.head.appendChild(node);
		live = {
			node,
			refs: 0
		};
		injected$2.set(key, live);
	}
	const record = live;
	record.refs += 1;
	let released = false;
	return () => {
		if (released) return;
		released = true;
		record.refs -= 1;
		if (record.refs > 0) return;
		injected$2.delete(key);
		try {
			const parent = record.node.parentNode;
			if (parent && typeof parent.removeChild === "function") parent.removeChild(record.node);
		} catch {}
	};
}

//#endregion
//#region src/client/visual/motion.ts
const MOTION_STYLE_ID = "mcr-v2-motion-style";
const MOTION_TRANSITION_PROPERTIES = [
	"background-color",
	"border-color",
	"color",
	"opacity",
	"transform",
	"box-shadow"
];
function motionCss() {
	const m = VISUAL.motion;
	const rules = [];
	const add = (selector, body) => {
		rules.push(`${selector}{${body}}`);
	};
	add(".mcr_v2_transition", `transition-property:${MOTION_TRANSITION_PROPERTIES.join(",")};transition-duration:${m.hover};transition-timing-function:${m.easing}`);
	add(".mcr_v2_focusable:focus-visible, .mcr_v2_focus:focus-visible", "outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px");
	add(".mcr_v2_shimmer", `background:linear-gradient(90deg, transparent, var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08)), transparent);background-size:200% 100%;animation:mcr_v2_shimmer 1.4s linear infinite`);
	rules.push("@keyframes mcr_v2_shimmer{from{background-position:200% 0}to{background-position:-200% 0}}");
	rules.push("@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:0ms!important;animation-iteration-count:1!important;transition-duration:0ms!important;scroll-behavior:auto!important}.mcr_v2_shimmer,[data-skeleton]{animation:none!important}}");
	return assertNoRawColor(rules.join("\n"));
}
const MOTION_CSS = motionCss();
const injected$1 = /* @__PURE__ */ new WeakMap();
function injectMotionStyles(doc) {
	const host = doc ?? globalThis.document;
	if (!host || typeof host.createElement !== "function" || !host.head) return () => {};
	const key = host;
	let live = injected$1.get(key);
	if (!live) {
		const node = host.createElement("style");
		node.id = MOTION_STYLE_ID;
		node.textContent = motionCss();
		host.head.appendChild(node);
		live = {
			node,
			refs: 0
		};
		injected$1.set(key, live);
	}
	const record = live;
	record.refs += 1;
	let released = false;
	return () => {
		if (released) return;
		released = true;
		record.refs -= 1;
		if (record.refs > 0) return;
		injected$1.delete(key);
		try {
			const parent = record.node.parentNode;
			if (parent && typeof parent.removeChild === "function") parent.removeChild(record.node);
		} catch {}
	};
}

//#endregion
//#region src/client/visual/dark-parity.ts
const DARK_PARITY_STYLE_ID = "mcr-v2-dark-parity-style";
function darkRules(prefix) {
	return [
		`${prefix} .mcr_badge[data-tone='ok'], ${prefix} .mcr_v2_badge[data-tone='ok']{background:var(--dsw-alias-state-success-tertiary, rgba(20,44,28,.92));color:var(--dsw-alias-state-success-primary, rgba(134,239,172,.95))}`,
		`${prefix} .mcr_badge[data-tone='warn'], ${prefix} .mcr_v2_badge[data-tone='warn']{background:var(--dsw-alias-state-warn-tertiary, rgba(48,36,16,.92));color:var(--dsw-alias-state-warn-primary, rgba(253,206,134,.95))}`,
		`${prefix} .mcr_badge[data-tone='err'], ${prefix} .mcr_v2_badge[data-tone='err']{background:var(--dsw-alias-state-error-tertiary, rgba(54,22,24,.92));color:var(--dsw-alias-state-error-primary, rgba(252,165,165,.95))}`,
		`${prefix} .mcr_badge[data-tone='idle'], ${prefix} .mcr_v2_badge[data-tone='idle']{background:var(--dsw-alias-bg-module-platform, rgba(34,38,46,.92));color:var(--dsw-alias-label-secondary, rgba(190,198,210,.95))}`,
		`${prefix} .mcr_sub, ${prefix} .mcr_v2_sub{color:var(--dsw-alias-label-secondary, rgba(184,192,204,.92))}`,
		`${prefix} .mcr_row, ${prefix} .mcr_v2_row{border-color:var(--dsw-alias-border-l2, rgba(140,152,172,.55))}`
	];
}
function darkParityCss() {
	const v = VISUAL;
	const rules = [];
	rules.push(`[data-theme='dark'], [data-dsw-theme='dark']{color-scheme:dark}`);
	rules.push(`[data-theme='dark'], [data-dsw-theme='dark']{--dsw-v2-dark-parity:1}`);
	rules.push(...darkRules("[data-theme='dark'], [data-dsw-theme='dark']"));
	rules.push(`@media (prefers-color-scheme:dark){${darkRules("").map((rule) => rule.replace(/^\s+/, "")).join("")}}`);
	rules.push(`@media (prefers-reduced-motion:reduce){*{transition-duration:${v.motion.reduce}}}`);
	return assertNoRawColor(rules.join("\n"));
}
const DARK_PARITY_CSS = darkParityCss();
const injected = /* @__PURE__ */ new WeakMap();
function injectDarkParityStyles(doc) {
	const host = doc ?? globalThis.document;
	if (!host || typeof host.createElement !== "function" || !host.head) return () => {};
	const key = host;
	let live = injected.get(key);
	if (!live) {
		const node = host.createElement("style");
		node.id = DARK_PARITY_STYLE_ID;
		node.textContent = darkParityCss();
		host.head.appendChild(node);
		live = {
			node,
			refs: 0
		};
		injected.set(key, live);
	}
	const record = live;
	record.refs += 1;
	let released = false;
	return () => {
		if (released) return;
		released = true;
		record.refs -= 1;
		if (record.refs > 0) return;
		injected.delete(key);
		try {
			const parent = record.node.parentNode;
			if (parent && typeof parent.removeChild === "function") parent.removeChild(record.node);
		} catch {}
	};
}

//#endregion
//#region src/client/panel.ts
const PANEL_TABS = [
	"overview",
	"connectors",
	"tools",
	"policy",
	"diagnostics",
	"settings"
];
const TAB_LABEL = {
	overview: "tabOverview",
	connectors: "tabConnectors",
	tools: "tabTools",
	policy: "tabPolicy",
	diagnostics: "tabDiagnostics",
	settings: "tabSettings"
};
const TAB_ICON = {
	overview: "◇",
	connectors: "⇄",
	tools: "⌕",
	policy: "⚖",
	diagnostics: "⚕",
	settings: "⚙"
};
/** The tab strip; the badges are the live counts, never guesses. */
function tabSpecs(counts = {}) {
	return PANEL_TABS.map((id) => ({
		id,
		label: t(TAB_LABEL[id]),
		icon: TAB_ICON[id],
		count: id === "overview" || id === "connectors" ? counts.connectors : id === "tools" ? counts.tools : id === "diagnostics" ? counts.down : void 0
	}));
}
/** `status` response → snapshot. A damaged file keeps its reason, never a blank. */
function statusOf(value, previous) {
	const raw = value ?? {};
	return {
		rows: Array.isArray(raw.connectors) ? raw.connectors : [],
		damaged: raw.damaged === true ? String(raw.damageReason ?? "damaged") : null,
		error: null,
		staleAt: null,
		loading: false,
		revision: (previous?.revision ?? 0) + 1
	};
}
/** A failed call keeps the previous good rows and says so (fail-loud, not blank). */
function failedSnapshot(previous, message, at) {
	return {
		...previous,
		error: message,
		staleAt: at,
		loading: false,
		revision: previous.revision + 1
	};
}
const EMPTY = {
	rows: [],
	damaged: null,
	error: null,
	staleAt: null,
	loading: true,
	revision: 0
};
function messageOf(error) {
	if (error instanceof Error) return error.message;
	return typeof error === "string" ? error : t("stateError");
}
function marketLabels() {
	return {
		marketTab: t("mktTabMarket"),
		connectedTab: t("mktTabConnected"),
		segmentsLabel: t("mktSegmentsLabel"),
		searchPlaceholder: t("mktSearch"),
		refresh: t("refresh"),
		all: t("mktAll"),
		recommended: t("mktRecommended"),
		showAll: t("mktShowAll"),
		groupCount: t("mktGroupCount"),
		categoriesLabel: t("mktCategoriesLabel"),
		sourceBundled: t("mktSourceBundled"),
		sourceRemote: t("mktSourceRemote"),
		loading: t("mktLoading"),
		loadErrorTitle: t("mktLoadError"),
		errorAdvice: t("mktErrorAdvice"),
		retry: t("retry"),
		emptyTitle: t("mktEmptyTitle"),
		emptyHint: t("mktEmptyHint"),
		addConnector: t("mktAddConnector"),
		noMatchTitle: t("mktNoMatchTitle"),
		noMatchHint: t("mktNoMatchHint"),
		connectedEmptyTitle: t("mktConnectedEmptyTitle"),
		connectedEmptyHint: t("mktConnectedEmptyHint"),
		authNone: t("mktAuthNone"),
		authBearer: t("mktAuthBearer"),
		connect: t("mktConnect"),
		config: t("mktConfig"),
		detail: t("mktDetail"),
		tags: t("mktTags"),
		servers: t("mktServers"),
		authMode: t("mktAuthMode"),
		homepage: t("mktHomepage"),
		tokenLabel: t("mktTokenLabel"),
		tokenPlaceholder: t("mktTokenPlaceholder"),
		original: t("mktOriginal")
	};
}
function initialState() {
	return {
		tab: "overview",
		ioOpen: false,
		connectors: {
			...EMPTY,
			rows: []
		},
		tools: {
			...EMPTY,
			rows: []
		},
		notice: "",
		probing: [],
		sweeping: false,
		query: "",
		filter: "all",
		sort: "none",
		pendingRemove: null,
		expanded: [],
		toolQuery: "",
		toolConnector: "",
		toolFilter: "all",
		toolExpanded: null,
		phase: "all",
		selected: null,
		draft: null,
		policyTools: [],
		conflict: null,
		advancedOpen: false,
		importText: "",
		plan: null,
		applying: false,
		applied: null,
		exportText: "",
		copied: false,
		details: {},
		market: {
			entries: [],
			categories: {},
			loading: false,
			error: null,
			source: "bundled",
			fetchedAt: null,
			loaded: false
		},
		marketSegment: null,
		marketQuery: "",
		marketCategory: "all",
		marketSelectedId: null,
		marketToken: "",
		marketBusy: false,
		marketDetailError: null
	};
}
/** Build the page. The seat appends `node`; every action repaints it. */
function createPanel(deps) {
	const doc = deps.doc ?? globalThis.document;
	const now = deps.now ?? (() => Date.now());
	const node = doc ? doc.createElement("div") : null;
	const detachTheme = attachTheme(doc);
	const detachHeader = injectHeaderStyles(doc);
	const detachDrawer = injectDrawerStyles(doc);
	const detachPrimitives = injectPrimitivesStyles(doc);
	const detachSkin = injectSkinConnectorsStyles(doc);
	const detachMarketSkin = injectMarketStyles(doc);
	const detachOverviewSkin = injectSkinOverviewStyles(doc);
	const detachToolsSkin = injectSkinToolsStyles(doc);
	const detachDiagnosticsSkin = injectSkinDiagnosticsStyles(doc);
	const detachPolicySkin = injectSkinPolicyStyles(doc);
	const detachMotion = injectMotionStyles(doc);
	const detachDarkParity = injectDarkParityStyles(doc);
	const state = initialState();
	const sync = {};
	const docEvents = doc;
	let lastFocus = null;
	function closeConnectorDrawer() {
		if (state.expanded.length === 0) return;
		restoreFocus(lastFocus);
		lastFocus = null;
		set({ expanded: [] });
	}
	function closeMarketDrawer() {
		if (state.marketSelectedId === null) return;
		restoreFocus(lastFocus);
		lastFocus = null;
		set({
			marketSelectedId: null,
			marketToken: "",
			marketDetailError: null
		});
	}
	const onKeyDown = function(event) {
		if (event?.key !== "Escape") return;
		if (state.expanded.length > 0) closeConnectorDrawer();
		else if (state.marketSelectedId !== null) closeMarketDrawer();
	};
	docEvents?.addEventListener?.("keydown", onKeyDown);
	function set(patch) {
		Object.assign(state, patch);
		paint();
	}
	function message(text) {
		set({ notice: text });
	}
	function counts() {
		const phases = countPhases(state.connectors.rows);
		return {
			connectors: state.connectors.rows.length,
			tools: state.tools.rows.length,
			down: phases.down
		};
	}
	function scopeSnapshot() {
		const scope = deps.scope?.();
		try {
			return scope && typeof scope.getSnapshot === "function" ? scope.getSnapshot() : null;
		} catch {
			return null;
		}
	}
	function overviewBody() {
		return skinOverview(Overview({
			snapshot: state.connectors,
			probing: state.sweeping,
			onProbeAll: function() {
				sweep();
			},
			onImport: openIo,
			onRefresh: function() {
				refresh();
			}
		}));
	}
	function connectorsBody() {
		const view = Connectors({
			snapshot: state.connectors,
			query: state.query,
			status: state.filter,
			sort: state.sort,
			onQuery: function(next) {
				set({ query: next });
			},
			onStatus: function(next) {
				set({ filter: next });
			},
			onSort: function(next) {
				set({ sort: next });
			},
			onClearFilters: function() {
				set({
					query: "",
					filter: "all",
					sort: "none"
				});
			},
			onRefresh: function() {
				refresh();
			},
			onProbe: function(id) {
				probe(id);
			},
			onToggle: function(id, on) {
				act(on ? "enable" : "disable", { id });
			},
			onArmRemove: function(id) {
				set({ pendingRemove: id });
			},
			pendingRemove: state.pendingRemove,
			onRemove: function(id) {
				const armed = state.pendingRemove === id;
				set({ pendingRemove: null });
				if (armed) act("remove", { id });
			},
			expanded: [],
			onToggleExpand: function(id) {
				if (state.expanded.includes(id)) {
					closeConnectorDrawer();
					return;
				}
				lastFocus = docEvents?.activeElement ?? null;
				set({
					expanded: [id],
					marketSelectedId: null
				});
			},
			probing: state.probing
		});
		const rows = state.connectors.rows;
		const skinned = skinConnectors(view, rows, state.connectors);
		let connected = skinned;
		const drawerId = state.expanded[0];
		const row = drawerId !== void 0 ? rows.find((candidate) => candidate.id === drawerId) : void 0;
		if (row !== void 0) {
			const tools = toolNames(row);
			const detail = [h("p", { class: CLASS.stateHint }, t("toolsGrants")), tools.length === 0 ? h("p", {
				class: CLASS.stateHint,
				"data-cell": "no-tools"
			}, t("grantsNone")) : h("div", { class: CLASS.list }, ...tools.map((name$1) => h("span", {
				class: CLASS.chip,
				"data-tool": name$1
			}, name$1)))];
			connected = h("div", { class: "mcr_connectors_view" }, skinned, DrawerVisual({
				title: rowLabel(row),
				onClose: closeConnectorDrawer,
				closeLabel: t("close"),
				children: detail
			}));
		}
		const segment = state.marketSegment ?? (rows.length > 0 ? "connected" : "market");
		const labels = marketLabels();
		const catalogView = MarketView({
			entries: state.market.entries,
			categories: state.market.categories,
			loading: state.market.loading,
			error: state.market.error,
			source: state.market.source,
			fetchedAt: state.market.fetchedAt,
			segment,
			query: state.marketQuery,
			category: state.marketCategory,
			connectedIds: rows.map((entry) => entry.id),
			labels,
			connectedContent: connected,
			onSegment: function(next) {
				set({
					marketSegment: next,
					marketSelectedId: null,
					expanded: []
				});
				if (next === "market" && !state.market.loaded && !state.market.loading) loadCatalog(false);
			},
			onQuery: function(next) {
				set({ marketQuery: next });
			},
			onCategory: function(next) {
				set({ marketCategory: next });
			},
			onShowAll: function(category) {
				set({ marketCategory: category });
			},
			onRetry: function() {
				loadCatalog(false);
			},
			onRefresh: function() {
				loadCatalog(true);
			},
			onOpen: function(entry) {
				lastFocus = docEvents?.activeElement ?? null;
				set({
					marketSelectedId: entry.id,
					marketToken: "",
					marketDetailError: null,
					expanded: []
				});
			},
			onConnect: function(entry, token) {
				connectCatalog(entry, token);
			},
			onConfig: function(id) {
				openConnectedConfig(id);
			},
			onAdd: function() {
				openIo();
			}
		});
		const selected = state.marketSelectedId !== null ? state.market.entries.find((entry) => entry.id === state.marketSelectedId) : void 0;
		const marketDrawer = selected !== void 0 && segment === "market" ? DrawerVisual({
			title: catalogText(selected, getLang()).name,
			onClose: closeMarketDrawer,
			closeLabel: t("close"),
			children: [MarketDetail({
				entry: selected,
				connected: rows.some((entry) => entry.id === selected.id),
				token: state.marketToken,
				busy: state.marketBusy,
				error: state.marketDetailError,
				labels,
				onToken: function(next) {
					set({
						marketToken: next,
						marketDetailError: null
					});
				},
				onConnect: function(entry, token) {
					connectCatalog(entry, token);
				},
				onConfig: function(id) {
					openConnectedConfig(id);
				}
			})]
		}) : null;
		return h("div", {
			class: "mcr_market_shell",
			"data-segment": segment
		}, catalogView, marketDrawer);
	}
	function toolsBody() {
		return skinTools(Tools({
			snapshot: state.tools,
			query: state.toolQuery,
			connector: state.toolConnector,
			status: state.toolFilter,
			expanded: state.toolExpanded,
			now: now(),
			onQuery: function(value) {
				Object.assign(state, { toolQuery: value });
				paint();
				refreshTools();
			},
			onConnector: function(id) {
				Object.assign(state, { toolConnector: id });
				paint();
				refreshTools();
			},
			onStatus: function(status) {
				Object.assign(state, { toolFilter: status });
				paint();
				refreshTools();
			},
			onExpand: function(id) {
				set({ toolExpanded: id });
			}
		}), state.tools.rows);
	}
	function policyBody() {
		return skinPolicy(Policy({
			snapshot: state.connectors,
			selected: state.selected,
			draft: state.draft,
			tools: state.policyTools,
			evidence: {},
			conflict: state.conflict,
			onSelect: selectPolicy,
			onMode: function(mode) {
				if (state.draft) set({ draft: withMode(state.draft, mode) });
			},
			onTrust: function(value) {
				if (state.draft) set({ draft: withTrust(state.draft, value) });
			},
			onGrant: function(tool, grant) {
				if (state.draft) set({ draft: withGrant(state.draft, tool, grant) });
			},
			onSubmit: submitPolicy,
			onDiscard: function() {
				set({
					draft: null,
					conflict: null
				});
			}
		}), { dirty: state.draft !== null });
	}
	function diagnosticsBody() {
		return skinDiagnostics(Diagnostics({
			snapshot: state.connectors,
			phase: state.phase,
			now: now(),
			onPhase: function(phase) {
				set({ phase });
			},
			onProbe: function(id) {
				probe(id);
			},
			onProbeAll: function() {
				sweep();
			}
		}));
	}
	function settingsBody() {
		const scope = deps.scope?.();
		const snapshot = scopeSnapshot();
		return Settings({
			value: snapshot && snapshot.value || {},
			writable: Boolean(snapshot) && snapshot.writable === true,
			scopeReady: Boolean(scope && typeof scope.set === "function"),
			advancedOpen: state.advancedOpen,
			status: sync,
			onSet: setField,
			onToggleAdvanced: function(open) {
				set({ advancedOpen: open });
			}
		});
	}
	function ioBody() {
		return h("div", {
			class: CLASS.root,
			"data-page": "io"
		}, h("div", { class: CLASS.toolbar }, h("button", {
			type: "button",
			class: CLASS.chip,
			"data-action": "io-back",
			onClick: closeIo
		}, t("panelBack"))), Io({
			importText: state.importText,
			onImportText: function(next) {
				set({
					importText: next,
					plan: null
				});
			},
			onValidate: validateIo,
			plan: state.plan,
			onApply: applyIo,
			applying: state.applying,
			applied: state.applied,
			exportText: state.exportText,
			onCopy: copyExport,
			copied: state.copied
		}));
	}
	function body() {
		if (state.ioOpen) return ioBody();
		if (state.tab === "settings") return settingsBody();
		if (state.tab === "tools") return toolsBody();
		if (state.tab === "connectors") return connectorsBody();
		if (state.connectors.loading && state.connectors.rows.length === 0) return LoadingState({ label: t("stateLoading") });
		if (state.connectors.error && state.connectors.rows.length === 0) return ErrorState({
			message: state.connectors.error,
			onRetry: function() {
				refresh();
			},
			retryLabel: t("retry")
		});
		if (state.tab === "policy") return policyBody();
		if (state.tab === "diagnostics") return diagnosticsBody();
		return overviewBody();
	}
	function tree() {
		const narrow = typeof globalThis.innerWidth === "number" && globalThis.innerWidth <= NARROW_BREAKPOINT;
		const children = [body()];
		if (state.notice) children.unshift(h("div", {
			class: CLASS.state,
			"data-state": "notice",
			role: "status"
		}, h("p", { class: CLASS.stateMsg }, state.notice)));
		const tabs = tabSpecs(counts());
		return PageShell({
			title: t("panelTitle"),
			subtitle: t("panelSubtitle"),
			tabs,
			active: state.tab,
			onTab: switchTab,
			onClose: deps.onClose,
			fill: true,
			narrow,
			header: HeaderVisual({
				title: t("panelTitle"),
				subtitle: t("panelSubtitle"),
				icon: "◇",
				onClose: deps.onClose,
				closeLabel: t("close")
			}),
			tabbar: TabBarVisual({
				tabs,
				active: state.tab,
				variant: "underline",
				narrow,
				onTab: switchTab
			}),
			children
		});
	}
	function focused(docLike) {
		const el = docLike?.activeElement;
		if (!el || typeof el.tagName !== "string") return null;
		const tag = el.tagName.toLowerCase();
		if (tag !== "input" && tag !== "textarea") return null;
		const extra = typeof el.getAttribute === "function" ? String(el.getAttribute("placeholder") ?? el.getAttribute("data-action") ?? "") : "";
		return {
			tag,
			cls: String(el.className ?? ""),
			extra,
			start: typeof el.selectionStart === "number" ? el.selectionStart : null
		};
	}
	function restore(root, focus) {
		if (!focus || typeof root.querySelectorAll !== "function") return;
		const nodes = root.querySelectorAll(focus.tag);
		for (const candidate of nodes) {
			if (String(candidate.className ?? "") !== focus.cls) continue;
			if ((typeof candidate.getAttribute === "function" ? String(candidate.getAttribute("placeholder") ?? candidate.getAttribute("data-action") ?? "") : "") !== focus.extra) continue;
			if (typeof candidate.focus === "function") candidate.focus();
			if (focus.start !== null && typeof candidate.setSelectionRange === "function") candidate.setSelectionRange(focus.start, focus.start);
			return;
		}
	}
	function paint() {
		if (!doc || !node || typeof node.replaceChildren !== "function") return;
		const focus = focused(doc);
		node.replaceChildren(render(tree(), doc));
		restore(node, focus);
	}
	async function refresh() {
		if (state.connectors.rows.length === 0) {
			state.connectors = {
				...state.connectors,
				loading: true
			};
			paint();
		}
		try {
			state.connectors = statusOf(await deps.api("status"), state.connectors);
		} catch (error) {
			state.connectors = failedSnapshot(state.connectors, messageOf(error), now());
		}
		paint();
	}
	async function loadCatalog(refresh$1) {
		if (state.market.loading) return;
		state.market = {
			...state.market,
			loading: true,
			error: null
		};
		paint();
		try {
			const value = await deps.api(refresh$1 ? "catalog-refresh" : "catalog");
			const entries = value && Array.isArray(value.entries) ? value.entries : [];
			state.market = {
				entries,
				categories: value && value.categories && typeof value.categories === "object" && !Array.isArray(value.categories) ? value.categories : categoryCounts(entries),
				loading: false,
				error: value && typeof value.error === "string" && value.error.length > 0 ? value.error : null,
				source: value && typeof value.source === "string" ? value.source : "bundled",
				fetchedAt: value && typeof value.fetchedAt === "number" ? value.fetchedAt : null,
				loaded: true
			};
		} catch (error) {
			state.market = {
				...state.market,
				loading: false,
				error: messageOf(error),
				loaded: true
			};
		}
		paint();
	}
	function openConnectedConfig(id) {
		set({
			marketSegment: "connected",
			expanded: [id],
			marketSelectedId: null,
			marketToken: "",
			marketDetailError: null,
			pendingRemove: null
		});
	}
	async function connectCatalog(entry, token) {
		if (state.marketBusy) return;
		if (!isConnectable(entry)) {
			set({ marketDetailError: t("mktNotConnectable") });
			return;
		}
		if (entry.auth === "bearer" && token.trim() === "") {
			set({ marketDetailError: t("mktTokenRequired") });
			return;
		}
		if (state.connectors.rows.find((row) => row.id === entry.id) !== void 0) {
			openConnectedConfig(entry.id);
			return;
		}
		set({
			marketBusy: true,
			marketDetailError: null
		});
		let added = false;
		try {
			await deps.api("add", {
				id: entry.id,
				connector: entryToConnector(entry, token.trim())
			});
			added = true;
			await deps.api("probe", { id: entry.id });
		} catch (error) {
			if (added) await refresh();
			state.marketBusy = false;
			state.marketDetailError = t("mktConnectFailed", { message: messageOf(error) });
			paint();
			return;
		}
		await refresh();
		set({
			marketBusy: false,
			marketSelectedId: null,
			marketToken: "",
			marketDetailError: null,
			marketSegment: "connected",
			expanded: [entry.id],
			pendingRemove: null
		});
	}
	async function refreshTools() {
		try {
			const value = await deps.api("tools-search", {
				query: state.toolQuery,
				connector: state.toolConnector || void 0,
				status: state.toolFilter === "all" ? void 0 : state.toolFilter
			});
			state.tools = {
				rows: value && Array.isArray(value.rows) ? value.rows : [],
				damaged: null,
				error: null,
				staleAt: null,
				loading: false,
				revision: state.tools.revision + 1
			};
		} catch (error) {
			state.tools = failedSnapshot(state.tools, messageOf(error), now());
		}
		paint();
	}
	async function loadPolicyTools() {
		const id = state.selected;
		if (!id) return;
		try {
			const value = await deps.api("tools", { id });
			const names = (value && Array.isArray(value.tools) ? value.tools : []).map((entry) => entry && typeof entry.name === "string" ? entry.name : "").filter((name$1) => name$1 !== "");
			if (state.selected === id) set({ policyTools: names });
		} catch {
			if (state.selected === id) set({ policyTools: [] });
		}
	}
	async function act(method, payload) {
		try {
			await deps.api(method, payload);
		} catch (error) {
			message(messageOf(error));
		}
		await refresh();
	}
	async function probe(id) {
		if (state.probing.includes(id)) return;
		set({ probing: [...state.probing, id] });
		let outcome = null;
		try {
			const value = await deps.api("probe", { id });
			if (value && value.detail && typeof value.detail === "object") state.details[id] = value.detail;
			if (value && value.outcome && typeof value.outcome === "object") outcome = value.outcome;
		} catch (error) {
			message(messageOf(error));
		}
		if (outcome !== null) {
			state.connectors = applyProbeOutcome(state.connectors, id, outcome);
			set({ probing: state.probing.filter((entry) => entry !== id) });
			return;
		}
		set({ probing: state.probing.filter((entry) => entry !== id) });
		await refresh();
	}
	async function sweep() {
		if (state.sweeping) return;
		set({ sweeping: true });
		for (const row of state.connectors.rows) {
			if (row.enabled === false) continue;
			try {
				const value = await deps.api("probe", { id: row.id });
				if (value && value.detail && typeof value.detail === "object") state.details[row.id] = value.detail;
			} catch (error) {
				message(messageOf(error));
			}
		}
		set({ sweeping: false });
		await refresh();
	}
	function selectPolicy(id) {
		const connector = state.connectors.rows.find((row) => row.id === id);
		set({
			selected: id,
			draft: connector ? draftOf(connector) : null,
			conflict: null,
			policyTools: []
		});
		loadPolicyTools();
	}
	async function submitPolicy() {
		const connector = state.connectors.rows.find((row) => row.id === state.selected);
		if (!connector || !state.draft) {
			set({ conflict: t("policyNoChange") });
			return;
		}
		const guard = guardCommit(connector, connector.updatedAt);
		if (!guard.ok) {
			set({ conflict: t(guard.reason === "stale" ? "policyConflict" : "policyNoChange") });
			return;
		}
		const patch = patchOf(connector, state.draft);
		if (!patch) {
			set({ conflict: t("policyNoChange") });
			return;
		}
		try {
			await deps.api("policy", {
				id: connector.id,
				...patch
			});
		} catch (error) {
			set({ conflict: messageOf(error) });
			return;
		}
		set({
			draft: null,
			conflict: null
		});
		await refresh();
	}
	function setField(key, value) {
		const scope = deps.scope?.();
		if (!scope || typeof scope.set !== "function") {
			sync[key] = {
				phase: "failed",
				error: t("settingsReadOnly")
			};
			paint();
			return;
		}
		sync[key] = { phase: "pending" };
		paint();
		Promise.resolve(scope.set(key, value)).then(function() {
			delete sync[key];
			paint();
		}).catch(function(error) {
			sync[key] = {
				phase: "failed",
				error: messageOf(error)
			};
			paint();
		});
	}
	function validateIo() {
		const rows = state.connectors.rows;
		set({ plan: planImport(state.importText, rows, now()) });
	}
	function applyIo() {
		const plan = state.plan;
		if (!plan || !plan.ok) {
			message(t("ioApplyBlocked"));
			return;
		}
		set({ applying: true });
		deps.api("import", { json: state.importText }).then(function() {
			set({
				applying: false,
				applied: plan.counts
			});
		}).catch(function(error) {
			set({ applying: false });
			message(messageOf(error));
		}).then(function() {
			return refresh();
		});
	}
	function copyExport(text) {
		const clipboard = globalThis.navigator?.clipboard;
		if (clipboard && typeof clipboard.writeText === "function") {
			clipboard.writeText(text).then(function() {
				set({ copied: true });
			}).catch(function() {
				set({ copied: true });
			});
			return;
		}
		set({ copied: true });
	}
	function openIo() {
		set({
			ioOpen: true,
			notice: ""
		});
		deps.api("export").then(function(value) {
			set({ exportText: value && typeof value.json === "string" ? value.json : "" });
		}).catch(function(error) {
			message(messageOf(error));
		});
	}
	function closeIo() {
		set({
			ioOpen: false,
			notice: ""
		});
	}
	function switchTab(id) {
		const next = PANEL_TABS.includes(id) ? id : "overview";
		set({
			tab: next,
			ioOpen: false,
			notice: ""
		});
		if (next === "tools") refreshTools();
		if (next === "policy") loadPolicyTools();
		if (next === "overview" || next === "connectors" || next === "policy" || next === "diagnostics") refresh();
		if (next === "connectors" && !state.market.loaded && !state.market.loading) loadCatalog(false);
	}
	paint();
	return {
		node,
		tab: function() {
			return state.tab;
		},
		refresh,
		destroy: function() {
			docEvents?.removeEventListener?.("keydown", onKeyDown);
			detachDarkParity();
			detachMotion();
			detachPolicySkin();
			detachDiagnosticsSkin();
			detachToolsSkin();
			detachOverviewSkin();
			detachMarketSkin();
			detachPrimitives();
			detachSkin();
			detachDrawer();
			detachHeader();
			detachTheme();
		}
	};
}
const API = "/mcp-registry/api";
const GATEWAY_TIMEOUT_MS = 8e3;
/** DOM-free window origin (the CJS build has no DOM lib: bare `location` fails typecheck). */
function pageOrigin() {
	try {
		const loc = globalThis.location;
		return loc && loc.origin && loc.origin !== "null" ? loc.origin : "";
	} catch {
		return "";
	}
}
/**
* Build one gateway call. Desktop shells may not share the web origin
* (Electron): a relative URL can hang forever, so the call is bounded by an
* abort timer and tries the absolute same-origin URL before the relative path.
*/
function createGateway() {
	return async function api(method, body) {
		const ctrl = new AbortController();
		const timer = setTimeout(function() {
			ctrl.abort();
		}, GATEWAY_TIMEOUT_MS);
		let res;
		try {
			const init = {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(body ?? {}),
				signal: ctrl.signal
			};
			const origin = pageOrigin();
			const base = origin ? origin + "/" : void 0;
			try {
				res = await fetch(base ? new URL("mcp-registry/api/" + method, base) : API + "/" + method, init);
			} catch (e) {
				if (!base) throw e;
				res = await fetch(API, init);
			}
		} finally {
			clearTimeout(timer);
		}
		const payload = await res.json().catch(() => null);
		if (!payload || typeof payload !== "object" || payload.ok !== true) {
			const message = payload && payload.error ? payload.error.message : `HTTP ${res.status}`;
			throw new Error(message);
		}
		return payload.value;
	};
}

//#endregion
//#region src/client/seat-row.ts
const React$1 = require("react");
/**
* The sidebar row glyph (16/18 px). Drawn with `currentColor` so it follows the
* row's own text colour in every theme.
*/
function McpRowIcon(props = {}) {
	const edge = typeof props?.size === "number" && props.size > 0 ? props.size : 16;
	return React$1.createElement("svg", {
		width: edge,
		height: edge,
		viewBox: "0 0 16 16",
		fill: "none",
		"aria-hidden": true
	}, React$1.createElement("path", {
		d: "M4 2v3.2M12 2v3.2M3 5.2h10v3H3z",
		stroke: "currentColor",
		strokeWidth: 1.5,
		strokeLinejoin: "round",
		strokeLinecap: "round"
	}), React$1.createElement("path", {
		d: "M5.6 8.2v2.1a2.4 2.4 0 0 0 4.8 0V8.2",
		stroke: "currentColor",
		strokeWidth: 1.5,
		strokeLinecap: "round"
	}), React$1.createElement("circle", {
		cx: 8,
		cy: 13.2,
		r: .9,
		fill: "currentColor"
	}));
}
/**
* The row's `renderRow(props)` entry: accepts the host's `{ size, active }` props
* and renders the glyph — never the page.
*/
function renderRow(props = {}) {
	return React$1.createElement(McpRowIcon, props);
}

//#endregion
//#region src/client/seat-host.ts
function specReader(slots) {
	if (!slots) return null;
	const dynamic = slots.specDynamic;
	if (typeof dynamic === "function") return (name$1) => dynamic.call(slots, name$1);
	const spec = slots.spec;
	if (typeof spec === "function") return (name$1) => spec.call(slots, name$1);
	return null;
}
/**
* Resolve one of the host services for THIS call.
*
* An explicit override wins; otherwise the context is read every time, because a
* service that was missing at apply() may well be there a moment later.
*/
function liveService(ctx, override, name$1) {
	if (override !== void 0) return override;
	if (!ctx || typeof ctx.get !== "function") return void 0;
	try {
		return ctx.get(name$1);
	} catch {
		return;
	}
}

//#endregion
//#region src/client/seat-retry.ts
/**
* dsh-mcp-registry — the bounded self-heal loop behind seat installation.
*
* Host lines declare their seats lazily: a plugin apply() runs first, and only
* afterwards do layout/sidebar publish `main` and `sidebar.panellist`. A seat
* decision taken once, at install time, therefore lands as `none` on a real host
* and the panel never mounts. This module closes that gap: the caller supplies a
* step that reports whether it has settled, and this loop re-runs it on a timer
* until it settles or the attempt budget is spent.
*/
/** Re-checks an install spends before it settles on footer/none. */
const RETRY_ATTEMPTS = 40;
/** Delay between re-checks, in ms (40 x 250ms = about 10s of self-healing). */
const RETRY_MS = 250;
/**
* Default scheduler: one timer, unref-ed where the runtime offers it so a pending
* self-heal never keeps a process alive.
*/
const defaultSchedule = (run, ms) => {
	const token = globalThis.setTimeout?.(run, ms);
	token?.unref?.();
	return token;
};
const defaultCancel = (token) => {
	if (token === void 0 || token === null) return;
	globalThis.clearTimeout?.(token);
};
/**
* Evaluate `step` now, then keep re-evaluating it on a timer until it reports
* settled or the budget is spent. Never polls after `stop()`, even if a timer
* already queued fires late.
*
* @param step reports true when the caller has nothing left to wait for.
*/
function startRetry(plan, step) {
	const schedule = plan.schedule ?? defaultSchedule;
	const cancel = plan.cancel ?? defaultCancel;
	const attempts = plan.attempts ?? RETRY_ATTEMPTS;
	const retryMs = plan.retryMs ?? RETRY_MS;
	let stopped = false;
	let tries = 0;
	let pending;
	const tick = () => {
		if (stopped) return;
		if (step()) return;
		if (tries >= attempts) return;
		tries += 1;
		pending = schedule(tick, retryMs);
	};
	tick();
	return {
		get tries() {
			return tries;
		},
		stop() {
			stopped = true;
			cancel(pending);
			pending = void 0;
		}
	};
}

//#endregion
//#region src/client/seat.ts
const MAIN_SEAT = "main";
const ROW_SEAT = "sidebar.panellist";
const FOOTER_SEAT = "sidebar.footer.action";
const DEFAULT_SEAT_ID = "dsh-mcp-registry";
const DEFAULT_ORDER = 8;
/** Which of the three shapes this host line offers. */
function seatKindOf(slots) {
	const spec = specReader(slots);
	if (!spec) return "none";
	const hasMain = spec(MAIN_SEAT) !== void 0;
	const hasRow = spec(ROW_SEAT) !== void 0;
	if (hasMain && hasRow) return "page";
	if (spec(FOOTER_SEAT) !== void 0) return "footer";
	return "none";
}
/**
* Call `layout.selectPanel`, absorbing the host's throw.
*
* The host throws when the id was never registered as a main key, which is a
* normal state on host lines without a panellist — the caller wants a boolean,
* not an exception.
*/
function selectPanel(layout, id) {
	if (!layout || typeof layout.selectPanel !== "function") return false;
	try {
		layout.selectPanel(id);
		return true;
	} catch {
		return false;
	}
}
/**
* Register the panel on whatever seat this host line offers.
*
* @returns a handle whose `open`/`close` address the panel and whose `dispose`
*   unregisters everything this install added (idempotent, reverse order).
*/
function installSeat(ctx, options) {
	const id = options.id ?? DEFAULT_SEAT_ID;
	const order = options.order ?? DEFAULT_ORDER;
	const slotsOf = () => liveService(ctx, options.slots, "slots");
	const layoutOf = () => liveService(ctx, options.layout, "layout");
	const label = options.label ?? (() => t("famTitle"));
	const enabled = options.enabled ?? (() => true);
	const render$1 = options.render;
	const renderRow$1 = options.renderRow ?? (() => null);
	const schedule = options.schedule ?? defaultSchedule;
	const cancel = options.cancel ?? defaultCancel;
	const attempts = options.attempts ?? RETRY_ATTEMPTS;
	const retryMs = options.retryMs ?? RETRY_MS;
	let kind = "none";
	let teardown = null;
	const clearMounts = () => {
		const off = teardown;
		teardown = null;
		if (!off) return;
		try {
			off();
		} catch {}
	};
	const mountInto = (slots, seat, meta, local, component) => {
		const inject$1 = slots?.inject;
		const register = slots?.register;
		if (typeof inject$1 !== "function" || typeof register !== "function") return;
		const off = inject$1.call(slots, seat, () => {
			if (!enabled()) return void 0;
			return register.call(slots, meta, (props) => component(props));
		});
		if (typeof off === "function") local.push(off);
	};
	const mount = (slots, next, local) => {
		if (next === "page") {
			mountInto(slots, MAIN_SEAT, {
				name: MAIN_SEAT,
				key: id,
				locale: NS
			}, local, render$1);
			mountInto(slots, ROW_SEAT, {
				name: ROW_SEAT,
				id,
				order,
				label,
				locale: NS
			}, local, renderRow$1);
			return;
		}
		mountInto(slots, FOOTER_SEAT, {
			name: FOOTER_SEAT,
			id,
			order,
			label,
			locale: NS
		}, local, render$1);
	};
	/** Re-read the seat shape; returns true when there is nothing left to wait for. */
	const applyShape = () => {
		const slots = slotsOf();
		const next = seatKindOf(slots);
		if (next !== kind) {
			clearMounts();
			kind = next;
			if (next === "page" || next === "footer") {
				const local = [];
				mount(slots, next, local);
				teardown = () => {
					while (local.length > 0) {
						const off = local.pop();
						try {
							off?.();
						} catch {}
					}
				};
			}
		}
		return kind === "page";
	};
	const retry = startRetry({
		attempts,
		retryMs,
		schedule,
		cancel
	}, applyShape);
	return {
		get kind() {
			return kind;
		},
		open() {
			if (kind !== "page") return false;
			return selectPanel(layoutOf(), id);
		},
		close() {
			selectPanel(layoutOf(), null);
		},
		dispose() {
			retry.stop();
			clearMounts();
		}
	};
}

//#endregion
//#region src/client/scope-face.ts
/** Re-render cadence while the handle has not materialized yet (0.2.13 contract). */
const SCOPE_POLL_MS = 500;
function asScope(value) {
	if (value === null || typeof value !== "object") return void 0;
	return typeof value.getSnapshot === "function" ? value : void 0;
}
/**
* Normalize one `props.scope` value: a getter is CALLED (once per render, so a
* late-arriving service is picked up), a handle is taken as-is.
* @param input - the raw `props.scope` member, of either shape.
* @returns the config handle, or undefined while none is available.
*/
function resolveScope(input) {
	if (typeof input === "function") {
		let resolved;
		try {
			resolved = input();
		} catch {
			return;
		}
		return asScope(resolved);
	}
	return asScope(input);
}
/**
* Decide between the form and the "no config surface here" notice.
*
* Three distinct facts, which the old single boolean conflated:
*  - no handle at all — this host serves no `configForms` (genuinely old line);
*  - handle present, snapshot `unavailable` — the host serves `configForms` but
*    does NOT serve THIS entry's namespace (not composed / not registered), so
*    the notice's "edit cordis.patch.yml" advice is the right one;
*  - otherwise the form is live (a `loading` snapshot simply has no values yet,
*    which is not the same claim as "unreadable").
* @param scope - the resolved handle, if any.
* @param snapshot - the handle's current snapshot, if any.
* @returns the state the card renders for.
*/
function scopeReadiness(scope, snapshot) {
	if (scope === void 0) return "unavailable";
	return snapshot?.status === "unavailable" ? "unavailable" : "ready";
}

//#endregion
//#region src/client/star-row-copy.ts
/**
* star-row 真源（面板 star 快车道行，v1）——纯 DOM 实现，零依赖。
*
* 副本约束：生成文件名 star-row-copy.ts，头部须保留 /** 块注释，单行 ≤140
* 字宽（sidebar-fold 仓 lint 门禁：max-line + file-header）。
*
* 契约（对齐 panel-star-row spec）：
*  - 渲染一行 <a>：GitHub 单色 SVG + `owner/name`；variant A 追加一句工程话术；
*  - 整行即链接（A/L 档），新标签页打开；不做弹窗、不做按钮交互；
*  - 文案内嵌 10 语，按 `document.documentElement.lang` 前缀自选
*    （同 sidebar-fold `pickDictionary` 口径），不依赖宿主 locale 服务，
*    避免逐仓动字典文件；
*  - 样式一次性注入 <style data-dsh-star-row>，色随 currentColor，深浅主题自适应；
*  - 副本由 _tools/star-row/sync.mjs 生成到各仓 `src/client/star-row-copy.ts`
*    （文件名含 copy，locale 守卫豁免规则命中），改副本无效，改真源后重跑 sync。
*
* 每仓生成时在文件头部烘焙 REPO_URL / STAR_NS / STAR_VARIANT 三个常量。
*/
/** 生成段：REPO_URL / STAR_NS / STAR_VARIANT 由 sync 注入。 */
const REPO_URL = "https://github.com/drscrewdriver/dsh-mcp-registry";
const STAR_NS = "mcp-registry";
const STAR_VARIANT = "S";
/** zh 为键集真理源；10 语与 sidebar-fold/manage-session 同集合。 */
const STAR_COPY = {
	zh: { ask: "觉得省事了？一颗 Star 让工具被更多人看见" },
	en: { ask: "Finding it handy? A star helps more people discover this tool" },
	ja: { ask: "便利でしたら⭐で、このツールがもっと届きます" },
	ko: { ask: "유용했다면 ⭐ 하나로 더 많은 사용자에게 닿습니다" },
	fr: { ask: "Utile ? Une étoile aide cet outil à être découvert" },
	de: { ask: "Nützlich? Ein Stern hilft dem Tool, gesehen zu werden" },
	it: { ask: "Ti è utile? Una stella aiuta questo tool a farsi scoprire" },
	ru: { ask: "Пригодилось? Звезда поможет большему числу людей узнать о tool" },
	es: { ask: "¿Te resulta útil? Una estrella ayuda a que más gente lo descubra" },
	pt: { ask: "Achou útil? Uma estrela ajuda mais pessoas a descobrir a ferramenta" }
};
const STAR_LANGS = [
	"zh",
	"en",
	"ja",
	"ko",
	"fr",
	"de",
	"it",
	"ru",
	"es",
	"pt"
];
/** GitHub mark（Simple Icons / octicon 轮廓，24 视口），fill 随 currentColor。 */
const GITHUB_MARK_PATH = "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332 -5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12";
const STYLE_ID = "dsh-star-row-style";
const STYLE_CSS = [
	".dsh-star-row{display:flex;align-items:center;gap:7px;font-size:12px;",
	"line-height:1.5;color:inherit;text-decoration:none;opacity:.72;padding:3px 0;",
	"margin-top:6px;min-width:0;flex-wrap:wrap}",
	".dsh-star-row:hover{opacity:1;text-decoration:underline}",
	".dsh-star-row svg{width:14px;height:14px;flex:none;display:block}",
	".dsh-star-row .dsh-star-ask{opacity:.85;font-weight:400}"
].join("");
function pickLang() {
	const low = (typeof document !== "undefined" && document.documentElement.lang || "").toLowerCase();
	for (const cand of STAR_LANGS) if (low.startsWith(cand)) return STAR_COPY[cand];
	return STAR_COPY.en;
}
const STAR_VERSION = "0.3.101";
const STAR_FOOT_COPY = {
	zh: {
		ask: "觉得好用？",
		star: "去 GitHub 点个 Star",
		issue: "反馈建议 / 提 issue",
		support: "我已支持"
	},
	en: {
		ask: "Finding it useful?",
		star: "Star on GitHub",
		issue: "Feedback / open an issue",
		support: "Supported, thanks"
	},
	ja: {
		ask: "お役に立っていますか？",
		star: "GitHub でスター",
		issue: "ご意見・不具合報告",
		support: "サポートしました"
	},
	ko: {
		ask: "유용한가요?",
		star: "GitHub 에서 스타",
		issue: "피드백 / 이슈 열기",
		support: "지원했습니다"
	},
	fr: {
		ask: "Utile ?",
		star: "Une étoile sur GitHub",
		issue: "Retour / ouvrir un ticket",
		support: "Déjà soutenu"
	},
	de: {
		ask: "Hilfreich?",
		star: "Stern auf GitHub",
		issue: "Feedback / Issue öffnen",
		support: "Unterstützt, danke"
	},
	it: {
		ask: "Ti è utile?",
		star: "Stella su GitHub",
		issue: "Feedback / apri una issue",
		support: "Ho già supportato"
	},
	ru: {
		ask: "Полезно?",
		star: "Звезда на GitHub",
		issue: "Отзыв / открыть issue",
		support: "Уже поддержал"
	},
	es: {
		ask: "¿Te resulta útil?",
		star: "Danos una estrella",
		issue: "Sugerencias / abrir issue",
		support: "Ya lo apoyé"
	},
	pt: {
		ask: "Achou útil?",
		star: "Dê uma estrela no GitHub",
		issue: "Feedback / abrir uma issue",
		support: "Já apoiei"
	}
};
const STAR_FOOT_STYLE_ID = "dsh-star-foot-style";
const STAR_FOOT_STYLE = [
	".dsh-star-foot{display:flex;flex-direction:column;align-items:flex-start;gap:6px;",
	"font-size:12px;line-height:1.6;color:inherit;opacity:.85;margin-top:10px}",
	".dsh-star-foot:hover{opacity:1}",
	".dsh-star-foot-line{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}",
	".dsh-star-foot .dsh-star-ver{opacity:.6;font-variant-numeric:tabular-nums}",
	".dsh-star-foot .dsh-star-dot{opacity:.4}",
	".dsh-star-foot .dsh-star-ask{opacity:.8;font-weight:400}",
	".dsh-star-btn{display:inline-flex;align-items:center;gap:4px;flex:none;appearance:none;",
	"font:inherit;font-size:11px;line-height:1.5;padding:2px 10px;border-radius:999px;",
	"border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer;",
	"text-decoration:none;opacity:.75}",
	".dsh-star-btn:hover{opacity:1;background:rgba(127,127,127,.12);text-decoration:none}",
	".dsh-star-foot-collapsed{display:flex;align-items:center;gap:8px;flex-wrap:wrap;",
	"font-size:12px;line-height:1.6;color:inherit;opacity:.72;margin-top:10px}",
	".dsh-star-foot-collapsed .dsh-star-row{display:inline-flex;align-items:center;gap:7px;",
	"color:inherit;text-decoration:none}",
	".dsh-star-foot-collapsed a{color:inherit;text-decoration:none}"
].join("");
/** 宿主语言标签归一：取 `documentElement.lang` 的前缀，命中 STAR_LANGS 即用。 */
function starLang() {
	const low = (typeof document !== "undefined" && document.documentElement.lang || "").toLowerCase();
	for (const cand of STAR_LANGS) if (low.startsWith(cand)) return cand;
	return "en";
}
/** v4 确认键：只有按「我已支持」才写（v3 的 `v3.supported` 已作废，加载即清）。 */
const STAR_SUPPORT_KEY = "dsh.star." + STAR_NS + ".v4.supported";
/** 三个作废旧键：读到即清、不迁值。 */
const STAR_SUPPORTED_KEY_V3 = "dsh.star." + STAR_NS + ".v3.supported";
const STAR_DISMISS_KEY_V2 = "dsh.star." + STAR_NS + ".v2.dismissed";
const STAR_DISMISS_KEY_V1 = "dsh.star." + STAR_NS + ".dismissed";
/** 是否已确认支持过。隐私模式读失败按未确认处理（只影响本次会话）。 */
function starSupported() {
	try {
		return localStorage.getItem(STAR_SUPPORT_KEY) === "1";
	} catch {
		return false;
	}
}
/** 加载即清三个旧键（v3.supported + v2 误点自动收敛的脏数据），不迁值。 */
function cleanLegacyStarKeys() {
	try {
		if (localStorage.getItem(STAR_SUPPORTED_KEY_V3) !== null) localStorage.removeItem(STAR_SUPPORTED_KEY_V3);
		if (localStorage.getItem(STAR_DISMISS_KEY_V2) !== null) localStorage.removeItem(STAR_DISMISS_KEY_V2);
		if (localStorage.getItem(STAR_DISMISS_KEY_V1) !== null) localStorage.removeItem(STAR_DISMISS_KEY_V1);
	} catch {}
}
/** 记住「我已支持」。隐私模式写失败不报错：本次收敛、刷新复活。 */
function starSupport() {
	try {
		localStorage.setItem(STAR_SUPPORT_KEY, "1");
	} catch {}
}
/** 一次性注入页脚样式。 */
function injectFootStyle(d) {
	if (d.getElementById(STAR_FOOT_STYLE_ID)) return;
	const style = d.createElement("style");
	style.id = STAR_FOOT_STYLE_ID;
	style.textContent = STAR_FOOT_STYLE;
	d.head.appendChild(style);
}
/** 页脚里的一段：可点即 <a>，纯文字即 <span>。 */
function footItem(d, tag, text, href) {
	const el = d.createElement(tag);
	el.className = "dsh-star-ask";
	if (tag === "a" && href) {
		const a = el;
		a.href = href;
		a.target = "_blank";
		a.rel = "noopener noreferrer";
	}
	el.textContent = text;
	return el;
}
/** 描边胶囊动作：链接与按钮共用一套外观（issue 也不再是裸链接）。 */
function footBtn(d, tag, text, href) {
	const el = d.createElement(tag);
	el.className = "dsh-star-btn";
	if (tag === "a" && href) {
		const a = el;
		a.href = href;
		a.target = "_blank";
		a.rel = "noopener noreferrer";
	}
	if (tag === "button") el.type = "button";
	el.textContent = text;
	return el;
}
/** 分隔点。 */
function footDot(d) {
	const dot = d.createElement("span");
	dot.className = "dsh-star-dot";
	dot.textContent = "·";
	return dot;
}
/** 收敛态：仓库地址（中性链接）+ 独立 💬 issue；星号话术与按钮都不再出现。 */
function collapsedFoot(neutral, d, issuesUrl) {
	const box = d.createElement("div");
	box.className = "dsh-star-foot-collapsed";
	neutral.className = "dsh-star-row";
	box.appendChild(neutral);
	box.appendChild(footBtn(d, "a", "💬 " + (STAR_FOOT_COPY[starLang()] ?? STAR_FOOT_COPY.en).issue, issuesUrl));
	return box;
}
/**
* S 档：两行页脚；非 S 档返回 null（走裸链接原路径）。
* 已确认支持 → 收敛态；⭐ / 💬 仅跳转不收敛；只有「我已支持」按钮写 v4 新键并收敛。
*/
function extendedStarRow(neutral, d) {
	if (STAR_VARIANT !== "S") return null;
	cleanLegacyStarKeys();
	const copy = STAR_FOOT_COPY[starLang()] ?? STAR_FOOT_COPY.en;
	const issuesUrl = REPO_URL.replace(/\/+$/, "") + "/issues/new";
	if (starSupported()) return collapsedFoot(neutral, d, issuesUrl);
	injectFootStyle(d);
	const row = d.createElement("div");
	row.className = "dsh-star-foot";
	const line1 = d.createElement("div");
	line1.className = "dsh-star-foot-line";
	const ver = d.createElement("span");
	ver.className = "dsh-star-ver";
	ver.textContent = "v" + STAR_VERSION;
	line1.appendChild(ver);
	line1.appendChild(footDot(d));
	line1.appendChild(footItem(d, "span", copy.ask));
	line1.appendChild(footBtn(d, "a", "⭐ " + copy.star, REPO_URL));
	line1.appendChild(footDot(d));
	const support = d.createElement("button");
	support.type = "button";
	support.className = "dsh-star-btn dsh-star-support";
	support.textContent = copy.support;
	support.addEventListener("click", function() {
		starSupport();
		if (row.parentNode) row.parentNode.replaceChild(collapsedFoot(neutral, d, issuesUrl), row);
	});
	line1.appendChild(support);
	const line2 = d.createElement("div");
	line2.className = "dsh-star-foot-line";
	line2.appendChild(footBtn(d, "a", "💬 " + copy.issue, issuesUrl));
	row.appendChild(line1);
	row.appendChild(line2);
	return row;
}
/** 在目标文档上建出快车道行（一次性注入样式）。纯 DOM，React 仓经 ref 回调挂载。 */
function mountStarRow(doc) {
	const d = doc ?? document;
	if (!d.getElementById(STYLE_ID)) {
		const tag = d.createElement("style");
		tag.id = STYLE_ID;
		tag.textContent = STYLE_CSS;
		d.head.appendChild(tag);
	}
	const match = REPO_URL.match(/github\.com\/([^/]+\/[^/#?]+)/);
	const repo = match ? match[1] : "drscrewdriver";
	const a = d.createElement("a");
	a.className = "dsh-star-row";
	a.href = REPO_URL;
	a.target = "_blank";
	a.rel = "noreferrer";
	a.dataset.starNs = STAR_NS;
	const svg = d.createElementNS("http://www.w3.org/2000/svg", "svg");
	svg.setAttribute("viewBox", "0 0 24 24");
	svg.setAttribute("aria-hidden", "true");
	const path = d.createElementNS("http://www.w3.org/2000/svg", "path");
	path.setAttribute("fill", "currentColor");
	path.setAttribute("d", GITHUB_MARK_PATH);
	svg.appendChild(path);
	a.appendChild(svg);
	const label = d.createElement("span");
	label.textContent = repo;
	a.appendChild(label);
	const row = extendedStarRow(a, d);
	if (row) return row;
	if (STAR_VARIANT === "A") {
		const ask = d.createElement("span");
		ask.className = "dsh-star-ask";
		ask.textContent = pickLang().ask;
		a.appendChild(ask);
	}
	return a;
}

//#endregion
//#region src/client/index.ts
const React = require("react");
const ID = "dsh-mcp-registry";
const inject = ["slots"];
const gateway = createGateway();
function configScope(ctx) {
	try {
		return typeof ctx.configForms?.get === "function" ? ctx.configForms.get(ID) : void 0;
	} catch {
		return;
	}
}
/** The configForms handle only materializes INSIDE a ['configForms'] fiber, so
*  it is armed once and re-read on every card render (a plain apply-time
*  property read is undefined on every line). */
const configRef = { current: void 0 };
function armConfigForms(ctx) {
	try {
		ctx.inject?.(["configForms"], function(host) {
			const handle = host?.configForms ?? host;
			if (handle && typeof handle.get === "function") configRef.current = handle;
		});
	} catch {}
}
function configScopeLive(ctx) {
	const service = configRef.current;
	if (service && typeof service.get === "function") try {
		return service.get(ID);
	} catch {}
	return configScope(ctx);
}
/** Per-field sync status; a failed write is shown, never swallowed. */
const SYNC_STATUS = {};
/** The config card: the self-skinned card view mounted inside a React wrapper. */
function SettingsCard(props) {
	const scope = resolveScope(props.scope);
	const ready = scope !== void 0;
	const [, rerender] = React.useState(0);
	React.useEffect(function() {
		if (ready) return void 0;
		const timer = setInterval(function() {
			rerender(function(n) {
				return n + 1;
			});
		}, SCOPE_POLL_MS);
		return function() {
			clearInterval(timer);
		};
	}, [ready]);
	const snapshot = React.useSyncExternalStore(function(listener) {
		return scope ? scope.subscribe(listener) : function() {};
	}, function() {
		return scope ? scope.getSnapshot() : null;
	});
	const readiness = scopeReadiness(scope, snapshot);
	const box = React.useRef(null);
	const advanced = React.useState(false);
	const cardOpen = React.useState(true);
	const tick = React.useState(0);
	const bump = function() {
		tick[1](function(n) {
			return n + 1;
		});
	};
	React.useEffect(function() {
		const host = box.current;
		if (!host) return;
		const documentLike = host.ownerDocument ?? globalThis.document;
		if (!documentLike) return;
		injectSettingsCardCss(documentLike);
		const tree = render(SettingsCardView({
			value: snapshot && snapshot.value || {},
			writable: Boolean(snapshot) && snapshot.writable === true,
			scopeReady: readiness === "ready",
			advancedOpen: advanced[0] === true,
			cardOpen: cardOpen[0] === true,
			status: SYNC_STATUS,
			onSet: function(key, value) {
				if (!scope || typeof scope.set !== "function") return;
				SYNC_STATUS[key] = { phase: "pending" };
				bump();
				Promise.resolve(scope.set(key, value)).then(function() {
					delete SYNC_STATUS[key];
					bump();
				}).catch(function(error) {
					SYNC_STATUS[key] = {
						phase: "failed",
						error: String(error?.message ?? error)
					};
					bump();
				});
			},
			onInvalid: function(key, error) {
				SYNC_STATUS[key] = {
					phase: "failed",
					error
				};
				bump();
			},
			onToggleAdvanced: function(open) {
				advanced[1](open);
			},
			onToggleCard: function(open) {
				cardOpen[1](open);
			}
		}), documentLike);
		host.replaceChildren(tree);
		const starSlot = tree?.querySelector?.("[data-star-slot]");
		if (starSlot && !starSlot.firstChild) try {
			starSlot.appendChild(mountStarRow(documentLike));
		} catch {}
	}, [
		snapshot,
		advanced[0],
		cardOpen[0],
		tick[0],
		readiness
	]);
	return React.createElement("div", { ref: box });
}
function apply(ctx) {
	if (!ctx.slots || typeof ctx.slots.inject !== "function") return;
	armConfigForms(ctx);
	const McpPanel = function() {
		const host = React.useRef(null);
		React.useEffect(function() {
			const mount = host.current;
			if (!mount) return void 0;
			const panel = createPanel({
				api: gateway,
				scope: function() {
					return configScopeLive(ctx);
				}
			});
			if (panel.node) mount.appendChild(panel.node);
			panel.refresh();
			return function() {
				panel.destroy();
				mount.replaceChildren();
			};
		}, []);
		return React.createElement("div", {
			className: "mcr_mount",
			ref: host
		});
	};
	const seat = installSeat(ctx, {
		render: function() {
			return React.createElement(McpPanel);
		},
		renderRow
	});
	ctx.effect?.(function() {
		return function() {
			seat.dispose();
		};
	});
	ctx.slots.inject("dsh-family.tab", function() {
		return ctx.slots.register({
			name: "dsh-family.tab",
			id: ID,
			order: 40,
			label: function() {
				return t("famTitle");
			},
			inject: function() {
				return { scope: function() {
					return configScopeLive(ctx);
				} };
			}
		}, SettingsCard);
	}, "dsh-mcp-registry: family settings tab");
	ctx.slots.inject("plugins.bundle.config", function() {
		return ctx.slots.register({
			name: "plugins.bundle.config",
			key: ID,
			inject: function() {
				return { scope: function() {
					return configScopeLive(ctx);
				} };
			}
		}, SettingsCard);
	}, "dsh-mcp-registry: plugins-page config card");
	const familyTabsHooks = makeFamilyTabsHooks(ctx.slots);
	ctx.effect?.(function() {
		let claimed;
		let done = false;
		const tryClaim = function() {
			if (done) return;
			let hosted;
			try {
				hosted = (typeof ctx.slots.entries === "function" ? ctx.slots.entries("settings.section") : []).some(function(entry) {
					return entry?.options?.id === FAMILY_SECTION_ID;
				});
			} catch {
				return;
			}
			if (hosted) return;
			try {
				claimed = ctx.slots.register({
					name: "settings.section",
					id: FAMILY_SECTION_ID,
					order: 40,
					priority: 50,
					label: function() {
						return t("familyTitle");
					},
					inject: function() {
						return {
							hooks: { tabs: familyTabsHooks },
							ownId: ID,
							ownLabel: t("famTitle"),
							renderOwn: function() {
								return React.createElement(SettingsCard, { scope: function() {
									return configScopeLive(ctx);
								} });
							}
						};
					},
					children: { "dsh-family.tab": {
						kind: "list",
						scope: "root"
					} }
				}, FamilySection);
				done = true;
			} catch {
				done = true;
			}
		};
		const initial = setTimeout(tryClaim, FAMILY_HOST_GRACE_MS);
		const offChange = typeof ctx.slots.subscribe === "function" ? ctx.slots.subscribe("settings.section", function() {
			setTimeout(tryClaim, 300);
		}) : void 0;
		const interval = setInterval(tryClaim, 5e3);
		return function() {
			clearTimeout(initial);
			clearInterval(interval);
			if (typeof offChange === "function") offChange();
			if (typeof claimed === "function") claimed();
		};
	}, "dsh-mcp-registry: family fallback host");
}
/** 家族节固定 id（与 thinking-levels / guard / steward 严格一致）。 */
const FAMILY_SECTION_ID = "dsh-family";
const FAMILY_CHILD_KEY = "dsh-family.tab";
const FAMILY_HOST_GRACE_MS = 7400;
function makeFamilyTabsHooks(slots) {
	let version = -1;
	let tabs = [];
	return {
		getSnapshot: function() {
			const next = slots.getVersion(FAMILY_CHILD_KEY);
			if (next !== version) {
				version = next;
				tabs = slots.entries(FAMILY_CHILD_KEY).map(function(entry) {
					const raw = entry?.options?.label;
					let label = String(entry?.options?.id ?? "");
					if (typeof raw === "function") try {
						label = String(raw() ?? label);
					} catch {}
					else if (typeof raw === "string") label = raw;
					return {
						id: entry?.options?.id ?? "",
						order: entry?.options?.order ?? 0,
						label
					};
				}).sort(function(a, b) {
					return a.order - b.order;
				});
			}
			return tabs;
		},
		subscribe: function(listener) {
			return slots.subscribe(FAMILY_CHILD_KEY, listener);
		}
	};
}
/**
* 家族节接管组件：纯通用渲染 —— 把 `dsh-family.tab` 账本里的每张贡献卡（含本插件
* 自己的）按 order 依次 renderSlot。照 dsh-session-steward 的 StewardFamilySection。
*/
function FamilySection(props) {
	const h$1 = React.createElement;
	try {
		const useTabs = props.useTabs;
		const renderSlot = typeof props.renderSlot === "function" ? props.renderSlot : null;
		const contributors = typeof useTabs === "function" ? useTabs(function(value) {
			return value;
		}) : [];
		const ownId = props.ownId != null ? String(props.ownId) : "__own__";
		const ownLabel = typeof props.ownLabel === "string" ? props.ownLabel : ownId;
		const renderOwn = typeof props.renderOwn === "function" ? props.renderOwn : null;
		const rows = renderOwn ? [{
			id: ownId,
			order: Number.NEGATIVE_INFINITY,
			label: ownLabel
		}, ...contributors.filter((c) => c.id !== ownId)] : contributors;
		const draft = React.useState(rows[0]?.id ?? "");
		const activeId = draft[0];
		const setActiveId = draft[1];
		const effective = rows.some(function(c) {
			return c.id === activeId;
		}) ? activeId : rows[0]?.id ?? "";
		const tabBar = h$1("div", {
			role: "tablist",
			style: {
				display: "flex",
				flexWrap: "wrap",
				gap: "4px"
			}
		}, rows.map(function(c) {
			const active = c.id === effective;
			return h$1("button", {
				key: c.id,
				type: "button",
				role: "tab",
				"aria-selected": active,
				style: {
					appearance: "none",
					font: "inherit",
					cursor: "pointer",
					border: "1px solid var(--dsw-alias-border-l2, rgba(127,127,127,0.35))",
					background: active ? "var(--dsw-alias-bg-layer-3, rgba(127,127,127,0.08))" : "none",
					color: "var(--dsw-alias-label-primary, inherit)",
					borderRadius: "8px",
					padding: "5px 12px",
					fontSize: "13px"
				},
				onClick: function() {
					setActiveId(c.id);
				}
			}, c.label);
		}));
		const panel = effective === ownId && renderOwn ? h$1("div", {}, renderOwn()) : renderSlot && effective !== "" ? h$1("div", {}, renderSlot("dsh-family.tab", {}, {
			only: effective,
			fallback: null
		})) : null;
		return h$1("div", { style: {
			display: "grid",
			gap: "10px"
		} }, rows.length > 0 ? tabBar : null, panel);
	} catch (e) {
		return h$1("div", { style: {
			color: "#f56c6c",
			fontSize: "12px"
		} }, "family section error: " + e.message);
	}
}
const name = ID;

//#endregion
exports.apply = apply;
exports.inject = inject;
exports.name = name;
return module.exports; } });
//# sourceMappingURL=client.js.map