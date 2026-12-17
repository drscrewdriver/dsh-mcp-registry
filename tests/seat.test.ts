import { describe, expect, it, vi } from 'vitest'
import { createFakeSlots } from './lib/fake-slots.ts'
import { NS, setLang } from '../src/client/i18n.ts'
import {
  DEFAULT_ORDER,
  DEFAULT_SEAT_ID,
  FOOTER_SEAT as FOOTER,
  MAIN_SEAT as MAIN,
  installSeat,
  seatKindOf,
  type LayoutLike,
} from '../src/client/seat.ts'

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

describe('installSeat', () => {
  function layout(): LayoutLike & { selectPanel: ReturnType<typeof vi.fn> } {
    return { selectPanel: vi.fn() as unknown as (id: string | null) => void } as LayoutLike & { selectPanel: ReturnType<typeof vi.fn> }
  }

  it('registers the main page and the sidebar row when both seats exist', () => {
    setLang('zh')
    const fake = createFakeSlots([MAIN, PANEL_SEAT])
    const render = vi.fn(() => 'page-tree')
    const handle = installSeat({ get: () => fake.slots }, { render })
    expect(handle.kind).toBe('page')
    const main = fake.entriesFor(MAIN)
    const rows = fake.entriesFor(PANEL_SEAT)
    expect(main).toHaveLength(1)
    expect(rows).toHaveLength(1)
    const mainEntry = main[0]!
    const rowEntry = rows[0]!
    expect(mainEntry.meta.key).toBe(DEFAULT_SEAT_ID)
    expect(mainEntry.meta.locale).toBe(NS)
    expect(rowEntry.meta.id).toBe(mainEntry.meta.key)
    expect(rowEntry.meta.order).toBe(DEFAULT_ORDER)
    expect(rowEntry.meta.locale).toBe(NS)
    expect(fake.labelOf(rowEntry)).toBe('MCP 注册表')
    setLang('en')
    expect(fake.labelOf(rowEntry)).toBe('MCP Registry')
    // The page is registered as a component, never as an eagerly built tree.
    expect(render).not.toHaveBeenCalled()
    expect(typeof mainEntry.component).toBe('function')
    expect((mainEntry.component as () => unknown)()).toBe('page-tree')
    expect(render).toHaveBeenCalledTimes(1)
  })

  // `sidebar.panellist` is the host's row-icon list: registering the page there is the
  // 0.3.73 defect (the panel DOM got painted inside the row's 16 px glyph slot). These
  // two cases fail if `mount` ever wires ROW_SEAT back to `render`.
  it('gives the panellist row its own glyph, never the page component', () => {
    const fake = createFakeSlots([MAIN, PANEL_SEAT])
    const render = vi.fn(() => 'page-tree')
    const renderRow = vi.fn(() => 'row-glyph')
    installSeat({ get: () => fake.slots }, { render, renderRow })
    const rowEntry = fake.entriesFor(PANEL_SEAT)[0]!
    expect(rowEntry.component).not.toBe(fake.entriesFor(MAIN)[0]!.component)
    expect((rowEntry.component as () => unknown)()).toBe('row-glyph')
    expect(renderRow).toHaveBeenCalledTimes(1)
    expect(render).not.toHaveBeenCalled()
  })

  it('forwards the host icon props (size/active) to the row glyph', () => {
    const fake = createFakeSlots([MAIN, PANEL_SEAT])
    const seen: unknown[] = []
    const renderRow = (props: unknown) => { seen.push(props); return null }
    installSeat(undefined, { render: () => null, renderRow, slots: fake.slots })
    const rowEntry = fake.entriesFor(PANEL_SEAT)[0]!
    ;(rowEntry.component as (props: unknown) => unknown)({ size: 18, active: true })
    expect(seen).toEqual([{ size: 18, active: true }])
  })

  it('leaves the panellist row empty rather than mounting the page when no glyph is given', () => {
    const fake = createFakeSlots([MAIN, PANEL_SEAT])
    installSeat(undefined, { render: () => 'page-tree', slots: fake.slots })
    const rowEntry = fake.entriesFor(PANEL_SEAT)[0]!
    expect((rowEntry.component as () => unknown)()).toBe(null)
  })

  it('honours a custom id and order', () => {
    const fake = createFakeSlots([MAIN, PANEL_SEAT])
    installSeat(undefined, { id: 'custom-panel', order: 3, render: () => null, slots: fake.slots })
    const row = fake.entriesFor(PANEL_SEAT)[0]!
    expect(row.meta.id).toBe('custom-panel')
    expect(row.meta.order).toBe(3)
    expect(fake.entriesFor(MAIN)[0]!.meta.key).toBe('custom-panel')
  })

  it('opens the page through layout and closes it again', () => {
    const fake = createFakeSlots([MAIN, PANEL_SEAT])
    const panel = layout()
    const handle = installSeat({ get: () => fake.slots }, { render: () => null, layout: panel })
    expect(handle.open()).toBe(true)
    expect(panel.selectPanel).toHaveBeenCalledWith(DEFAULT_SEAT_ID)
    handle.close()
    expect(panel.selectPanel).toHaveBeenLastCalledWith(null)
  })

  it('absorbs the host throw when the main key was never registered', () => {
    const fake = createFakeSlots([MAIN, PANEL_SEAT])
    const throwing: LayoutLike = { selectPanel: () => { throw new Error('unknown main key') } }
    const handle = installSeat(undefined, { render: () => null, slots: fake.slots, layout: throwing })
    expect(handle.open()).toBe(false)
    expect(() => { handle.close() }).not.toThrow()
  })

  it('reports false from open when the host has no layout service at all', () => {
    const fake = createFakeSlots([MAIN, PANEL_SEAT])
    const handle = installSeat(undefined, { render: () => null, slots: fake.slots })
    expect(handle.open()).toBe(false)
    expect(() => { handle.close() }).not.toThrow()
  })

  it('falls back to the footer button on a host line without a panellist', () => {
    const fake = createFakeSlots([FOOTER])
    const panel = layout()
    const handle = installSeat(undefined, { render: () => null, slots: fake.slots, layout: panel })
    expect(handle.kind).toBe('footer')
    expect(handle.open()).toBe(false)
    expect(panel.selectPanel).not.toHaveBeenCalled()
    const entry = fake.entriesFor(FOOTER)[0]!
    expect(entry.meta.id).toBe(DEFAULT_SEAT_ID)
    expect(entry.meta.locale).toBe(NS)
    expect(typeof entry.meta.label).toBe('function')
  })

  it('registers nothing when no seat is present', () => {
    const fake = createFakeSlots([])
    const handle = installSeat(undefined, { render: () => null, slots: fake.slots })
    expect(handle.kind).toBe('none')
    expect(fake.entries).toHaveLength(0)
    expect(handle.open()).toBe(false)
  })

  it('re-reads enabled on every mount so a hidden seat comes back gated', () => {
    // A capturing slot service lets the test re-run a mount, which is what the
    // host does whenever a seat is re-shown (the fake runs each mount once).
    const seats = [MAIN, PANEL_SEAT]
    const mounts = new Map<string, () => unknown>()
    const entries: string[] = []
    const slots = {
      specDynamic: (name: string) => (seats.includes(name) ? { name } : undefined),
      inject: (name: string, mount: () => unknown) => { mounts.set(name, mount); return () => { mounts.delete(name) } },
      register: (meta: { name: string }) => { entries.push(meta.name); return () => {} },
    }
    let on = false
    installSeat(undefined, { render: () => null, enabled: () => on, slots })
    expect(mounts.size).toBe(2)
    expect(entries).toHaveLength(0)
    on = true
    mounts.get(PANEL_SEAT)!()
    expect(entries).toEqual([PANEL_SEAT])
    on = false
    mounts.get(MAIN)!()
    expect(entries).toEqual([PANEL_SEAT])
  })

  it('disposes every registration and stays safe when called twice', () => {
    const fake = createFakeSlots([MAIN, PANEL_SEAT])
    const handle = installSeat(undefined, { render: () => null, slots: fake.slots })
    expect(fake.entries).toHaveLength(2)
    handle.dispose()
    expect(fake.entries).toHaveLength(0)
    expect(() => { handle.dispose() }).not.toThrow()
  })

  it('names the seat shape without installing anything', () => {
    expect(seatKindOf(undefined)).toBe('none')
    expect(seatKindOf(createFakeSlots([MAIN, PANEL_SEAT]).slots)).toBe('page')
    expect(seatKindOf(createFakeSlots([MAIN]).slots)).toBe('none')
    expect(seatKindOf(createFakeSlots([FOOTER]).slots)).toBe('footer')
  })
})
describe('installSeat self-heal (seats declared after apply)', () => {
  /** Deterministic scheduler: re-checks queue up and run only when a test says so. */
  function queue() {
    const cbs: Array<() => void> = []
    const cancels: unknown[] = []
    return {
      cbs,
      cancels,
      schedule: (run: () => void): unknown => {
        cbs.push(run)
        return cbs.length
      },
      cancel: (token: unknown): void => {
        cancels.push(token)
      },
      runNext(): boolean {
        const fn = cbs.shift()
        if (!fn) return false
        fn()
        return true
      },
    }
  }

  it('registers the page once the host declares main + panellist later', () => {
    // The real host order: apply() runs, then layout/sidebar declare their seats.
    const fake = createFakeSlots([])
    const q = queue()
    const handle = installSeat(undefined, { render: () => null, slots: fake.slots, schedule: q.schedule, cancel: q.cancel })
    expect(handle.kind).toBe('none')
    expect(fake.entries).toHaveLength(0)
    expect(q.cbs).toHaveLength(1)
    fake.slots.show(MAIN)
    fake.slots.show(PANEL_SEAT)
    expect(q.runNext()).toBe(true)
    expect(handle.kind).toBe('page')
    expect(fake.entriesFor(MAIN)).toHaveLength(1)
    expect(fake.entriesFor(PANEL_SEAT)).toHaveLength(1)
    expect(fake.entriesFor(MAIN)[0]!.meta.key).toBe(DEFAULT_SEAT_ID)
    expect(fake.entriesFor(PANEL_SEAT)[0]!.meta.id).toBe(DEFAULT_SEAT_ID)
    // page is terminal: nothing is left queued.
    expect(q.cbs).toHaveLength(0)
    handle.dispose()
    expect(fake.entries).toHaveLength(0)
  })

  it('upgrades a provisional footer seat to the page when the panellist lands', () => {
    const fake = createFakeSlots([FOOTER])
    const q = queue()
    const handle = installSeat(undefined, { render: () => null, slots: fake.slots, schedule: q.schedule, cancel: q.cancel })
    expect(handle.kind).toBe('footer')
    expect(fake.entriesFor(FOOTER)).toHaveLength(1)
    fake.slots.show(MAIN)
    fake.slots.show(PANEL_SEAT)
    q.runNext()
    expect(handle.kind).toBe('page')
    // The provisional footer entry is torn down, never left beside the page.
    expect(fake.entriesFor(FOOTER)).toHaveLength(0)
    expect(fake.entriesFor(MAIN)).toHaveLength(1)
    expect(fake.entriesFor(PANEL_SEAT)).toHaveLength(1)
    expect(fake.entries).toHaveLength(2)
    handle.dispose()
    expect(fake.entries).toHaveLength(0)
  })

  it('spends a bounded number of re-checks and then settles on none', () => {
    const fake = createFakeSlots([])
    const q = queue()
    const handle = installSeat(undefined, { render: () => null, slots: fake.slots, schedule: q.schedule, cancel: q.cancel, attempts: 2 })
    let spent = 0
    while (q.runNext()) spent += 1
    expect(spent).toBe(2)
    expect(q.cbs).toHaveLength(0)
    expect(handle.kind).toBe('none')
    expect(fake.entries).toHaveLength(0)
  })

  it('stops mounting after dispose even if a stale re-check still fires', () => {
    const fake = createFakeSlots([])
    const q = queue()
    const handle = installSeat(undefined, { render: () => null, slots: fake.slots, schedule: q.schedule, cancel: q.cancel })
    handle.dispose()
    expect(q.cancels).toHaveLength(1)
    fake.slots.show(MAIN)
    fake.slots.show(PANEL_SEAT)
    q.runNext()
    expect(fake.entries).toHaveLength(0)
    expect(handle.kind).toBe('none')
  })
})

describe('installSeat on the 0.3.0-rc.2 host shape', () => {
  /** A slot service like the real one: spec(), no specDynamic. */
  function specOnly(seats: string[]) {
    const entries: Array<{ seat: string; meta: { id?: string; key?: string } }> = []
    return {
      entries,
      slots: {
        spec: (name: string) => (seats.includes(name) ? { name } : undefined),
        inject: (name: string, mount: () => unknown) => {
          if (!seats.includes(name)) return () => {}
          const result = mount()
          return typeof result === 'function' ? (result as () => void) : () => {}
        },
        register: (meta: { name: string; id?: string; key?: string }) => {
          const entry = { seat: meta.name, meta }
          entries.push(entry)
          return () => {
            const at = entries.indexOf(entry)
            if (at >= 0) entries.splice(at, 1)
          }
        },
      },
    }
  }

  it('registers the page through spec() instead of reporting none', () => {
    const fake = specOnly([MAIN, PANEL_SEAT])
    const handle = installSeat(undefined, { render: () => null, slots: fake.slots })
    expect(handle.kind).toBe('page')
    expect(fake.entries).toHaveLength(2)
    expect(fake.entries[0]!.meta.key).toBe(DEFAULT_SEAT_ID)
    expect(fake.entries[1]!.meta.id).toBe(DEFAULT_SEAT_ID)
    handle.dispose()
    expect(fake.entries).toHaveLength(0)
  })

  it('picks up a slot service that is published only after apply()', () => {
    const fake = specOnly([MAIN, PANEL_SEAT])
    const box: { current?: unknown } = {}
    const ctx = { get: (name: string) => (name === 'slots' ? box.current : undefined) }
    const queued: Array<() => void> = []
    const handle = installSeat(ctx, {
      render: () => null,
      schedule: (run: () => void) => {
        queued.push(run)
        return queued.length
      },
      cancel: () => {},
    })
    // Nothing to read yet, so nothing registered, and a re-check is armed.
    expect(handle.kind).toBe('none')
    expect(queued).toHaveLength(1)
    box.current = fake.slots
    queued.shift()!()
    expect(handle.kind).toBe('page')
    expect(fake.entries).toHaveLength(2)
    handle.dispose()
  })

  it('resolves layout at open time, not at install time', () => {
    const fake = specOnly([MAIN, PANEL_SEAT])
    const box: { current?: { selectPanel: (id: string | null) => void } } = {}
    const ctx = { get: (name: string) => (name === 'layout' ? box.current : undefined) }
    const handle = installSeat(ctx, { render: () => null, slots: fake.slots })
    expect(handle.open()).toBe(false)
    const selectPanel = vi.fn()
    box.current = { selectPanel }
    expect(handle.open()).toBe(true)
    expect(selectPanel).toHaveBeenCalledWith(DEFAULT_SEAT_ID)
    handle.dispose()
  })
})


