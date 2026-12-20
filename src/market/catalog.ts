/**
 * Built-in MCP connector catalog and its pure data helpers.
 *
 * This module is host-side (no DOM). Remote catalogs pass through the same
 * validateCatalog gate as BUNDLED_CATALOG before any expensive probe or store
 * write. Entries are descriptors only: tokens are supplied at connect time.
 */
import { sanitizeId, safeAssign } from '../core/ids.ts'
import type { ConnectorTransport } from '../core/model.ts'

export type CatalogAuth = 'none' | 'bearer'

/** Per-locale catalog copy. Every field is optional and falls back on its own. */
export interface CatalogText {
  name?: string
  summary?: string
  description?: string
  tags?: string[]
}

export interface CatalogEntry {
  id: string
  name: string
  vendor: string
  summary: string
  description: string
  category: string
  tags: string[]
  featured: boolean
  published: string
  homepage: string
  transport: ConnectorTransport
  url: string
  command: string
  args: string[]
  headers: Record<string, string>
  auth: CatalogAuth
  env: Record<string, string>
  /** Optional translations keyed by locale tag (e.g. `zh`, `zh-CN`, `ja`). Missing fields read the top-level copy. */
  i18n?: Record<string, CatalogText>
}

/** Raw connector shape accepted by RegistryStore.add (normalization stays in core/model). */
export interface CatalogConnectorDraft {
  name: string
  transport: ConnectorTransport
  url: string
  command: string
  args: string[]
  env: Record<string, string>
  headers: Record<string, string>
  authType: CatalogAuth
  authToken: string
}

export interface CatalogQuery {
  query?: string
  category?: string
}

const TRANSPORTS = new Set<string>(['stdio', 'streamable-http'])
const AUTH_MODES = new Set<string>(['none', 'bearer'])
const ENV_KEY = /^[A-Za-z_][A-Za-z0-9_]*$/
const HEADER_KEY = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/
const MAX_ENTRIES = 512
const MAX_LIST = 64
const LOCALE_KEY = /^[a-z]{2}(-[A-Z]{2})?$/
const I18N_MAX_LOCALES = 64
const I18N_TEXT_MAX = { name: 80, summary: 320, description: 4000 } as const
const I18N_TAG_ITEM_MAX = 64
const I18N_TAG_LIST_MAX = 64

function obj(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function str(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length <= max ? trimmed : null
}

function stringMap(value: unknown, keyPattern: RegExp): Record<string, string> | null {
  if (value === undefined || value === null) return {}
  const record = obj(value)
  if (!record) return null
  const keys = Object.keys(record)
  if (keys.length > MAX_LIST) return null
  const out: Record<string, string> = {}
  for (const key of keys) {
    if (!keyPattern.test(key)) return null
    const val = record[key]
    if (typeof val !== 'string' || val.length > 4096) return null
    safeAssign(out, key, val)
  }
  return out
}

function stringList(value: unknown, itemMax: number, listMax: number): string[] | null {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value) || value.length > listMax) return null
  const out: string[] = []
  for (const item of value) {
    if (typeof item !== 'string') return null
    const trimmed = item.trim()
    if (trimmed === '' || trimmed.length > itemMax) return null
    out.push(trimmed)
  }
  return out
}

function httpUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (trimmed === '' || trimmed.length > 2048) return null
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? trimmed : null
  } catch {
    return null
  }
}

/** Normalize one locale bucket: invalid or over-limit fields are dropped, never the entry. */
function catalogText(value: unknown): CatalogText | null {
  const rec = obj(value)
  if (!rec) return null
  const out: CatalogText = {}
  for (const field of ['name', 'summary', 'description'] as const) {
    if (rec[field] === undefined || rec[field] === null) continue
    const text = str(rec[field], I18N_TEXT_MAX[field])
    if (text !== null && text !== '') out[field] = text
  }
  if (rec.tags !== undefined && rec.tags !== null) {
    const tags = stringList(rec.tags, I18N_TAG_ITEM_MAX, I18N_TAG_LIST_MAX)
    if (tags !== null && tags.length > 0) out.tags = tags
  }
  return Object.keys(out).length > 0 ? out : null
}

/** Normalize the optional i18n map. Bad locale keys/buckets are skipped silently. */
function i18nMap(value: unknown): Record<string, CatalogText> | null {
  const rec = obj(value)
  if (!rec) return null
  const out: Record<string, CatalogText> = {}
  for (const key of Object.keys(rec)) {
    if (Object.keys(out).length >= I18N_MAX_LOCALES) break
    if (!LOCALE_KEY.test(key)) continue
    const text = catalogText(rec[key])
    if (text) safeAssign(out, key, text)
  }
  return Object.keys(out).length > 0 ? out : null
}

function normalizeEntry(raw: unknown): CatalogEntry | null {
  const rec = obj(raw)
  if (!rec) return null
  const id = sanitizeId(rec.id)
  if (!id) return null
  const name = str(rec.name, 128)
  const vendor = str(rec.vendor, 128)
  const summary = str(rec.summary, 320)
  const category = str(rec.category, 80)
  if (!name || !vendor || !summary || !category) return null
  const description = rec.description === undefined || rec.description === null ? summary : str(rec.description, 8000)
  if (description === null || description === '') return null
  const transport = typeof rec.transport === 'string' && TRANSPORTS.has(rec.transport) ? rec.transport as ConnectorTransport : null
  if (!transport) return null
  const authRaw = rec.auth === undefined || rec.auth === null ? 'none' : rec.auth
  if (typeof authRaw !== 'string' || !AUTH_MODES.has(authRaw)) return null
  const auth = authRaw as CatalogAuth
  const tags = stringList(rec.tags, 40, 24)
  if (!tags) return null
  const published = rec.published === undefined || rec.published === null ? '' : str(rec.published, 40)
  if (published === null) return null
  const homepage = rec.homepage === undefined || rec.homepage === null || rec.homepage === '' ? '' : httpUrl(rec.homepage)
  if (homepage === null) return null
  const i18n = i18nMap(rec.i18n)

  if (transport === 'streamable-http') {
    const url = httpUrl(rec.url)
    if (!url) return null
    const headers = stringMap(rec.headers, HEADER_KEY)
    if (!headers) return null
    return {
      id, name, vendor, summary, description, category, tags,
      featured: rec.featured === true, published, homepage, transport,
      url, command: '', args: [], headers, auth, env: {},
      ...(i18n ? { i18n } : {}),
    }
  }

  const command = str(rec.command, 512)
  if (!command) return null
  const args = stringList(rec.args, 512, MAX_LIST)
  if (!args) return null
  if (/\s/.test(command) && args.length === 0) return null
  const env = stringMap(rec.env, ENV_KEY)
  if (!env) return null
  return {
    id, name, vendor, summary, description, category, tags,
    featured: rec.featured === true, published, homepage, transport,
    url: '', command, args, headers: {}, auth, env,
    ...(i18n ? { i18n } : {}),
  }
}

/** Validate untrusted catalog input. Malformed or duplicate-id entries are dropped and counted. */
export function validateCatalog(raw: unknown): { entries: CatalogEntry[]; dropped: number } {
  const root = obj(raw)
  const list = Array.isArray(raw) ? raw : Array.isArray(root?.entries) ? root.entries as unknown[] : []
  if (list.length > MAX_ENTRIES) return { entries: [], dropped: list.length }
  const entries: CatalogEntry[] = []
  const seen = new Set<string>()
  let dropped = 0
  for (const item of list) {
    const entry = normalizeEntry(item)
    if (!entry || seen.has(entry.id)) { dropped += 1; continue }
    seen.add(entry.id)
    entries.push(entry)
  }
  return { entries, dropped }
}

/** Bundled + remote merge: same id is replaced by the remote entry, in place. */
export function mergeCatalog(bundled: readonly CatalogEntry[], remote: readonly CatalogEntry[]): CatalogEntry[] {
  const out: CatalogEntry[] = []
  const index = new Map<string, number>()
  for (const entry of bundled) {
    if (index.has(entry.id)) { out[index.get(entry.id)!] = entry; continue }
    index.set(entry.id, out.length)
    out.push(entry)
  }
  for (const entry of remote) {
    const at = index.get(entry.id)
    if (at === undefined) { index.set(entry.id, out.length); out.push(entry) }
    else out[at] = entry
  }
  return out
}

export function categoryCounts(entries: readonly CatalogEntry[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const entry of entries) safeAssign(counts, entry.category, (counts[entry.category] ?? 0) + 1)
  return counts
}

export function listCatalog(entries: readonly CatalogEntry[], options: CatalogQuery = {}): CatalogEntry[] {
  const query = (options.query ?? '').trim().toLowerCase()
  const category = (options.category ?? '').trim()
  return entries.filter((entry) => {
    if (category !== '' && category !== 'all' && entry.category !== category) return false
    if (query === '') return true
    const haystack = [entry.name, entry.vendor, entry.summary, entry.description, entry.category, ...entry.tags].join(' ').toLowerCase()
    return haystack.includes(query)
  })
}

export function isConnectable(entry: Pick<CatalogEntry, 'auth' | 'transport' | 'url' | 'command'> | null | undefined): boolean {
  if (!entry) return false
  if (entry.auth !== 'none' && entry.auth !== 'bearer') return false
  if (entry.transport === 'streamable-http') return httpUrl(entry.url) !== null
  if (entry.transport === 'stdio') return typeof entry.command === 'string' && entry.command.trim() !== ''
  return false
}

/** Map a validated catalog entry to the raw connector draft consumed by add. */
export function entryToConnector(entry: CatalogEntry, token = ''): CatalogConnectorDraft {
  return {
    name: entry.name,
    transport: entry.transport,
    url: entry.url,
    command: entry.command,
    args: [...entry.args],
    env: { ...entry.env },
    headers: { ...entry.headers },
    authType: entry.auth,
    authToken: entry.auth === 'bearer' ? token : '',
  }
}

export const BUNDLED_CATALOG: readonly CatalogEntry[] = validateCatalog([
  {
    id: 'filesystem', name: 'Filesystem', vendor: 'Model Context Protocol',
    i18n: { zh: { name: '文件系统', summary: '在明确允许的目录内读取、搜索和编辑文件。', description: '官方本地文件系统 MCP 服务器。通过 npx 运行，提供文件读取、写入、目录浏览与搜索，所有操作仅限参数指定的目录。', tags: ['文件', '本地', '官方'] } },
    summary: 'Read, search and edit files inside directories you explicitly allow.',
    description: 'Official local filesystem MCP server. It runs through npx and exposes file reads, writes, directory listing and search bounded to the directories passed as arguments.',
    category: '开发工具', tags: ['files', 'local', 'official'], featured: true,
    published: '2026-12-17', homepage: 'https://github.com/modelcontextprotocol/servers',
    transport: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem', '.'], auth: 'none',
  },
  {
    id: 'memory', name: 'Memory', vendor: 'Model Context Protocol',
    i18n: { zh: { name: '记忆', summary: '跨会话保留的持久化知识图谱记忆。', description: '官方知识图谱记忆服务器。在本地存储实体、关系与观察记录，后续会话无需重述上下文即可回忆。', tags: ['记忆', '知识图谱', '官方'] } },
    summary: 'Persistent knowledge graph memory that survives across conversations.',
    description: 'Official knowledge-graph memory server. Store entities, relations and observations locally so later sessions can recall them without restating context.',
    category: '效率工具', tags: ['memory', 'knowledge-graph', 'official'], featured: true,
    published: '2026-12-17', homepage: 'https://github.com/modelcontextprotocol/servers',
    transport: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-memory'], auth: 'none',
  },
  {
    id: 'sequential-thinking', name: 'Sequential Thinking', vendor: 'Model Context Protocol',
    i18n: { zh: { name: '顺序思考', summary: '可修订、可分支的结构化逐步推理。', description: '官方顺序思考服务器。将难题拆解为带编号的思考步骤，修订先前的步骤，并在给出最终答案前探索替代分支。', tags: ['推理', '规划', '官方'] } },
    summary: 'Structured step-by-step reasoning with revision and branching.',
    description: 'Official sequential thinking server. Break a hard problem into numbered thoughts, revise earlier steps, and explore alternative branches before committing to an answer.',
    category: '效率工具', tags: ['reasoning', 'planning', 'official'], featured: false,
    published: '2026-12-17', homepage: 'https://github.com/modelcontextprotocol/servers',
    transport: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-sequential-thinking'], auth: 'none',
  },
  {
    id: 'playwright', name: 'Playwright', vendor: 'Microsoft',
    i18n: { zh: { name: 'Playwright 浏览器', summary: '驱动真实浏览器：导航、检查页面、点击、输入和截图。', description: 'Playwright MCP 通过无障碍快照为智能体提供浏览器自动化能力。适用于验证 Web 界面、复现点击和提取页面状态，无需脆弱的 CSS 选择器。', tags: ['浏览器', '测试', '自动化'] } },
    summary: 'Drive a real browser: navigate, inspect pages, click, type and screenshot.',
    description: 'Playwright MCP gives agents browser automation through accessibility snapshots. Useful for verifying web UIs, reproducing clicks and extracting page state without fragile selectors.',
    category: '开发工具', tags: ['browser', 'testing', 'automation'], featured: false,
    published: '2026-12-17', homepage: 'https://github.com/microsoft/playwright-mcp',
    transport: 'stdio', command: 'npx', args: ['-y', '@playwright/mcp@latest'], auth: 'none',
  },
  {
    id: 'context7', name: 'Context7', vendor: 'Upstash',
    i18n: { zh: { name: 'Context7 文档', summary: '为编程智能体提供最新的库文档与代码示例。', description: 'Context7 解析库名称并返回当前文档与代码片段，减少基于过时训练数据得出的回答。此预设使用托管的 streamable HTTP 端点；基本使用无需账号。', tags: ['文档', '编程', '远程'] } },
    summary: 'Up-to-date library documentation and code examples for coding agents.',
    description: 'Context7 resolves a library name and returns current documentation and snippets, reducing answers built on stale training data. This preset uses the hosted streamable HTTP endpoint; no account is required for basic use.',
    category: '知识检索', tags: ['docs', 'coding', 'remote'], featured: true,
    published: '2026-12-17', homepage: 'https://context7.com',
    transport: 'streamable-http', url: 'https://mcp.context7.com/mcp', auth: 'none',
  },
  {
    id: 'deepwiki', name: 'DeepWiki', vendor: 'Devin',
    i18n: { zh: { name: 'DeepWiki 仓库百科', summary: '就任意公开 GitHub 仓库提问，并阅读生成的文档。', description: 'DeepWiki MCP 将 GitHub 仓库映射为可搜索的生成式文档与有源码依据的回答。托管端点通过 streamable HTTP 运行，基本查询无需令牌。', tags: ['GitHub', '文档', '远程'] } },
    summary: 'Ask questions about any public GitHub repository and read generated docs.',
    description: 'DeepWiki MCP maps a GitHub repository to searchable generated documentation and source-grounded answers. The hosted endpoint runs over streamable HTTP and basic queries need no token.',
    category: '知识检索', tags: ['github', 'docs', 'remote'], featured: false,
    published: '2026-12-17', homepage: 'https://deepwiki.com',
    transport: 'streamable-http', url: 'https://mcp.deepwiki.com/mcp', auth: 'none',
  },
  {
    id: 'healthvietnam', name: 'Health Vietnam', vendor: 'HealthVietnam',
    i18n: { zh: { name: 'Health Vietnam 健康百科', summary: '免鉴权循证健康指南、WHO 亚太临床与营养计算器及 15 语种医疗健康知识图谱。', description: 'Health Vietnam MCP 通过 streamable HTTP 提供免鉴权只读循证健康科普、16 个 WHO 亚太临床与营养计算器及 15 语种健康知识图谱；无需账号即可使用，仅作科普参考并请勿发送个人健康隐私数据。', tags: ['医疗健康', '营养', '远程'] } },
    summary: 'Zero-auth medical guides, WHO Asia-Pacific clinical/nutrition calculators, and 15-language health knowledge graph.',
    description: 'Health Vietnam MCP provides read-only evidence-based medical guides, WHO Asia-Pacific nutrition and clinical calculators, and a 15-language healthcare knowledge graph over streamable HTTP. No sign-in required; informational reference only (avoid sending PHI).',
    category: '知识检索', tags: ['health', 'clinical', 'remote'], featured: false,
    published: '2026-12-20', homepage: 'https://github.com/healthvietnam/healthvietnam.com',
    transport: 'streamable-http', url: 'https://healthvietnam.com/mcp', auth: 'none',
  },
]).entries