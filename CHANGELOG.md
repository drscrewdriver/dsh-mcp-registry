## 0.4.1 (2027-01-02)

- **插件数据跟随 `DSH_HOME`**：`src/config.ts` 新增 `resolveOpsDshHome()` / `registryRootDir()` / `catalogCachePath()`；`src/index.ts` 的注册表根与 `src/market/catalog-remote.ts` 的目录缓存默认路径改用它。`DSH_HOME` 去空白后非空优先，空白/缺省回退 `~/.dsh`；新增 `tests/dsh-home.test.ts` 覆盖两种情形。
- **`dsh.dataDirs` 升级 v3**：区域改为 `mcp-registry-data`（`root: "dshHome"`、`path: "mcp-registry"`、`role: "config"`，带凭据/日志类 `exclude`）；validator `--strict` 0 error / 0 warning。
- BDD 镜像随 `src/config.ts`、`src/index.ts`、`src/market/catalog-remote.ts` 重新生成。

## 0.4.0 (2027-01-02)

- **`dsh.dataDirs` 协议 v2 声明**：`package.json` 的 `dsh` 字段新增 `dsh-mcp-registry-data`（`root: "osHome"`、`path: ".dsh/mcp-registry"`、`role: "config"`），声明注册表与目录缓存（该插件路径目前硬编码 `homedir()/.dsh`，不跟随 `DSH_HOME`，故用 osHome）。仅静态元数据，不新增运行时依赖。
- 验证：`dsh-data-dirs validate` ok（v2，1 area，0 error / 0 warning）；typecheck / lint / test / build 全绿。

## 0.3.101 (2026-12-29)

**修复 0.3.100 的 `dsh-plugin.json` 版本未同步。**

- `dsh-plugin.json` 的 version 从 0.3.99 同步为 0.3.101，与 `package.json` 对齐（release workflow 的版本对齐闸要求）；0.3.100 因该文件滞留在 0.3.99，CI 版本对齐失败。
- 无业务代码改动；`engines.dsh` 与 peer 仍为 `<0.5.0-0`（0.3.100 已抬）。

## 0.3.100 (2026-12-29)

**0.4.0-rc.1 认证闸声明面更新（`<0.5.0-0`）。**

- `package.json` 的 `dsh.engines.dsh`、`engines.dsh` 与 3 个 `@deepseek-ai/dsh-*` peer 上界从 `<0.4.0-0` 抬到 `<0.5.0-0`；无业务代码改动。
- 0.3.99 已占 `next` 通道（含家族设置卡业务提交）；本版为稳定声明面更新并推进 `latest`。

## 0.3.99 (2026-12-20)

**家族设置卡不再「寒酸」：自带样式表 + 卡片结构 + 星标快车道行。**

- 原因：设置卡挂在 `dsh-family.tab` / `plugins.bundle.config`，这两个席位都在主面板之外，而唯一的样式注入 `attachTheme()` 只在 `createPanel()` 里跑；于是卡片用 `.mcr_*` 类渲染却一条规则都没有，退化成裸列表。即使面板曾被打开，老视图也只是扁平的 title/sub/chip 堆叠，不像 session-guard / thinking-levels 的卡片。
- `src/client/views/settings.ts`：新增自包含卡片皮肤 `SettingsCardView` / `SCARD` / `SETTINGS_CARD_CSS` / `injectSettingsCardCss()` —— 卡片头（插件名 + 一句话说明 + 折叠箭头）、分组行（标题 + 说明 + 控件）、bool 用 pill switch、select 用原生下拉、num/list 用对齐输入框、高级项折叠、星标槽位；全部颜色走 `--dsw-alias-*`，深浅主题自适应。面板自己的 `Settings()` 不变，两者共用 `SETTINGS_GROUPS` / `readSettings` / `coerce`。
- `src/client/index.ts`：`SettingsCard` 改渲染 `SettingsCardView`，在卡片文档上注入自带样式，并挂载与家族其他插件一致的 `mountStarRow`；整卡折叠状态与高级项折叠相互独立。
- `src/client/i18n.ts`：新增 `cardDesc` 卡片副标题。
- 回归测试：`tests/views-settings.test.ts` 新增 6 条断言（卡片结构 / 折叠 / 不可读提示 / 样式表 token / 注入幂等 / 入口接线），任一项被还原即失败；全量 61 文件 621 测试通过，typecheck / lint / build / BDD 门禁全绿。
- 版本阶梯：`scripts/bdd-ladder.json` 登记 0.3.96–0.3.98 为 ladder 外发布（`skippedVersions`），补 `scope-face.ts` 切片；`check-bdd-anchors.mjs` 支持 skip 判定。

## 0.3.98 (2026-12-20)

**修复设置卡在正常宿主上误报「配置字段此宿主线不可读」。**

- 新增 `src/client/scope-face.ts`：`resolveScope` 同时接受 `configForms` 句柄**与**取句柄的函数（宿主的 `bindInjectSources` 原样展开 `inject()` 面，函数成员不会被调用），未就绪时按 0.2.13 契约每 500ms 重渲染；`scopeReadiness` 把「无句柄 / 命名空间未服务 / 快照 loading」三态分开判定。
- `src/client/index.ts`：`SettingsCard` 改为经 `resolveScope` 读 `props.scope`，不再假设它已是句柄；`renderOwn` 改传 getter（`configForms` 可能在 slot 工厂执行后才就绪）。
- 回归来源：0.3.9x 重构把 `SettingsCard` 改成只吃句柄值，而 family tab / plugins 卡一直传 getter —— `getSnapshot` 查在函数本身，`ready` 恒为 false，于是有 `configForms` 的宿主也一直显示该提示。

## 0.3.97 (2026-12-20)

**修复 family 设置节 own tab 标题误用共享节名「起子插件设置」。**

- `src/client/index.ts`：own family tab 的 `ownLabel` 从共享节 title（`t("familyTitle")` =「起子插件设置」）改为插件自身标签页标题（`t("famTitle")` =「MCP 注册表」），消除 tab 重复共享节名的误标。

## 0.3.96 (2026-12-18)

**bundle 列表磁贴图标转正：新增 icon.svg，package.json 声明 `icon` 字段。**

- 新增 `icon.svg`（固定色，经宿主 `<img>` 渲染为 bundle 列表磁贴）。
- `package.json`：新增 `"icon": "icon.svg"`，`files[]` 收录 `icon.svg`。

## 0.3.96-rc.1 (2026-12-18)

- 预发布：bundle 列表磁贴图标转正（新增 icon.svg + package.json `icon` 字段 + files 收录）；正式版为同构建双发。

## 0.3.95-rc.1 (2026-12-18)

- 预发布：BDD 镜像 `bdd/market/catalog-text.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.95 (2026-12-18)

**市场内容多语言：目录 i18n 数据层 + 市场卡片/详情随界面语言切换；0.3.94 的滚动修复随本切片重发包。**

- `src/market/catalog-text.ts`（本切片源文件）：新增 `catalogText(entry, lang)` —— 按 locale 取条目文案（精确 tag → 基语言 → 同基区域回退），缺字段逐项回退顶层英文；返回 `localized` 标记至少一个字段命中；`tags` 返回副本，调用方不改写目录。
- `src/market/catalog.ts`：新增 `CatalogText` 与 `CatalogEntry.i18n?`；`validateCatalog` 以 `^[a-z]{2}(-[A-Z]{2})?$` 校验 locale key，name 80 / summary 320 / description 4000 / tags ≤64 项×≤64 字的逐字段上限——非法字段丢弃而条目保留；6 条内置条目全部补 `i18n.zh`（名称/摘要/描述/标签）；远程目录与旧缓存条目缺 `i18n` 时行为不变，`mergeCatalog` 保留远程覆盖的 `i18n`。
- `src/client/i18n.ts`：`Lang` 放宽为 `string`；`setLang('ja-JP')` 等未知但合法的 tag 保留给内容层，`t()`/DICT 仍为 zh/en 且未知语言读英文；`zh-*`/`en-*` 仍归并为 zh/en。
- `src/client/views/market.ts` + `src/client/panel.ts`：市场卡片（名称/摘要/首字母/aria-label/title）、详情抽屉（描述/标签）与抽屉标题改走 `catalogText`；zh 界面下缺少译文且 `localized=false` 的条目显示「原文」badge（DICT 增 `mktOriginal`）。搜索仍按目录原文匹配。
- 测试：新增 `tests/catalog-text.test.ts`（15：整命中/部分/全缺/tags 回退/地区/ja、校验器字段级丢弃、内置 zh 全覆盖、合并保留）与 `tests/views-market-i18n.test.ts`（5：zh/en 渲染、详情、原文 badge、ja-JP 第三语言），`tests/i18n.test.ts`、`tests/views-market.test.ts`（固定英文）增断言；`npm test` 60 files / 603 tests passed，typecheck/build 绿，行数门禁绿。
- 滚轮：0.3.94 已验证的 `.mcr_mount>div` 匿名包装层高度链修复随本切片重新构建发布；webfarm 真浏览器验收证据见 `.agents/plans/mcp-scroll-and-market-i18n/findings.md`。
- B 切片：BDD 镜像 `bdd/market/catalog-text.feature` 对应 `src/market/catalog-text.ts`。

## 0.3.94-rc.1 (2026-12-18)

- 预发布：BDD 镜像 `bdd/client/mount-sheet.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.94 (2026-12-18)

**市场滚动修复：面板挂载层填满宿主高度，`.mcr_scroll` 恢复为唯一 body 滚动区。**

- `src/client/mount-sheet.ts`（本切片源文件）：新增 `.mcr_mount`（`display:flex;flex-direction:column;flex:1 1 0%;min-width:0;min-height:0;height:100%;width:100%`）与改造后的 `.mcr_root`（`flex:1 1 auto;height:auto;max-height:100%;overflow:hidden`）；`src/client/theme.ts` 把这两条规则拼进面板 SHEET 首部，`.mcr_scroll` 仍是唯一 body 滚动区。
- 修复「连接器 → 市场」内容按内容高度解析（mount 仅约 235px）导致 `.mcr_scroll` 的 clientHeight 等于 scrollHeight、永不产生内部溢出、超出部分被宿主 `overflow:hidden` 裁掉的缺陷。headless Chromium 实测：mount 1080px = 宿主 1080px，`.mcr_scroll` clientH 1056 / scrollH 3524，滚动后 scrollTop>0 且底部分类可见。
- B 切片：BDD 镜像 `bdd/client/mount-sheet.feature` 对应 `src/client/mount-sheet.ts`。

## 0.3.93-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/primitive-inject.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.93 (2026-12-17)

**按钮样式修复：市场卡片操作按钮恢复共享原语样式（装载时注入、销毁时释放）。**

- `src/client/visual/primitive-inject.ts`：`PRIMITIVES_STYLE_ID`、`injectPrimitivesStyles`（按文档 WeakMap 去重、引用计数、幂等释放）；面板装载时注入 `primitivesCss()`，销毁时释放。
- 修复连接器市场卡片按钮缺少 `mcr_v2_btn*` 规则而呈浏览器默认样式的问题；断言见 `tests/visual-primitives.test.ts` 与 `tests/panel.test.ts`。
- B 切片：BDD 镜像 `bdd/client/visual/primitive-inject.feature` 对应 `src/client/visual/primitive-inject.ts`。

## 0.3.92-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/views/market.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.91-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/skin-market.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.90-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/market/catalog-remote.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.89-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/market/catalog.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.92 (2026-12-17)

**MCP 连接器市场接线：连接器页签分段 市场|已连接、详情抽屉、连接动作 add→probe。**

- `src/client/views/market.ts`：`MarketView`（分段、搜索、分类胶囊计数、推荐区、按分类分组+查看全部、卡片网格、骨架/错误/空态）、`MarketDetail`（bearer token 输入与连接/配置按钮）、`marketGroups` 纯函数。
- 接线：`src/client/panel.ts` 市场状态与连接/配置动作，`src/surface/http.ts` 的 `catalog` / `catalog-refresh` 路由，`src/config.ts` 的 `catalogUrl`（默认空），`src/client/i18n.ts` zh/en 词条。
- 测试：`tests/views-market.test.ts`（18 例）、`tests/panel.test.ts`（+3 集成）、`tests/surface-http.test.ts`（+3 路由/配置）。
- B 切片：BDD 镜像 `bdd/client/views/market.feature` 对应 `src/client/views/market.ts`。

## 0.3.91 (2026-12-17)

**MCP 连接器市场 v2 皮肤：3/2/1 栅格、featured 描边、胶囊、焦点环与减少动效全停。**

- `src/client/visual/skin-market.ts`：`SKIN_MARKET` 类名组、`marketSkinCss()`（容器查询 + `@supports not` 回退、hover e1、`:focus-visible`）、`injectMarketStyles` refcount。
- 测试：`tests/visual-skin-market.test.ts`（8 例，含无裸色与样式注入 refcount）。
- B 切片：BDD 镜像 `bdd/client/visual/skin-market.feature` 对应 `src/client/visual/skin-market.ts`。

## 0.3.90 (2026-12-17)

**远程连接器目录：有界抓取、ETag/304 缓存与失败回退内置目录。**

- `src/market/catalog-remote.ts`：`fetchRemoteCatalog`（全局 fetch + AbortController 超时 + 流式 512KB 上限 + JSON 校验）、`resolveCatalog`（`~/.dsh/mcp-registry/catalog-cache.json` 缓存、304 复用、远程同 id 覆盖、失败回退内置并带 error）。
- 测试：`tests/market-catalog-remote.test.ts`（10 例：超时、超大小、304、坏 JSON、网络失败、回退）。
- B 切片：BDD 镜像 `bdd/market/catalog-remote.feature` 对应 `src/market/catalog-remote.ts`。

## 0.3.89 (2026-12-17)

**内置 MCP 连接器目录（6 条）与纯函数数据层。**

- `src/market/catalog.ts`：`CatalogEntry`、`BUNDLED_CATALOG`（Filesystem/Memory/Sequential Thinking/Playwright 走 npx；Context7/DeepWiki 走 streamable-http；auth 仅 none|bearer）、`validateCatalog`（丢弃坏条目并回报 dropped）、`mergeCatalog`、`categoryCounts`、`listCatalog`、`entryToConnector`、`isConnectable`。
- 包名用 `npm view` 核对（server-filesystem 2.4.3 / server-memory 2.2.3 / server-sequential-thinking 2.2.1 / @playwright/mcp 0.0.87 / @upstash/context7-mcp 4.9.13）；Context7 与 DeepWiki 远程 initialize 实测 HTTP 200。
- 测试：`tests/market-catalog.test.ts`（11 例）。
- B 切片：BDD 镜像 `bdd/market/catalog.feature` 对应 `src/market/catalog.ts`。

## 0.3.88-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/dark-parity.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.87-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/motion.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.86-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/skin-policy.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.85-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/skin-diagnostics.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.84-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/skin-tools.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.83-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/skin-overview.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.82-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/skin-connectors.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.81-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/drawer.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.80-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/header.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.79-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/states.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.78-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/row.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.77-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/card.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.76-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/primitives.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.75-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/visual/tokens.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.74-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/seat-row.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.88 (2026-12-17)

**暗色对等：徽标底/次文/边框对比度修正（令牌 pair 表驱动，≥4.5）。**

- `src/client/visual/dark-parity.ts`：`relativeLuminance`/`contrastRatio`、`DARK_PAIRS`（6 组暗色 pair，全部 ≥4.5）、`darkParityCss()`/`injectDarkParityStyles`。
- `src/client/panel.ts`：注入暗色对等样式表并在销毁时释放。
- 测试：`tests/visual-dark-parity.test.ts`（4 例；对比度计算与全部 pair 断言、无裸 hex）。
- 暗色截图 3 张并入 Phase 2 验收收口（见 task_5_3）。
- B 切片：BDD 镜像 `bdd/client/visual/dark-parity.feature` 对应 `src/client/visual/dark-parity.ts`。

## 0.3.87 (2026-12-17)

**统一动效：显式过渡属性、焦点环与减少动效全停（transition: all 清零）。**

- `src/client/visual/motion.ts`：`transitionFor`（过滤 all 的显式属性）、`motionCss()`（焦点环/ shimmer / `prefers-reduced-motion` 全停）、`injectMotionStyles`。
- `src/client/panel.ts`：面板注入统一动效样式表并在销毁时释放。
- 测试：`tests/visual-motion.test.ts`（4 例；扫描 visual 目录断言 transition all 计数 0）。
- S3 无新截图。
- B 切片：BDD 镜像 `bdd/client/visual/motion.feature` 对应 `src/client/visual/motion.ts`。

## 0.3.86 (2026-12-17)

**策略控制台皮：Connection / Server / Tool 三层分组 + 预览与回滚区。**

- `src/client/visual/skin-policy.ts`：`layerIndent`/`groupPolicyLayers` 层级纯函数、`rollbackDisabled` 回滚按钮禁用规则、`renderLayerGroups`、`skinPolicy` 卡片/预览/回滚皮肤、`policySkinCss()`/`injectSkinPolicyStyles`。
- `src/client/panel.ts`：策略页接入皮肤并按 draft 脏状态控制回滚按钮。
- 测试：`tests/visual-skin-policy.test.ts`（6 例，回退即红）。
- 截图 2 张并入 Phase 2 验收收口（见 task_5_3）。
- B 切片：BDD 镜像 `bdd/client/visual/skin-policy.feature` 对应 `src/client/visual/skin-policy.ts`。

## 0.3.85 (2026-12-17)

**诊断时间线皮：固定阶段顺序、失败码建议表与阶段染边。**

- `src/client/visual/skin-diagnostics.ts`：`orderedStages` 阶段顺序纯函数、`FAILURE_ADVICE`/`suggestionForCode` 失败码→建议映射、`skinDiagnostics` 卡片/时间线皮肤、`diagnosticsSkinCss()`/`injectSkinDiagnosticsStyles`。
- `src/client/panel.ts`：诊断页接入时间线皮肤并注入样式表。
- 测试：`tests/visual-skin-diagnostics.test.ts`（6 例，回退即红）。
- 截图 2 张并入 Phase 2 验收收口（见 task_5_3）。
- B 切片：BDD 镜像 `bdd/client/visual/skin-diagnostics.feature` 对应 `src/client/visual/skin-diagnostics.ts`。

## 0.3.84 (2026-12-17)

**工具检索皮：结果卡化 + 参数树三层层级（含循环保护与缺字段 —）。**

- `src/client/visual/skin-tools.ts`：`paramTree`（最多 3 层嵌套、required 标记、循环引用停止、缺失字段输出 `—`）、`renderParamTree`、`skinTools` 卡片皮肤与 `toolsSkinCss()`/`injectSkinToolsStyles`。
- `src/client/panel.ts`：工具页接入卡片皮肤并注入样式表。
- 测试：`tests/visual-skin-tools.test.ts`（7 例，回退即红）。
- 截图 2 张并入 Phase 2 验收收口（见 task_5_3）。
- B 切片：BDD 镜像 `bdd/client/visual/skin-tools.feature` 对应 `src/client/visual/skin-tools.ts`。

## 0.3.83 (2026-12-17)

**总览皮：KPI 卡（连接/工具/异常）+ 严重度排序异常列表。**

- `src/client/visual/skin-overview.ts`：`formatKpi` 数字格式纯函数、`anomalySeverity`/`sortAnomalies`（高严重度优先）、`skinOverview` 将 Overview 树包成 KPI 卡与异常行皮、`overviewSkinCss()`/`injectSkinOverviewStyles`。
- `src/client/panel.ts`：总览视图接入皮肤并注入样式表。
- 测试：`tests/visual-skin-overview.test.ts`（6 例，回退即红）。
- 截图 2 张并入 Phase 2 验收收口（见 task_5_3）。
- B 切片：BDD 镜像 `bdd/client/visual/skin-overview.feature` 对应 `src/client/visual/skin-overview.ts`。

## 0.3.82 (2026-12-17)

**连接市场卡化（重点面）：状态点、工具数徽标、探活动作与局部更新。**

- `src/client/visual/skin-connectors.ts`：卡片网格皮肤、状态点（ok/pending/failed）、工具数徽标、探活动作类、失败只染单卡、四态分支 `connectorViewState`、局部更新的 `applyProbeOutcome`。
- `src/client/panel.ts`：连接器列表套用卡片皮肤；probe 结果改为单行局部 patch（不再整表 status refresh）。
- 测试：`tests/visual-skin-connectors.test.ts`（6 例，回退即红）。
- 真机截图 6 张留档并入 Phase 2 验收收口（见 task_5_3）。
- B 切片：BDD 镜像 `bdd/client/visual/skin-connectors.feature` 对应 `src/client/visual/skin-connectors.ts`。

## 0.3.81 (2026-12-17)

**详情抽屉：右侧 420px 覆盖层、背景遮罩、180ms 进场与焦点归还。**

- `src/client/visual/drawer.ts`：`DrawerVisual`（aria-modal 对话框、遮罩/Esc 关闭、关闭按钮）、`drawerDuration`（motion.enter / reduce 0ms）、`restoreFocus` 焦点还原、`drawerCss()` 与 `injectDrawerStyles`。
- `src/client/panel.ts`：连接器详情展开改为抽屉呈现（原内联详情保留在视图层测试面）；打开记录焦点、Esc/遮罩关闭并还原焦点。
- 测试：`tests/visual-drawer.test.ts`（6 例，回退即红）。
- B 切片：BDD 镜像 `bdd/client/visual/drawer.feature` 对应 `src/client/visual/drawer.ts`。

## 0.3.80 (2026-12-17)

**页头与页签：18/600 标题、sticky 页签、下划线/胶囊两变体与窄屏图标轨。**

- `src/client/visual/header.ts`：`HeaderVisual`（icon20/标题18-600/副标12/动作区/关闭）、`TabBarVisual`（下划线/胶囊变体、计数 0 不渲染徽标、窄屏隐藏标签）、`tabbarClass`/`tabCountBadge`/`headerCss()`/`injectHeaderStyles`。
- `src/client/shell.ts` / `src/client/panel.ts`：`PageShell` 接受 header/tabbar 覆盖；面板页头与页签薄接入 v2，样式按文档引用计数注入。
- 测试：`tests/visual-header.test.ts`（8 例，回退即红）。
- B 切片：BDD 镜像 `bdd/client/visual/header.feature` 对应 `src/client/visual/header.ts`。

## 0.3.79 (2026-12-17)

**三态：空态 / 骨架 / 错误态。**

- `src/client/visual/states.ts`：`EmptyVisual`（40px 图标 + 15/600 标题 + hint + CTA）、`SkeletonVisual(row|card|text)`（卡片/行骨架尺寸分别等于 `cardHeight()`/`rowHeight()`）、`ErrorVisual`（原因 + 可执行建议文案键 + 重试）。
- 测试：`tests/visual-states.test.ts`（5 例，回退即红）。
- B 切片：BDD 镜像 `bdd/client/visual/states.feature` 对应 `src/client/visual/states.ts`。

## 0.3.78 (2026-12-17)

**行列表：40px 行高、整行 hover 与选中左 2px 主色条。**

- `src/client/visual/row.ts`：`ROW` 类名组、`ROW_HEIGHT`/`rowHeight()`、`rowClass(selected)` 选中类互斥、`rowCss()`（lead 20px / 主 13-500 / 次 12-tertiary / trailing，hover 只改 background-color）。
- 测试：`tests/visual-row.test.ts`（5 例，回退即红）。
- B 切片：BDD 镜像 `bdd/client/visual/row.feature` 对应 `src/client/visual/row.ts`。

## 0.3.77 (2026-12-17)

**卡片与网格：整卡可点、3→2→1 列与容器查询回退。**

- `src/client/visual/card.ts`：`CARD` 类名组、`CARD_METRICS`/`cardHeight()`、`GRID_TEMPLATE`、`columnsFor(width)`（320/640/960 → 1/2/3 列）与 `cardCss()`（整卡 `::after` 覆盖、`box-sizing:border-box`、`@container` 与 `@supports` 回退）。
- 测试：`tests/visual-card.test.ts`（6 例，回退即红）。
- B 切片：BDD 镜像 `bdd/client/visual/card.feature` 对应 `src/client/visual/card.ts`。

## 0.3.76 (2026-12-17)

**原语层：按钮 / 徽标 / 胶囊 / 骨架等 8 个视觉原语。**

- `src/client/visual/primitives.ts`：`Button(primary|ghost|danger|icon)`、`Badge(5 tone)`、`Chip`、`Leading`、`Divider`、`Skeleton(row|card|text)`、`Kbd`、`Spinner`；每个原语含 hover/active/focus-visible/disabled 四态与 120ms 过渡，徽标走 tertiary 底 + primary 字。
- 测试：`tests/visual-primitives.test.ts`（5 例，回退即红）。
- B 切片：BDD 镜像 `bdd/client/visual/primitives.feature` 对应 `src/client/visual/primitives.ts`。

## 0.3.75 (2026-12-17)

**视觉设计系统 v2：令牌层落地。**

- `src/client/visual/tokens.ts`：`VISUAL`（6 档字阶 / 5 档行高 / 3 档字重 / 9 档间距 / 4 档圆角 / 3 档 elevation / 动效 / 卡片网格）、`tokenCss()` 生成 `--mcr-v2-*` 变量表、`assertNoRawColor()` 拒绝 `var(...)` 兜底之外的裸色。
- 测试：`tests/visual-tokens.test.ts`（5 例，回退即红）。
- B 切片：BDD 镜像 `bdd/client/visual/tokens.feature` 对应 `src/client/visual/tokens.ts`。

## 0.3.74 (2026-12-17)

**侧栏那一行不再被整块面板撑爆：`sidebar.panellist` 是行图标槽，面板只进 `main`。**

- 真机根因（0.3.0-rc.2 DOM 实测）：宿主 `ui-sidebar/src/client/PanelIcon.tsx` 用 `renderSlot('sidebar.panellist', { size: wide ? 16 : 18, active }, { only: id })` 把这条 list 的每个注册项画进行里的 `span.panelGlyph`（aria-hidden，16/18 px），行标题来自 layout 面板元数据。0.3.73 及更早把 `McpPanel` 同时注册进这条 list，于是面板 DOM 被塞进 16 px 图标槽，侧栏行被撑成一堆面板内容（行高实测 258×541，正常行 32px）。
- `src/client/seat.ts`：`SeatOptions` 新增 `renderRow`（行图标组件），`mountInto` 按席位传组件并把宿主给的 props（`{ size, active }`）原样透传；`main` 拿 `render`，`sidebar.panellist` 只拿 `renderRow`，footer 回落仍是 `render`。没给 `renderRow` 时行槽渲染空（宁可空图标，也不把面板塞进占位）。
 - `src/client/seat-row.ts`：抽出行图标 `McpRowIcon`（插头/服务栈图形，`currentColor` 随行字色，viewBox 16）与 `renderRow(props)` 契约；`index.ts` 改为 import 并传给 `installSeat`，`seat.ts` 用 `RowGlyphProps` 约束 props。
- 断言（`tests/seat.test.ts` 3 例，回退即红）：行组件 ≠ 页组件且行槽调的是 `renderRow`；宿主 `{ size, active }` 透传到行组件；无 `renderRow` 时行槽返回 `null`（不是页组件）。
 - 断言（`tests/seat-row.test.ts` 3 例 + `tests/seat.test.ts` 3 例，回退即红）：`renderRow` 透传 props 给 `McpRowIcon`、尺寸 16/18 与 `currentColor` 契约、行槽不挂页组件。
- 验证：`npx tsc -p tsconfig.json`、`npx vitest run tests/seat.test.ts`（24 例全过）。

## 0.3.73-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/theme-attach.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.73 (2026-12-17)

**面板样式真的挂上了：注入器终于有了调用方。**

- `src/client/theme-attach.ts`：`injectThemeStyles` 自 0.3.51 起**没有任何调用方**，于是页面把 `.mcr_` 类名渲染进一份空文档——真宿主实测：35 个带 `.mcr_` 类的节点、0 条带 `.mcr_` 的样式表，等于一张无样式卡片。本模块补上调用方：`attachTheme(doc)` 按渲染时可达的文档注入（显式传入 > 全局 `document`），返回只释放一次引用的 disposer；样式表本身按文档引用计数，多个面板共享同一个 `<style>` 节点。
- `src/client/panel.ts`：`createPanel` 建节点时 attach，`destroy()` 时释放；无文档的无头渲染仍是安全的空操作。
- 测试：`npx vitest run tests/theme-attach.test.ts`（6 例：整表注入、跨面板共享与按序释放、重复 dispose 不重复释放、无文档/无 head 不抛、显式文档优先）。
- 预发布：BDD 镜像 `bdd/client/theme-attach.feature` 与本切片同 commit；正式版为同构建双发。
## 0.3.72-rc.1 (2026-12-17)

- 预发布：BDD 镜像 `bdd/client/seat-host.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.72 (2026-12-17)

**席位判定适配真宿主：specDynamic / spec 双形 + 服务晚到。**

- `src/client/seat-host.ts`：把两条宿主差异收在一处。槽位服务在 0.3.0-rc.2 上暴露的是 `spec(name)`，没有 `specDynamic`——旧码因此每次都判成 `none`（真宿主实测：apply 已执行、tries=34、kinds 全 none）。另外 `slots`/`layout` 服务可能在 apply() 之后才发布，所以改成每次重试都重新读 ctx。
- `src/client/seat.ts`：`seatKindOf` 走 `specReader`，register 走每次解析的 slots；`open()` 用当下的 layout，而不是安装时快照。
- 真宿主证据（farm web 0.3.0-rc.2, :3103）：修复后侧栏出现「MCP 注册表」行，页面渲染 `.mcr_root`/`.mcr_tabbar` 与 6 个页签（总览/连接器/工具/策略/诊断/设置），空态文案来自 i18n；修复前 `.mcr_` 节点 0 个。
- 测试：`npx vitest run tests/seat.test.ts tests/seat-host.test.ts`（21 + 6 例：spec-only 服务、服务晚到、layout 在 open 时解析）。
- 预发布：BDD 镜像 `bdd/client/seat-host.feature` 与本切片同 commit；正式版为同构建双发。
## 0.3.71-rc.1 (2026-12-16)

- 预发布：BDD 镜像 `bdd/client/seat-retry.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.71 (2026-12-17)

**席位自愈：宿主后声明的槽位不再把面板丢掉。**

- `src/client/seat-retry.ts`：有界重试引擎。`startRetry(plan, step)` 立即求值一次（已声明槽位的宿主不付等待代价），未 settled 才按 250ms × 40 次上界续试；`stop()` 取消在途定时器，晚到的回调也不再求值；默认调度器带 `unref()`，不让自愈吊住宿主进程。
- `src/client/seat.ts`：`installSeat` 改为惰性求形。每次 settle 重读 `specDynamic`，`footer` 是暂定形态，`sidebar.panellist` 后到时先拆掉 footer 再注册整页（`page` 终态）；`dispose` 关停重试并注销全部注册。真宿主证据：bundle 已执行但 `.mcr_` 样式 0 条、侧栏无行，根因即一次判形落在宿主声明之前。
- 测试：`npx vitest run tests/seat.test.ts tests/seat-retry.test.ts`（18 + 4 例：晚声明后注册、footer 升级为 page、预算用尽即停、dispose 后晚到回调不挂载；旧码在首例即失败）。
- 预发布：BDD 镜像 `bdd/client/seat-retry.feature` 与本切片同 commit；正式版为同构建双发。
## 0.3.70 (2026-12-17)

**工具详情：参数结构树、来源与缓存时间、裁剪可见。**

- `src/client/views/tool-detail.ts`：`schemaRows()` 把缓存里的 `inputSchema` 走成扁平树（父先子后、深度与宽度有上限、`WeakSet` 挡环、环/裁剪分别标 `data-cyclic`/`data-truncated`），缺失字段统一 `—` 而不猜；`ToolDetail()` 以 `role="region"` 呈现来源连接与缓存年龄；`captureFocus()` 交出一次性的焦点还原。
- 测试：`npx vitest run tests/tool-detail.test.ts`（三层嵌套、循环引用不死循环、深度裁剪、`—` 缺省、焦点只还原一次）。
- 预发布：BDD 镜像 `bdd/client/views/tool-detail.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.69 (2026-12-17)

**键盘：页签、搜索与分层的 Esc，输入框里不抢键。**

- `src/client/keyboard.ts`：`⌘/Ctrl+K` 聚焦工具搜索（输入框内也生效）、`1..6` 切页签（输入框内交给打字）、`Esc` 逐层关闭由面板回答（覆盖层→搜索→页面），`attach()` 只挂一个 `keydown` 监听、`dispose()` 摘掉同一个函数。
- 测试：`npx vitest run tests/keyboard.test.ts`（三次 Esc 顺序、输入框内不抢键、dispose 后无监听）。
- 预发布：BDD 镜像 `bdd/client/keyboard.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.68 (2026-12-17)

**首次使用引导：三步走完就记住，空态不再骗人。**

- `src/client/guide.ts`：`guideState()` 由实时信号（连接数/工具数/探活数）推导当前步，记忆键只记「已完成/已跳过」；`emptyCause()` 把「真的空」与「没有工作区」分成两种空态；`finishGuide()` 幂等——第二次点击返回 `false` 且不重复写入 (`guideProgress`)。
- 测试：`npx vitest run tests/guide.test.ts`（首用/跳过/完成三态、记忆键只写一次、无工作区不弹引导）。
- 预发布：BDD 镜像 `bdd/client/guide.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.67 (2026-12-17)

**操作反馈：一次操作只更新一条，不再整页重绘。**

- `src/client/toast.ts`：`createToastHost()` 与 `pushToast({tone,message,action})` —— 队列上限 3（第 4 条挤掉最旧，且被挤掉的句柄变惰性）、`aria-live="polite"` + `role="status"`、悬停/聚焦暂停且恢复按剩余时长、`dispose()` 清所有定时器（卸载后不会再触发）。
- 测试：`npx vitest run tests/toast.test.ts`（三条上限、句柄可撤销且二次撤销无副作用、dispose 后无定时器）。

## 0.3.66 (2026-12-17)

**入口位置：畸形值不再意味着「哪儿都开」，老布尔键一次性迁移。**

- `src/client/entry-location.ts`：`ENTRY_LOCATIONS = ['both','sidebar','settings']`、`normalizeEntryLocation()`（畸形值回 `sidebar`，不抛）、`migrateShowSidebarEntry()`（`true`→`sidebar`/`false`→`settings`，缺席回 `undefined`）、`resolveSidebarVisible()`/`resolveSettingsVisible()`、`openSettingsSection()`（探 `[data-slot="sidebar.settings"]`，缺席静默 `false`）。
- 测试：`npx vitest run tests/entry-location.test.ts`（六种输入映射 + 旧键迁移 + 无 DOM 不抛）。

- 预发布：BDD 镜像 `bdd/client/panel.feature` 与本切片同 commit；正式版为同构建双发。

## 0.3.65 (2026-12-17)

**侧栏面板改造 12/20：页面装配——六个页签一起上线，内联样式单体退役。**

- 新增 `src/client/panel.ts`：`createPanel({api,doc,scope,onClose})` 把六个视图装配成一页（overview/connectors/tools/policy/diagnostics/settings）；页签计数取自当前快照（连接数/工具数/失败数），不预置占位数字。
- `statusOf` / `failedSnapshot` 两个适配器把网关响应投影成快照：刷新失败保留上一份好行并盖章 `staleAt`，注册表损坏保留 `damageReason`——绝不渲染空表冒充「没有连接」。
- 面板是 DOM 直绘、不引 React：`seat` 只把 `panel.node` 塞进包裹壳；重绘走 `replaceChildren`，焦点按 tag+class+placeholder 找回并恢复选区（受控搜索框每敲一字都会重绘，没有这一步输入框会逐字失焦）。
- 危险动作两次点击才派发：第一次只置 `pendingRemove`，第二次才发 `remove`；探活/扫全部/启停/策略提交/导入导出全走同一条 `api()` 传输（绝对同源优先、相对路径兜底、8s abort）。
- 策略页用 `draftOf` / `withMode` / `withTrust` / `withGrant` 维护草稿，提交前过 `guardCommit`（陈旧 `updatedAt` 拒绝）与 `patchOf`（整表补丁，不差分），无改动不发请求。
- `src/client/index.ts` 由 1167 行内联样式单体改写为 299 行装配层：只留三面（面板、`dsh-family.tab` 配置卡、`plugins.bundle.config` 配置卡）与家族节接管选举；配置卡改挂 0.3.64 的设置视图，逐字段同步状态（pending/failed）可见，不再静默。
- `tests/panel.test.ts` 8 例：六页签与计数、overview 由 status 投影、切页签按需请求 `tools-search`、导入导出页开关往返、删除两次点击才派发、无 configForms 时设置页给只读提示、损坏原因保留、失败保留旧行。
- 门禁：`npm run typecheck` / `npm run lint` 0；`npm test` 383 passed + `check-bdd-anchors` 4 passed @ 36 slices；`wc -l src/client/index.ts` = 299（≤300）。

## 0.3.64 (2026-12-17)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.64`。

## 0.3.63 (2026-12-17)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.63`。

## 0.3.62 (2026-12-17)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.62`。

## 0.3.61 (2026-12-17)

**侧栏面板改造 10/20：探活详情——只有真的握手成功才算 ready。**

- 新增 `src/surface/probe-detail.ts`：`describeProbe(outcome,lastSuccessAt)` 把一次探活结果投影成 `{phase,code,suggestion,lastSuccessAt,checkedAt}`，给诊断视图四个可直接渲染的事实。
- 四值判定是 fail-closed 的：只有完成的 initialize 握手是 `ready`；只有本构建能解释的错误码是 `down`；未知错误码、`ok` 不是布尔的畸形结果、以及从未探活的连接，一律 `unknown`——没有任何一条路径会因为「看起来还行」而落到 `ready`。
- 失败码表 `KNOWN_FAILURE_CODES` 覆盖 timeout / connect-failed / host-unresolved / bad-json / rpc-error / process-exited / stdin-failed / invalid-url / plaintext-blocked / unknown-connector / connector-disabled / pending-confirmation / probe-failed；`http-<status>` 按前缀给出建议而不必逐个枚举；没有错误码的失败落到 `E_NO_CODE`（仍是 down，不是 unknown）。
- `McpBridge.lastSuccessAt` 只记成功那一刻（`probeCache` 只留最新结果，单靠它会在失败后丢失「上次好过」）；`forget()` / `closeAll()` 一并清掉，不残留已删除连接的时间戳。
- `POST /mcp-registry/api probe` 现在同时返回原始 `outcome` 与投影 `detail`（探测结果与「该怎么看」分开，客户端不必自己再判一遍，也不会把未知当成功）。
- `tests/surface-probe-detail.test.ts` 10 例：ready 与时间戳盖章、失败保留旧成功时间、13 个已知码全部 down 且建议可执行、http-4xx/5xx 建议含状态码、未知码落 unknown（且断言 phase 不是 ready）、无码失败落 E_NO_CODE、畸形 ok 落 E_UNKNOWN_OUTCOME、从未探活落 E_UNPROBED 且 checkedAt 为空、bridge 成功盖章/失败保留/forget 清理、网关方法同时给出 outcome 与 detail 且响应不含命令与令牌。

## 0.3.60 (2026-12-17)

**侧栏面板改造 8/20：工具页——检索只读缓存，未知裁决一律按待审。**

- 新增 `src/client/views/tools.ts`：`filterToolRows(rows,{query,connector,status})` 是纯函数（工具名/连接 id/来源的大小写不敏感子串），空查询保留全表且不改入参；`connectorIds()` 给筛选芯片一个稳定的首见顺序。
- `rowStatus()` 对缺失或畸形的 `status` 一律落回 `review`：`allow` 是那个会真的放行工具的声明，未知值不能冒充它；`rowTone()` 与行内徽标共用同一裁决。
- `schemaFields(schema, limit)` 只读 `properties`，保留前 6 个参数并显式声明「只显示前 N 个」；递归/深嵌套 schema 不展开（否则能渲染到死循环），缺 schema 的行说「这条工具没有参数 schema」而不是留白。
- `cachedLabel(cachedAt, now)` 把缓存时间渲染成秒/分/时/天里最粗的一档；未列过显示「未列过」，不伪造「0 秒前」。
- 视图 `Tools({snapshot,query,connector,status,expanded,now,onQuery,onConnector,onStatus,onExpand})`：搜索框 + 三条状态芯片 + 连接芯片（再点一次即取消）+ 行内展开参数；载入/损坏/传输错误都在页签内成态，不白屏。
- `tests/views-tools.test.ts` 16 例：空过滤器全保留且不改入参、大小写/子串、连接与状态组合筛选、未知裁决落 review、连接芯片首见顺序、缓存粒度与未列过、schema 裁剪与截断声明、畸形 schema 不抛、空态/无匹配/载入/损坏/错误五态、行色调、展开派发、工具栏与连接芯片派发。

## 0.3.59 (2026-12-17)

**侧栏面板改造 7/20：跨连接工具检索——只读缓存，绝不扇出。**

- 新增 `src/surface/aggregate.ts`：`aggregateTools(connectors, tables, {query,connector,status})` 只投影 `McpBridge` 已经收集到的 `tools/list` 证据。缓存为空就是空行，绝不为「没列过」的连接器编造一条 unknown 条目。
- 行内 `status` 走与执行路径**同一条裁决缝**（`resolveToolAccess`）：检索结果不可能声称 allow 而调用路径要求 review；未知/畸形权限按最严解释落回 review。
- 禁用或已删除的连接器不进入检索面（执行路径本来也会拒绝），排序固定为 (connectorId, tool)，同一快照两次渲染顺序一致。
- 新增网关方法 `POST /mcp-registry/api tools-search {query,connector?,status?}` → `{rows:[{connectorId,tool,status,source,cachedAt}]}`；`source` 恒为 `tools/list`，行内不含端点 URL、命令行、header 或 token。
- `McpBridge.cachedToolTables()` 是内存证据表的只读快照（连 session 一起被排除）；检索一次不建立任何连接 —— 测试用计数器盯住这条。
- `tests/surface-aggregate.test.ts` 9 例：空缓存不编造、状态与执行路径一致（含 destructive 否决）、禁用连接器零行、大小写/子串查询、连接器与状态筛选、顺序稳定、行字段集合、缓存快照投影、网关方法零 live 调用。

## 0.3.58 (2026-12-17)

**侧栏面板改造 6/20：导入/导出页——先校验后应用，冲突不覆盖。**

- 新增 `src/client/views/io.ts`：`validateImport(text,now)` 把宿主会抛的 `McpImportError` 包装成值（这一页渲染错误，而不是被异常带崩）；`planImport(text,rows,now)` 分出 added/updated/skipped 三类，并给出只含 added+updated 的 `apply` 清单。
- 冲突语义：同 id 但目标 fingerprint 不同 → `skipped` + `reason:'conflict'`，本地登记原样保留；同 id 同目标 → `updated`（重复导入幂等）。fingerprint 取 stdio 的命令+参数、远程取 URL。
- 视图：校验/应用两个按钮——未校验或校验失败时应用按钮禁用（整份输入被拒、一个连接器都不写）；三类计数芯片 + 每条动作行 + 冲突行明示「同 id 不同目标，保留本地」。
- 导出侧只展示宿主 `exportMcpJson` 的脱敏结果并声明「env/headers 掩码、authToken 永不导出」，一键复制派发 `onCopy` 原样文本。
- i18n 增补 13 个键（`ioValidate`/`ioApply`/`ioNotValidated`/`ioApplyBlocked`/`ioAdded`/`ioUpdated`/`ioSkipped`/`ioNothingToDo`/`ioConflict`/`ioApplied`/`ioRedacted`/`ioCopy`/`ioCopied`）。
- `tests/views-io.test.ts` 20 例：非法 JSON / 缺 mcpServers / 粘连 args 三种拒绝、fingerprint、三类分类与冲突不覆盖、幂等更新、按钮门控、计数渲染、复制原样。

## 0.3.57 (2026-12-17)

**侧栏面板改造 5/20：入口席位注册——面板首次在宿主里可见。**

- 新增 `src/client/seat.ts`：`installSeat(ctx,{id,order,render,enabled,label,slots,layout})` 装一次即定形——`main` 与 `sidebar.panellist` 同在则注册整页 + 侧栏行（行 `id` === 整页 `key`、`order` 默认 8、`locale` 为 NS）；只有 `sidebar.footer.action` 时回落成一个底部按钮；两者皆无则什么都不注册。
- 行文案是函数（`() => t('famTitle')`），宿主切换语言后重读即换字。
- `open()` 走 `layout.selectPanel(id)` 并吞掉宿主在「main key 未注册」时抛出的异常（宿主契约），返回布尔；`close()` 传 `null`；没有 layout 服务时两者都不抛。
- `gatedMount`：`enabled()` 在每次挂载时重读——隐藏期间关掉开关，席位再显示时挂出来的是空。`render` 只在挂载时调用，注册的是组件而非预先建好的树。
- `tests/seat.test.ts` 扩到 14 例（4 例席位假骨架 + 10 例 `installSeat`）：整页+行同装且 id===key、自定义 id/order、open/close、宿主抛出被吞、无 layout、footer 回落、全缺席、开关门控、dispose 幂等、席位形状探测。

## 0.3.56 (2026-12-17)

**侧栏面板改造 4/20：连接器列表——筛选、行内探活、二次确认删除。**

- 新增 `src/client/views/connectors.ts`：`filterRows(rows,{query,status,sort})` 是纯函数——查询命中 id/名称/目标/传输/工具名，状态与排序可自由组合，按名排序以 id 兜底、按状态排序让失败行先排，且从不改动入参。
- 每行自带状态徽标（`alive`/`down`/`unprobed` 三色 tone）、未确认与停用提示、展开后的工具授权清单、行内探活（该行飞行中按钮禁用）、启用/停用切换。
- 删除是两步动作：首点只备好确认（`onArmRemove`），只有确认态下再点同一行才 `onRemove`；宿主不给备炸通道时按钮直接禁用——一次渲染永远删不掉连接器。
- 空注册表不渲染搜索与筛选这些空控件；筛选后无命中则给「清除筛选」出口。
- i18n 增补 7 个键（`sortDefault`/`sortName`/`sortState`/`cSort`/`connNoMatch`/`connRemoveHint`/`connEmptyHint`），zh/en 同步。
- `tests/views-connectors.test.ts` 38 例：筛选/排序表驱动、徽标与 tone、搜索/筛选/排序回调、行内探活禁用、展开工具、二次确认两步语义。

## 0.3.55 (2026-12-17)

**侧栏面板改造 5/20：总览视图（计数 + 快捷动作 + 最近失败）。**

- 新增 `src/client/views/overview.ts`：`countRows(rows)` 只吃 store 快照算出连接/工具/异常三项计数，工具名在 `grantedTools` 与 `toolPermissions` 两处来源间去重，绝不额外发一次状态请求。
- `isAnomaly(row)`：探活失败或授权待确认即异常；`recentFailures(rows, limit=3)` 按源序取前三条失败，host 只给 code 时回落到 code、都没有时回落到「探活失败」。
- `Overview({snapshot, onProbeAll, onImport, onRefresh, probing})`：空态带「导入连接器」、加载与错误只占首屏（有缓存数据时不抢画面）、陈旧与受损两条提示、探活全部进行中禁用、最近失败列表。
- 新增 11 个成对 zh/en 文案键（`ov*` + `probeFailGeneric`），`i18n` 测试的键集合差集仍为空。
- `scripts/release-slice.mjs` 修两处 CHANGELOG 滚动缺陷：版本提及只重写首个 `## ` 标题（不再把已发布段落改标成新版本），正式手把 rc 标题原地改名（不再叠出同名两条）。

# CHANGELOG — dsh-mcp-registry

## 0.3.54 (2026-12-17)

**侧栏面板改造 4/20：状态仓库（合并请求 + 局部更新 + stale 保留）。**

- 新增 `src/client/store.ts`：`createStatusStore(fetchStatus, {now, onError})` 产出一份快照 —— `refresh()` 同刻并发只发一次请求并共享同一 Promise，结束后 `inflight` 清空才允许下一次。
- 失败不清空：保留上次成功 `rows`，只写 `error` 与 `staleAt`（时钟可注入，测试无需 sleep），UI 可照旧渲染旧表并标“数据陈旧”。
- `patchRow(id, patch)` 只换一行并只唤醒 `subscribeRow(id)` 的监听者，全表 `subscribe` 与 `revision` 均不动；未知 id 直接忽略（不产生幽灵行）。
- `damaged`/`damageReason`/`corruptFile` 归一为一句受损提示，不让受损仓库连带把快照置错。

## 0.3.53 (2026-12-17)

**侧栏面板改造 3/20：面板壳与空/载/错三态。**

- 新增 `src/client/shell.ts`：`PageShell({title,subtitle,icon,tabs,active,onTab,actions,onClose,children,fill})` 输出纯 `VNode` 描述，`render(node, doc)` 才落 DOM —— 六页签、关闭回调、窄屏图标轨因此可无浏览器断言。
- 页签带计数徽标（`count` + `tone`），选中态 `aria-selected`/高亮类；`narrow`（≤640px）时页签转图标轨并挂 `mcr_narrow`。
- `EmptyState`/`LoadingState`/`ErrorState` 三态组件，错误态仅在给出 `onRetry` 时才渲染重试按钮。
- `theme.ts` 补齐壳层类名与规则（`mcr_head/narrow/icon/tab_active/tab_label/tab_icon/tab_count/close/actions/state*/retry/spin`），全部走 `--dsw-alias-*` 令牌，含 reduced-motion 兜底。

## 0.3.52 (2026-12-17)

**侧栏面板改造 2/20：文案与宿主 locale 软读。**

- 新增 `src/client/i18n.ts`：`DICT` 收编设置卡原 74 个键 + 面板新键（页签/搜索/筛选/空载错三态）、`t(key, params)` 支持 `{name}` 插值、`setLang/getLang/detectLang/normalizeLang`。
- `bindLocale(ctx)` 只经 `ctx.get('locale')` 软读、订阅失败静默降级为内联探测（老宿主不拒载）；`wt` 保留为 `t` 别名。
- 上一条目（0.3.54 设计令牌）随本条目滚动推进，历史见 git log。

## 0.3.51 (2026-12-17)

**侧栏面板改造 1/20：设计令牌与类名词表。**

- 新增 `src/client/theme.ts`：`CLASS`（root/header/title/sub/tabbar/tab/toolbar/search/chip/list/row/badge/empty/body/scroll）、`STATUS_TONE`（ok/warn/err/idle/info）、`injectThemeStyles(doc?)` 幂等注入并返回 dispose。
- 颜色全部走 `--dsw-alias-*` 令牌（无裸 hex）；外壳根 `container-type: inline-size`，`@container (max-width:640px)` 窄栏 + `@supports not (container-type:inline-size)` 媒体查询回退。
- 前一条目（0.3.0-rc.1 兼容声明）随本条目滚动推进，历史见 git log。

## 0.3.50 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.50`。

## 0.3.49 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.49`。

## 0.3.48 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.48`。

## 0.3.47 (2026-12-15)

> 0.3.10 已发布但作废（勿用）：包内 `dsh-plugin.json` 的 `version` 仍为 `0.3.9`，与 `package.json` 未同串。0.3.11 仅补齐双清单同步，代码与 0.3.10 一致。

### 修复（issue #1，报告者 shaomou-pek）

- **`/mcp-reg` 任何子命令在真宿主报 `command "mcp-reg" returned unknown result kind "text"`**：宿主 `packages/interaction/commands` 的 `normalizeResult` 只接受 `success` / `error`（该契约自 0.1.7-rc.2 至 0.2.1-rc.3 逐条一致，非宿主回归），而 `src/surface/command.ts` 成功路径一直返回 `kind: 'text'`——自 0.3.0 引入该命令面起，它**从未在真宿主上成功执行过一次**（副作用先落地、返回值这步才抛错，使用者会误判失败而重复执行）。现改为判别联合 `{kind:'success';text?} | {kind:'error';text}`，成功路径返回 `success`；并新增 `failureText()` 保证 `error.text` trim 后非空（宿主对空文案会二次抛错）。
- **`mcp-reg probe` 对 stdio 连接器恒显示 `unknown server (protocol ?)`**：`src/client/stdio-client.ts` 的 `initialize()` 把握手结果写进 `this.info` 却**没有 return**（返回 `Promise<void>`），而 `bridge.doProbe()` 读的是返回值。现与 `http-client` 对齐返回 `this.info`；`SessionLike.initialize` 同时去掉 `| void`，使“吞掉身份”的实现改为在 `tsc` 阶段报错而非运行时静默。

### 测试策略变更（防同类漂移复发）

- 上述两处缺陷都**不是**偶发：`tests/command.test.ts` 手搓 `register` mock 从不经过宿主校验，且 mock 类型把 `kind` 写成宽 `string`；`tests/bridge.test.ts` 的假会话默认返回 `{serverName:'fake'}`，比真实现（返回 void）更“正确”。两层假绿让缺陷活了 8 个版本。
- 新增 `hostNormalize()`——宿主 `normalizeResult` 的等价复刻（三条 throw 文案逐字对齐），所有子命令（含异步 `probe` 分支）结果均须过它；新增 `tests/stdio-initialize.test.ts`，用 `node -e` 内联假 MCP server 起**真子进程**，经真实 `McpStdioSession` 与 `McpBridge.probe()` 断言身份回显。反向验证：把 `success` 改回 `text` 时新用例必红。
- typecheck 0 错；vitest **110/110**（新增 5 例）；tsdown build 产物 `kind:"text"` 计数 0。`eslint` 仍有 3 处**存量**报错（`src/index.ts:168`、`tests/surface-http.test.ts:30/52`，HEAD 上同样红，与本改动无关）。
- 双清单 `package.json` / `dsh-plugin.json` 同步至 **0.3.11**（0.3.10 发版时漏改后者，故重发）。

0.3.8: host enumeration addendum for DSH 0.2.1-rc.3 (declaration-only bump; contract plane zero diff).

## 0.3.46 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.46`。

## 0.3.45 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.45`。

## 0.3.44 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.44`。

## 0.3.43 (2026-12-15)

> 无行为变更。在 0.3.11 基础上把质量门禁从“红但存量”拉回真绿，使发布态与仓库态一致。

- `src/index.ts`：去掉 `nativeIndex` 分支里 `visible` 的冗余初始值（`no-useless-assignment`）；两层 `try/catch` 已覆盖赋值，语义不变。
- `tests/surface-http.test.ts`：假网关的响应体从 `body: any` 改为显式 `GatewayBody` 接口（`no-explicit-any`），`out` 改 `const`（`prefer-const`）；`row?.toolPermissions` 显式处理未找到行。
- 效果：`eslint src tests` 由 3 error 转为 **0 error**（这 3 处在 `4a43f67` 上即存在），与 tsc 0 error / vitest 110/110 一起构成完整门禁。
- 双清单 `package.json` / `dsh-plugin.json` 同步至 **0.3.12**（避免 0.3.10 那类漏同步）。

## 0.3.42 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.42`。

## 0.3.41 (2026-12-15)

> 局域网明文 HTTP 放行闸门（issue #2）。默认姿态不变：`plainHttpAllowlist` 缺省空数组时与旧行为逐字节一致。
> （0.3.15 已被上一个 family-card 修复占用并发到 `dsh-0.2.0` 标签，本次特性顺延至 0.3.16。）

- **新 volatile 配置 `plainHttpAllowlist`**（`src/config.ts`）：授予指定主机走非回环明文 http——精确主机 / IPv4 CIDR（前缀不得宽于 `/8`）/ 单标签通配 `*.suffix`。
- **新纯模块 `src/core/plain-http.ts`**：单一判定源（`isLoopbackHost` 从 `model.ts` 搬入并 re-export），匹配顺序 回环→地板→精确→CIDR→通配；`169.254.0.0/16`（含 `169.254.169.254`）与 `0.0.0.0` 为硬地板，白名单不可覆盖；非法条目带因报错。
- **执行点从一处变两处**：写入时 `normalizeConnectorInput`（`model.ts`）早报错 + 新增错误码 `http-plain-forbidden`；运行期建会话时 `McpBridge.assertPlainHttpAllowed`（`bridge.ts`，在 `getSession`/`doProbe` 两径）**强制**——真边界，因为 `store.load()` 不重跑写入校验，手写 registry.json 以前能绕过。拒绝时 `McpTransportError('http-plain-not-allowed')` 且不发出网络请求。
- **贯通**：`store.add` 可选第二参 / `importMcpJson` 可选字段 / `McpRegDeps`、`GatewayDeps`、`BridgeConfig` 各增 getter；`index.ts` 从 volatile config 接线（热生效，无需重启）。
- **可见性**：非回环明文连接器行新增琥珀徽标「明文 HTTP（白名单放行）」（`src/client/index.ts`）；回环/https/stdio 不显示。
- **测试**：新增 31 例（纯模块 21 + bridge 运行期 4 + model 3 + import 1 + command 1 + surface-http 1）；基线 112 例零改动仍通过 → 全量 143 passed。tsc 0 error / eslint 0 error。

## 0.3.40 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.40`。

## 0.3.39 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.39`。

## 0.3.38 (2026-12-15)

> 局域网明文 HTTP 放行闸门（issue #2）。默认姿态不变：`plainHttpAllowlist` 缺省空数组时与旧行为逐字节一致。
> （0.3.15 已被上一个 family-card 修复占用并发到 `dsh-0.2.0` 标签，本次特性顺延至 0.3.16。）

- **新 volatile 配置 `plainHttpAllowlist`**（`src/config.ts`）：授予指定主机走非回环明文 http——精确主机 / IPv4 CIDR（前缀不得宽于 `/8`）/ 单标签通配 `*.suffix`。
- **新纯模块 `src/core/plain-http.ts`**：单一判定源（`isLoopbackHost` 从 `model.ts` 搬入并 re-export），匹配顺序 回环→地板→精确→CIDR→通配；`169.254.0.0/16`（含 `169.254.169.254`）与 `0.0.0.0` 为硬地板，白名单不可覆盖；非法条目带因报错。
- **执行点从一处变两处**：写入时 `normalizeConnectorInput`（`model.ts`）早报错 + 新增错误码 `http-plain-forbidden`；运行期建会话时 `McpBridge.assertPlainHttpAllowed`（`bridge.ts`，在 `getSession`/`doProbe` 两径）**强制**——真边界，因为 `store.load()` 不重跑写入校验，手写 registry.json 以前能绕过。拒绝时 `McpTransportError('http-plain-not-allowed')` 且不发出网络请求。
- **贯通**：`store.add` 可选第二参 / `importMcpJson` 可选字段 / `McpRegDeps`、`GatewayDeps`、`BridgeConfig` 各增 getter；`index.ts` 从 volatile config 接线（热生效，无需重启）。
- **可见性**：非回环明文连接器行新增琥珀徽标「明文 HTTP（白名单放行）」（`src/client/index.ts`）；回环/https/stdio 不显示。
- **测试**：新增 31 例（纯模块 21 + bridge 运行期 4 + model 3 + import 1 + command 1 + surface-http 1）；基线 112 例零改动仍通过 → 全量 143 passed。tsc 0 error / eslint 0 error。

## 0.3.37 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.37`。

## 0.3.36 (2026-12-15)

> 0.3.10 已发布但作废（勿用）：包内 `dsh-plugin.json` 的 `version` 仍为 `0.3.9`，与 `package.json` 未同串。0.3.11 仅补齐双清单同步，代码与 0.3.10 一致。

### 修复（issue #1，报告者 shaomou-pek）

- **`/mcp-reg` 任何子命令在真宿主报 `command "mcp-reg" returned unknown result kind "text"`**：宿主 `packages/interaction/commands` 的 `normalizeResult` 只接受 `success` / `error`（该契约自 0.1.7-rc.2 至 0.2.1-rc.3 逐条一致，非宿主回归），而 `src/surface/command.ts` 成功路径一直返回 `kind: 'text'`——自 0.3.0 引入该命令面起，它**从未在真宿主上成功执行过一次**（副作用先落地、返回值这步才抛错，使用者会误判失败而重复执行）。现改为判别联合 `{kind:'success';text?} | {kind:'error';text}`，成功路径返回 `success`；并新增 `failureText()` 保证 `error.text` trim 后非空（宿主对空文案会二次抛错）。
- **`mcp-reg probe` 对 stdio 连接器恒显示 `unknown server (protocol ?)`**：`src/client/stdio-client.ts` 的 `initialize()` 把握手结果写进 `this.info` 却**没有 return**（返回 `Promise<void>`），而 `bridge.doProbe()` 读的是返回值。现与 `http-client` 对齐返回 `this.info`；`SessionLike.initialize` 同时去掉 `| void`，使“吞掉身份”的实现改为在 `tsc` 阶段报错而非运行时静默。

### 测试策略变更（防同类漂移复发）

- 上述两处缺陷都**不是**偶发：`tests/command.test.ts` 手搓 `register` mock 从不经过宿主校验，且 mock 类型把 `kind` 写成宽 `string`；`tests/bridge.test.ts` 的假会话默认返回 `{serverName:'fake'}`，比真实现（返回 void）更“正确”。两层假绿让缺陷活了 8 个版本。
- 新增 `hostNormalize()`——宿主 `normalizeResult` 的等价复刻（三条 throw 文案逐字对齐），所有子命令（含异步 `probe` 分支）结果均须过它；新增 `tests/stdio-initialize.test.ts`，用 `node -e` 内联假 MCP server 起**真子进程**，经真实 `McpStdioSession` 与 `McpBridge.probe()` 断言身份回显。反向验证：把 `success` 改回 `text` 时新用例必红。
- typecheck 0 错；vitest **110/110**（新增 5 例）；tsdown build 产物 `kind:"text"` 计数 0。`eslint` 仍有 3 处**存量**报错（`src/index.ts:168`、`tests/surface-http.test.ts:30/52`，HEAD 上同样红，与本改动无关）。
- 双清单 `package.json` / `dsh-plugin.json` 同步至 **0.3.11**（0.3.10 发版时漏改后者，故重发）。

0.3.8: host enumeration addendum for DSH 0.2.1-rc.3 (declaration-only bump; contract plane zero diff).

## 0.3.35 (2026-12-15)

**设置卡底栏 Star 快车道：★ 直接打开仓库页（不再只静默收起），隐藏独立成 ×。**

- 新增 `src/client/star-row-copy.ts`（由 `_tools/star-row/sync.mjs` 从 kit 真源生成，禁手改）：GitHub 图标 + owner/repo 链接 ｜ 求星话术 ｜ ★ CTA ｜ × 隐藏。
- **修 S 档旧缺陷**：点 ★ 此前写成 `starDismiss()`，与「别打扰我」合流，仓库页一次都没打开过。现在 ★ 走锚点 click 打开 `REPO_URL`（不写 dismissed），× 才写 `dsh.star.<ns>.dismissed=1` 并收话术与两钮；链接段永留。
- 真源 `STAR:EXTENDED` 段单源维护，A/L 档副本由 sync 整段剥除，已发布 A/L 仓零 diff。
- 文案 10 语按 `documentElement.lang` 前缀自选，不依赖宿主 locale 服务；样式只走 `--dsw-alias-*` 令牌与 `currentColor`，零硬色。
- 契约测试改写：旧断言「点 ★ 只收话术」本身把缺陷锁成了契约，改为「★ 打开仓库页且不写 dismissed / × 才隐藏」。

## 0.3.34 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.34`。

## 0.3.33 (2026-12-15)

> 连接器卡片可读性：400 条 grant 的 chip 墙压掉整张卡的重点，连接器名也偏小。纯 UI 发版，授权判定零改动。
- **授权工具列表默认折叠**（`src/client/index.ts` `ConnectorCard`）：`toolPermissions` 的 chip 列表从 policyLine 内联改为独立折叠块，默认收起；按钮常显计数「工具授权 (N) 放行 A · 审查 B」，展开后列表限高 180px 内部滚动（点击 chip 仍是撤销单条授权）。展开状态由 `ConnectorManager` 按连接器 id 持有，卡片本身无状态。
- **工具栏「全部展开 / 全部折叠」**：一次点击翻转所有连接器的工具列表（无连接器时不渲染）。
- **权限面板工具行默认折叠**：`PermissionPanel` 的工具行（每工具一行＋描述）收进「工具列表 (N) ▾」，展开后限高 420px 滚动；手动加工具名输入框与判据徽标位置不变。
- **连接器名放大**（`CONNECTOR_NAME`，`src/client/index.ts`）：名称 12px → 15px（等宽 + 600 字重保持不变），并加 `maxWidth: min(360px, 100%)` + 省略号 + `title` 全名——长 id 只会截断，不会把传输方式 / 目标 / 探活徽标挤出这一行，以后新装的 MCP 名字再长也撑不破卡片。
- 新增 i18n 键：`toolsGrants` / `grantsNone` / `grantAllowShort` / `toolList` / `expand` / `collapse` / `expandAll` / `collapseAll`（zh + en）。
- 门禁：`tsc --noEmit` 0 error；vitest 146/146；`tsdown` 构建通过。

## 0.3.32 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.32`。

## 0.3.31 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.31`。

## 0.3.30 (2026-12-15)

- 该版本条目在原发版流程中被覆盖：行为见 `git show v0.3.30`。

## 0.3.26 (2026-12-01)

**重发：0.3.25 曾因暂存（staged）延迟落库，故顺延为 0.3.26；两者内容完全相同，0.3.25 已 deprecate。**

首次 `npm publish` 回显成功但注册中心 packument 当时查不到该版本，对同一版本重试得到
`E409 Cannot publish over previously staged version "0.3.25"`，遂按「暂存 409 后不得反复重试同一版本」
的纪律顺延为 0.3.26。事后复核：**0.3.25 于 10:47:07Z 最终落库并已公开可下载**（0.3.26 为 10:47:46Z），
两者逐文件一致，仅版本号与本节描述不同。为避免同一份代码存在两个可选版本号，已执行：

```bash
npm deprecate "dsh-mcp-registry@0.3.25" "重复版本：内容与 0.3.26 完全一致（仅版本号不同），请安装 0.3.26"
```

结论：**0.3.25 可用但请改用 0.3.26**（`latest` 指向 0.3.26）。

## 0.3.25 (2026-12-01)

**修复：接管家族设置节时 priority 落在错误档位（owner 档 0 而非兜底档 50）。**

本插件是 `family-rank` 表里 rank 8 的最后兜底宿主，但注册 `settings.section`（id `dsh-family`）时未写
`priority`，取宿主缺省值 0 —— 正牌 owner（dsh-thinking-levels）专用档位。同档竞争时宿主直接抛
「already has an entry at priority 0」，而不是被 owner 按「同 cell 最低者渲染」遮蔽；与其余四个通用
兜底宿主的 50 档不一致。现补 `priority: 50`。

权重表见 <https://github.com/drscrewdriver/dsh-family-rank>。另：`package-lock.json` 内版本号仍停在
0.3.16（历史遗留，非本次引入），不影响发布，后续 `npm install` 会自行刷新。

## 0.3.18 (2026-11-14)
> 宿主声明改有界区间（版本上下限改造）。纯元数据发版，代码零改动。
- **`engines.dsh` 区间化**：顶层 `engines.dsh` 与历史写点 `dsh.engines.dsh` 两处由逐 10 档 rc 枚举改为 `>=0.1.7-rc.1 <0.3.0`（下限＝原枚举起点，0.1.6 及以下仍被拒；上限不含 0.3 线），0.2.x 线上后续 rc 无需重发版即可安装。
- **peer 不动**：`dsh-client-ui-settings` / `dsh-client-ui-slots` / `dsh-tools` 三个 peer 仍逐 rc 枚举（npm/pnpm 解析不带 `includePrerelease`，peer 写区间会漏中间 rc 导致 ERESOLVE）。
- **双清单同号收敛**：`dsh-plugin.json` 版本 0.3.16 → 0.3.18（此前落后 package.json，V1 双清单门禁） ；README 支持面段落同步区间措辞。
- vitest 146/146 绿；V1/V3/V4/V6a 过门。

- i18n: add Portuguese (pt-BR) locale — package metadata face and README mirror.

## 0.3.7 (2026-10-18)

- hosts: 追加 0.2.1-rc.2 声明面枚举（34/34 @deepseek-ai/* 宿主 peer 逐包 npm 实测 rc.2 在版；本插件不触 ctx.web provider 与 conversation.input.model.label 槽，代码零改动，纯元数据发版；农场 rc.2 格挂账待命）

## 0.3.5 (2026-10-15) — 原生工具懒加载（第三方 LM 连接器的 O(1) 工具 token）

### 新增
- **`lazyNativeTools` 懒加载模式（可选，缺省关）**：在 `system-prompt/assemble` 瀑布层（`await next()` 之后）把非核心原生工具的完整 schema 折叠出常驻 prompt，只保留 `tool_discover`（紧凑目录，name + 截断描述 + active 标记）与 `tool_activate`（按名展开，下一轮以完整 schema 回到 prompt）两个常量元工具。目标：让**无法携带 `mid-conversation-tool-changes` 块的第三方 LM 连接器**也吃到近恒定工具 token（原生 `deferLoading`/`toolUpdate` 机制只在官方 DeepSeek Messages 路由生效，`llm-pi-ai` 会把 `deferLoading` 剥掉、全量透传）。
- **责任边界与 fail-open**：只折叠原生工具——`mcp__*`（bridge 已拥有该面）、注册表自有 4 工具（status/list/call + 两个元工具）、`lazyKeepAlways` 列出的核心集都不动（缺省空列表，即可选保留集为空）；关闭或非数组 tools 载荷直接透传，最坏是现状。工具仍在 `ctx.tools` 注册，执行/TUI/restrict 掩码不受影响，变的只是 prompt 载荷。
- **作用域隔离**：激活状态按 agent 作用域键（`context.scope`/`exec.agent` 共享的 `agent.id`）隔离，纯内存、不落盘、重启回冷；一个 agent 激活不外泄给另一个（对齐 `dsh-mcp-lazy` 的会话隔离）。`enabled: false` 总闸折叠回全量。
- **Config 新字段**（均 volatile，热生效）：`lazyNativeTools`（bool，缺省 false）、`lazyKeepAlways`（string[]，缺省**空列表** `[]`——开启懒加载即隐藏全部非注册表原生工具，贴合「先注入空列表、后续按需注入」；想免发现回合可自行列 `bash/read/write/edit/glob/grep`）、`lazyDescriptionLimit`（number，缺省 160）；TUI 设置面板加 `lazyNativeTools`/`lazyDescriptionLimit` 两行（数组型 `lazyKeepAlways` 无对应 TUI kind，走配置/YAML）。
- **发现引导 system prompt 段**（`buildDiscoveryGuide`）：注册表启用时常驻一段，**直接把当前已注册启用的 MCP 连接器列表（id + 显示名，每次组装从 store 实时重算，不泄 url/token）摊给模型**——模型无需先调 `mcp_registry_status` 就知道有哪些 MCP（即 skill-catalog 的「索引常驻、内容懒加载」，对象换成 MCP：列表常驻、每个连接器的工具 schema 懒到 `mcp_bridge_list_tools`）；懒加载开启时另追加「非核心原生工具已隐藏，用 `tool_discover`/`tool_activate`」。无启用连接器时明说「No MCP connectors …」并保留机制叙述。空文本（注册表关）不产出。挂在 `MCP_SERVERS` 锚点（带 3100 兜底），`inject` 因此含 `systemPrompt`。
- `inject` 加 `systemPrompt`（保证懒加载的 assemble 监听器在任一会话组装前挂上）。
- **懒加载两档开关 `lazyEagerIndex`（bool，volatile，缺省 true=Mode B）**：切换隐藏原生工具的披露形态——开时引导段直接摊开 `名字 (一行摘要)` 名单（skill-catalog 式，免 `tool_discover` 直接 `tool_activate`，常驻 O(n·一行)）；关时名单不预摊、需先 `tool_discover`（常驻 O(1)）。两档工具 schema 仍折叠隐藏，都要 activate 才可调。名单新增 `NativeToolLazyLoader.nativeIndex(scope, visible)`，数据源每次组装从 `ctx.tools.schemas(agent)` 实读（`ToolRegistrar` 加可选 `schemas?`），无首轮预热空窗；宿主无 `schemas` 时回退 `lazy.discover(scope)`。`buildDiscoveryGuide` 的 `GuideInput` 加 `nativeIndex`，懒加载段分 Mode B/A 两支。TUI 面板加 `lazyEagerIndex` 行。仅影响原生工具，MCP 行为不变。

### 验证
- 新增 `tests/lazy.test.ts` 24 例（scopeKeyOf 兜底、disabled 透传、折叠保留 core/own/mcp、作用域隔离、already/unknown 拒绝、discover 截断与 active 标记、forget 清理、buildDiscoveryGuide 六态含 Mode B/A、nativeIndex 过滤/激活后移除/首轮无预热）。typecheck 0 错；vitest 105/105；tsdown build 通过。`tests/surface-http.test.ts` 两处 lint 报错（`any`/`prefer-const`）为先前遗留、与本改动无关。
- 双清单 `package.json` / `dsh-plugin.json` 同步至 **0.3.5**（去 `-local` 后缀，正规补丁版）。

## 0.3.4 (2026-10-10) — 新增「默认放行」权限模式；权限面板宽度修复

### 新增
- **`allow-all`（默认放行）权限模式**：第三种连接器级模式，语义为「默认全部放行，两个否决权保留」——① 服务端申报 destructiveHint 的工具永不静默批准（rule 1 不放宽）；② 逐工具显式标记「审查」仍走 needs_review（opt-out 例外）。贯通全链：`PermissionMode` 枚举 + `resolveToolAccess` 裁决 + `store.updatePolicy` 类型 + 网关 `policy` 校验 + `mcp-reg mode` CLI + `listAuthorized` 投影 + 设置卡/连接器行两处下拉 + zh/en 词典。authz.test 新增 3 用例（默认放行、destructive 否决存活、review 例外）。

### 修复
- **权限面板过宽 / 长描述不截断**：工具行描述 span 已有 ellipsis 样式但缺 `min-width:0`——flex 子项默认 `min-width:auto` 拒绝收缩到内容以下，省略号永不触发，一条长 MCP 描述把整个面板撑宽。描述与工具名 span 均补 `minWidth:'0'`（工具名另加 maxWidth 220px），截断生效；完整文本经 `title` 浮窗气泡展示（原生 tooltip）。
- **needs_review hint 按模式分支**：allow-all 下的审查提示不再误导去 `mcp-reg mode allowlist`，改为指明是 veto（destructive/显式审查）拦下、在权限面板清除。

### 双清单与验证
- `package.json` 与 `dsh-plugin.json` 同步至 0.3.4。typecheck 0 错；vitest 81/81（78 + allow-all 新 3 例）。

### 发布（2026-10-13）
- 0.3.4 上架 npm（`npm publish --registry=https://registry.npmjs.org --tag dsh-0.2.0`），回执 shasum
  `50584a54d74e5ceab8f453ced2ae9c7031bfe9a6` 与 registry 版本级文档逐位一致。
- **`latest` 从 0.2.14 移到 0.3.4**（`npm dist-tag add`）。这是把 0.3.3 已经写进 `engines.dsh` 的收窄
  贯彻到默认解析路径：不带 tag 安装时，≤0.1.6 会被宿主按 `engines.dsh` 拒装——作者确认老线不再支持也不再测。
  历史 tag `dsh-0.1.1` / `dsh-0.1.2` / `dsh-0.1.5` 仍指旧版，仅供取用。
- README 的「版本 ↔ 宿主线」表同步（它之前还写着 `latest = 0.2.2`，且用例数 67 已陈，实为 81）。

## 0.3.3 (2026-10-10) — 收窄支持面：仅 0.1.7 / 0.2.0 rc 线
连接器管理的 Config 区依赖 `configForms`（0.1.7+ 原生可用）；≤0.1.5 无 configForms、只剩只读降级提示，体验不保真。本版把支持面从 `>=0.1.0-0 <0.3.0-0` 收窄到 **0.1.7-rc.1+ 与 0.2.0-rc 线**：`engines.dsh`（两处）改为 `>=0.1.7-rc.1 <0.1.8-0 || >=0.2.0-rc.1 <0.3.0-0`；`dsh-client-ui-slots` / `dsh-client-ui-settings` peer 枚举收窄到 `0.1.7-rc.1 || 0.1.7-rc.2 || 0.2.0-rc.1 || 0.2.0-rc.2`（peer 是宿主 evaluatePluginCompatibility 的 runtime 唯一门禁，故 ≤0.1.5 安装会被拒）。连接器管理网关面（走 webServer）本身跨线可用，但为体验一致不再宣称支持老线。typecheck 0；vitest 78/78。

## 0.3.2 (2026-10-10) — 连接器管理增强（手动添加 / 删除 / 工具树权限面板 / 乐观同步）

### 新增
- **手动添加连接器**：设置卡「添加」折叠表单，ID 必填并即时按 `sanitizeId`（`[a-zA-Z0-9_-]{1,64}`）校验；名称 / 传输方式（stdio / streamable-http）/ 命令 / 参数 / URL / 环境变量 JSON，走网关 `add`。
- **删除连接器**：行内「删除」两段式二次确认 → 网关 `remove`；`store.remove` 同步调 `bridge.forget(id)` 关闭该连接器会话 / stdio 子进程并清 evidence/probeCache/probeInFlight 三表（消除子进程与缓存泄漏，P2-j）。
- **撞 id 拒绝**：`store.add` 对已存在 id 直接拒绝（`id-conflict`），绝不走 upsert 替换（替换会静默丢弃既有 grants/policy，P1-A）。
- **安全着陆**：手动添加记录归一化后强制 `enabled=false + pendingConfirmation=true`（model 归一化对 manual 的默认与此相反），必须探活 + 确认后才启用（P0-1）。
- **工具树权限面板**：连接器行「权限」展开即预读 `bridge.listTools`（名称 / 描述 / readOnlyHint / destructiveHint），逐工具 allow/review；destructive 工具的 allow 选项禁用并标注「授权层强制 review」；已下线工具可清理；预读失败（新连接器落地 disabled+pending 是常态）降级为手输工具名行；整 map 一次 `policy` 提交。
- **投影贯通（P1-D）**：`publicView` 增 `toolPermissions` 全值 map（此前只吐 `grantedTools` 键名、丢 allow/review 值），客户端「放行」芯片按值分流，review 条目不再错显为已放行。
- **网关新方法**：`/mcp-registry/api` 增 `add` / `remove` / `tools`；`policy` 支持整 `toolPermissions` map 直传（经 safeAssign 消毒）；`McpTransportError` → 4xx（对 disabled/pending 连接器取工具返回 400 而非 500，P2-c）。
- **CLI**：`/mcp-reg add <inline json>`（必填 id）/ `remove <id>`。
- **乐观同步（useSyncNow）**：全局默认授权模式（configForms 臂）与连接器 permissionMode/trust（网关臂）改动即时回显，失败按 500/1000/2000ms 三次重试，徽标四态（同步中 / 已同步 / 重试中 N/3 / 失败）；FieldRow 逐字段 opt-in，不波及 enabled/probeTimeout。

### 修复
- **React #310（渲染崩溃）**：`ConnectorManager` 的 `showAdd` 与 `SettingsCard` 的 `useSyncExternalStore`/`useMemo` 此前位于条件早退 return 之后，导致 hook 数量在「加载中/已加载」「scope 迟到/到位」两次渲染间变化 → 卡片整片空白。已把全部 hook 上提到早退之前（外部 store 与 memo 改为内部按 scopeReady 兜底）。
- **添加表单命令框缺失**：stdio 分支误用逗号表达式 `(row(command), row(args))` 只渲染了参数行，且 `connector.command` 恒为空会创建出无可执行命令的坏连接器；改为条件分别渲染命令行与参数/URL 行。
- **传输方式标签错标**：transport 下拉此前误用 `wt('permPanel')`（「权限」），新增独立 `transportLabel`（「传输方式 / Transport」）。

### 双清单与验证
- `package.json` 与 `dsh-plugin.json` 同步至 0.3.2（抹平 0.2.12–0.2.14 历史漂移；`engines.dsh` 维持 `>=0.1.0-0 <0.3.0-0`，`manifestVersion` 不动）。0.3.0 / 0.3.1 为未发布的中间构建，折入本版本。
- typecheck 0 错；vitest 78/78（新增 `surface-http.test` + `command.test` + `store-manage.test`）。
- host farm 五格（0.1.0-rc.8 / 0.1.1-rc.2 / 0.1.2-rc.1 / 0.1.5-rc.3 / 0.1.7-rc.2）+ desktop 实装：网关 `add/remove/tools/policy` 全链实测通过（含 P0-1 强制停用+待确认、P1-A 撞 id 拒绝、P2-c tools 4xx、P1-D 整 map 持久化、remove 持久化）；**0.1.0 / 0.1.1 gateway 实测可用**（老线直连，连接器管理照常，无需降级卡，P2-i）；浏览器复验添加表单渲染无 #310、命令框与传输方式标签修复生效。

## 0.2.14 (2026-10-09) — 网关 fetch 有界（8s abort）+ 绝对 URL 优先
Desktop 外壳（Electron）可能与 web origin 不同源：相对 `/mcp-registry/api` 的 fetch 会永久挂起，连接器列表停在加载点（0.2.0 desktop 2026-10-09 实测）。每次调用绑 AbortController，先试绝对同源 URL、失败回退字面相对路径；加载点带可见 origin 诊断。

## 0.2.13 (2026-10-09) — 卡片惰性读 doc 句柄；scoped fiber 可迟到
`configScopeLive` 经 `.get(ID)` 把 configRef（configForms 服务）解包到按命名空间的 doc 句柄；SettingsCard 接受 scope getter 并以 500ms 轮询，使 `['configForms']` fiber 在 slot 工厂之后才解析出来时卡片能自愈。0.1.7 probe：字段渲染、老线提示消失；0.1.0：提示正确、console 干净。

## 0.2.12 (2026-10-09) — configForms 句柄走 scoped-inject 臂
apply 期直接读 `ctx.configForms` 属性在每条线上都是 undefined（0.2.0 desktop 2026-10-09 实测：卡片到处显示老线提示）——句柄只在 `['configForms']` fiber 内实体化，其宿主 ctx 才把服务作为属性携带（cci 教训）。捕获进 configRef，组件先读 ref。≤0.1.5 fiber 永久 pending 但不阻塞其他面。

## 0.2.11 (2026-10-08)

≤0.1.5 炸树修复（legacy-sink 批次 Phase 1）。

### 变更
- **client 顶层 inject 砍除 configForms**（0.2.10 炸树真凶）：`['slots', 'configForms']` → `['slots']`——≤0.1.5 宿主无此服务，顶层声明令整棵 client 树 pending、web boot 拒渲染（M4 批次 0.1.0 假 NOT_FOUND 根因）。configForms 改 configScope() 软读（try/catch，老线 throw 即回退），Config 字段组降级为只读提示（cfgUnavailable），连接器管理走网关不受影响。
- **engines.dsh 放宽**：`>=0.1.7-rc.1 <0.1.8-0 || >=0.2.0-rc.1 <0.3.0-0` → `>=0.1.0-0 <0.3.0-0`（三处同步）——≤0.1.5 四老格正式进入支持面（dsh.client.inject providers 同步砍除 dsh-client-ui-settings；peerDependencies 枚举不动）。

## 0.2.10 (2026-10-08)

支持线放宽至 0.1.7 + 门禁补配（M4 设置卡批次 Phase 2）。

### 变更
- **engines.dsh 放宽**：`>=0.2.0-0` → `>=0.1.7-rc.1 <0.1.8-0 || >=0.2.0-rc.1 <0.3.0-0`（顶层与 `dsh.engines.dsh` 两处同步）——消除与 dsh-tools peer（早已放行 0.1.7 线）的双门矛盾；0.1.7-rc.2 格实装验收。
- **V3 peer 补配**：`@deepseek-ai/dsh-client-ui-slots` / `@deepseek-ai/dsh-client-ui-settings` 补进 peerDependencies（15-rc 枚举，optional）——dsh.client.inject 自 scaffold 引用两模块却从未声明背书，verify-package V3 自建仓即红（0.2.9 系绕门禁发）。
- manifest `dsh-plugin.json` 版本 0.2.3→0.2.10（与 package.json 同步，V1 双清单）。

### 边界
- 设置卡不加桥：可安装线（0.1.7/0.2.0）上 configForms 原生可用（三代腰实测），卡原生读写已覆盖；≤0.1.5 需放宽 dsh-tools peer 并验证 tools/TUI/connector 全功能面，独立批次另议。

## 0.2.9 (2026-10-03)

家族面收敛与接管完善（全部真机截图验收）。

### 修复
- **家族节接管保留 tab 层级**：接管节组件补上 tablist + activeId 状态 + tabpanel（thinking-levels FamilySettingsSection 的 tabs-around-pages 模式），首版平铺渲染丢层级的问题已修。
- **tab 样式对齐**：pill 按钮样式逐字照抄 family-tab.tsx（全包边框、选中填充 `--dsw-alias-bg-layer-3`），不再用下划线样式。
- **家族节标题保持原位**：接管节的 label 是「起子插件设置」（family.title 语义，同 session-steward），不是插件名——thinking-levels 被卸载后家族面在原位置原名字保留。
- **接管再武装**：选举不再是一次性——订阅 `settings.section` 变更 + 慢速兜底轮询，家族宿主（如 thinking-levels）运行中被卸载时自动接管，家族面不消失。

### 验证
- typecheck 0 错；vitest 67/67。
- **截图验收（0.2.0-rc.2 真机）**：
  - 有 thinking-levels → 「起子插件设置」内 tablist = 思考档位 + MCP 注册表（无重复独立入口），卡片在 tab 内完整渲染 ✓
  - 卸载 thinking-levels → 「起子插件设置」节原地保留（家族名 + pill tab「MCP 注册表」+ 连接器管理）✓

## 0.2.8 (2026-10-03) — 已弃用

连接器管理 UI + 家族 tab 挂靠首版。被 0.2.9 取代（接管节丢 tab 层级、样式未对齐、无再武装）。

### 修复
- **网关注册**：0.2.0 宿主上 `webServer` 服务（由 `dsh-host-webserver` 插件提供）启动晚于插件 apply——apply 时和 effect 时 `ctx.get('webServer')` 均为 undefined（文件探针实证），0.2.7 的网关从未注册。改为 **cordis 动态 inject** `['webServer']`（thinking-levels modelDirectories 同款模式），服务就绪时回调注册路由；无 web 服务的宿主 inject 永不触发、安全降级。
- **设置面位置**（用户指正）：不再注册独立 section。遵循家族惯例（session-steward 范本）：
  - 常驻 `dsh-family.tab` 贡献卡（thinking-levels 在场时=「起子插件设置」里的 tab）；
  - **家族节接管选举**：宽限期后若无 `dsh-family` 节则以同 id 接管（并发竞争由 ui-slots 同 id 重复注册抛错仲裁）；
  - section 组件的 `hooks.tabs` 由宿主设置壳转化为 **`useTabs` 选择器 hook** 传入（FamilyHooksFace 模式），renderSlot 为可选子席位派发器。

### 新增
- 宿主 `/mcp-registry/api` 网关（dsh-browser-cdp gateway 模式：POST-only、same-origin、`{ok,value|error}` 信封、有界 JSON body）：status/probe/confirm/enable/disable/policy/import/export/call。响应一律脱敏投影。
- 设置卡片连接器管理区：连接器列表（脱敏 target、探活徽章、待确认标记）、模式切换、readOnlyHint 信任开关、grant 芯片（点 × 撤销）+ 回车放行、探活/确认/启停按钮、mcpServers JSON 导入（fail-loud）/导出（脱敏）。

### 验证（0.2.0-rc.2 真机 + 真浏览器）
- API 链路 curl 验收：导入 ✓（字符串 args → `args-not-array` 400 大声拒绝 ✓）、status 脱敏 ✓、confirm/policy(grant+allowlist) ✓、export 脱敏 ✓。

## 0.2.7 (2026-10-03) — 已弃用

网关仍未注册（webServer 晚启动未处理）。被 0.2.8 取代。

## 0.2.4–0.2.6 (2026-10-03)

设置面板补齐（0.2.4：client 半 + 双席位 + configForms 注入修复，卡片可渲染；0.2.5/0.2.6：连接器管理 UI 与类型修复，网关未注册故 UI 无数据）。TUI 设置节（dsh-plugin.json `x-dsh-tui`）自 0.2.4 起随包声明。

## 0.2.2 (2026-10-03)

0.2.0 宿主适配修复版（在 @deepseek-ai/dsh@0.2.0-rc.2 上真机启动验证）。

### 修复
- `inject` 增加 `'commands'`：0.2.0 宿主的 cordis 层对**未注入的服务属性访问直接抛错**（`cannot get property "commands" without inject`），原 `typeof ctx.commands?.register` 守卫在属性访问一步就炸，导致命令面（/mcp-reg）挂载失败。现按 dsh-session-guard 先例声明服务 + 方法级 feature-detect。
- `peerDependencies['@deepseek-ai/dsh-tools']` 放行为 `>=0.1.7-rc.1 <0.1.8-0 || >=0.2.0-rc.1 <0.3.0-0`：0.2.0 宿主**强制校验插件 peer 兼容性**并自带 dsh-tools@0.2.0-rc.2；注意 npm semver 的 prerelease tuple 规则——`<0.3.0-0` 宽区间不匹配 0.2.0-rc.2，必须显式写 `>=0.2.0-rc.1` 分支（已用 semver.satisfies 实证）。

### 验证
- typecheck 0 错；vitest 67/67；build。
- **真机**：临时 DSH_HOME + `dsh plugin add`（peer 检查通过）→ `--dump-config` 组合树含 `# == dsh-mcp-registry` 插入行 → `dsh --profile rescue` 真实启动 web（0.2.0-rc.2），启动日志零插件报错。

## 0.2.1 (2026-10-03) — 已弃用

peer 放行版（`>=0.1.7-rc.1 <0.1.8-0 || >=0.2.0-rc.1 <0.3.0-0`），但未修 inject 问题，0.2.0 宿主挂载报错。被 0.2.2 取代。

## 0.1.0 (2026-10-03)

首次发布：MCP 连接器受治理注册表（v1 试行版）。

### 新增
- 连接器注册表（stdio / streamable-http），`~/.dsh/mcp-registry/registry.json` 原子写 + 写后回读 + 滚动快照 ≤20 + generation。
- 四级 fail-closed 授权：全局开关 → 连接器 permissionMode（review-all 缺省 / allowlist）→ 工具级 grant → 服务器活声明证据（仅内存）。destructiveHint 硬否决压过显式 allow。
- `mcpServers` JSON 导入：args 非数组 / 混型 / 带空格 command 无 args / proto 键 → **带 id 大声报错**（openhanako 静默丢 args bug 的反向验收）；导入默认 disabled + 待确认。
- `/mcp-reg` 命令：list/probe/import/export/confirm/enable/disable/mode/grant/revoke/trust/call/help。
- agent 工具三件：`mcp_registry_status`（只读脱敏）、`mcp_bridge_list_tools`、`mcp_bridge_call`（review 判定返回 needs_review + grant 指引，不执行）。
- `ctx.provide('dsh-mcp-registry')` 进程内服务面 + webServer `/mcp-registry/api/status` 只读路由（守卫式，headless 宿主安全降级）。
- Windows stdio：PATH/PATHEXT 解析 + `.cmd/.bat` shim 经 `cmd.exe /d /s /c` 逐参引号（移植自 openhanako，67 测试中 9 个专测）。

### 验证
- `npm run typecheck`：0 错误（strict + noUncheckedIndexedAccess）。
- `npm run test`：67/67 通过（authz 表驱动 11、store 9、model 12、import/export 11、stdio-cmdline 9、http 会话 5、bridge 10）。
- `npm run build`：lib/index.js 56KB（esm，dsh-tools external）。
- 未在真实 DSH 宿主上冒烟（verify-headless 属 T9，下版补）。

### 已知边界（诚实不粉饰）
- review 判定 = 诚实拒绝（DSH 0.1.7 无每调用审批设施）。
- `/mcp-reg probe|call` 依赖宿主 await 命令 handler；严格同步宿主无回显。
- 无 OAuth、无 SSE 旧传输、无自动探活循环、无物理删除、无客户端 UI 卡片。
- stdio 子进程在连接器 disable 后不主动回收（重启插件回收）。
