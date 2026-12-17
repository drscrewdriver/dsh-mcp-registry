import { describe, expect, it } from 'vitest'
import {
  DARK_PAIRS, DARK_PARITY_CSS, DARK_PARITY_STYLE_ID, MIN_DARK_CONTRAST, contrastRatio,
  darkPairFailures, darkParityCss, injectDarkParityStyles, relativeLuminance,
} from '../src/client/visual/dark-parity.ts'
import { assertNoRawColor } from '../src/client/visual/tokens.ts'

describe('visual dark parity', () => {
  it('computes WCAG contrast for black and white as 21', () => {
    expect(contrastRatio([255, 255, 255], [0, 0, 0])).toBeCloseTo(21, 5)
    expect(relativeLuminance([255, 255, 255])).toBeCloseTo(1, 5)
    expect(relativeLuminance([0, 0, 0])).toBeCloseTo(0, 5)
  })

  it('every dark token pair meets 4.5 contrast', () => {
    expect(MIN_DARK_CONTRAST).toBe(4.5)
    expect(darkPairFailures()).toEqual([])
    for (const pair of DARK_PAIRS) {
      expect(contrastRatio(pair.fg, pair.bg)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('emits dark badge/text/border fixes without raw hex', () => {
    const css = darkParityCss()
    expect(css).toContain("[data-theme='dark']")
    expect(css).toContain('@media (prefers-color-scheme:dark)')
    expect(css).toContain(".mcr_badge[data-tone='ok']")
    expect(css).toContain(".mcr_badge[data-tone='warn']")
    expect(css).toContain(".mcr_badge[data-tone='err']")
    expect(css).toContain('.mcr_sub')
    expect(css).toContain('.mcr_row')
    expect(/#[0-9a-f]{3,8}\b/i.test(css)).toBe(false)
    expect(() => assertNoRawColor(css)).not.toThrow()
    expect(DARK_PARITY_CSS).toContain('dark')
  })

  it('injects CSS once per document with refcounted disposal', () => {
    interface SkinNode { id: string; textContent: string; parentNode: SkinNode | null }
    const head: { children: SkinNode[]; appendChild(c: SkinNode): SkinNode; removeChild(c: SkinNode): void } = {
      children: [],
      appendChild(c) { c.parentNode = head as unknown as SkinNode; this.children.push(c); return c },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null },
    }
    const doc = { head, createElement: () => ({ id: '', textContent: '', parentNode: null as unknown }) }
    const off1 = injectDarkParityStyles(doc as unknown as Parameters<typeof injectDarkParityStyles>[0])
    const off2 = injectDarkParityStyles(doc as unknown as Parameters<typeof injectDarkParityStyles>[0])
    expect(head.children.filter((c) => c.id === DARK_PARITY_STYLE_ID)).toHaveLength(1)
    off1()
    expect(head.children.some((c) => c.id === DARK_PARITY_STYLE_ID)).toBe(true)
    off2()
    expect(head.children.some((c) => c.id === DARK_PARITY_STYLE_ID)).toBe(false)
  })
})
