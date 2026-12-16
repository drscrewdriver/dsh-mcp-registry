/**
 * dsh-mcp-registry — seat registration (0.3.57 slice).
 *
 * This is the entry that makes the panel reachable at all: it registers one main
 * page plus one sidebar row when both seats exist, falls back to a single footer
 * button when this host line has no panellist, and registers nothing when neither
 * is present. Every decision is made once, at install time, from `specDynamic`.
 *
 * Two host contracts shape the code:
 * - `layout.selectPanel(id)` THROWS when that main key is not registered, so the
 *   open path is guarded and reports failure instead of propagating a throw;
 * - the mount callback may run again whenever a seat is re-shown, so `enabled` is
 *   re-read inside it (gatedMount): turning the feature off while a seat is hidden
 *   means the seat comes back with nothing mounted.
 */
import { NS, t } from './i18n.ts'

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
  inject?(name: string, mount: () => unknown, label?: string): (() => void) | undefined
  register?(meta: SlotMetaLike, component: unknown): (() => void) | undefined
}

/** The slice of the host layout service this module rides. */
export interface LayoutLike {
  selectPanel?(id: string | null): void
}

/** The host context surface: only `get(name)` is read, and only softly. */
export interface CtxLike {
  get?(name: string): unknown
}

export interface SeatOptions {
  id?: string
  order?: number
  /** Called on every mount, never at install time. */
  render: () => unknown
  /** Re-read on every mount so a hidden seat comes back gated. */
  enabled?: () => boolean
  /** The sidebar row's text; a function so a language switch re-renders. */
  label?: () => string
  slots?: SlotsLike
  layout?: LayoutLike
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
  if (!slots || typeof slots.specDynamic !== 'function') return 'none'
  const hasMain = slots.specDynamic(MAIN_SEAT) !== undefined
  const hasRow = slots.specDynamic(ROW_SEAT) !== undefined
  if (hasMain && hasRow) return 'page'
  if (slots.specDynamic(FOOTER_SEAT) !== undefined) return 'footer'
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
  const slots = options.slots ?? (ctx?.get?.('slots') as SlotsLike | undefined)
  const layout = options.layout ?? (ctx?.get?.('layout') as LayoutLike | undefined)
  const label = options.label ?? (() => t('famTitle'))
  const enabled = options.enabled ?? (() => true)
  const kind = seatKindOf(slots)
  const disposers: Array<() => void> = []

  const mountInto = (seat: string, meta: SlotMetaLike): void => {
    const inject = slots?.inject
    const register = slots?.register
    if (typeof inject !== 'function' || typeof register !== 'function') return
    const off = inject.call(slots, seat, () => {
      // gatedMount: a seat re-shown after the switch was turned off mounts nothing.
      if (!enabled()) return undefined
      return register.call(slots, meta, () => options.render())
    })
    if (typeof off === 'function') disposers.push(off)
  }

  if (kind === 'page') {
    mountInto(MAIN_SEAT, { name: MAIN_SEAT, key: id, locale: NS })
    mountInto(ROW_SEAT, { name: ROW_SEAT, id, order, label, locale: NS })
  } else if (kind === 'footer') {
    mountInto(FOOTER_SEAT, { name: FOOTER_SEAT, id, order, label, locale: NS })
  }

  return {
    kind,
    open(): boolean {
      if (kind !== 'page') return false
      return selectPanel(layout, id)
    },
    close(): void {
      selectPanel(layout, null)
    },
    dispose(): void {
      while (disposers.length > 0) {
        const off = disposers.pop()
        try {
          off?.()
        } catch {
          // A broken disposer must not keep the rest registered.
        }
      }
    },
  }
}
