import { describe, expect, it } from 'vitest'
import { aggregateTools, type AggregateConnector, type CachedToolTable } from '../src/surface/aggregate.ts'
import { registerMcpRegistryGateway } from '../src/surface/http.ts'
import { McpBridge, type SessionFactory, type SessionLike } from '../src/bridge.ts'
import { RegistryStore, type StoreFileIo } from '../src/core/store.ts'
import { normalizeConnectorInput } from '../src/core/model.ts'

const NOW = 1_700_000_000_000

function memIo(): StoreFileIo {
  const files = new Map<string, string>()
  return {
    readFile: (p) => files.get(p) ?? null,
    writeFile: (p, d) => void files.set(p, d),
    rename: (s, d) => {
      const c = files.get(s)
      if (c === undefined) throw new Error('missing')
      files.delete(s)
      files.set(d, c)
    },
    rmIfExists: (p) => void files.delete(p),
    mkdirp: () => {},
    listDir: () => [],
    rm: (p) => void files.delete(p),
    exists: (p) => files.has(p),
  }
}

const STDIO = { transport: 'stdio', command: 'npx', args: ['-y', 'srv'] }

function setup(records: Array<[string, Record<string, unknown>]>, sessionFactory?: SessionFactory) {
  const io = memIo()
  const store = new RegistryStore(io, { dir: '/reg', now: () => NOW })
  store.load()
  for (const [id, raw] of records) {
    const record = store.upsert(normalizeConnectorInput(id, raw, { provenance: 'manual', now: NOW, plainHttpAllowlist: [] }))
    store.confirm(record.id)
  }
  const bridge = new McpBridge(store, { getProbeTimeoutMs: () => 1000, getPlainHttpAllowlist: () => [] }, sessionFactory)
  return { store, bridge }
}

function fakeSession(tools: Array<{ name: string, annotations?: Record<string, unknown> }>): SessionLike {
  return {
    request: async (method) => {
      if (method !== 'tools/list') throw new Error(`unexpected method ${method}`)
      return { tools }
    },
    initialize: async () => ({ serverName: 'fake', serverVersion: '1', protocolVersion: '2024-11-05' }),
    close: () => {},
  }
}

function policyFor(records: Record<string, Partial<AggregateConnector>>): AggregateConnector[] {
  return Object.entries(records).map(([id, patch]) => ({
    id,
    enabled: true,
    permissionMode: 'allowlist',
    trustReadOnlyHint: false,
    ...patch,
  }))
}

function table(connectorId: string, tools: Record<string, Record<string, unknown>>, listedAt = NOW): CachedToolTable {
  return { connectorId, listedAt, tools }
}

describe('aggregateTools — the cache-only search projection', () => {
  it('an empty cache yields no rows, not a placeholder', () => {
    expect(aggregateTools(policyFor({ a: {} }), [])).toEqual([])
    expect(aggregateTools([], [table('a', { ping: {} })])).toEqual([])
  })

  it('status is the same verdict the executor would compute', () => {
    const connectors = policyFor({
      a: { permissionMode: 'allowlist', toolPermissions: { ping: 'allow' } },
      b: { permissionMode: 'allow-all' },
    })
    const rows = aggregateTools(connectors, [
      table('a', { ping: {}, drop: {} }),
      table('b', { ping: {}, drop: { destructiveHint: true } }),
    ])
    expect(rows.map((r) => `${r.connectorId}:${r.tool}=${r.status}`)).toEqual([
      'a:drop=review',
      'a:ping=allow',
      'b:drop=review',
      'b:ping=allow',
    ])
  })

  it('a disabled or removed connector contributes nothing', () => {
    const connectors = policyFor({ a: {} })
    expect(aggregateTools(connectors, [table('ghost', { ping: {} })])).toEqual([])
    const disabled = policyFor({ a: { enabled: false } })
    expect(aggregateTools(disabled, [table('a', { ping: {} })])).toEqual([])
  })

  it('the query matches the tool name case-insensitively and by substring', () => {
    const connectors = policyFor({ a: {} })
    const tables = [table('a', { 'Files.Read': {}, 'files.write': {}, 'other': {} })]
    expect(aggregateTools(connectors, tables, { query: 'files' }).map((r) => r.tool)).toEqual(['Files.Read', 'files.write'])
    expect(aggregateTools(connectors, tables, { query: '  READ ' }).map((r) => r.tool)).toEqual(['Files.Read'])
    expect(aggregateTools(connectors, tables, { query: 'nothing-here' })).toEqual([])
  })

  it('connector and status filters narrow without reordering', () => {
    const connectors = policyFor({ a: { toolPermissions: { ping: 'allow' } }, b: {} })
    const tables = [table('b', { ping: {} }), table('a', { ping: {}, drop: {} })]
    expect(aggregateTools(connectors, tables, { connector: 'a' }).map((r) => r.tool)).toEqual(['drop', 'ping'])
    expect(aggregateTools(connectors, tables, { status: 'allow' }).map((r) => `${r.connectorId}:${r.tool}`)).toEqual(['a:ping'])
    expect(aggregateTools(connectors, tables, { status: 'review' }).map((r) => `${r.connectorId}:${r.tool}`)).toEqual(['a:drop', 'b:ping'])
  })

  it('ordering is stable across identical snapshots', () => {
    const connectors = policyFor({ b: {}, a: {} })
    const first = aggregateTools(connectors, [table('b', { z: {}, a: {} }), table('a', { m: {} })])
    const second = aggregateTools(connectors, [table('a', { m: {} }), table('b', { a: {}, z: {} })])
    expect(first.map((r) => `${r.connectorId}:${r.tool}`)).toEqual(['a:m', 'b:a', 'b:z'])
    expect(second).toEqual(first)
  })

  it('a row carries no endpoint, command, header or token field', () => {
    const connectors = policyFor({ a: {} })
    const row = aggregateTools(connectors, [table('a', { ping: {} })])[0]!
    expect(Object.keys(row).sort()).toEqual(['cachedAt', 'connectorId', 'source', 'status', 'tool'])
    expect(row.source).toBe('tools/list')
    expect(row.cachedAt).toBe(NOW)
    expect(JSON.stringify(row)).not.toMatch(/npx|srv|bearer|token/i)
  })
})

describe('McpBridge.cachedToolTables — what a live listing leaves behind', () => {
  it('projects the listed tools with the listing timestamp, and nothing for unlisted connectors', async () => {
    const { store, bridge } = setup(
      [['srv', STDIO], ['idle', STDIO]],
      () => fakeSession([{ name: 'ping', annotations: { readOnlyHint: true } }, { name: 'drop', annotations: { destructiveHint: true } }]),
    )
    expect(bridge.cachedToolTables()).toEqual([])
    await bridge.listTools('srv')
    const tables = bridge.cachedToolTables()
    expect(tables.map((t) => t.connectorId)).toEqual(['srv'])
    const [only] = tables
    expect(only).toBeDefined()
    expect(Object.keys(only!.tools).sort()).toEqual(['drop', 'ping'])
    expect(only!.tools.ping).toEqual({ readOnlyHint: true })
    expect(only!.listedAt).toBeGreaterThan(0)
    expect(store.list().length).toBe(2)
  })
})

describe('the tools-search gateway method', () => {
  it('serves the cached rows and issues no live call', async () => {
    let liveCalls = 0
    const lister: SessionFactory = () => {
      const session = fakeSession([{ name: 'ping' }, { name: 'drop' }])
      return {
        ...session,
        request: async (method, params, timeoutMs) => { liveCalls += 1; return session.request(method, params, timeoutMs) },
      }
    }
    const { store, bridge } = setup([['srv', STDIO]], lister)
    await bridge.listTools('srv')
    const listingCalls = liveCalls
    expect(listingCalls).toBe(1)
    let handler: ((req: unknown, res: unknown) => unknown) | undefined
    const ctx = { get: () => ({ register: (opts: { handler: (req: unknown, res: unknown) => unknown }) => { handler = opts.handler } }) }
    registerMcpRegistryGateway(ctx as never, { store, bridge, getEnabled: () => true, getPlainHttpAllowlist: () => [] })
    const chunks = [Buffer.from(JSON.stringify({ query: 'p' }))]
    const req = {
      method: 'POST',
      headers: { 'content-type': 'application/json', host: 'dsh.internal' },
      url: '/mcp-registry/api/tools-search',
      [Symbol.asyncIterator]() {
        let i = 0
        return { next: () => Promise.resolve(i < chunks.length ? { value: chunks[i++], done: false } : { value: undefined, done: true }) }
      },
    }
    const out = { status: 0, text: '' }
    const res = { writeHead(status: number) { out.status = status }, end(text?: string) { out.text = text ?? '' } }
    await handler!(req, res)
    expect(out.status).toBe(200)
    const body = JSON.parse(out.text) as { ok: boolean, value: { rows: Array<{ connectorId: string, tool: string, status: string }> } }
    expect(body.ok).toBe(true)
    expect(body.value.rows).toHaveLength(2)
    expect(body.value.rows.map((r) => r.tool).sort()).toEqual(['drop', 'ping'])
    expect(liveCalls, 'the search itself must not open a session').toBe(listingCalls)
    expect(out.text).not.toMatch(/npx|authToken/)
  })
})
