import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  Connectors,
  SORT_KEYS,
  STATUS_FILTERS,
  filterRows,
  rowLabel,
  rowState,
  rowTone,
  toolNames,
  type ConnectorRow,
} from '../src/client/views/connectors.ts'
import { setLang } from '../src/client/i18n.ts'
import type { VNode } from '../src/client/shell.ts'
import type { StatusSnapshot } from '../src/client/store.ts'

beforeEach(() => {
  setLang('en')
})

function snap(overrides: Partial<StatusSnapshot<ConnectorRow>> = {}): StatusSnapshot<ConnectorRow> {
  return { rows: [], damaged: null, error: null, staleAt: null, loading: false, revision: 0, ...overrides }
}

function row(id: string, overrides: Partial<ConnectorRow> = {}): ConnectorRow {
  return { id, ...overrides }
}

function walk(node: VNode, out: VNode[] = []): VNode[] {
  out.push(node)
  for (const child of node.children) {
    if (typeof child !== 'string' && child && typeof child === 'object') walk(child as VNode, out)
  }
  return out
}

function props(node: VNode): Record<string, unknown> {
  return node.props as Record<string, unknown>
}

/** Invoke one handler prop, ignoring a host that did not supply it. */
function call(node: VNode, key: string, ...args: unknown[]): void {
  const fn = props(node)[key]
  if (typeof fn === 'function') (fn as (...passed: unknown[]) => void)(...args)
}

function findAll(root: VNode, match: (node: VNode) => boolean): VNode[] {
  return walk(root).filter(match)
}
function byAction(root: VNode, action: string): VNode | undefined {
  return findAll(root, (node) => props(node)['data-action'] === action)[0]
}
function texts(root: VNode): string[] {
  const out: string[] = []
  for (const node of walk(root)) {
    if (node.tag === '#text') out.push(String(node.children[0]))
    else for (const child of node.children) if (typeof child === 'string') out.push(child)
  }
  return out
}

describe('rowState / rowTone', () => {
  const table: Array<[string, ConnectorRow, string, string]> = [
    ['successful probe', row('a', { probe: { ok: true } }), 'alive', 'ok'],
    ['failed probe', row('a', { probe: { ok: false, code: 'E_NO_CMD' } }), 'down', 'err'],
    ['no probe yet', row('a', { probe: null }), 'unprobed', 'idle'],
    ['probe field absent', row('a'), 'unprobed', 'idle'],
  ]
  for (const [name, input, state, tone] of table) {
    it(`reads a ${name} row as ${state}`, () => {
      expect(rowState(input)).toBe(state)
      expect(rowTone(input)).toBe(tone)
    })
  }

  it('labels a row by name and falls back to the id', () => {
    expect(rowLabel(row('a', { name: 'Files' }))).toBe('Files')
    expect(rowLabel(row('a', { name: '' }))).toBe('a')
    expect(rowLabel(row('a'))).toBe('a')
  })

  it('unions the granted tools with the permission map', () => {
    const names = toolNames(row('a', { grantedTools: ['read', 'list'], toolPermissions: { read: 'allow', write: 'review' } }))
    expect(names).toEqual(['read', 'list', 'write'])
  })
})

describe('filterRows', () => {
  const rows: ConnectorRow[] = [
    row('zeta', { name: 'Zeta', probe: { ok: true }, grantedTools: ['fs.read'] }),
    row('alpha', { name: 'Alpha', probe: { ok: false, code: 'E_DOWN' }, target: 'https://alpha.example' }),
    row('mid', { name: 'Middle', probe: null }),
  ]

  const cases: Array<[string, Parameters<typeof filterRows>[1], string[]]> = [
    ['no options keeps source order', {}, ['zeta', 'alpha', 'mid']],
    ['status alive', { status: 'alive' }, ['zeta']],
    ['status down', { status: 'down' }, ['alpha']],
    ['status unprobed', { status: 'unprobed' }, ['mid']],
    ['status all keeps everything', { status: 'all' }, ['zeta', 'alpha', 'mid']],
    ['query on the label', { query: 'alp' }, ['alpha']],
    ['query on the id', { query: 'mid' }, ['mid']],
    ['query on the target', { query: 'alpha.example' }, ['alpha']],
    ['query on a tool name', { query: 'fs.read' }, ['zeta']],
    ['query is case-insensitive and trimmed', { query: '  ZETA ' }, ['zeta']],
    ['empty query matches everything', { query: '' }, ['zeta', 'alpha', 'mid']],
    ['query and status compose', { query: 'a', status: 'down' }, ['alpha']],
    ['sort by name', { sort: 'name' }, ['alpha', 'mid', 'zeta']],
    ['sort by state puts failures first', { sort: 'state' }, ['alpha', 'mid', 'zeta']],
    ['sort by state then name', { sort: 'state', query: '' }, ['alpha', 'mid', 'zeta']],
  ]
  for (const [name, options, expected] of cases) {
    it(name, () => {
      expect(filterRows(rows, options).map((entry) => entry.id)).toEqual(expected)
    })
  }

  it('breaks a label tie by id so the order is stable', () => {
    const tied = [row('b', { name: 'Same' }), row('a', { name: 'Same' })]
    expect(filterRows(tied, { sort: 'name' }).map((entry) => entry.id)).toEqual(['a', 'b'])
  })

  it('never mutates the input array', () => {
    const input = [row('zeta', { name: 'Zeta' }), row('alpha', { name: 'Alpha' })]
    const before = input.map((entry) => entry.id)
    filterRows(input, { sort: 'name' })
    expect(input.map((entry) => entry.id)).toEqual(before)
  })

  it('exposes the filter and sort vocabularies the toolbar renders', () => {
    expect(STATUS_FILTERS).toEqual(['all', 'alive', 'down', 'unprobed'])
    expect(SORT_KEYS).toEqual(['none', 'name', 'state'])
  })
})

describe('Connectors view', () => {
  it('offers the import hint instead of a bare list when nothing is registered', () => {
    const node = Connectors({ snapshot: snap() })
    const all = texts(node)
    expect(props(node)['data-view']).toBe('connectors')
    expect(all.join(' ')).toContain('No connectors yet')
    expect(byAction(node, 'search')).toBeUndefined()
  })

  it('renders one row per connector with its state badge and tone', () => {
    const node = Connectors({ snapshot: snap({ rows: [
      row('a', { name: 'Files', probe: { ok: true }, enabled: true }),
      row('b', { name: 'Broken', probe: { ok: false }, enabled: false, pendingConfirmation: true }),
    ] }) })
    const rows = findAll(node, (entry) => typeof props(entry)['data-row'] === 'string')
    expect(rows.map((entry) => props(entry)['data-row'])).toEqual(['a', 'b'])
    expect(props(rows[0]!)['data-state']).toBe('alive')
    expect(props(rows[1]!)['data-state']).toBe('down')
    const badges = findAll(rows[1]!, (entry) => typeof props(entry)['data-badge'] === 'string')
    expect(badges.map((entry) => props(entry)['data-badge'])).toEqual(['state', 'unconfirmed', 'disabled'])
    expect(props(badges[1]!)['data-tone']).toBe('warn')
  })

  it('reports the filtered and total counts in the toolbar', () => {
    const node = Connectors({ snapshot: snap({ rows: [row('a', { probe: { ok: true } }), row('b')] }), status: 'alive' })
    const count = findAll(node, (entry) => props(entry)['data-cell'] === 'count')[0]!
    expect(texts(count).join('')).toBe('1/2')
  })

  it('routes search typing to onQuery', () => {
    const onQuery = vi.fn()
    const node = Connectors({ snapshot: snap({ rows: [row('a')] }), onQuery })
    const input = byAction(node, 'search')!
    call(input, 'onInput', { target: { value: 'fi' } })
    expect(onQuery).toHaveBeenCalledWith('fi')
  })

  it('dispatches the status and sort filters it renders', () => {
    const onStatus = vi.fn()
    const onSort = vi.fn()
    const node = Connectors({ snapshot: snap({ rows: [row('a')] }), onStatus, onSort })
    call(byAction(node, 'filter-down')!, 'onClick')
    call(byAction(node, 'sort-name')!, 'onClick')
    expect(onStatus).toHaveBeenCalledWith('down')
    expect(onSort).toHaveBeenCalledWith('name')
    expect(props(byAction(node, 'filter-all')!)['aria-pressed']).toBe('true')
  })

  it('offers a clear-filters action when the filters hide every row', () => {
    const onClearFilters = vi.fn()
    const node = Connectors({ snapshot: snap({ rows: [row('a', { name: 'Alpha', probe: { ok: true } })] }), query: 'nope', onClearFilters })
    expect(texts(node).join(' ')).toContain('No connector matches')
    call(byAction(node, 'clear-filters')!, 'onClick')
    expect(onClearFilters).toHaveBeenCalledTimes(1)
  })

  it('probes one row and locks the button while that probe is in flight', () => {
    const onProbe = vi.fn()
    const idle = Connectors({ snapshot: snap({ rows: [row('a')] }), onProbe })
    const idleButton = byAction(idle, 'probe')!
    expect(props(idleButton).disabled).toBeUndefined()
    call(idleButton, 'onClick')
    expect(onProbe).toHaveBeenCalledWith('a')
    const busy = Connectors({ snapshot: snap({ rows: [row('a')] }), onProbe, probing: ['a'] })
    expect(props(byAction(busy, 'probe')!).disabled).toBe(true)
  })

  it('toggles a row to the opposite of its current enabled flag', () => {
    const onToggle = vi.fn()
    const node = Connectors({ snapshot: snap({ rows: [row('a', { enabled: false })] }), onToggle })
    call(byAction(node, 'toggle')!, 'onClick')
    expect(onToggle).toHaveBeenCalledWith('a', true)
  })

  it('expands a row into its tool list, permissions included', () => {
    const onToggleExpand = vi.fn()
    const rows = [row('a', { name: 'Files', grantedTools: ['read'], toolPermissions: { write: 'review' } })]
    const collapsed = Connectors({ snapshot: snap({ rows }), onToggleExpand })
    expect(findAll(collapsed, (entry) => typeof props(entry)['data-detail'] === 'string')).toHaveLength(0)
    call(byAction(collapsed, 'expand')!, 'onClick')
    expect(onToggleExpand).toHaveBeenCalledWith('a')
    const expanded = Connectors({ snapshot: snap({ rows }), expanded: ['a'] })
    const detail = findAll(expanded, (entry) => typeof props(entry)['data-detail'] === 'string')[0]!
    expect(props(detail)['data-tools']).toBe('2')
    const chips = findAll(detail, (entry) => typeof props(entry)['data-tool'] === 'string')
    expect(chips.map((entry) => props(entry)['data-tool'])).toEqual(['read', 'write'])
  })

  it('says so when an expanded row grants nothing', () => {
    const node = Connectors({ snapshot: snap({ rows: [row('a')] }), expanded: ['a'] })
    const detail = findAll(node, (entry) => typeof props(entry)['data-detail'] === 'string')[0]!
    expect(texts(detail).join(' ')).toContain('no tool grants')
  })

  it('arms removal on the first click and never removes before it is armed', () => {
    const onArmRemove = vi.fn()
    const onRemove = vi.fn()
    const node = Connectors({ snapshot: snap({ rows: [row('a', { name: 'Files' })] }), onArmRemove, onRemove })
    call(byAction(node, 'remove')!, 'onClick')
    expect(onArmRemove).toHaveBeenCalledWith('a')
    expect(onRemove).not.toHaveBeenCalled()
  })

  it('dispatches the removal only on the second click of the armed row', () => {
    const onArmRemove = vi.fn()
    const onRemove = vi.fn()
    const node = Connectors({ snapshot: snap({ rows: [row('a', { name: 'Files' })] }), pendingRemove: 'a', onArmRemove, onRemove })
    const button = byAction(node, 'remove-confirmed')!
    expect(texts(button).join('')).toBe('Confirm remove')
    call(button, 'onClick')
    expect(onRemove).toHaveBeenCalledWith('a')
    expect(onArmRemove).not.toHaveBeenCalled()
    const hint = findAll(node, (entry) => props(entry)['data-cell'] === 'remove-hint')
    expect(texts(hint[0]!).join(' ')).toContain('Confirm remove')
  })

  it('keeps removal disabled when the host supplies no arming channel', () => {
    const onRemove = vi.fn()
    const node = Connectors({ snapshot: snap({ rows: [row('a')] }), onRemove })
    expect(props(byAction(node, 'remove')!).disabled).toBe(true)
  })

  it('leaves the list in place while cached rows survive an error', () => {
    const node = Connectors({ snapshot: snap({ rows: [row('a', { name: 'Files' })], error: 'boom', staleAt: 7, damaged: 'shape' }) })
    expect(texts(node).join(' ')).toContain('Files')
    expect(texts(node).join(' ')).toContain('previous good snapshot')
  })
})
