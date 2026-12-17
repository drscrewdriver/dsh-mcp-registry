/**
 * Remote catalog retrieval (global fetch) with bounded reads, ETag caching and
 * a bundled fallback. No new dependencies: fetch is supplied by the host.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { BUNDLED_CATALOG, mergeCatalog, validateCatalog, type CatalogEntry } from './catalog.ts'

export const DEFAULT_TIMEOUT_MS = 4000
export const DEFAULT_MAX_BYTES = 512 * 1024

export interface FetchRemoteCatalogOptions {
  timeoutMs?: number
  maxBytes?: number
  etag?: string
  fetchImpl?: typeof fetch
}

export interface RemoteCatalogResult {
  entries: CatalogEntry[]
  dropped: number
  etag: string
  notModified: boolean
}

export interface CatalogResolveOptions {
  url?: string
  fetchImpl?: typeof fetch
  timeoutMs?: number
  maxBytes?: number
  /** Override for tests; defaults to ~/.dsh/mcp-registry/catalog-cache.json. */
  cachePath?: string
  now?: () => number
  readCacheFile?: (path: string) => string | null
  writeCacheFile?: (path: string, data: string) => void
}

export interface ResolvedCatalog {
  entries: CatalogEntry[]
  source: 'bundled' | 'remote'
  fetchedAt: number | null
  etag: string
  error: string | null
  dropped: number
  cached: boolean
}

interface CacheRecord {
  version: 1
  url: string
  etag: string
  fetchedAt: number
  entries: CatalogEntry[]
}

function defaultCachePath(): string {
  return join(homedir(), '.dsh', 'mcp-registry', 'catalog-cache.json')
}

function defaultReadCacheFile(path: string): string | null {
  try { return readFileSync(path, 'utf8') } catch { return null }
}

function defaultWriteCacheFile(path: string, data: string): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, data, 'utf8')
}

function readCache(path: string, url: string, reader: (path: string) => string | null): CacheRecord | null {
  const raw = reader(path)
  if (raw === null) return null
  try {
    const value = JSON.parse(raw) as Partial<CacheRecord> | null
    if (!value || value.version !== 1 || value.url !== url) return null
    if (typeof value.fetchedAt !== 'number' || !Number.isFinite(value.fetchedAt)) return null
    const checked = validateCatalog(value.entries)
    if (checked.entries.length === 0 && checked.dropped > 0) return null
    return {
      version: 1, url, fetchedAt: value.fetchedAt,
      etag: typeof value.etag === 'string' ? value.etag : '',
      entries: checked.entries,
    }
  } catch {
    return null
  }
}

function writeCache(path: string, record: CacheRecord, writer: (path: string, data: string) => void): void {
  try { writer(path, JSON.stringify(record)) } catch { /* cache is an optimization; never fail a good fetch over it */ }
}

async function readLimited(response: Response, maxBytes: number): Promise<string> {
  const header = response.headers?.get?.('content-length')
  if (header) {
    const declared = Number(header)
    if (Number.isFinite(declared) && declared > maxBytes) throw new Error(`remote catalog exceeds ${maxBytes} bytes`)
  }
  const body = response.body
  if (body && typeof body.getReader === 'function') {
    const reader = body.getReader()
    const chunks: Uint8Array[] = []
    let total = 0
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        if (!value) continue
        total += value.byteLength
        if (total > maxBytes) {
          try { await reader.cancel() } catch { /* already closed */ }
          throw new Error(`remote catalog exceeds ${maxBytes} bytes`)
        }
        chunks.push(value)
      }
    } finally {
      try { reader.releaseLock() } catch { /* ignore */ }
    }
    const merged = new Uint8Array(total)
    let offset = 0
    for (const chunk of chunks) { merged.set(chunk, offset); offset += chunk.byteLength }
    return new TextDecoder().decode(merged)
  }
  const text = await response.text()
  if (new TextEncoder().encode(text).byteLength > maxBytes) throw new Error(`remote catalog exceeds ${maxBytes} bytes`)
  return text
}

/** Fetch one remote catalog. 304 returns notModified with an empty entries array. */
export async function fetchRemoteCatalog(url: string, options: FetchRemoteCatalogOptions = {}): Promise<RemoteCatalogResult> {
  const timeoutMs = Number.isFinite(options.timeoutMs) && (options.timeoutMs ?? 0) > 0 ? options.timeoutMs! : DEFAULT_TIMEOUT_MS
  const maxBytes = Number.isFinite(options.maxBytes) && (options.maxBytes ?? 0) > 0 ? options.maxBytes! : DEFAULT_MAX_BYTES
  const fetchImpl = options.fetchImpl ?? globalThis.fetch
  if (typeof fetchImpl !== 'function') throw new Error('fetch is not available in this host')
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(new Error(`remote catalog request timed out after ${timeoutMs}ms`))
    }, timeoutMs)
  })
  const run = async (): Promise<RemoteCatalogResult> => {
    const headers: Record<string, string> = { accept: 'application/json' }
    if (options.etag) headers['if-none-match'] = options.etag
    const response = await fetchImpl(url, { method: 'GET', headers, signal: controller.signal })
    if (response.status === 304) {
      return { entries: [], dropped: 0, etag: options.etag ?? '', notModified: true }
    }
    if (!response.ok) throw new Error(`remote catalog request failed: HTTP ${response.status}`)
    const text = await readLimited(response, maxBytes)
    let raw: unknown
    try { raw = JSON.parse(text) } catch { throw new Error('remote catalog is not valid JSON') }
    const checked = validateCatalog(raw)
    return {
      entries: checked.entries, dropped: checked.dropped, notModified: false,
      etag: response.headers?.get?.('etag') ?? '',
    }
  }
  try {
    return await Promise.race([run(), timeout])
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}

/**
 * Resolve the catalog shown by the console: bundled by default, merged with a
 * configured remote source when reachable. Any remote failure falls back to
 * bundled entries and carries a readable error (retryable from the UI).
 */
export async function resolveCatalog(options: CatalogResolveOptions = {}): Promise<ResolvedCatalog> {
  const bundled = [...BUNDLED_CATALOG]
  const url = (options.url ?? '').trim()
  if (url === '') {
    return { entries: bundled, source: 'bundled', fetchedAt: null, etag: '', error: null, dropped: 0, cached: false }
  }
  const cachePath = options.cachePath ?? defaultCachePath()
  const readFile = options.readCacheFile ?? defaultReadCacheFile
  const writeFile = options.writeCacheFile ?? defaultWriteCacheFile
  const now = options.now ?? Date.now
  const cached = readCache(cachePath, url, readFile)
  try {
    const remote = await fetchRemoteCatalog(url, {
      timeoutMs: options.timeoutMs, maxBytes: options.maxBytes, fetchImpl: options.fetchImpl,
      etag: cached?.etag ?? '',
    })
    if (remote.notModified) {
      if (!cached) throw new Error('remote catalog returned 304 without a usable cache')
      return {
        entries: mergeCatalog(bundled, cached.entries), source: 'remote', fetchedAt: cached.fetchedAt,
        etag: cached.etag, error: null, dropped: 0, cached: true,
      }
    }
    const fetchedAt = now()
    writeCache(cachePath, { version: 1, url, etag: remote.etag, fetchedAt, entries: remote.entries }, writeFile)
    return {
      entries: mergeCatalog(bundled, remote.entries), source: 'remote', fetchedAt,
      etag: remote.etag, error: null, dropped: remote.dropped, cached: false,
    }
  } catch (error) {
    return {
      entries: bundled, source: 'bundled', fetchedAt: null, etag: '',
      error: error instanceof Error ? error.message : String(error), dropped: 0, cached: false,
    }
  }
}
