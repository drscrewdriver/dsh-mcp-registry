import { beforeAll, describe, expect, it } from 'vitest'
import { createRequire } from 'node:module'

type RowModule = typeof import('../src/client/seat-row.ts')
let row: RowModule

beforeAll(async () => {
  // tsdown emits `require('react')` in the browser bundle; the test harness resolves it once.
  ;(globalThis as { require?: unknown }).require = createRequire(import.meta.url)
  row = await import('../src/client/seat-row.ts')
})

describe('seat-row — the sidebar row gets a glyph, never the page', () => {
  it('renderRow(props) returns the glyph component carrying the host props', () => {
    const el = row.renderRow({ size: 18, active: true })
    expect(el.type).toBe(row.McpRowIcon)
    expect(el.props).toEqual({ size: 18, active: true })
  })

  it('honours the host size and defaults to 16 for a missing/zero size', () => {
    expect(row.McpRowIcon({ size: 18 }).props.width).toBe(18)
    expect(row.McpRowIcon({ size: 18 }).props.height).toBe(18)
    expect(row.McpRowIcon({}).props.width).toBe(16)
    expect(row.McpRowIcon({ size: 0 }).props.width).toBe(16)
  })

  it('draws with currentColor on a 16-box viewBox so it follows the row theme', () => {
    const svg = row.McpRowIcon({ size: 18 })
    expect(svg.props.viewBox).toBe('0 0 16 16')
    expect(svg.props['aria-hidden']).toBe(true)
    expect(svg.props.children).toHaveLength(3)
    expect(svg.props.children[0].props.stroke).toBe('currentColor')
    expect(svg.props.children[1].props.stroke).toBe('currentColor')
    expect(svg.props.children[2].props.fill).toBe('currentColor')
  })
})
