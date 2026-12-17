import { describe, expect, it } from 'vitest'
import { liveService, specReader } from '../src/client/seat-host.ts'

describe('specReader — the two slot-service shapes', () => {
  it('reads specDynamic when the line exposes it', () => {
    const slots = { specDynamic: (name: string) => (name === 'main' ? { name } : undefined), spec: () => 'wrong' }
    const spec = specReader(slots)!
    expect(spec('main')).toEqual({ name: 'main' })
    expect(spec('row')).toBeUndefined()
  })

  it('falls back to spec on 0.3.0-rc.2, where specDynamic is absent', () => {
    const slots = { spec: (name: string) => (name === 'main' ? { name } : undefined) }
    const spec = specReader(slots)!
    expect(spec('main')).toEqual({ name: 'main' })
  })

  it('binds the reader to the service, so a this-dependent method still works', () => {
    const slots = {
      seats: new Set(['main']),
      specDynamic(this: { seats: Set<string> }, name: string) {
        return this.seats.has(name) ? { name } : undefined
      },
    }
    const spec = specReader(slots)!
    expect(spec('main')).toEqual({ name: 'main' })
    slots.seats.add('row')
    expect(spec('row')).toEqual({ name: 'row' })
  })

  it('reports no reader for a service with neither surface', () => {
    expect(specReader(undefined)).toBeNull()
    expect(specReader({})).toBeNull()
    expect(specReader({ spec: 'nope' as unknown as () => unknown })).toBeNull()
  })
})

describe('liveService — a service may arrive after apply()', () => {
  it('re-reads the context on every call', () => {
    const box: { current?: unknown } = {}
    const ctx = { get: (name: string) => (name === 'slots' ? box.current : undefined) }
    expect(liveService(ctx, undefined, 'slots')).toBeUndefined()
    box.current = { id: 1 }
    expect(liveService(ctx, undefined, 'slots')).toEqual({ id: 1 })
  })

  it('prefers an explicit override and survives a throwing context', () => {
    const override = { id: 2 }
    expect(liveService({ get: () => ({ id: 3 }) }, override, 'slots')).toBe(override)
    expect(liveService({ get: () => { throw new Error('no such service') } }, undefined, 'slots')).toBeUndefined()
    expect(liveService(undefined, undefined, 'slots')).toBeUndefined()
  })
})
