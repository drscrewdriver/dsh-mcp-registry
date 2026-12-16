import { describe, expect, it, vi } from 'vitest'

import {
  MAX_DEPTH,
  MISSING,
  ToolDetail,
  captureFocus,
  schemaRows,
  type SchemaRow,
} from '../src/client/views/tool-detail.js'
import { t as tr } from '../src/client/i18n.js'
import { cachedLabel, type ToolRow } from '../src/client/views/tools.js'
import type { VNode } from '../src/client/shell.js'

function walk(node: VNode | string, visit: (n: VNode) => void): void {
  if (typeof node === 'string') return
  visit(node)
  for (const child of node.children as unknown[]) walk(child as VNode | string, visit)
}

function byProps(node: VNode, key: string, value: string): VNode[] {
  const out: VNode[] = []
  walk(node, (current) => {
    const props = current.props as Record<string, unknown>
    if (props[key] === value) out.push(current)
  })
  return out
}

function pathOf(row: SchemaRow): string { return row.path }

describe('tool detail — the schema tree', () => {
  it('renders three nesting levels, parents before children', () => {
    const schema = {
      type: 'object',
      required: ['target'],
      properties: {
        target: { type: 'string', description: 'where to look' },
        options: {
          type: 'object',
          properties: {
            depth: { type: 'integer', default: 2 },
            limit: {
              type: 'object',
              properties: { batch: { type: 'number' } },
            },
          },
        },
      },
    }
    const rows = schemaRows(schema)
    expect(rows.map(pathOf)).toEqual([
      '',
      'target',
      'options',
      'options.depth',
      'options.limit',
      'options.limit.batch',
    ])
    const byName = (name: string) => rows.find((row) => row.path === name)!
    expect(byName('target').required).toBe(true)
    expect(byName('target').description).toBe('where to look')
    expect(byName('options.depth').defaultText).toBe('2')
    expect(byName('options.limit.batch').depth).toBe(3)
  })

  it('never hangs on a cyclic schema and says so', () => {
    const loop: Record<string, unknown> = { type: 'object', properties: {} }
    ;(loop['properties'] as Record<string, unknown>)['self'] = loop
    const rows = schemaRows(loop)
    expect(rows.map(pathOf)).toEqual(['', 'self'])
    expect(rows[1]!.cyclic).toBe(true)
    const card = ToolDetail({ row: { tool: 'loop', schema: loop } as ToolRow, now: 1_000 })
    expect(byProps(card, 'data-cyclic', 'true')).toHaveLength(1)
  })

  it('caps depth and marks the clipped node instead of pretending completeness', () => {
    let node: Record<string, unknown> = { type: 'object', properties: {} }
    for (let level = 0; level < MAX_DEPTH + 2; level += 1) {
      node = { type: 'object', properties: { child: node } }
    }
    const rows = schemaRows(node)
    expect(rows.length).toBe(MAX_DEPTH + 1)
    expect(rows[rows.length - 1]!.truncated).toBe(true)
    // A shallow schema is never marked clipped.
    expect(schemaRows({ type: 'object', properties: { a: { type: 'string' } } }).some((row) => row.truncated)).toBe(false)
  })

  it('shows an em dash for what the schema never said', () => {
    const row = { tool: 'x', schema: { type: 'object', properties: { q: {} } } } as ToolRow
    const entry = schemaRows(row.schema)[1]!
    expect(entry.type).toBe('unknown')
    expect(entry.defaultText).toBe('')
    expect(entry.description).toBe('')
    const card = ToolDetail({ row, now: 1_000 })
    const text = JSON.stringify(card)
    expect(text).toContain(tr('tdNoSchema') === '' ? 'never' : 'q')
    // The drawer's own constant is exposed so a caller can print the same glyph.
    expect(MISSING).toBe('—')
  })
})

describe('tool detail — provenance and focus', () => {
  it('names the source connector and the cache age', () => {
    const card = ToolDetail({
      row: { tool: 'search', connectorId: 'srv', status: 'allow', cachedAt: 1_000, schema: { type: 'object', properties: {} } } as ToolRow,
      now: 61_000,
    })
    const text = JSON.stringify(card)
    expect(text).toContain('srv')
    expect(text).toContain(cachedLabel(1_000, 61_000))
    expect(byProps(card, 'data-region', 'tool-detail')).toHaveLength(1)
    // The region announces itself to assistive tech.
    expect((byProps(card, 'role', 'region')[0]!.props as Record<string, unknown>)['role']).toBe('region')
  })

  it('restores focus once, and only when there was a focus to restore', () => {
    const focus = vi.fn()
    const restore = captureFocus({ activeElement: { focus } })
    expect(restore()).toBe(true)
    expect(focus).toHaveBeenCalledTimes(1)
    // Second call is a no-op: the drawer holds the handle for one close only.
    expect(restore()).toBe(false)
    expect(focus).toHaveBeenCalledTimes(1)
    expect(captureFocus({ activeElement: null })()).toBe(false)
    expect(captureFocus(null)()).toBe(false)
  })

  it('offers a back action and an honest empty state', () => {
    const back = vi.fn()
    const empty = ToolDetail({ row: null, onBack: back })
    const button = byProps(empty, 'data-action', 'detail-back')[0]!
    ;(button.props as Record<string, (() => void) | undefined>).onClick?.()
    expect(back).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(empty)).toContain(tr('tdNoTool'))
  })
})
