import { describe, expect, it, vi } from 'vitest'

import {
  TAB_COUNT,
  createKeyboardBindings,
  isTypingTarget,
  tabIndexFor,
  type KeyDocLike,
  type KeyEventLike,
} from '../src/client/keyboard.js'

interface KeyInput { key: string; metaKey?: boolean; ctrlKey?: boolean; target?: KeyEventLike['target'] }

function press(deps: Parameters<typeof createKeyboardBindings>[0], input: KeyInput) {
  const event = { ...input, preventDefault: vi.fn() } as KeyEventLike & { preventDefault: ReturnType<typeof vi.fn> }
  return { handled: createKeyboardBindings(deps).handle(event), prevented: event.preventDefault }
}

function fakeDoc() {
  const listeners = new Map<string, (event: KeyEventLike) => void>()
  const doc: KeyDocLike = {
    addEventListener: (type, fn) => { listeners.set(type, fn) },
    removeEventListener: (type) => { listeners.delete(type) },
  }
  return { doc, listeners }
}

describe('keyboard — the Esc ladder', () => {
  it('closes one layer per press, in the order the panel reports', () => {
    const calls: string[] = []
    const answered = [true, true, false]
    const deps = {
      onFocusSearch: vi.fn(),
      onTab: vi.fn(),
      onEscape: () => { calls.push('esc'); return answered[calls.length - 1] === true },
    }
    expect(press(deps, { key: 'Escape' }).handled).toBe(true) // overlay
    expect(press(deps, { key: 'Escape' }).handled).toBe(true) // search
    // Third press: nothing left to close, so the page keeps the key.
    expect(press(deps, { key: 'Escape' }).handled).toBe(false)
    expect(calls).toHaveLength(3)
    expect(deps.onTab).not.toHaveBeenCalled()
  })
})

describe('keyboard — typing is not a shortcut', () => {
  it('leaves bare keys to a field, but still honours the explicit chord', () => {
    const focus = vi.fn()
    const tab = vi.fn()
    const deps = { onFocusSearch: focus, onTab: tab, onEscape: () => false }
    const input = { tagName: 'INPUT' }
    expect(isTypingTarget(input)).toBe(true)
    expect(isTypingTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true)
    expect(isTypingTarget({ tagName: 'BUTTON' })).toBe(false)
    expect(press(deps, { key: '2', target: input }).handled).toBe(false)
    expect(press(deps, { key: 'k', target: input }).handled).toBe(false)
    expect(press(deps, { key: 'k', ctrlKey: true, target: input }).handled).toBe(true)
    expect(press(deps, { key: 'k', metaKey: true }).handled).toBe(true)
    expect(focus).toHaveBeenCalledTimes(2)
    expect(tab).not.toHaveBeenCalled()
  })
})

describe('keyboard — tabs and disposal', () => {
  it('maps 1..6 to tabs and refuses keys it does not own', () => {
    expect(tabIndexFor({ key: '1' })).toBe(0)
    expect(tabIndexFor({ key: String(TAB_COUNT) })).toBe(TAB_COUNT - 1)
    expect(tabIndexFor({ key: '7' })).toBeNull()
    expect(tabIndexFor({ key: '1', ctrlKey: true })).toBeNull()
    const tab = vi.fn()
    const deps = { onFocusSearch: vi.fn(), onTab: tab, onEscape: () => false }
    expect(press(deps, { key: '3' }).handled).toBe(true)
    expect(tab).toHaveBeenCalledWith(2)
    expect(press(deps, { key: 'x' }).handled).toBe(false)
  })

  it('adds exactly one listener and removes the same one on dispose', () => {
    const { doc, listeners } = fakeDoc()
    const tab = vi.fn()
    const binding = createKeyboardBindings({ onFocusSearch: vi.fn(), onTab: tab, onEscape: () => false })
    binding.attach(doc)
    binding.attach(doc)
    expect(listeners.size).toBe(1)
    listeners.get('keydown')!({ key: '2' })
    expect(tab).toHaveBeenCalledWith(1)
    binding.dispose()
    expect(listeners.size).toBe(0)
    expect(binding.handle({ key: '3' })).toBe(false)
    expect(tab).toHaveBeenCalledTimes(1)
  })
})
