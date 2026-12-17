import { describe, expect, it } from 'vitest'
import {
  BADGE, BADGE_TONE_TOKENS, BADGE_TONES, BUTTON, BUTTON_VARIANTS, CHIP, DIVIDER, KBD,
  LEADING, PRIMITIVE_ROOTS, PRIMITIVES_CSS, SKELETON, SPINNER,
  badgeClass, buttonClass, primitivesCss, skeletonClass,
} from '../src/client/visual/primitives.ts'
import { PRIMITIVES_STYLE_ID, injectPrimitivesStyles } from '../src/client/visual/primitive-inject.ts'
import { VISUAL, assertNoRawColor } from '../src/client/visual/tokens.ts'

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

describe('visual primitives', () => {
  it('gives every primitive the four interaction states', () => {
    const css = primitivesCss()
    for (const root of PRIMITIVE_ROOTS) {
      const cls = escapeRe(root)
      expect(css, root + ':hover').toMatch(new RegExp(`\\.${cls}:hover\\b`))
      expect(css, root + ':active').toMatch(new RegExp(`\\.${cls}:active\\b`))
      expect(css, root + ':focus-visible').toMatch(new RegExp(`\\.${cls}:focus-visible\\b`))
      expect(css, root + '[disabled]').toMatch(new RegExp(`\\.${cls}\\[disabled\\]`))
    }
  })

  it('derives the hover transition from VISUAL.motion.hover for every primitive', () => {
    const css = primitivesCss()
    for (const root of PRIMITIVE_ROOTS) {
      const block = new RegExp(`\\.${escapeRe(root)}\\{[^}]*\\}`).exec(css)?.[0] ?? ''
      expect(block, root).toContain('transition:')
      expect(block, root).toContain(VISUAL.motion.hover)
    }
    expect(css).not.toMatch(/transition:\s*all/)
  })

  it('maps all five badge tones to a soft tertiary surface and strong primary text', () => {
    expect(BADGE_TONES).toEqual(['ok', 'warn', 'err', 'idle', 'info'])
    for (const tone of BADGE_TONES) {
      const cls = BADGE.tones[tone]
      const tokens = BADGE_TONE_TOKENS[tone]
      expect(primitivesCss()).toContain(`.${cls}{background:${tokens.bg};color:${tokens.fg}}`)
      if (tone !== 'idle') {
        expect(tokens.bg).toMatch(/var\(--dsw-alias-state-[a-z]+-tertiary,/)
        expect(tokens.fg).toMatch(/var\(--dsw-alias-state-[a-z]+-primary,/)
      }
    }
  })

  it('exposes button, badge and skeleton class helpers', () => {
    expect(buttonClass()).toBe(BUTTON.base)
    expect(buttonClass('primary')).toBe(`${BUTTON.base} ${BUTTON.primary}`)
    for (const variant of BUTTON_VARIANTS) expect(buttonClass(variant)).toContain(BUTTON[variant])
    expect(badgeClass('warn')).toBe(`${BADGE.base} ${BADGE.tones.warn}`)
    expect(skeletonClass('row')).toBe(`${SKELETON.base} ${SKELETON.row}`)
    expect(skeletonClass()).toBe(`${SKELETON.base} ${SKELETON.text}`)
    expect([CHIP, LEADING, DIVIDER, KBD, SPINNER]).toHaveLength(5)
  })

  it('never emits raw colours outside var fallbacks', () => {
    expect(() => assertNoRawColor(primitivesCss())).not.toThrow()
    expect(PRIMITIVES_CSS).toContain('mcr_v2_btn')
  })
})

describe('injectPrimitivesStyles', () => {
  interface FakeNode { id: string; textContent: string; parentNode: FakeHead | null }
  interface FakeHead { children: FakeNode[]; appendChild(node: FakeNode): FakeNode; removeChild(node: FakeNode): void }
  function fakeDoc() {
    const head: FakeHead = {
      children: [],
      appendChild(node) { node.parentNode = head; this.children.push(node); return node },
      removeChild(node) { const i = this.children.indexOf(node); if (i >= 0) this.children.splice(i, 1); node.parentNode = null },
    }
    return {
      head,
      createElement: () => ({ id: '', textContent: '', parentNode: null as FakeHead | null }),
    } as unknown as Parameters<typeof injectPrimitivesStyles>[0]
  }

  it('shares one style node per document and removes it only after the last disposer', () => {
    const doc = fakeDoc()!
    const head = (doc as unknown as { head: FakeHead }).head
    const off1 = injectPrimitivesStyles(doc)
    const off2 = injectPrimitivesStyles(doc)
    expect(head.children.filter((node) => node.id === PRIMITIVES_STYLE_ID)).toHaveLength(1)
    expect(head.children[0]!.textContent).toBe(PRIMITIVES_CSS)
    off1()
    off1()
    expect(head.children.some((node) => node.id === PRIMITIVES_STYLE_ID)).toBe(true)
    off2()
    expect(head.children.some((node) => node.id === PRIMITIVES_STYLE_ID)).toBe(false)
  })

  it('keeps separate documents independent and tolerates a missing document', () => {
    const a = fakeDoc()!
    const b = fakeDoc()!
    const offA = injectPrimitivesStyles(a)
    injectPrimitivesStyles(b)
    offA()
    expect((a as unknown as { head: FakeHead }).head.children).toHaveLength(0)
    expect((b as unknown as { head: FakeHead }).head.children).toHaveLength(1)
    expect(typeof injectPrimitivesStyles(undefined)).toBe('function')
  })
})
