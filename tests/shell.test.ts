import { describe, expect, it, vi } from 'vitest'
import type { VNode } from '../src/client/shell.ts'
import {
  EmptyState,
  ErrorState,
  LoadingState,
  NARROW_BREAKPOINT,
  PageShell,
  render,
} from '../src/client/shell.ts'
import { CLASS } from '../src/client/theme.ts'

const SIX = [
  { id: 'overview', label: 'Overview', icon: '*' },
  { id: 'connectors', label: 'Connectors', icon: '&' },
  { id: 'tools', label: 'Tools', icon: 'T' },
  { id: 'activity', label: 'Activity', icon: '~' },
  { id: 'settings', label: 'Settings', icon: '=' },
  { id: 'diagnostics', label: 'Diagnostics', icon: '!' },
]

function nodes(node: VNode): VNode[] {
  return node.children.filter((child): child is VNode => typeof child !== 'string')
}

function byClass(node: VNode, name: string): VNode[] {
  const hit = nodes(node).filter((child) => String(child.props.class ?? '').split(' ').includes(name))
  if (hit.length > 0) return hit
  return nodes(node).flatMap((child) => byClass(child, name))
}

function one(node: VNode, name: string): VNode {
  const hit = byClass(node, name)
  const first = hit[0]
  if (!first) throw new Error(`missing node for class ${name}`)
  return first
}

function labels(tab: VNode): string {
  return nodes(tab).filter((child) => child.props.class === CLASS.tabLabel).map((child) => child.children.join('')).join('')
}

describe('PageShell', () => {
  it('renders one tab button per tab', () => {
    const tree = PageShell({ title: 'MCP', tabs: SIX, active: 'overview' })
    const tabbar = one(tree, CLASS.tabbar)
    const tabs = nodes(tabbar)
    expect(tabs).toHaveLength(6)
    expect(tabs.map((tab) => tab.props.role)).toEqual(new Array(6).fill('tab'))
    expect(tabs.map(labels)).toEqual(SIX.map((tab) => tab.label))
  })

  it('marks the active tab and reports it as selected', () => {
    const tree = PageShell({ title: 'MCP', tabs: SIX, active: 'tools' })
    const tabs = nodes(one(tree, CLASS.tabbar))
    const active = tabs.find((tab) => tab.props.id === 'mcr_tab_tools')
    const other = tabs.find((tab) => tab.props.id === 'mcr_tab_overview')
    expect(active?.props['aria-selected']).toBe('true')
    expect(String(active?.props.class)).toContain(CLASS.tabActive)
    expect(other?.props['aria-selected']).toBe('false')
    expect(String(other?.props.class)).not.toContain(CLASS.tabActive)
  })

  it('defaults the active tab to the first one', () => {
    const tree = PageShell({ title: 'MCP', tabs: SIX })
    const tabs = nodes(one(tree, CLASS.tabbar))
    expect(tabs[0]?.props['aria-selected']).toBe('true')
  })

  it('reports the clicked tab id', () => {
    const onTab = vi.fn()
    const tree = PageShell({ title: 'MCP', tabs: SIX, active: 'overview', onTab })
    const tabs = nodes(one(tree, CLASS.tabbar))
    for (const tab of tabs) (tab.props.onClick as () => void)()
    expect(onTab.mock.calls.map((call) => call[0])).toEqual(SIX.map((tab) => tab.id))
  })

  it('fires onClose from the close button and omits it without a handler', () => {
    const onClose = vi.fn()
    const withClose = PageShell({ title: 'MCP', tabs: SIX, onClose })
    const button = one(withClose, CLASS.close)
    ;(button.props.onClick as () => void)()
    expect(onClose).toHaveBeenCalledTimes(1)
    const without = PageShell({ title: 'MCP', tabs: SIX })
    expect(byClass(without, CLASS.close)).toHaveLength(0)
  })

  it('collapses the label rail to icons on a narrow host', () => {
    expect(NARROW_BREAKPOINT).toBe(640)
    const wide = PageShell({ title: 'MCP', tabs: SIX })
    const narrow = PageShell({ title: 'MCP', tabs: SIX, narrow: true })
    expect(String(wide.props.class)).not.toContain(CLASS.narrow)
    expect(wide.props['data-narrow']).toBe('false')
    expect(String(narrow.props.class)).toContain(CLASS.narrow)
    expect(narrow.props['data-narrow']).toBe('true')
    const narrowTabs = nodes(one(narrow, CLASS.tabbar))
    expect(narrowTabs.every((tab) => String(tab.props.class).includes(CLASS.tabIcon))).toBe(true)
    const wideTabs = nodes(one(wide, CLASS.tabbar))
    expect(wideTabs.some((tab) => String(tab.props.class).includes(CLASS.tabIcon))).toBe(false)
  })

  it('renders counts as tone-tagged badges', () => {
    const tree = PageShell({
      title: 'MCP',
      tabs: [{ id: 'connectors', label: 'Connectors', count: 3, tone: 'err' }, { id: 'tools', label: 'Tools', count: 0 }],
      active: 'connectors',
    })
    const badges = byClass(tree, CLASS.count)
    expect(badges.map((badge) => badge.children.join(''))).toEqual(['3', '0'])
    expect(badges.map((badge) => badge.props['data-tone'])).toEqual(['err', 'idle'])
  })

  it('keeps body children and switches the body wrapper when fill is set', () => {
    const child = EmptyState({ message: 'none' })
    const plain = PageShell({ title: 'MCP', tabs: SIX, children: [child] })
    const filled = PageShell({ title: 'MCP', tabs: SIX, children: [child], fill: true })
    expect(one(plain, CLASS.body).children).toContain(child)
    const scroll = byClass(filled, CLASS.scroll)
    expect(scroll.some((node) => node.children.includes(child))).toBe(true)
  })
})

describe('panel states', () => {
  it('empty state carries the message and hint', () => {
    const tree = EmptyState({ message: 'nothing here', hint: 'import a config' })
    expect(tree.props['data-state']).toBe('empty')
    expect(one(tree, CLASS.stateMsg).children.join('')).toBe('nothing here')
    expect(one(tree, CLASS.stateHint).children.join('')).toBe('import a config')
  })

  it('loading state shows the spinner and a label', () => {
    const tree = LoadingState({ label: 'probing' })
    expect(tree.props['data-state']).toBe('loading')
    expect(tree.props.role).toBe('status')
    expect(byClass(tree, CLASS.spin)).toHaveLength(1)
    expect(one(tree, CLASS.stateMsg).children.join('')).toBe('probing')
  })

  it('error state offers retry only when a handler is given', () => {
    const onRetry = vi.fn()
    const tree = ErrorState({ message: 'boom', onRetry })
    expect(tree.props['data-state']).toBe('error')
    expect(tree.props.role).toBe('alert')
    ;(one(tree, CLASS.retry).props.onClick as () => void)()
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(byClass(ErrorState({ message: 'boom' }), CLASS.retry)).toHaveLength(0)
  })
})

interface FakeEl {
  tagName: string
  className: string
  textContent: string
  attrs: Record<string, string>
  children: FakeEl[]
  listeners: Record<string, (() => void)[]>
  appendChild(node: FakeEl): FakeEl
  setAttribute(key: string, value: string): void
  addEventListener(key: string, fn: () => void): void
  click(): void
}

function fakeDocument() {
  const make = (tag: string): FakeEl => {
    const el: FakeEl = {
      tagName: tag,
      className: '',
      textContent: '',
      attrs: {},
      children: [],
      listeners: {},
      appendChild(node) { el.children.push(node); return node },
      setAttribute(key, value) { el.attrs[key] = value },
      addEventListener(key, fn) { (el.listeners[key] ??= []).push(fn) },
      click() { for (const fn of el.listeners.click ?? []) fn() },
    }
    return el
  }
  return {
    createElement: make,
    createTextNode(text: string) { const node = make('#text'); node.textContent = text; return node },
  }
}

function walk(root: FakeEl, out: FakeEl[] = []): FakeEl[] {
  for (const child of root.children) {
    out.push(child)
    walk(child, out)
  }
  return out
}

describe('render', () => {
  it('mounts the shell as live nodes and wires clicks', () => {
    const doc = fakeDocument()
    const onTab = vi.fn()
    const onClose = vi.fn()
    const root = render(PageShell({ title: 'MCP', tabs: SIX, active: 'overview', onTab, onClose }), doc) as FakeEl
    expect(root.tagName).toBe('div')
    expect(root.className.split(' ')).toContain(CLASS.root)
    const buttons = walk(root).filter((node) => node.tagName === 'button')
    const tabs = buttons.filter((node) => node.attrs.role === 'tab')
    const close = buttons.filter((node) => node.className.split(' ').includes(CLASS.close))
    expect(tabs).toHaveLength(6)
    expect(close).toHaveLength(1)
    tabs[2]?.click()
    expect(onTab).toHaveBeenCalledWith('tools')
    close[0]?.click()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('renders text children as text nodes', () => {
    const doc = fakeDocument()
    const root = render(LoadingState({ label: 'probing' }), doc) as FakeEl
    const texts = walk(root).filter((node) => node.tagName === '#text').map((node) => node.textContent)
    expect(texts).toContain('probing')
  })
})
