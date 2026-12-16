import { describe, expect, it } from 'vitest'
import { CLASS, STATUS_TONE, STYLE_ID, THEME_STYLES, injectThemeStyles } from '../src/client/theme.ts'

interface FakeNode {
  tagName: string
  id: string
  textContent: string
  parentNode: FakeNode | null
  remove(): void
}

interface FakeHead extends FakeNode {
  children: FakeNode[]
  appendChild(node: FakeNode): FakeNode
  removeChild(node: FakeNode): FakeNode
}

function fakeDocument() {
  const head: FakeHead = {
    tagName: 'head',
    id: '',
    textContent: '',
    parentNode: null,
    remove() { /* fake head is never detached */ },
    children: [] as FakeNode[],
    appendChild(node: FakeNode) {
      node.parentNode = head
      head.children.push(node)
      return node
    },
    removeChild(node: FakeNode) {
      head.children = head.children.filter((child: FakeNode) => child !== node)
      node.parentNode = null
      return node
    },
  }
  const doc = {
    head,
    createElement(tag: string): FakeNode {
      const node: FakeNode = { tagName: tag, id: '', textContent: '', parentNode: null, remove() { head.removeChild(node) } }
      return node
    },
  }
  return { doc, head }
}

describe('theme stylesheet', () => {
  it('carries no bare hex or loose rgb literal (tokens only)', () => {
    expect(THEME_STYLES).not.toMatch(/#[0-9a-fA-F]{3,8}/)
    const rgba = THEME_STYLES.match(/rgba\(/g) ?? []
    const fallbacks = THEME_STYLES.match(/,\s*rgba\(/g) ?? []
    expect(rgba.length).toBeGreaterThan(0)
    expect(fallbacks).toHaveLength(rgba.length)
  })

  it('defines every class in the vocabulary', () => {
    for (const name of Object.values(CLASS)) expect(THEME_STYLES).toContain('.' + name)
  })

  it('carries a container query plus the @supports media fallback', () => {
    expect(THEME_STYLES).toContain('container-type:inline-size')
    expect(THEME_STYLES).toContain('@container (max-width:640px)')
    expect(THEME_STYLES).toContain('@supports not (container-type:inline-size)')
    expect(THEME_STYLES).toContain('@media (max-width:640px)')
  })

  it('normalises box sizing and hides empty count badges', () => {
    expect(THEME_STYLES).toContain('box-sizing:border-box')
    expect(THEME_STYLES).toContain('.mcr_badge:empty{display:none}')
  })

  it('maps every status tone to a --dsw-alias token', () => {
    for (const tone of Object.values(STATUS_TONE)) {
      expect(tone.color).toContain('var(--dsw-alias-')
      expect(tone.bg).toContain('var(--dsw-alias-')
      expect(tone.border).toContain('var(--dsw-alias-')
    }
  })
})

describe('injectThemeStyles', () => {
  it('is idempotent and removes the sheet only after the last disposer', () => {
    const { doc, head } = fakeDocument()
    const a = injectThemeStyles(doc)
    const b = injectThemeStyles(doc)
    expect(head.children).toHaveLength(1)
    const sheet = head.children[0]
    expect(sheet?.id).toBe(STYLE_ID)
    expect(sheet?.textContent).toBe(THEME_STYLES)
    a()
    expect(head.children).toHaveLength(1)
    b()
    expect(head.children).toHaveLength(0)
  })

  it('disposers are idempotent and a later inject re-adds the sheet', () => {
    const { doc, head } = fakeDocument()
    const dispose = injectThemeStyles(doc)
    dispose()
    dispose()
    expect(head.children).toHaveLength(0)
    const again = injectThemeStyles(doc)
    expect(head.children).toHaveLength(1)
    again()
    expect(head.children).toHaveLength(0)
  })

  it('returns a no-op disposer without a document', () => {
    const dispose = injectThemeStyles(undefined)
    expect(typeof dispose).toBe('function')
    expect(() => dispose()).not.toThrow()
  })
})