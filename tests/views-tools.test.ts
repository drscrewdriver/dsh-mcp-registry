import { beforeEach, describe, expect, it } from 'vitest'
import {
  TOOL_STATUSES,
  Tools,
  cachedLabel,
  connectorIds,
  filterToolRows,
  rowLabel,
  rowStatus,
  rowTone,
  schemaFields,
  type ToolRow,
} from '../src/client/views/tools.ts'
import { setLang, t } from '../src/client/i18n.ts'
import type { VNode } from '../src/client/shell.ts'
import type { StatusSnapshot } from '../src/client/store.ts'

beforeEach(() => {
  setLang('en')
})

const NOW = 1_700_000_000_000

function snap(overrides: Partial<StatusSnapshot<ToolRow>> = {}): StatusSnapshot<ToolRow> {
  return { rows: [], damaged: null, error: null, staleAt: null, loading: false, revision: 0, ...overrides }
}

function row(id: string, overrides: Partial<ToolRow> = {}): ToolRow {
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

function byAttr(node: VNode, attr: string): VNode[] {
  return walk(node).filter((n) => props(n)[attr] !== undefined)
}

const ROWS: ToolRow[] = [
  row('a:Files.Read', { connectorId: 'a', tool: 'Files.Read', status: 'allow', source: 'tools/list', cachedAt: NOW - 5_000 }),
  row('a:files.write', { connectorId: 'a', tool: 'files.write', status: 'review', cachedAt: NOW - 90_000 }),
  row('b:search', { connectorId: 'b', tool: 'search', cachedAt: null }),
]

describe('tools view — pure helpers', () => {
  it('an empty filter keeps every row and never mutates the input', () => {
    const before = ROWS.map((r) => r.id)
    expect(filterToolRows(ROWS).map((r) => r.id)).toEqual(before)
    expect(filterToolRows(ROWS, { query: '   ' }).length).toBe(3)
    expect(ROWS.map((r) => r.id)).toEqual(before)
    expect(filterToolRows([]).length).toBe(0)
  })

  it('the query is a case-insensitive substring over tool, connector and source', () => {
    expect(filterToolRows(ROWS, { query: 'FILES' }).map((r) => r.id)).toEqual(['a:Files.Read', 'a:files.write'])
    expect(filterToolRows(ROWS, { query: 'SEARCH' }).map((r) => r.id)).toEqual(['b:search'])
    expect(filterToolRows(ROWS, { query: 'search' }).map((r) => r.id)).toEqual(['b:search'])
    expect(filterToolRows(ROWS, { query: 'nothing' })).toEqual([])
  })

  it('connector and status filters compose', () => {
    expect(filterToolRows(ROWS, { connector: 'a' }).length).toBe(2)
    expect(filterToolRows(ROWS, { status: 'allow' }).map((r) => r.id)).toEqual(['a:Files.Read'])
    expect(filterToolRows(ROWS, { status: 'review' }).map((r) => r.id)).toEqual(['a:files.write', 'b:search'])
    expect(filterToolRows(ROWS, { connector: 'a', status: 'review' }).map((r) => r.id)).toEqual(['a:files.write'])
  })

  it('an unknown verdict falls closed to review, never to allow', () => {
    expect(rowStatus(row('x', { status: 'allow' }))).toBe('allow')
    expect(rowStatus(row('x', {}))).toBe('review')
    expect(rowStatus(row('x', { status: 'weird' as never }))).toBe('review')
    expect(rowTone(row('x', { status: 'allow' }))).toBe('ok')
    expect(rowTone(row('x', {}))).toBe('warn')
    expect(rowLabel(row('fallback', {}))).toBe('fallback')
  })

  it('connector chips list each id once, in first-seen order', () => {
    expect(connectorIds(ROWS)).toEqual(['a', 'b'])
    expect(connectorIds([row('x')])).toEqual([])
    expect(TOOL_STATUSES).toEqual(['all', 'allow', 'review'])
  })

  it('the cache age reads as the loosest useful unit, and says so when never listed', () => {
    expect(cachedLabel(null, NOW)).toBe(t('toolsNeverListed'))
    expect(cachedLabel(undefined, NOW)).toBe(t('toolsNeverListed'))
    expect(cachedLabel(NOW - 5_000, NOW)).toBe(t('toolsCachedSeconds', { n: 5 }))
    expect(cachedLabel(NOW - 90_000, NOW)).toBe(t('toolsCachedMinutes', { n: 2 }))
    expect(cachedLabel(NOW - 3 * 3_600_000, NOW)).toBe(t('toolsCachedHours', { n: 3 }))
    expect(cachedLabel(NOW - 2 * 86_400_000, NOW)).toBe(t('toolsCachedDays', { n: 2 }))
    expect(cachedLabel(NOW + 60_000, NOW)).toBe(t('toolsCachedSeconds', { n: 0 }))
  })

  it('the parameter detail is trimmed and admits it', () => {
    const schema = {
      type: 'object',
      required: ['path'],
      properties: {
        path: { type: 'string', description: 'file path' },
        recursive: { type: 'boolean' },
        depth: { type: 'number' },
      },
    }
    const trimmed = schemaFields(schema, 2)
    expect(trimmed.fields).toEqual([{ name: 'path', text: 'string — file path' }, { name: 'recursive', text: 'boolean' }])
    expect(trimmed.truncated).toBe(true)
    expect(trimmed.required).toEqual(['path'])
    expect(schemaFields(schema, 10).truncated).toBe(false)
  })

  it('a schema-less or malformed row renders an empty field list instead of throwing', () => {
    expect(schemaFields(undefined)).toEqual({ fields: [], truncated: false, required: [] })
    expect(schemaFields('nonsense')).toEqual({ fields: [], truncated: false, required: [] })
    expect(schemaFields({ properties: [] }).fields).toEqual([])
  })
})

describe('tools view — rendering', () => {
  it('an empty projection explains that nothing has been listed yet', () => {
    const node = Tools({ snapshot: snap() })
    expect(text(node)).toContain(t('toolsEmpty'))
    expect(text(node)).toContain(t('toolsEmptyHint'))
  })

  it('a query that matches nothing says so, without the listing hint', () => {
    const node = Tools({ snapshot: snap({ rows: ROWS }), query: 'zzz' })
    expect(text(node)).toContain(t('toolsNoMatch'))
    expect(text(node)).not.toContain(t('toolsEmptyHint'))
  })

  it('loading with no rows shows the spinner state; rows suppress it', () => {
    expect(byAttr(Tools({ snapshot: snap({ loading: true }) }), 'data-state').map((n) => props(n)['data-state'])).toEqual(['loading'])
    const withRows = Tools({ snapshot: snap({ rows: ROWS, loading: true }) })
    expect(text(withRows)).toContain('Files.Read')
  })

  it('a damaged registry and a transport error both render as errors, not as an empty list', () => {
    expect(text(Tools({ snapshot: snap({ damaged: 'bad json' }) }))).toContain('bad json')
    expect(text(Tools({ snapshot: snap({ error: 'ECONNRESET' }) }))).toContain('ECONNRESET')
  })

  it('every row carries its verdict tone and the cache age', () => {
    const node = Tools({ snapshot: snap({ rows: ROWS }), now: NOW })
    const rows = byAttr(node, 'data-id')
    expect(rows.map((r) => props(r)['data-id'])).toEqual(['a:Files.Read', 'a:files.write', 'b:search'])
    expect(props(rows[0]!)['data-tone']).toBe('ok')
    expect(props(rows[1]!)['data-tone']).toBe('warn')
    expect(text(rows[2]!)).toContain(t('toolsNeverListed'))
  })

  it('expanding a row shows the trimmed schema and dispatches the toggle back', () => {
    const seen: Array<string | null> = []
    const rows = [{ ...ROWS[0]!, schema: { properties: { path: { type: 'string' } }, required: ['path'] } }]
    const node = Tools({ snapshot: snap({ rows }), now: NOW, onExpand: (id) => seen.push(id) })
    const [item] = byAttr(node, 'data-id')
    expect(text(item!)).not.toContain('path')
    ;(props(item!).onClick as () => void)()
    expect(seen).toEqual(['a:Files.Read'])
    const expandedNode = Tools({ snapshot: snap({ rows }), now: NOW, expanded: 'a:Files.Read' })
    expect(text(expandedNode)).toContain('path')
    expect(text(expandedNode)).toContain(t('toolsRequired'))
  })

  it('the toolbar dispatches the query and the status filter', () => {
    const queries: string[] = []
    const statuses: string[] = []
    const node = Tools({ snapshot: snap({ rows: ROWS }), onQuery: (q) => queries.push(q), onStatus: (s) => statuses.push(s) })
    const [input] = byAttr(node, 'type')
    ;(props(input!).onInput as (e: unknown) => void)({ target: { value: 'files' } })
    expect(queries).toEqual(['files'])
    ;(props(input!).onInput as (e: unknown) => void)({})
    expect(queries).toEqual(['files', ''])
    const chips = byAttr(node, 'data-filter')
    expect(chips.map((c) => props(c)['data-filter'])).toEqual(['all', 'allow', 'review'])
    for (const chip of chips) (props(chip).onClick as () => void)()
    expect(statuses).toEqual(['all', 'allow', 'review'])
  })

  it('a connector chip toggles on and off', () => {
    const seen: string[] = []
    const node = Tools({ snapshot: snap({ rows: ROWS }), connector: 'a', onConnector: (id) => seen.push(id) })
    const [chip] = byAttr(node, 'data-connector')
    ;(props(chip!).onClick as () => void)()
    expect(seen).toEqual([''])
    const unpressed = Tools({ snapshot: snap({ rows: ROWS }), onConnector: (id) => seen.push(id) })
    const [fresh] = byAttr(unpressed, 'data-connector')
    ;(props(fresh!).onClick as () => void)()
    expect(seen).toEqual(['', 'a'])
  })
})
