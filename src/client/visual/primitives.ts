/**
 * dsh-mcp-registry — visual primitives (0.3.76 slice).
 *
 * Buttons, badges, chips, leading, divider, skeleton, kbd and spinner share one
 * class vocabulary and one stylesheet built from VISUAL. Every primitive ships
 * hover/active/focus-visible/disabled states and the 120ms hover transition.
 * Colours are always host aliases (fallbacks live inside `var(...)`).
 */
import type { StyleDocumentLike } from '../theme.ts'
import { VISUAL, assertNoRawColor } from './tokens.ts'

export const PRIMITIVES_STYLE_ID = 'mcr-v2-primitives-style'

export const BUTTON_VARIANTS = ['primary', 'ghost', 'danger', 'icon'] as const
export type ButtonVariant = (typeof BUTTON_VARIANTS)[number]

export const BUTTON = {
  base: 'mcr_v2_btn',
  primary: 'mcr_v2_btn_primary',
  ghost: 'mcr_v2_btn_ghost',
  danger: 'mcr_v2_btn_danger',
  icon: 'mcr_v2_btn_icon',
} as const

export const BADGE_TONES = ['ok', 'warn', 'err', 'idle', 'info'] as const
export type BadgeTone = (typeof BADGE_TONES)[number]

export const BADGE = {
  base: 'mcr_v2_badge',
  tones: {
    ok: 'mcr_v2_badge_ok',
    warn: 'mcr_v2_badge_warn',
    err: 'mcr_v2_badge_err',
    idle: 'mcr_v2_badge_idle',
    info: 'mcr_v2_badge_info',
  },
} as const

/** Badge surfaces: soft tertiary background + strong primary text. */
export const BADGE_TONE_TOKENS = {
  ok: {
    bg: 'var(--dsw-alias-state-success-tertiary, rgba(103,194,58,.14))',
    fg: 'var(--dsw-alias-state-success-primary, rgba(103,194,58,.95))',
  },
  warn: {
    bg: 'var(--dsw-alias-state-warn-tertiary, rgba(230,162,60,.14))',
    fg: 'var(--dsw-alias-state-warn-primary, rgba(230,162,60,.95))',
  },
  err: {
    bg: 'var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.14))',
    fg: 'var(--dsw-alias-state-error-primary, rgba(245,108,108,.95))',
  },
  idle: {
    bg: 'var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08))',
    fg: 'var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))',
  },
  info: {
    bg: 'var(--dsw-alias-state-business-tertiary, rgba(64,158,255,.14))',
    fg: 'var(--dsw-alias-state-business-primary, rgba(64,158,255,.95))',
  },
} as const

export const CHIP = 'mcr_v2_chip'
export const LEADING = 'mcr_v2_leading'
export const DIVIDER = 'mcr_v2_divider'
export const SKELETON = {
  base: 'mcr_v2_skeleton',
  row: 'mcr_v2_skeleton_row',
  card: 'mcr_v2_skeleton_card',
  text: 'mcr_v2_skeleton_text',
} as const
export const KBD = 'mcr_v2_kbd'
export const SPINNER = 'mcr_v2_spinner'

/** The class names that each carry the four interaction states. */
export const PRIMITIVE_ROOTS = [
  BUTTON.base, BADGE.base, CHIP, LEADING, DIVIDER, SKELETON.base, KBD, SPINNER,
] as const

export const SKELETON_SIZE = { row: 40, card: 132, text: 18 } as const

export function buttonClass(variant: ButtonVariant | 'base' = 'base'): string {
  return variant === 'base' ? BUTTON.base : `${BUTTON.base} ${BUTTON[variant]}`
}

export function badgeClass(tone: BadgeTone): string {
  return `${BADGE.base} ${BADGE.tones[tone]}`
}

export function skeletonClass(kind: keyof typeof SKELETON_SIZE = 'text'): string {
  return `${SKELETON.base} ${SKELETON[kind]}`
}

const FOCUS_RING = 'outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px'
const HOVER_BG = 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10))'
const ACTIVE_BG = 'var(--dsw-alias-bg-layer-3, rgba(127,127,127,.16))'

function motionDeclarations(): string {
  const m = VISUAL.motion
  return `transition:background-color ${m.hover} ${m.easing},border-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing},opacity ${m.hover} ${m.easing}`
}

/** Complete primitive stylesheet (host tokens + fallbacks only). */
export function primitivesCss(): string {
  const v = VISUAL
  const rules: string[] = []
  const add = (selector: string, body: string): void => { rules.push(`${selector}{${body}}`) }

  // ── Button ────────────────────────────────────────────────────────────────
  add(`.${BUTTON.base}`, [
    'box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:' + v.space[6],
    'height:32px;padding:0 ' + v.space[12] + ';border:1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35))',
    'border-radius:' + v.radius.sm + ';background:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.06))',
    'color:var(--dsw-alias-label-primary, inherit);font:inherit;font-size:' + v.type.sm + ';font-weight:' + v.weight.medium + ';line-height:' + v.line.sm,
    'cursor:pointer;' + motionDeclarations(),
  ].join(';') + ';')
  add(`.${BUTTON.base}:hover`, `background-color:${HOVER_BG};border-color:var(--dsw-alias-border-l3, rgba(127,127,127,.45))`)
  add(`.${BUTTON.base}:active`, `background-color:${ACTIVE_BG}`)
  add(`.${BUTTON.base}:focus-visible`, FOCUS_RING)
  add(`.${BUTTON.base}[disabled]`, 'opacity:.5;cursor:not-allowed')
  add(`.${BUTTON.primary}`, 'background:var(--dsw-alias-brand-primary, rgba(64,158,255,.92));border-color:transparent;color:var(--dsw-alias-label-on-color, var(--dsw-alias-bg-base, #fff))')
  add(`.${BUTTON.primary}:hover`, 'background-color:var(--dsw-alias-state-business-primary, rgba(64,158,255,.95))')
  add(`.${BUTTON.primary}:active`, 'background-color:var(--dsw-alias-brand-primary, rgba(64,158,255,.92));opacity:.86')
  add(`.${BUTTON.ghost}`, 'background:transparent;border-color:transparent')
  add(`.${BUTTON.ghost}:hover`, `background-color:${HOVER_BG}`)
  add(`.${BUTTON.ghost}:active`, `background-color:${ACTIVE_BG}`)
  add(`.${BUTTON.danger}`, 'background:var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.14));border-color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.45));color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95))')
  add(`.${BUTTON.danger}:hover`, 'background-color:var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.22));border-color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.85))')
  add(`.${BUTTON.danger}:active`, 'background-color:var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.14));opacity:.82')
  add(`.${BUTTON.icon}`, 'width:32px;padding:0;background:transparent;border-color:transparent')
  add(`.${BUTTON.icon}:hover`, `background-color:${HOVER_BG}`)
  add(`.${BUTTON.icon}:active`, `background-color:${ACTIVE_BG}`)

  // ── Badge ─────────────────────────────────────────────────────────────────
  add(`.${BADGE.base}`, [
    'box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:' + v.space[4],
    'min-width:16px;height:18px;padding:0 ' + v.space[6] + ';border-radius:' + v.radius.pill,
    'font-size:' + v.type.xs + ';font-weight:' + v.weight.medium + ';line-height:' + v.line.xs + ';white-space:nowrap',
    motionDeclarations(),
  ].join(';') + ';')
  add(`.${BADGE.base}:hover`, 'box-shadow:0 0 0 1px var(--dsw-alias-border-l2, rgba(127,127,127,.35))')
  add(`.${BADGE.base}:active`, 'opacity:.86')
  add(`.${BADGE.base}:focus-visible`, FOCUS_RING)
  add(`.${BADGE.base}[disabled]`, 'opacity:.5')
  for (const tone of BADGE_TONES) {
    const token = BADGE_TONE_TOKENS[tone]
    add(`.${BADGE.tones[tone]}`, `background:${token.bg};color:${token.fg}`)
  }

  // ── Chip ──────────────────────────────────────────────────────────────────
  add(`.${CHIP}`, [
    'box-sizing:border-box;display:inline-flex;align-items:center;gap:' + v.space[4],
    'height:24px;padding:0 ' + v.space[8] + ';border:1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35))',
    'border-radius:' + v.radius.pill + ';background:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.06))',
    'color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font:inherit;font-size:' + v.type.sm + ';line-height:' + v.line.sm + ';cursor:pointer;white-space:nowrap',
    motionDeclarations(),
  ].join(';') + ';')
  add(`.${CHIP}:hover`, `background-color:${HOVER_BG}`)
  add(`.${CHIP}:active`, `background-color:${ACTIVE_BG}`)
  add(`.${CHIP}[aria-pressed='true']`, 'color:var(--dsw-alias-label-primary, inherit);font-weight:' + v.weight.semibold + ';background:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12));box-shadow:inset 0 0 0 1px var(--dsw-alias-button-ghost-active-border, transparent)')
  add(`.${CHIP}:focus-visible`, FOCUS_RING)
  add(`.${CHIP}[disabled]`, 'opacity:.5;cursor:not-allowed')

  // ── Leading / Divider ─────────────────────────────────────────────────────
  add(`.${LEADING}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;flex:none;border-radius:${v.radius.sm};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));${motionDeclarations()}`)
  add(`.${LEADING}:hover`, `background-color:${HOVER_BG}`)
  add(`.${LEADING}:active`, `background-color:${ACTIVE_BG}`)
  add(`.${LEADING}:focus-visible`, FOCUS_RING)
  add(`.${LEADING}[disabled]`, 'opacity:.5')
  add(`.${DIVIDER}`, `height:1px;width:100%;margin:0;border:0;background:var(--dsw-alias-border-l1, rgba(127,127,127,.2));${motionDeclarations()}`)
  add(`.${DIVIDER}:hover`, 'background-color:var(--dsw-alias-border-l2, rgba(127,127,127,.35))')
  add(`.${DIVIDER}:active`, 'background-color:var(--dsw-alias-border-l3, rgba(127,127,127,.45))')
  add(`.${DIVIDER}:focus-visible`, FOCUS_RING)
  add(`.${DIVIDER}[disabled]`, 'opacity:.5')

  // ── Skeleton ──────────────────────────────────────────────────────────────
  add(`.${SKELETON.base}`, [
    'box-sizing:border-box;display:block;width:100%;border-radius:' + v.radius.md,
    'background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.12))',
    'animation:mcr_v2_pulse 1.4s ease-in-out infinite;' + motionDeclarations(),
  ].join(';') + ';')
  add(`.${SKELETON.base}:hover`, 'opacity:.92')
  add(`.${SKELETON.base}:active`, 'opacity:.86')
  add(`.${SKELETON.base}:focus-visible`, FOCUS_RING)
  add(`.${SKELETON.base}[disabled]`, 'opacity:.5;animation:none')
  add(`.${SKELETON.row}`, `height:${SKELETON_SIZE.row}px;border-radius:${v.radius.md}`)
  add(`.${SKELETON.card}`, `height:${SKELETON_SIZE.card}px;border-radius:${v.radius.md}`)
  add(`.${SKELETON.text}`, `height:${SKELETON_SIZE.text}px;border-radius:${v.radius.sm}`)

  // ── Kbd / Spinner ─────────────────────────────────────────────────────────
  add(`.${KBD}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 ${v.space[4]};border:1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35));border-radius:${v.radius.sm};background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:${v.type.xs};line-height:${v.line.xs};${motionDeclarations()}`)
  add(`.${KBD}:hover`, `background-color:${HOVER_BG}`)
  add(`.${KBD}:active`, `background-color:${ACTIVE_BG}`)
  add(`.${KBD}:focus-visible`, FOCUS_RING)
  add(`.${KBD}[disabled]`, 'opacity:.5')
  add(`.${SPINNER}`, `box-sizing:border-box;width:16px;height:16px;border-radius:${v.radius.pill};border:2px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35));border-top-color:var(--dsw-alias-state-business-primary, rgba(64,158,255,.9));animation:mcr_v2_spin .9s linear infinite;${motionDeclarations()}`)
  add(`.${SPINNER}:hover`, 'opacity:1')
  add(`.${SPINNER}:active`, 'opacity:.86')
  add(`.${SPINNER}:focus-visible`, FOCUS_RING)
  add(`.${SPINNER}[disabled]`, 'opacity:.4;animation:none')

  rules.push('@keyframes mcr_v2_pulse{0%,100%{opacity:.55}50%{opacity:1}}')
  rules.push('@keyframes mcr_v2_spin{to{transform:rotate(360deg)}}')
  rules.push('@media (prefers-reduced-motion:reduce){.' + SKELETON.base + '{animation:none}.' + SPINNER + '{animation:none}}')
  return assertNoRawColor(rules.join('\n'))
}

export const PRIMITIVES_CSS = primitivesCss()

const injected = new WeakMap<object, { node: StyleNodeLike; refs: number }>()
interface StyleNodeLike { id?: string; textContent?: string; parentNode?: { removeChild?(node: StyleNodeLike): unknown } }

/** Inject the primitive stylesheet once per document; disposers are idempotent and ref-counted. */
export function injectPrimitivesStyles(doc?: StyleDocumentLike): () => void {
  const host = doc ?? (globalThis as { document?: StyleDocumentLike }).document
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  const key = host as unknown as object
  let live = injected.get(key)
  if (!live) {
    const node = host.createElement('style') as StyleNodeLike
    node.id = PRIMITIVES_STYLE_ID
    node.textContent = primitivesCss()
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
