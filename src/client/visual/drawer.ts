/**
 * dsh-mcp-registry — visual drawer (0.3.81 slice).
 *
 * Right-side overlay drawer: 420px on wide screens, 100% on narrow ones,
 * bg-overlay scrim, translateX enter in motion.enter (0ms under reduced
 * motion), Esc/scrim close and focus restore to the opener.
 */
import { h, type VNode } from '../shell.ts'
import type { StyleDocumentLike } from '../theme.ts'
import { VISUAL, assertNoRawColor } from './tokens.ts'

export const DRAWER_STYLE_ID = 'mcr-v2-drawer-style'

export const DRAWER = {
  overlay: 'mcr_v2_drawer_overlay',
  panel: 'mcr_v2_drawer',
  header: 'mcr_v2_drawer_header',
  title: 'mcr_v2_drawer_title',
  close: 'mcr_v2_drawer_close',
  body: 'mcr_v2_drawer_body',
} as const

/** Enter duration: motion.enter normally, zero under prefers-reduced-motion. */
export function drawerDuration(reducedMotion: boolean): string {
  return reducedMotion ? VISUAL.motion.reduce : VISUAL.motion.enter
}

/** Return focus to the element that opened the drawer. */
export function restoreFocus(previous: { focus?: () => void } | null | undefined): boolean {
  if (!previous || typeof previous.focus !== 'function') return false
  try {
    previous.focus()
    return true
  } catch {
    return false
  }
}

export interface DrawerVisualProps {
  open?: boolean
  title: string
  children?: readonly VNode[]
  onClose?: () => void
  closeLabel?: string
}

export function DrawerVisual(props: DrawerVisualProps): VNode | null {
  if (props.open === false) return null
  return h('div', {
    class: DRAWER.overlay,
    'data-state': 'open',
    onClick: () => { props.onClose?.() },
  },
    h('aside', {
      class: DRAWER.panel,
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': props.title,
      onClick: (event?: { stopPropagation?: () => void }) => { event?.stopPropagation?.() },
    },
      h('header', { class: DRAWER.header },
        h('h2', { class: DRAWER.title }, props.title),
        props.onClose
          ? h('button', {
              type: 'button',
              class: DRAWER.close,
              title: props.closeLabel ?? '关闭',
              'aria-label': props.closeLabel ?? '关闭',
              onClick: () => { props.onClose?.() },
            }, '✕')
          : null,
      ),
      h('div', { class: DRAWER.body }, ...(props.children ?? [])),
    ),
  )
}

export function drawerCss(): string {
  const v = VISUAL
  const m = v.motion
  const rules: string[] = []
  const add = (selector: string, body: string): void => { rules.push(`${selector}{${body}}`) }
  const focus = 'outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px'

  add(`.${DRAWER.overlay}`, `position:absolute;inset:0;z-index:20;display:flex;justify-content:flex-end;background:var(--dsw-alias-bg-overlay, rgba(15,23,42,.45));transition:opacity ${m.enter} ${m.easing}`)
  add(`.${DRAWER.panel}`, `box-sizing:border-box;position:relative;display:flex;flex-direction:column;gap:${v.space[8]};width:420px;max-width:100%;height:100%;padding:${v.space[16]};background:var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base, #fff));color:var(--dsw-alias-label-primary, inherit);border-left:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));box-shadow:${v.elevation.e3};transform:translateX(0);transition:transform ${m.enter} ${m.easing};animation:mcr_v2_drawer_enter ${m.enter} ${m.easing}`)
  add(`.${DRAWER.header}`, 'display:flex;align-items:center;gap:' + v.space[8] + ';min-width:0')
  add(`.${DRAWER.title}`, `margin:0;flex:1 1 auto;min-width:0;font-size:${v.type.md};font-weight:${v.weight.semibold};line-height:${v.line.md};color:var(--dsw-alias-label-primary, inherit);overflow:hidden;text-overflow:ellipsis;white-space:nowrap`)
  add(`.${DRAWER.close}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;border:0;border-radius:${v.radius.sm};background:transparent;color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));font:inherit;cursor:pointer;transition:background-color ${m.hover} ${m.easing},opacity ${m.hover} ${m.easing}`)
  add(`.${DRAWER.close}:hover`, 'background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));color:var(--dsw-alias-label-primary, inherit)')
  add(`.${DRAWER.close}:active`, 'opacity:.86')
  add(`.${DRAWER.close}:focus-visible`, focus)
  add(`.${DRAWER.close}[disabled]`, 'opacity:.5;cursor:not-allowed')
  add(`.${DRAWER.body}`, 'flex:1 1 auto;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:' + v.space[8])
  rules.push('@keyframes mcr_v2_drawer_enter{from{transform:translateX(100%);opacity:.6}to{transform:translateX(0);opacity:1}}')
  rules.push('@media (max-width:639px){.' + DRAWER.overlay + ' .' + DRAWER.panel + '{width:100%}}')
  rules.push('@container (max-width:639px){.' + DRAWER.overlay + ' .' + DRAWER.panel + '{width:100%}}')
  rules.push('@media (prefers-reduced-motion:reduce){.' + DRAWER.overlay + '{transition-duration:' + m.reduce + ';animation:none}.' + DRAWER.panel + '{transition-duration:' + m.reduce + ';animation:none}}')
  return assertNoRawColor(rules.join('\n'))
}

export const DRAWER_CSS = drawerCss()

const injected = new WeakMap<object, { node: StyleNodeLike; refs: number }>()
interface StyleNodeLike { id?: string; textContent?: string; parentNode?: { removeChild?(node: StyleNodeLike): unknown } }

export function injectDrawerStyles(doc?: StyleDocumentLike): () => void {
  const host = doc ?? (globalThis as { document?: StyleDocumentLike }).document
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  const key = host as unknown as object
  let live = injected.get(key)
  if (!live) {
    const node = host.createElement('style') as StyleNodeLike
    node.id = DRAWER_STYLE_ID
    node.textContent = drawerCss()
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
