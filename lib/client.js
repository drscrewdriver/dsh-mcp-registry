window.__ModuleLoader__.load({ id: "dsh-mcp-registry", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;

//#region src/core/plain-http.ts
const OCTET = "(25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)";
const IPV4_RE = /* @__PURE__ */ new RegExp(`^${OCTET}\\.${OCTET}\\.${OCTET}\\.${OCTET}$`);
const CIDR_RE = /* @__PURE__ */ new RegExp(`^${OCTET}\\.${OCTET}\\.${OCTET}\\.${OCTET}/(\\d{1,2})$`);
/**
* Loopback hosts, single source of truth. `model.ts` imports this for its own
* write-time rule so the dependency runs one way (policy -> model): a rule that
* lives in the validator and is re-implemented by the policy is how the two
* enforcement seams drift apart.
*/
function isLoopbackHost(hostname) {
	const h = hostname.toLowerCase().replace(/\.$/, "");
	return h === "localhost" || h === "::1" || h === "[::1]" || /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h);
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
const STAR_VERSION = "0.3.28-rc.1";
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
const API = "/mcp-registry/api";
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
	}
};
function wt(key) {
	let lang = "en";
	try {
		lang = (navigator.language || "en").startsWith("zh") ? "zh" : "en";
	} catch {}
	const entry = DICT[key];
	return entry ? lang === "zh" ? entry.zh : entry.en : key;
}
const FIELD_GROUPS = [{
	gk: "gCore",
	fields: [
		{
			k: "enabled",
			kind: "bool",
			lk: "enabled",
			dk: "enabledDesc"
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
				"allowlist": "modeAllowlist",
				"allow-all": "modeAllowAll"
			}
		},
		{
			k: "probeTimeoutMs",
			kind: "num",
			min: 200,
			max: 3e4,
			step: 100,
			lk: "probeTimeoutMs",
			dk: "probeTimeoutMsDesc"
		}
	]
}];
/** Services required by the browser half (lesson from 0.2.3 — see header).
*  `configForms` must NOT be declared here: it is generation-exclusive
*  (0.1.7+) and a top-level declaration pends the whole client tree on
*  ≤0.1.5 hosts (0.2.10 tree-killer, M4 batch). Soft-read via configScope. */
const inject = ["slots"];
function configScope(ctx) {
	try {
		return typeof ctx.configForms?.get === "function" ? ctx.configForms.get(ID) : void 0;
	} catch {
		return;
	}
}
/** Scoped-inject arm (cci lesson): the configForms handle only materializes
*  INSIDE a ['configForms'] fiber — the callback's host ctx carries the
*  service as a property. A plain apply-time property read is undefined on
*  EVERY line (0.2.0 measured 2026-10-09: the card showed the old-line
*  notice everywhere). On ≤0.1.5 the fiber pends forever without blocking
*  the plugin's other faces (perm-gate compat posture). */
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
	const svc = configRef.current;
	if (svc && typeof svc.get === "function") try {
		return svc.get(ID);
	} catch {}
	return configScope(ctx);
}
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
async function api(method, body) {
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
}
const BTN = {
	font: "inherit",
	fontSize: "12px",
	color: "inherit",
	cursor: "pointer",
	background: "var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08))",
	border: "1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35))",
	borderRadius: "8px",
	padding: "3px 10px"
};
const INPUT = {
	font: "inherit",
	color: "inherit",
	fontSize: "12px",
	background: "var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08))",
	border: "1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35))",
	borderRadius: "8px",
	padding: "3px 8px"
};
const CHIP = {
	...BTN,
	display: "inline-block",
	cursor: "default",
	padding: "1px 8px",
	borderRadius: "999px",
	marginRight: "4px"
};
const MONO = {
	fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
	fontSize: "12px"
};
const CONNECTOR_NAME = {
	...MONO,
	fontSize: "15px",
	fontWeight: 600,
	lineHeight: 1.3,
	display: "inline-block",
	maxWidth: "min(360px, 100%)",
	overflow: "hidden",
	textOverflow: "ellipsis",
	whiteSpace: "nowrap",
	verticalAlign: "bottom"
};
function GroupBlock(props) {
	const h = React.createElement;
	return h("div", { style: {
		borderTop: "1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.25))",
		paddingTop: "6px"
	} }, h("div", { style: {
		fontSize: "12px",
		fontWeight: 600,
		color: "var(--dsw-alias-label-secondary, rgba(127,127,127,.9))",
		padding: "2px 0 4px"
	} }, wt(props.group.gk)), props.group.fields.map(function(f) {
		return h(FieldRow, {
			key: f.k,
			f,
			value: props.value,
			writable: props.writable,
			scope: props.scope
		});
	}));
}
function FieldRow(props) {
	const f = props.f;
	const value = props.value;
	const writable = props.writable;
	const scope = props.scope;
	const h = React.createElement;
	const rowStyle = {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		gap: "12px",
		padding: "6px 0",
		minWidth: 0
	};
	const label = h("div", { style: {
		display: "flex",
		flexDirection: "column",
		gap: "2px",
		flex: "1 1 0",
		minWidth: 0
	} }, h("span", { style: {
		fontSize: "13px",
		color: "var(--dsw-alias-label-primary, inherit)"
	} }, wt(f.lk)), f.dk ? h("span", {
		style: {
			fontSize: "12px",
			color: "var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))",
			lineHeight: 1.5,
			display: "-webkit-box",
			WebkitLineClamp: 2,
			WebkitBoxOrient: "vertical",
			overflow: "hidden",
			textOverflow: "ellipsis"
		},
		title: wt(f.dk)
	}, wt(f.dk)) : null);
	if (f.kind === "bool") return h("div", { style: rowStyle }, label, h("input", {
		type: "checkbox",
		checked: value[f.k] === true,
		disabled: !writable,
		style: { flexShrink: 0 },
		onChange: function(e) {
			scope.set(f.k, e.target.checked);
		}
	}));
	if (f.kind === "sel") return h("div", { style: rowStyle }, label, h("select", {
		value: String(value[f.k] ?? f.options[0]),
		disabled: !writable,
		style: {
			...INPUT,
			flexShrink: 0
		},
		onChange: function(e) {
			scope.set(f.k, e.target.value);
		}
	}, f.options.map(function(o) {
		const labelKey = f.optionLabels?.[o];
		return h("option", {
			key: o,
			value: o
		}, labelKey ? wt(labelKey) : o);
	})));
	return h("div", { style: rowStyle }, label, h(NumInput, {
		f,
		v: value[f.k],
		writable,
		scope
	}));
}
function NumInput(props) {
	const f = props.f;
	const h = React.createElement;
	const draft = React.useState(props.v === void 0 || props.v === null ? "" : String(props.v));
	const v = draft[0];
	const setV = draft[1];
	React.useEffect(function() {
		setV(props.v === void 0 || props.v === null ? "" : String(props.v));
	}, [props.v]);
	return h("input", {
		type: "number",
		min: f.min,
		max: f.max,
		step: f.step,
		value: v,
		disabled: !props.writable,
		style: {
			...INPUT,
			width: "96px",
			flexShrink: 0
		},
		onChange: function(e) {
			setV(e.target.value);
		},
		onBlur: function() {
			if (v === "") return;
			let n = Number(v);
			if (!isFinite(n)) return;
			n = Math.round(n / (f.step || 1)) * (f.step || 1);
			if (f.min !== void 0) n = Math.max(f.min, n);
			if (f.max !== void 0) n = Math.min(f.max, n);
			props.scope.set(f.k, n);
		}
	});
}
const RETRY_DELAYS_MS = [
	500,
	1e3,
	2e3
];
/** Shared by both truth chains (configForms arm and gateway arm): the UI
*  echoes the picked value immediately; submit retries 3x with backoff; a
*  final failure rolls the echo back and turns the badge red. */
function useSyncNow(propValue, submit) {
	const [overlay, setOverlay] = React.useState(null);
	const [badge, setBadge] = React.useState({
		phase: "idle",
		attempt: 0,
		error: ""
	});
	const alive = React.useRef(true);
	React.useEffect(function() {
		alive.current = true;
		return function() {
			alive.current = false;
		};
	}, []);
	const pick = function(v) {
		setOverlay({ value: v });
		let attempt = 0;
		const tryOnce = function() {
			attempt += 1;
			setBadge({
				phase: attempt > 1 ? "retry" : "pending",
				attempt,
				error: ""
			});
			submit(v).then(function() {
				if (!alive.current) return;
				setOverlay(null);
				setBadge({
					phase: "idle",
					attempt: 0,
					error: ""
				});
			}).catch(function(e) {
				if (!alive.current) return;
				if (attempt < RETRY_DELAYS_MS.length) setTimeout(tryOnce, RETRY_DELAYS_MS[attempt - 1]);
				else {
					setOverlay(null);
					setBadge({
						phase: "failed",
						attempt,
						error: e.message
					});
					console.warn("[dsh-mcp-registry] optimistic sync failed after retries:", e.message);
				}
			});
		};
		tryOnce();
	};
	return {
		value: overlay ? overlay.value : propValue,
		badge,
		pick
	};
}
const BADGE_COLOR = {
	pending: "#909399",
	retry: "#e6a23c",
	failed: "#f56c6c"
};
function SyncBadgeView(props) {
	const b = props.badge;
	const h = React.createElement;
	if (b.phase === "idle") return null;
	const text = b.phase === "failed" ? wt("syncFail") : b.phase === "retry" ? wt("syncRetry") + " " + b.attempt + "/3" : wt("syncPending");
	return h("span", {
		title: b.error || "",
		style: {
			fontSize: "11px",
			color: BADGE_COLOR[b.phase] ?? "inherit",
			cursor: b.error ? "help" : "default"
		}
	}, "● " + text);
}
function ConnectorManager() {
	const h = React.createElement;
	const [rows, setRows] = React.useState(null);
	const [damaged, setDamaged] = React.useState(null);
	const [error, setError] = React.useState("");
	const [busy, setBusy] = React.useState("");
	const [showImport, setShowImport] = React.useState(false);
	const [importText, setImportText] = React.useState("");
	const [exportText, setExportText] = React.useState("");
	const [notice, setNotice] = React.useState("");
	const [showAdd, setShowAdd] = React.useState(false);
	const [toolsOpen, setToolsOpen] = React.useState({});
	const toggleTools = React.useCallback(function(id) {
		setToolsOpen(function(prev) {
			const next = Object.assign({}, prev);
			next[id] = prev[id] !== true;
			return next;
		});
	}, []);
	const refresh = React.useCallback(function() {
		api("status").then(function(value) {
			setDamaged(value.damaged ? `${value.damageReason ?? ""} — ${value.corruptFile ?? ""}` : null);
			setRows(value.connectors ?? []);
			setError("");
		}).catch(function(e) {
			setError(e.message);
		});
	}, []);
	React.useEffect(function() {
		refresh();
	}, [refresh]);
	const act = React.useCallback(function(method, body, key) {
		setBusy(key);
		return api(method, body).then(function() {
			setError("");
			refresh();
		}).catch(function(e) {
			setError(e.message);
		}).finally(function() {
			setBusy("");
		});
	}, [refresh]);
	if (damaged) return h("div", { style: {
		padding: "8px 0",
		fontSize: "12px",
		color: "#e6a23c"
	} }, wt("damaged") + damaged);
	if (rows === null) return h("div", { style: {
		padding: "8px 0",
		fontSize: "12px",
		color: "var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))"
	} }, "… [diag: origin=" + (pageOrigin() || "n/a") + "]");
	const allOpen = rows.length > 0 && rows.every(function(r) {
		return toolsOpen[r.id] === true;
	});
	const toolbar = h("div", { style: {
		display: "flex",
		gap: "6px",
		padding: "4px 0",
		flexWrap: "wrap"
	} }, h("button", {
		style: BTN,
		onClick: function() {
			refresh();
		}
	}, wt("refresh")), h("button", {
		style: BTN,
		onClick: function() {
			setShowAdd(!showAdd);
			setShowImport(false);
			setExportText("");
		}
	}, wt("addBtn")), h("button", {
		style: BTN,
		onClick: function() {
			setShowImport(!showImport);
			setExportText("");
		}
	}, wt("importBtn")), h("button", {
		style: BTN,
		onClick: function() {
			api("export").then(function(v) {
				setExportText(v.json ?? "");
				setShowImport(false);
			}).catch(function(e) {
				setError(e.message);
			});
		}
	}, wt("exportBtn")), rows.length === 0 ? null : h("button", {
		style: BTN,
		onClick: function() {
			const next = {};
			for (const r of rows) next[r.id] = !allOpen;
			setToolsOpen(next);
		}
	}, allOpen ? wt("collapseAll") : wt("expandAll")));
	const importPanel = showImport ? h("div", { style: {
		display: "grid",
		gap: "6px",
		padding: "6px 0"
	} }, h("div", { style: {
		fontSize: "12px",
		color: "var(--dsw-alias-label-secondary, rgba(127,127,127,.9))"
	} }, wt("importTitle")), h("textarea", {
		value: importText,
		placeholder: "{\"mcpServers\":{\"example\":{\"command\":\"npx\",\"args\":[\"-y\",\"mcp-server-example\"]}}}",
		style: {
			...MONO,
			minHeight: "90px",
			padding: "8px",
			background: "var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08))",
			border: "1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35))",
			borderRadius: "8px",
			color: "inherit"
		},
		onChange: function(e) {
			setImportText(e.target.value);
		}
	}), h("div", { style: {
		display: "flex",
		gap: "6px"
	} }, h("button", {
		style: BTN,
		onClick: function() {
			setBusy("import");
			api("import", { json: importText }).then(function(v) {
				setImportText("");
				setShowImport(false);
				setError("");
				setNotice(`${wt("importBtn")}: ${(v.imported ?? []).length}`);
				refresh();
			}).catch(function(e) {
				setError(e.message);
			}).finally(function() {
				setBusy("");
			});
		}
	}, wt("importConfirm") + (busy === "import" ? wt("working") : "")), h("button", {
		style: BTN,
		onClick: function() {
			setShowImport(false);
		}
	}, wt("importCancel")))) : null;
	const exportPanel = exportText !== "" ? h("textarea", {
		readOnly: true,
		value: exportText,
		style: {
			...MONO,
			minHeight: "90px",
			width: "100%",
			padding: "8px",
			background: "var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08))",
			border: "1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35))",
			borderRadius: "8px",
			color: "inherit"
		}
	}) : null;
	const addPanel = showAdd ? h(AddConnectorPanel, {
		key: "add",
		onDone: function(msg) {
			setShowAdd(false);
			setNotice(msg);
			refresh();
		},
		onError: function(msg) {
			setError(msg);
		}
	}) : null;
	const list = rows.length === 0 ? h("div", { style: {
		padding: "6px 0",
		fontSize: "12px",
		color: "var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))"
	} }, wt("empty")) : rows.map(function(row) {
		return h(ConnectorCard, {
			key: row.id,
			row,
			act,
			busy,
			toolsOpen: toolsOpen[row.id] === true,
			onToolsToggle: function() {
				toggleTools(row.id);
			}
		});
	});
	return h("div", { style: {
		borderTop: "1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.25))",
		paddingTop: "6px"
	} }, h("div", { style: {
		fontSize: "12px",
		fontWeight: 600,
		color: "var(--dsw-alias-label-secondary, rgba(127,127,127,.9))",
		padding: "2px 0 4px"
	} }, wt("gConnectors")), toolbar, addPanel, importPanel, exportPanel, error !== "" ? h("div", { style: {
		fontSize: "12px",
		color: "#f56c6c",
		padding: "4px 0",
		whiteSpace: "pre-wrap"
	} }, error) : null, notice !== "" ? h("div", { style: {
		fontSize: "12px",
		color: "#67c23a",
		padding: "4px 0"
	} }, notice) : null, list);
}
const FIELD_STYLE = {
	...INPUT,
	width: "100%",
	boxSizing: "border-box"
};
/** Manual creation form. The id is REQUIRED here: no generator exists, ids
*  must match [a-zA-Z0-9_-]{1,64}, and conflicting ids are rejected (never
*  silently replaced — a replace would discard the old record's grants). */
function AddConnectorPanel(props) {
	const h = React.createElement;
	const [id, setId] = React.useState("");
	const [name$1, setName] = React.useState("");
	const [transport, setTransport] = React.useState("stdio");
	const [command, setCommand] = React.useState("");
	const [args, setArgs] = React.useState("");
	const [url, setUrl] = React.useState("");
	const [env, setEnv] = React.useState("");
	const [busy, setBusy] = React.useState(false);
	const idOk = /^[a-zA-Z0-9_-]{1,64}$/.test(id);
	const submit = function() {
		if (!idOk || busy) return;
		let envObj = {};
		if (env.trim() !== "") try {
			envObj = JSON.parse(env);
		} catch {
			props.onError(wt("envLabel") + ": JSON");
			return;
		}
		const connector = {
			name: name$1 || void 0,
			transport
		};
		if (transport === "stdio") {
			connector.command = command;
			connector.args = args.split(/\s+/).filter(Boolean);
		} else connector.url = url;
		connector.env = envObj;
		setBusy(true);
		api("add", {
			id,
			connector
		}).then(function() {
			props.onDone(wt("addDone"));
		}).catch(function(e) {
			props.onError(e.message);
		}).finally(function() {
			setBusy(false);
		});
	};
	const row = function(label, el) {
		return h("div", { style: {
			display: "grid",
			gridTemplateColumns: "140px 1fr",
			gap: "6px",
			alignItems: "center",
			padding: "2px 0"
		} }, h("span", { style: {
			fontSize: "12px",
			color: "var(--dsw-alias-label-secondary, rgba(127,127,127,.9))"
		} }, label), el);
	};
	return h("div", { style: {
		border: "1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35))",
		borderRadius: "8px",
		padding: "8px",
		margin: "4px 0"
	} }, h("div", { style: {
		fontSize: "12px",
		fontWeight: 600,
		padding: "2px 0"
	} }, wt("addHeading")), h("div", { style: {
		fontSize: "11px",
		color: "var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))",
		padding: "2px 0 6px"
	} }, wt("addHint")), row(wt("idLabel"), h("input", {
		value: id,
		style: {
			...MONO,
			...FIELD_STYLE
		},
		onChange: function(e) {
			setId(e.target.value);
		}
	})), id !== "" && !idOk ? h("div", { style: {
		fontSize: "11px",
		color: "#f56c6c"
	} }, wt("idLabel")) : null, row(wt("nameLabel"), h("input", {
		value: name$1,
		style: FIELD_STYLE,
		onChange: function(e) {
			setName(e.target.value);
		}
	})), row(wt("transportLabel"), h("select", {
		value: transport,
		style: FIELD_STYLE,
		onChange: function(e) {
			setTransport(e.target.value);
		}
	}, h("option", { value: "stdio" }, "stdio"), h("option", { value: "streamable-http" }, "streamable-http"))), transport === "stdio" ? row(wt("commandLabel"), h("input", {
		value: command,
		style: {
			...MONO,
			...FIELD_STYLE
		},
		onChange: function(e) {
			setCommand(e.target.value);
		}
	})) : null, transport === "stdio" ? row(wt("argsLabel"), h("input", {
		value: args,
		style: {
			...MONO,
			...FIELD_STYLE
		},
		onChange: function(e) {
			setArgs(e.target.value);
		}
	})) : row(wt("urlLabel"), h("input", {
		value: url,
		style: {
			...MONO,
			...FIELD_STYLE
		},
		onChange: function(e) {
			setUrl(e.target.value);
		}
	})), row(wt("envLabel"), h("input", {
		value: env,
		style: {
			...MONO,
			...FIELD_STYLE
		},
		onChange: function(e) {
			setEnv(e.target.value);
		}
	})), h("div", { style: {
		display: "flex",
		gap: "6px",
		paddingTop: "6px"
	} }, h("button", {
		style: BTN,
		disabled: !idOk || busy,
		onClick: submit
	}, wt("addSubmit") + (busy ? wt("working") : "")), h("button", {
		style: BTN,
		onClick: function() {
			props.onDone("");
		}
	}, wt("addCancel"))));
}
/** Per-connector fine-grained policy: on open, PRE-READ the connector's MCP
*  tool tree (gateway tools → bridge.listTools) and render one allow/review
*  row per discovered tool. Values come from the P1-D projection so the
*  current state is restorable. Failure is the NORM for fresh connectors
*  (they land disabled+pending): degrade to manual tool-name rows. All
*  changes commit the WHOLE map in one policy call (no per-tool races). */
function PermissionPanel(props) {
	const row = props.row;
	const h = React.createElement;
	const [tools, setTools] = React.useState(null);
	const [loadErr, setLoadErr] = React.useState("");
	const [local, setLocal] = React.useState((() => {
		const m = {};
		for (const k of Object.keys(row.toolPermissions ?? {})) m[k] = row.toolPermissions[k] ?? "";
		return m;
	})());
	const [manual, setManual] = React.useState("");
	const [badge, setBadge] = React.useState({
		phase: "idle",
		attempt: 0,
		error: ""
	});
	const [listOpen, setListOpen] = React.useState(false);
	React.useEffect(function() {
		let alive = true;
		api("tools", { id: row.id }).then(function(v) {
			if (!alive) return;
			setTools(v.tools ?? []);
		}).catch(function(e) {
			if (!alive) return;
			setLoadErr(e.message);
			setTools([]);
		});
		return function() {
			alive = false;
		};
	}, [row.id]);
	const commit = function(next) {
		setLocal(next);
		const map = {};
		for (const [k, v] of Object.entries(next)) if (v === "allow" || v === "review") map[k] = v;
		let attempt = 0;
		const tryOnce = function() {
			attempt += 1;
			setBadge({
				phase: attempt > 1 ? "retry" : "pending",
				attempt,
				error: ""
			});
			props.act("policy", {
				id: row.id,
				toolPermissions: map
			}, row.id + ":permmap").then(function() {
				setBadge({
					phase: "idle",
					attempt: 0,
					error: ""
				});
			}).catch(function(e) {
				if (attempt < RETRY_DELAYS_MS.length) setTimeout(tryOnce, RETRY_DELAYS_MS[attempt - 1]);
				else setBadge({
					phase: "failed",
					attempt,
					error: e.message
				});
			});
		};
		tryOnce();
	};
	const setTool = function(tool, v) {
		commit(Object.assign({}, local, { [tool]: v }));
	};
	if (tools === null) return h("div", { style: {
		padding: "4px 0",
		fontSize: "12px",
		color: "var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))"
	} }, "…");
	const byName = /* @__PURE__ */ new Map();
	for (const t of tools) byName.set(t.name, t);
	const offTree = Object.keys(local).filter(function(k) {
		return !byName.has(k);
	});
	const treeNames = [...byName.keys()];
	const toolRow = function(name$1, info) {
		const destructive = info?.annotations?.destructiveHint === true;
		const readOnly = info?.annotations?.readOnlyHint === true;
		const value = local[name$1] ?? "";
		return h("div", {
			key: name$1,
			style: {
				display: "flex",
				flexDirection: "column",
				gap: "2px",
				padding: "3px 0",
				borderTop: "1px dashed var(--dsw-alias-border-l2, rgba(127,127,127,.15))",
				minWidth: 0
			}
		}, h("div", { style: {
			display: "flex",
			alignItems: "center",
			gap: "8px",
			flexWrap: "wrap",
			minWidth: 0
		} }, h("span", {
			style: {
				...MONO,
				fontSize: "12px",
				display: "inline-block",
				maxWidth: "220px",
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap"
			},
			title: name$1
		}, name$1), !info ? h("span", { style: {
			...CHIP,
			fontSize: "10px",
			color: "#e6a23c"
		} }, wt("permOffline")) : null, readOnly ? h("span", { style: {
			...CHIP,
			fontSize: "10px"
		} }, wt("permReadOnly")) : null, destructive ? h("span", {
			style: {
				...CHIP,
				fontSize: "10px",
				color: "#f56c6c"
			},
			title: wt("permDestructive")
		}, "⚠ " + wt("permDestructive")) : null, h("select", {
			value,
			style: {
				...INPUT,
				width: "auto",
				flexShrink: 0
			},
			onChange: function(e) {
				const v = e.target.value;
				if (destructive && v === "allow") return;
				setTool(name$1, v);
			}
		}, h("option", { value: "" }, wt("permFollow")), h("option", {
			value: "allow",
			disabled: destructive
		}, wt("permAllow")), h("option", { value: "review" }, wt("permReview"))), h("button", {
			style: {
				...BTN,
				fontSize: "11px",
				flexShrink: 0
			},
			onClick: function() {
				setTool(name$1, "");
			}
		}, "×")), info && info.description ? h("div", {
			style: {
				fontSize: "11px",
				color: "var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))",
				lineHeight: 1.4,
				width: "520px",
				maxWidth: "96%",
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap",
				paddingLeft: "2px"
			},
			title: info.description
		}, info.description) : null);
	};
	const toolCount = treeNames.length + offTree.length;
	return h("div", { style: {
		border: "1px dashed var(--dsw-alias-border-l2, rgba(127,127,127,.3))",
		borderRadius: "8px",
		padding: "6px 8px",
		margin: "4px 0",
		minWidth: 0,
		maxWidth: "100%",
		overflow: "hidden"
	} }, h("div", { style: {
		display: "flex",
		alignItems: "center",
		gap: "8px",
		flexWrap: "wrap"
	} }, h("span", { style: {
		fontSize: "12px",
		fontWeight: 600
	} }, wt("permPanel")), h(SyncBadgeView, { badge }), h("button", {
		style: {
			...BTN,
			fontSize: "11px"
		},
		"aria-expanded": listOpen,
		disabled: toolCount === 0,
		onClick: function() {
			setListOpen(!listOpen);
		}
	}, wt("toolList") + " (" + toolCount + ") " + (listOpen ? "▴" : "▾"))), loadErr !== "" ? h("div", { style: {
		fontSize: "11px",
		color: "#e6a23c",
		padding: "2px 0"
	} }, wt("permLoadFail") + ": " + loadErr + " — " + wt("permProbeFirst")) : null, treeNames.length === 0 && loadErr === "" ? h("div", { style: {
		fontSize: "11px",
		color: "var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))",
		padding: "2px 0"
	} }, wt("permProbeFirst")) : null, treeNames.length + offTree.length > 0 && listOpen ? h("div", { style: {
		maxHeight: "420px",
		overflowY: "auto",
		overflowX: "hidden",
		minWidth: 0
	} }, treeNames.map(function(n) {
		return toolRow(n, byName.get(n));
	}), offTree.map(function(n) {
		return toolRow(n, void 0);
	})) : null, h("div", { style: {
		display: "flex",
		gap: "6px",
		paddingTop: "4px",
		alignItems: "center"
	} }, h("input", {
		value: manual,
		placeholder: wt("permManualTool"),
		style: {
			...INPUT,
			width: "200px"
		},
		onChange: function(e) {
			setManual(e.target.value);
		},
		onKeyDown: function(e) {
			if (e.key === "Enter" && manual.trim() !== "") {
				setTool(manual.trim(), "review");
				setManual("");
			}
		}
	}), h("button", {
		style: BTN,
		onClick: function() {
			if (manual.trim() === "") return;
			setTool(manual.trim(), "review");
			setManual("");
		}
	}, "+")), badge.phase === "idle" && Object.keys(local).some(function(k) {
		return local[k] !== "";
	}) ? h("div", { style: {
		fontSize: "11px",
		color: "#67c23a",
		padding: "2px 0"
	} }, wt("permCommit")) : null);
}
function probeBadge(row) {
	if (!row.probe) return {
		text: wt("unprobed"),
		color: "var(--dsw-alias-label-tertiary, rgba(127,127,127,.7))"
	};
	return row.probe.ok ? {
		text: `${wt("alive")} ${row.probe.latencyMs ?? ""}ms`,
		color: "#67c23a"
	} : {
		text: `${wt("down")} ${row.probe.code ?? ""}`,
		color: "#f56c6c"
	};
}
function ConnectorCard(props) {
	const row = props.row;
	const act = props.act;
	const busy = props.busy;
	const h = React.createElement;
	const [grantText, setGrantText] = React.useState("");
	const [confirmRemove, setConfirmRemove] = React.useState(false);
	const [permOpen, setPermOpen] = React.useState(false);
	const mode = useSyncNow(row.permissionMode, function(v) {
		return act("policy", {
			id: row.id,
			permissionMode: v
		}, row.id + ":mode");
	});
	const trust = useSyncNow(row.trustReadOnlyHint === true, function(v) {
		return act("policy", {
			id: row.id,
			trustReadOnlyHint: v
		}, row.id + ":trust");
	});
	const badge = probeBadge(row);
	const grantsMap = row.toolPermissions ?? {};
	const grantKeys = Object.keys(grantsMap);
	const allowCount = grantKeys.filter(function(k) {
		return grantsMap[k] === "allow";
	}).length;
	const reviewCount = grantKeys.length - allowCount;
	const toolsOpen = props.toolsOpen === true;
	const grantsSummary = grantKeys.length === 0 ? wt("grantsNone") : wt("grantAllowShort") + " " + allowCount + " · " + wt("permReview") + " " + reviewCount;
	return h("div", { style: {
		borderBottom: "1px dashed var(--dsw-alias-border-l2, rgba(127,127,127,.2))",
		padding: "6px 0",
		minWidth: 0,
		maxWidth: "100%",
		overflow: "hidden"
	} }, h("div", { style: {
		display: "flex",
		alignItems: "center",
		gap: "8px",
		flexWrap: "wrap",
		minWidth: 0
	} }, h("span", {
		style: CONNECTOR_NAME,
		title: row.id
	}, row.id), h("span", { style: {
		...CHIP,
		fontSize: "11px"
	} }, row.transport), h("span", {
		style: {
			...MONO,
			display: "inline-block",
			minWidth: 0,
			maxWidth: "360px",
			overflow: "hidden",
			textOverflow: "ellipsis",
			whiteSpace: "nowrap"
		},
		title: row.target
	}, row.target), row.pendingConfirmation ? h("span", { style: {
		...CHIP,
		fontSize: "11px",
		color: "#e6a23c"
	} }, wt("unconfirmed")) : null, isPlainHttpTarget(row.target) ? h("span", {
		style: {
			...CHIP,
			fontSize: "11px",
			color: "#e6a23c"
		},
		title: wt("plainHttp")
	}, wt("plainHttp")) : null, h("span", { style: {
		fontSize: "11px",
		color: badge.color
	} }, badge.text)), h("div", { style: {
		display: "flex",
		alignItems: "center",
		gap: "8px",
		flexWrap: "wrap",
		padding: "3px 0"
	} }, h("select", {
		value: mode.value,
		style: INPUT,
		onChange: function(e) {
			mode.pick(e.target.value);
		}
	}, h("option", { value: "review-all" }, wt("modeReviewAll")), h("option", { value: "allowlist" }, wt("modeAllowlist")), h("option", { value: "allow-all" }, wt("modeAllowAll"))), h(SyncBadgeView, { badge: mode.badge }), h("label", { style: {
		display: "flex",
		alignItems: "center",
		gap: "4px",
		fontSize: "12px"
	} }, h("input", {
		type: "checkbox",
		checked: trust.value,
		title: wt("trust"),
		onChange: function() {
			trust.pick(!trust.value);
		}
	}), wt("trust")), h(SyncBadgeView, { badge: trust.badge }), h("button", {
		style: BTN,
		onClick: function() {
			setPermOpen(!permOpen);
		}
	}, wt("permPanel") + (permOpen ? " ▲" : " ▼")), h("button", {
		style: {
			...BTN,
			display: "inline-flex",
			alignItems: "center",
			gap: "6px"
		},
		title: grantsSummary,
		"aria-expanded": toolsOpen,
		onClick: function() {
			props.onToolsToggle?.();
		}
	}, h("span", null, wt("toolsGrants") + " (" + grantKeys.length + ")"), h("span", { style: {
		fontSize: "11px",
		color: "var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))"
	} }, grantsSummary), h("span", { "aria-hidden": true }, toolsOpen ? "▴" : "▾")), h("input", {
		value: grantText,
		placeholder: wt("grantPlaceholder"),
		style: {
			...INPUT,
			width: "160px"
		},
		onChange: function(e) {
			setGrantText(e.target.value);
		},
		onKeyDown: function(e) {
			if (e.key === "Enter" && grantText.trim() !== "") {
				act("policy", {
					id: row.id,
					grant: grantText.trim()
				}, row.id + ":grant");
				setGrantText("");
			}
		}
	})), toolsOpen ? h("div", { style: {
		border: "1px dashed var(--dsw-alias-border-l2, rgba(127,127,127,.3))",
		borderRadius: "8px",
		padding: "6px 8px",
		margin: "2px 0",
		minWidth: 0,
		maxWidth: "100%"
	} }, grantKeys.length === 0 ? h("span", { style: {
		fontSize: "12px",
		color: "var(--dsw-alias-label-tertiary, rgba(127,127,127,.7))"
	} }, wt("grantsNone")) : h("div", { style: {
		display: "flex",
		flexWrap: "wrap",
		gap: "4px",
		maxHeight: "180px",
		overflowY: "auto",
		overflowX: "hidden",
		minWidth: 0
	} }, grantKeys.map(function(tool) {
		const isAllow = grantsMap[tool] === "allow";
		return h("span", {
			key: tool,
			style: {
				...CHIP,
				marginRight: 0,
				cursor: "pointer",
				fontSize: "11px",
				color: isAllow ? "inherit" : "#e6a23c",
				maxWidth: "200px",
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap"
			},
			title: wt("grants") + ": " + (isAllow ? wt("permAllow") : wt("permReview")) + " — " + tool,
			onClick: function() {
				act("policy", {
					id: row.id,
					revoke: tool
				}, row.id + ":revoke:" + tool);
			}
		}, tool + (isAllow ? " ×" : " ⧗ ×"));
	}))) : null, h("div", { style: {
		display: "flex",
		gap: "6px",
		padding: "3px 0"
	} }, h("button", {
		style: BTN,
		onClick: function() {
			act("probe", { id: row.id }, row.id + ":probe");
		}
	}, wt("probe") + (busy === row.id + ":probe" ? wt("working") : "")), row.pendingConfirmation ? h("button", {
		style: BTN,
		onClick: function() {
			act("confirm", { id: row.id }, row.id + ":confirm");
		}
	}, wt("confirm")) : null, h("button", {
		style: BTN,
		onClick: function() {
			act(row.enabled ? "disable" : "enable", { id: row.id }, row.id + ":toggle");
		}
	}, row.enabled ? wt("disable") : wt("enable")), h("button", {
		style: {
			...BTN,
			color: confirmRemove ? "#f56c6c" : "inherit",
			borderColor: confirmRemove ? "#f56c6c" : void 0
		},
		onClick: function() {
			if (!confirmRemove) {
				setConfirmRemove(true);
				setTimeout(function() {
					setConfirmRemove(false);
				}, 5e3);
				return;
			}
			setConfirmRemove(false);
			act("remove", { id: row.id }, row.id + ":remove");
		}
	}, confirmRemove ? wt("removeConfirm") : wt("removeBtn"))), permOpen ? h(PermissionPanel, {
		key: row.id + ":perm",
		row,
		act,
		busy
	}) : null);
}
function SettingsCard(props) {
	const h = React.createElement;
	const scope = typeof props.scope === "function" ? props.scope() : props.scope;
	const [, rerender] = React.useState(0);
	React.useEffect(function() {
		if (scope && typeof scope.getSnapshot === "function") return;
		const timer = setInterval(function() {
			rerender(function(n) {
				return n + 1;
			});
		}, 500);
		return function() {
			clearInterval(timer);
		};
	}, []);
	const scopeReady = Boolean(scope) && typeof scope.getSnapshot === "function";
	const [modeEcho, setModeEcho] = React.useState(null);
	const [modeBadge, setModeBadge] = React.useState({
		phase: "idle",
		attempt: 0,
		error: ""
	});
	const snapshot = React.useSyncExternalStore(function(listener) {
		return scopeReady ? scope.subscribe(listener) : function() {};
	}, function() {
		return scopeReady ? scope.getSnapshot() : null;
	});
	const echoScope = React.useMemo(function() {
		return Object.assign({}, scope, { set: function(key, v) {
			if (key !== "defaultPermissionMode") return Promise.resolve(scope.set(key, v));
			setModeEcho({ value: v });
			let attempt = 0;
			const tryOnce = function() {
				attempt += 1;
				setModeBadge({
					phase: attempt > 1 ? "retry" : "pending",
					attempt,
					error: ""
				});
				Promise.resolve(scope.set(key, v)).then(function() {
					setModeEcho(null);
					setModeBadge({
						phase: "idle",
						attempt: 0,
						error: ""
					});
				}).catch(function(e) {
					if (attempt < RETRY_DELAYS_MS.length) setTimeout(tryOnce, RETRY_DELAYS_MS[attempt - 1]);
					else {
						setModeEcho(null);
						setModeBadge({
							phase: "failed",
							attempt,
							error: e.message
						});
						console.warn("[dsh-mcp-registry] defaultPermissionMode sync failed:", e.message);
					}
				});
			};
			tryOnce();
			return Promise.resolve();
		} });
	}, [scope]);
	if (!scopeReady) return h("div", { style: {
		padding: "8px 0",
		fontSize: "12px",
		color: "var(--dsh-alias-label-tertiary, rgba(127,127,127,.8))"
	} }, wt("cfgUnavailable"));
	const value = snapshot && snapshot.value || {};
	const writable = Boolean(snapshot) && snapshot.writable === true;
	const effectiveValue = modeEcho ? {
		...value,
		defaultPermissionMode: modeEcho.value
	} : value;
	return h("div", { style: {
		display: "grid",
		gap: "8px",
		minWidth: 0,
		maxWidth: "100%",
		overflow: "hidden"
	} }, FIELD_GROUPS.map(function(group) {
		return h(GroupBlock, {
			key: group.gk,
			group,
			value: effectiveValue,
			writable,
			scope: echoScope
		});
	}), modeBadge.phase !== "idle" ? h(SyncBadgeView, { badge: modeBadge }) : null, h(ConnectorManager, { key: "connectors" }), h("span", {
		key: "star-row",
		ref: (node) => {
			if (node && !node.firstChild) node.appendChild(mountStarRow());
		}
	}));
}
function apply(ctx) {
	if (!ctx.slots || typeof ctx.slots.inject !== "function") return;
	armConfigForms(ctx);
	ctx.slots.inject("dsh-family.tab", function() {
		return ctx.slots.register({
			name: "dsh-family.tab",
			id: ID,
			order: 40,
			label: function() {
				return wt("famTitle");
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
				hosted = (typeof ctx.slots.entries === "function" ? ctx.slots.entries("settings.section") : []).some(function(e) {
					return e?.options?.id === FAMILY_SECTION_ID;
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
						return wt("familyTitle");
					},
					inject: function() {
						return {
							hooks: { tabs: familyTabsHooks },
							ownId: ID,
							ownLabel: wt("famTitle"),
							renderOwn: function() {
								return React.createElement(SettingsCard, { scope: configScopeLive(ctx) });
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
/** 家族子席位 key（与 thinking-levels 的声明严格一致）。 */
const FAMILY_CHILD_KEY = "dsh-family.tab";
/** 接管宽限期（由分级派生）：排在所有高权重候选之后。 */
const FAMILY_HOST_GRACE_MS = 7400;
/** 家族 tab 账本投影（照 dsh-session-steward 的 makeFamilyTabsHooks）。 */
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
* 家族节接管组件：纯通用渲染 —— 把 `dsh-family.tab` 账本里的每张贡献卡
* （含本插件自己的）按 order 依次 renderSlot。照 dsh-session-steward 的
* StewardFamilySection；renderSlot 由宿主设置壳经 section inject 传入。
*/
function FamilySection(props) {
	const h = React.createElement;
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
		const tabBar = h("div", {
			role: "tablist",
			style: {
				display: "flex",
				flexWrap: "wrap",
				gap: "4px"
			}
		}, rows.map(function(c) {
			const active = c.id === effective;
			return h("button", {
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
		const panel = effective === ownId && renderOwn ? h("div", {}, renderOwn()) : renderSlot && effective !== "" ? h("div", {}, renderSlot("dsh-family.tab", {}, {
			only: effective,
			fallback: null
		})) : null;
		return h("div", { style: {
			display: "grid",
			gap: "10px"
		} }, rows.length > 0 ? tabBar : null, panel);
	} catch (e) {
		return h("div", { style: {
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