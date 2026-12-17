import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  MOTION_CSS, MOTION_STYLE_ID, MOTION_TRANSITION_PROPERTIES, injectMotionStyles, motionCss, transitionFor,
} from '../src/client/visual/motion.ts'
import { assertNoRawColor } from '../src/client/visual/tokens.ts'

describe('visual motion', () => {
  it('builds transitions from explicit properties and never allows all', () => {
    expect(MOTION_TRANSITION_PROPERTIES).toContain('opacity')
    const rule = transitionFor(['opacity', 'transform'], '120ms')
    expect(rule).toContain('opacity, transform')
    expect(rule).toContain('120ms')
    expect(rule).not.toMatch(/\ball\b/)
    expect(transitionFor(['all'])).toBe('none')
    expect(transitionFor(['all', 'color'])).toContain('color')
    expect(transitionFor(['all', 'color'])).not.toMatch(/\ball\b/)
  })

  it('defines focus ring, shimmer and a reduced-motion stop for everything', () => {
    const css = motionCss()
    expect(css).toContain('var(--dsw-focus-ring-color')
    expect(css).toContain(':focus-visible')
    expect(css).toContain('animation:mcr_v2_shimmer')
    expect(css).toContain('@media (prefers-reduced-motion:reduce)')
    expect(css).toContain('animation:none!important')
    expect(css).toContain('transition-duration:0ms!important')
    expect(css).not.toMatch(/transition\s*:\s*all/i)
    expect(() => assertNoRawColor(css)).not.toThrow()
    expect(MOTION_CSS).toContain('mcr_v2_transition')
  })

  it('has zero transition: all in the visual modules', () => {
    const dir = join(process.cwd(), 'src', 'client', 'visual')
    const offenders: string[] = []
    for (const name of readdirSync(dir)) {
      if (!name.endsWith('.ts')) continue
      const text = readFileSync(join(dir, name), 'utf8')
      if (/transition\s*:\s*all/i.test(text)) offenders.push(name)
    }
    expect(offenders).toEqual([])
  })

  it('injects CSS once per document with refcounted disposal', () => {
    interface SkinNode { id: string; textContent: string; parentNode: SkinNode | null }
    const head: { children: SkinNode[]; appendChild(c: SkinNode): SkinNode; removeChild(c: SkinNode): void } = {
      children: [],
      appendChild(c) { c.parentNode = head as unknown as SkinNode; this.children.push(c); return c },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null },
    }
    const doc = { head, createElement: () => ({ id: '', textContent: '', parentNode: null as unknown }) }
    const off1 = injectMotionStyles(doc as unknown as Parameters<typeof injectMotionStyles>[0])
    const off2 = injectMotionStyles(doc as unknown as Parameters<typeof injectMotionStyles>[0])
    expect(head.children.filter((c) => c.id === MOTION_STYLE_ID)).toHaveLength(1)
    off1()
    expect(head.children.some((c) => c.id === MOTION_STYLE_ID)).toBe(true)
    off2()
    expect(head.children.some((c) => c.id === MOTION_STYLE_ID)).toBe(false)
  })
})
