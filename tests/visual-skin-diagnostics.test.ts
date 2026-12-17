import { describe, expect, it } from 'vitest'
import {
  DIAGNOSTICS_SKIN_CSS, FAILURE_ADVICE, FAILURE_CODES, SKIN_DIAGNOSTICS, SKIN_DIAGNOSTICS_STYLE_ID,
  STAGE_ORDER, diagnosticsSkinCss, injectSkinDiagnosticsStyles, orderedStages, skinDiagnostics,
  stageIndex, stageToneClass, suggestionForCode,
} from '../src/client/visual/skin-diagnostics.ts'
import { Diagnostics, type DiagnosticsRow } from '../src/client/views/diagnostics.ts'
import type { VNode } from '../src/client/shell.ts'
import type { StatusSnapshot } from '../src/client/store.ts'
import { assertNoRawColor } from '../src/client/visual/tokens.ts'

function all(node: VNode, out: VNode[] = []): VNode[] {
  out.push(node)
  for (const child of node.children) if (typeof child !== 'string') all(child, out)
  return out
}
function classes(node: VNode): string[] { return String(node.props.class ?? '').split(/\s+/).filter(Boolean) }
function snap(rows: DiagnosticsRow[]): StatusSnapshot<DiagnosticsRow> {
  return { rows, damaged: null, error: null, staleAt: null, loading: false, revision: 1 }
}

describe('visual diagnostics skin', () => {
  it('orders stages probe -> handshake -> ready with unknown keys last', () => {
    expect(STAGE_ORDER).toEqual(['probe', 'handshake', 'ready'])
    expect(stageIndex('probe')).toBe(0)
    expect(stageIndex('handshake')).toBe(1)
    expect(stageIndex('ready')).toBe(2)
    expect(stageIndex('other')).toBe(3)
    const ordered = orderedStages([
      { key: 'ready' }, { key: 'other' }, { key: 'probe' }, { key: 'handshake' },
    ])
    expect(ordered.map((s) => s.key)).toEqual(['probe', 'handshake', 'ready', 'other'])
    const stable = orderedStages([{ key: 'ready', id: 1 }, { key: 'ready', id: 2 }])
    expect(stable.map((s) => s.id)).toEqual([1, 2])
  })

  it('covers every failure code with advice and handles http-status codes', () => {
    for (const code of FAILURE_CODES) {
      expect(typeof FAILURE_ADVICE[code]).toBe('string')
      expect(FAILURE_ADVICE[code]!.length).toBeGreaterThan(4)
      expect(suggestionForCode(code)).toBe(FAILURE_ADVICE[code])
    }
    expect(suggestionForCode('http-404')).toContain('404')
    expect(suggestionForCode('E_NOT_IN_TABLE').length).toBeGreaterThan(4)
    expect(suggestionForCode('').length).toBeGreaterThan(4)
  })

  it('maps stage states to tone classes', () => {
    expect(stageToneClass('done')).toContain('mcr_v2_diag_stage_ok')
    expect(stageToneClass('failed')).toContain('mcr_v2_diag_stage_err')
    expect(stageToneClass('pending')).toContain('mcr_v2_diag_stage_idle')
    expect(stageToneClass('unknown')).toContain('mcr_v2_diag_stage_warn')
  })

  it('wraps Diagnostics cards and timeline stages with stable order and tone classes', () => {
    const rows: DiagnosticsRow[] = [
      { id: 'a', name: 'A', probe: { phase: 'down', code: 'E_HTTP', suggestion: 'check', checkedAt: 1, lastSuccessAt: null } } as unknown as DiagnosticsRow,
      { id: 'b', name: 'B', probe: { phase: 'ready', code: null, suggestion: 'ok', checkedAt: 2, lastSuccessAt: 2 } } as unknown as DiagnosticsRow,
    ]
    const skinned = skinDiagnostics(Diagnostics({ snapshot: snap(rows), now: 10 }))
    expect(classes(skinned)).toContain(SKIN_DIAGNOSTICS.root)
    const nodes = all(skinned)
    const cards = nodes.filter((n) => classes(n).includes(SKIN_DIAGNOSTICS.card))
    expect(cards).toHaveLength(2)
    const stages = nodes.filter((n) => n.props['data-stage'] !== undefined)
    expect(stages.map((s) => s.props['data-stage'])).toEqual(['probe', 'handshake', 'ready', 'probe', 'handshake', 'ready'])
    expect(classes(stages[0]!)).toContain('mcr_v2_diag_stage_ok')
    expect(classes(stages[1]!)).toContain('mcr_v2_diag_stage_err')
    expect(stages.some((s) => classes(s).includes(SKIN_DIAGNOSTICS.stage))).toBe(true)
  })

  it('styles card padding, stage pills and tone colours without raw colours', () => {
    const css = diagnosticsSkinCss()
    expect(css).toContain('min-height:24px')
    expect(css).toContain('border-radius:' + '999px')
    expect(css).toContain('.mcr_v2_diag_stage_ok')
    expect(css).toContain('.mcr_v2_diag_stage_err')
    expect(css).toContain('.mcr_v2_diag_stage_warn')
    expect(css).toContain('.mcr_v2_diag_stage_idle')
    expect(css).toContain('@media (max-width:639px)')
    expect(css).toContain('@media (prefers-reduced-motion:reduce)')
    expect(() => assertNoRawColor(css)).not.toThrow()
    expect(DIAGNOSTICS_SKIN_CSS).toContain('mcr_v2_diag_card')
  })

  it('injects CSS once per document with refcounted disposal', () => {
    interface SkinNode { id: string; textContent: string; parentNode: SkinNode | null }
    const head: { children: SkinNode[]; appendChild(c: SkinNode): SkinNode; removeChild(c: SkinNode): void } = {
      children: [],
      appendChild(c) { c.parentNode = head as unknown as SkinNode; this.children.push(c); return c },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null },
    }
    const doc = { head, createElement: () => ({ id: '', textContent: '', parentNode: null as unknown }) }
    const off1 = injectSkinDiagnosticsStyles(doc as unknown as Parameters<typeof injectSkinDiagnosticsStyles>[0])
    const off2 = injectSkinDiagnosticsStyles(doc as unknown as Parameters<typeof injectSkinDiagnosticsStyles>[0])
    expect(head.children.filter((c) => c.id === SKIN_DIAGNOSTICS_STYLE_ID)).toHaveLength(1)
    off1()
    expect(head.children.some((c) => c.id === SKIN_DIAGNOSTICS_STYLE_ID)).toBe(true)
    off2()
    expect(head.children.some((c) => c.id === SKIN_DIAGNOSTICS_STYLE_ID)).toBe(false)
  })
})
