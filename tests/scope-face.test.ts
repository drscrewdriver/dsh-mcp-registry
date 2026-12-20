/**
 * The settings card must find the config handle through BOTH shapes the host
 * hands over (2026-12-20 regression).
 *
 * The host's `bindInjectSources` spreads an `inject()` face verbatim — a
 * function-valued member arrives as that function, never called. The family
 * tab and the plugins-page card therefore deliver `scope: () => handle`, while
 * `renderOwn` used to deliver the handle itself. 0.3.9x read only the handle,
 * so `getSnapshot` was looked up ON THE GETTER, `ready` stayed false, and every
 * card rendered the "config unreadable on this host line" notice on a host
 * that serves `configForms` perfectly well.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { SCOPE_POLL_MS, resolveScope, scopeReadiness } from '../src/client/scope-face.ts'

const CARD = readFileSync(new URL('../src/client/index.ts', import.meta.url), 'utf8')

function fakeHandle() {
  const snapshot = { status: 'ready', value: { enabled: true }, writable: true, revision: 3 }
  return {
    getSnapshot: () => snapshot,
    subscribe: () => () => {},
    set: async () => true,
  }
}

describe('resolveScope', () => {
  it('accepts a plain handle (renderOwn / 0.2.12 shape)', () => {
    const handle = fakeHandle()
    expect(resolveScope(handle)).toBe(handle)
  })

  it('CALLS a getter and accepts the handle it returns (family tab / plugins card shape)', () => {
    const handle = fakeHandle()
    expect(resolveScope(() => handle)).toBe(handle)
  })

  it('picks up a handle that only materializes on a later render', () => {
    const handle = fakeHandle()
    let armed = false
    const getter = () => (armed ? handle : undefined)
    expect(resolveScope(getter)).toBeUndefined()
    armed = true
    expect(resolveScope(getter)).toBe(handle)
  })

  it('treats a throwing getter as "not ready", never as a crash', () => {
    expect(resolveScope(() => { throw new Error('service not mounted') })).toBeUndefined()
  })

  it('rejects non-handles so the card shows the notice instead of a blank form', () => {
    expect(resolveScope(undefined)).toBeUndefined()
    expect(resolveScope(null)).toBeUndefined()
    expect(resolveScope({})).toBeUndefined()
    expect(resolveScope(() => ({}))).toBeUndefined()
  })

  it('keeps the 0.2.13 re-render cadence for a late-arriving service', () => {
    expect(SCOPE_POLL_MS).toBe(500)
  })
})

describe('scopeReadiness', () => {
  it('reports unavailable when this host serves no config handle', () => {
    expect(scopeReadiness(undefined, null)).toBe('unavailable')
  })

  it('reports unavailable when the host serves configForms but not this namespace', () => {
    expect(scopeReadiness(fakeHandle(), { status: 'unavailable' })).toBe('unavailable')
  })

  it('keeps a loading snapshot READY — no values yet is not "unreadable"', () => {
    expect(scopeReadiness(fakeHandle(), { status: 'loading' })).toBe('ready')
    expect(scopeReadiness(fakeHandle(), null)).toBe('ready')
    expect(scopeReadiness(fakeHandle(), { status: 'ready', value: {} })).toBe('ready')
  })
})

describe('SettingsCard reads the scope through resolveScope', () => {
  it('normalizes props.scope instead of assuming a handle', () => {
    // The regression: `const scope = props.scope` + `typeof scope.getSnapshot`
    // looked for getSnapshot ON the getter and always found nothing.
    expect(CARD).toMatch(/const scope = resolveScope\(props\.scope\)/)
    expect(CARD).not.toMatch(/const scope = props\.scope\b/)
  })

  it('polls for the handle while it has not materialized', () => {
    expect(CARD).toMatch(/setInterval\(/)
    expect(CARD).toMatch(/SCOPE_POLL_MS/)
  })
})
