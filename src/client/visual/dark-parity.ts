/**
 * dsh-mcp-registry — dark parity contrast fixes (0.3.88 slice).
 *
 * Dark badge backgrounds, secondary text and borders are corrected with token
 * pairs whose computed WCAG contrast is >= 4.5. No raw hex colours.
 */
import { VISUAL, assertNoRawColor } from './tokens.ts'
import type { StyleDocumentLike } from '../theme.ts'

export const DARK_PARITY_STYLE_ID = 'mcr-v2-dark-parity-style'
export const MIN_DARK_CONTRAST = 4.5

export type Rgb = readonly [number, number, number]

export interface ContrastPair {
  name: string
  foreground: string
  background: string
  fg: Rgb
  bg: Rgb
}

export const DARK_PAIRS: readonly ContrastPair[] = [
  { name: 'badge-ok', foreground: 'var(--dsw-alias-state-success-primary, rgba(134,239,172,.95))', background: 'var(--dsw-alias-state-success-tertiary, rgba(20,44,28,.92))', fg: [134, 239, 172], bg: [20, 44, 28] },
  { name: 'badge-warn', foreground: 'var(--dsw-alias-state-warn-primary, rgba(253,206,134,.95))', background: 'var(--dsw-alias-state-warn-tertiary, rgba(48,36,16,.92))', fg: [253, 206, 134], bg: [48, 36, 16] },
  { name: 'badge-err', foreground: 'var(--dsw-alias-state-error-primary, rgba(252,165,165,.95))', background: 'var(--dsw-alias-state-error-tertiary, rgba(54,22,24,.92))', fg: [252, 165, 165], bg: [54, 22, 24] },
  { name: 'badge-idle', foreground: 'var(--dsw-alias-label-secondary, rgba(190,198,210,.95))', background: 'var(--dsw-alias-bg-module-platform, rgba(34,38,46,.92))', fg: [190, 198, 210], bg: [34, 38, 46] },
  { name: 'secondary-text', foreground: 'var(--dsw-alias-label-secondary, rgba(184,192,204,.92))', background: 'var(--dsw-alias-bg-base, rgba(22,26,34,.98))', fg: [184, 192, 204], bg: [22, 26, 34] },
  { name: 'border', foreground: 'var(--dsw-alias-border-l2, rgba(140,152,172,.55))', background: 'var(--dsw-alias-bg-base, rgba(22,26,34,.98))', fg: [140, 152, 172], bg: [22, 26, 34] },
] as const

function channel(value: number): number {
  const n = Math.min(255, Math.max(0, value)) / 255
  return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
}

export function relativeLuminance(rgb: Rgb): number {
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2])
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const bright = Math.max(la, lb)
  const dark = Math.min(la, lb)
  return (bright + 0.05) / (dark + 0.05)
}

export function darkPairFailures(pairs: readonly ContrastPair[] = DARK_PAIRS, min: number = MIN_DARK_CONTRAST): ContrastPair[] {
  return pairs.filter((pair) => contrastRatio(pair.fg, pair.bg) < min)
}

function darkRules(prefix: string): string[] {
  return [
    `${prefix} .mcr_badge[data-tone='ok'], ${prefix} .mcr_v2_badge[data-tone='ok']{background:var(--dsw-alias-state-success-tertiary, rgba(20,44,28,.92));color:var(--dsw-alias-state-success-primary, rgba(134,239,172,.95))}`,
    `${prefix} .mcr_badge[data-tone='warn'], ${prefix} .mcr_v2_badge[data-tone='warn']{background:var(--dsw-alias-state-warn-tertiary, rgba(48,36,16,.92));color:var(--dsw-alias-state-warn-primary, rgba(253,206,134,.95))}`,
    `${prefix} .mcr_badge[data-tone='err'], ${prefix} .mcr_v2_badge[data-tone='err']{background:var(--dsw-alias-state-error-tertiary, rgba(54,22,24,.92));color:var(--dsw-alias-state-error-primary, rgba(252,165,165,.95))}`,
    `${prefix} .mcr_badge[data-tone='idle'], ${prefix} .mcr_v2_badge[data-tone='idle']{background:var(--dsw-alias-bg-module-platform, rgba(34,38,46,.92));color:var(--dsw-alias-label-secondary, rgba(190,198,210,.95))}`,
    `${prefix} .mcr_sub, ${prefix} .mcr_v2_sub{color:var(--dsw-alias-label-secondary, rgba(184,192,204,.92))}`,
    `${prefix} .mcr_row, ${prefix} .mcr_v2_row{border-color:var(--dsw-alias-border-l2, rgba(140,152,172,.55))}`,
  ]
}

export function darkParityCss(): string {
  const v = VISUAL
  const rules: string[] = []
  rules.push(`[data-theme='dark'], [data-dsw-theme='dark']{color-scheme:dark}`)
  rules.push(`[data-theme='dark'], [data-dsw-theme='dark']{--dsw-v2-dark-parity:1}`)
  rules.push(...darkRules("[data-theme='dark'], [data-dsw-theme='dark']"))
  rules.push(`@media (prefers-color-scheme:dark){${darkRules('').map((rule) => rule.replace(/^\s+/, '')).join('')}}`)
  rules.push(`@media (prefers-reduced-motion:reduce){*{transition-duration:${v.motion.reduce}}}`)
  return assertNoRawColor(rules.join('\n'))
}

export const DARK_PARITY_CSS = darkParityCss()

const injected = new WeakMap<object, { node: StyleNodeLike; refs: number }>()
interface StyleNodeLike { id?: string; textContent?: string; parentNode?: { removeChild?(node: StyleNodeLike): unknown } }

export function injectDarkParityStyles(doc?: StyleDocumentLike): () => void {
  const host = doc ?? (globalThis as { document?: StyleDocumentLike }).document
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  const key = host as unknown as object
  let live = injected.get(key)
  if (!live) {
    const node = host.createElement('style') as StyleNodeLike
    node.id = DARK_PARITY_STYLE_ID
    node.textContent = darkParityCss()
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
