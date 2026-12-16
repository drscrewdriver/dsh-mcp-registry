import { describe, expect, it, vi } from 'vitest'
import {
  RETRY_ATTEMPTS,
  RETRY_MS,
  startRetry,
  type RetryPlan,
} from '../src/client/seat-retry.ts'

/** Deterministic scheduler: re-checks queue up and run only when a test says so. */
function queue() {
  const cbs: Array<() => void> = []
  const cancels: unknown[] = []
  const plan: RetryPlan = {
    schedule: (run: () => void): unknown => {
      cbs.push(run)
      return cbs.length
    },
    cancel: (token: unknown): void => {
      cancels.push(token)
    },
  }
  return {
    cbs,
    cancels,
    plan,
    runNext(): boolean {
      const fn = cbs.shift()
      if (!fn) return false
      fn()
      return true
    },
  }
}

describe('startRetry — bounded self-heal for a lazily declared seat', () => {
  it('evaluates once immediately and stops as soon as the step settles', () => {
    const q = queue()
    let settled = false
    const step = vi.fn(() => settled)
    const retry = startRetry(q.plan, step)
    // The first evaluation happens before any waiting: a host that already declared
    // its seats must not pay a retry.
    expect(step).toHaveBeenCalledTimes(1)
    expect(q.cbs).toHaveLength(1)
    expect(retry.tries).toBe(1)
    settled = true
    expect(q.runNext()).toBe(true)
    expect(retry.tries).toBe(1)
    expect(q.cbs).toHaveLength(0)
    retry.stop()
  })

  it('spends at most the attempt budget and then stops arming timers', () => {
    const q = queue()
    const retry = startRetry({ ...q.plan, attempts: 3 }, () => false)
    let spent = 0
    while (q.runNext()) spent += 1
    expect(spent).toBe(3)
    expect(retry.tries).toBe(3)
    expect(q.cbs).toHaveLength(0)
  })

  it('stop cancels the pending timer and blocks a late fire', () => {
    const q = queue()
    const step = vi.fn(() => false)
    const retry = startRetry(q.plan, step)
    const queued = q.cbs.slice()
    retry.stop()
    expect(q.cancels).toHaveLength(1)
    // A timer that was already queued still fires; the loop must not re-evaluate.
    for (const fn of queued) fn()
    expect(step).toHaveBeenCalledTimes(1)
    expect(q.cbs).toHaveLength(queued.length)
    retry.stop()
    expect(q.cancels).toHaveLength(2)
  })

  it('carries the defaults a real install rides (40 x 250ms)', () => {
    expect(RETRY_ATTEMPTS).toBe(40)
    expect(RETRY_MS).toBe(250)
  })
})
