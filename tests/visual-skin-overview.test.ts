import { describe, expect, it } from 'vitest'
import {
  OVERVIEW_SKIN_CSS, SKIN_OVERVIEW, SKIN_OVERVIEW_STYLE_ID, anomalySeverity, formatKpi,
  injectSkinOverviewStyles, overviewSkinCss, skinOverview, sortAnomalies,
} from '../src/client/visual/skin-overview.ts'
import { Overview } from '../src/client/views/overview.ts'
import { h, type VNode } from '../src/client/shell.ts'
import { CLASS } from '../src/client/theme.ts'
import { assertNoRawColor } from '../src/client/visual/tokens.ts'
import type { StatusSnapshot } from '../src/client/store.ts'
import type { OverviewRow } from '../src/client/views/overview.ts'

function all(node: VNode, out: VNode[] = []): VNode[] {
  out.push(node)
  for (const child of node.children) if (typeof child !== 'string') all(child, out)
  return out
}
function classes(node: VNode): string[] { return String(node.props.class ?? '').split(/\s+/).filter(Boolean) }
function text(node: VNode | string): string { return typeof node === 'string' ? node : node.children.map(text).join('') }
function snap(rows: OverviewRow[]): StatusSnapshot<OverviewRow> {
  return { rows, damaged: null, error: null, staleAt: null, loading: false, revision: 1 }
}

describe('visual overview skin', () => {
  it('formats KPI numbers deterministically', () => {
    expect(formatKpi(0)).toBe('0')
    expect(formatKpi(999)).toBe('999')
    expect(formatKpi(1000)).toBe('1,000')
    expect(formatKpi(12345)).toBe('12,345')
    expect(formatKpi(1234567)).toBe('1,234,567')
    expect(formatKpi(3.6)).toBe('4')
    expect(formatKpi(-42)).toBe('-42')
    expect(formatKpi(Number.NaN)).toBe('0')
    expect(formatKpi('12,345')).toBe('0')
  })

  it('sorts anomalies by severity while keeping source order on ties', () => {
    expect(anomalySeverity({ code: 'E_AUTH' })).toBe(3)
    expect(anomalySeverity({ code: 'E_TIMEOUT' })).toBe(2)
    expect(anomalySeverity({ code: 'E_OTHER' })).toBe(1)
    const sorted = sortAnomalies([
      { id: 'a', code: 'E_OTHER' },
      { id: 'b', code: 'E_AUTH' },
      { id: 'c', code: 'E_TIMEOUT' },
      { id: 'd', code: 'E_AUTH' },
    ])
    expect(sorted.map((x) => x.id)).toEqual(['b', 'd', 'c', 'a'])
  })

  it('turns stat chips into KPI cards and severity-sorts anomaly rows', () => {
    const row = (id: string, code: string) => h('div', { class: CLASS.row, 'data-row': id, 'data-tone': 'err' },
      h('span', { class: CLASS.badge }, code),
      h('span', { class: CLASS.stateMsg }, id),
      h('span', { class: CLASS.stateHint }, 'msg'),
    )
    const tree = h('div', { class: CLASS.body, 'data-view': 'overview' },
      h('div', { class: CLASS.toolbar },
        h('div', { class: CLASS.chip, 'data-stat': 'Connectors' }, h('span', { class: CLASS.stateMsg }, '1234'), h('span', { class: CLASS.badge }, 'Connectors')),
        h('div', { class: CLASS.chip, 'data-stat': 'Tools' }, h('span', { class: CLASS.stateMsg }, '42'), h('span', { class: CLASS.badge }, 'Tools')),
        h('div', { class: CLASS.chip, 'data-stat': 'Anomalies', 'data-tone': 'err' }, h('span', { class: CLASS.stateMsg }, '2'), h('span', { class: CLASS.badge }, 'Anomalies')),
      ),
      h('div', { class: CLASS.list }, row('a', 'E_OTHER'), row('b', 'E_AUTH')),
    )
    const skinned = skinOverview(tree)
    expect(classes(skinned)).toContain(SKIN_OVERVIEW.root)
    const nodes = all(skinned)
    const grid = nodes.find((n) => classes(n).includes(SKIN_OVERVIEW.kpiGrid))!
    const kpis = grid.children as VNode[]
    expect(kpis).toHaveLength(3)
    expect(classes(kpis[0]!)).toContain(SKIN_OVERVIEW.kpi)
    expect(kpis[0]!.props['data-tone']).toBeUndefined()
    expect(kpis[2]!.props['data-tone']).toBe('err')
    expect(text(kpis[0]!.children[0]!)).toBe('1,234')
    expect(text(kpis[0]!.children[1]!)).toBe('Connectors')
    const list = nodes.find((n) => classes(n).includes(CLASS.list))!
    const rows = list.children as VNode[]
    expect(rows.map((r) => r.props['data-row'])).toEqual(['b', 'a'])
    expect(rows[0]!.props['data-severity']).toBe('3')
    expect(rows[1]!.props['data-severity']).toBe('1')
    expect(classes(rows[0]!)).toContain(SKIN_OVERVIEW.anomalyRow)
  })

  it('wraps the real Overview view and keeps the three KPI cards', () => {
    const rows: OverviewRow[] = [
      { id: 'a', name: 'A', probe: { ok: false, code: 'E_TIMEOUT' }, grantedTools: ['x'] },
      { id: 'b', name: 'B', probe: { ok: false, code: 'E_AUTH' } },
      { id: 'c', name: 'C', probe: { ok: true }, toolPermissions: { y: 'allow' } },
    ]
    const skinned = skinOverview(Overview({ snapshot: snap(rows) }))
    expect(classes(skinned)).toContain(SKIN_OVERVIEW.root)
    const nodes = all(skinned)
    expect(nodes.filter((n) => classes(n).includes(SKIN_OVERVIEW.kpi))).toHaveLength(3)
    const list = nodes.find((n) => classes(n).includes(CLASS.list))!
    expect((list.children as VNode[]).map((r) => r.props['data-row'])).toEqual(['b', 'a'])
  })

  it('ships KPI card, anomaly row and responsive grid styles with no raw colours', () => {
    const css = overviewSkinCss()
    expect(css).toContain('grid-template-columns:repeat(3,minmax(0,1fr))')
    expect(css).toContain('@container (max-width:959px)')
    expect(css).toContain('@container (max-width:639px)')
    expect(css).toContain('@supports not (container-type:inline-size)')
    expect(css).toContain('font-size:24px;font-weight:600')
    expect(css).toContain('min-height:40px')
    expect(css).toContain("[data-severity='3']")
    expect(css).toContain('border-left-width:3px')
    expect(() => assertNoRawColor(css)).not.toThrow()
    expect(OVERVIEW_SKIN_CSS).toContain('mcr_v2_kpi')
  })

  it('injects CSS once per document with refcounted disposal', () => {
    interface SkinNode { id: string; textContent: string; parentNode: SkinNode | null }
    const head: { children: SkinNode[]; appendChild(c: SkinNode): SkinNode; removeChild(c: SkinNode): void } = {
      children: [],
      appendChild(c) { c.parentNode = head as unknown as SkinNode; this.children.push(c); return c },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null },
    }
    const doc = { head, createElement: () => ({ id: '', textContent: '', parentNode: null as unknown }) }
    const off1 = injectSkinOverviewStyles(doc as unknown as Parameters<typeof injectSkinOverviewStyles>[0])
    const off2 = injectSkinOverviewStyles(doc as unknown as Parameters<typeof injectSkinOverviewStyles>[0])
    expect(head.children.filter((c) => c.id === SKIN_OVERVIEW_STYLE_ID)).toHaveLength(1)
    off1()
    expect(head.children.some((c) => c.id === SKIN_OVERVIEW_STYLE_ID)).toBe(true)
    off2()
    expect(head.children.some((c) => c.id === SKIN_OVERVIEW_STYLE_ID)).toBe(false)
  })
})
