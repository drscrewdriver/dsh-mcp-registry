import { describe, expect, it, vi } from 'vitest'
import {
  CONNECTOR_SKIN_CSS, SKIN, SKIN_CONNECTORS_STYLE_ID, applyProbeOutcome, connectorSkinCss,
  connectorStatus, connectorToolCount, connectorViewState, injectSkinConnectorsStyles,
  skinConnectors, statusDotClass, toolCountBadge,
} from '../src/client/visual/skin-connectors.ts'
import { Connectors, type ConnectorRow } from '../src/client/views/connectors.ts'
import { createPanel, type PanelApi } from '../src/client/panel.ts'
import type { DocLike, VNode } from '../src/client/shell.ts'
import type { StatusSnapshot } from '../src/client/store.ts'
import { assertNoRawColor } from '../src/client/visual/tokens.ts'

function snap(rows: ConnectorRow[], extra: Partial<StatusSnapshot<ConnectorRow>> = {}): StatusSnapshot<ConnectorRow> {
  return { rows, damaged: null, error: null, staleAt: null, loading: false, revision: 1, ...extra }
}
function all(node: VNode, out: VNode[] = []): VNode[] {
  out.push(node)
  for (const child of node.children) if (typeof child !== 'string') all(child, out)
  return out
}
function classes(node: VNode): string[] { return String(node.props.class ?? '').split(/\s+/).filter(Boolean) }

interface SkinNode { id: string; textContent: string; parentNode: SkinNode | null }
function fakeHead() {
  const head: { children: SkinNode[]; appendChild(node: SkinNode): SkinNode; removeChild(node: SkinNode): void } = {
    children: [],
    appendChild(node) { node.parentNode = head as unknown as SkinNode; this.children.push(node); return node },
    removeChild(node) { const i = this.children.indexOf(node); if (i >= 0) this.children.splice(i, 1); node.parentNode = null },
  }
  return head
}

describe('visual connectors skin', () => {
  it('maps ok / pending / failed rows to distinct status dot classes', () => {
    const ok: ConnectorRow = { id: 'a', grantedTools: ['x', 'y'], toolPermissions: { x: 'allow', z: 'review' }, probe: { ok: true } }
    const pending: ConnectorRow = { id: 'b', pendingConfirmation: true, probe: { ok: true } }
    const failed: ConnectorRow = { id: 'c', probe: { ok: false, code: 'E_HTTP' } }
    const unprobed: ConnectorRow = { id: 'd' }
    expect(connectorStatus(ok)).toBe('ok')
    expect(connectorStatus(pending)).toBe('pending')
    expect(connectorStatus(failed)).toBe('failed')
    expect(connectorStatus(unprobed)).toBe('pending')
    expect(connectorToolCount(ok)).toBe(3)
    const badge = toolCountBadge(ok)
    expect(classes(badge)).toContain(SKIN.toolBadge)
    expect(badge.props['data-tools']).toBe('3')
    expect(badge.children).toEqual(['3'])
    expect(statusDotClass('ok')).toBe(`${SKIN.dot} ${SKIN.dotOk}`)
    expect(statusDotClass('pending')).toBe(`${SKIN.dot} ${SKIN.dotPending}`)
    expect(statusDotClass('failed')).toBe(`${SKIN.dot} ${SKIN.dotFailed}`)
  })

  it('has explicit loading, error, empty and ready branches', () => {
    expect(connectorViewState(snap([], { loading: true }))).toBe('loading')
    expect(connectorViewState(snap([], { error: 'boom' }))).toBe('error')
    expect(connectorViewState(snap([]))).toBe('empty')
    expect(connectorViewState(snap([{ id: 'a' }]))).toBe('ready')
  })

  it('patches exactly one row from a probe outcome without refreshing the table', () => {
    const rowA: ConnectorRow = { id: 'a', probe: { ok: true } }
    const rowB: ConnectorRow = { id: 'b', probe: { ok: true } }
    const before = snap([rowA, rowB], { revision: 7 })
    const after = applyProbeOutcome(before, 'a', { ok: false, code: 'E_HTTP', latencyMs: 12 })
    expect(after.revision).toBe(8)
    expect(after.rows[0]!.probe).toMatchObject({ ok: false, code: 'E_HTTP', latencyMs: 12 })
    expect(after.rows[1]).toBe(rowB)
    expect(before.rows[0]!.probe).toEqual({ ok: true })
    expect(after.rows).toHaveLength(2)
    expect(applyProbeOutcome(before, 'missing', { ok: false })).toBe(before)
  })

  it('skins cards with status dots, tool badges, probe action and per-card failure tint', () => {
    const rows: ConnectorRow[] = [
      { id: 'a', name: 'Files', enabled: true, probe: { ok: true }, grantedTools: ['read', 'write'] },
      { id: 'b', name: 'Broken', enabled: true, probe: { ok: false, code: 'E_HTTP' }, toolPermissions: { ping: 'allow' } },
    ]
    const snapshot = snap(rows)
    const tree = Connectors({ snapshot, query: '', status: 'all', sort: 'none', onProbe: () => {} })
    const skinned = skinConnectors(tree, rows, snapshot)
    expect(skinned.props.class).toBe(SKIN.root)
    expect(skinned.props['data-view-state']).toBe('ready')
    const nodes = all(skinned)
    const cards = nodes.filter((n) => classes(n).includes(SKIN.card))
    expect(cards).toHaveLength(2)
    expect(cards.find((c) => c.props['data-row'] === 'a')?.props['data-status']).toBe('ok')
    expect(cards.find((c) => c.props['data-row'] === 'b')?.props['data-status']).toBe('failed')
    expect(nodes.some((n) => classes(n).includes(SKIN.dotOk))).toBe(true)
    expect(nodes.some((n) => classes(n).includes(SKIN.dotFailed))).toBe(true)
    expect(nodes.some((n) => classes(n).includes(SKIN.toolBadge) && n.children?.includes('2'))).toBe(true)
    expect(nodes.filter((n) => classes(n).includes(SKIN.probeAction)).length).toBe(2)
    const css = connectorSkinCss()
    expect(css).toContain(`.${SKIN.card}[data-status='failed']`)
    expect(css).toContain('border-color:var(--dsw-alias-state-error-primary')
    expect(css).not.toContain('.mcr_list[data-status')
    expect(css).toContain('@container (max-width:959px)')
    expect(css).toContain('@supports not (container-type:inline-size)')
    expect(() => assertNoRawColor(css)).not.toThrow()
    expect(CONNECTOR_SKIN_CSS).toContain('mcr_v2_connector_card')
  })

  it('injects the connectors skin CSS once per document with refcounted disposal', () => {
    const head = fakeHead()
    const doc = {
      head,
      createElement: () => ({ id: '', textContent: '', parentNode: null as unknown }),
      getElementById: undefined,
    }
    const off1 = injectSkinConnectorsStyles(doc as unknown as Parameters<typeof injectSkinConnectorsStyles>[0])
    const off2 = injectSkinConnectorsStyles(doc as unknown as Parameters<typeof injectSkinConnectorsStyles>[0])
    expect(head.children.filter((c) => c.id === SKIN_CONNECTORS_STYLE_ID)).toHaveLength(1)
    off1()
    expect(head.children.some((c) => c.id === SKIN_CONNECTORS_STYLE_ID)).toBe(true)
    off2()
    expect(head.children.some((c) => c.id === SKIN_CONNECTORS_STYLE_ID)).toBe(false)
  })

  it('panel probe updates one row locally without another status request', async () => {
    class El {
      tagName: string; className = ''; id = ''; private _text = ''; children: El[] = []; attrs: Record<string, string> = {}; listeners: Record<string, ((e?: unknown) => void)[]> = {}; parentNode: El | null = null; activeElement: unknown = undefined
      constructor(tag: string) { this.tagName = tag }
      setAttribute(k: string, v: string): void { this.attrs[k] = v }
      getAttribute(k: string): string | null { return this.attrs[k] ?? null }
      appendChild(c: El): El { c.parentNode = this; this.children.push(c); return c }
      append(c: El): void { c.parentNode = this; this.children.push(c) }
      replaceChildren(...nodes: El[]): void { for (const n of nodes) n.parentNode = this; this.children = nodes }
      removeChild(c: El): void { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null }
      remove(): void { this.parentNode?.removeChild(this) }
      addEventListener(type: string, fn: (e?: unknown) => void): void { (this.listeners[type] ??= []).push(fn) }
      fire(type: string, payload?: unknown): void { for (const fn of this.listeners[type] ?? []) fn(payload) }
      get textContent(): string { return this._text !== '' ? this._text : this.children.map((c) => c.textContent).join('') }
      set textContent(v: string) { this._text = String(v) }
      querySelectorAll(tag: string): El[] { const out: El[] = []; const walk = (n: El): void => { if (n.tagName === tag) out.push(n); for (const c of n.children) walk(c) }; walk(this); return out }
    }
    const head = new El('head')
    const doc = { head, activeElement: undefined as unknown, createElement: (t: string) => new El(t), createTextNode: (s: string) => { const n = new El('#text'); n.textContent = s; return n }, getElementById: (id: string) => head.children.find((c) => c.id === id) ?? null, addEventListener: () => {}, removeEventListener: () => {} }
    const calls: string[] = []
    const api = vi.fn(async (method: string) => {
      calls.push(method)
      if (method === 'status') return { connectors: [{ id: 'a', name: 'Broken', enabled: true, probe: { ok: false, code: 'E_HTTP' }, toolPermissions: { ping: 'allow' } }] }
      if (method === 'probe') return { outcome: { ok: false, code: 'E_TIMEOUT' }, detail: { phase: 'unknown' } }
      return {}
    }) as unknown as PanelApi
    const panel = createPanel({ api, doc: doc as unknown as DocLike, now: () => 1 })
    await panel.refresh()
    const root = panel.node as unknown as El
    const walk = (n: El, out: El[] = []): El[] => { out.push(n); for (const c of n.children) walk(c, out); return out }
    const tab = walk(root).find((n) => n.id === 'mcr_tab_connectors' || n.attrs.id === 'mcr_tab_connectors')!
    tab.fire('click')
    await Promise.resolve()
    const beforeStatusCalls = calls.filter((m) => m === 'status').length
    const probeButton = walk(root).find((n) => n.attrs['data-action'] === 'probe')!
    probeButton.fire('click')
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve()
    expect(calls.filter((m) => m === 'probe')).toHaveLength(1)
    expect(calls.filter((m) => m === 'status')).toHaveLength(beforeStatusCalls)
    const card = walk(root).find((n) => String(n.className).includes(SKIN.card))!
    expect(card.attrs['data-status']).toBe('failed')
    panel.destroy()
  })
})
