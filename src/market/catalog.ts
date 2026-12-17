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

  if (transport === 'streamable-http') {
    const url = httpUrl(rec.url)
    if (!url) return null
    const headers = stringMap(rec.headers, HEADER_KEY)
    if (!headers) return null
    return {
      id, name, vendor, summary, description, category, tags,
      featured: rec.featured === true, published, homepage, transport,
      url, command: '', args: [], headers, auth, env: {},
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
    summary: 'Read, search and edit files inside directories you explicitly allow.',
    description: 'Official local filesystem MCP server. It runs through npx and exposes file reads, writes, directory listing and search bounded to the directories passed as arguments.',
    category: '开发工具', tags: ['files', 'local', 'official'], featured: true,
    published: '2026-12-17', homepage: 'https://github.com/modelcontextprotocol/servers',
    transport: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem', '.'], auth: 'none',
  },
  {
    id: 'memory', name: 'Memory', vendor: 'Model Context Protocol',
    summary: 'Persistent knowledge graph memory that survives across conversations.',
    description: 'Official knowledge-graph memory server. Store entities, relations and observations locally so later sessions can recall them without restating context.',
    category: '效率工具', tags: ['memory', 'knowledge-graph', 'official'], featured: true,
    published: '2026-12-17', homepage: 'https://github.com/modelcontextprotocol/servers',
    transport: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-memory'], auth: 'none',
  },
  {
    id: 'sequential-thinking', name: 'Sequential Thinking', vendor: 'Model Context Protocol',
    summary: 'Structured step-by-step reasoning with revision and branching.',
    description: 'Official sequential thinking server. Break a hard problem into numbered thoughts, revise earlier steps, and explore alternative branches before committing to an answer.',
    category: '效率工具', tags: ['reasoning', 'planning', 'official'], featured: false,
    published: '2026-12-17', homepage: 'https://github.com/modelcontextprotocol/servers',
    transport: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-sequential-thinking'], auth: 'none',
  },
  {
    id: 'playwright', name: 'Playwright', vendor: 'Microsoft',
    summary: 'Drive a real browser: navigate, inspect pages, click, type and screenshot.',
    description: 'Playwright MCP gives agents browser automation through accessibility snapshots. Useful for verifying web UIs, reproducing clicks and extracting page state without fragile selectors.',
    category: '开发工具', tags: ['browser', 'testing', 'automation'], featured: false,
    published: '2026-12-17', homepage: 'https://github.com/microsoft/playwright-mcp',
    transport: 'stdio', command: 'npx', args: ['-y', '@playwright/mcp@latest'], auth: 'none',
  },
  {
    id: 'context7', name: 'Context7', vendor: 'Upstash',
    summary: 'Up-to-date library documentation and code examples for coding agents.',
    description: 'Context7 resolves a library name and returns current documentation and snippets, reducing answers built on stale training data. This preset uses the hosted streamable HTTP endpoint; no account is required for basic use.',
    category: '知识检索', tags: ['docs', 'coding', 'remote'], featured: true,
    published: '2026-12-17', homepage: 'https://context7.com',
    transport: 'streamable-http', url: 'https://mcp.context7.com/mcp', auth: 'none',
  },
  {
    id: 'deepwiki', name: 'DeepWiki', vendor: 'Devin',
    summary: 'Ask questions about any public GitHub repository and read generated docs.',
    description: 'DeepWiki MCP maps a GitHub repository to searchable generated documentation and source-grounded answers. The hosted endpoint runs over streamable HTTP and basic queries need no token.',
    category: '知识检索', tags: ['github', 'docs', 'remote'], featured: false,
    published: '2026-12-17', homepage: 'https://deepwiki.com',
    transport: 'streamable-http', url: 'https://mcp.deepwiki.com/mcp', auth: 'none',
  },
]).entries
