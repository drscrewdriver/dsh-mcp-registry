/**
 * dsh-mcp-registry — the bounded self-heal loop behind seat installation.
 *
 * Host lines declare their seats lazily: a plugin apply() runs first, and only
 * afterwards do layout/sidebar publish `main` and `sidebar.panellist`. A seat
 * decision taken once, at install time, therefore lands as `none` on a real host
 * and the panel never mounts. This module closes that gap: the caller supplies a
 * step that reports whether it has settled, and this loop re-runs it on a timer
 * until it settles or the attempt budget is spent.
 */

/** Re-checks an install spends before it settles on footer/none. */
export const RETRY_ATTEMPTS = 40
/** Delay between re-checks, in ms (40 x 250ms = about 10s of self-healing). */
export const RETRY_MS = 250

/** Runs one re-check later; injected by tests so nothing waits on a real clock. */
export type SeatScheduler = (run: () => void, ms: number) => unknown
/** Cancels a scheduled re-check; only needed alongside a custom schedule. */
export type SeatCancel = (token: unknown) => void

export interface RetryPlan {
  attempts?: number
  retryMs?: number
  schedule?: SeatScheduler
  cancel?: SeatCancel
}

export interface RetryHandle {
  /** Re-checks spent so far (0 until the first one is armed). */
  readonly tries: number
  /** Stops the loop and cancels the pending timer (idempotent). */
  stop(): void
}

/**
 * Default scheduler: one timer, unref-ed where the runtime offers it so a pending
 * self-heal never keeps a process alive.
 */
export const defaultSchedule: SeatScheduler = (run, ms) => {
  const token = (globalThis as { setTimeout?: (cb: () => void, delay: number) => unknown }).setTimeout?.(run, ms)
  const handle = token as { unref?: () => void } | undefined
  handle?.unref?.()
  return token
}

export const defaultCancel: SeatCancel = (token) => {
  if (token === undefined || token === null) return
  ;(globalThis as { clearTimeout?: (t: unknown) => void }).clearTimeout?.(token)
}

/**
 * Evaluate `step` now, then keep re-evaluating it on a timer until it reports
 * settled or the budget is spent. Never polls after `stop()`, even if a timer
 * already queued fires late.
 *
 * @param step reports true when the caller has nothing left to wait for.
 */
export function startRetry(plan: RetryPlan, step: () => boolean): RetryHandle {
  const schedule = plan.schedule ?? defaultSchedule
  const cancel = plan.cancel ?? defaultCancel
  const attempts = plan.attempts ?? RETRY_ATTEMPTS
  const retryMs = plan.retryMs ?? RETRY_MS
  let stopped = false
  let tries = 0
  let pending: unknown

  const tick = (): void => {
    if (stopped) return
    if (step()) return
    if (tries >= attempts) return
    tries += 1
    pending = schedule(tick, retryMs)
  }

  tick()

  return {
    get tries(): number {
      return tries
    },
    stop(): void {
      stopped = true
      cancel(pending)
      pending = undefined
    },
  }
}
