import { describe, expect, it } from 'vitest'
import {
  describeProbe,
  KNOWN_FAILURE_CODES,
  MISSING_CODE_CODE,
  UNKNOWN_OUTCOME_CODE,
  UNPROBED_CODE,
  suggestionFor,
} from '../src/surface/probe-detail.ts'
import { registerMcpRegistryGateway } from '../src/surface/http.ts'
import { McpBridge, type SessionFactory, type SessionLike } from '../src/bridge.ts'
import { RegistryStore, type StoreFileIo } from '../src/core/store.ts'
import { normalizeConnectorInput } from '../src/core/model.ts'
import { McpTransportError } from '../src/client/transport-error.ts'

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

function setup(sessionFactory?: SessionFactory) {
  const io = memIo()
  const store = new RegistryStore(io, { dir: '/reg', now: () => NOW })
  store.load()
  const record = store.upsert(normalizeConnectorInput('srv', STDIO, { provenance: 'manual', now: NOW, plainHttpAllowlist: [] }))
  store.confirm(record.id)
  const bridge = new McpBridge(store, { getProbeTimeoutMs: () => 1000, getPlainHttpAllowlist: () => [] }, sessionFactory)
  return { store, bridge }
}

function okSession(): SessionLike {
  return {
    request: async () => ({ tools: [] }),
    initialize: async () => ({ serverName: 'fake', serverVersion: '1', protocolVersion: '2024-11-05' }),
    close: () => {},
  }
}

function downSession(code: string): SessionLike {
  return {
    request: async () => ({ tools: [] }),
    initialize: async () => { throw new McpTransportError(code, 'nope') },
    close: () => {},
  }
}

describe('describeProbe — the fail-closed phase table', () => {
  it('a completed handshake is ready and stamps lastSuccessAt', () => {
    const detail = describeProbe({ ok: true, latencyMs: 12, at: NOW })
    expect(detail).toEqual({
      phase: 'ready',
      code: null,
      suggestion: expect.stringContaining('No action needed'),
      lastSuccessAt: NOW,
      checkedAt: NOW,
    })
  })

  it('a failure keeps the older success stamp and reports when it was checked', () => {
    const detail = describeProbe({ ok: false, code: 'timeout', message: 'x', latencyMs: 1000, at: NOW }, 12345)
    expect(detail.phase).toBe('down')
    expect(detail.code).toBe('timeout')
    expect(detail.lastSuccessAt).toBe(12345)
    expect(detail.checkedAt).toBe(NOW)
  })

  it('every known failure code is down and carries an actionable sentence', () => {
    for (const code of KNOWN_FAILURE_CODES) {
      const detail = describeProbe({ ok: false, code, message: 'x', latencyMs: 1, at: NOW })
      expect(detail.phase, code).toBe('down')
      expect(detail.code, code).toBe(code)
      expect(detail.suggestion.length, code).toBeGreaterThan(20)
      expect(detail.suggestion, code).not.toMatch(/ready|healthy/i)
    }
  })

  it('http status codes are explained without a per-status table', () => {
    const detail = describeProbe({ ok: false, code: 'http-401', message: 'x', latencyMs: 1, at: NOW })
    expect(detail.phase).toBe('down')
    expect(detail.suggestion).toContain('401')
    expect(suggestionFor('http-500')).toContain('500')
  })

  it('an unexplained code is unknown, never ready', () => {
    const detail = describeProbe({ ok: false, code: 'quic-meltdown', message: 'x', latencyMs: 1, at: NOW })
    expect(detail.phase).toBe('unknown')
    expect(detail.code).toBe('quic-meltdown')
    expect(detail.suggestion).toContain('quic-meltdown')
    expect(detail.phase).not.toBe('ready')
  })

  it('a failure without a code is down, and the code is filled in', () => {
    const detail = describeProbe({ ok: false, latencyMs: 1, at: NOW })
    expect(detail.phase).toBe('down')
    expect(detail.code).toBe(MISSING_CODE_CODE)
  })

  it('an outcome without a boolean ok is unknown', () => {
    const detail = describeProbe({ ok: 'yes' as unknown as boolean, latencyMs: 1, at: NOW })
    expect(detail.phase).toBe('unknown')
    expect(detail.code).toBe(UNKNOWN_OUTCOME_CODE)
  })

  it('a never-probed connector is unknown with no check time', () => {
    const detail = describeProbe(null)
    expect(detail).toEqual({
      phase: 'unknown',
      code: UNPROBED_CODE,
      suggestion: expect.stringContaining('Nothing has probed'),
      lastSuccessAt: null,
      checkedAt: null,
    })
  })
})

describe('McpBridge.lastSuccessAt — the memory behind lastSuccessAt', () => {
  it('a success stamps it, a later failure keeps it, forgetting drops it', async () => {
    let fail = false
    const factory: SessionFactory = () => (fail ? downSession('timeout') : okSession())
    const { bridge } = setup(factory)
    const first = await bridge.probe('srv')
    expect(first.ok).toBe(true)
    expect(bridge.lastSuccessAt.get('srv')).toBe(first.at)
    fail = true
    const second = await bridge.probe('srv')
    expect(second.ok).toBe(false)
    expect(bridge.lastSuccessAt.get('srv')).toBe(first.at)
    bridge.forget('srv')
    expect(bridge.lastSuccessAt.has('srv')).toBe(false)
  })
})

describe('the probe gateway method', () => {
  it('returns the raw outcome plus the display detail', async () => {
    const { store, bridge } = setup(() => okSession())
    let handler: ((req: unknown, res: unknown) => unknown) | undefined
    const ctx = { get: () => ({ register: (opts: { handler: (req: unknown, res: unknown) => unknown }) => { handler = opts.handler } }) }
    registerMcpRegistryGateway(ctx as never, { store, bridge, getEnabled: () => true, getPlainHttpAllowlist: () => [] })
    const chunks = [Buffer.from(JSON.stringify({ id: 'srv' }))]
    const req = {
      method: 'POST',
      headers: { 'content-type': 'application/json', host: 'dsh.internal' },
      url: '/mcp-registry/api/probe',
      [Symbol.asyncIterator]() {
        let i = 0
        return { next: () => Promise.resolve(i < chunks.length ? { value: chunks[i++], done: false } : { value: undefined, done: true }) }
      },
    }
    const out = { status: 0, text: '' }
    const res = { writeHead(status: number) { out.status = status }, end(text?: string) { out.text = text ?? '' } }
    await handler!(req, res)
    expect(out.status).toBe(200)
    const body = JSON.parse(out.text) as { ok: boolean, value: { outcome: { ok: boolean }, detail: { phase: string, code: string | null, lastSuccessAt: number | null } } }
    expect(body.ok).toBe(true)
    expect(body.value.outcome.ok).toBe(true)
    expect(body.value.detail.phase).toBe('ready')
    expect(body.value.detail.code).toBeNull()
    expect(body.value.detail.lastSuccessAt).toBeTypeOf('number')
    expect(out.text).not.toMatch(/npx|authToken/)
  })
})