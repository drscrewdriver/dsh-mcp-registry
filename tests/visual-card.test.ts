import { describe, expect, it } from 'vitest'
import { CARD, CARD_CSS, CARD_METRICS, GRID_TEMPLATE, cardCss, cardHeight, columnsFor } from '../src/client/visual/card.ts'
import { VISUAL, assertNoRawColor } from '../src/client/visual/tokens.ts'

describe('visual card + grid', () => {
  it('pins the grid template and gap to VISUAL', () => {
    expect(GRID_TEMPLATE).toBe(VISUAL.grid.template)
    expect(GRID_TEMPLATE).toBe('repeat(auto-fill, minmax(280px, 1fr))')
    expect(cardCss()).toContain(`grid-template-columns:${GRID_TEMPLATE};gap:${VISUAL.grid.gap}`)
  })

  it('maps 320/640/960 to 1/2/3 columns', () => {
    expect(columnsFor(320)).toBe(1)
    expect(columnsFor(640)).toBe(2)
    expect(columnsFor(960)).toBe(3)
    expect(columnsFor(0)).toBe(1)
    expect(columnsFor(639)).toBe(1)
    expect(columnsFor(959)).toBe(2)
    expect(columnsFor(Number.NaN)).toBe(1)
  })

  it('makes the whole card clickable with a covering ::after and a focus ring', () => {
    const css = cardCss()
    expect(css).toMatch(/::after\{[^}]*position:absolute;inset:0/)
    expect(css).toContain(':focus-within')
    expect(css).toContain('outline-offset:2px')
    expect(css).toContain(`.${CARD.clickable}::after`)
  })

  it('uses border-box on the card and grid and shares card metrics', () => {
    const css = cardCss()
    expect(css).toMatch(new RegExp(`\\.${CARD.base}\\{[^}]*box-sizing:border-box`))
    expect(css).toMatch(new RegExp(`\\.${CARD.grid}\\{[^}]*box-sizing:border-box`))
    expect(cardHeight()).toBe(CARD_METRICS.minHeight)
    expect(CARD_METRICS.paddingX).toBe(16)
    expect(CARD_METRICS.paddingY).toBe(14)
  })

  it('ships container-query rules plus the no-container fallback', () => {
    const css = cardCss()
    expect(css).toContain('@container (max-width:959px)')
    expect(css).toContain('@container (max-width:639px)')
    expect(css).toContain('@supports not (container-type:inline-size)')
    expect(CARD_CSS).toContain('repeat(2,minmax(0,1fr))')
  })

  it('never emits raw colours outside var fallbacks', () => {
    expect(() => assertNoRawColor(cardCss())).not.toThrow()
  })
})
