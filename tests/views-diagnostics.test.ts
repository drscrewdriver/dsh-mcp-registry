import { beforeEach, describe, expect, it } from 'vitest'
import {
  Diagnostics,
  PHASE_FILTERS,
  ageLabel,
  checkedAtOf,
  codeOf,
  countPhases,
  filterDiagnostics,
  lastSuccessOf,
  phaseOf,
  phaseTone,
  rowLabel,
  sortDiagnostics,
  stageStates,
  stageTone,
  suggestionOf,
  type DiagnosticsRow,
} from '../src/client/views/diagnostics.ts'
import { setLang, t } from '../src/client/i18n.ts'
import type { VNode } from '../src/client/shell.ts'
import type { StatusSnapshot } from '../src/client/store.ts'

beforeEach(() => {
  setLang('en')
})

const NOW = 1_700_000_000_000

function snap(overrides: Partial<StatusSnapshot<DiagnosticsRow>> = {}): StatusSnapshot<DiagnosticsRow> {
  return { rows: [], damaged: null, error: null, staleAt: null, loading: false, revision: 0, ...overrides }
}

function row(id: string, overrides: Partial<DiagnosticsRow> = {}): DiagnosticsRow {
  return { id, ...overrides }
}

function walk(node: VNode, out: VNode[] = []): VNode[] {
  out.push(node)
  for (const child of node.children) {
    if (typeof child !== 'string' && child && typeof child === 'object') walk(child as VNode, out)
  }
  return out
}

function text(node: VNode): string {
  const parts: string[] = []
  const visit = (n: VNode | string): void => {
    if (typeof n === 'string') { parts.push(n); return }
    if (n.tag === '#text') { parts.push(String(n.children[0] ?? '')); return }
    for (const child of n.children) visit(child as VNode | string)
  }
  visit(node)
  return parts.join(' ')
}

function props(node: VNode): Record<string, unknown> {
  return node.props as Record<string, unknown>
}

function byAttr(node: VNode, attr: string, value?: unknown): VNode[] {
  return walk(node).filter((n) => value === undefined ? props(n)[attr] !== undefined : props(n)[attr] === value)
}

const READY: DiagnosticsRow = row('a', {
  name: 'Files',
  probe: { phase: 'ready', code: null, suggestion: 'No action needed.', lastSuccessAt: NOW - 5_000, checkedAt: NOW - 5_000 },
})
const DOWN: DiagnosticsRow = row('b', {
  name: 'Search',
  probe: { phase: 'down', code: 'timeout', suggestion: 'The handshake did not answer in time.', lastSuccessAt: NOW - 3_600_000, checkedAt: NOW - 60_000 },
})
const UNPROBED: DiagnosticsRow = row('c', {
  name: 'Vault',
  probe: { phase: 'unknown', code: 'E_UNPROBED', suggestion: 'Nothing has probed this connector yet.', lastSuccessAt: null, checkedAt: null },
})

describe('diagnostics view — fail-closed projection', () => {
  it('only an explicit ready phase reads ready', () => {
    expect(phaseOf(READY)).toBe('ready')
    expect(phaseOf(DOWN)).toBe('down')
    expect(phaseOf(UNPROBED)).toBe('unknown')
  })

  it('a missing or malformed detail never reads ready', () => {
    expect(phaseOf(row('x'))).toBe('unknown')
    expect(phaseOf(row('x', { probe: null }))).toBe('unknown')
    expect(phaseOf(row('x', { probe: { phase: 'yes' } }))).toBe('unknown')
    expect(phaseOf(row('x', { probe: { phase: 42 } }))).toBe('unknown')
  })

  it('a ready phase that still carries a failure code is a contradiction, not a green row', () => {
    expect(phaseOf(row('x', { probe: { phase: 'ready', code: 'timeout' } }))).toBe('unknown')
  })

  it('tones never paint a doubt green', () => {
    expect(phaseTone('ready')).toBe('ok')
    expect(phaseTone('down')).toBe('err')
    expect(phaseTone('unknown')).toBe('warn')
    expect(stageTone('done')).toBe('ok')
    expect(stageTone('failed')).toBe('err')
    expect(stageTone('unknown')).toBe('warn')
    expect(stageTone('pending')).toBe('idle')
  })

  it('the timeline marks every stage done only for a completed handshake', () => {
    expect(stageStates(READY)).toEqual([
      { key: 'probe', state: 'done' },
      { key: 'handshake', state: 'done' },
      { key: 'ready', state: 'done' },
    ])
    expect(stageStates(DOWN)).toEqual([
      { key: 'probe', state: 'done' },
      { key: 'handshake', state: 'failed' },
      { key: 'ready', state: 'pending' },
    ])
  })

  it('an unprobed connector stays pending, and a missing detail stays unknown', () => {
    expect(stageStates(UNPROBED)).toEqual([
      { key: 'probe', state: 'pending' },
      { key: 'handshake', state: 'unknown' },
      { key: 'ready', state: 'unknown' },
    ])
    expect(stageStates(row('x')).map((step) => step.state)).toEqual(['pending', 'unknown', 'unknown'])
  })

  it('an unexplained failure code keeps the probe stage unknown rather than done', () => {
    const odd = row('x', { probe: { phase: 'unknown', code: 'weird-code', checkedAt: NOW } })
    expect(stageStates(odd)[0]).toEqual({ key: 'probe', state: 'unknown' })
  })
})

describe('diagnostics view — values', () => {
  it('reads the code, the suggestion and the two stamps', () => {
    expect(codeOf(DOWN)).toBe('timeout')
    expect(codeOf(READY)).toBeNull()
    expect(codeOf(row('x'))).toBeNull()
    expect(suggestionOf(DOWN)).toBe('The handshake did not answer in time.')
    expect(suggestionOf(row('x'))).toBe(t('diagNoSuggestion'))
    expect(lastSuccessOf(DOWN)).toBe(NOW - 3_600_000)
    expect(lastSuccessOf(UNPROBED)).toBeNull()
    expect(checkedAtOf(DOWN)).toBe(NOW - 60_000)
    expect(checkedAtOf(row('x'))).toBeNull()
  })

  it('formats ages in the loosest useful unit and says never when there is no stamp', () => {
    expect(ageLabel(null, NOW)).toBe(t('diagNever'))
    expect(ageLabel(undefined, NOW)).toBe(t('diagNever'))
    expect(ageLabel(Number.NaN, NOW)).toBe(t('diagNever'))
    expect(ageLabel(NOW - 5_000, NOW)).toBe(t('diagJustNow'))
    expect(ageLabel(NOW - 5 * 60_000, NOW)).toBe(t('diagAgeMinutes', { n: 5 }))
    expect(ageLabel(NOW - 2 * 3_600_000, NOW)).toBe(t('diagAgeHours', { n: 2 }))
    expect(ageLabel(NOW - 3 * 86_400_000, NOW)).toBe(t('diagAgeDays', { n: 3 }))
  })

  it('falls back to the id so a row is never nameless', () => {
    expect(rowLabel(READY)).toBe('Files')
    expect(rowLabel(row('only-id'))).toBe('only-id')
  })

  it('sorts the rows a human must look at first, stably', () => {
    const rows = [READY, UNPROBED, DOWN, row('d', { probe: { phase: 'down', code: 'bad-json' } })]
    expect(sortDiagnostics(rows).map((r) => r.id)).toEqual(['b', 'd', 'c', 'a'])
  })

  it('filters by phase without mutating the input', () => {
    const rows = [READY, DOWN, UNPROBED]
    expect(filterDiagnostics(rows).map((r) => r.id)).toEqual(['a', 'b', 'c'])
    expect(filterDiagnostics(rows, 'all')).not.toBe(rows)
    expect(filterDiagnostics(rows, 'down').map((r) => r.id)).toEqual(['b'])
    expect(filterDiagnostics(rows, 'ready').map((r) => r.id)).toEqual(['a'])
    expect(filterDiagnostics(rows, 'unknown').map((r) => r.id)).toEqual(['c'])
    expect(rows.length).toBe(3)
  })

  it('counts every phase for the chips', () => {
    expect(countPhases([READY, DOWN, UNPROBED, row('x')])).toEqual({ ready: 1, down: 1, unknown: 2, total: 4 })
  })
})

describe('diagnostics view — rendering', () => {
  it('a damaged registry renders as an error, not as rows', () => {
    const node = Diagnostics({ snapshot: snap({ damaged: 'bad json', rows: [READY] }) })
    expect(text(node)).toContain('bad json')
    expect(byAttr(node, 'data-phase')).toHaveLength(0)
  })

  it('an empty registry explains what to do first', () => {
    const node = Diagnostics({ snapshot: snap() })
    expect(text(node)).toContain(t('diagEmpty'))
    expect(text(node)).toContain(t('diagEmptyHint'))
  })

  it('a transport error with no rows renders as an error', () => {
    const node = Diagnostics({ snapshot: snap({ error: 'boom' }) })
    expect(text(node)).toContain('boom')
  })

  it('renders the verdict, the code, the next action and the three stages', () => {
    const node = Diagnostics({ snapshot: snap({ rows: [DOWN] }), now: NOW })
    const root = byAttr(node, 'data-id', 'b')[0]!
    expect(props(root)['data-phase']).toBe('down')
    expect(props(root)['data-tone']).toBe('err')
    expect(text(root)).toContain('timeout')
    expect(text(root)).toContain('The handshake did not answer in time.')
    const stages = byAttr(root, 'data-stage')
    expect(stages.map((n) => props(n)['data-stage-state'])).toEqual(['done', 'failed', 'pending'])
    expect(props(stages[1]!)['data-tone']).toBe('err')
    expect(text(root)).toContain(t('diagLastSuccess', { age: t('diagAgeHours', { n: 1 }) }))
  })

  it('a row with no detail shows unknown and is never green', () => {
    const node = Diagnostics({ snapshot: snap({ rows: [{ id: 'z' }] }), now: NOW })
    const root = byAttr(node, 'data-id', 'z')[0]!
    expect(props(root)['data-phase']).toBe('unknown')
    expect(props(root)['data-tone']).toBe('warn')
    expect(byAttr(root, 'data-stage-state', 'done')).toHaveLength(0)
    expect(text(root)).toContain(t('diagPhaseUnknown'))
  })

  it('the re-probe button reports the row id, and probe-all reports once', () => {
    const probed: string[] = []
    let all = 0
    const node = Diagnostics({
      snapshot: snap({ rows: [READY, DOWN] }),
      now: NOW,
      onProbe: (id) => probed.push(id),
      onProbeAll: () => { all += 1 },
    })
    const buttons = byAttr(node, 'data-action', 'probe')
    expect(buttons).toHaveLength(2)
    for (const button of buttons) (props(button).onClick as () => void)()
    expect(probed).toEqual(['b', 'a'])
    const probeAll = byAttr(node, 'data-action', 'probe-all')[0]!
    ;(props(probeAll).onClick as () => void)()
    expect(all).toBe(1)
  })

  it('the phase chips carry counts, show the active one and dispatch the filter', () => {
    const picked: string[] = []
    const node = Diagnostics({
      snapshot: snap({ rows: [READY, DOWN, UNPROBED] }),
      phase: 'down',
      now: NOW,
      onPhase: (phase) => picked.push(phase),
    })
    const chips = byAttr(node, 'data-filter')
    expect(chips).toHaveLength(PHASE_FILTERS.length)
    expect(text(chips[0]!)).toContain('3')
    expect(text(node)).toContain('down 1')
    const active = chips.filter((chip) => props(chip)['aria-pressed'] === 'true')
    expect(active).toHaveLength(1)
    expect(props(active[0]!)['data-filter']).toBe('down')
    ;(props(chips[0]!).onClick as () => void)()
    expect(picked).toEqual(['all'])
  })

  it('the active phase filter narrows the rendered rows', () => {
    const node = Diagnostics({ snapshot: snap({ rows: [READY, DOWN, UNPROBED] }), phase: 'down', now: NOW })
    expect(byAttr(node, 'data-id').map((n) => props(n)['data-id'])).toEqual(['b'])
    const none = Diagnostics({ snapshot: snap({ rows: [READY] }), phase: 'down', now: NOW })
    expect(text(none)).toContain(t('diagNoMatch'))
  })
})
