/**
 * dsh-mcp-registry — seat registration (0.3.57 slice).
 *
 * This is the entry that makes the panel reachable at all: it registers one main
 * page plus one sidebar row when both seats exist, falls back to a single footer
 * button when this host line has no panellist, and registers nothing when neither
 * is present. The shape is re-read until it settles: host lines declare their
 * seats lazily (layout/sidebar run after apply()), so a one-shot decision taken
 * at install time registers nothing on a real host.
 *
 * Two host contracts shape the code:
 * - `layout.selectPanel(id)` THROWS when that main key is not registered, so the
 *   open path is guarded and reports failure instead of propagating a throw;
 * - the mount callback may run again whenever a seat is re-shown, so `enabled` is
 *   re-read inside it (gatedMount): turning the feature off while a seat is hidden
 *   means the seat comes back with nothing mounted.
 *
 * ⚠️ `sidebar.panellist` is the **row icon list**, not row content (VERIFIED@0.3.0-rc.2
 * real host): `ui-sidebar/src/client/PanelIcon.tsx` renders each registration of this
 * list inside the row's `span.panelGlyph` (aria-hidden, 16/18 px), and the row title
 * comes from the layout panel metadata. Up to 0.3.73 the whole panel was registered
 * into that list, so the host drew the panel DOM inside a 16 px glyph slot and the
 * sidebar row was blown up with panel content. The page therefore only goes to `main`;
 * the row gets `renderRow` (an icon component) instead.
 */
import { NS, t } from './i18n.ts'
import type { RowGlyphProps } from './seat-row.ts'
import { liveService, specReader, type CtxLike } from './seat-host.ts'
import {
  RETRY_ATTEMPTS,
  RETRY_MS,
  defaultCancel,
  defaultSchedule,
  startRetry,
  type SeatCancel,
  type SeatScheduler,
} from './seat-retry.ts'

export const MAIN_SEAT = 'main'
export const ROW_SEAT = 'sidebar.panellist'
export const FOOTER_SEAT = 'sidebar.footer.action'

export const DEFAULT_SEAT_ID = 'dsh-mcp-registry'
export const DEFAULT_ORDER = 8

/** The meta the host reads back for one registration. */
export interface SlotMetaLike {
  name: string
  id?: string
  key?: string
  order?: number
  label?: string | (() => string)
  locale?: string
}

/** The slice of the host slot service this module rides. */
export interface SlotsLike {
  specDynamic?(name: string): unknown
  spec?(name: string): unknown
  inject?(name: string, mount: () => unknown, label?: string): (() => void) | undefined
  register?(meta: SlotMetaLike, component: unknown): (() => void) | undefined
}

/** The slice of the host layout service this module rides. */
export interface LayoutLike {
  selectPanel?(id: string | null): void
}



export interface SeatOptions {
  id?: string
  order?: number
  /** Called on every mount, never at install time. */
  render: () => unknown
  /**
   * The sidebar row's glyph (16/18 px). `sidebar.panellist` is an icon list, so this
   * must be an icon component — the host passes `{ size, active }` through to it.
   * Defaults to nothing, which keeps a page-only host line clean.
   */
  renderRow?: (props: RowGlyphProps) => unknown
  /** Re-read on every mount so a hidden seat comes back gated. */
  enabled?: () => boolean
  /** The sidebar row's text; a function so a language switch re-renders. */
  label?: () => string
  slots?: SlotsLike
  layout?: LayoutLike
  /** Re-check scheduler; defaults to a bounded, unref-ed timer loop. */
  schedule?: SeatScheduler
  /** Cancels a scheduled re-check; only needed alongside a custom schedule. */
  cancel?: SeatCancel
  /** Re-checks to spend on a host line that has not declared its seats yet. */
  attempts?: number
  /** Delay between re-checks, in ms. */
  retryMs?: number
}

/** Where this install landed: a real page, a footer-only button, or nowhere. */
export type SeatKind = 'page' | 'footer' | 'none'

export interface SeatHandle {
  readonly kind: SeatKind
  /** Open the page; false when there is no page to open or the host refused. */
  open(): boolean
  /** Close the panel; a no-op when the host has no layout service. */
  close(): void
  dispose(): void
}

/** Which of the three shapes this host line offers. */
export function seatKindOf(slots: SlotsLike | undefined): SeatKind {
  // `specDynamic` on older lines, `spec` on 0.3.0-rc.2 — both mean the same thing.
  const spec = specReader(slots)
  if (!spec) return 'none'
  const hasMain = spec(MAIN_SEAT) !== undefined
  const hasRow = spec(ROW_SEAT) !== undefined
  if (hasMain && hasRow) return 'page'
  if (spec(FOOTER_SEAT) !== undefined) return 'footer'
  return 'none'
}

/**
 * Call `layout.selectPanel`, absorbing the host's throw.
 *
 * The host throws when the id was never registered as a main key, which is a
 * normal state on host lines without a panellist — the caller wants a boolean,
 * not an exception.
 */
export function selectPanel(layout: LayoutLike | undefined, id: string | null): boolean {
  if (!layout || typeof layout.selectPanel !== 'function') return false
  try {
    layout.selectPanel(id)
    return true
  } catch {
    return false
  }
}

/**
 * Register the panel on whatever seat this host line offers.
 *
 * @returns a handle whose `open`/`close` address the panel and whose `dispose`
 *   unregisters everything this install added (idempotent, reverse order).
 */
export function installSeat(ctx: CtxLike | undefined, options: SeatOptions): SeatHandle {
  const id = options.id ?? DEFAULT_SEAT_ID
  const order = options.order ?? DEFAULT_ORDER
  // Resolved per attempt: both services may be published after apply() runs.
  const slotsOf = (): SlotsLike | undefined => liveService(ctx, options.slots, 'slots') as SlotsLike | undefined
  const layoutOf = (): LayoutLike | undefined => liveService(ctx, options.layout, 'layout') as LayoutLike | undefined
  const label = options.label ?? (() => t('famTitle'))
  const enabled = options.enabled ?? (() => true)
  // The page half; `renderRow` below is the row glyph. Never the same component.
  const render = options.render
  // The row glyph is a different component from the page: the host hands it `{ size, active }`.
  const renderRow = options.renderRow ?? (() => null)
  const schedule = options.schedule ?? defaultSchedule
  const cancel = options.cancel ?? defaultCancel
  const attempts = options.attempts ?? RETRY_ATTEMPTS
  const retryMs = options.retryMs ?? RETRY_MS

  let kind: SeatKind = 'none'
  let teardown: (() => void) | null = null

  const clearMounts = (): void => {
    const off = teardown
    teardown = null
    if (!off) return
    try {
      off()
    } catch {
      // A broken disposer must not keep a stale seat registered.
    }
  }

  const mountInto = (
    slots: SlotsLike | undefined,
    seat: string,
    meta: SlotMetaLike,
    local: Array<() => void>,
    component: (props: RowGlyphProps) => unknown,
  ): void => {
    const inject = slots?.inject
    const register = slots?.register
    if (typeof inject !== 'function' || typeof register !== 'function') return
    const off = inject.call(slots, seat, () => {
      // gatedMount: a seat re-shown after the switch was turned off mounts nothing.
      if (!enabled()) return undefined
      return register.call(slots, meta, (props: RowGlyphProps) => component(props))
    })
    if (typeof off === 'function') local.push(off)
  }

  const mount = (slots: SlotsLike | undefined, next: 'page' | 'footer', local: Array<() => void>): void => {
    if (next === 'page') {
      mountInto(slots, MAIN_SEAT, { name: MAIN_SEAT, key: id, locale: NS }, local, render)
      mountInto(slots, ROW_SEAT, { name: ROW_SEAT, id, order, label, locale: NS }, local, renderRow)
      return
    }
    mountInto(slots, FOOTER_SEAT, { name: FOOTER_SEAT, id, order, label, locale: NS }, local, render)
  }

  /** Re-read the seat shape; returns true when there is nothing left to wait for. */
  const applyShape = (): boolean => {
    const slots = slotsOf()
    const next = seatKindOf(slots)
    if (next !== kind) {
      // A provisional footer seat gives way to the page once the panellist lands.
      clearMounts()
      kind = next
      if (next === 'page' || next === 'footer') {
        const local: Array<() => void> = []
        mount(slots, next, local)
        teardown = () => {
          while (local.length > 0) {
            const off = local.pop()
            try {
              off?.()
            } catch {
              // A broken disposer must not keep the rest registered.
            }
          }
        }
      }
    }
    // page is terminal (both seats are registered); footer/none keep re-checking.
    return kind === 'page'
  }

  const retry = startRetry({ attempts, retryMs, schedule, cancel }, applyShape)

  return {
    get kind(): SeatKind {
      return kind
    },
    open(): boolean {
      if (kind !== 'page') return false
      return selectPanel(layoutOf(), id)
    },
    close(): void {
      selectPanel(layoutOf(), null)
    },
    dispose(): void {
      retry.stop()
      clearMounts()
    },
  }
}
