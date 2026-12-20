/**
 * Resolving the config handle a slot hands to the settings card.
 *
 * Two shapes reach a card's `props.scope`, and the host never normalizes them:
 * `bindInjectSources` spreads the `inject()` face as-is, so a FUNCTION-VALUED
 * member arrives as that function — it is never called for the registrant.
 * The host therefore has three ways to hand this card a scope:
 *
 *   1. a getter (`scope: () => handle`) — the family tab and the plugins-page
 *      card both use this, because the `configForms` service can arm AFTER the
 *      slot factory ran;
 *   2. a plain handle — what `renderOwn` produced when it captured the value
 *      at render time (and what 0.2.12 passed);
 *   3. nothing yet — the service has not resolved on this fiber.
 *
 * Reading only shape (2) is what shipped the 0.3.9x regression: shape (1)
 * carries `getSnapshot` on the FUNCTION, not on its return value, so the card
 * concluded "no config surface on this host" and rendered the `cfgUnavailable`
 * notice on a host that has `configForms` all along. Both shapes are accepted
 * here, and {@link SCOPE_POLL_MS} covers shape (3) without inventing a handle.
 */

/** Minimal structural face of the config handle the card consumes. */
export interface ConfigScopeLike {
  getSnapshot: () => unknown
  subscribe: (listener: () => void) => () => void
  set?: (key: string, value: unknown) => unknown
}

/** Re-render cadence while the handle has not materialized yet (0.2.13 contract). */
export const SCOPE_POLL_MS = 500

function asScope(value: unknown): ConfigScopeLike | undefined {
  if (value === null || typeof value !== 'object') return undefined
  return typeof (value as ConfigScopeLike).getSnapshot === 'function'
    ? (value as ConfigScopeLike)
    : undefined
}

/**
 * Normalize one `props.scope` value: a getter is CALLED (once per render, so a
 * late-arriving service is picked up), a handle is taken as-is.
 * @param input - the raw `props.scope` member, of either shape.
 * @returns the config handle, or undefined while none is available.
 */
export function resolveScope(input: unknown): ConfigScopeLike | undefined {
  if (typeof input === 'function') {
    let resolved: unknown
    try {
      resolved = (input as () => unknown)()
    } catch {
      // A getter that throws is "not ready yet", never a fatal render.
      return undefined
    }
    return asScope(resolved)
  }
  return asScope(input)
}

/** What the card should draw, given the handle and its latest snapshot. */
export type ScopeReadiness = 'ready' | 'loading' | 'unavailable'

/**
 * Decide between the form and the "no config surface here" notice.
 *
 * Three distinct facts, which the old single boolean conflated:
 *  - no handle at all — this host serves no `configForms` (genuinely old line);
 *  - handle present, snapshot `unavailable` — the host serves `configForms` but
 *    does NOT serve THIS entry's namespace (not composed / not registered), so
 *    the notice's "edit cordis.patch.yml" advice is the right one;
 *  - otherwise the form is live (a `loading` snapshot simply has no values yet,
 *    which is not the same claim as "unreadable").
 * @param scope - the resolved handle, if any.
 * @param snapshot - the handle's current snapshot, if any.
 * @returns the state the card renders for.
 */
export function scopeReadiness(scope: ConfigScopeLike | undefined, snapshot: unknown): ScopeReadiness {
  if (scope === undefined) return 'unavailable'
  const status = (snapshot as { status?: unknown } | null | undefined)?.status
  return status === 'unavailable' ? 'unavailable' : 'ready'
}
