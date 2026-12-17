import { describe, expect, it } from 'vitest'
import {
  POLICY_GROUPS, POLICY_SKIN_CSS, SKIN_POLICY, SKIN_POLICY_STYLE_ID, groupPolicyLayers,
  injectSkinPolicyStyles, layerIndent, policySkinCss, renderLayerGroups, rollbackDisabled, skinPolicy,
} from '../src/client/visual/skin-policy.ts'
import { Policy, type PermitConnector, type PolicyDraft } from '../src/client/views/policy.ts'
import type { VNode } from '../src/client/shell.ts'
import type { StatusSnapshot } from '../src/client/store.ts'
import { assertNoRawColor } from '../src/client/visual/tokens.ts'

function all(node: VNode, out: VNode[] = []): VNode[] {
  out.push(node)
  for (const child of node.children) if (typeof child !== 'string') all(child, out)
  return out
}
function classes(node: VNode): string[] { return String(node.props.class ?? '').split(/\s+/).filter(Boolean) }
function snap(rows: PermitConnector[]): StatusSnapshot<PermitConnector> {
  return { rows, damaged: null, error: null, staleAt: null, loading: false, revision: 1 }
}
const CONNECTOR: PermitConnector = {
  id: 'c1', name: 'Connector One', permissionMode: 'allowlist', trustReadOnlyHint: false,
  toolPermissions: { t1: 'allow' },
} as unknown as PermitConnector
const DRAFT: PolicyDraft = { mode: 'allowlist', trustReadOnly: false, grants: { t1: 'allow' } }

describe('visual policy skin', () => {
  it('has consistent layer indentation for the three groups', () => {
    expect(POLICY_GROUPS).toEqual(['connection', 'server', 'tool'])
    expect(layerIndent('connection')).toBe(0)
    expect(layerIndent('server')).toBe(12)
    expect(layerIndent('tool')).toBe(24)
    expect(layerIndent('other')).toBe(0)
    const grouped = groupPolicyLayers([
      { scope: 'tool', id: 't' }, { scope: 'connection', id: 'c' }, { scope: 'server', id: 's' },
    ])
    expect(grouped.map((x) => x.scope)).toEqual(['connection', 'server', 'tool'])
    const stable = groupPolicyLayers([{ scope: 'tool', id: 1 }, { scope: 'tool', id: 2 }])
    expect(stable.map((x) => x.id)).toEqual([1, 2])
  })

  it('disables rollback when clean, saving or preview-loading', () => {
    expect(rollbackDisabled({ dirty: true })).toBe(false)
    expect(rollbackDisabled({ dirty: false })).toBe(true)
    expect(rollbackDisabled({})).toBe(true)
    expect(rollbackDisabled({ dirty: true, saving: true })).toBe(true)
    expect(rollbackDisabled({ dirty: true, previewLoading: true })).toBe(true)
  })

  it('renders the three layer groups with matching indent classes', () => {
    const group = renderLayerGroups()
    expect(classes(group)).toContain(SKIN_POLICY.layerGroup)
    expect(group.children).toHaveLength(3)
    const items = group.children as VNode[]
    expect(items.map((x) => x.props['data-scope'])).toEqual(['connection', 'server', 'tool'])
    expect(items[0]!.props.style).toBe('margin-left:0px')
    expect(items[1]!.props.style).toBe('margin-left:12px')
    expect(items[2]!.props.style).toBe('margin-left:24px')
    expect(classes(items[1]!)).toContain('mcr_v2_layer_indent_1')
    expect(classes(items[2]!)).toContain('mcr_v2_layer_indent_2')
  })

  it('skins connector cards and adds groups/preview/actions with rollback gating', () => {
    const listView = Policy({ snapshot: snap([CONNECTOR]) })
    const listSkin = skinPolicy(listView)
    expect(classes(listSkin)).toContain(SKIN_POLICY.root)
    expect(all(listSkin).some((n) => classes(n).includes(SKIN_POLICY.card))).toBe(true)
    const view = Policy({ snapshot: snap([CONNECTOR]), selected: 'c1', draft: DRAFT, tools: ['t1'] })
    const clean = skinPolicy(view, { dirty: false })
    const nodes = all(clean)
    expect(nodes.some((n) => classes(n).includes(SKIN_POLICY.layerGroup))).toBe(true)
    expect(nodes.some((n) => classes(n).includes(SKIN_POLICY.preview))).toBe(true)
    expect(nodes.some((n) => classes(n).includes(SKIN_POLICY.actions))).toBe(true)
    const discardClean = nodes.find((n) => n.props['data-action'] === 'discard')!
    expect(classes(discardClean)).toContain(SKIN_POLICY.rollback)
    expect(discardClean.props.disabled).toBe(true)
    const dirty = skinPolicy(view, { dirty: true })
    const discardDirty = all(dirty).find((n) => n.props['data-action'] === 'discard')!
    expect(discardDirty.props.disabled).toBeUndefined()
  })

  it('styles cards, indent levels, preview and rollback disabled state', () => {
    const css = policySkinCss()
    expect(css).toContain('.mcr_v2_layer_indent_0{margin-left:0}')
    expect(css).toContain('.mcr_v2_layer_indent_1{margin-left:12px}')
    expect(css).toContain('.mcr_v2_layer_indent_2{margin-left:24px}')
    expect(css).toContain('border:1px dashed var(--dsw-alias-border-l2')
    expect(css).toContain('justify-content:flex-end')
    expect(css).toContain('.mcr_v2_policy_rollback[disabled]')
    expect(css).toContain('@media (prefers-reduced-motion:reduce)')
    expect(() => assertNoRawColor(css)).not.toThrow()
    expect(POLICY_SKIN_CSS).toContain('mcr_v2_policy_card')
  })

  it('injects CSS once per document with refcounted disposal', () => {
    interface SkinNode { id: string; textContent: string; parentNode: SkinNode | null }
    const head: { children: SkinNode[]; appendChild(c: SkinNode): SkinNode; removeChild(c: SkinNode): void } = {
      children: [],
      appendChild(c) { c.parentNode = head as unknown as SkinNode; this.children.push(c); return c },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null },
    }
    const doc = { head, createElement: () => ({ id: '', textContent: '', parentNode: null as unknown }) }
    const off1 = injectSkinPolicyStyles(doc as unknown as Parameters<typeof injectSkinPolicyStyles>[0])
    const off2 = injectSkinPolicyStyles(doc as unknown as Parameters<typeof injectSkinPolicyStyles>[0])
    expect(head.children.filter((c) => c.id === SKIN_POLICY_STYLE_ID)).toHaveLength(1)
    off1()
    expect(head.children.some((c) => c.id === SKIN_POLICY_STYLE_ID)).toBe(true)
    off2()
    expect(head.children.some((c) => c.id === SKIN_POLICY_STYLE_ID)).toBe(false)
  })
})
