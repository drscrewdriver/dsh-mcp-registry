import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PANEL_TABS, createPanel, failedSnapshot, statusOf, tabSpecs, type PanelApi } from '../src/client/panel.ts'
import { setLang, t } from '../src/client/i18n.ts'
import { BUNDLED_CATALOG } from '../src/market/catalog.ts'
import { PRIMITIVES_STYLE_ID } from '../src/client/visual/primitive-inject.ts'

beforeEach(() => { setLang('en') })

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

/** A document stub that can hold injected style nodes (the plain stub has no head). */
function fakeStyledDoc(): { doc: FakeDoc & { head: unknown }; head: { children: Array<{ id?: string; textContent?: string; parentNode?: unknown }>; appendChild(node: unknown): unknown; removeChild(node: unknown): void } } {
  const base = fakeDoc()
  const create = base.createElement
  const head = {
    children: [] as Array<{ id?: string; textContent?: string; parentNode?: unknown }>,
    appendChild(node: { id?: string; textContent?: string; parentNode?: unknown }) { node.parentNode = head; this.children.push(node); return node },
    removeChild(node: { parentNode?: unknown }) {
      const i = this.children.indexOf(node as { id?: string; textContent?: string; parentNode?: unknown })
      if (i >= 0) this.children.splice(i, 1)
      node.parentNode = undefined
    },
  }
  const doc = Object.assign(base, { head, createElement(tag: string) {
    return tag === 'style' ? { id: '', textContent: '', parentNode: undefined } : create(tag)
  } })
  return { doc, head }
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
  it('injects the shared primitive button stylesheet and releases it on destroy', () => {
    const { doc, head } = fakeStyledDoc()
    const panel = createPanel({ api: apiStub(), doc: doc as never, now: () => 1 })
    const style = head.children.find((node) => node.id === PRIMITIVES_STYLE_ID)
    expect(style?.textContent).toContain('.mcr_v2_btn_primary')
    expect(style?.textContent).toContain('.mcr_v2_btn_ghost')
    panel.destroy()
    expect(head.children.some((node) => node.id === PRIMITIVES_STYLE_ID)).toBe(false)
  })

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
describe('connector market integration', () => {
  async function settle(rounds = 12): Promise<void> {
    for (let i = 0; i < rounds; i += 1) await Promise.resolve()
  }
  function openConnectors(panel: ReturnType<typeof createPanel>): void {
    tabButtons(panel.node).find((tab) => tab.attrs.id === 'mcr_tab_connectors')!.fire('click')
  }
  function cardOf(panel: ReturnType<typeof createPanel>, id: string): El | undefined {
    return walk(panel.node).find((node) => node.attrs['data-entry'] === id && node.className.split(/\s+/).includes('mcr_v2_market_card'))
  }

  it('loads the catalog on entering connectors, renders cards, and refreshes via catalog-refresh', async () => {
    const doc = fakeDoc()
    const api = apiStub({
      status: async () => ({ connectors: [] }),
      catalog: async () => ({
        entries: BUNDLED_CATALOG, categories: { '开发工具': 2, '效率工具': 2, '知识检索': 3 },
        source: 'bundled', fetchedAt: null, error: null,
      }),
      'catalog-refresh': async () => ({
        entries: BUNDLED_CATALOG.slice(0, 1), categories: { '开发工具': 1 },
        source: 'remote', fetchedAt: 123, error: null,
      }),
    })
    const panel = createPanel({ api, doc, now: () => 1 })
    await panel.refresh()
    openConnectors(panel)
    await settle()
    expect(api).toHaveBeenCalledWith('catalog')
    expect(byAction(panel.node, 'market-chip-all')).toHaveLength(1)
    expect(byAction(panel.node, 'market-chip-all')[0]!.attrs['data-count']).toBe('7')
    const card = cardOf(panel, 'filesystem')
    expect(card).toBeDefined()
    expect(card!.textContent).toContain('Filesystem')
    expect(byAction(card!, 'market-connect')).toHaveLength(1)
    byAction(panel.node, 'market-refresh')[0]!.fire('click')
    await settle()
    expect(api).toHaveBeenCalledWith('catalog-refresh')
    expect(byAction(panel.node, 'market-chip-all')[0]!.attrs['data-count']).toBe('1')
  })

  it('connects by add then probe and lands on the connected segment', async () => {
    const doc = fakeDoc()
    let rows: Record<string, unknown>[] = []
    const api = apiStub({
      status: async () => ({ connectors: rows }),
      catalog: async () => ({
        entries: [BUNDLED_CATALOG[0]!], categories: { '开发工具': 1 }, source: 'bundled', fetchedAt: null, error: null,
      }),
      add: async (body: unknown) => {
        const record = body as Record<string, unknown>
        rows = [{ id: record.id, name: 'Filesystem', transport: 'stdio', command: 'npx', enabled: false, pendingConfirmation: true, probe: { ok: true }, toolPermissions: {} }]
        return { connector: { id: record.id } }
      },
      probe: async () => ({ outcome: { ok: true }, detail: {} }),
    })
    const panel = createPanel({ api, doc, now: () => 1 })
    await panel.refresh()
    openConnectors(panel)
    await settle()
    const connect = byAction(cardOf(panel, 'filesystem')!, 'market-connect')[0]!
    connect.fire('click')
    await settle(16)
    const calls = (api as unknown as { mock: { calls: Array<[string, Record<string, unknown>]> } }).mock.calls
    const addAt = calls.findIndex((call) => call[0] === 'add')
    const probeAt = calls.findIndex((call) => call[0] === 'probe')
    expect(addAt).toBeGreaterThan(-1)
    expect(probeAt).toBeGreaterThan(addAt)
    const payload = calls[addAt]![1]!
    expect(payload.id).toBe('filesystem')
    expect(payload.connector).toMatchObject({
      name: 'Filesystem', transport: 'stdio', command: 'npx', url: '',
      args: ['-y', '@modelcontextprotocol/server-filesystem', '.'], authType: 'none', authToken: '',
    })
    expect(api).toHaveBeenCalledWith('probe', { id: 'filesystem' })
    expect(byAction(panel.node, 'market-segment-connected')[0]!.attrs['aria-selected']).toBe('true')
    expect(panel.node.textContent).toContain(t('toolsGrants'))
  })

  it('shows 配置 for an already-connected card and opens the connected drawer', async () => {
    const doc = fakeDoc()
    const rows = [{
      id: 'memory', name: 'Memory', transport: 'stdio', command: 'npx', enabled: true,
      probe: { ok: true }, toolPermissions: { read: 'allow' }, grantedTools: ['read'],
    }]
    const api = apiStub({
      status: async () => ({ connectors: rows }),
      catalog: async () => ({ entries: BUNDLED_CATALOG, categories: { '效率工具': 2, '开发工具': 2, '知识检索': 3 }, source: 'bundled', fetchedAt: null, error: null }),
    })
    const panel = createPanel({ api, doc, now: () => 1 })
    await panel.refresh()
    openConnectors(panel)
    await settle()
    expect(byAction(panel.node, 'market-segment-connected')[0]!.attrs['aria-selected']).toBe('true')
    byAction(panel.node, 'market-segment-market')[0]!.fire('click')
    await settle()
    const card = cardOf(panel, 'memory')!
    expect(byAction(card, 'market-connect')).toHaveLength(0)
    const config = byAction(card, 'market-config')[0]!
    expect(config.textContent).toBe(t('mktConfig'))
    config.fire('click')
    await settle()
    expect(byAction(panel.node, 'market-segment-connected')[0]!.attrs['aria-selected']).toBe('true')
    expect(byAction(panel.node, 'market-config')).toHaveLength(0)
    expect(panel.node.textContent).toContain(t('toolsGrants'))
  })
})