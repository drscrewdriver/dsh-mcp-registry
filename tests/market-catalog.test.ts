import { describe, expect, it } from 'vitest'
import {
  BUNDLED_CATALOG, categoryCounts, entryToConnector, isConnectable, listCatalog, mergeCatalog, validateCatalog,
  type CatalogEntry,
} from '../src/market/catalog.ts'
import { normalizeConnectorInput } from '../src/core/model.ts'

const base = {
  id: 'sample', name: 'Sample', vendor: 'Acme', summary: 'Short summary',
  description: 'Longer description', category: '工具', tags: ['docs'],
  featured: false, published: '2026-12-17', homepage: 'https://example.test',
  transport: 'stdio', command: 'npx', args: ['-y', 'sample-mcp'], auth: 'none',
}

describe('BUNDLED_CATALOG', () => {
  it('ships seven validated, connectable presets (four stdio, three streamable-http)', () => {
    expect(BUNDLED_CATALOG).toHaveLength(7)
    expect(new Set(BUNDLED_CATALOG.map((entry) => entry.id)).size).toBe(7)
    expect(BUNDLED_CATALOG.filter((entry) => entry.transport === 'stdio')).toHaveLength(4)
    expect(BUNDLED_CATALOG.filter((entry) => entry.transport === 'streamable-http')).toHaveLength(3)
    for (const entry of BUNDLED_CATALOG) {
      expect(isConnectable(entry)).toBe(true)
      expect(entry.auth === 'none' || entry.auth === 'bearer').toBe(true)
      expect(entry.summary.length).toBeLessThanOrEqual(320)
    }
    expect(BUNDLED_CATALOG.filter((entry) => entry.featured).map((entry) => entry.id)).toEqual(['filesystem', 'memory', 'context7'])
  })
})

describe('validateCatalog', () => {
  it('accepts a clean entry and normalizes optional collections', () => {
    const got = validateCatalog([{ id: 'a', name: ' A ', vendor: 'V', summary: 'S', category: 'C', transport: 'stdio', command: 'npx', args: ['-y', 'x'] }])
    expect(got.dropped).toBe(0)
    expect(got.entries[0]).toMatchObject({ id: 'a', name: 'A', tags: [], featured: false, auth: 'none', env: {}, headers: {} })
  })

  it('drops every malformed shape and reports the exact count', () => {
    const raw = [
      base,
      { ...base, id: 'bad/id' },
      { ...base, id: 'bad-auth', auth: 'oauth2-pkce' },
      { ...base, id: 'bad-transport', transport: 'sse' },
      { ...base, id: 'bad-url', transport: 'streamable-http', url: 'ftp://example.test/mcp' },
      { ...base, id: 'bad-args', args: '-y sample' },
      { ...base, id: 'bad-env', env: { 'BAD KEY': 'x' } },
      { ...base, id: 'bad-home', homepage: 'javascript:alert(1)' },
      { ...base },
      null,
    ]
    const got = validateCatalog(raw)
    expect(got.entries.map((entry) => entry.id)).toEqual(['sample'])
    expect(got.dropped).toBe(9)
  })

  it('accepts the { entries } envelope and rejects an oversized list', () => {
    expect(validateCatalog({ entries: [base] }).entries).toHaveLength(1)
    const huge = Array.from({ length: 513 }, (_, i) => ({ ...base, id: `e${i}` }))
    expect(validateCatalog(huge)).toEqual({ entries: [], dropped: 513 })
  })

  it('rejects whitespace-only command and keeps headers only for http', () => {
    expect(validateCatalog([{ ...base, command: '   ' }]).dropped).toBe(1)
    const http = validateCatalog([{ ...base, id: 'remote', transport: 'streamable-http', url: 'https://mcp.example.test/mcp', headers: { 'X-Key': 'v' }, args: ['ignored'] }])
    expect(http.dropped).toBe(0)
    expect(http.entries[0]).toMatchObject({ headers: { 'X-Key': 'v' }, args: [], command: '' })
  })
})

describe('mergeCatalog', () => {
  it('lets a remote entry override the bundled one with the same id, in place', () => {
    const bundled = BUNDLED_CATALOG.slice(0, 3)
    const remote: CatalogEntry = { ...BUNDLED_CATALOG[0]!, name: 'Filesystem Remote', summary: 'remote wins' }
    const merged = mergeCatalog(bundled, [remote, { ...BUNDLED_CATALOG[1]!, id: 'new', name: 'New' }])
    expect(merged.map((entry) => entry.id)).toEqual(['filesystem', 'memory', 'sequential-thinking', 'new'])
    expect(merged[0]).toBe(remote)
    expect(merged[0]!.name).toBe('Filesystem Remote')
    expect(bundled[0]!.name).toBe('Filesystem')
  })
})

describe('categoryCounts / listCatalog', () => {
  it('counts each category across the catalog', () => {
    const counts = categoryCounts(BUNDLED_CATALOG)
    expect(counts).toEqual({ '开发工具': 2, '效率工具': 2, '知识检索': 3 })
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(7)
  })

  it('filters by category and case-insensitive query across tags and text', () => {
    expect(listCatalog(BUNDLED_CATALOG, { category: '开发工具' }).map((entry) => entry.id)).toEqual(['filesystem', 'playwright'])
    expect(listCatalog(BUNDLED_CATALOG, { category: 'all' })).toHaveLength(7)
    expect(listCatalog(BUNDLED_CATALOG, { query: 'KNOWLEDGE-GRAPH' }).map((entry) => entry.id)).toEqual(['memory'])
    expect(listCatalog(BUNDLED_CATALOG, { query: 'upstash' }).map((entry) => entry.id)).toEqual(['context7'])
    expect(listCatalog(BUNDLED_CATALOG, { query: 'no-such-match' })).toEqual([])
    expect(listCatalog(BUNDLED_CATALOG, { category: '开发工具', query: 'browser' }).map((entry) => entry.id)).toEqual(['playwright'])
  })
})

describe('entryToConnector / isConnectable', () => {
  it('maps a stdio entry to the raw connector accepted by normalizeConnectorInput', () => {
    const entry = BUNDLED_CATALOG.find((item) => item.id === 'filesystem')!
    const draft = entryToConnector(entry)
    expect(draft).toMatchObject({ name: 'Filesystem', transport: 'stdio', command: 'npx', url: '', authType: 'none', authToken: '' })
    const record = normalizeConnectorInput('filesystem', draft, { provenance: 'manual', now: 1 })
    expect(record.args).toEqual(['-y', '@modelcontextprotocol/server-filesystem', '.'])
  })

  it('maps a bearer entry with a token and keeps headers for http', () => {
    const entry: CatalogEntry = { ...BUNDLED_CATALOG[4]!, id: 'private', auth: 'bearer', headers: { 'X-Tenant': 't1' } }
    const draft = entryToConnector(entry, 'secret-token')
    expect(draft).toMatchObject({ transport: 'streamable-http', url: 'https://mcp.context7.com/mcp', authType: 'bearer', authToken: 'secret-token', headers: { 'X-Tenant': 't1' } })
    expect(normalizeConnectorInput('private', draft, { provenance: 'manual', now: 1 }).authType).toBe('bearer')
  })

  it('isConnectable admits only none/bearer with a usable target', () => {
    const http = BUNDLED_CATALOG[4]!
    expect(isConnectable(http)).toBe(true)
    expect(isConnectable({ ...http, auth: 'bearer' })).toBe(true)
    expect(isConnectable({ ...http, auth: 'oauth2' as 'none' })).toBe(false)
    expect(isConnectable({ ...http, url: 'not a url' })).toBe(false)
    expect(isConnectable({ ...http, transport: 'stdio', command: '' })).toBe(false)
    expect(isConnectable(null)).toBe(false)
  })
})
