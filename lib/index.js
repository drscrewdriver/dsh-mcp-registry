import { homedir } from "node:os";
import { dirname, join } from "node:path";
import fs, { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import z from "@deepseek-ai/schemastery";
import { spawn } from "node:child_process";
import { defineTool } from "@deepseek-ai/dsh-tools";

//#region src/config.ts
const Config$1 = z.object({
	enabled: z.boolean().description("Global switch for the MCP registry and every bridged tool call. Off = mcp_bridge_call refuses and the status tool reports disabled.").volatile(),
	defaultPermissionMode: z.union([
		"review-all",
		"allowlist",
		"allow-all"
	]).description("Permission mode for connectors that do not set their own. review-all (safe default): every agent call returns needs_review until you grant tools. allowlist: only explicitly granted tools run silently (and read-only-trusted tools when trustReadOnlyHint is on). allow-all: every tool runs by default, except server-declared destructive tools and tools explicitly marked for review.").volatile(),
	probeTimeoutMs: z.number().min(200).max(3e4).step(100).description("Timeout for one MCP initialize probe (manual, via /mcp-reg probe).").volatile(),
	lazyNativeTools: z.boolean().description("Lazy-load native tools: hide non-core tool schemas from the prompt and reveal them via tool_discover / tool_activate. Does not affect MCP tools or the registry bridge tools.").volatile().default(false),
	lazyEagerIndex: z.boolean().description("When lazyNativeTools is on: true (default) injects a compact name+one-line index of hidden native tools into the prompt so the model can tool_activate directly (Mode B); false keeps the standing prompt O(1) and requires tool_discover first (Mode A).").volatile().default(true),
	lazyKeepAlways: z.array(z.string()).description("Native tool names that stay eagerly declared even when lazy loading is on. Empty (the default) hides every non-registry native tool until tool_activate reveals it — the agent pays one tool_discover/activate round-trip before it can use, say, bash. List the core (bash, read, write, edit, glob, grep) to skip that round-trip.").volatile().default([]),
	lazyDescriptionLimit: z.number().min(20).max(2e3).step(10).description("Max characters of each tool description shown in the tool_discover catalog (truncated). Full schemas return on activation.").volatile().default(160),
	plainHttpAllowlist: z.array(z.string()).description("Hosts allowed for plain (non-TLS) http connectors: exact host, IPv4 CIDR (no wider than /8), or \"*.suffix\". Empty (the default) keeps the loopback-only rule. 169.254.0.0/16 and 0.0.0.0 can never be listed.").volatile().default([]),
	catalogUrl: z.string().description("Optional remote connector-catalog JSON URL for the market. Empty (the default) uses only the bundled, offline catalog; a failed remote fetch falls back to bundled entries and reports the error.").volatile().default("")
});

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
//#region src/core/plain-http.ts
const OCTET = "(25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)";
const IPV4_RE = /* @__PURE__ */ new RegExp(`^${OCTET}\\.${OCTET}\\.${OCTET}\\.${OCTET}$`);
const CIDR_RE = /* @__PURE__ */ new RegExp(`^${OCTET}\\.${OCTET}\\.${OCTET}\\.${OCTET}/(\\d{1,2})$`);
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
	const h = normalizeHost(host);
	if (h === "0.0.0.0") return true;
	return h.startsWith("169.254.");
}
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
/** Lowercase, drop the root-label dot and any IPv6 bracket pair. */
function normalizeHost(host) {
	return host.trim().toLowerCase().replace(/\.$/, "").replace(/^\[|\]$/g, "");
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
const MASK = "********";
const ENV_KEY$1 = /^[A-Za-z_][A-Za-z0-9_]*$/;
const HEADER_KEY$1 = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
const PERMISSION_MODES = new Set([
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
	return typeof value === "string" && PERMISSION_MODES.has(value) ? value : "review-all";
}
/** Unknown values → undefined (caller falls back to the strictest default). */
function normalizeToolPermission(value) {
	return typeof value === "string" && TOOL_PERMISSIONS.has(value) ? value : void 0;
}
/** Redacted target for display: origin only for http, basename for stdio. */
function redactTarget(record) {
	if (record.transport === "streamable-http") try {
		return new URL(record.url).origin;
	} catch {
		return MASK;
	}
	return record.command.split(/[\\/]/).pop() || MASK;
}
function str$1(value) {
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
	const url = str$1(rawRec.url);
	const command = str$1(rawRec.command);
	const typeRaw = str$1(rawRec.transport) || str$1(rawRec.type);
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
	const authToken = str$1(rawRec.authToken) || str$1(rawRec.authorizationToken);
	if (authToken.length > CAP.token) throw new McpRecordError("token-too-long", `connector "${safeId}": auth token exceeds ${CAP.token} chars`);
	const authType = str$1(rawRec.authType) === "bearer" || authToken ? "bearer" : "none";
	const env = stringRecord(rawRec.env, ENV_KEY$1, `connector "${safeId}" env`);
	const headers = stringRecord(rawRec.headers, HEADER_KEY$1, `connector "${safeId}" headers`);
	const name$1 = str$1(rawRec.name) || safeId;
	if (name$1.length > CAP.name) throw new McpRecordError("name-too-long", `connector "${safeId}": name exceeds ${CAP.name} chars`);
	return {
		id: safeId,
		name: name$1,
		transport,
		url: finalUrl,
		command: finalCommand,
		args,
		cwd: str$1(rawRec.cwd),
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
function publicView(record) {
	return {
		id: record.id,
		name: record.name,
		transport: record.transport,
		target: redactTarget(record),
		enabled: record.enabled,
		pendingConfirmation: record.pendingConfirmation,
		provenance: record.provenance,
		permissionMode: record.permissionMode,
		grantedTools: Object.keys(record.toolPermissions).filter((k) => record.toolPermissions[k] !== void 0),
		toolPermissions: { ...record.toolPermissions },
		trustReadOnlyHint: record.trustReadOnlyHint
	};
}

//#endregion
//#region src/core/store.ts
const SCHEMA_VERSION = 1;
var UnknownConnectorError = class extends Error {
	constructor(id) {
		super(`unknown connector "${id}"`);
	}
};
var DamagedRegistryError = class extends Error {
	constructor(detail) {
		super(`registry is in fail-closed state (${detail}); fix or remove the corrupt file first`);
	}
};
var RegistryStore = class {
	io;
	dir;
	now;
	snapshotLimit;
	filePath;
	state = {
		version: 1,
		generation: 0,
		connectors: []
	};
	loaded = false;
	/** Fail-closed latch: set when the file exists but cannot be parsed. */
	damaged = false;
	damageReason = "";
	corruptFilePath = "";
	constructor(io, opts) {
		this.io = io;
		this.dir = opts.dir;
		this.now = opts.now ?? Date.now;
		this.snapshotLimit = opts.snapshotLimit ?? 20;
		this.filePath = this.join(this.dir, "registry.json");
	}
	join(...parts) {
		return parts.join("/").replace(/\/+/g, "/");
	}
	/** Load once at startup; safe to call again (no-op). */
	load() {
		if (this.loaded) return;
		this.loaded = true;
		const raw = this.io.readFile(this.filePath);
		if (raw === null) return;
		let parsed;
		try {
			parsed = JSON.parse(raw);
		} catch (e) {
			this.enterFailClosed(`JSON parse failed: ${e.message}`);
			return;
		}
		if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
			this.enterFailClosed("top level is not an object");
			return;
		}
		const obj$1 = parsed;
		const version = obj$1.version;
		if (typeof version !== "number" || !Number.isFinite(version)) {
			this.enterFailClosed("missing schema version");
			return;
		}
		if (version > SCHEMA_VERSION) {
			this.enterFailClosed(`schema version ${version} is newer than supported ${SCHEMA_VERSION}`);
			return;
		}
		if (!Array.isArray(obj$1.connectors)) {
			this.enterFailClosed("connectors is not an array");
			return;
		}
		this.state = {
			version: 1,
			generation: typeof obj$1.generation === "number" && Number.isFinite(obj$1.generation) ? obj$1.generation : 0,
			connectors: obj$1.connectors
		};
	}
	enterFailClosed(reason) {
		this.damaged = true;
		this.damageReason = reason;
		this.corruptFilePath = `${this.filePath}.corrupt-${this.now()}`;
		try {
			this.io.rename(this.filePath, this.corruptFilePath);
		} catch {
			this.corruptFilePath = this.filePath;
		}
		this.state = {
			version: 1,
			generation: 0,
			connectors: []
		};
	}
	/** True when the registry refused to load; every connector is then nonexistent. */
	isDamaged() {
		return this.damaged;
	}
	list() {
		return this.damaged ? [] : [...this.state.connectors];
	}
	get(id) {
		if (this.damaged) return void 0;
		return this.state.connectors.find((c) => c.id === id);
	}
	getGeneration() {
		return this.state.generation;
	}
	/**
	* Insert or replace a connector. The replace form is for settings-row
	* round-trips; user-visible edits should go through the field-level
	* mutators so a stale full record cannot clobber newer policy.
	*/
	upsert(record) {
		return this.runSync(() => {
			const idx = this.state.connectors.findIndex((c) => c.id === record.id);
			if (idx >= 0) {
				const previous = this.state.connectors[idx];
				if (!previous) throw new UnknownConnectorError(record.id);
				this.state.connectors[idx] = {
					...record,
					createdAt: previous.createdAt,
					updatedAt: this.now()
				};
				return this.state.connectors[idx];
			}
			this.state.connectors.push(record);
			return record;
		});
	}
	/**
	* Manually create a connector. Body MUST carry the id (no generator exists
	* and none is invented here). Safe landing is ENFORCED after normalization:
	* the model's defaults flip by provenance (manual would land enabled +
	* unconfirmed), so the two guard rails are set explicitly — a manual entry
	* is a submitted credential exactly like an import, and must pass human
	* confirmation (probe, confirm) before the bridge will run it.
	* A conflicting id is REJECTED, never replaced (replace would silently
	* discard the existing record's grants/policy).
	*
	* `opts.plainHttpAllowlist` only affects the early write-time error for a
	* non-loopback plaintext http url; the enforcement that holds lives in
	* bridge.ts at connect time. Absent = the loopback-only rule.
	*/
	add(body, opts) {
		return this.runSync(() => {
			if (this.damaged) throw new DamagedRegistryError(this.damageReason);
			const safeId = sanitizeId(body.id);
			if (!safeId) throw new McpRecordError("invalid-id", `connector id ${JSON.stringify(String(body.id ?? "").slice(0, 32))} is not a valid id ([a-zA-Z0-9_-]{1,64})`);
			if (this.state.connectors.some((c) => c.id === safeId)) throw new McpRecordError("id-conflict", `connector "${safeId}" already exists — remove it first or pick another id`);
			const record = normalizeConnectorInput(safeId, body.connector, {
				provenance: "manual",
				now: this.now(),
				plainHttpAllowlist: opts?.plainHttpAllowlist
			});
			record.enabled = false;
			record.pendingConfirmation = true;
			this.state.connectors.push(record);
			return record;
		});
	}
	/** Delete exactly one connector. The caller owns bridge.forget(id). */
	remove(id) {
		return this.runSync(() => {
			if (this.damaged) throw new DamagedRegistryError(this.damageReason);
			const idx = this.state.connectors.findIndex((c) => c.id === id);
			if (idx < 0) throw new UnknownConnectorError(id);
			this.state.connectors.splice(idx, 1);
			return id;
		});
	}
	setEnabled(id, enabled) {
		return this.mutateRecord(id, (record) => {
			record.enabled = enabled;
			if (enabled) record.pendingConfirmation = false;
		});
	}
	/** Human confirmation of an imported credential: enables + clears the flag. */
	confirm(id) {
		return this.mutateRecord(id, (record) => {
			record.pendingConfirmation = false;
			record.enabled = true;
		});
	}
	updatePolicy(id, patch) {
		return this.mutateRecord(id, (record) => {
			if (patch.permissionMode !== void 0) record.permissionMode = patch.permissionMode;
			if (patch.toolPermissions !== void 0) {
				const next = {};
				for (const [k, v] of Object.entries(patch.toolPermissions)) safeAssign(next, k, v);
				record.toolPermissions = next;
			}
			if (patch.trustReadOnlyHint !== void 0) record.trustReadOnlyHint = patch.trustReadOnlyHint;
		});
	}
	setAuthToken(id, token) {
		return this.mutateRecord(id, (record) => {
			record.authToken = token;
			record.authType = token ? "bearer" : "none";
		});
	}
	mutateRecord(id, fn) {
		return this.runSync(() => {
			const record = this.state.connectors.find((c) => c.id === id);
			if (!record) throw new UnknownConnectorError(id);
			fn(record);
			record.updatedAt = this.now();
			if (!sanitizeId(record.id)) throw new Error(`connector id became invalid`);
			return record;
		});
	}
	/**
	* Serialize a synchronous mutation and persist it. Every IO call here is
	* synchronous, so a mutation is atomic within one Node turn — there is no
	* await point for a second writer to slip into. If an async IO backend ever
	* replaces StoreFileIo, this method is the single place that must grow a
	* promise-chain mutex.
	*/
	runSync(fn) {
		const result = fn();
		this.persistLocked();
		return result;
	}
	assertHealthy() {
		if (this.damaged) throw new DamagedRegistryError(this.damageReason);
	}
	persistLocked() {
		this.assertHealthy();
		this.state.generation += 1;
		this.io.mkdirp(this.dir);
		this.snapshot();
		const tmp = `${this.filePath}.tmp`;
		const payload = JSON.stringify(this.state, null, 2);
		this.io.writeFile(tmp, payload);
		try {
			this.io.rename(tmp, this.filePath);
		} catch {
			this.io.rmIfExists(this.filePath);
			this.io.rename(tmp, this.filePath);
		}
		const readBack = this.io.readFile(this.filePath);
		if (readBack === null) throw new Error("persist failed: file missing after rename");
		let parsed;
		try {
			parsed = JSON.parse(readBack);
		} catch {
			throw new Error("persist failed: read-back mismatch (file does not parse)");
		}
		if (parsed.generation !== this.state.generation || !Array.isArray(parsed.connectors)) throw new Error("persist failed: read-back mismatch");
	}
	/** Copy the current file aside before overwriting; keep the newest N. */
	snapshot() {
		if (!this.io.exists(this.filePath)) return;
		const stamp = new Date(this.now()).toISOString().replace(/[:.]/g, "-");
		const snapshotPath = this.join(this.dir, `registry.${stamp}.bak`);
		const current = this.io.readFile(this.filePath);
		if (current !== null) this.io.writeFile(snapshotPath, current);
		const snapshots = this.io.listDir(this.dir).filter((name$1) => /^registry\..+\.bak$/.test(name$1)).sort();
		for (const name$1 of snapshots.slice(0, Math.max(0, snapshots.length - this.snapshotLimit))) this.io.rm(this.join(this.dir, name$1));
	}
};

//#endregion
//#region src/authz.ts
const NO_EVIDENCE = { listed: false };
function resolveToolAccess(policy, evidence = NO_EVIDENCE) {
	const annotations = evidence.listed && evidence.annotations ? evidence.annotations : null;
	if (policy.permissionMode === "allow-all") {
		if (annotations?.destructiveHint === true) return "review";
		if (policy.toolPermission === "review") return "review";
		return "allow";
	}
	if (policy.permissionMode !== "allowlist") return "review";
	if (annotations?.destructiveHint === true) return "review";
	if (policy.toolPermission === "allow") return "allow";
	if (policy.toolPermission === "review") return "review";
	if (policy.trustReadOnlyHint === true && annotations?.readOnlyHint === true) return "allow";
	return "review";
}
/**
* Merge two annotation listings of the same tool. Merging may only move in
* the direction of MORE scrutiny: a raising hint counts when ANY occurrence
* declares it; a lowering hint only when EVERY occurrence does. An absent
* field says nothing; an explicit `false`/`{}` is a listing that was asked and
* claimed nothing, and it can therefore veto a lowering hint.
*/
function mergeAnnotations(previous, next) {
	if (!previous) return { ...next };
	const merged = {
		...previous,
		...next
	};
	if (previous.destructiveHint === true || next.destructiveHint === true) merged.destructiveHint = true;
	if ("readOnlyHint" in merged) {
		if (previous.readOnlyHint !== true || next.readOnlyHint !== true) merged.readOnlyHint = false;
	}
	return merged;
}

//#endregion
//#region src/client/jsonrpc.ts
let seq = 0;
function nextRequestId() {
	seq += 1;
	return seq;
}
function makeRequest(method, params) {
	const req = {
		jsonrpc: "2.0",
		id: nextRequestId(),
		method
	};
	if (params !== void 0) req.params = params;
	return req;
}
function makeNotification(method, params) {
	const note = {
		jsonrpc: "2.0",
		method
	};
	if (params !== void 0) note.params = params;
	return note;
}
function isRpcResponse(value) {
	if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
	const msg = value;
	return msg.jsonrpc === "2.0" && ("result" in msg || "error" in msg) && (typeof msg.id === "number" || typeof msg.id === "string" || msg.id === null);
}
function rpcErrorMessage(error) {
	if (!error) return "unknown rpc error";
	return `rpc error ${error.code}: ${error.message}`;
}

//#endregion
//#region src/client/transport-error.ts
/**
* Transport-level failure with a stable code. Error messages carry connector
* id + host:port at most — never a full URL with credentials, never a raw
* fetch exception (those embed the full URL).
*/
var McpTransportError = class extends Error {
	code;
	constructor(code, message) {
		super(message);
		this.code = code;
	}
};
function describeFetchFailure(e) {
	if (e instanceof McpTransportError) return e;
	const err = e;
	const code = err?.code ?? err?.cause?.code ?? "";
	if (err?.name === "AbortError" || err?.name === "TimeoutError") return new McpTransportError("timeout", "request timed out");
	if (code === "ECONNREFUSED") return new McpTransportError("connect-failed", "connection refused");
	if (code === "ENOTFOUND" || code === "EAI_AGAIN") return new McpTransportError("host-unresolved", "host did not resolve");
	return new McpTransportError("connect-failed", `connection failed (${code || err?.name || "unknown"})`);
}
/**
* Extract the JSON-RPC response from one HTTP response body. Streamable-http
* servers MAY answer a single request with `text/event-stream`; when they do,
* the answer for our id is in a `data:` frame, so scan frames in order.
*/
function parseResponseBody(text, contentType) {
	if (/text\/event-stream/i.test(contentType)) {
		for (const frame of text.split(/\r?\n\r?\n/)) {
			const dataLines = frame.split(/\r?\n/).filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim());
			if (dataLines.length === 0) continue;
			try {
				return JSON.parse(dataLines.join("\n"));
			} catch {}
		}
		throw new McpTransportError("bad-json", "no parseable data frame in event-stream response");
	}
	try {
		return JSON.parse(text);
	} catch {
		throw new McpTransportError("bad-json", "response body is not JSON");
	}
}

//#endregion
//#region src/client/http-client.ts
const PROTOCOL_VERSION = "2024-11-05";
var McpHttpSession = class {
	url;
	headers;
	timeoutMs;
	fetchImpl;
	sessionId = "";
	initialized = false;
	initializing = null;
	info = {};
	constructor(url, opts) {
		this.url = url;
		this.timeoutMs = opts.timeoutMs;
		this.fetchImpl = opts.fetchImpl ?? ((input, init) => fetch(input, init));
		this.headers = {
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			...opts.headers
		};
		if (opts.authToken) this.headers["authorization"] = `Bearer ${opts.authToken}`;
	}
	/** Initialize (idempotent, single-flight). Returns honest server info. */
	initialize() {
		if (this.initialized) return Promise.resolve(this.info);
		this.initializing ??= this.doInitialize().finally(() => {
			this.initializing = null;
		});
		return this.initializing;
	}
	async doInitialize() {
		const result = await this.post(makeRequest("initialize", {
			protocolVersion: PROTOCOL_VERSION,
			capabilities: {},
			clientInfo: {
				name: "dsh-mcp-registry",
				version: "0.1.0"
			}
		}));
		const info = {};
		if (result && typeof result === "object") {
			const obj$1 = result;
			if (typeof obj$1.protocolVersion === "string") info.protocolVersion = obj$1.protocolVersion;
			const serverInfo = obj$1.serverInfo;
			if (serverInfo && typeof serverInfo === "object") {
				const si = serverInfo;
				if (typeof si.name === "string") info.serverName = si.name;
				if (typeof si.version === "string") info.serverVersion = si.version;
			}
		}
		this.info = info;
		this.initialized = true;
		try {
			await this.post(makeNotification("notifications/initialized"));
		} catch {}
		return info;
	}
	async request(method, params) {
		await this.initialize();
		try {
			return await this.post(makeRequest(method, params));
		} catch (e) {
			if (e instanceof McpTransportError && e.code === "http-404") {
				this.initialized = false;
				await this.initialize();
				return await this.post(makeRequest(method, params));
			}
			throw e;
		}
	}
	/** v1 keeps no persistent resources; the seam exists for SessionLike parity. */
	close() {}
	async post(message) {
		const headers = { ...this.headers };
		if (this.sessionId) headers["mcp-session-id"] = this.sessionId;
		let res;
		try {
			res = await this.fetchImpl(this.url, {
				method: "POST",
				headers,
				body: JSON.stringify(message),
				signal: AbortSignal.timeout(this.timeoutMs)
			});
		} catch (e) {
			throw describeFetchFailure(e);
		}
		const sid = res.headers.get("mcp-session-id");
		if (sid) this.sessionId = sid;
		if (!res.ok) throw new McpTransportError(`http-${res.status}`, `server answered HTTP ${res.status}`);
		const body = parseResponseBody(await res.text(), res.headers.get("content-type") ?? "");
		if (body === void 0 || body === null || body === "") return void 0;
		if (!isRpcResponse(body)) throw new McpTransportError("bad-json", "response is not a JSON-RPC response");
		if (body.error) throw new McpTransportError("rpc-error", rpcErrorMessage(body.error));
		return body.result;
	}
};

//#endregion
//#region src/client/stdio-client.ts
function win32PathDirs(env) {
	const pathKey = Object.keys(env ?? {}).find((key) => key.toLowerCase() === "path");
	return (pathKey ? String(env[pathKey] ?? "") : "").split(";").map((entry) => entry.trim()).filter(Boolean);
}
function win32PathExts(env) {
	const key = Object.keys(env ?? {}).find((item) => item.toLowerCase() === "pathext");
	const values = (key ? String(env[key] ?? "") : ".COM;.EXE;.BAT;.CMD").split(";").map((entry) => entry.trim()).filter(Boolean);
	return values.length ? values : [
		".COM",
		".EXE",
		".BAT",
		".CMD"
	];
}
function win32Comspec(env) {
	const key = Object.keys(env ?? {}).find((item) => item.toLowerCase() === "comspec");
	return key && env[key] ? String(env[key]) : "cmd.exe";
}
function isBareWin32Command(command) {
	const raw = command.trim();
	return !!raw && !/[\\/]/.test(raw) && !/^[A-Za-z]:/.test(raw);
}
function isWin32CmdShim(command) {
	return /\.(?:cmd|bat)$/i.test(command);
}
function isWin32Executable(command) {
	return /\.exe$/i.test(command);
}
/** Quote one argument for a cmd.exe /c command line. */
function quoteWin32CmdArg(value) {
	const text = String(value ?? "");
	if (text.length === 0) return "\"\"";
	if (!/[\s"&|<>^()%]/.test(text)) return text;
	return `"${text.replace(/"/g, "\\\"").replace(/%/g, "%%")}"`;
}
/** The ONLY place command + args are ever joined, and always space-separated. */
function buildWin32CmdLine(command, args) {
	return [command, ...args].map(quoteWin32CmdArg).join(" ");
}
function resolveWin32PathCommand(raw, env, existsSync) {
	if (!raw) return "";
	const hasPath = /[\\/]/.test(raw) || /^[A-Za-z]:/.test(raw);
	const dot = raw.lastIndexOf(".");
	const ext = dot > raw.lastIndexOf("/") && dot > raw.lastIndexOf("\\") ? raw.slice(dot) : "";
	const pathext = win32PathExts(env);
	const candidates = ext ? [raw] : [raw, ...pathext.map((suffix) => `${raw}${suffix}`)];
	if (hasPath) return candidates.find((candidate) => existsSync(candidate)) ?? "";
	for (const dir of win32PathDirs(env)) for (const candidate of candidates) {
		const full = `${dir}\\${candidate}`;
		if (existsSync(full)) return full;
	}
	return "";
}
function resolveWin32Command(command, env, existsSync) {
	const effective = resolveWin32PathCommand(command, env, existsSync) || command;
	if (isWin32CmdShim(effective)) return {
		command: effective,
		needsCmd: true
	};
	if (isWin32Executable(effective)) return {
		command: effective,
		needsCmd: false
	};
	if (isBareWin32Command(command)) return {
		command: effective,
		needsCmd: true
	};
	return {
		command: effective,
		needsCmd: false
	};
}
/** Build the final spawn(command, args) pair for the current platform. */
function resolveStdioSpawnSpec(record, opts) {
	const command = String(record.command || "").trim();
	const args = [...record.args];
	const env = {
		...opts.baseEnv ?? process.env,
		...record.env
	};
	if (opts.platform !== "win32") return {
		command,
		args,
		env
	};
	const resolved = resolveWin32Command(command, env, opts.existsSync ?? (() => false));
	if (!resolved.needsCmd) return {
		command: resolved.command,
		args,
		env
	};
	return {
		command: win32Comspec(env),
		args: [
			"/d",
			"/s",
			"/c",
			buildWin32CmdLine(resolved.command, args)
		],
		env
	};
}
const STDERR_TAIL_BYTES = 8 * 1024;
var McpStdioSession = class {
	record;
	opts;
	process = null;
	buffer = "";
	stderrTail = "";
	pending = /* @__PURE__ */ new Map();
	exited = null;
	info = {};
	constructor(record, opts = {}) {
		this.record = record;
		this.opts = opts;
	}
	ensureStarted() {
		if (this.process) return this.process;
		const spec = resolveStdioSpawnSpec({
			command: this.record.command,
			args: this.record.args,
			cwd: this.opts.cwd,
			env: this.opts.env
		}, {
			platform: this.opts.platform ?? process.platform,
			baseEnv: this.opts.baseEnv,
			existsSync: this.opts.existsSync
		});
		const child = (this.opts.spawnFn ?? spawn)(spec.command, spec.args, {
			cwd: this.opts.cwd || void 0,
			env: spec.env,
			shell: false,
			windowsHide: true
		});
		child.stdout.on("data", (chunk) => this.onData(chunk));
		child.stderr.on("data", (chunk) => this.onStderr(chunk));
		child.on("exit", (code, signal) => this.onExit(code, signal));
		this.process = child;
		return child;
	}
	onData(chunk) {
		this.buffer += typeof chunk === "string" ? chunk : chunk.toString("utf8");
		let newline = this.buffer.indexOf("\n");
		while (newline >= 0) {
			const line = this.buffer.slice(0, newline).trim();
			this.buffer = this.buffer.slice(newline + 1);
			if (line) this.dispatch(line);
			newline = this.buffer.indexOf("\n");
		}
	}
	dispatch(line) {
		let msg;
		try {
			msg = JSON.parse(line);
		} catch {
			return;
		}
		if (!isRpcResponse(msg)) return;
		if (typeof msg.id !== "number") return;
		const entry = this.pending.get(msg.id);
		if (!entry) return;
		this.pending.delete(msg.id);
		clearTimeout(entry.timer);
		if (msg.error) entry.reject(new McpTransportError("rpc-error", rpcErrorMessage(msg.error)));
		else entry.resolve(msg.result);
	}
	onStderr(chunk) {
		const text = typeof chunk === "string" ? chunk : chunk.toString("utf8");
		this.stderrTail = (this.stderrTail + text).slice(-STDERR_TAIL_BYTES);
	}
	onExit(code, signal) {
		this.exited = `process exited (code=${code ?? "null"}, signal=${signal ?? "null"})`;
		this.process = null;
		for (const [id, entry] of this.pending) {
			clearTimeout(entry.timer);
			const tail = this.stderrTail.trim().slice(-400);
			entry.reject(new McpTransportError("process-exited", `${this.exited}${tail ? `; stderr: ${tail}` : ""}`));
			this.pending.delete(id);
		}
	}
	async initialize(timeoutMs) {
		const result = await this.request("initialize", {
			protocolVersion: "2024-11-05",
			capabilities: {},
			clientInfo: {
				name: "dsh-mcp-registry",
				version: "0.1.0"
			}
		}, timeoutMs);
		if (result && typeof result === "object") {
			const obj$1 = result;
			if (typeof obj$1.protocolVersion === "string") this.info.protocolVersion = obj$1.protocolVersion;
			const si = obj$1.serverInfo;
			if (si && typeof si === "object") {
				const serverInfo = si;
				if (typeof serverInfo.name === "string") this.info.serverName = serverInfo.name;
				if (typeof serverInfo.version === "string") this.info.serverVersion = serverInfo.version;
			}
		}
		this.sendNotification(makeNotification("notifications/initialized"));
		return this.info;
	}
	async request(method, params, timeoutMs = 6e4) {
		const child = this.ensureStarted();
		if (this.exited) throw new McpTransportError("process-exited", this.exited);
		const req = makeRequest(method, params);
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => {
				this.pending.delete(req.id);
				reject(new McpTransportError("timeout", `${method} timed out after ${timeoutMs}ms`));
			}, timeoutMs);
			this.pending.set(req.id, {
				resolve,
				reject,
				timer
			});
			try {
				child.stdin.write(JSON.stringify(req) + "\n");
			} catch (e) {
				clearTimeout(timer);
				this.pending.delete(req.id);
				reject(new McpTransportError("stdin-failed", `failed to write to child stdin: ${e.message}`));
			}
		});
	}
	sendNotification(note) {
		const child = this.ensureStarted();
		try {
			child.stdin.write(JSON.stringify(note) + "\n");
		} catch {}
	}
	stderrTailForDiagnostics() {
		return this.stderrTail.trim().slice(-400);
	}
	close() {
		for (const [, entry] of this.pending) clearTimeout(entry.timer);
		this.pending.clear();
		if (this.process) {
			try {
				this.process.kill();
			} catch {}
			this.process = null;
		}
	}
};

//#endregion
//#region src/bridge.ts
const CALL_TIMEOUT_MS = 6e4;
function defaultSessionFactory(record) {
	if (record.transport === "streamable-http") return new McpHttpSession(record.url, {
		headers: record.headers,
		authToken: record.authType === "bearer" ? record.authToken : void 0,
		timeoutMs: 1e4
	});
	return new McpStdioSession({
		command: record.command,
		args: record.args
	}, {
		cwd: record.cwd,
		env: record.env
	});
}
var McpBridge = class {
	store;
	config;
	createSession;
	sessions = /* @__PURE__ */ new Map();
	evidence = /* @__PURE__ */ new Map();
	probeInFlight = /* @__PURE__ */ new Map();
	/** Last probe outcome per connector — display cache only, never persisted. */
	probeCache = /* @__PURE__ */ new Map();
	/** Last successful probe per connector — display only, never persisted. */
	lastSuccessAt = /* @__PURE__ */ new Map();
	/**
	* Read-only snapshot of the tool evidence live listings already gathered.
	* The cross-connector search projects this instead of issuing new listings:
	* one keystroke must never become N MCP roundtrips.
	*/
	cachedToolTables() {
		return [...this.evidence.entries()].map(([connectorId, entry]) => ({
			connectorId,
			listedAt: entry.listedAt,
			tools: Object.fromEntries(entry.tools)
		}));
	}
	constructor(store, config, createSession = defaultSessionFactory) {
		this.store = store;
		this.config = config;
		this.createSession = createSession;
	}
	/**
	* THE enforcement point for plaintext http. `core/model.ts` rejects a bad url
	* at write time, but that seam is bypassable by design of the store: `load()`
	* asserts `connectors` straight out of registry.json without re-normalizing,
	* so a hand-edited row reaches here. Judged in a METHOD rather than in
	* `defaultSessionFactory` because the constructor accepts an injected
	* `SessionFactory` — a policy that only holds for the built-in factory is not
	* a policy.
	*/
	assertPlainHttpAllowed(record) {
		if (!isPlainHttpRecord(record)) return;
		let host;
		try {
			host = normalizeHost(new URL(record.url).hostname);
		} catch {
			throw new McpTransportError("invalid-url", `connector "${record.id}": url does not parse, cannot judge its plaintext exposure`);
		}
		if (isForbiddenPlainHttpHost(host)) throw new McpTransportError("http-plain-forbidden", `connector "${record.id}": ${host} is on the never-plaintext floor (link-local 169.254.0.0/16 and 0.0.0.0) and cannot be granted`);
		const allowlist = this.config.getPlainHttpAllowlist();
		if (!isAllowedPlainHttpHost(host, allowlist)) throw new McpTransportError("http-plain-not-allowed", `connector "${record.id}": plain http to ${host} is not granted (the registry only allows loopback by default). Use https, or add "` + host + "\" to plainHttpAllowlist. Note that a hand-edited registry.json bypasses the write-time check, which is why this is enforced on every connect.");
	}
	getSession(record) {
		let session = this.sessions.get(record.id);
		if (!session) {
			this.assertPlainHttpAllowed(record);
			session = this.createSession(record);
			this.sessions.set(record.id, session);
		}
		return session;
	}
	requireConnector(id) {
		const record = this.store.get(id);
		if (!record) throw new McpTransportError("unknown-connector", `no connector "${id}" in the registry`);
		if (!record.enabled) throw new McpTransportError("connector-disabled", `connector "${id}" is disabled`);
		if (record.pendingConfirmation) throw new McpTransportError("pending-confirmation", `connector "${id}" was imported and still awaits human confirmation (mcp-reg confirm ${id})`);
		return record;
	}
	/** tools/list; refreshes the in-memory annotation evidence table. */
	async listTools(id) {
		const record = this.requireConnector(id);
		const tools = extractTools(await this.getSession(record).request("tools/list", {}, Math.max(this.config.getProbeTimeoutMs(), 1e4)));
		const entry = {
			listedAt: Date.now(),
			tools: /* @__PURE__ */ new Map()
		};
		for (const tool of tools) entry.tools.set(tool.name, tool.annotations ?? {});
		this.evidence.set(id, entry);
		return tools;
	}
	/**
	* One MCP initialize against a THROWAWAY session. Honest outcome either
	* way: ok=false carries a stable failure code, never a guessed "healthy".
	* Single-flight per connector so a double click does not double-spawn.
	*/
	probe(id) {
		const inFlight = this.probeInFlight.get(id);
		if (inFlight) return inFlight;
		const run = this.doProbe(id).then((outcome) => {
			this.probeCache.set(id, outcome);
			if (outcome.ok) this.lastSuccessAt.set(id, outcome.at);
			return outcome;
		}).finally(() => {
			this.probeInFlight.delete(id);
		});
		this.probeInFlight.set(id, run);
		return run;
	}
	async doProbe(id) {
		const record = this.requireConnector(id);
		const started = Date.now();
		let session = null;
		try {
			this.assertPlainHttpAllowed(record);
			session = this.createSession(record);
			const info = await session.initialize(this.config.getProbeTimeoutMs());
			return {
				ok: true,
				latencyMs: Date.now() - started,
				at: Date.now(),
				protocolVersion: info.protocolVersion,
				serverName: info.serverName,
				serverVersion: info.serverVersion
			};
		} catch (e) {
			const err = e instanceof McpTransportError ? e : new McpTransportError("probe-failed", e.message);
			return {
				ok: false,
				code: err.code,
				message: err.message,
				latencyMs: Date.now() - started,
				at: Date.now()
			};
		} finally {
			session?.close();
		}
	}
	async callTool(id, toolName, args, via, defaultMode) {
		const record = this.requireConnector(id);
		const annotations = this.evidence.get(id)?.tools.get(toolName);
		if (via === "agent") {
			if (resolveToolAccess({
				permissionMode: record.permissionMode ?? defaultMode,
				toolPermission: record.toolPermissions[toolName],
				trustReadOnlyHint: record.trustReadOnlyHint
			}, {
				listed: this.evidence.has(id),
				annotations
			}) === "review") {
				const mode = record.permissionMode ?? defaultMode;
				return {
					ok: false,
					status: "needs_review",
					reason: reviewReason(record, toolName, annotations),
					hint: mode === "allow-all" ? "Under allow-all this tool is held only by a veto (destructive, or an explicit per-tool review); clear it in the connector permission panel or run mcp-reg call." : `The connector owner can run: mcp-reg mode ${record.id} allowlist && mcp-reg grant ${record.id} ${toolName} — or call it themselves via mcp-reg call.`
				};
			}
		}
		return {
			ok: true,
			status: "executed",
			result: await this.getSession(record).request("tools/call", {
				name: toolName,
				arguments: args ?? {}
			}, CALL_TIMEOUT_MS)
		};
	}
	evidenceAgeMs(id) {
		const entry = this.evidence.get(id);
		return entry ? Date.now() - entry.listedAt : void 0;
	}
	closeAll() {
		for (const [, session] of this.sessions) session.close();
		this.sessions.clear();
		this.evidence.clear();
		this.probeCache.clear();
		this.lastSuccessAt.clear();
		this.probeInFlight.clear();
	}
	/** Drop everything held for one connector: live session (stdio child
	*  process / http transport), evidence, probe cache, in-flight probe.
	*  Called on remove — without it a deleted id's child process would leak
	*  until plugin restart with no path left to close it. */
	forget(id) {
		const session = this.sessions.get(id);
		if (session) {
			try {
				session.close();
			} catch {}
			this.sessions.delete(id);
		}
		this.evidence.delete(id);
		this.probeCache.delete(id);
		this.lastSuccessAt.delete(id);
		this.probeInFlight.delete(id);
	}
};
function extractTools(result) {
	if (result === null || typeof result !== "object") return [];
	const tools = result.tools;
	if (!Array.isArray(tools)) return [];
	const out = [];
	for (const raw of tools) {
		if (raw === null || typeof raw !== "object") continue;
		const obj$1 = raw;
		if (typeof obj$1.name !== "string" || !obj$1.name) continue;
		const annotationsObj = obj$1.annotations;
		const annotations = annotationsObj && typeof annotationsObj === "object" && !Array.isArray(annotationsObj) ? annotationsObj : void 0;
		out.push({
			name: obj$1.name,
			description: typeof obj$1.description === "string" ? obj$1.description : void 0,
			annotations: annotations ? mergeAnnotations(void 0, annotations) : void 0
		});
	}
	return out;
}
function reviewReason(record, toolName, annotations) {
	if (record.permissionMode !== "allowlist") return `connector "${record.id}" is in review-all mode: every agent call needs an explicit decision`;
	if (annotations?.destructiveHint === true) return `tool "${toolName}" is declared destructiveHint by its server — a known danger is never silently approved`;
	if (record.trustReadOnlyHint && annotations?.readOnlyHint !== true) return `tool "${toolName}" has no live read-only declaration from the running server, and implicit trust requires fresh evidence`;
	return `tool "${toolName}" has no explicit grant for connector "${record.id}"`;
}

//#endregion
//#region src/lazy.ts
/** The two always-on discovery meta-tools this module contributes. */
const TOOL_DISCOVER = "tool_discover";
const TOOL_ACTIVATE = "tool_activate";
/**
* Names this plugin registers itself and must never fold (folding them would
* hide the very tools used to reveal the rest).
*/
const OWN_TOOL_NAMES = new Set([
	TOOL_DISCOVER,
	TOOL_ACTIVATE,
	"mcp_registry_status",
	"mcp_bridge_list_tools",
	"mcp_bridge_call"
]);
/** The MCP namespace prefix — those tools are governed by the bridge, not here. */
const MCP_PREFIX = "mcp__";
/** Derive a stable string scope key from an assemble context or exec agent. */
function scopeKeyOf(source) {
	if (source && typeof source === "object") {
		const id = source.id;
		if (typeof id === "string" && id) return id;
		if (typeof id === "number") return String(id);
	}
	if (typeof source === "string" && source) return source;
	return "\0global";
}
function truncate(text, limit) {
	const oneLine = text.replace(/\s+/g, " ").trim();
	if (oneLine.length <= limit) return oneLine;
	return `${oneLine.slice(0, Math.max(0, limit - 1))}\u2026`;
}
function buildDiscoveryGuide(input) {
	if (!input.registryEnabled) return "";
	const parts = [];
	if (input.connectors.length > 0) {
		const listing = input.connectors.map((c) => c.name ? `\`${c.id}\` (${c.name})` : `\`${c.id}\``).join(", ");
		parts.push(`MCP connectors available now: ${listing}. Their tools are not declared individually — call \`mcp_bridge_list_tools\` with a connector id to see its tools, then \`mcp_bridge_call\` with {connector, tool, arguments} to run one. A \`needs_review\` answer means a human must grant or run it.`);
	} else parts.push("No MCP connectors are registered and enabled yet (a human adds them via the `/mcp-reg` command). When present, they are reached through `mcp_registry_status` → `mcp_bridge_list_tools` → `mcp_bridge_call`, never as individually declared tools.");
	if (input.lazyEnabled) if (input.nativeIndex.length > 0) {
		const idx = input.nativeIndex.map((t) => `\`${t.name}\` (${t.summary})`).join(", ");
		parts.push(`Native tool lazy loading is ON. Hidden native tools you can activate: ${idx}. Call \`tool_activate\` with a name to declare one in full starting your next step (\`tool_discover\` lists the same with active flags). Core tools and MCP tools are unaffected.`);
	} else parts.push("Native tool lazy loading is ON: most non-core tool schemas are hidden from this list. Call `tool_discover` to see hidden native tools, then `tool_activate` with a name to declare one in full starting your next step. Core tools and MCP tools are unaffected.");
	return parts.join("\n");
}
var NativeToolLazyLoader = class {
	opts;
	/** Full schemas seen while folding, keyed by tool name — restore source for activation. */
	catalog = /* @__PURE__ */ new Map();
	/** Per-scope activated tool names (in-memory only, never persisted). */
	activated = /* @__PURE__ */ new Map();
	constructor(opts) {
		this.opts = opts;
	}
	/** A tool name is foldable only if it is native, non-own, and not kept. */
	isLazyCandidate(name$1, keep) {
		if (OWN_TOOL_NAMES.has(name$1)) return false;
		if (name$1.startsWith(MCP_PREFIX)) return false;
		if (keep.has(name$1)) return false;
		return true;
	}
	/**
	* Rewrite one authoritative assembly for its scope: strip folded tools, keep
	* the meta-tools + core + already-active set. Returns the same object when
	* nothing changed (disabled, or nothing foldable).
	*/
	project(assembly, context) {
		if (!this.opts.isEnabled()) return assembly;
		if (!Array.isArray(assembly.tools)) return assembly;
		const scope = scopeKeyOf(context.agent ?? context.scope);
		const active = this.activated.get(scope);
		const keep = new Set(this.opts.keepAlways());
		const out = [];
		let folded = 0;
		for (const tool of assembly.tools) {
			if (tool && typeof tool.name === "string" && this.isLazyCandidate(tool.name, keep) && !active?.has(tool.name)) {
				this.catalog.set(tool.name, tool);
				folded += 1;
				continue;
			}
			out.push(tool);
		}
		if (folded === 0) return assembly;
		return {
			...assembly,
			tools: out
		};
	}
	/** Compact catalog of currently-hidden tools for a scope, for tool_discover. */
	discover(scope) {
		const active = this.activated.get(scope);
		const keep = new Set(this.opts.keepAlways());
		const limit = this.opts.descriptionLimit();
		const rows = [];
		for (const [name$1, schema] of this.catalog) {
			if (!this.isLazyCandidate(name$1, keep)) continue;
			rows.push({
				name: name$1,
				description: truncate(schema.description ?? "", limit),
				active: active?.has(name$1) === true
			});
		}
		rows.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
		return rows;
	}
	/**
	* Compact name+summary index of the native tools currently hidden for a scope,
	* computed from the agent's LIVE visible tool set (so it is correct on the very
	* first assembly — no fold warm-up gap). A tool is a hidden candidate when it
	* is foldable (native, non-own, non-mcp, not kept) AND not yet activated here.
	* @param scope - the agent scope key.
	* @param visible - the agent's current visible schemas (from ctx.tools.schemas).
	*/
	nativeIndex(scope, visible) {
		const active = this.activated.get(scope);
		const keep = new Set(this.opts.keepAlways());
		const limit = this.opts.descriptionLimit();
		const rows = [];
		for (const tool of visible) {
			if (!tool || typeof tool.name !== "string") continue;
			if (this.isLazyCandidate(tool.name, keep) && !active?.has(tool.name)) rows.push({
				name: tool.name,
				summary: truncate(tool.description ?? "", limit)
			});
		}
		rows.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
		return rows;
	}
	/**
	* Activate one tool for a scope. Returns the restored full schema when the
	* tool was a known foldable candidate; `unknown` when it is not in the
	* catalog (never folded here — an mcp/core/own/typo name); `already` when it
	* was active before this call.
	*/
	activate(scope, name$1) {
		const keep = new Set(this.opts.keepAlways());
		const schema = this.catalog.get(name$1);
		if (schema === void 0 || !this.isLazyCandidate(name$1, keep)) return { status: "unknown" };
		let set = this.activated.get(scope);
		if (!set) {
			set = /* @__PURE__ */ new Set();
			this.activated.set(scope, set);
		}
		if (set.has(name$1)) return {
			status: "already",
			schema
		};
		set.add(name$1);
		return {
			status: "activated",
			schema
		};
	}
	/** True when the tool is currently declared for the scope (kept or activated). */
	isActive(scope, name$1) {
		if (this.opts.keepAlways().includes(name$1)) return true;
		return this.activated.get(scope)?.has(name$1) === true;
	}
	/** Drop every held catalog/activation entry for one scope (agent teardown). */
	forget(scope) {
		this.activated.delete(scope);
	}
	/** Test/support introspection: number of schemas currently cached. */
	catalogSize() {
		return this.catalog.size;
	}
};

//#endregion
//#region src/surface/tool.ts
const LOOSE_OBJECT_SCHEMA = {
	type: "object",
	additionalProperties: true,
	properties: { ok: {
		type: "boolean",
		required: true
	} }
};
function renderAsJson(_args, value) {
	return [{
		type: "text",
		text: JSON.stringify(value, null, 2)
	}];
}
function createStatusTool(store, bridge) {
	return defineTool({
		name: "mcp_registry_status",
		description: "List the registered MCP connectors with their authorization policy and last probe result. Read-only diagnostics: targets are redacted (origin / command basename) and no credentials are included. Use it to check which connectors exist before calling mcp_bridge_call.",
		parameters: {},
		output: {
			schema: LOOSE_OBJECT_SCHEMA,
			render: renderAsJson
		},
		execute: async () => {
			if (store.isDamaged()) return {
				ok: false,
				damaged: true,
				reason: store.damageReason,
				corruptFile: store.corruptFilePath,
				note: "The registry file failed to load; every connector is treated as nonexistent until a human fixes it."
			};
			return {
				ok: true,
				connectors: store.list().map((record) => {
					const probe = bridge.probeCache.get(record.id);
					return {
						...publicView(record),
						probe: probe ? {
							ok: probe.ok,
							at: probe.at,
							latencyMs: probe.latencyMs,
							...probe.ok ? {
								serverName: probe.serverName,
								protocolVersion: probe.protocolVersion
							} : {
								code: probe.code,
								message: probe.message
							}
						} : {
							ok: null,
							note: "never probed in this session"
						}
					};
				})
			};
		}
	});
}
function createListToolsTool(bridge) {
	return defineTool({
		name: "mcp_bridge_list_tools",
		description: "List the tools a registered MCP connector currently exposes (runs tools/list against it). Read-only.",
		parameters: { connector: {
			type: "string",
			description: "Connector id from mcp_registry_status.",
			required: true
		} },
		output: {
			schema: LOOSE_OBJECT_SCHEMA,
			render: renderAsJson
		},
		execute: async (args) => {
			const tools = await bridge.listTools(args.connector);
			return {
				ok: true,
				connector: args.connector,
				tools: tools.map((t) => ({
					name: t.name,
					description: t.description,
					annotations: t.annotations ?? {}
				}))
			};
		}
	});
}
function createBridgeTool(bridge, getDefaultMode) {
	return defineTool({
		name: "mcp_bridge_call",
		description: "Call a tool on a registered MCP connector. The connector policy decides silently-allowed vs needs_review: a needs_review answer means the human must grant the tool (mcp-reg grant) or call it themselves (mcp-reg call). Use mcp_registry_status to discover connector ids and mcp_bridge_list_tools to discover tool names.",
		parameters: {
			connector: {
				type: "string",
				description: "Connector id from mcp_registry_status.",
				required: true
			},
			tool: {
				type: "string",
				description: "Tool name as exposed by that connector.",
				required: true
			},
			arguments: {
				type: "object",
				additionalProperties: true,
				description: "Tool arguments object (validated by the remote server)."
			}
		},
		output: {
			schema: LOOSE_OBJECT_SCHEMA,
			render: renderAsJson
		},
		timeoutMs: 7e4,
		execute: async (args) => {
			const outcome = await bridge.callTool(args.connector, args.tool, args.arguments ?? {}, "agent", getDefaultMode());
			if (outcome.status === "needs_review") return {
				ok: false,
				status: outcome.status,
				reason: outcome.reason,
				hint: outcome.hint
			};
			return {
				ok: outcome.ok,
				status: outcome.status,
				result: outcome.result
			};
		}
	});
}
/** The caller's agent scope key, read defensively from the tool run context. */
function execScope(exec) {
	const agent = exec?.agent;
	return scopeKeyOf(agent);
}
/**
* tool_discover — list the native tools currently folded out of the prompt for
* this agent, with truncated descriptions. Read-only; a no-op answer when lazy
* loading is disabled so the tool is honest about the switch state.
*/
function createDiscoverTool(lazy, opts) {
	return defineTool({
		name: "tool_discover",
		description: "List native tools hidden from the prompt by lazy loading, with short descriptions. Call tool_activate with a name to declare a listed tool in full on your next step. Core tools (shell, file read/write, search) and MCP tools are never hidden by this.",
		parameters: {},
		output: {
			schema: LOOSE_OBJECT_SCHEMA,
			render: renderAsJson
		},
		execute: async (_args, exec) => {
			if (!opts.isEnabled()) return {
				ok: true,
				enabled: false,
				note: "Native tool lazy loading is off; every tool is already declared.",
				tools: []
			};
			return {
				ok: true,
				enabled: true,
				tools: lazy.discover(execScope(exec))
			};
		}
	});
}
/**
* tool_activate — reveal one folded tool for this agent by returning its full
* schema and marking it active so the next prompt assembly declares it.
*/
function createActivateTool(lazy, opts) {
	return defineTool({
		name: "tool_activate",
		description: "Activate a hidden native tool so it is declared in full to you from your next step. Use tool_discover to find names. Activating affects only this agent and the current process.",
		parameters: { tool: {
			type: "string",
			description: "Tool name from tool_discover.",
			required: true
		} },
		output: {
			schema: LOOSE_OBJECT_SCHEMA,
			render: renderAsJson
		},
		execute: async (args, exec) => {
			if (!opts.isEnabled()) return {
				ok: false,
				enabled: false,
				note: "Native tool lazy loading is off; every tool is already declared — nothing to activate."
			};
			const scope = execScope(exec);
			const outcome = lazy.activate(scope, String(args.tool ?? ""));
			if (outcome.status === "unknown") return {
				ok: false,
				status: outcome.status,
				note: `"${String(args.tool ?? "")}" is not a hidden native tool (check tool_discover; MCP tools use mcp_bridge_call, core tools are always available).`
			};
			return {
				ok: true,
				status: outcome.status,
				tool: outcome.schema?.name,
				description: outcome.schema?.description
			};
		}
	});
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
//#region src/io/export.ts
function exportMcpJson(records, opts = {}) {
	const includeSecrets = opts.includeSecrets === true;
	const servers = {};
	for (const record of records) if (record.transport === "stdio") {
		const entry = {
			command: record.command,
			args: [...record.args]
		};
		if (record.cwd) entry.cwd = record.cwd;
		if (Object.keys(record.env).length > 0) entry.env = maskValues(record.env, includeSecrets);
		servers[record.id] = entry;
	} else {
		const entry = {
			url: record.url,
			transport: "streamable-http"
		};
		if (record.authType === "bearer") {
			const headers = { ...record.headers };
			let sawAuthHeader = false;
			for (const k of Object.keys(headers)) if (k.toLowerCase() === "authorization") {
				sawAuthHeader = true;
				headers[k] = includeSecrets ? headers[k] ?? MASK : `Bearer ${MASK}`;
			}
			if (!sawAuthHeader) headers["authorization"] = includeSecrets ? `Bearer ${record.authToken}` : `Bearer ${MASK}`;
			entry.headers = headers;
		} else if (Object.keys(record.headers).length > 0) entry.headers = maskValues(record.headers, includeSecrets);
		servers[record.id] = entry;
	}
	return JSON.stringify({ mcpServers: servers }, null, 2);
}
function maskValues(record, includeSecrets) {
	const out = {};
	for (const [key, value] of Object.entries(record)) out[key] = includeSecrets ? value : value ? MASK : value;
	return out;
}

//#endregion
//#region src/surface/command.ts
const HELP = `mcp-reg — MCP connector registry console

  mcp-reg list                       list connectors (redacted)
  mcp-reg probe <id>                 run one MCP initialize handshake
  mcp-reg add <json>                 create ONE connector ({ "id": "...", ...fields });
                                     lands disabled + unconfirmed, like import
  mcp-reg remove <id>                delete a connector (drops its bridge session)
  mcp-reg import <path|json>         import mcpServers JSON (lands disabled + unconfirmed)
  mcp-reg export [--secrets]         export mcpServers JSON (secrets masked unless --secrets)
  mcp-reg confirm <id>               confirm an imported connector and enable it
  mcp-reg enable|disable <id>        flip the enabled switch
  mcp-reg mode <id> <review-all|allowlist|allow-all>   set the permission mode
  mcp-reg grant <id> <tool|*>        allow a tool (or all) for agent calls
  mcp-reg revoke <id> <tool|*>       drop tool grants (back to review)
  mcp-reg trust <id> <on|off>        trust the server's readOnlyHint for ungranted tools
  mcp-reg call <id> <tool> [json]    call a tool as the USER (counts as approval)
  mcp-reg help                       this text`;
function registerMcpRegCommand(ctx, deps) {
	if (typeof ctx.commands?.register !== "function") return void 0;
	return ctx.commands.register({
		name: "mcp-reg",
		description: "MCP connector registry console: list/probe/import/export connectors, set permission mode, grant tools, and call tools as the user. Run `mcp-reg help` for subcommands.",
		input: { hint: "<list|probe|import|export|confirm|enable|disable|mode|grant|revoke|trust|call|help> ..." },
		handler: (invocation) => {
			const text = String(invocation?.rawInput ?? "").trim();
			let outcome;
			try {
				outcome = dispatch(text, deps);
			} catch (e) {
				return {
					kind: "error",
					text: failureText(e)
				};
			}
			if (!(outcome instanceof Promise)) return {
				kind: "success",
				text: outcome
			};
			return Promise.resolve(outcome).then((value) => ({
				kind: "success",
				text: value
			}), (e) => ({
				kind: "error",
				text: failureText(e)
			}));
		}
	});
}
function errorMessage(e) {
	if (e instanceof McpImportError) return `import[${e.connectorId}] ${e.code}: ${e.message}`;
	if (e instanceof UnknownConnectorError) return e.message;
	return e.message;
}
/**
* The host rejects an `error` result whose text is empty after trim, so an
* exception carrying a blank message must still yield a non-empty line.
*/
function failureText(e) {
	const detail = errorMessage(e).trim();
	return detail ? `mcp-reg failed: ${detail}` : "mcp-reg failed: unknown error (empty message)";
}
function dispatch(input, deps) {
	const parts = input.split(/\s+/).filter(Boolean);
	const sub = parts[0] ?? "help";
	const rest = parts.slice(1);
	const { store, bridge } = deps;
	switch (sub) {
		case "help": return HELP;
		case "list": {
			if (store.isDamaged()) return damageNotice(store);
			const connectors = store.list();
			if (connectors.length === 0) return "registry is empty — import with: mcp-reg import <path|json>";
			return connectors.map((c) => {
				const view = publicView(c);
				const probe = bridge.probeCache.get(c.id);
				const probeText = probe ? probe.ok ? `alive (${probe.latencyMs}ms)` : `down (${probe.code})` : "unprobed";
				const grants = view.grantedTools.length ? view.grantedTools.join(",") : "none";
				return `${c.enabled ? "on " : "off"} ${c.id}  [${c.transport}] ${view.target}  mode=${c.permissionMode}  grants=${grants}${c.pendingConfirmation ? "  UNCONFIRMED" : ""}  probe=${probeText}`;
			}).join("\n");
		}
		case "probe": {
			const id = rest[0] ?? "";
			if (!id) return "usage: mcp-reg probe <id>";
			return bridge.probe(id).then((outcome) => {
				if (outcome.ok) return `alive in ${outcome.latencyMs}ms — ${outcome.serverName ?? "unknown server"} ${outcome.serverVersion ?? ""} (protocol ${outcome.protocolVersion ?? "?"})`;
				return `probe failed: ${outcome.code} — ${outcome.message}`;
			});
		}
		case "add": {
			const source = rest.join(" ");
			if (!source) return "usage: mcp-reg add <json> — one connector object, \"id\" required";
			let parsed;
			try {
				parsed = JSON.parse(source);
			} catch {
				return "mcp-reg add: input is not valid JSON";
			}
			const obj$1 = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
			if (!obj$1) return "mcp-reg add: input must be a JSON object";
			const { id,...fields } = obj$1;
			if (!id || typeof id !== "string") return "mcp-reg add: \"id\" is required (string)";
			try {
				const record = store.add({
					id,
					connector: fields
				}, { plainHttpAllowlist: deps.getPlainHttpAllowlist() });
				return `created "${record.id}" [${record.transport}] — disabled + unconfirmed. Probe, review, then: mcp-reg confirm ${record.id}`;
			} catch (e) {
				return errorMessage(e);
			}
		}
		case "remove": {
			const id = rest[0] ?? "";
			if (!id) return "usage: mcp-reg remove <id>";
			try {
				store.remove(id);
				bridge.forget(id);
				return `removed "${id}" (bridge session dropped)`;
			} catch (e) {
				return errorMessage(e);
			}
		}
		case "import": {
			const source = rest.join(" ");
			if (!source) return "usage: mcp-reg import <path|inline json>";
			const { records } = importMcpJson(readImportSource(source), {
				now: Date.now(),
				plainHttpAllowlist: deps.getPlainHttpAllowlist()
			});
			for (const record of records) store.upsert(record);
			return `imported ${records.length} connector(s), all disabled + unconfirmed. Review, probe, then: mcp-reg confirm <id>\n` + records.map((r) => `  - ${r.id} [${r.transport}] ${redactTarget(r)}`).join("\n");
		}
		case "export": {
			const includeSecrets = rest.includes("--secrets");
			return exportMcpJson(store.list(), { includeSecrets });
		}
		case "confirm": return withRecord(store, rest[0], (record) => {
			store.confirm(record.id);
			return `confirmed "${record.id}" — enabled`;
		});
		case "enable":
		case "disable": return withRecord(store, rest[0], (record) => {
			store.setEnabled(record.id, sub === "enable");
			return `${sub}d "${record.id}"`;
		});
		case "mode": {
			const id = rest[0] ?? "";
			const mode = rest[1] ?? "";
			if (!id || mode !== "review-all" && mode !== "allowlist" && mode !== "allow-all") return "usage: mcp-reg mode <id> <review-all|allowlist|allow-all>";
			return withRecord(store, id, (c) => {
				store.updatePolicy(c.id, { permissionMode: mode });
				return `mode of "${c.id}" set to ${mode}`;
			});
		}
		case "grant":
		case "revoke": {
			const id = rest[0] ?? "";
			const tool = rest[1] ?? "";
			if (!id || !tool) return `usage: mcp-reg ${sub} <id> <tool|*>`;
			return withRecord(store, id, (c) => {
				const record = store.get(c.id);
				if (!record) return `no connector "${c.id}"`;
				const next = { ...record.toolPermissions };
				if (sub === "grant") next[tool] = "allow";
				else for (const key of Object.keys(next)) if (tool === "*" || key === tool) delete next[key];
				store.updatePolicy(c.id, { toolPermissions: next });
				if (sub === "grant") return `granted "${tool}" on "${c.id}" — agent calls to it are now policy-approved`;
				return `revoked on "${c.id}"${tool === "*" ? " (all grants cleared)" : ` ("${tool}" back to review)`}`;
			});
		}
		case "trust": {
			const id = rest[0] ?? "";
			const flag = rest[1] ?? "";
			if (!id || flag !== "on" && flag !== "off") return "usage: mcp-reg trust <id> <on|off>";
			return withRecord(store, id, (c) => {
				store.updatePolicy(c.id, { trustReadOnlyHint: flag === "on" });
				return `trustReadOnlyHint of "${c.id}" = ${flag}`;
			});
		}
		case "call": {
			const id = rest[0] ?? "";
			const tool = rest[1] ?? "";
			if (!id || !tool) return "usage: mcp-reg call <id> <tool> [json-arguments]";
			let args = {};
			const jsonPart = rest.slice(2).join(" ");
			if (jsonPart) try {
				args = JSON.parse(jsonPart);
			} catch (e) {
				return `arguments are not valid JSON: ${e.message}`;
			}
			return bridge.callTool(id, tool, args, "user", deps.getDefaultMode()).then((outcome) => JSON.stringify(outcome, null, 2));
		}
		default: return `unknown subcommand "${sub}"\n\n${HELP}`;
	}
}
function withRecord(store, id, fn) {
	if (!id) return "missing <id>";
	try {
		const record = store.get(id);
		if (!record) return `no connector "${id}" in the registry`;
		return fn(record);
	} catch (e) {
		if (e instanceof UnknownConnectorError) return `no connector "${id}" in the registry`;
		throw e;
	}
}
function damageNotice(store) {
	return `REGISTRY DAMAGED — fail-closed: every connector is treated as nonexistent.\nreason: ${store.damageReason}\ncorrupt file preserved at: ${store.corruptFilePath}\nFix or remove it, then restart. The registry refuses writes until then.`;
}
function readImportSource(source) {
	if (source.trimStart().startsWith("{")) return source;
	return readFileSync(source, "utf8");
}

//#endregion
//#region src/surface/probe-detail.ts
const UNPROBED_CODE = "E_UNPROBED";
const UNKNOWN_OUTCOME_CODE = "E_UNKNOWN_OUTCOME";
const MISSING_CODE_CODE = "E_NO_CODE";
const SUGGESTIONS = {
	timeout: "The handshake did not answer in time — raise the probe timeout or check the server load, then probe again.",
	"connect-failed": "Nothing accepted the connection — start the server or fix the host:port, then probe again.",
	"host-unresolved": "The host name did not resolve — check DNS, or use an IP literal instead.",
	"bad-json": "The server answered, but not with a JSON-RPC response — point the connector at the initialize endpoint.",
	"rpc-error": "The server answered with a JSON-RPC error — read its message, fix the server, then probe again.",
	"process-exited": "The stdio child exited — check its command and arguments, then probe again.",
	"stdin-failed": "Writing to the stdio child failed — the process is gone or its stdin is closed.",
	"invalid-url": "The endpoint URL does not parse — fix the url field, then probe again.",
	"plaintext-blocked": "The endpoint is plain HTTP on a non-loopback host — move it behind TLS, or allowlist the host explicitly.",
	"unknown-connector": "No connector has this id — refresh the list; it may have been removed.",
	"connector-disabled": "The connector is disabled — enable it first, then probe.",
	"pending-confirmation": "The connector was imported and still awaits confirmation — confirm it, then probe.",
	"probe-failed": "The probe threw before a stable code existed — check the host log, then probe again.",
	[MISSING_CODE_CODE]: "The probe failed without reporting a code — check the server log, then probe again."
};
const UNKNOWN_CODE_HINT = "this build has no advice for it — treat the connector as down until the code is explained.";
/** Suggestion for a code, or null when this build cannot explain it. */
function suggestionFor(code) {
	const named = SUGGESTIONS[code];
	if (named !== void 0) return named;
	const http = /^http-(\d{3})$/.exec(code);
	if (http !== null) return `The server answered HTTP ${http[1]} — check the endpoint path, the auth and the method, then probe again.`;
	return null;
}
/**
* Project one probe outcome into a display detail. `lastSuccessAt` is the
* caller's own memory of the last good handshake (the cache holds only the
* newest outcome): a fresh success stamps it, a failure keeps the old stamp.
*/
function describeProbe(outcome, lastSuccessAt = null) {
	if (!outcome) return {
		phase: "unknown",
		code: UNPROBED_CODE,
		suggestion: "Nothing has probed this connector yet — run Probe to attempt one initialize handshake.",
		lastSuccessAt,
		checkedAt: null
	};
	const checkedAt = typeof outcome.at === "number" ? outcome.at : null;
	if (outcome.ok === true) return {
		phase: "ready",
		code: null,
		suggestion: "No action needed — the initialize handshake completed.",
		lastSuccessAt: checkedAt ?? lastSuccessAt,
		checkedAt
	};
	if (typeof outcome.ok !== "boolean") return {
		phase: "unknown",
		code: UNKNOWN_OUTCOME_CODE,
		suggestion: "The probe outcome carries no usable result — probe again; this build will not call it healthy.",
		lastSuccessAt,
		checkedAt
	};
	const code = typeof outcome.code === "string" && outcome.code !== "" ? outcome.code : MISSING_CODE_CODE;
	const suggestion = suggestionFor(code);
	if (suggestion === null) return {
		phase: "unknown",
		code,
		suggestion: `"${code}" is not a failure code this build understands — ${UNKNOWN_CODE_HINT}`,
		lastSuccessAt,
		checkedAt
	};
	return {
		phase: "down",
		code,
		suggestion,
		lastSuccessAt,
		checkedAt
	};
}

//#endregion
//#region src/surface/aggregate.ts
function sameText(haystack, needle) {
	return haystack.toLowerCase().includes(needle);
}
/**
* Join listing evidence with each connector's policy and apply the filters.
* Ordering is (connectorId, tool) so the same snapshot always renders the same
* table — an unstable order makes rows look like they 'jumped' between polls.
*/
function aggregateTools(connectors, tables, search = {}) {
	const policyById = /* @__PURE__ */ new Map();
	for (const connector of connectors) policyById.set(connector.id, connector);
	const query = typeof search.query === "string" ? search.query.trim().toLowerCase() : "";
	const onlyConnector = typeof search.connector === "string" ? search.connector : "";
	const onlyStatus = search.status === "allow" || search.status === "review" ? search.status : void 0;
	const rows = [];
	for (const table of tables) {
		const policy = policyById.get(table.connectorId);
		if (!policy || !policy.enabled) continue;
		if (onlyConnector !== "" && table.connectorId !== onlyConnector) continue;
		const toolNames = Object.keys(table.tools).sort();
		for (const tool of toolNames) {
			if (query !== "" && !sameText(tool, query)) continue;
			const annotations = table.tools[tool];
			const access = resolveToolAccess({
				permissionMode: policy.permissionMode,
				toolPermission: policy.toolPermissions?.[tool],
				trustReadOnlyHint: policy.trustReadOnlyHint
			}, annotations === void 0 ? { listed: true } : {
				listed: true,
				annotations
			});
			if (onlyStatus !== void 0 && access !== onlyStatus) continue;
			rows.push({
				connectorId: table.connectorId,
				tool,
				status: access,
				source: "tools/list",
				cachedAt: table.listedAt
			});
		}
	}
	rows.sort((a, b) => a.connectorId === b.connectorId ? a.tool.localeCompare(b.tool) : a.connectorId.localeCompare(b.connectorId));
	return rows;
}

//#endregion
//#region src/market/catalog.ts
const TRANSPORTS = new Set(["stdio", "streamable-http"]);
const AUTH_MODES = new Set(["none", "bearer"]);
const ENV_KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;
const HEADER_KEY = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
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
function str(value, max) {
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
function catalogText(value) {
	const rec = obj(value);
	if (!rec) return null;
	const out = {};
	for (const field of [
		"name",
		"summary",
		"description"
	]) {
		if (rec[field] === void 0 || rec[field] === null) continue;
		const text = str(rec[field], I18N_TEXT_MAX[field]);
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
		const text = catalogText(rec[key]);
		if (text) safeAssign(out, key, text);
	}
	return Object.keys(out).length > 0 ? out : null;
}
function normalizeEntry(raw) {
	const rec = obj(raw);
	if (!rec) return null;
	const id = sanitizeId(rec.id);
	if (!id) return null;
	const name$1 = str(rec.name, 128);
	const vendor = str(rec.vendor, 128);
	const summary = str(rec.summary, 320);
	const category = str(rec.category, 80);
	if (!name$1 || !vendor || !summary || !category) return null;
	const description = rec.description === void 0 || rec.description === null ? summary : str(rec.description, 8e3);
	if (description === null || description === "") return null;
	const transport = typeof rec.transport === "string" && TRANSPORTS.has(rec.transport) ? rec.transport : null;
	if (!transport) return null;
	const authRaw = rec.auth === void 0 || rec.auth === null ? "none" : rec.auth;
	if (typeof authRaw !== "string" || !AUTH_MODES.has(authRaw)) return null;
	const auth = authRaw;
	const tags = stringList(rec.tags, 40, 24);
	if (!tags) return null;
	const published = rec.published === void 0 || rec.published === null ? "" : str(rec.published, 40);
	if (published === null) return null;
	const homepage = rec.homepage === void 0 || rec.homepage === null || rec.homepage === "" ? "" : httpUrl(rec.homepage);
	if (homepage === null) return null;
	const i18n = i18nMap(rec.i18n);
	if (transport === "streamable-http") {
		const url = httpUrl(rec.url);
		if (!url) return null;
		const headers = stringMap(rec.headers, HEADER_KEY);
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
	const command = str(rec.command, 512);
	if (!command) return null;
	const args = stringList(rec.args, 512, MAX_LIST);
	if (!args) return null;
	if (/\s/.test(command) && args.length === 0) return null;
	const env = stringMap(rec.env, ENV_KEY);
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
/** Bundled + remote merge: same id is replaced by the remote entry, in place. */
function mergeCatalog(bundled, remote) {
	const out = [];
	const index = /* @__PURE__ */ new Map();
	for (const entry of bundled) {
		if (index.has(entry.id)) {
			out[index.get(entry.id)] = entry;
			continue;
		}
		index.set(entry.id, out.length);
		out.push(entry);
	}
	for (const entry of remote) {
		const at = index.get(entry.id);
		if (at === void 0) {
			index.set(entry.id, out.length);
			out.push(entry);
		} else out[at] = entry;
	}
	return out;
}
function categoryCounts(entries) {
	const counts = {};
	for (const entry of entries) safeAssign(counts, entry.category, (counts[entry.category] ?? 0) + 1);
	return counts;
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
	},
	{
		id: "healthvietnam",
		name: "Health Vietnam",
		vendor: "HealthVietnam",
		i18n: { zh: {
			name: "Health Vietnam 健康百科",
			summary: "免鉴权循证健康指南、WHO 亚太临床与营养计算器及 15 语种医疗健康知识图谱。",
			description: "Health Vietnam MCP 通过 streamable HTTP 提供免鉴权只读循证健康科普、16 个 WHO 亚太临床与营养计算器及 15 语种健康知识图谱；无需账号即可使用，仅作科普参考并请勿发送个人健康隐私数据。",
			tags: [
				"医疗健康",
				"营养",
				"远程"
			]
		} },
		summary: "Zero-auth medical guides, WHO Asia-Pacific clinical/nutrition calculators, and 15-language health knowledge graph.",
		description: "Health Vietnam MCP provides read-only evidence-based medical guides, WHO Asia-Pacific nutrition and clinical calculators, and a 15-language healthcare knowledge graph over streamable HTTP. No sign-in required; informational reference only (avoid sending PHI).",
		category: "知识检索",
		tags: [
			"health",
			"clinical",
			"remote"
		],
		featured: false,
		published: "2026-12-20",
		homepage: "https://github.com/healthvietnam/healthvietnam.com",
		transport: "streamable-http",
		url: "https://healthvietnam.com/mcp",
		auth: "none"
	}
]).entries;

//#endregion
//#region src/market/catalog-remote.ts
const DEFAULT_TIMEOUT_MS = 4e3;
const DEFAULT_MAX_BYTES = 512 * 1024;
function defaultCachePath() {
	return join(homedir(), ".dsh", "mcp-registry", "catalog-cache.json");
}
function defaultReadCacheFile(path) {
	try {
		return readFileSync(path, "utf8");
	} catch {
		return null;
	}
}
function defaultWriteCacheFile(path, data) {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, data, "utf8");
}
function readCache(path, url, reader) {
	const raw = reader(path);
	if (raw === null) return null;
	try {
		const value = JSON.parse(raw);
		if (!value || value.version !== 1 || value.url !== url) return null;
		if (typeof value.fetchedAt !== "number" || !Number.isFinite(value.fetchedAt)) return null;
		const checked = validateCatalog(value.entries);
		if (checked.entries.length === 0 && checked.dropped > 0) return null;
		return {
			version: 1,
			url,
			fetchedAt: value.fetchedAt,
			etag: typeof value.etag === "string" ? value.etag : "",
			entries: checked.entries
		};
	} catch {
		return null;
	}
}
function writeCache(path, record, writer) {
	try {
		writer(path, JSON.stringify(record));
	} catch {}
}
async function readLimited(response, maxBytes) {
	const header = response.headers?.get?.("content-length");
	if (header) {
		const declared = Number(header);
		if (Number.isFinite(declared) && declared > maxBytes) throw new Error(`remote catalog exceeds ${maxBytes} bytes`);
	}
	const body = response.body;
	if (body && typeof body.getReader === "function") {
		const reader = body.getReader();
		const chunks = [];
		let total = 0;
		try {
			for (;;) {
				const { done, value } = await reader.read();
				if (done) break;
				if (!value) continue;
				total += value.byteLength;
				if (total > maxBytes) {
					try {
						await reader.cancel();
					} catch {}
					throw new Error(`remote catalog exceeds ${maxBytes} bytes`);
				}
				chunks.push(value);
			}
		} finally {
			try {
				reader.releaseLock();
			} catch {}
		}
		const merged = new Uint8Array(total);
		let offset = 0;
		for (const chunk of chunks) {
			merged.set(chunk, offset);
			offset += chunk.byteLength;
		}
		return new TextDecoder().decode(merged);
	}
	const text = await response.text();
	if (new TextEncoder().encode(text).byteLength > maxBytes) throw new Error(`remote catalog exceeds ${maxBytes} bytes`);
	return text;
}
/** Fetch one remote catalog. 304 returns notModified with an empty entries array. */
async function fetchRemoteCatalog(url, options = {}) {
	const timeoutMs = Number.isFinite(options.timeoutMs) && (options.timeoutMs ?? 0) > 0 ? options.timeoutMs : DEFAULT_TIMEOUT_MS;
	const maxBytes = Number.isFinite(options.maxBytes) && (options.maxBytes ?? 0) > 0 ? options.maxBytes : DEFAULT_MAX_BYTES;
	const fetchImpl = options.fetchImpl ?? globalThis.fetch;
	if (typeof fetchImpl !== "function") throw new Error("fetch is not available in this host");
	const controller = new AbortController();
	let timer;
	const timeout = new Promise((_, reject) => {
		timer = setTimeout(() => {
			controller.abort();
			reject(/* @__PURE__ */ new Error(`remote catalog request timed out after ${timeoutMs}ms`));
		}, timeoutMs);
	});
	const run = async () => {
		const headers = { accept: "application/json" };
		if (options.etag) headers["if-none-match"] = options.etag;
		const response = await fetchImpl(url, {
			method: "GET",
			headers,
			signal: controller.signal
		});
		if (response.status === 304) return {
			entries: [],
			dropped: 0,
			etag: options.etag ?? "",
			notModified: true
		};
		if (!response.ok) throw new Error(`remote catalog request failed: HTTP ${response.status}`);
		const text = await readLimited(response, maxBytes);
		let raw;
		try {
			raw = JSON.parse(text);
		} catch {
			throw new Error("remote catalog is not valid JSON");
		}
		const checked = validateCatalog(raw);
		return {
			entries: checked.entries,
			dropped: checked.dropped,
			notModified: false,
			etag: response.headers?.get?.("etag") ?? ""
		};
	};
	try {
		return await Promise.race([run(), timeout]);
	} finally {
		if (timer !== void 0) clearTimeout(timer);
	}
}
/**
* Resolve the catalog shown by the console: bundled by default, merged with a
* configured remote source when reachable. Any remote failure falls back to
* bundled entries and carries a readable error (retryable from the UI).
*/
async function resolveCatalog(options = {}) {
	const bundled = [...BUNDLED_CATALOG];
	const url = (options.url ?? "").trim();
	if (url === "") return {
		entries: bundled,
		source: "bundled",
		fetchedAt: null,
		etag: "",
		error: null,
		dropped: 0,
		cached: false
	};
	const cachePath = options.cachePath ?? defaultCachePath();
	const readFile = options.readCacheFile ?? defaultReadCacheFile;
	const writeFile = options.writeCacheFile ?? defaultWriteCacheFile;
	const now = options.now ?? Date.now;
	const cached = readCache(cachePath, url, readFile);
	try {
		const remote = await fetchRemoteCatalog(url, {
			timeoutMs: options.timeoutMs,
			maxBytes: options.maxBytes,
			fetchImpl: options.fetchImpl,
			etag: cached?.etag ?? ""
		});
		if (remote.notModified) {
			if (!cached) throw new Error("remote catalog returned 304 without a usable cache");
			return {
				entries: mergeCatalog(bundled, cached.entries),
				source: "remote",
				fetchedAt: cached.fetchedAt,
				etag: cached.etag,
				error: null,
				dropped: 0,
				cached: true
			};
		}
		const fetchedAt = now();
		writeCache(cachePath, {
			version: 1,
			url,
			etag: remote.etag,
			fetchedAt,
			entries: remote.entries
		}, writeFile);
		return {
			entries: mergeCatalog(bundled, remote.entries),
			source: "remote",
			fetchedAt,
			etag: remote.etag,
			error: null,
			dropped: remote.dropped,
			cached: false
		};
	} catch (error) {
		return {
			entries: bundled,
			source: "bundled",
			fetchedAt: null,
			etag: "",
			error: error instanceof Error ? error.message : String(error),
			dropped: 0,
			cached: false
		};
	}
}

//#endregion
//#region src/surface/http.ts
const API_PREFIX = "/mcp-registry/api";
function writeJson(res, status, body) {
	res.writeHead(status, { "content-type": "application/json" });
	res.end(JSON.stringify(body));
}
function envelopeOk(value) {
	return {
		ok: true,
		value
	};
}
function envelopeError(code, message) {
	return {
		ok: false,
		error: {
			code,
			message
		}
	};
}
async function readJsonBody(req, maxBytes = 262144) {
	const chunks = [];
	let bytes = 0;
	for await (const chunk of req) {
		const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
		bytes += buffer.length;
		if (bytes > maxBytes) throw new Error("request body too large");
		chunks.push(buffer);
	}
	const text = Buffer.concat(chunks).toString("utf8");
	if (text === "") return {};
	return JSON.parse(text);
}
function registerMcpRegistryGateway(ctx, deps) {
	const webServer = ctx.get?.("webServer");
	if (!webServer || typeof webServer.register !== "function") return void 0;
	const { store, bridge } = deps;
	return webServer.register({
		kind: "prefix",
		path: API_PREFIX,
		handler: async (reqRaw, resRaw) => {
			const res = resRaw;
			const req = reqRaw;
			try {
				if (req.method !== "POST") {
					writeJson(res, 405, envelopeError("method-not-allowed", "POST only"));
					return;
				}
				const origin = req.headers.origin;
				if (origin) {
					let originHost;
					try {
						originHost = new URL(String(origin)).host;
					} catch {
						writeJson(res, 400, envelopeError("invalid-origin", "invalid Origin header"));
						return;
					}
					if (!req.headers.host || originHost !== String(req.headers.host)) {
						writeJson(res, 403, envelopeError("origin-not-allowed", "same-origin requests only"));
						return;
					}
				}
				if (!String(req.headers["content-type"] || "").toLowerCase().startsWith("application/json")) {
					writeJson(res, 415, envelopeError("content-type-not-supported", "application/json required"));
					return;
				}
				const pathname = new URL(req.url ?? "/", "http://dsh.internal").pathname;
				const method = pathname.startsWith(`${API_PREFIX}/`) ? pathname.slice(`${API_PREFIX}/`.length) : "";
				if (method === "" || method.includes("/")) {
					writeJson(res, 404, envelopeError("not-found", "unknown mcp-registry API method"));
					return;
				}
				const body = await readJsonBody(req);
				const id = typeof body.id === "string" ? body.id : "";
				if (method === "status") {
					if (store.isDamaged()) {
						writeJson(res, 200, envelopeOk({
							enabled: deps.getEnabled(),
							damaged: true,
							damageReason: store.damageReason,
							corruptFile: store.corruptFilePath,
							connectors: []
						}));
						return;
					}
					writeJson(res, 200, envelopeOk({
						enabled: deps.getEnabled(),
						connectors: store.list().map((c) => ({
							...publicView(c),
							probe: bridge.probeCache.get(c.id) ?? null
						}))
					}));
					return;
				}
				if (method === "catalog" || method === "catalog-refresh") {
					const resolved = await (deps.resolveCatalog ?? resolveCatalog)({ url: deps.getCatalogUrl?.() ?? "" });
					writeJson(res, 200, envelopeOk({
						entries: resolved.entries,
						categories: categoryCounts(resolved.entries),
						source: resolved.source,
						fetchedAt: resolved.fetchedAt,
						error: resolved.error,
						dropped: resolved.dropped,
						cached: resolved.cached,
						refreshed: method === "catalog-refresh"
					}));
					return;
				}
				if (method === "probe") {
					if (!id) {
						writeJson(res, 400, envelopeError("invalid-id", "id is required"));
						return;
					}
					const outcome = await bridge.probe(id);
					writeJson(res, 200, envelopeOk({
						outcome,
						detail: describeProbe(outcome, bridge.lastSuccessAt.get(id) ?? null)
					}));
					return;
				}
				if (method === "confirm" || method === "enable" || method === "disable") {
					if (!id) {
						writeJson(res, 400, envelopeError("invalid-id", "id is required"));
						return;
					}
					writeJson(res, 200, envelopeOk({ connector: publicView(method === "confirm" ? store.confirm(id) : store.setEnabled(id, method === "enable")) }));
					return;
				}
				if (method === "add") {
					if (!id) {
						writeJson(res, 400, envelopeError("invalid-id", "id is required"));
						return;
					}
					const connector = body.connector && typeof body.connector === "object" && !Array.isArray(body.connector) ? body.connector : body;
					writeJson(res, 200, envelopeOk({ connector: publicView(store.add({
						id: body.id,
						connector
					}, { plainHttpAllowlist: deps.getPlainHttpAllowlist() })) }));
					return;
				}
				if (method === "remove") {
					if (!id) {
						writeJson(res, 400, envelopeError("invalid-id", "id is required"));
						return;
					}
					store.remove(id);
					bridge.forget(id);
					writeJson(res, 200, envelopeOk({ removed: id }));
					return;
				}
				if (method === "tools") {
					if (!id) {
						writeJson(res, 400, envelopeError("invalid-id", "id is required"));
						return;
					}
					writeJson(res, 200, envelopeOk({ tools: (await bridge.listTools(id)).map((t) => ({
						name: t.name,
						description: t.description ?? "",
						annotations: t.annotations ?? {}
					})) }));
					return;
				}
				if (method === "tools-search") {
					writeJson(res, 200, envelopeOk({ rows: aggregateTools(store.list().map((c) => ({
						id: c.id,
						enabled: c.enabled,
						permissionMode: c.permissionMode,
						trustReadOnlyHint: c.trustReadOnlyHint,
						toolPermissions: c.toolPermissions
					})), bridge.cachedToolTables(), {
						query: typeof body.query === "string" ? body.query : "",
						connector: typeof body.connector === "string" ? body.connector : void 0,
						status: body.status === "allow" || body.status === "review" ? body.status : void 0
					}) }));
					return;
				}
				if (method === "policy") {
					if (!id) {
						writeJson(res, 400, envelopeError("invalid-id", "id is required"));
						return;
					}
					const patch = {};
					if (body.permissionMode === "review-all" || body.permissionMode === "allowlist" || body.permissionMode === "allow-all") patch.permissionMode = body.permissionMode;
					if (typeof body.trustReadOnlyHint === "boolean") patch.trustReadOnlyHint = body.trustReadOnlyHint;
					if (body.toolPermissions && typeof body.toolPermissions === "object" && !Array.isArray(body.toolPermissions) && Object.keys(body.toolPermissions).length > 0) {
						const map = {};
						for (const [k, v] of Object.entries(body.toolPermissions)) if ((v === "allow" || v === "review") && k.trim()) map[k.trim()] = v;
						patch.toolPermissions = map;
					}
					if (typeof body.grant === "string" && body.grant.trim()) {
						const next = { ...store.get(id)?.toolPermissions ?? {} };
						next[body.grant.trim()] = "allow";
						patch.toolPermissions = next;
					}
					if (typeof body.revoke === "string" && body.revoke.trim()) {
						const next = { ...store.get(id)?.toolPermissions ?? {} };
						const target = body.revoke.trim();
						for (const key of Object.keys(next)) if (key === target || target === "*") delete next[key];
						patch.toolPermissions = next;
					}
					writeJson(res, 200, envelopeOk({ connector: publicView(store.updatePolicy(id, patch)) }));
					return;
				}
				if (method === "import") {
					const json = typeof body.json === "string" ? body.json : "";
					if (!json.trim()) {
						writeJson(res, 400, envelopeError("empty-json", "json is required"));
						return;
					}
					const { records } = importMcpJson(json, {
						now: Date.now(),
						plainHttpAllowlist: deps.getPlainHttpAllowlist()
					});
					for (const record of records) store.upsert(record);
					writeJson(res, 200, envelopeOk({ imported: records.map((r) => ({
						id: r.id,
						transport: r.transport,
						target: redactTarget(r)
					})) }));
					return;
				}
				if (method === "export") {
					writeJson(res, 200, envelopeOk({ json: exportMcpJson(store.list(), { includeSecrets: false }) }));
					return;
				}
				if (method === "call") {
					const tool = typeof body.tool === "string" ? body.tool : "";
					if (!id || !tool) {
						writeJson(res, 400, envelopeError("invalid-args", "id and tool are required"));
						return;
					}
					const args = body.args && typeof body.args === "object" && !Array.isArray(body.args) ? body.args : {};
					writeJson(res, 200, envelopeOk({ outcome: await bridge.callTool(id, tool, args, "user", "review-all") }));
					return;
				}
				writeJson(res, 404, envelopeError("not-found", `unknown mcp-registry API method "${method}"`));
			} catch (error) {
				if (error instanceof McpImportError) {
					writeJson(res, 400, envelopeError(`import-${error.code}`, `[${error.connectorId}] ${error.message}`));
					return;
				}
				if (error instanceof UnknownConnectorError) {
					writeJson(res, 404, envelopeError("unknown-connector", error.message));
					return;
				}
				if (error instanceof DamagedRegistryError) {
					writeJson(res, 409, envelopeError("registry-damaged", error.message));
					return;
				}
				if (error instanceof McpRecordError) {
					writeJson(res, 400, envelopeError(error.code, error.message));
					return;
				}
				if (error instanceof McpTransportError) {
					writeJson(res, error.code === "unknown-connector" ? 404 : 400, envelopeError(error.code, error.message));
					return;
				}
				const e = error;
				const message = error instanceof Error ? error.message : String(error);
				writeJson(res, 500, envelopeError(e?.code || "internal", message));
			}
		}
	});
}

//#endregion
//#region src/index.ts
const name = "dsh-mcp-registry";
const inject = [
	"tools",
	"commands",
	"systemPrompt"
];
const Config = Config$1;
function resolveConfig(config) {
	return {
		enabled: config.enabled !== false,
		defaultPermissionMode: normalizePermissionMode(config.defaultPermissionMode),
		probeTimeoutMs: clampNumber(config.probeTimeoutMs, 200, 3e4, 3e3),
		lazyNativeTools: config.lazyNativeTools === true,
		lazyEagerIndex: config.lazyEagerIndex !== false,
		lazyKeepAlways: normalizeKeepAlways(config.lazyKeepAlways),
		lazyDescriptionLimit: clampNumber(config.lazyDescriptionLimit, 20, 2e3, 160),
		plainHttpAllowlist: normalizeAllowlist(config.plainHttpAllowlist),
		catalogUrl: normalizeCatalogUrl(config.catalogUrl)
	};
}
function normalizeCatalogUrl(value) {
	return typeof value === "string" ? value.trim() : "";
}
/** Coerce the keep-always list to a deduped array of non-empty strings. */
function normalizeKeepAlways(value) {
	if (!Array.isArray(value)) return [
		"bash",
		"read",
		"write",
		"edit",
		"glob",
		"grep"
	];
	const seen = /* @__PURE__ */ new Set();
	for (const item of value) if (typeof item === "string" && item) seen.add(item);
	return [...seen];
}
function clampNumber(value, min, max, fallback) {
	const n = typeof value === "string" ? Number(value) : value;
	if (typeof n !== "number" || !Number.isFinite(n)) return fallback;
	return Math.min(max, Math.max(min, Math.round(n)));
}
function apply(ctx, config = {}) {
	const rootDir = join(homedir(), ".dsh", "mcp-registry");
	const store = new RegistryStore(realStoreIo(), { dir: rootDir });
	store.load();
	const cfg = {
		get enabled() {
			return resolveConfig(config).enabled;
		},
		get defaultPermissionMode() {
			return resolveConfig(config).defaultPermissionMode;
		},
		get probeTimeoutMs() {
			return resolveConfig(config).probeTimeoutMs;
		},
		get lazyNativeTools() {
			return resolveConfig(config).lazyNativeTools;
		},
		get lazyEagerIndex() {
			return resolveConfig(config).lazyEagerIndex;
		},
		get lazyKeepAlways() {
			return resolveConfig(config).lazyKeepAlways;
		},
		get lazyDescriptionLimit() {
			return resolveConfig(config).lazyDescriptionLimit;
		},
		get plainHttpAllowlist() {
			return resolveConfig(config).plainHttpAllowlist;
		},
		get catalogUrl() {
			return resolveConfig(config).catalogUrl;
		}
	};
	const bridge = new McpBridge(store, {
		getProbeTimeoutMs: () => cfg.probeTimeoutMs,
		getPlainHttpAllowlist: () => cfg.plainHttpAllowlist
	});
	ctx.effect?.(() => bridge.closeAll());
	const lazyOpts = {
		isEnabled: () => cfg.enabled && cfg.lazyNativeTools,
		keepAlways: () => cfg.lazyKeepAlways,
		descriptionLimit: () => cfg.lazyDescriptionLimit,
		eagerIndex: () => cfg.lazyEagerIndex
	};
	const lazy = new NativeToolLazyLoader(lazyOpts);
	const registerTool = (tool) => {
		const dispose = ctx.tools.register(tool);
		ctx.effect?.(() => dispose);
	};
	registerTool(createStatusTool(store, bridge));
	registerTool(createListToolsTool(bridge));
	registerTool(createBridgeTool(bridge, () => cfg.defaultPermissionMode));
	registerTool(createDiscoverTool(lazy, lazyOpts));
	registerTool(createActivateTool(lazy, lazyOpts));
	if (typeof ctx.on === "function") {
		const assembleDispose = ctx.on("system-prompt/assemble", (assembly, context, next) => {
			return next().then((assembled) => lazy.project(assembled, context ?? {}));
		});
		if (typeof assembleDispose === "function") ctx.effect?.(() => assembleDispose);
	}
	if (ctx.systemPrompt && typeof ctx.systemPrompt.section === "function") {
		let guideOrder = 3100;
		try {
			guideOrder = ctx.systemPrompt.getSectionOrder?.("MCP_SERVERS") ?? 3100;
		} catch {}
		const sectionDispose = ctx.systemPrompt.section({
			name: "dsh-mcp-registry:discovery-guide",
			order: guideOrder,
			text: (context) => {
				const ctxLike = context ?? {};
				let connectors = [];
				try {
					connectors = store.list().filter((c) => c.enabled && !c.pendingConfirmation).map((c) => ({
						id: c.id,
						name: c.name
					}));
				} catch {}
				let nativeIndex = [];
				const lazyEnabled = lazyOpts.isEnabled();
				if (lazyEnabled && lazyOpts.eagerIndex()) {
					const scope = scopeKeyOf(ctxLike.agent ?? ctxLike.scope);
					let visible;
					try {
						visible = ctx.tools.schemas?.(ctxLike.agent) ?? [];
					} catch {
						visible = [];
					}
					nativeIndex = visible.length > 0 ? lazy.nativeIndex(scope, visible) : lazy.discover(scope).map((r) => ({
						name: r.name,
						summary: r.description
					}));
				}
				return buildDiscoveryGuide({
					registryEnabled: cfg.enabled,
					lazyEnabled,
					connectors,
					nativeIndex
				});
			}
		});
		if (typeof sectionDispose === "function") ctx.effect?.(() => sectionDispose);
	}
	const commandDispose = registerMcpRegCommand(ctx, {
		store,
		bridge,
		getDefaultMode: () => cfg.defaultPermissionMode,
		getPlainHttpAllowlist: () => cfg.plainHttpAllowlist
	});
	if (commandDispose !== void 0) ctx.effect?.(() => commandDispose);
	if (typeof ctx.provide === "function") {
		const disposeProvide = ctx.provide("dsh-mcp-registry", {
			status() {
				if (store.isDamaged()) return {
					damaged: true,
					reason: store.damageReason
				};
				return {
					enabled: cfg.enabled,
					connectors: store.list().map((c) => publicView(c))
				};
			},
			listAuthorized(consumerId) {
				if (!cfg.enabled || store.isDamaged()) return [];
				return store.list().filter((c) => c.enabled && !c.pendingConfirmation && (c.permissionMode === "allowlist" || c.permissionMode === "allow-all")).map((c) => publicView(c));
			}
		});
		if (typeof disposeProvide === "function") ctx.effect?.(() => disposeProvide);
	}
	const dynamicInject = ctx.inject;
	const gatewayDeps = {
		store,
		bridge,
		getEnabled: () => cfg.enabled,
		getPlainHttpAllowlist: () => cfg.plainHttpAllowlist,
		getCatalogUrl: () => cfg.catalogUrl
	};
	if (typeof dynamicInject === "function") dynamicInject.call(ctx, ["webServer"], (sctx) => {
		const gatewayDispose = registerMcpRegistryGateway(sctx, gatewayDeps);
		if (typeof gatewayDispose === "function") ctx.effect?.(() => gatewayDispose);
	});
	else {
		const gatewayDispose = registerMcpRegistryGateway(ctx, gatewayDeps);
		if (typeof gatewayDispose === "function") ctx.effect?.(() => gatewayDispose);
	}
}
/**
* Real filesystem IO, isolated here so everything else (and every test) runs
* against the injected StoreFileIo interface instead of node:fs.
*/
function realStoreIo() {
	return {
		readFile: (path) => {
			try {
				return fs.readFileSync(path, "utf8");
			} catch {
				return null;
			}
		},
		writeFile: (path, data) => fs.writeFileSync(path, data, "utf8"),
		rename: (src, dst) => fs.renameSync(src, dst),
		rmIfExists: (path) => {
			try {
				fs.rmSync(path, { force: true });
			} catch {}
		},
		mkdirp: (path) => fs.mkdirSync(path, { recursive: true }),
		listDir: (path) => {
			try {
				return fs.readdirSync(path);
			} catch {
				return [];
			}
		},
		rm: (path) => fs.rmSync(path, { force: true }),
		exists: (path) => fs.existsSync(path)
	};
}

//#endregion
export { Config, apply, inject, name, resolveConfig };