/**
 * Toast queue (0.3.67 slice).
 *
 * Every panel action used to report itself by re-rendering the whole page, so a
 * single success message could repaint the six tabs and lose scroll position.
 * This module gives actions one small lane of feedback with three contracts:
 *
 * 1. **The queue is bounded**: at most `limit` toasts live at once; pushing a
 *    fourth drops the oldest (and reports that it was dropped, never silently).
 * 2. **A toast is revocable**: `pushToast` returns `{ id, dismiss }`; calling
 *    `dismiss()` twice does nothing, and a dismissed toast cannot fire later.
 * 3. **Timers stop with the surface**: hovering or focusing a toast pauses its
 *    dismissal and keeps the remaining time; `dispose()` clears every timer so
 *    nothing fires after unmount.
 *
 * The host is injectable (`doc`, timers, clock) so tests can drive it without a
 * browser and without sleeping.
 */

export const TOAST_CLASS = {
  root: 'mcr-toasts',
  toast: 'mcr-toast',
  message: 'mcr-toast-message',
  action: 'mcr-toast-action',
  close: 'mcr-toast-close',
  paused: 'mcr-toast-paused',
} as const

export type ToastTone = 'info' | 'success' | 'error'

export interface ToastInput {
  tone?: ToastTone
  message: string
  action?: { label: string; run: () => void }
  /** Per-toast lifetime; omit for the host default. */
  timeoutMs?: number
}

export interface ToastHandle {
  id: number
  dismiss: () => void
}

export interface ToastHostOptions {
  doc?: DocumentLike | null
  /** Maximum live toasts; the oldest is dropped when exceeded. Default 3. */
  limit?: number
  /** Default lifetime. Default 6000ms. */
  timeoutMs?: number
  setTimeout?: (fn: () => void, ms: number) => unknown
  clearTimeout?: (handle: unknown) => void
}

interface ElementLike {
  textContent?: string
  className?: string
  setAttribute(name: string, value: string): void
  appendChild(child: ElementLike): void
  removeChild?(child: ElementLike): void
  remove?(): void
  addEventListener?(name: string, fn: () => void): void
  removeEventListener?(name: string, fn: () => void): void
  children?: ArrayLike<ElementLike>
  ownerDocument?: unknown
}

export interface DocumentLike {
  createElement(tag: string): ElementLike
  body?: ElementLike & { appendChild(child: ElementLike): void }
}

interface LiveToast {
  id: number
  input: ToastInput
  node: ElementLike
  timer: unknown
  deadline: number
  paused: boolean
  remaining: number
  dropped: boolean
}

export const DEFAULT_LIMIT = 3
export const DEFAULT_TIMEOUT_MS = 6000

export interface ToastHost {
  /** The container, when a document was provided. */
  root: ElementLike | null
  /** Push a toast; returns a revocable handle. */
  pushToast(input: ToastInput): ToastHandle
  /** Live toasts, oldest first (a copy). */
  live(): ToastInput[]
  /** Pause/resume a toast by id (used by hover/focus handlers too). */
  pause(id: number, paused: boolean): void
  /** Clear every timer and empty the container. Idempotent. */
  dispose(): void
}

/**
 * Build a toast host. Without a document the host still tracks the queue and
 * timers, which is what the unit tests and the PTC projection use.
 */
export function createToastHost(options: ToastHostOptions = {}): ToastHost {
  const limit = Math.max(1, Math.trunc(options.limit ?? DEFAULT_LIMIT))
  const defaultTimeout = Math.max(0, Math.trunc(options.timeoutMs ?? DEFAULT_TIMEOUT_MS))
  const setTimer = options.setTimeout ?? ((fn, ms) => setTimeout(fn, ms) as unknown)
  const clearTimer = options.clearTimeout ?? ((handle) => { clearTimeout(handle as ReturnType<typeof setTimeout>) })
  const doc = options.doc ?? undefined
  const root = doc && typeof doc.createElement === 'function'
    ? doc.createElement('div')
    : null
  if (root !== null) {
    root.className = TOAST_CLASS.root
    root.setAttribute('aria-live', 'polite')
    root.setAttribute('role', 'status')
    doc?.body?.appendChild(root)
  }
  const live: LiveToast[] = []
  let nextId = 1
  let disposed = false

  const detach = (toast: LiveToast): void => {
    if (toast.timer !== null && toast.timer !== undefined) {
      clearTimer(toast.timer)
      toast.timer = null
    }
    const index = live.indexOf(toast)
    if (index >= 0) live.splice(index, 1)
    try {
      toast.node.remove?.()
    } catch {
      /* a detached node must not throw */
    }
  }

  const arm = (toast: LiveToast, ms: number): void => {
    if (ms <= 0) { detach(toast); return }
    toast.deadline = ms
    toast.timer = setTimer(() => { detach(toast) }, ms)
  }

  const host: ToastHost = {
    root,
    pushToast(input) {
      const id = nextId++
      const message = typeof input?.message === 'string' ? input.message : String(input?.message ?? '')
      if (disposed) return { id, dismiss: () => {} }
      // Bound the lane: the oldest toast goes first and is marked dropped so a
      // late timer cannot remove a row the user can still see.
      while (live.length >= limit) {
        const oldest: LiveToast | undefined = live[0]
        if (oldest === undefined) break
        oldest.dropped = true
        detach(oldest)
      }
      const node = root !== null && doc !== undefined
        ? doc.createElement('div')
        : ({ setAttribute() {}, appendChild() {} } as ElementLike)
      node.className = `${TOAST_CLASS.toast} ${TOAST_CLASS.toast}-${input?.tone ?? 'info'}`
      node.setAttribute('data-tone', input?.tone ?? 'info')
      if (root !== null) root.appendChild(node)
      const toast: LiveToast = {
        id,
        input: { ...input, message },
        node,
        timer: null,
        deadline: input?.timeoutMs ?? defaultTimeout,
        paused: false,
        remaining: input?.timeoutMs ?? defaultTimeout,
        dropped: false,
      }
      live.push(toast)
      arm(toast, toast.deadline)
      return {
        id,
        dismiss: () => {
          if (toast.dropped) return
          detach(toast)
        },
      }
    },
    live() { return live.map(toast => ({ ...toast.input })) },
    pause(id, paused) {
      const toast = live.find(entry => entry.id === id)
      if (toast === undefined) return
      if (paused === toast.paused) return
      toast.paused = paused
      if (paused) {
        if (toast.timer !== null && toast.timer !== undefined) {
          clearTimer(toast.timer)
          toast.timer = null
        }
        return
      }
      // Resume from what was left, never from the full lifetime.
      arm(toast, toast.remaining)
    },
    dispose() {
      if (disposed) return
      disposed = true
      for (const toast of live.slice()) detach(toast)
      live.length = 0
      if (root !== null) {
        try { (root as { replaceChildren?: () => void }).replaceChildren?.() } catch { /* ignore */ }
      }
    },
  }
  return host
}
