import { describe, expect, it, vi } from 'vitest'
import { PANEL_TABS, createPanel, failedSnapshot, statusOf, tabSpecs, type PanelApi } from '../src/client/panel.ts'
import { t } from '../src/client/i18n.ts'

/** A tiny DOM the vnode renderer can mount into (no jsdom in this repo). */
class El {
  tagName: string
  className = ''
  text = ''
  children: El[] = []
  attrs: Record<string, string> = {}
  listeners: Record<string, ((event: { target: El }) => void)[]> = {}
  activeElement: unknown = undefined
  constructor(tag: string) { this.tagName = tag }
  setAttribute(key: string, value: string): void { this.attrs[key] = value }
  getAttribute(key: string): string | null { return this.attrs[key] ?? null }
  appendChild(child: El): El { this.children.push(child); return child }
  append(child: El): void { this.children.push(child) }
  replaceChildren(...nodes: El[]): void { this.children = nodes }
  addEventListener(event: string, fn: (e: { target: El }) => void): void { (this.listeners[event] ??= []).push(fn) }
  fire(event: string): void { for (const fn of this.listeners[event] ?? []) fn({ target: this }) }
  querySelectorAll(selector: string): El[] {
    const found: El[] = []
    const walk = (node: El): void => {
      if (node.tagName === selector) found.push(node)
      for (const child of node.children) walk(child)
    }
    walk(this)
    return found
  }
  get textContent(): string {
    return this.tagName === '#text' ? this.text : this.children.map((child) => child.textContent).join('')
  }
}

interface FakeDoc {
  createElement(tag: string): El
  createTextNode(text: string): El
  activeElement: unknown
}

function fakeDoc(): FakeDoc {
  return {
    createElement: (tag: string) => new El(tag),
    createTextNode: (text: string) => { const node = new El('#text'); node.text = text; return node },
    activeElement: undefined,
  }
}

function walk(node: El): El[] {
  const out: El[] = [node]
  for (const child of node.children) out.push(...walk(child))
  return out
}

function tabButtons(root: El): El[] {
  return walk(root).filter((node) => node.attrs.role === 'tab')
}

function byAction(root: El, action: string): El[] {
  return walk(root).filter((node) => node.attrs['data-action'] === action)
}

function apiStub(handlers: Record<string, (body: unknown) => unknown> = {}): PanelApi {
  return vi.fn(async function (method: string, body?: Record<string, unknown>): Promise<unknown> {
    const handler = handlers[method]
    return handler ? handler(body) : {}
  }) as unknown as PanelApi
}

const STATUS = {
  connectors: [
    { id: 'a', name: 'Files', transport: 'stdio', command: 'fs', enabled: true, probe: { ok: true }, toolPermissions: { read: 'allow' } },
    { id: 'b', name: 'Search', transport: 'streamable-http', url: 'https://example.test/mcp', enabled: false, probe: { ok: false, code: 'E_HTTP' } },
  ],
}

describe('page assembly', () => {
  it('mounts one tab per PanelTab and badges the live counts', () => {
    const doc = fakeDoc()
    const panel = createPanel({ api: apiStub(), doc, now: () => 1 })
    panel.refresh()
    return Promise.resolve().then(() => {
      const tabs = tabButtons(panel.node)
      expect(tabs).toHaveLength(PANEL_TABS.length)
      expect(tabs.map((tab) => tab.attrs.id)).toEqual(PANEL_TABS.map((id) => `mcr_tab_${id}`))
      expect(tabSpecs({ connectors: 3, tools: 2, down: 1 }).map((tab) => tab.count)).toEqual([3, 3, 2, undefined, 1, undefined])
    })
  })

  it('paints the overview from the status response, never from a guess', async () => {
    const doc = fakeDoc()
    const api = apiStub({ status: () => STATUS })
    const panel = createPanel({ api, doc, now: () => 1 })
    await panel.refresh()
    expect(api).toHaveBeenCalledWith('status')
    // The overview counts and names the failure; the row labels live in the tab.
    expect(panel.node.textContent).toContain('E_HTTP')
    tabButtons(panel.node).find((tab) => tab.attrs.id === 'mcr_tab_connectors')!.fire('click')
    await Promise.resolve()
    expect(panel.node.textContent).toContain('Files')
  })

  it('switches tabs and asks the gateway for the tools projection', async () => {
    const doc = fakeDoc()
    const api = apiStub({ status: () => STATUS, 'tools-search': () => ({ rows: [] }) })
    const panel = createPanel({ api, doc, now: () => 1 })
    await panel.refresh()
    const tools = tabButtons(panel.node).find((tab) => tab.attrs.id === 'mcr_tab_tools')!
    tools.fire('click')
    await Promise.resolve()
    expect(panel.tab()).toBe('tools')
    expect(api).toHaveBeenCalledWith('tools-search', expect.objectContaining({ query: '' }))
  })

  it('opens the import/export page from the overview action and returns', async () => {
    const doc = fakeDoc()
    const api = apiStub({ status: () => STATUS, export: () => ({ json: '{}' }) })
    const panel = createPanel({ api, doc, now: () => 1 })
    await panel.refresh()
    const importBtn = walk(panel.node).find((node) => node.tagName === 'button' && node.textContent === t('ovImport'))!
    importBtn.fire('click')
    await Promise.resolve()
    expect(byAction(panel.node, 'io-input').length + byAction(panel.node, 'import-input').length).toBeGreaterThan(0)
    byAction(panel.node, 'io-back')[0]!.fire('click')
    expect(byAction(panel.node, 'io-back')).toHaveLength(0)
  })

  it('arms a removal on the first click and only dispatches on the second', async () => {
    const doc = fakeDoc()
    const api = apiStub({ status: () => STATUS, remove: () => ({}) })
    const panel = createPanel({ api, doc, now: () => 1 })
    await panel.refresh()
    tabButtons(panel.node).find((tab) => tab.attrs.id === 'mcr_tab_connectors')!.fire('click')
    await Promise.resolve()
    const remove = byAction(panel.node, 'remove')[0]!
    remove.fire('click')
    expect(api).not.toHaveBeenCalledWith('remove', expect.anything())
    await Promise.resolve()
    byAction(panel.node, 'remove-confirmed')[0]!.fire('click')
    await Promise.resolve()
    expect(api).toHaveBeenCalledWith('remove', { id: 'a' })
  })

  it('renders the settings tab read-only notice when the host has no configForms', async () => {
    const doc = fakeDoc()
    const panel = createPanel({ api: apiStub({ status: () => STATUS }), doc, now: () => 1 })
    await panel.refresh()
    tabButtons(panel.node).find((tab) => tab.attrs.id === 'mcr_tab_settings')!.fire('click')
    expect(panel.node.textContent).toContain('cordis.patch.yml')
  })
})

describe('snapshot adapters', () => {
  it('keeps a damaged registry reason instead of a blank', () => {
    const snapshot = statusOf({ damaged: true, damageReason: 'bad json', connectors: [] })
    expect(snapshot.damaged).toBe('bad json')
    expect(snapshot.rows).toEqual([])
  })

  it('keeps the previous good rows when a refresh fails', () => {
    const good = statusOf({ connectors: [{ id: 'a' }] })
    const failed = failedSnapshot(good, 'offline', 42)
    expect(failed.rows).toEqual([{ id: 'a' }])
    expect(failed.error).toBe('offline')
    expect(failed.staleAt).toBe(42)
  })
})