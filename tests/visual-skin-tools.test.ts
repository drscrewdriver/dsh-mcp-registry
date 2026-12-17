import { describe, expect, it } from 'vitest'
import {
  PARAM_MAX_DEPTH, SKIN_TOOLS, SKIN_TOOLS_STYLE_ID, TOOLS_SKIN_CSS, dash,
  injectSkinToolsStyles, paramTree, renderParamTree, skinTools, toolsSkinCss,
} from '../src/client/visual/skin-tools.ts'
import { Tools, type ToolRow } from '../src/client/views/tools.ts'
import type { VNode } from '../src/client/shell.ts'
import type { StatusSnapshot } from '../src/client/store.ts'
import { assertNoRawColor } from '../src/client/visual/tokens.ts'

function all(node: VNode, out: VNode[] = []): VNode[] {
  out.push(node)
  for (const child of node.children) if (typeof child !== 'string') all(child, out)
  return out
}
function classes(node: VNode): string[] { return String(node.props.class ?? '').split(/\s+/).filter(Boolean) }
function text(node: VNode | string): string { return typeof node === 'string' ? node : node.children.map(text).join('') }
function snap(rows: ToolRow[]): StatusSnapshot<ToolRow> {
  return { rows, damaged: null, error: null, staleAt: null, loading: false, revision: 1 }
}

const NESTED: Record<string, unknown> = {
  type: 'object', required: ['a'],
  properties: {
    a: {
      type: 'object', required: ['b'], description: 'outer',
      properties: {
        b: {
          type: 'object', required: ['c'],
          properties: {
            c: { type: 'string', description: 'C field' },
            d: { type: 'object', properties: { e: { type: 'number' } } },
          },
        },
      },
    },
  },
}

describe('visual tools skin', () => {
  it('renders three nested parameter levels with required markers', () => {
    const tree = paramTree(NESTED)
    expect(PARAM_MAX_DEPTH).toBe(3)
    expect(tree).toHaveLength(1)
    const a = tree[0]!
    expect(a.name).toBe('a')
    expect(a.level).toBe(1)
    expect(a.required).toBe(true)
    expect(a.description).toBe('outer')
    const b = a.children[0]!
    expect(b.name).toBe('b')
    expect(b.level).toBe(2)
    expect(b.required).toBe(true)
    const c = b.children.find((n) => n.name === 'c')!
    const d = b.children.find((n) => n.name === 'd')!
    expect(c.level).toBe(3)
    expect(c.required).toBe(true)
    expect(c.description).toBe('C field')
    expect(d.level).toBe(3)
    expect(d.children).toHaveLength(0)
    const names = JSON.stringify(tree).match(/"name":"[^"]+"/g) ?? []
    expect(names.some((entry) => entry.includes('"e"'))).toBe(false)
  })

  it('stops recursive schemas with a cycle marker instead of hanging', () => {
    const schema: Record<string, unknown> = { type: 'object', properties: {} }
    ;(schema.properties as Record<string, unknown>).self = schema
    const tree = paramTree(schema)
    const self = tree[0]!
    expect(self.name).toBe('self')
    expect(self.cycle).toBe(true)
    expect(self.type).toBe('cycle')
    expect(self.children).toHaveLength(0)
  })

  it('renders missing fields as an em dash instead of dropping them', () => {
    expect(dash(undefined)).toBe('—')
    expect(dash(null)).toBe('—')
    expect(dash('  ')).toBe('—')
    expect(dash('ok')).toBe('ok')
    const missing = paramTree(null)
    expect(missing).toEqual([{ name: '—', type: '—', description: '—', required: false, level: 1, missing: true, children: [] }])
    const empty = paramTree({ type: 'object', properties: {} })
    expect(empty[0]!.missing).toBe(true)
    expect(empty[0]!.name).toBe('—')
  })

  it('renders param tree VNodes with levels, required badges and cycle attr', () => {
    const tree = paramTree(NESTED)
    const node = renderParamTree(tree)
    expect(classes(node)).toContain(SKIN_TOOLS.paramTree)
    const nodes = all(node)
    const a = nodes.find((n) => classes(n).includes(SKIN_TOOLS.param) && text(n).startsWith('a'))!
    expect(a.props['data-level']).toBe('1')
    expect(a.props['data-required']).toBe('true')
    expect(classes(a)).toContain('mcr_v2_param_l1')
    const b = nodes.find((n) => n.props['data-level'] === '2' && text(n).startsWith('b'))!
    expect(classes(b)).toContain('mcr_v2_param_l2')
    expect(nodes.some((n) => classes(n).includes('mcr_v2_param_l3'))).toBe(true)
    expect(nodes.some((n) => classes(n).includes(SKIN_TOOLS.required) && text(n) === '*')).toBe(true)
    const cycleSchema: Record<string, unknown> = { type: 'object', properties: {} }
    ;(cycleSchema.properties as Record<string, unknown>).self = cycleSchema
    const cycleNode = renderParamTree(paramTree(cycleSchema))
    expect(all(cycleNode).some((n) => (n.props as Record<string, unknown>)['data-cycle'] === 'true')).toBe(true)
    const missing = renderParamTree(paramTree(null))
    expect(all(missing).some((n) => (n.props as Record<string, unknown>)['data-missing'] === 'true')).toBe(true)
  })

  it('cardifies tool rows and appends the parameter tree only when expanded', () => {
    const rows: ToolRow[] = [
      { id: 't1', tool: 'search', connectorId: 'c1', status: 'allow', cachedAt: 1, schema: NESTED },
      { id: 't2', tool: 'write', connectorId: 'c1', status: 'review', cachedAt: 1 },
    ]
    const tree = Tools({ snapshot: snap(rows), expanded: 't1', now: 2 })
    const skinned = skinTools(tree, rows)
    expect(classes(skinned)).toContain(SKIN_TOOLS.root)
    const nodes = all(skinned)
    const cards = nodes.filter((n) => classes(n).includes(SKIN_TOOLS.card))
    expect(cards).toHaveLength(2)
    const t1 = cards.find((n) => n.props['data-id'] === 't1')!
    const t2 = cards.find((n) => n.props['data-id'] === 't2')!
    expect(t1.props['data-tool']).toBe('search')
    expect(all(t1).some((n) => classes(n).includes(SKIN_TOOLS.paramTree))).toBe(true)
    expect(all(t2).some((n) => classes(n).includes(SKIN_TOOLS.paramTree))).toBe(false)
  })

  it('styles cards, 3/2/1 grid and indentation levels with no raw colours', () => {
    const css = toolsSkinCss()
    expect(css).toContain('grid-template-columns:repeat(3,minmax(0,1fr))')
    expect(css).toContain('@container (max-width:959px)')
    expect(css).toContain('@container (max-width:639px)')
    expect(css).toContain('@supports not (container-type:inline-size)')
    expect(css).toContain('.mcr_v2_param_l1{padding-left:0}')
    expect(css).toContain('.mcr_v2_param_l2{padding-left:12px}')
    expect(css).toContain('.mcr_v2_param_l3{padding-left:24px}')
    expect(css).toContain('color:var(--dsw-alias-state-error-primary')
    expect(() => assertNoRawColor(css)).not.toThrow()
    expect(TOOLS_SKIN_CSS).toContain('mcr_v2_tool_card')
  })

  it('injects CSS once per document with refcounted disposal', () => {
    interface SkinNode { id: string; textContent: string; parentNode: SkinNode | null }
    const head: { children: SkinNode[]; appendChild(c: SkinNode): SkinNode; removeChild(c: SkinNode): void } = {
      children: [],
      appendChild(c) { c.parentNode = head as unknown as SkinNode; this.children.push(c); return c },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null },
    }
    const doc = { head, createElement: () => ({ id: '', textContent: '', parentNode: null as unknown }) }
    const off1 = injectSkinToolsStyles(doc as unknown as Parameters<typeof injectSkinToolsStyles>[0])
    const off2 = injectSkinToolsStyles(doc as unknown as Parameters<typeof injectSkinToolsStyles>[0])
    expect(head.children.filter((c) => c.id === SKIN_TOOLS_STYLE_ID)).toHaveLength(1)
    off1()
    expect(head.children.some((c) => c.id === SKIN_TOOLS_STYLE_ID)).toBe(true)
    off2()
    expect(head.children.some((c) => c.id === SKIN_TOOLS_STYLE_ID)).toBe(false)
  })
})
