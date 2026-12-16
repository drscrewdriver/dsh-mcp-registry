import { describe, expect, it } from 'vitest'

import {
  DEFAULT_LIMIT,
  DEFAULT_TIMEOUT_MS,
  TOAST_CLASS,
  createToastHost,
  type DocumentLike,
} from '../src/client/toast.js'

/** Deterministic timers: no sleeping, and every pending callback is visible. */
function fakeTimers() {
  let seq = 0
  const pending = new Map<number, { fn: () => void; ms: number }>()
  return {
    pending,
    setTimeout(fn: () => void, ms: number) {
      seq += 1
      pending.set(seq, { fn, ms })
      return seq
    },
    clearTimeout(handle: unknown) {
      pending.delete(handle as number)
    },
    /** Fire the earliest pending timer (advancing nothing else). */
    fireNext() {
      const entry = [...pending.entries()].sort((a, b) => a[0] - b[0])[0]
      if (entry === undefined) return false
      pending.delete(entry[0])
      entry[1].fn()
      return true
    },
  }
}

interface FakeNode {
  tag: string
  children: FakeNode[]
  className: string
  attributes: Record<string, string>
  removed?: boolean
  setAttribute(name: string, value: string): void
  appendChild(child: FakeNode): void
  remove(): void
  replaceChildren(): void
}

function fakeDoc() {
  const body: { children: FakeNode[]; appendChild(child: FakeNode): void } = {
    children: [],
    appendChild(child) { this.children.push(child) },
  }
  const doc = {
    body,
    createElement(tag: string): FakeNode {
      const node: FakeNode = {
        tag,
        children: [],
        className: '',
        attributes: {},
        setAttribute(name: string, value: string) { node.attributes[name] = String(value) },
        appendChild(child: FakeNode) { node.children.push(child) },
        remove() { node.removed = true },
        replaceChildren() { node.children.length = 0 },
      }
      return node
    },
  }
  return { doc, body }
}

describe('toast queue — bounded lane', () => {
  it('keeps at most three live toasts and drops the oldest', () => {
    const timers = fakeTimers()
    const host = createToastHost({ setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout })
    const first = host.pushToast({ message: 'one' })
    host.pushToast({ message: 'two' })
    host.pushToast({ message: 'three' })
    expect(host.live().map(t => t.message)).toEqual(['one', 'two', 'three'])
    host.pushToast({ message: 'four' })
    expect(DEFAULT_LIMIT).toBe(3)
    expect(host.live().map(t => t.message)).toEqual(['two', 'three', 'four'])
    // The dropped toast's handle is inert: dismissing it must not remove a live row.
    first.dismiss()
    expect(host.live().map(t => t.message)).toEqual(['two', 'three', 'four'])
  })

  it('a dismissed toast cannot be dismissed twice nor fire later', () => {
    const timers = fakeTimers()
    const host = createToastHost({ setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout })
    const handle = host.pushToast({ message: 'bye', timeoutMs: 1000 })
    expect(timers.pending.size).toBe(1)
    handle.dismiss()
    handle.dismiss()
    expect(host.live()).toEqual([])
    expect(timers.pending.size).toBe(0)
    expect(timers.fireNext()).toBe(false)
  })

  it('auto-dismisses after the per-toast lifetime', () => {
    const timers = fakeTimers()
    const host = createToastHost({ setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout })
    host.pushToast({ message: 'short', timeoutMs: 500 })
    expect(host.live()).toHaveLength(1)
    timers.fireNext()
    expect(host.live()).toEqual([])
  })
})

describe('toast queue — pause and resume', () => {
  it('hovering pauses the dismissal and resume keeps the remaining time', () => {
    const timers = fakeTimers()
    const host = createToastHost({ setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout })
    const handle = host.pushToast({ message: 'hover me', timeoutMs: 2000 })
    expect(timers.pending.size).toBe(1)
    host.pause(handle.id, true)
    expect(timers.pending.size).toBe(0)
    expect(timers.fireNext()).toBe(false)
    host.pause(handle.id, false)
    expect(timers.pending.size).toBe(1)
    const only = [...timers.pending.values()][0]
    expect(only?.ms).toBe(2000)
  })

  it('pausing an unknown or already-paused toast is a no-op', () => {
    const timers = fakeTimers()
    const host = createToastHost({ setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout })
    const handle = host.pushToast({ message: 'x', timeoutMs: 100 })
    host.pause(999, true)
    host.pause(handle.id, true)
    host.pause(handle.id, true)
    expect(timers.pending.size).toBe(0)
    expect(host.live()).toHaveLength(1)
  })
})

describe('toast queue — dispose', () => {
  it('clears every timer so nothing fires after unmount', () => {
    const timers = fakeTimers()
    const host = createToastHost({ setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout })
    host.pushToast({ message: 'a' })
    host.pushToast({ message: 'b' })
    expect(timers.pending.size).toBe(2)
    host.dispose()
    expect(timers.pending.size).toBe(0)
    expect(host.live()).toEqual([])
    expect(timers.fireNext()).toBe(false)
    // Pushing after dispose is a silent no-op (a late action must not resurrect the lane).
    host.pushToast({ message: 'late' })
    expect(host.live()).toEqual([])
  })
})

describe('toast queue — rendering', () => {
  it('mounts an aria-live polite lane and one node per toast', () => {
    const timers = fakeTimers()
    const { doc, body } = fakeDoc()
    const host = createToastHost({
      doc: doc as unknown as DocumentLike,
      setTimeout: timers.setTimeout,
      clearTimeout: timers.clearTimeout,
    })
    const lane = body.children[0]
    if (lane === undefined) throw new Error('toast lane was not mounted')
    expect(lane.className).toBe(TOAST_CLASS.root)
    expect(lane.attributes['aria-live']).toBe('polite')
    expect(lane.attributes.role).toBe('status')
    host.pushToast({ tone: 'error', message: 'bad json' })
    expect(lane.children).toHaveLength(1)
    const toastNode = lane.children[0]
    if (toastNode === undefined) throw new Error('toast node was not appended')
    expect(toastNode.className).toContain('mcr-toast-error')
    expect(toastNode.attributes['data-tone']).toBe('error')
    expect(DEFAULT_TIMEOUT_MS).toBe(6000)
    host.dispose()
    expect(lane.children).toHaveLength(0)
  })
})
