import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  FAILURE_LIMIT,
  Overview,
  countRows,
  isAnomaly,
  recentFailures,
  toolNames,
  type OverviewRow,
} from '../src/client/views/overview.ts'
import { setLang } from '../src/client/i18n.ts'
import type { VNode } from '../src/client/shell.ts'
import type { StatusSnapshot } from '../src/client/store.ts'

beforeEach(() => {
  setLang('en')
})

function snap(overrides: Partial<StatusSnapshot<OverviewRow>> = {}): StatusSnapshot<OverviewRow> {
  return { rows: [], damaged: null, error: null, staleAt: null, loading: false, revision: 0, ...overrides }
}

function row(id: string, overrides: Partial<OverviewRow> = {}): OverviewRow {
  return { id, ...overrides }
}

function walk(node: VNode, out: VNode[] = []): VNode[] {
  out.push(node)
  for (const child of node.children) {
    if (typeof child !== 'string' && child && typeof child === 'object') walk(child as VNode, out)
  }
  return out
}

function textOf(node: VNode): string {
  const first = node.children[0]
  return typeof first === 'string' ? first : ''
}

function texts(node: VNode): string[] {
  const out: string[] = []
  for (const n of walk(node)) {
    if (n.tag === '#text') out.push(textOf(n))
    else for (const child of n.children) if (typeof child === 'string') out.push(child)
  }
  return out
}

/** All text a subtree renders, concatenated (nodes may nest plain strings). */
function nodeText(node: VNode): string {
  return texts(node).join('')
}

function action(node: VNode, name: string): VNode | undefined {
  return walk(node).find((n) => n.props['data-action'] === name)
}

describe('overview counts', () => {
  it('counts connectors and de-duplicates tool names across both host maps', () => {
    const rows = [
      row('a', { grantedTools: ['search', 'fetch'], toolPermissions: { search: 'allow', write: 'review' } }),
      row('b', { grantedTools: ['fetch'] }),
    ]
    expect(toolNames(rows[0] as OverviewRow).sort()).toEqual(['fetch', 'search', 'write'])
    expect(countRows(rows)).toEqual({ connectors: 2, tools: 4, anomalies: 0 })
  })

  it('treats a failed probe and a pending grant as anomalies', () => {
    expect(isAnomaly(row('a', { probe: { ok: false } }))).toBe(true)
    expect(isAnomaly(row('b', { pendingConfirmation: true }))).toBe(true)
    expect(isAnomaly(row('c', { probe: { ok: true } }))).toBe(false)
    expect(isAnomaly(row('d', { probe: null, pendingConfirmation: false }))).toBe(false)
    const counts = countRows([
      row('a', { probe: { ok: false } }),
      row('b', { pendingConfirmation: true }),
      row('c', { probe: { ok: true }, grantedTools: ['t'] }),
    ])
    expect(counts).toEqual({ connectors: 3, tools: 1, anomalies: 2 })
  })
})

describe('recent failures', () => {
  it('lists failed probes in source order and stops at the limit', () => {
    const rows = [
      row('a', { name: 'files', probe: { ok: false, code: 'E_TIMEOUT', message: 'timed out' } }),
      row('b', { probe: { ok: true } }),
      row('c', { probe: { ok: false, code: 'E_NO_CMD' } }),
      row('d', { probe: { ok: false } }),
      row('e', { probe: { ok: false } }),
    ]
    const failures = recentFailures(rows)
    expect(failures).toHaveLength(FAILURE_LIMIT)
    expect(failures.map((f) => f.id)).toEqual(['a', 'c', 'd'])
    expect(failures[0]).toEqual({ id: 'a', label: 'files', code: 'E_TIMEOUT', message: 'timed out' })
    // No message from the host: the code stands in, then the generic fallback.
    expect(failures[1]?.message).toBe('E_NO_CMD')
    expect(failures[2]?.message).toBe('probe failed')
  })

  it('falls back to the row id when the connector has no name', () => {
    const failures = recentFailures([row('uuid-1', { probe: { ok: false, message: 'nope' } })])
    expect(failures[0]?.label).toBe('uuid-1')
  })
})

describe('overview view', () => {
  it('shows the empty state with an import action when the registry has no rows', () => {
    const onImport = vi.fn()
    const node = Overview({ snapshot: snap(), onImport })
    expect(node.props['data-view']).toBe('overview')
    const empty = walk(node).find((n) => n.props['data-state'] === 'empty')
    expect(empty).toBeDefined()
    const button = action(node, 'Import connector')
    ;(button?.props['onClick'] as () => void)()
    expect(onImport).toHaveBeenCalledTimes(1)
  })

  it('renders counts from the store snapshot, including the anomaly tone', () => {
    const node = Overview({
      snapshot: snap({
        rows: [
          row('a', { grantedTools: ['search'], probe: { ok: false, code: 'E_TIMEOUT', message: 'timed out' } }),
          row('b', { grantedTools: ['fetch'] }),
        ],
      }),
    })
    const stats = walk(node).filter((n) => typeof n.props['data-stat'] === 'string')
    expect(stats.map((n) => n.props['data-stat'])).toEqual(['Connectors', 'Tools', 'Anomalies'])
    expect(stats.map(nodeText)).toEqual(['2Connectors', '2Tools', '1Anomalies'])
    expect(stats[2]?.props['data-tone']).toBe('err')
    expect(stats[0]?.props['data-tone']).toBeUndefined()
    const failureRows = walk(node).filter((n) => typeof n.props['data-row'] === 'string')
    expect(failureRows).toHaveLength(1)
    expect(texts(node)).toContain('Recent failures')
  })

  it('says so when nothing is failing, and wires the three quick actions', async () => {
    const onProbeAll = vi.fn()
    const onRefresh = vi.fn()
    const node = Overview({ snapshot: snap({ rows: [row('a', { probe: { ok: true } })] }), onProbeAll, onRefresh })
    expect(walk(node).some((n) => n.props['data-state'] === 'no-failures')).toBe(true)
    const probe = action(node, 'Probe all')
    expect(probe?.props['disabled']).toBe(false)
    ;(probe?.props['onClick'] as () => void)()
    expect(onProbeAll).toHaveBeenCalledTimes(1)
    const refresh = action(node, 'Refresh')
    ;(refresh?.props['onClick'] as () => void)()
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it('disables probe-all while a sweep is in flight', () => {
    const node = Overview({ snapshot: snap({ rows: [row('a')] }), onProbeAll: () => {}, probing: true })
    expect(action(node, 'Probe all')?.props['disabled']).toBe(true)
  })

  it('keeps the last good rows and flags a stale snapshot after a failed refresh', () => {
    const node = Overview({
      snapshot: snap({ rows: [row('a')], staleAt: 1_700_000_000_000, damaged: 'registry.json', error: null }),
    })
    const stale = walk(node).find((n) => n.props['data-state'] === 'stale')
    const damaged = walk(node).find((n) => n.props['data-state'] === 'damaged')
    expect(stale).toBeDefined()
    expect(damaged).toBeDefined()
    // The rows are still rendered behind the notices.
    expect(walk(node).some((n) => typeof n.props['data-stat'] === 'string')).toBe(true)
  })

  it('shows loading on the first paint and the error state only when nothing is cached', () => {
    const loading = Overview({ snapshot: snap({ loading: true }) })
    expect(walk(loading).some((n) => n.props['data-state'] === 'loading')).toBe(true)

    const onRefresh = vi.fn()
    const failed = Overview({ snapshot: snap({ error: 'HTTP 500' }), onRefresh })
    const error = walk(failed).find((n) => n.props['data-state'] === 'error')
    expect(error).toBeDefined()
    expect(texts(failed).join(' ')).toContain('HTTP 500')

    // A cached snapshot plus an error keeps the data, not the error page.
    const cached = Overview({ snapshot: snap({ rows: [row('a')], error: 'HTTP 500' }) })
    expect(walk(cached).some((n) => n.props['data-state'] === 'error')).toBe(false)
  })
})
