import { describe, expect, it } from 'vitest'
import { VISUAL, assertNoRawColor, tokenCss } from '../src/client/visual/tokens.ts'

describe('visual tokens v2', () => {
  it('offers exactly the six-step type scale', () => {
    expect(Object.values(VISUAL.type)).toEqual(['11px', '12px', '13px', '15px', '18px', '24px'])
    expect(Object.values(VISUAL.line)).toEqual(['16px', '18px', '20px', '22px', '32px'])
    expect(Object.values(VISUAL.weight)).toEqual([400, 500, 600])
  })

  it('offers the four radii and the spacing scale', () => {
    expect(Object.values(VISUAL.radius)).toEqual(['8px', '12px', '16px', '999px'])
    expect(Object.values(VISUAL.space)).toEqual(['2px', '4px', '6px', '8px', '12px', '16px', '20px', '24px', '32px'])
  })

  it('keeps all three elevations on host tokens with a fallback', () => {
    for (const [level, value] of Object.entries(VISUAL.elevation)) {
      expect(value, level).toMatch(/^var\(--dsw-alias-elevation-\d+, .+\)$/)
    }
    expect(tokenCss()).toContain(VISUAL.elevation.e1)
    expect(tokenCss()).toContain(VISUAL.elevation.e3)
  })

  it('pins the motion and grid contracts', () => {
    expect(VISUAL.motion).toMatchObject({ hover: '120ms', enter: '180ms', progress: '200ms', reduce: '0ms' })
    expect(VISUAL.grid.template).toBe('repeat(auto-fill, minmax(280px, 1fr))')
    expect(VISUAL.grid.gap).toBe('12px')
  })

  it('rejects raw colours outside a var fallback and accepts the token sheet', () => {
    expect(() => assertNoRawColor('.x{color:#fff}')).toThrow(/raw colour/)
    expect(() => assertNoRawColor('.x{background:rgb(1 2 3)}')).toThrow(/raw colour/)
    expect(() => assertNoRawColor('.x{box-shadow:var(--dsw-alias-elevation-1, rgba(0,0,0,.1))}')).not.toThrow()
    expect(() => assertNoRawColor(tokenCss())).not.toThrow()
    expect(tokenCss()).not.toMatch(/transition:\s*all/)
  })
})
