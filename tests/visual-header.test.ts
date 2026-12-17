import { describe, expect, it, vi } from 'vitest'
import {
  HEADER, HEADER_CSS, HEADER_STYLE_ID, HeaderVisual, TABS, TabBarVisual,
  headerCss, injectHeaderStyles, tabCountBadge, tabbarClass,
} from '../src/client/visual/header.ts'
import { createPanel, type PanelApi } from '../src/client/panel.ts'
import { PageShell, type DocLike } from '../src/client/shell.ts'
import { assertNoRawColor } from '../src/client/visual/tokens.ts'

class El {
  tagName: string
  className = ''
  private _text = ''
  id = ''
  children: El[] = []
  attrs: Record<string, string> = {}
  listeners: Record<string, ((event: { target: El }) => void)[]> = {}
  parentNode: El | null = null
  activeElement: unknown = undefined
  constructor(tag: string) { this.tagName = tag }
  setAttribute(key: string, value: string): void { this.attrs[key] = value }
  getAttribute(key: string): string | null { return this.attrs[key] ?? null }
  appendChild(child: El): El { child.parentNode = this; this.children.push(child); return child }
  append(child: El): void { child.parentNode = this; this.children.push(child) }
  replaceChildren(...nodes: El[]): void { for (const n of nodes) n.parentNode = this; this.children = nodes }
  removeChild(child: El): void { const i = this.children.indexOf(child); if (i >= 0) this.children.splice(i, 1); child.parentNode = null }
  remove(): void { this.parentNode?.removeChild(this) }
  addEventListener(event: string, fn: (e: { target: El }) => void): void { (this.listeners[event] ??= []).push(fn) }
  fire(event: string): void { for (const fn of this.listeners[event] ?? []) fn({ target: this }) }
  querySelectorAll(selector: string): El[] {
    const found: El[] = []
    const walk = (node: El): void => { if (node.tagName === selector) found.push(node); for (const child of node.children) walk(child) }
    walk(this)
    return found
  }
  get textContent(): string { return this._text !== '' ? this._text : this.children.map((c) => c.textContent).join('') }
  set textContent(value: string) { this._text = String(value) }
}
function fakeDoc() {
  const head = new El('head')
  const doc = {
    head,
    activeElement: undefined as unknown,
    createElement: (tag: string) => new El(tag),
    createTextNode: (text: string) => { const n = new El('#text'); n.textContent = text; return n },
    getElementById: (id: string): El | null => head.children.find((c) => c.id === id) ?? null,
  }
  return doc
}
function walk(node: El, out: El[] = []): El[] {
  out.push(node)
  for (const c of node.children) walk(c, out)
  return out
}

type VNodeLike = { tag?: string; props?: Record<string, unknown>; children?: unknown[] }

function vnodes(node: VNodeLike, out: VNodeLike[] = []): VNodeLike[] {
  out.push(node)
  for (const child of node.children ?? []) if (child && typeof child === 'object') vnodes(child as VNodeLike, out)
  return out
}

describe('visual header and tabs', () => {
  it('keeps underline/pills variants and the narrow switch distinct', () => {
    expect(tabbarClass()).toBe(`${TABS.bar} ${TABS.underline}`)
    expect(tabbarClass('pills')).toBe(`${TABS.bar} ${TABS.pills}`)
    expect(tabbarClass('underline', true)).toBe(`${TABS.bar} ${TABS.underline} ${TABS.narrow}`)
    expect(tabbarClass('pills', true)).toBe(`${TABS.bar} ${TABS.pills} ${TABS.narrow}`)
  })

  it('does not render a count badge for zero or missing counts', () => {
    expect(tabCountBadge(0)).toBeNull()
    expect(tabCountBadge(undefined)).toBeNull()
    expect(tabCountBadge(null)).toBeNull()
    expect(tabCountBadge(Number.NaN)).toBeNull()
    const badge = tabCountBadge(3, 'warn')!
    expect(badge.tag).toBe('span')
    expect(badge.props).toMatchObject({ class: TABS.count, 'data-tone': 'warn' })
    expect(badge.children).toEqual(['3'])
  })

  it('builds a header with icon, 18/600 title, subtitle, actions and close', () => {
    const onClose = vi.fn()
    const action = { tag: 'button', props: { class: 'act' }, children: ['刷新'] }
    const node = HeaderVisual({ title: 'MCP 面板', subtitle: '连接器与工具', icon: '◇', actions: [action], onClose, closeLabel: '关闭' })
    const all = vnodes(node)
    expect(node.props.class).toBe(HEADER.base)
    expect(all.find((n) => n.props?.class === HEADER.icon)?.children).toEqual(['◇'])
    expect(all.find((n) => n.props?.class === HEADER.title)?.children).toEqual(['MCP 面板'])
    expect(all.find((n) => n.props?.class === HEADER.subtitle)?.children).toEqual(['连接器与工具'])
    const close = all.find((n) => n.props?.class === HEADER.close)!
    expect(close.props).toMatchObject({ type: 'button', title: '关闭', 'aria-label': '关闭' })
    ;(close.props?.onClick as () => void)()
    expect(onClose).toHaveBeenCalledTimes(1)
    const css = headerCss()
    expect(css).toMatch(new RegExp(`\\.${HEADER.icon}\\{[^}]*width:20px;height:20px`))
    expect(css).toContain('font-size:18px;font-weight:600')
    expect(css).toContain('font-size:12px')
    expect(css).toContain('position:sticky;top:0')
  })

  it('builds tab buttons with active state, counts and zero-badge omission', () => {
    const onTab = vi.fn()
    const tabs = [
      { id: 'overview', label: '总览', icon: '◇', count: 0 },
      { id: 'tools', label: '工具', icon: '⌕', count: 2, tone: 'warn' as const },
    ]
    const bar = TabBarVisual({ tabs, active: 'overview', variant: 'pills', narrow: true, onTab })
    expect(bar.props).toMatchObject({ class: `${TABS.bar} ${TABS.pills} ${TABS.narrow}`, role: 'tablist', 'data-variant': 'pills' })
    const buttons = (bar.children as unknown as VNodeLike[]).filter((c) => c.tag === 'button')
    expect(buttons).toHaveLength(2)
    expect(buttons[0]!.props).toMatchObject({ id: 'mcr_tab_overview', role: 'tab', 'aria-selected': 'true' })
    expect(buttons[1]!.props).toMatchObject({ id: 'mcr_tab_tools', role: 'tab', 'aria-selected': 'false' })
    expect(buttons[0]!.props?.class).toContain(TABS.active)
    expect(buttons[0]!.props?.class).toContain(TABS.tabNarrow)
    expect(buttons[0]!.children).toHaveLength(2)
    expect(buttons[1]!.children).toHaveLength(3)
    expect((buttons[1]!.children?.[2] as VNodeLike).props).toMatchObject({ class: TABS.count, 'data-tone': 'warn' })
    ;(buttons[1]!.props?.onClick as () => void)()
    expect(onTab).toHaveBeenCalledWith('tools')
    const css = headerCss()
    expect(css).toContain(`.${TABS.pills} .${TABS.active}`)
    expect(css).toContain(`.${TABS.narrow} .${TABS.label}`)
    expect(css).toContain('display:none')
  })

  it('injects header CSS once per document and refcounts the disposer', () => {
    const doc = fakeDoc()
    const off1 = injectHeaderStyles(doc)
    const off2 = injectHeaderStyles(doc)
    const styles = doc.head.children.filter((c) => c.id === HEADER_STYLE_ID)
    expect(styles).toHaveLength(1)
    expect(styles[0]!.textContent).toBe(HEADER_CSS)
    off1()
    expect(doc.head.children.some((c) => c.id === HEADER_STYLE_ID)).toBe(true)
    off2()
    expect(doc.head.children.some((c) => c.id === HEADER_STYLE_ID)).toBe(false)
  })

  it('wires the v2 header and tab bar into panel.ts', async () => {
    const doc = fakeDoc()
    const panel = createPanel({ api: vi.fn(async () => ({})) as unknown as PanelApi, doc: doc as unknown as DocLike, now: () => 1 })
    await panel.refresh()
    const nodes = walk(panel.node as unknown as El)
    expect(nodes.some((n) => String(n.className).includes(HEADER.base))).toBe(true)
    expect(nodes.some((n) => String(n.className).includes(TABS.bar))).toBe(true)
    expect(doc.head.children.some((c) => c.id === HEADER_STYLE_ID)).toBe(true)
    panel.destroy()
    expect(doc.head.children.some((c) => c.id === HEADER_STYLE_ID)).toBe(false)
  })

  it('keeps PageShell backward compatible when header/tabbar overrides are absent', () => {
    const tree = PageShell({ title: 'MCP', tabs: [{ id: 'overview', label: '总览' }] })
    expect(tree.tag).toBe('div')
    expect(JSON.stringify(tree)).toContain('mcr_header')
  })

  it('never emits raw colours outside var fallbacks', () => {
    expect(() => assertNoRawColor(headerCss())).not.toThrow()
    expect(() => assertNoRawColor(headerCss())).not.toThrow()
  })
})
