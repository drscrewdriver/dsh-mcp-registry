/**
 * dsh-mcp-registry — unified motion, focus ring and reduced-motion rules (0.3.87).
 *
 * One transition helper with explicit properties (no blanket shorthand),
 * a shared focus ring and a reduced-motion block that stops animations/shimmer.
 */
import { VISUAL, assertNoRawColor } from './tokens.ts'
import type { StyleDocumentLike } from '../theme.ts'

export const MOTION_STYLE_ID = 'mcr-v2-motion-style'

export const MOTION_TRANSITION_PROPERTIES = [
  'background-color', 'border-color', 'color', 'opacity', 'transform', 'box-shadow',
] as const

/** Explicit transition rule: `all` is never allowed through. */
export function transitionFor(properties: readonly string[], duration: string = VISUAL.motion.hover): string {
  const clean = properties
    .map((prop) => String(prop).trim())
    .filter((prop) => prop !== '' && !/\ball\b/i.test(prop))
  if (clean.length === 0) return 'none'
  return `${clean.join(', ')} ${duration} ${VISUAL.motion.easing}`
}

export function motionCss(): string {
  const v = VISUAL
  const m = v.motion
  const rules: string[] = []
  const add = (selector: string, body: string): void => { rules.push(`${selector}{${body}}`) }
  add('.mcr_v2_transition', `transition-property:${MOTION_TRANSITION_PROPERTIES.join(',')};transition-duration:${m.hover};transition-timing-function:${m.easing}`)
  add('.mcr_v2_focusable:focus-visible, .mcr_v2_focus:focus-visible', 'outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px')
  add('.mcr_v2_shimmer', `background:linear-gradient(90deg, transparent, var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08)), transparent);background-size:200% 100%;animation:mcr_v2_shimmer 1.4s linear infinite`)
  rules.push('@keyframes mcr_v2_shimmer{from{background-position:200% 0}to{background-position:-200% 0}}')
  rules.push('@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:0ms!important;animation-iteration-count:1!important;transition-duration:0ms!important;scroll-behavior:auto!important}.mcr_v2_shimmer,[data-skeleton]{animation:none!important}}')
  return assertNoRawColor(rules.join('\n'))
}

export const MOTION_CSS = motionCss()

const injected = new WeakMap<object, { node: StyleNodeLike; refs: number }>()
interface StyleNodeLike { id?: string; textContent?: string; parentNode?: { removeChild?(node: StyleNodeLike): unknown } }

export function injectMotionStyles(doc?: StyleDocumentLike): () => void {
  const host = doc ?? (globalThis as { document?: StyleDocumentLike }).document
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  const key = host as unknown as object
  let live = injected.get(key)
  if (!live) {
    const node = host.createElement('style') as StyleNodeLike
    node.id = MOTION_STYLE_ID
    node.textContent = motionCss()
    host.head.appendChild(node)
    live = { node, refs: 0 }
    injected.set(key, live)
  }
  const record = live
  record.refs += 1
  let released = false
  return () => {
    if (released) return
    released = true
    record.refs -= 1
    if (record.refs > 0) return
    injected.delete(key)
    try {
      const parent = record.node.parentNode
      if (parent && typeof parent.removeChild === 'function') parent.removeChild(record.node)
    } catch { /* document gone */ }
  }
}
