/**
 * dsh-mcp-registry — panel shell (0.3.53 slice).
 *
 * `PageShell` is a pure builder: it returns a `VNode` description and never
 * touches the DOM. `render()` turns that description into live nodes for the
 * panel, which is what lets the shell tests assert the six tabs, the close
 * handler and the narrow-screen icon rail without a browser.
 */
import { t } from './i18n.ts'
import { CLASS, type StatusTone } from './theme.ts'

/** Tabs collapse to an icon rail at or below this width. */
export const NARROW_BREAKPOINT = 640

export type Child = VNode | string

/** A neutral tree node: builders produce these, `render` mounts them. */
export interface VNode {
  tag: string
  props: Record<string, unknown>
  children: Child[]
}

export interface TabSpec {
  id: string
  label: string
  icon?: string
  count?: number
  tone?: StatusTone
}

export interface PageShellProps {
  title: string
  subtitle?: string
  icon?: string
  tabs?: readonly TabSpec[]
  active?: string
  onTab?: (id: string) => void
  actions?: readonly VNode[]
  /** Optional prebuilt header (visual v2); defaults to the classic shell header. */
  header?: VNode
  /** Optional prebuilt tab strip; defaults to the classic tab buttons. */
  tabbar?: VNode
  onClose?: () => void
  children?: readonly Child[]
  fill?: boolean
  narrow?: boolean
  closeLabel?: string
}

type Props = Record<string, unknown> | null

/** Build one node; `null`/`false` children are dropped so callers can inline `cond ? x : null`. */
export function h(tag: string, props?: Props, ...children: unknown[]): VNode {
  return { tag, props: props ? { ...props } : {}, children: flatten(children) }
}

export function txt(value: string | number): VNode {
  return { tag: '#text', props: {}, children: [String(value)] }
}

function flatten(values: readonly unknown[]): Child[] {
  const out: Child[] = []
  for (const value of values) {
    if (value === null || value === undefined || value === false) continue
    if (Array.isArray(value)) {
      out.push(...flatten(value))
      continue
    }
    if (typeof value === 'string' || typeof value === 'number') {
      out.push(String(value))
      continue
    }
    out.push(value as VNode)
  }
  return out
}

function classes(...names: readonly (string | false | undefined)[]): string {
  return names.filter((name): name is string => typeof name === 'string' && name.length > 0).join(' ')
}

/** The panel frame: header, tab strip, scrollable body, close affordance. */
export function PageShell(props: PageShellProps): VNode {
  const narrow = props.narrow === true
  const tabs = props.tabs ?? []
  const active = props.active ?? tabs[0]?.id
  const closeLabel = props.closeLabel ?? t('close')
  const header = props.header ?? h('header', { class: CLASS.header },
    props.icon ? h('span', { class: CLASS.icon, 'aria-hidden': 'true' }, props.icon) : null,
    h('div', { class: CLASS.head },
      h('h1', { class: CLASS.title, title: props.title }, props.title),
      props.subtitle ? h('p', { class: CLASS.sub, title: props.subtitle }, props.subtitle) : null,
    ),
    props.actions && props.actions.length > 0 ? h('div', { class: CLASS.actions }, ...props.actions) : null,
    props.onClose
      ? h('button', {
          type: 'button',
          class: CLASS.close,
          title: closeLabel,
          'aria-label': closeLabel,
          onClick: () => { props.onClose?.() },
        }, '\u2715')
      : null,
  )
  const tabbar = props.tabbar !== undefined
    ? props.tabbar
    : tabs.length > 0
      ? h('div', { class: CLASS.tabbar, role: 'tablist' }, ...tabs.map((tab) => tabButton(tab, active, narrow, props.onTab)))
      : null
  const body = h('div', {
    class: props.fill ? CLASS.scroll : CLASS.body,
    role: 'tabpanel',
    id: active ? `mcr_panel_${active}` : undefined,
    'aria-labelledby': active ? `mcr_tab_${active}` : undefined,
  }, ...(props.children ?? []))
  return h('div', {
    class: classes(CLASS.root, narrow && CLASS.narrow),
    'data-narrow': narrow ? 'true' : 'false',
  }, header, tabbar, body)
}

function tabButton(tab: TabSpec, active: string | undefined, narrow: boolean, onTab?: (id: string) => void): VNode {
  const on = tab.id === active
  const badge = typeof tab.count === 'number'
    ? h('span', { class: CLASS.count, 'data-tone': tab.tone ?? 'idle' }, String(tab.count))
    : null
  return h('button', {
    type: 'button',
    role: 'tab',
    id: `mcr_tab_${tab.id}`,
    class: classes(CLASS.tab, on && CLASS.tabActive, narrow && CLASS.tabIcon),
    'aria-selected': on ? 'true' : 'false',
    'aria-controls': `mcr_panel_${tab.id}`,
    title: tab.label,
    'aria-label': tab.label,
    onClick: () => { onTab?.(tab.id) },
  },
    tab.icon ? h('span', { class: CLASS.icon, 'aria-hidden': 'true' }, tab.icon) : null,
    h('span', { class: CLASS.tabLabel }, tab.label),
    badge,
  )
}

/** Nothing to show, but not an error. */
export function EmptyState(props: { message?: string; hint?: string; action?: VNode } = {}): VNode {
  return h('div', { class: CLASS.state, 'data-state': 'empty' },
    h('p', { class: CLASS.stateMsg }, props.message ?? t('empty')),
    props.hint ? h('p', { class: CLASS.stateHint }, props.hint) : null,
    props.action ?? null,
  )
}

/** First paint before the status call lands (and during a probe). */
export function LoadingState(props: { label?: string } = {}): VNode {
  return h('div', { class: CLASS.state, 'data-state': 'loading', role: 'status' },
    h('span', { class: CLASS.spin, 'aria-hidden': 'true' }),
    h('p', { class: CLASS.stateMsg }, props.label ?? t('stateLoading')),
  )
}

/** Failure with an optional one-click retry; the row keeps its last good data. */
export function ErrorState(props: { message?: string; hint?: string; onRetry?: () => void; retryLabel?: string } = {}): VNode {
  return h('div', { class: CLASS.state, 'data-state': 'error', role: 'alert' },
    h('p', { class: CLASS.stateMsg }, props.message ?? t('stateError')),
    props.hint ? h('p', { class: CLASS.stateHint }, props.hint) : null,
    props.onRetry
      ? h('button', { type: 'button', class: CLASS.retry, onClick: () => { props.onRetry?.() } }, props.retryLabel ?? t('retry'))
      : null,
  )
}

/** The document surface `render` needs (tests pass a fake). */
export interface DocLike {
  createElement(tag: string): any
  createTextNode?(text: string): any
}

/** Instantiate a description as live nodes. */
export function render(node: VNode, doc: DocLike): any {
  if (node.tag === '#text') {
    const value = node.children.map((child) => (typeof child === 'string' ? child : '')).join('')
    if (typeof doc.createTextNode === 'function') return doc.createTextNode(value)
    const span = doc.createElement('span')
    span.textContent = value
    return span
  }
  const el = doc.createElement(node.tag)
  applyProps(el, node.props)
  for (const child of node.children) {
    if (typeof child === 'string') {
      el.appendChild(typeof doc.createTextNode === 'function'
        ? doc.createTextNode(child)
        : fallbackText(child, doc))
      continue
    }
    el.appendChild(render(child, doc))
  }
  return el
}

function fallbackText(value: string, doc: DocLike): any {
  const span = doc.createElement('span')
  span.textContent = value
  return span
}

function applyProps(el: any, props: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue
    if (key === 'class') {
      el.className = String(value)
      continue
    }
    if (key === 'textContent') {
      el.textContent = String(value)
      continue
    }
    if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener?.(key.slice(2).toLowerCase(), value)
      continue
    }
    if (typeof el[key] !== 'function' && el[key] !== undefined) {
      el[key] = value
      continue
    }
    el.setAttribute?.(key, String(value))
  }
}
