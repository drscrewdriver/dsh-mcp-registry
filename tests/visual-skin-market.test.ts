import { describe, expect, it } from 'vitest'
import { MARKET_SKIN_CSS, SKIN_MARKET, SKIN_MARKET_STYLE_ID, injectMarketStyles, marketSkinCss } from '../src/client/visual/skin-market.ts'
import { VISUAL, assertNoRawColor } from '../src/client/visual/tokens.ts'

const css = marketSkinCss()

describe('market skin stylesheet', () => {
  it('is token-only and never uses transition: all', () => {
    expect(css).toBe(MARKET_SKIN_CSS)
    expect(() => assertNoRawColor(css)).not.toThrow()
    expect(css.toLowerCase()).not.toContain('transition:all')
    expect(css.toLowerCase()).not.toContain('transition: all')
  })

  it('lays cards out as 3 / 2 / 1 columns via container queries with a supports fallback', () => {
    expect(css).toContain(`.${SKIN_MARKET.root}{box-sizing:border-box;display:flex;flex-direction:column;gap:${VISUAL.space[12]};min-width:0;container-type:inline-size}`)
    expect(css).toContain(`.${SKIN_MARKET.grid}{box-sizing:border-box;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${VISUAL.grid.gap};min-width:0}`)
    expect(css).toContain(`@container (max-width:959px){.${SKIN_MARKET.grid}{grid-template-columns:repeat(2,minmax(0,1fr))}}`)
    expect(css).toContain(`@container (max-width:639px){.${SKIN_MARKET.grid}{grid-template-columns:1fr}}`)
    expect(css).toContain('@supports not (container-type:inline-size)')
    expect(css).toContain('@media (max-width:959px)')
    expect(css).toContain('@media (max-width:639px)')
  })

  it('styles group headings, the more button and the pill chips', () => {
    expect(css).toContain(`.${SKIN_MARKET.sectionTitle}{margin:0;font-size:${VISUAL.type.md};font-weight:${VISUAL.weight.semibold}`)
    expect(css).toContain(`.${SKIN_MARKET.sectionMore}`)
    expect(css).toContain(`.${SKIN_MARKET.chip}`)
    expect(css).toContain('border-radius:999px')
    expect(css).toContain(`.${SKIN_MARKET.chip}:hover{background-color:var(--dsw-alias-interactive-bg-hover`)
    expect(css).toContain(`.${SKIN_MARKET.chip}:focus-visible{outline:2px solid var(--dsw-focus-ring-color`)
    expect(css).toContain(`.${SKIN_MARKET.chip}[aria-pressed='true']`)
    expect(css).toContain(`.${SKIN_MARKET.chipActive}`)
  })

  it('gives featured cards a distinct border and all cards hover elevation + focus ring', () => {
    expect(css).toContain(`.${SKIN_MARKET.cardFeatured}{border-color:var(--dsw-alias-state-warn-primary`)
    expect(css).toContain(`.${SKIN_MARKET.card}[data-featured='true']{border-color:var(--dsw-alias-state-warn-primary`)
    const hover = `.${SKIN_MARKET.card}:hover{background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));box-shadow:${VISUAL.elevation.e1};border-color:var(--dsw-alias-border-l2, rgba(127,127,127,.35))}`
    expect(css).toContain(hover)
    expect(css).toContain(`.${SKIN_MARKET.card}:focus-visible{outline:2px solid var(--dsw-focus-ring-color`)
    expect(css).toContain('outline-offset:2px')
    expect(css).toContain(`.${SKIN_MARKET.search}:focus-visible{outline:2px solid var(--dsw-focus-ring-color`)
    expect(css).toContain(`.${SKIN_MARKET.sectionMore}:focus-visible{outline:2px solid var(--dsw-focus-ring-color`)
  })

  it('clamps summaries to two lines and gives the 36px lead block title treatment', () => {
    expect(css).toContain(`.${SKIN_MARKET.summary}{margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden`)
    expect(css).toContain(`.${SKIN_MARKET.lead}{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:36px;height:36px`)
    expect(css).toContain(`.${SKIN_MARKET.title}{margin:0;font-size:${VISUAL.type.md};font-weight:${VISUAL.weight.semibold};line-height:${VISUAL.line.md}`)
    expect(css).toContain('transition:background-color 120ms')
  })

  it('stops all motion under prefers-reduced-motion', () => {
    expect(css).toContain('@media (prefers-reduced-motion:reduce)')
    expect(css).toContain(`.${SKIN_MARKET.root},.${SKIN_MARKET.root} *{transition-duration:${VISUAL.motion.reduce} !important;animation:none !important}`)
  })
})

describe('injectMarketStyles', () => {
  interface FakeNode { id: string; textContent: string; parentNode: FakeHead | null }
  interface FakeHead { children: FakeNode[]; appendChild(node: FakeNode): FakeNode; removeChild(node: FakeNode): void }
  function fakeHead(): FakeHead {
    const head: FakeHead = {
      children: [],
      appendChild(node) { node.parentNode = head; this.children.push(node); return node },
      removeChild(node) { const i = this.children.indexOf(node); if (i >= 0) this.children.splice(i, 1); node.parentNode = null },
    }
    return head
  }
  function fakeDoc() {
    const head = fakeHead()
    return {
      head,
      createElement: () => ({ id: '', textContent: '', parentNode: null as FakeHead | null }),
    } as unknown as Parameters<typeof injectMarketStyles>[0]
  }

  it('shares one style node per document and removes it only after the last disposer', () => {
    const doc = fakeDoc()!
    const head = (doc as unknown as { head: FakeHead }).head
    const off1 = injectMarketStyles(doc)
    const off2 = injectMarketStyles(doc)
    expect(head.children.filter((node) => node.id === SKIN_MARKET_STYLE_ID)).toHaveLength(1)
    expect(head.children[0]!.textContent).toBe(css)
    off1()
    off1()
    expect(head.children.some((node) => node.id === SKIN_MARKET_STYLE_ID)).toBe(true)
    off2()
    expect(head.children.some((node) => node.id === SKIN_MARKET_STYLE_ID)).toBe(false)
  })

  it('keeps separate documents independent and tolerates a missing document', () => {
    const a = fakeDoc()!
    const b = fakeDoc()!
    const offA = injectMarketStyles(a)
    injectMarketStyles(b)
    offA()
    expect((a as unknown as { head: FakeHead }).head.children).toHaveLength(0)
    expect((b as unknown as { head: FakeHead }).head.children).toHaveLength(1)
    expect(typeof injectMarketStyles(undefined)).toBe('function')
  })
})
