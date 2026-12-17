/**
 * dsh-mcp-registry — the two host shapes a seat installation has to bridge.
 *
 * DSH lines disagree on two things a seat must survive:
 * - the slot service exposes its per-seat spec as `specDynamic(name)` on some lines
 *   and as `spec(name)` on others (0.3.0-rc.2: `spec`, measured on a farm lane —
 *   `specDynamic` is simply absent, so a seat check written against it reports
 *   `none` on every attempt and the panel is never registered);
 * - the `slots` / `layout` services may be published AFTER a client apply() runs,
 *   so a handle captured once stays undefined even though the service arrives.
 *
 * Both are read through this module so the seat logic itself stays shape-free.
 */

/** Anything that can name the spec of a seat. */
export interface SlotSpecSource {
  specDynamic?(name: string): unknown
  spec?(name: string): unknown
}

/** Reads one seat spec through whichever surface this host line exposes. */
export type SpecReader = (name: string) => unknown

export function specReader(slots: SlotSpecSource | undefined): SpecReader | null {
  if (!slots) return null
  const dynamic = slots.specDynamic
  if (typeof dynamic === 'function') return (name) => dynamic.call(slots, name)
  const spec = slots.spec
  if (typeof spec === 'function') return (name) => spec.call(slots, name)
  return null
}

/** The soft context read the host half must never throw on. */
export interface CtxLike {
  get?(name: string): unknown
}

/**
 * Resolve one of the host services for THIS call.
 *
 * An explicit override wins; otherwise the context is read every time, because a
 * service that was missing at apply() may well be there a moment later.
 */
export function liveService(ctx: CtxLike | undefined, override: unknown, name: string): unknown {
  if (override !== undefined) return override
  if (!ctx || typeof ctx.get !== 'function') return undefined
  try {
    return ctx.get(name)
  } catch {
    return undefined
  }
}
