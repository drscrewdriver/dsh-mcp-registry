import { describe, expect, it, vi } from 'vitest'
import {
  DRAWER, DRAWER_CSS, DRAWER_STYLE_ID, DrawerVisual, drawerCss, drawerDuration,
  injectDrawerStyles, restoreFocus,
} from '../src/client/visual/drawer.ts'
import { VISUAL, assertNoRawColor } from '../src/client/visual/tokens.ts'
import { createPanel, type PanelApi } from '../src/client/panel.ts'
import type { DocLike } from '../src/client/shell.ts'

class El {
  tagName: string
  className = ''
  id = ''
  private _text = ''
  children: El[] = []
  attrs: Record<string, string> = {}
  listeners: Record<string, ((event?: unknown) => void)[]> = {}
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
  addEventListener(event: string, fn: (e?: unknown) => void): void { (this.listeners[event] ??= []).push(fn) }
  fire(event: string, payload?: unknown): void { for (const fn of this.listeners[event] ?? []) fn(payload) }
  get textContent(): string { return this._text !== '' ? this._text : this.children.map((c) => c.textContent).join('') }
  set textContent(value: string) { this._text = String(value) }
  querySelectorAll(tag: string): El[] {
    const found: El[] = []
    const walk = (n: El): void => { if (n.tagName === tag) found.push(n); for (const c of n.children) walk(c) }
    walk(this)
    return found
  }
}
type DocEvents = { listeners: Record<string, ((e?: unknown) => void)[]>; activeElement: unknown }
function fakeDoc() {
  const head = new El('head')
  const listeners: Record<string, ((e?: unknown) => void)[]> = {}
  const doc = {
    head,
    activeElement: undefined as unknown,
    listeners,
    createElement: (tag: string) => new El(tag),
    createTextNode: (text: string) => { const n = new El('#text'); n.textContent = text; return n },
    getElementById: (id: string): El | null => head.children.find((c) => c.id === id) ?? null,
    addEventListener: (type: string, fn: (e?: unknown) => void): void => { (listeners[type] ??= []).push(fn) },
    removeEventListener: (type: string, fn: (e?: unknown) => void): void => {
      const list = listeners[type] ?? [];
      const at = list.indexOf(fn);
      if (at >= 0) list.splice(at, 1);
    },
  }
  return doc as unknown as DocEvents & {
    head: El; activeElement: unknown; createElement: (tag: string) => El; createTextNode: (text: string) => El;
    getElementById: (id: string) => El | null; addEventListener: (type: string, fn: (e?: unknown) => void) => void;
    removeEventListener: (type: string, fn: (e?: unknown) => void) => void;
  }
}
function walk(node: El, out: El[] = []): El[] {
  out.push(node)
  for (const c of node.children) walk(c, out)
  return out
}
type VNodeLike = { tag?: string; props?: Record<string, unknown>; children?: unknown[] }
function vnodes(node: VNodeLike, out: VNodeLike[] = []): VNodeLike[] {
  out.push(node)
  for (const c of node.children ?? []) if (c && typeof c === 'object') vnodes(c as VNodeLike, out)
  return out
}

describe('visual drawer', () => {
  it('uses motion.enter normally and motion.reduce under reduced motion', () => {
    expect(drawerDuration(false)).toBe(VISUAL.motion.enter)
    expect(drawerDuration(false)).toBe('180ms')
    expect(drawerDuration(true)).toBe(VISUAL.motion.reduce)
    expect(drawerDuration(true)).toBe('0ms')
  })

  it('restores focus to the opener and tolerates missing/throwing targets', () => {
    const focus = vi.fn()
    expect(restoreFocus({ focus })).toBe(true)
    expect(focus).toHaveBeenCalledTimes(1)
    expect(restoreFocus(null)).toBe(false)
    expect(restoreFocus({})).toBe(false)
    expect(restoreFocus({ focus: () => { throw new Error('gone') } })).toBe(false)
  })

  it('renders a dialog over a scrim with title, children and close controls', () => {
    const onClose = vi.fn()
    const stopped = vi.fn()
    const child = { tag: 'p', props: {}, children: ['tools'] }
    const node = DrawerVisual({ title: 'Files', children: [child], onClose, closeLabel: '关闭' })!
    const all = vnodes(node)
    expect(node.props).toMatchObject({ class: DRAWER.overlay, 'data-state': 'open' })
    const panel = all.find((n) => n.props?.class === DRAWER.panel)!
    expect(panel.props).toMatchObject({ role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Files' })
    expect(all.find((n) => n.props?.class === DRAWER.title)?.children).toEqual(['Files'])
    expect(all.some((n) => n.children?.includes('tools'))).toBe(true)
    const close = all.find((n) => n.props?.class === DRAWER.close)!
    expect(close.props).toMatchObject({ 'aria-label': '关闭' })
    ;(node.props?.onClick as () => void)()
    ;(panel.props?.onClick as (e: { stopPropagation: () => void }) => void)({ stopPropagation: stopped })
    ;(close.props?.onClick as () => void)()
    expect(onClose).toHaveBeenCalledTimes(2)
    expect(stopped).toHaveBeenCalledTimes(1)
    expect(DrawerVisual({ open: false, title: 'x' })).toBeNull()
  })

  it('ships 420px/100% layout, translateX 180ms and reduced-motion zero', () => {
    const css = drawerCss()
    expect(css).toContain('width:420px;max-width:100%')
    expect(css).toContain('background:var(--dsw-alias-bg-overlay')
    expect(css).toContain('translateX(0)')
    expect(css).toContain('translateX(100%)')
    expect(css).toContain('180ms')
    expect(css).toContain('@media (max-width:639px)')
    expect(css).toContain('@media (prefers-reduced-motion:reduce)')
    expect(css).toContain('transition-duration:0ms')
    expect(css).toContain('width:100%')
    expect(() => assertNoRawColor(css)).not.toThrow()
    expect(DRAWER_CSS).toContain('mcr_v2_drawer')
  })

  it('injects drawer CSS once per document and refcounts disposal', () => {
    const doc = fakeDoc()
    const off1 = injectDrawerStyles(doc as unknown as Parameters<typeof injectDrawerStyles>[0])
    const off2 = injectDrawerStyles(doc as unknown as Parameters<typeof injectDrawerStyles>[0])
    const styles = doc.head.children.filter((c) => c.id === DRAWER_STYLE_ID)
    expect(styles).toHaveLength(1)
    expect(styles[0]!.textContent).toBe(DRAWER_CSS)
    off1()
    expect(doc.head.children.some((c) => c.id === DRAWER_STYLE_ID)).toBe(true)
    off2()
    expect(doc.head.children.some((c) => c.id === DRAWER_STYLE_ID)).toBe(false)
  })

  it('wires connector details into the drawer with Esc/scrim close and focus restore', async () => {
    const doc = fakeDoc()
    const focus = vi.fn()
    doc.activeElement = { focus }
    const status = {
      connectors: [{ id: 'a', name: 'Files', transport: 'stdio', enabled: true, probe: { ok: true }, toolPermissions: { read: 'allow' } }],
    }
    const api = vi.fn(async (method: string) => (method === 'status' ? status : {})) as unknown as PanelApi
    const panel = createPanel({ api, doc: doc as unknown as DocLike, now: () => 1 })
    await panel.refresh()
    const root = panel.node as unknown as El
    const connectorsTab = walk(root).find((n) => n.id === 'mcr_tab_connectors' || n.attrs.id === 'mcr_tab_connectors')!
    connectorsTab.fire('click')
    await Promise.resolve()
    const expand = walk(root).find((n) => n.attrs['data-action'] === 'expand')!
    expand.fire('click')
    expect(walk(root).some((n) => n.className === DRAWER.overlay)).toBe(true)
    ;(doc.listeners.keydown ?? []).forEach((fn) => fn({ key: 'Escape' }))
    expect(walk(root).some((n) => n.className === DRAWER.overlay)).toBe(false)
    expect(focus).toHaveBeenCalled()
    panel.destroy()
  })
})
