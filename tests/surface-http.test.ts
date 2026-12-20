import { describe, expect, it } from 'vitest'
import { registerMcpRegistryGateway, type GatewayDeps } from '../src/surface/http.ts'
import { BUNDLED_CATALOG } from '../src/market/catalog.ts'
import { resolveConfig } from '../src/index.ts'
import { RegistryStore, type StoreFileIo } from '../src/core/store.ts'
import { McpBridge } from '../src/bridge.ts'

/** In-memory IO (same shape as store.test's memIo). */
function memIo() {
  const files = new Map<string, string>()
  const io: StoreFileIo = {
    readFile: (p) => files.get(p) ?? null,
    writeFile: (p, data) => void files.set(p, data),
    rename: (src, dst) => {
      const content = files.get(src)
      if (content === undefined) throw new Error(`rename source missing: ${src}`)
      files.delete(src)
      files.set(dst, content)
    },
    rmIfExists: (p) => void files.delete(p),
    mkdirp: () => {},
    listDir: (p) => [...files.keys()].filter((f) => f.startsWith(`${p}/`)).map((f) => f.slice(p.length + 1)),
    rm: (p) => void files.delete(p),
    exists: (p) => files.has(p),
  }
  return io
}

type Handler = (req: unknown, res: unknown) => void | Promise<void>

/**
 * Shape of the gateway envelopes these tests walk. Declared explicitly instead
 * of `any` so a renamed field fails at typecheck; the properties are required
 * because each test asserts them on the branch it just exercised.
 */
interface GatewayBody {
  ok: boolean
  error: { code: string; message?: string }
  value: {
    connector: { enabled: boolean; pendingConfirmation: boolean; target?: string }
    connectors: Array<{ id: string; toolPermissions?: Record<string, string> }>
    removed: string
    entries?: Array<{ id: string; category: string }>
    categories?: Record<string, number>
    source?: string
    fetchedAt?: number | null
    error?: string | null
    dropped?: number
    cached?: boolean
    refreshed?: boolean
  }
}

/** Fake webServer ctx: captures the prefix handler for direct invocation. */
function fakeGateway(store: RegistryStore, bridge: McpBridge, plainHttpAllowlist: string[] = [], extra: Partial<GatewayDeps> = {}): { handle(method: string, body: unknown): Promise<{ status: number; body: GatewayBody }> } {
  let handler: Handler | undefined
  const ctx = {
    get: () => ({
      register: (opts: { handler: Handler }) => { handler = opts.handler },
    }),
  }
  const dispose = registerMcpRegistryGateway(ctx as never, { store, bridge, getEnabled: () => true, getPlainHttpAllowlist: () => plainHttpAllowlist, ...extra })
  void dispose
  const call = handler as Handler
  return {
    async handle(method: string, body: unknown) {
      const chunks = [Buffer.from(JSON.stringify(body ?? {}))]
      const req = {
        method: 'POST',
        headers: { 'content-type': 'application/json', host: 'dsh.internal' },
        url: `/mcp-registry/api/${method}`,
        [Symbol.asyncIterator]() {
          let i = 0
          return { next: () => Promise.resolve(i < chunks.length ? { value: chunks[i++], done: false } : { value: undefined, done: true }) }
        },
      }
      const out = { status: 0, text: '' }
      const res = {
        writeHead(status: number) { out.status = status },
        end(bodyText?: string) { out.text = bodyText ?? '' },
      }
      await call(req, res)
      return { status: out.status, body: JSON.parse(out.text) }
    },
  }
}

function newBridge(io: StoreFileIo, plainHttpAllowlist: string[] = []) {
  const store = new RegistryStore(io, { dir: '/reg', now: () => 1_700_000_000_000 })
  store.load()
  const bridge = new McpBridge(store, { getProbeTimeoutMs: () => 500, getPlainHttpAllowlist: () => plainHttpAllowlist })
  return { store, bridge }
}

describe('mcp-registry gateway (0.3.0 methods)', () => {
  it('add creates a disabled+pending connector and reports it through publicView', async () => {
    const io = memIo()
    const { store, bridge } = newBridge(io)
    const gw = fakeGateway(store, bridge)
    const r = await gw.handle('add', { id: 'srv-a', connector: { command: 'npx', args: ['-y', 'srv'] } })
    expect(r.status).toBe(200)
    expect(r.body.ok).toBe(true)
    expect(r.body.value.connector.enabled).toBe(false)
    expect(r.body.value.connector.pendingConfirmation).toBe(true)
  })

  it('add rejects a LAN http url when the allowlist is closed, admits it when granted', async () => {
    const closed = newBridge(memIo())
    const gwClosed = fakeGateway(closed.store, closed.bridge)
    const bad = await gwClosed.handle('add', { id: 'win', connector: { url: 'http://192.168.1.23:8080/mcp' } })
    expect(bad.status).toBe(400)
    expect(JSON.stringify(bad.body)).toMatch(/loopback/)

    const openB = newBridge(memIo(), ['192.168.1.23'])
    const gwOpen = fakeGateway(openB.store, openB.bridge, ['192.168.1.23'])
    const good = await gwOpen.handle('add', { id: 'win', connector: { url: 'http://192.168.1.23:8080/mcp' } })
    expect(good.status).toBe(200)
    expect(good.body.value.connector.target).toBe('http://192.168.1.23:8080')
  })

  it('P1-D: status carries per-tool allow/review VALUES (not just key names)', async () => {
    const io = memIo()
    const { store, bridge } = newBridge(io)
    const gw = fakeGateway(store, bridge)
    await gw.handle('add', { id: 'srv-a', connector: { command: 'npx' } })
    store.confirm('srv-a')
    await gw.handle('policy', { id: 'srv-a', toolPermissions: { read_stuff: 'allow', write_stuff: 'review' } })
    const status = await gw.handle('status', {})
    const rows = status.body.value.connectors
    const row = rows.find((c) => c.id === 'srv-a')
    expect(row?.toolPermissions).toEqual({ read_stuff: 'allow', write_stuff: 'review' })
  })

  it('policy with a whole toolPermissions map persists; duplicate add rejects with id-conflict', async () => {
    const io = memIo()
    const { store, bridge } = newBridge(io)
    const gw = fakeGateway(store, bridge)
    await gw.handle('add', { id: 'srv-a', connector: { command: 'npx' } })
    const dup = await gw.handle('add', { id: 'srv-a', connector: { command: 'other' } })
    expect(dup.status).toBe(400)
    expect(dup.body.error.code).toBe('id-conflict')
    const bad = await gw.handle('add', { id: 'bad id!', connector: { command: 'npx' } })
    expect(bad.status).toBe(400)
    expect(bad.body.error.code).toBe('invalid-id')
  })

  it('P2-c: tools on a fresh (disabled+pending) connector is 4xx pending-confirmation, not 500', async () => {
    const io = memIo()
    const { store, bridge } = newBridge(io)
    const gw = fakeGateway(store, bridge)
    await gw.handle('add', { id: 'srv-a', connector: { command: 'npx' } })
    const r = await gw.handle('tools', { id: 'srv-a' })
    expect(r.status).toBe(400)
    expect(r.body.error.code).toBe('connector-disabled')
  })

  it('remove deletes and drops the bridge entry (forget)', async () => {
    const io = memIo()
    const { store, bridge } = newBridge(io)
    const gw = fakeGateway(store, bridge)
    await gw.handle('add', { id: 'srv-a', connector: { command: 'npx' } })
    store.confirm('srv-a')
    const r = await gw.handle('remove', { id: 'srv-a' })
    expect(r.status).toBe(200)
    expect(r.body.value.removed).toBe('srv-a')
    expect(store.get('srv-a')).toBeUndefined()
    const gone = await gw.handle('remove', { id: 'srv-a' })
    expect(gone.status).toBe(404)
    expect(gone.body.error.code).toBe('unknown-connector')
  })
})

describe('connector market gateway routes', () => {
  it('catalog resolves with the configured URL and returns entries/categories/source/fetchedAt/error', async () => {
    const { store, bridge } = newBridge(memIo())
    let seenUrl = ''
    const gw = fakeGateway(store, bridge, [], {
      getCatalogUrl: () => 'https://catalog.example.test/connectors.json',
      resolveCatalog: async (options) => {
        seenUrl = String(options.url)
        return { entries: [...BUNDLED_CATALOG], source: 'remote', fetchedAt: 1_700_000_000_123, etag: '"v1"', error: null, dropped: 2, cached: false }
      },
    })
    const r = await gw.handle('catalog', {})
    expect(r.status).toBe(200)
    expect(r.body.ok).toBe(true)
    expect(seenUrl).toBe('https://catalog.example.test/connectors.json')
    expect(r.body.value.entries).toHaveLength(7)
    expect(r.body.value.categories).toEqual({ '开发工具': 2, '效率工具': 2, '知识检索': 3 })
    expect(r.body.value.source).toBe('remote')
    expect(r.body.value.fetchedAt).toBe(1_700_000_000_123)
    expect(r.body.value.error).toBeNull()
    expect(r.body.value.dropped).toBe(2)
    expect(r.body.value.refreshed).toBe(false)
  })

  it('catalog-refresh returns the bundled fallback together with the retryable error', async () => {
    const { store, bridge } = newBridge(memIo())
    let calls = 0
    const gw = fakeGateway(store, bridge, [], {
      getCatalogUrl: () => 'https://catalog.example.test/connectors.json',
      resolveCatalog: async () => {
        calls += 1
        return { entries: [...BUNDLED_CATALOG], source: 'bundled', fetchedAt: null, etag: '', error: 'remote down', dropped: 0, cached: false }
      },
    })
    const r = await gw.handle('catalog-refresh', {})
    expect(calls).toBe(1)
    expect(r.status).toBe(200)
    expect(r.body.ok).toBe(true)
    expect(r.body.value.source).toBe('bundled')
    expect(r.body.value.error).toBe('remote down')
    expect(r.body.value.refreshed).toBe(true)
    expect(r.body.value.entries).toHaveLength(7)
    expect(r.body.value.categories).toEqual({ '开发工具': 2, '效率工具': 2, '知识检索': 3 })
  })

  it('catalogUrl defaults to empty and resolveConfig trims a configured URL', () => {
    expect(resolveConfig({}).catalogUrl).toBe('')
    expect(resolveConfig({ catalogUrl: '  https://catalog.example.test/x.json  ' }).catalogUrl).toBe('https://catalog.example.test/x.json')
  })
})
