import { describe, expect, it } from 'vitest'
import { createFakeSlots } from './lib/fake-slots.ts'

const PANEL_SEAT = 'sidebar.panellist'
const MAIN_SEAT = 'main'
const FOOTER_SEAT = 'sidebar.footer.action'
const PANEL_ID = 'dsh-mcp-registry'

/** Mirrors src/client/seat.ts: main page first, then the panellist row. */
function mountSeat(fake: ReturnType<typeof createFakeSlots>, order: number, label: string | (() => string)) {
  const disposers: Array<() => void> = []
  const page = {}
  const glyph = {}
  disposers.push(fake.slots.inject(MAIN_SEAT, () => fake.slots.register({ name: MAIN_SEAT, key: PANEL_ID, locale: 'dsh-mcp-registry' }, page), 'main'))
  disposers.push(fake.slots.inject(PANEL_SEAT, () => fake.slots.register({ name: PANEL_SEAT, id: PANEL_ID, order, label, locale: 'dsh-mcp-registry' }, glyph), 'row'))
  return () => { for (const off of disposers.reverse()) off() }
}

describe('fake slots harness', () => {
  it('records main page + panellist row with row id === main key', () => {
    const fake = createFakeSlots([MAIN_SEAT, PANEL_SEAT])
    const dispose = mountSeat(fake, 8, () => 'MCP 注册表')
    const main = fake.entriesFor(MAIN_SEAT)
    const rows = fake.entriesFor(PANEL_SEAT)
    expect(main).toHaveLength(1)
    expect(rows).toHaveLength(1)
    const mainEntry = main[0]!
    const rowEntry = rows[0]!
    expect(mainEntry.meta.key).toBe(PANEL_ID)
    expect(rowEntry.meta.id).toBe(PANEL_ID)
    expect(rowEntry.meta.id).toBe(mainEntry.meta.key)
    expect(rowEntry.meta.order).toBe(8)
    expect(fake.entries.map((entry) => entry.seat)).toEqual([MAIN_SEAT, PANEL_SEAT])
    dispose()
    expect(fake.entries).toHaveLength(0)
  })

  it('reads label through the function so a locale switch re-renders', () => {
    const fake = createFakeSlots([MAIN_SEAT, PANEL_SEAT])
    let lang: 'zh' | 'en' = 'zh'
    const dispose = mountSeat(fake, 8, () => (lang === 'zh' ? 'MCP 注册表' : 'MCP Registry'))
    const row = fake.entriesFor(PANEL_SEAT)[0]!
    expect(fake.labelOf(row)).toBe('MCP 注册表')
    lang = 'en'
    expect(fake.labelOf(row)).toBe('MCP Registry')
    dispose()
  })

  it('falls back to the footer entry when panellist/main seats are absent', () => {
    const fake = createFakeSlots([FOOTER_SEAT])
    const off = fake.slots.inject(FOOTER_SEAT, () => fake.slots.register({ name: FOOTER_SEAT, id: PANEL_ID, order: 8 }, {}), 'footer')
    expect(fake.entriesFor(FOOTER_SEAT)).toHaveLength(1)
    expect(fake.entriesFor(MAIN_SEAT)).toHaveLength(0)
    expect(fake.entriesFor(PANEL_SEAT)).toHaveLength(0)
    off()
    expect(fake.entries).toHaveLength(0)
  })

  it('does not register into a seat that appears only later (hide/show)', () => {
    const fake = createFakeSlots([])
    const off = fake.slots.inject(MAIN_SEAT, () => fake.slots.register({ name: MAIN_SEAT, key: PANEL_ID }, {}), 'main')
    expect(fake.entries).toHaveLength(0)
    off()
    fake.slots.show(MAIN_SEAT)
    expect(fake.slots.specDynamic(MAIN_SEAT)).toEqual({ name: MAIN_SEAT })
    expect(fake.slots.specDynamic(PANEL_SEAT)).toBeUndefined()
  })
})