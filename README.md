# dsh-mcp-registry

<p align="center" dir="auto">
  <a href="https://dshfind.com/zh/plugins/drscrewdriver/dsh-mcp-registry?ref=badge" rel="nofollow"><img src="https://raw.githubusercontent.com/drscrewdriver/dsh-mcp-registry/HEAD/assets/dshfind-card.svg" alt="dshfind - dsh-mcp-registry" data-canonical-src="https://dshfind.com/api/badge/drscrewdriver/dsh-mcp-registry" style="max-width: 100%;"></a>
</p>

DSH 插件：**MCP 连接器受治理注册表**。借鉴 [dsh-mcp-connector](https://github.com/duhu2000/dsh-mcp-connector)、[dsh-mcp-panel](https://github.com/PerryLink/dsh-mcp-panel) 的职责边界设计，吸收 openhanako `core/mcp` 的授权模型与已知 bug 教训。

语言：[中文](./README.md) · [Português](./README.pt.md) · [English](./README.en.md)

## 它做什么

- **注册表**：登记 stdio / streamable-http MCP 连接器，持久化在 `~/.dsh/mcp-registry/registry.json`（原子写 + 写后回读 + 滚动快照 ≤20）。
- **连接器市场**：连接器页签分「市场 | 已连接」；内置 7 条可离线使用的 MCP 预设（Filesystem / Memory / Sequential Thinking / Playwright 走 npx，Context7 / DeepWiki / Health Vietnam 走 streamable-http），支持搜索、分类胶囊、推荐区、分组卡片与详情抽屉；可选 volatile `catalogUrl` 远程目录（4s 超时、512KB 上限、ETag 缓存，失败回退内置并带可重试错误）。连接经现有 `add` → `probe` 落地；已连接条目按钮变「配置」。 条目文案可选带 `i18n`（按 locale 分桶的 `name/summary/description/tags`），7 条内置条目均内置中文文案；卡片与详情随界面语言切换所选语言，缺译字段逐项回退英文原文，中文界面下未翻译条目显示「原文」标记；远程条目与旧缓存缺 `i18n` 时行为不变。
- **四级 fail-closed 授权**：全局开关 → 连接器 `permissionMode`（缺省 review-all）→ 工具级 grant → 服务器活声明证据（仅内存，重启即失效）。`destructiveHint` 是硬否决：已知危险压过任何授权。
- **诚实桥接**：agent 用 `mcp_bridge_call` 调 MCP 工具；review 判定返回结构化 `needs_review`（含 grant 指引），**不执行、不伪装**。
- **fail-loud 导入**：`mcpServers` JSON 里 `args` 是字符串、`command` 带空格无 args、`__proto__` 键 → 一律带 id 报错拒绝（openhanako 静默丢 args bug 的反向验收）；导入落地默认 disabled + 待人工确认。
- **全边界脱敏**：agent 只读工具/命令/导出/HTTP 状态一律投影（origin / 命令基名），token 与 env 明文值不出注册表。
- **原生工具懒加载（可选）**：`lazyNativeTools` 开启后，在 `system-prompt/assemble` 瀑布层把非核心原生工具（shell/文件/搜索等）的完整 schema 折叠出常驻 prompt，只留 `tool_discover`（紧凑目录）+ `tool_activate`（按需展开）两个常量元工具——让**无法做 mid-conversation 工具变更的第三方 LM 连接器**也吃到近恒定的工具 token。工具仍在 `ctx.tools`（执行/TUI/restrict 不受影响），变的只是 prompt 载荷；MCP 工具（`mcp__*`）不由它折叠（走 bridge）。激活按 agent 作用域隔离、纯内存、重启回冷。缺省关；`lazyKeepAlways` 缺省为空（开启即隐藏全部非注册表原生工具，可按需列入核心集）。另会注入一段发现引导 system prompt（常驻告知 MCP bridge 链路，懒加载开启时追加 `tool_discover`/`tool_activate`）——因为 MCP 工具从不逐个声明，没这段叙述模型无从得知有 MCP 可试。
- **懒加载两档（`lazyEagerIndex`，缺省 true）**：仅影响原生工具的披露形态。开（Mode B，skill-catalog 式）：引导段直接摊开隐藏原生工具的 `名字 (一行摘要)` 名单，模型免 `tool_discover` 直接 `tool_activate`，常驻成本 O(n·一行)；关（Mode A）：名单不预摊，模型先 `tool_discover` 再 `tool_activate`，常驻 O(1)。两档工具 schema 都仍被折叠隐藏，**都要 `tool_activate` 才变成可调用**。名单数据源每次组装从 `ctx.tools.schemas(agent)` 实读（无首轮空窗），宿主无 `schemas` 时降级回退折叠缓存。

## 快速上手

```
mcp-reg import D:\configs\mcp.json     # 导入（全部 disabled + UNCONFIRMED）
mcp-reg list                           # 查看注册表
mcp-reg probe <id>                     # 一次 MCP initialize 握手
mcp-reg confirm <id>                   # 确认并启用
mcp-reg mode <id> allowlist            # 允许策略化放行
mcp-reg grant <id> <tool>              # 显式放行某工具（agent 可调）
mcp-reg call <id> <tool> '{"k":"v"}'   # 人工调用（即视同批准）
```

agent 侧：`mcp_registry_status` → `mcp_bridge_list_tools` → `mcp_bridge_call`。

懒加载（开启 `lazyNativeTools` 后）：agent 侧 `tool_discover` 查看被折叠的非核心原生工具 → `tool_activate` 按名展开，下一轮该工具以完整 schema 回到 prompt。缺省 `lazyKeepAlways` 为空，连 bash/read 也需先 discover+activate；想免这一回合就在配置里列入核心工具名。模型由一段常驻的发现引导 system prompt 告知“MCP 走 bridge、隐藏原生工具走 discover/activate”。

## 局域网明文 HTTP（plainHttpAllowlist）

连接器 URL 的默认规则是 **https 任意主机放行、明文 http 仅限回环**（`localhost` / `127.x` / `::1`）。这条限制
本意是防止 MCP 连接器的 `authToken` / `headers` 走明文链路被同网段嗅探——它照抄了 dsh-mcp-connector 的默认，
作为默认值合理，作为硬墙过头：一台不对外提供服务的局域网个人机器不该为此去维护域名和证书。

新增 volatile 设置 **`plainHttpAllowlist`**（缺省 `[]` = 完全维持上述旧行为）把「拒绝」变成「按需授予」：

- **三种写法**：精确主机（`192.168.1.23` / `nas.lan`，大小写与根尾点不敏感）、IPv4 CIDR（`192.168.1.0/24`，
  前缀不得宽于 `/8`）、单标签通配（`*.lan` 放行 `nas.lan`，但不放行裸 `lan` 或 `evillian`）。
- **硬地板不可覆盖**：链路本地 `169.254.0.0/16`（含云元数据地址 `169.254.169.254`）与 `0.0.0.0` **任何白名单条目都放行不了**，
  落代码层。非法条目（越界八位组、`/33`、`*.`、宽于 `/8` 的段）带原因报错，绝不静默丢弃。
- **两处执行点**：写入时（`mcp-reg add`/import 早报错，文案点名要授予的主机）**且**运行期建会话时（`bridge.ts`）强制。
- **为何两出执行点**：`store.load()` 从 `registry.json` 直接取连接器数组不重新校验，所以**手写/改过的注册表文件会绕过
  写入校验**——真边界在运行期：一条未授予的非回环明文 http 记录在 probe/list/call 时会被 `http-plain-not-allowed` 拒绝，
  且**不发出任何网络请求**。因此“改了 registry.json 就能绕过”不成立。
- **可见性**：命中放行的非回环明文连接器在列表行显示琥珀徽标「明文 HTTP（白名单放行）」；回环/https/stdio 不显示。
  收紧白名单不会主动断开**已建立**的会话（下次建会话才生效）；需立即切断则重启插件。

> 本闸门只约束本仓自己的桥接路径。若装机侧改用手动的官方 `dsh-mcp-connector` 作后端，那条链路的明文限制由其自身策略决定，不在本仓管辖内。

## 侧栏面板（六页签）

安装后侧栏出现「MCP 注册表」行，点开是一整页（0.3.65 起）：

```
┌ MCP 面板 ───────────────────────────── 关闭 ┐
│ ◇ 总览  ⇄ 连接器  ⌕ 工具  ⚖ 策略  ⚕ 诊断  ⚙ 设置 │
├─────────────────────────────────────────────┤
│ 总览    计数 + 最近失败（阶段/稳定码）             │
│ 连接器  市场|已连接 分段 / 搜索 / 分类胶囊 / 推荐 / 分组卡片 / 抽屉 │
│ 工具    跨连接缓存检索（只读缓存，未知裁决按待审）    │
│ 策略    工具 > 服务器 > 连接 > 默认 四层裁决 + 预览提交 │
│ 诊断    阶段（探活/握手/ready）+ 稳定码 + 建议 + 最近成功 │
│ 设置    与 host configForms 对拍的字段卡（同步失败可见） │
└─────────────────────────────────────────────┘
```

- 页签计数就是当下快照（连接数 / 工具数 / 失败数），没有数据时先说「还没有」，不摆假徽标。
- 刷新失败保留上一份好行并标注过期；注册表文件损坏保留原因（fail-closed），不让空表冒充「没有连接」。
- 删除连接器需要两次点击（第一次仅上膛）；探活一律走真实 initialize 握手，未知错误码落 `unknown` 而不是「看起来还行」。
- 截图随 0.3.65 双发后的 profile 装机肉眼核验补上（本次只新增结构化版面说明）。
 - 截图随 0.3.65 双发后的 profile 装机肉眼核验补上；visual-v2 六张（亮/暗 × 市场/列表/详情）位于 `docs/screenshots/visual-v2/`。
## 工程

```
npm run typecheck   # strict TS，0 错误
npm run test        # vitest，603 用例（含市场目录/远程缓存/内容多语言/皮肤/视图/接线与 BDD、Changelog 校验）
npm run build       # tsdown → lib/index.js（dsh-tools external）
```

- 目标宿主：DSH 0.2.0 线与 0.2.1-rc.1/rc.2/rc.3（`latest` = 0.3.93）；DSH 0.1.7 线用 `dsh-mcp-registry@dsh-0.1.7`（= 0.3.3）。
  **0.1.6 及以下不再支持也不再测**（作者决定，2026-10-13）：`engines.dsh`（顶层与 `dsh.engines.dsh` 两处）
  声明为有界区间 `>=0.1.7-rc.1 <0.3.0-0`（下限 = 0.1.7-rc.1，上限不含 0.3 线；0.1.6 及以下被拒），
  `peerDependencies` 仍逐 rc 枚举（npm 解析不默认带 `includePrerelease`），两者形状不同是故意的；
  老线安装会被宿主按 `engines.dsh` 拒装——这是有意的，不是回归。历史 tag（`dsh-0.1.1` / `dsh-0.1.2` /
  `dsh-0.1.5`）仍指旧版，仅供取用，不再验证。
- 安装：profile patch 加一行 `- insert: [{id: dsh-mcp-registry, name: "dsh-mcp-registry"}]`（或直接用本仓库 `cordis.patch.yml`）。
- 插件 inject `['tools','commands']`：宿主提供 commands 服务即全功能（web/tui/headless 模板均提供）；`webServer` 缺席只影响状态路由，tools 不受影响。

## 版本 ↔ DSH 宿主线

版本号按 DSH 宿主发布线预留进度；**`latest` = 0.3.95**（`rc` = 0.3.95-rc.1）。下表停在 0.3.7，`0.3.8`…`0.3.95` 是逐切片发布的面板与市场线（0.3.89–0.3.92 为连接器市场四片，0.3.93 修复市场卡片操作按钮缺少共享原语样式的问题，0.3.94 修复市场面板滚动被宿主裁切的问题，0.3.95 落地连接器市场内容多语言：目录 `i18n` 数据层、`catalogText` 逐字段回退与 6 条内置条目的中文文案），逐条记录见 [CHANGELOG](./CHANGELOG.md)：

| npm 版本 | dist-tag | 目标 DSH 宿主 | 状态 |
|---|---|---|---|
| 0.1.1 / 0.1.2 / 0.1.5 | `dsh-0.1.1` 等 | 0.1.1 ~ 0.1.6 各线 | 预留占位（deprecated，不测） |
| 0.1.7 | — | `>=0.1.7-rc.1 <0.1.8-0` | 旧宿主线（peer 仅容 dsh-tools 0.1.7） |
| 0.2.0 | — | `>=0.2.0-0` | 已弃用：peer 未放行 dsh-tools 0.2.x，被 0.2.0 宿主拒装 |
| 0.2.1 | — | `>=0.2.0-0` | 已弃用：未声明 commands inject，0.2.0 宿主挂载报错 |
| 0.2.2 | — | `>=0.2.0-0` | 曾为 latest；已由 0.3.x 接替 |
| 0.3.3 | `dsh-0.1.7` | `>=0.1.7-rc.1 <0.1.8-0 \|\| >=0.2.0-rc.1 <0.3.0-0` | 0.1.7 线定版 |
| 0.3.4 / 0.3.5 | `dsh-0.2.0`（= `latest`） | 同上 | 0.2.0 线（MCP 注册表面与连接器管理修复） |
| **0.3.6** | `dsh-0.2.0`（= `latest`） | `0.1.7-rc.1 \|\| 0.1.7-rc.2 \|\| 0.2.0-rc.1 \|\| 0.2.0-rc.2 \|\| 0.2.1-rc.1`（TRIM5 精确枚举） | 0.2.1-rc.1 适配线（五写点同串收窄） |
| 0.3.7 | `dsh-0.2.1-rc.2` | `0.1.7-rc.1 \|\| 0.1.7-rc.2 \|\| 0.2.0-rc.1 \|\| 0.2.0-rc.2 \|\| 0.2.1-rc.1 \|\| 0.2.1-rc.2`（TRIM6 精确枚举） | 0.2.1-rc.2 线 |
| **0.3.8 – 0.3.95** | `latest` + `rc` | `>=0.1.7-rc.1 <0.4.0-0` | **当前主推线**：一源文件 = 一镜像 = 一版本，面板由 `shell`/`views/*` 等切片装配，0.3.89–0.3.92 落地连接器市场（目录/远程缓存/皮肤/视图与接线），0.3.93 注入共享原语样式修复市场卡片按钮，0.3.94 让挂载层填满宿主高度、恢复 `.mcr_scroll` 内部滚动；0.3.95 落地连接器市场内容多语言（`i18n` 数据层、`catalogText` 分字段回退与内置中文文案） |

## 设计边界（与 dsh-mcp-connector 同一条线）

本插件只管**目录、治理、健康、诊断**；MCP 会话与工具执行由内置的薄客户端按需完成，不做常驻 bridge、不做每工具模型工具注册。授权规则只活在 `src/authz.ts` 一个文件里——所有表面路由同一个判定缝。

详见 [HANDOVER.md](./HANDOVER.md)（结构、坑位清单、已知边界）与 [CHANGELOG.md](./CHANGELOG.md)。

## License

MIT

## TUI 终端面（dsh-tui）

dsh-tui 不加载插件的 client 半边（面板/卡片/设置页），也调不到插件自有 RPC；工具调用只显示一行摘要。人可读、人可操作的面只剩宿主斜杠命令。输出约定：单行 ≤100 字符、总行 ≤40、无 ANSI、两空格对齐；写操作默认 dry、加 `--yes` 才执行；`--json` 输出单行 JSON。

| 命令 | 作用 |
|---|---|
| `/mcp-reg list|probe|import|export|grant` | 既有命令：连接器注册表与授权 |

命令由插件自己在宿主侧注册（`ctx.inject(['commands'], …)`）：命令服务缺席的老宿主线上不激活、不报错。

## 视觉留档（真宿主截图）

以下四张取自 farm 真宿主（DSH `0.3.0-rc.2`）安装 `dsh-mcp-registry@0.3.73` 后的实际渲染，不是设计稿：
 
 visual-v2 六张（亮/暗 × 市场/列表/详情）位于 `docs/screenshots/visual-v2/`：`market-light.png`、`market-dark.png`、`list-light.png`、`list-dark.png`、`detail-light.png`、`detail-dark.png`。

| 场景 | 取法 | 文件 |
| --- | --- | --- |
| 宽 · 亮 | 宿主默认视口（1920×1080），浅色令牌 | `docs/screenshots/panel-wide-light.png` |
| 宽 · 暗 | 同上 + 宿主暗色令牌（`body[data-ds-dark-theme]`） | `docs/screenshots/panel-wide-dark.png` |
| 窄 · 亮 | 面板容器收窄到 430px，触发面板自身的 `@container (max-width:640px)` 布局 | `docs/screenshots/panel-narrow-light.png` |
| 窄 · 暗 | 同上 + 暗色令牌 | `docs/screenshots/panel-narrow-dark.png` |

![宽 · 亮](./docs/screenshots/panel-wide-light.png)
![宽 · 暗](./docs/screenshots/panel-wide-dark.png)
![窄 · 亮](./docs/screenshots/panel-narrow-light.png)
![窄 · 暗](./docs/screenshots/panel-narrow-dark.png)