/**
 * Keyboard affordances for the panel (0.3.69).
 *
 * Rules kept here:
 * 1. **Tabs and search never fight the user's text.** A digit or a bare letter
 *    inside an input, textarea, select or contenteditable is typing, not a
 *    shortcut; only the explicit ⌘/Ctrl chord still reaches the panel.
 * 2. **Esc is layered, and the layers live in the panel.** This module asks one
 *    question (`onEscape`) and stops the moment the panel says it handled the
 *    key: overlay → search → page. It never decides which layer is open.
 * 3. **One binding, one unbind.** `attach` adds exactly one `keydown` listener and
 *    `dispose` removes the same function, so a remount cannot stack handlers.
 */

export const SEARCH_CHORD_KEY = 'k'
/** Tabs are 1..6 in the tab strip order. */
export const TAB_COUNT = 6

export interface KeyTargetLike {
  tagName?: string
  type?: string
  isContentEditable?: boolean
}

export interface KeyEventLike {
  key?: string
  metaKey?: boolean
  ctrlKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
  target?: KeyTargetLike | null
  preventDefault?: () => void
}

const TYPING_TAGS = ['input', 'textarea', 'select']

/** True when the event comes from a field where a bare key means typing. */
export function isTypingTarget(target: KeyEventLike['target']): boolean {
  if (!target || typeof target !== 'object') return false
  if (target.isContentEditable === true) return true
  const tag = typeof target.tagName === 'string' ? target.tagName.toLowerCase() : ''
  return TYPING_TAGS.includes(tag)
}

export interface KeyboardDeps {
  /** Focus the tool-row search box. */
  onFocusSearch: () => void
  /** Switch to tab `index` (0-based, already range-checked). */
  onTab: (index: number) => void
  /** Close one layer; return true when this layer consumed the Esc. */
  onEscape: () => boolean
}

export interface KeyDocLike {
  addEventListener?: (type: string, fn: (event: KeyEventLike) => void) => void
  removeEventListener?: (type: string, fn: (event: KeyEventLike) => void) => void
}

export interface KeyboardBinding {
  /** Returns true when the panel acted on the event. */
  handle: (event: KeyEventLike) => boolean
  /** Add the single keydown listener; no-op when the handle has no addEventListener. */
  attach: (doc: KeyDocLike | null) => void
  dispose: () => void
}

/** Digit pressed with no modifiers → 0-based tab index, or null. */
export function tabIndexFor(event: KeyEventLike): number | null {
  if (event.metaKey === true || event.ctrlKey === true || event.altKey === true) return null
  const key = typeof event.key === 'string' ? event.key : ''
  if (key.length !== 1 || key < '1' || key > '9') return null
  const index = Number(key) - 1
  return index < TAB_COUNT ? index : null
}

export function createKeyboardBindings(deps: KeyboardDeps): KeyboardBinding {
  let bound: KeyDocLike | null = null
  let disposed = false

  function handle(event: KeyEventLike): boolean {
    if (disposed || !event || typeof event !== 'object') return false
    const key = typeof event.key === 'string' ? event.key : ''
    const typing = isTypingTarget(event.target)
    // The explicit chord works from inside a field; nothing else does.
    if (key.toLowerCase() === SEARCH_CHORD_KEY && (event.metaKey === true || event.ctrlKey === true)) {
      if (typing && event.metaKey !== true && event.ctrlKey !== true) return false
      event.preventDefault?.()
      deps.onFocusSearch()
      return true
    }
    if (key === 'Escape') {
      // Esc is always meaningful: close the topmost layer the panel owns.
      if (deps.onEscape()) {
        event.preventDefault?.()
        return true
      }
      return false
    }
    if (typing) return false
    const tab = tabIndexFor(event)
    if (tab === null) return false
    event.preventDefault?.()
    deps.onTab(tab)
    return true
  }

  function onKeydown(event: KeyEventLike): void { handle(event) }

  function attach(doc: KeyDocLike | null): void {
    if (disposed || doc === null || typeof doc?.addEventListener !== 'function') return
    if (bound === doc) return
    if (bound !== null) bound.removeEventListener?.('keydown', onKeydown)
    bound = doc
    doc.addEventListener('keydown', onKeydown)
  }

  function dispose(): void {
    if (disposed) return
    disposed = true
    if (bound !== null) bound.removeEventListener?.('keydown', onKeydown)
    bound = null
  }

  return { handle, attach, dispose }
}
