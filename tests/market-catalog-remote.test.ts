import { describe, expect, it } from 'vitest'
import { BUNDLED_CATALOG, type CatalogEntry } from '../src/market/catalog.ts'
import { fetchRemoteCatalog, resolveCatalog } from '../src/market/catalog-remote.ts'

const URL_UNDER_TEST = 'https://catalog.example.test/catalog.json'
const first = BUNDLED_CATALOG[0]!
const second = BUNDLED_CATALOG[1]!
function jsonResponse(value: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(value), { status: 200, headers: { 'content-type': 'application/json', ...headers } })
}
function memoryCache(): { read(path: string): string | null; write(path: string, data: string): void; files: Map<string, string> } {
  const files = new Map<string, string>()
  return { files, read: (path) => files.get(path) ?? null, write: (path, data) => { files.set(path, data) } }
}

describe('fetchRemoteCatalog', () => {
  it('sends If-None-Match and reports 304 as notModified', async () => {
    let seenEtag = ''
    const fetchImpl = (async (_url: string, init?: RequestInit) => {
      seenEtag = String((init?.headers as Record<string, string>)['if-none-match'] ?? '')
      return new Response(null, { status: 304, headers: { etag: '"v1"' } })
    }) as typeof fetch
    const got = await fetchRemoteCatalog(URL_UNDER_TEST, { etag: '"v1"', fetchImpl })
    expect(seenEtag).toBe('"v1"')
    expect(got).toEqual({ entries: [], dropped: 0, etag: '"v1"', notModified: true })
  })

  it('aborts a never-settling fetch at timeoutMs', async () => {
    const fetchImpl = (async () => new Promise<Response>(() => {})) as typeof fetch
    const started = Date.now()
    await expect(fetchRemoteCatalog(URL_UNDER_TEST, { timeoutMs: 25, fetchImpl })).rejects.toThrow(/timed out after 25ms/)
    expect(Date.now() - started).toBeLessThan(1000)
  })

  it('rejects a response larger than maxBytes while streaming', async () => {
    const fetchImpl = (async () => new Response('x'.repeat(200), { status: 200 })) as typeof fetch
    await expect(fetchRemoteCatalog(URL_UNDER_TEST, { maxBytes: 64, fetchImpl })).rejects.toThrow(/exceeds 64 bytes/)
  })

  it('rejects malformed JSON and non-2xx responses', async () => {
    const badJson = (async () => new Response('{not-json', { status: 200 })) as typeof fetch
    await expect(fetchRemoteCatalog(URL_UNDER_TEST, { fetchImpl: badJson })).rejects.toThrow(/not valid JSON/)
    const http500 = (async () => new Response('nope', { status: 500 })) as typeof fetch
    await expect(fetchRemoteCatalog(URL_UNDER_TEST, { fetchImpl: http500 })).rejects.toThrow(/HTTP 500/)
  })

  it('validates entries and reports dropped count', async () => {
    const raw = [{ ...first, summary: 'remote' }, { ...second, id: 'extra' }, { id: 'broken' }, null]
    const fetchImpl = (async () => jsonResponse(raw, { etag: '"e1"' })) as typeof fetch
    const got = await fetchRemoteCatalog(URL_UNDER_TEST, { fetchImpl })
    expect(got.notModified).toBe(false)
    expect(got.etag).toBe('"e1"')
    expect(got.entries.map((entry) => entry.id)).toEqual(['filesystem', 'extra'])
    expect(got.dropped).toBe(2)
  })
})

describe('resolveCatalog', () => {
  it('returns bundled entries without a configured URL and never touches fetch/cache', async () => {
    let fetched = 0
    const got = await resolveCatalog({ fetchImpl: (async () => { fetched += 1; throw new Error('should not fetch') }) as typeof fetch })
    expect(got.source).toBe('bundled')
    expect(got.error).toBeNull()
    expect(got.fetchedAt).toBeNull()
    expect(got.cached).toBe(false)
    expect(got.entries.map((entry) => entry.id)).toEqual(BUNDLED_CATALOG.map((entry) => entry.id))
    expect(fetched).toBe(0)
  })

  it('falls back to bundled with error on network failure', async () => {
    const fetchImpl = (async () => { throw new Error('ECONNREFUSED') }) as typeof fetch
    const got = await resolveCatalog({ url: URL_UNDER_TEST, fetchImpl, cachePath: 'unused.json', readCacheFile: () => null, writeCacheFile: () => {} })
    expect(got.source).toBe('bundled')
    expect(got.error).toContain('ECONNREFUSED')
    expect(got.entries).toHaveLength(6)
    expect(got.fetchedAt).toBeNull()
  })

  it('falls back to bundled with error on bad JSON', async () => {
    const fetchImpl = (async () => new Response('{oops', { status: 200 })) as typeof fetch
    const got = await resolveCatalog({ url: URL_UNDER_TEST, fetchImpl, cachePath: 'unused.json', readCacheFile: () => null, writeCacheFile: () => {} })
    expect(got.source).toBe('bundled')
    expect(got.error).toMatch(/not valid JSON/)
    expect(got.entries).toHaveLength(6)
  })

  it('merges fetched entries, persists the cache, then revalidates with ETag and serves 304 from cache', async () => {
    const cache = memoryCache()
    const remoteRaw: CatalogEntry[] = [{ ...first, summary: 'remote override' }, { ...second, id: 'extra' }]
    let calls = 0
    const fetchImpl = (async (_url: string, init?: RequestInit) => {
      calls += 1
      const etag = String((init?.headers as Record<string, string>)['if-none-match'] ?? '')
      if (calls === 1) return jsonResponse(remoteRaw, { etag: '"v1"' })
      expect(etag).toBe('"v1"')
      return new Response(null, { status: 304 })
    }) as typeof fetch
    const opts = { url: URL_UNDER_TEST, fetchImpl, cachePath: 'cache.json', readCacheFile: cache.read, writeCacheFile: cache.write, now: () => 42 }
    const live = await resolveCatalog(opts)
    expect(live).toMatchObject({ source: 'remote', fetchedAt: 42, etag: '"v1"', error: null, dropped: 0, cached: false })
    expect(live.entries).toHaveLength(7)
    expect(live.entries[0]!.summary).toBe('remote override')
    expect(live.entries.some((entry) => entry.id === 'extra')).toBe(true)
    expect(cache.files.has('cache.json')).toBe(true)
    const cached = await resolveCatalog(opts)
    expect(cached).toMatchObject({ source: 'remote', fetchedAt: 42, etag: '"v1"', error: null, cached: true })
    expect(cached.entries).toEqual(live.entries)
    expect(calls).toBe(2)
  })

  it('treats a 304 without usable cache as a fallback error instead of an empty catalog', async () => {
    const fetchImpl = (async () => new Response(null, { status: 304 })) as typeof fetch
    const got = await resolveCatalog({ url: URL_UNDER_TEST, fetchImpl, cachePath: 'none.json', readCacheFile: () => null, writeCacheFile: () => {} })
    expect(got.source).toBe('bundled')
    expect(got.entries).toHaveLength(6)
    expect(got.error).toMatch(/304 without a usable cache/)
  })
})
