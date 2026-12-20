# dsh-mcp-registry

<p align="center" dir="auto">
  <a href="https://dshfind.com/zh/plugins/drscrewdriver/dsh-mcp-registry?ref=badge" rel="nofollow"><img src="https://raw.githubusercontent.com/drscrewdriver/dsh-mcp-registry/HEAD/assets/dshfind-card.svg" alt="dshfind - dsh-mcp-registry" data-canonical-src="https://dshfind.com/api/badge/drscrewdriver/dsh-mcp-registry" style="max-width: 100%;"></a>
</p>

A DSH plugin: a **governed registry of MCP connectors**. The responsibility split follows [dsh-mcp-connector](https://github.com/duhu2000/dsh-mcp-connector) and [dsh-mcp-panel](https://github.com/PerryLink/dsh-mcp-panel); the authorisation model and the known-bug lessons come from openhanako `core/mcp`.

Languages: [中文](./README.md) · [Português](./README.pt.md) · [English](./README.en.md)

## What it does

- **Registry**: registers stdio / streamable-http MCP connectors, persisted in `~/.dsh/mcp-registry/registry.json` (atomic write + read-back + rolling snapshots, at most 20).
- **Connector market**: the Connectors tab is split into Market | Connected. Seven bundled, offline-ready MCP presets ship with the plugin (Filesystem, Memory, Sequential Thinking and Playwright over npx; Context7, DeepWiki and Health Vietnam over streamable-http), with search, category pills, a featured area, grouped cards and a detail drawer. An optional volatile `catalogUrl` adds a remote catalog (4s timeout, 512KB read cap, ETag cache, fallback to bundled entries with a retryable error). Connecting uses the existing `add` → `probe` path; an already-connected entry turns its action into Configure. Entry copy may also carry an optional `i18n` map (per-locale `name/summary/description/tags`); all seven bundled entries ship Chinese copy, cards and the detail drawer follow the UI language, missing fields fall back per field to the English original, and untranslated entries show an “Original” badge in a Chinese UI. Remote entries and old caches without `i18n` behave as before.
- **Four-level fail-closed authorisation**: global switch → connector `permissionMode` (default `review-all`) → per-tool grant → live server evidence (memory only, lost on restart). `destructiveHint` is a hard veto: a known-dangerous tool overrides every grant.
- **Honest bridging**: agents call MCP tools through `mcp_bridge_call`; a `review` verdict returns a structured `needs_review` (with grant guidance) and **never executes or pretends**.
- **Fail-loud import**: `args` given as a string, a `command` containing spaces without `args`, or a `__proto__` key in `mcpServers` JSON is rejected with the offending id — the reverse acceptance test for openhanako's silent-drop bug. Imported connectors start disabled and unconfirmed.
- **Redaction everywhere**: agent-visible tools, commands, exports and HTTP status all project to origin / command basename; tokens and literal env values never leave the registry.
- **Optional native-tool lazy loading**: with `lazyNativeTools` on, the `system-prompt/assemble` waterfall folds the full schemas of non-core native tools (shell/files/search…) out of the resident prompt, keeping only two constant meta-tools — `tool_discover` (compact catalogue) and `tool_activate` (expand on demand) — so third-party LM connectors that cannot change tools mid-conversation also pay a nearly constant tool budget. Tools stay in `ctx.tools` (execution, TUI and restrict are unaffected); only the prompt payload changes. MCP tools (`mcp__*`) are not folded (they go through the bridge). Activation is per agent, memory-only, cold after restart. Off by default; `lazyKeepAlways` defaults to empty (turning it on hides every non-registry native tool until listed as core). A discovery system prompt is injected alongside, because MCP tools are never declared one by one.
- **Two disclosure modes (`lazyEagerIndex`, default true)**: only affects native tools. On (Mode B): the guide lists hidden tools as `name (one-line summary)` so the model can `tool_activate` directly at O(n·one line) resident cost. Off (Mode A): no list, `tool_discover` first, then activate, O(1) resident. In both modes schemas stay folded and **`tool_activate` is required**; the list is read live from `ctx.tools.schemas(agent)` each assembly, falling back to the folded cache when the host has no `schemas`.

## Quick start

```
mcp-reg import D:\configs\mcp.json     # import (all disabled + UNCONFIRMED)
mcp-reg list                           # show the registry
mcp-reg probe <id>                     # one MCP initialize handshake
mcp-reg confirm <id>                   # confirm and enable
mcp-reg mode <id> allowlist            # policy-driven release
mcp-reg grant <id> <tool>              # grant one tool to agents
mcp-reg call <id> <tool> '{"k":"v"}'   # manual call (counts as approval)
```

Agent side: `mcp_registry_status` → `mcp_bridge_list_tools` → `mcp_bridge_call`. With lazy loading on: `tool_discover` lists the folded native tools, `tool_activate` expands one by name and its full schema returns to the prompt next turn.

## Plaintext HTTP on the LAN (`plainHttpAllowlist`)

Connector URLs default to **any https host, plaintext http only on loopback** (`localhost` / `127.x` / `::1`). The intent is to keep `authToken` / `headers` off plaintext links that a neighbouring box could sniff. Copied from dsh-mcp-connector, that default is reasonable but too absolute for a private LAN machine that serves nobody else.

The volatile setting **`plainHttpAllowlist`** (default `[]`, i.e. the old behaviour) turns the refusal into a per-host grant:

- **Three forms**: exact host (`192.168.1.23` / `nas.lan`, case- and trailing-dot-insensitive), IPv4 CIDR (`192.168.1.0/24`, prefix never wider than `/8`), single-label wildcard (`*.lan` allows `nas.lan` but not bare `lan` or `evillian`).
- **Hard floor**: link-local `169.254.0.0/16` (including the cloud metadata address `169.254.169.254`) and `0.0.0.0` can never be allowed; malformed entries (out-of-range octets, `/33`, `*.`, wider than `/8`) fail with the reason, never silently dropped.
- **Two enforcement points**: at write time (`mcp-reg add`/import fails early, naming the host) **and** at session creation in `bridge.ts`.
- **Why two**: `store.load()` takes the connector array straight from `registry.json` without re-validating, so a hand-edited file bypasses the write check. The real boundary is runtime: an ungranted non-loopback plaintext record is refused with `http-plain-not-allowed` on probe/list/call **without any network request**.
- **Visibility**: granted non-loopback plaintext connectors carry an amber badge in the list; loopback/https/stdio do not. Tightening the list does not cut **established** sessions — it applies to the next session; restart the plugin to cut now.

> This gate only governs this repo's own bridge path. If an installation points the official `dsh-mcp-connector` at the backend, that link's plaintext policy is its own business.

## Sidebar panel (six tabs)

After installation the sidebar shows an “MCP registry” row that opens a full page (`0.3.65` and later): overview counts plus recent failures (phase / stable code); a Connectors tab with Market | Connected segments — the market offers search, category pills, featured and grouped cards, a detail drawer with bearer-token input, and add→probe connect/configure actions, while Connected keeps inline probe, tool expansion and two-click delete; the cross-connector cached tool search (read-only cache, unknown verdicts stay under review); the four-layer policy editor (tool > server > connection > default) with preview then commit; diagnostics with phase (probe / handshake / ready), stable codes, suggestions and last success; and a settings card kept in step with the host `configForms`.

- Tab counts are the live snapshot (connectors / tools / failures); with no data the page says “nothing yet” instead of inventing badges.
- A failed refresh keeps the last good rows and marks them stale; a damaged registry file keeps the reason (fail-closed) so an empty table never impersonates “no connectors”.
- Deleting a connector takes two clicks (the first only arms); a probe always performs a real `initialize` handshake and unknown codes land on `unknown`, never “looks fine”.
- Screenshots are still to be captured after a profile install; this README documents the structure for now.
 The visual-v2 set of six screenshots (light/dark x market/list/detail) lives in `docs/screenshots/visual-v2/`.

## Engineering

```
npm run typecheck   # strict TS, 0 errors
npm run test        # vitest: suites + BDD anchors + changelog/ladder parity
npm run build       # tsdown → lib/index.js (dsh-tools external)
```

- Hosts: `engines.dsh` is the bounded range `>=0.1.7-rc.1 <0.4.0-0`; `peerDependencies` still enumerates each rc because npm does not include prereleases by default — the two shapes differ on purpose. Older hosts are refused by the host itself.
- Install: add one line to the profile patch — `- insert: [{id: dsh-mcp-registry, name: "dsh-mcp-registry"}]` — or use this repo's `cordis.patch.yml`.
- The plugin injects `['tools','commands']`; without `webServer` only the status routes are missing.

## Version ↔ DSH host line

Version numbers advance with the host release line. **`latest` = `0.3.95`** (`rc` = `0.3.95-rc.1`); the table below stops at `0.3.7` on purpose — `0.3.8`…`0.3.95` are the per-slice panel and market releases recorded in [CHANGELOG](./CHANGELOG.md) (`0.3.89`–`0.3.92` are the connector-market slices; `0.3.93` injects the shared primitive stylesheet so market-card buttons style correctly; `0.3.94` fixes the market panel being clipped by the host instead of scrolling internally; `0.3.95` adds connector-market content i18n: the catalog `i18n` data layer, `catalogText` per-field fallback and Chinese copy for all six bundled entries).

| npm version | dist-tag | target DSH host | state |
|---|---|---|---|
| 0.1.1 / 0.1.2 / 0.1.5 | `dsh-0.1.1` etc. | 0.1.1 – 0.1.6 lines | placeholder (deprecated, untested) |
| 0.1.7 | — | `>=0.1.7-rc.1 <0.1.8-0` | old host line |
| 0.2.0 – 0.2.2 | — | `>=0.2.0-0` | superseded by 0.3.x |
| 0.3.3 | `dsh-0.1.7` | `>=0.1.7-rc.1 <0.1.8-0 \|\| >=0.2.0-rc.1 <0.3.0-0` | 0.1.7 line pinned |
| 0.3.4 – 0.3.7 | `dsh-0.2.0`, `dsh-0.2.1-rc.2`, `latest` | `0.1.7-rc.1 \|\| 0.1.7-rc.2 \|\| 0.2.0-rc.1 \|\| 0.2.0-rc.2 \|\| 0.2.1-rc.1 \|\| 0.2.1-rc.2` | 0.2.1-rc.2 line |
| **0.3.8 – 0.3.95** | `latest` + `rc` | `>=0.1.7-rc.1 <0.4.0-0` | **current line**: one source file = one BDD mirror = one version, panel assembled from `shell`/`views/*` slices; `0.3.89`–`0.3.92` add the connector market (catalog, remote cache, skin, view and wiring); `0.3.93` injects the shared primitive stylesheet to fix market-card button styling; `0.3.94` makes the mount flex-fill the host and restores `.mcr_scroll` as the single internal scroller; `0.3.95` adds connector-market content i18n (catalog `i18n` layer, `catalogText` per-field fallback, Chinese copy for bundled entries) |

## Design boundary (same line as dsh-mcp-connector)

This plugin owns **catalogue, governance, health and diagnostics** only. MCP sessions and tool execution are done on demand by a thin built-in client — no resident bridge, no per-tool model registration. Authorisation lives in one file, `src/authz.ts`; every surface route passes the same seam.

See [HANDOVER.md](./HANDOVER.md) (structure, pitfalls, known limits) and [CHANGELOG.md](./CHANGELOG.md).

## License

MIT

## TUI surface (dsh-tui)

dsh-tui does not load the plugin's client half and cannot reach its RPC; tool calls show a one-line summary. The human-readable, human-operable surface is the host slash commands. Output rules: at most 100 characters per line, at most 40 lines, no ANSI, two-space alignment; writes are dry by default and need `--yes`; `--json` prints one line of JSON.

| Command | Effect |
|---|---|
| `/mcp-reg list\|probe\|import\|export\|grant` | registry and authorisation commands |

Commands are registered by the plugin on the host side (`ctx.inject(['commands'], …)`): on old host lines without the command service nothing activates and nothing throws.

## Screenshots (real host)

Four captures taken from a farm host (DSH `0.3.0-rc.2`) with `dsh-mcp-registry@0.3.73` installed — rendered output, not mockups:

| View | How it was taken | File |
| --- | --- | --- |
| Wide · light | host default viewport (1920×1080), light tokens | `docs/screenshots/panel-wide-light.png` |
| Wide · dark | same frame with the host dark tokens (`body[data-ds-dark-theme]`) | `docs/screenshots/panel-wide-dark.png` |
| Narrow · light | panel container squeezed to 430px, which engages the panel's own `@container (max-width:640px)` layout | `docs/screenshots/panel-narrow-light.png` |
| Narrow · dark | same, with the dark tokens | `docs/screenshots/panel-narrow-dark.png` |

![wide · light](./docs/screenshots/panel-wide-light.png)
![wide · dark](./docs/screenshots/panel-wide-dark.png)
![narrow · light](./docs/screenshots/panel-narrow-light.png)
![narrow · dark](./docs/screenshots/panel-narrow-dark.png)