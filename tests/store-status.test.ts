import { describe, expect, it, vi } from 'vitest'
import { createStatusStore, type StatusProviderInput } from '../src/client/store.ts'

interface Row extends Record<string, unknown> { id: string; enabled?: boolean; notes?: string }

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: Error) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

describe('createStatusStore', () => {
  it('merges concurrent refreshes into one request', async () => {
    const gate = deferred<StatusProviderInput<Row>>()
    const fetchStatus = vi.fn(() => gate.promise)
    const store = createStatusStore<Row>(fetchStatus)
    const a = store.refresh()
    const b = store.refresh()
    const c = store.refresh()
    expect(fetchStatus).toHaveBeenCalledTimes(1)
    gate.resolve({ connectors: [{ id: 'a' }, { id: 'b' }] })
    const [ra, rb, rc] = await Promise.all([a, b, c])
    expect(ra.rows.map((row) => row.id)).toEqual(['a', 'b'])
    expect(rb).toBe(rc)
    expect(store.getSnapshot().loading).toBe(false)
    expect(store.getSnapshot().revision).toBe(1)
  })

  it('keeps the last good rows when the request fails and stamps staleAt', async () => {
    let mode: 'ok' | 'fail' = 'ok'
    const fetchStatus = vi.fn(async () => {
      if (mode === 'fail') throw new Error('bridge down')
      return { connectors: [{ id: 'a', enabled: true }] }
    })
    const store = createStatusStore<Row>(fetchStatus, { now: () => 1234 })
    await store.refresh()
    mode = 'fail'
    const failed = await store.refresh()
    expect(failed.error).toBe('bridge down')
    expect(failed.staleAt).toBe(1234)
    expect(failed.rows.map((row) => row.id)).toEqual(['a'])
    expect(store.row('a')?.enabled).toBe(true)
    expect(failed.loading).toBe(false)
  })

  it('marks loading before the payload lands and bumps revision once per settle', async () => {
    const gate = deferred<StatusProviderInput<Row>>()
    const store = createStatusStore<Row>(() => gate.promise)
    const seen: { loading: boolean; revision: number }[] = []
    store.subscribe((snapshot) => seen.push({ loading: snapshot.loading, revision: snapshot.revision }))
    const run = store.refresh()
    gate.resolve({ connectors: [] })
    await run
    expect(seen).toEqual([{ loading: true, revision: 0 }, { loading: false, revision: 1 }])
  })

  it('patches one row without waking the whole-table subscribers', async () => {
    const fetchStatus = vi.fn(async () => ({ connectors: [{ id: 'a', enabled: false }, { id: 'b', enabled: false }] }))
    const store = createStatusStore<Row>(fetchStatus)
    await store.refresh()
    const global = vi.fn()
    const rowA = vi.fn()
    const rowB = vi.fn()
    store.subscribe(global)
    store.subscribeRow('a', rowA)
    store.subscribeRow('b', rowB)
    store.patchRow('a', { enabled: true, notes: 'probed' })
    expect(global).not.toHaveBeenCalled()
    expect(rowA).toHaveBeenCalledTimes(1)
    expect(rowB).not.toHaveBeenCalled()
    expect(rowA.mock.calls[0]?.[0]).toEqual({ id: 'a', enabled: true, notes: 'probed' })
    const snapshot = store.getSnapshot()
    expect(snapshot.rows.map((row) => row.enabled)).toEqual([true, false])
    expect(snapshot.revision).toBe(1)
  })

  it('ignores patches for unknown ids', async () => {
    const store = createStatusStore<Row>(async () => ({ connectors: [{ id: 'a' }] }))
    await store.refresh()
    const before = store.getSnapshot()
    const global = vi.fn()
    store.subscribe(global)
    store.patchRow('ghost', { enabled: true })
    expect(store.getSnapshot()).toBe(before)
    expect(global).not.toHaveBeenCalled()
    expect(store.row('ghost')).toBeUndefined()
  })

  it('surfaces a damaged registry without failing the snapshot', async () => {
    const store = createStatusStore<Row>(async () => ({ connectors: [], damaged: true, damageReason: 'bad json', corruptFile: 'registry.json' }))
    const snapshot = await store.refresh()
    expect(snapshot.damaged).toBe('bad json — registry.json')
    expect(snapshot.error).toBeNull()
  })

  it('reports fetch errors to the optional sink', async () => {
    const onError = vi.fn()
    const store = createStatusStore<Row>(async () => { throw new Error('nope') }, { onError })
    await store.refresh()
    expect(onError).toHaveBeenCalledTimes(1)
    expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(Error)
  })

  it('stops notifying after a subscriber disposes', async () => {
    const store = createStatusStore<Row>(async () => ({ connectors: [] }))
    const listener = vi.fn()
    const off = store.subscribe(listener)
    off()
    await store.refresh()
    expect(listener).not.toHaveBeenCalled()
  })
})
