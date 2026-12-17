/**
 * dsh-mcp-registry — visual header and tabs (0.3.80 slice).
 *
 * Header with a 20px icon, 18/600 title, 12px subtitle, actions and close; tab
 * bar in underline/pills variants with sticky positioning and a count badge
 * that is not rendered for zero; narrow screens hide tab labels into an icon
 * rail. `injectHeaderStyles` is the thin stylesheet hook used by panel.ts.
 */
import { h, type TabSpec, type VNode } from '../shell.ts'
import type { StyleDocumentLike } from '../theme.ts'
import { VISUAL, assertNoRawColor } from './tokens.ts'

export const HEADER_STYLE_ID = 'mcr-v2-header-style'

export const HEADER = {
  base: 'mcr_v2_header',
  icon: 'mcr_v2_header_icon',
  head: 'mcr_v2_header_head',
  title: 'mcr_v2_header_title',
  subtitle: 'mcr_v2_header_sub',
  actions: 'mcr_v2_header_actions',
  close: 'mcr_v2_header_close',
} as const

export const TABS = {
  bar: 'mcr_v2_tabbar',
  underline: 'mcr_v2_tabbar_underline',
  pills: 'mcr_v2_tabbar_pills',
  narrow: 'mcr_v2_tabbar_narrow',
  tab: 'mcr_v2_tab',
  tabNarrow: 'mcr_v2_tab_narrow',
  active: 'mcr_v2_tab_active',
  icon: 'mcr_v2_tab_icon',
  label: 'mcr_v2_tab_label',
  count: 'mcr_v2_tab_count',
} as const

export type TabVariant = 'underline' | 'pills'

/** Underline or pills variant, plus the narrow icon-rail switch. */
export function tabbarClass(variant: TabVariant = 'underline', narrow = false): string {
  const names: string[] = [TABS.bar, variant === 'pills' ? TABS.pills : TABS.underline]
  if (narrow) names.push(TABS.narrow)
  return names.join(' ')
}

/** Zero / missing counts never render a badge. */
export function tabCountBadge(count: number | undefined | null, tone: string = 'idle'): VNode | null {
  if (count === undefined || count === null || !Number.isFinite(count) || count === 0) return null
  return h('span', { class: TABS.count, 'data-tone': tone }, String(count))
}

export interface HeaderVisualProps {
  title: string
  subtitle?: string
  icon?: string
  actions?: readonly VNode[]
  onClose?: () => void
  closeLabel?: string
}

export function HeaderVisual(props: HeaderVisualProps): VNode {
  const actions = props.actions ?? []
  return h('header', { class: HEADER.base },
    props.icon ? h('span', { class: HEADER.icon, 'aria-hidden': 'true' }, props.icon) : null,
    h('div', { class: HEADER.head },
      h('h1', { class: HEADER.title, title: props.title }, props.title),
      props.subtitle ? h('p', { class: HEADER.subtitle, title: props.subtitle }, props.subtitle) : null,
    ),
    actions.length > 0 ? h('div', { class: HEADER.actions }, ...actions) : null,
    props.onClose
      ? h('button', {
          type: 'button',
          class: HEADER.close,
          title: props.closeLabel ?? '关闭',
          'aria-label': props.closeLabel ?? '关闭',
          onClick: () => { props.onClose?.() },
        }, '✕')
      : null,
  )
}

export interface TabBarVisualProps {
  tabs: readonly TabSpec[]
  active?: string
  variant?: TabVariant
  narrow?: boolean
  onTab?: (id: string) => void
}

export function TabBarVisual(props: TabBarVisualProps): VNode {
  const variant = props.variant ?? 'underline'
  const narrow = props.narrow === true
  return h('div', {
    class: tabbarClass(variant, narrow),
    role: 'tablist',
    'data-variant': variant,
  }, ...props.tabs.map((tab) => {
    const on = tab.id === props.active
    const badge = tabCountBadge(tab.count, tab.tone ?? 'idle')
    return h('button', {
      type: 'button',
      role: 'tab',
      id: `mcr_tab_${tab.id}`,
      class: [TABS.tab, on ? TABS.active : '', narrow ? TABS.tabNarrow : ''].filter(Boolean).join(' '),
      'aria-selected': on ? 'true' : 'false',
      'aria-controls': `mcr_panel_${tab.id}`,
      title: tab.label,
      'aria-label': tab.label,
      onClick: () => { props.onTab?.(tab.id) },
    },
      tab.icon ? h('span', { class: TABS.icon, 'aria-hidden': 'true' }, tab.icon) : null,
      h('span', { class: TABS.label }, tab.label),
      badge,
    )
  }))
}

export function headerCss(): string {
  const v = VISUAL
  const m = v.motion
  const rules: string[] = []
  const add = (selector: string, body: string): void => { rules.push(`${selector}{${body}}`) }
  const focus = 'outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px'

  add(`.${HEADER.base}`, `box-sizing:border-box;display:flex;align-items:flex-start;gap:${v.space[8]};min-width:0`)
  add(`.${HEADER.icon}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:20px;height:20px;border-radius:${v.radius.sm};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:${v.type.lg};line-height:${v.line.md}`)
  add(`.${HEADER.head}`, 'box-sizing:border-box;display:flex;flex-direction:column;gap:2px;flex:1 1 auto;min-width:0')
  add(`.${HEADER.title}`, `margin:0;font-size:${v.type.lg};font-weight:${v.weight.semibold};line-height:${v.line.md};color:var(--dsw-alias-label-primary, inherit);overflow:hidden;text-overflow:ellipsis;white-space:nowrap`)
  add(`.${HEADER.subtitle}`, `margin:0;font-size:${v.type.sm};font-weight:${v.weight.regular};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));overflow:hidden;text-overflow:ellipsis;white-space:nowrap`)
  add(`.${HEADER.actions}`, 'display:flex;align-items:center;gap:4px;flex:none;margin-left:auto')
  add(`.${HEADER.close}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;border:0;border-radius:${v.radius.sm};background:transparent;color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));font:inherit;cursor:pointer;transition:background-color ${m.hover} ${m.easing},opacity ${m.hover} ${m.easing}`)
  add(`.${HEADER.close}:hover`, 'background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));color:var(--dsw-alias-label-primary, inherit)')
  add(`.${HEADER.close}:active`, 'opacity:.86')
  add(`.${HEADER.close}:focus-visible`, focus)
  add(`.${HEADER.close}[disabled]`, 'opacity:.5;cursor:not-allowed')

  add(`.${TABS.bar}`, `box-sizing:border-box;position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:${v.space[4]};min-width:0;border-bottom:1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.25));padding-bottom:2px;background:var(--dsw-alias-bg-base, transparent)`)
  add(`.${TABS.tab}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:${v.space[6]};height:28px;padding:0 ${v.space[12]};border:0;border-radius:${v.radius.sm};background:transparent;color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font:inherit;font-size:${v.type.sm};font-weight:${v.weight.regular};line-height:${v.line.sm};cursor:pointer;white-space:nowrap;transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing},color ${m.hover} ${m.easing}`)
  add(`.${TABS.tab}:hover`, 'background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10))')
  add(`.${TABS.tab}:active`, 'opacity:.86')
  add(`.${TABS.tab}:focus-visible`, focus)
  add(`.${TABS.tab}[disabled]`, 'opacity:.5;cursor:not-allowed')
  add(`.${TABS.underline} .${TABS.active}`, 'color:var(--dsw-alias-label-primary, inherit);font-weight:' + v.weight.semibold + ';box-shadow:inset 0 -2px 0 var(--dsw-alias-brand-primary, rgba(127,127,127,.6))')
  add(`.${TABS.pills} .${TABS.tab}`, `border-radius:${v.radius.pill}`)
  add(`.${TABS.pills} .${TABS.active}`, 'color:var(--dsw-alias-label-primary, inherit);font-weight:' + v.weight.semibold + ';background:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.10));box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l2, rgba(127,127,127,.35))')
  add(`.${TABS.icon}`, 'display:inline-flex;align-items:center;justify-content:center;font-size:13px;line-height:1;color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))')
  add(`.${TABS.label}`, 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap')
  add(`.${TABS.count}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 ${v.space[4]};border-radius:${v.radius.pill};font-size:${v.type.xs};font-weight:${v.weight.semibold};line-height:1;color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.12))`)
  add(`.${TABS.count}:empty`, 'display:none')
  add(`.${TABS.narrow} .${TABS.label}`, 'display:none')
  add(`.${TABS.tabNarrow}`, `padding:0 ${v.space[6]}`)
  return assertNoRawColor(rules.join('\n'))
}

export const HEADER_CSS = headerCss()

interface StyleNodeLike {
  id?: string
  textContent?: string
  parentNode?: { removeChild?(node: StyleNodeLike): unknown }
}

const injected = new WeakMap<object, { node: StyleNodeLike; refs: number }>()

/**
 * Inject the header/tab stylesheet once per document (refcounted); returns a
 * disposer so panel.destroy() releases exactly this render's reference.
 */
export function injectHeaderStyles(doc?: StyleDocumentLike): () => void {
  const host = (doc ?? (globalThis as { document?: StyleDocumentLike }).document)
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  const key = host as unknown as object
  let live = injected.get(key)
  if (!live) {
    const node = host.createElement('style') as StyleNodeLike
    node.id = HEADER_STYLE_ID
    node.textContent = headerCss()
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
    } catch { /* the document may already be gone */ }
  }
}
