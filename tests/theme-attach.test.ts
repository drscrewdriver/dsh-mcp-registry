import { describe, expect, it } from 'vitest'
import { attachTheme, resolveDoc } from '../src/client/theme-attach.ts'
import { STYLE_ID, THEME_STYLES, type StyleDocumentLike } from '../src/client/theme.ts'

interface StyleNode {
  tag: string
  id: string
  textContent: string
  parentNode: unknown
  remove: () => void
}

/** A document that records the style nodes appended to its head. */
function fakeDoc() {
  const nodes: StyleNode[] = []
  const head = {
    appendChild(node: StyleNode): StyleNode {
      node.parentNode = head
      nodes.push(node)
      return node
    },
    removeChild(node: StyleNode): StyleNode {
      const at = nodes.indexOf(node)
      if (at >= 0) nodes.splice(at, 1)
      return node
    },
  }
  const doc = {
    head,
    createElement(tag: string): StyleNode {
      return {
        tag,
        id: "-",
        textContent: '',
        parentNode: null,
        remove() {
          const at = nodes.indexOf(node)
          if (at >= 0) nodes.splice(at, 1)
        },
      }
    },
    getElementById(id: string): StyleNode | null {
      return nodes.find((node) => node.id === id) ?? null
    },
  }
  const node: StyleNode = { tag: "", id: "-", textContent: "", parentNode: null, remove() {} }
  void node
  return { doc: doc as unknown as StyleDocumentLike, nodes }
}

describe('attachTheme — the panel stylesheet reaches the document', () => {
  it('appends one style node carrying the whole sheet', () => {
    const { doc, nodes } = fakeDoc()
    const detach = attachTheme(doc)
    expect(nodes).toHaveLength(1)
    expect(nodes[0]!.id).toBe(STYLE_ID)
    expect(nodes[0]!.textContent).toBe(THEME_STYLES)
    expect(String(nodes[0]!.textContent)).toContain('.mcr_root')
    detach()
    expect(nodes).toHaveLength(0)
  })

  it('shares one node across panels and releases it in order', () => {
    const { doc, nodes } = fakeDoc()
    const first = attachTheme(doc)
    const second = attachTheme(doc)
    expect(nodes).toHaveLength(1)
    first()
    // One panel gone, the other still styles itself.
    expect(nodes).toHaveLength(1)
    second()
    expect(nodes).toHaveLength(0)
  })

  it('is idempotent per handle, so a double destroy cannot release twice', () => {
    const { doc, nodes } = fakeDoc()
    const detach = attachTheme(doc)
    const keep = attachTheme(doc)
    detach()
    detach()
    expect(nodes).toHaveLength(1)
    keep()
    expect(nodes).toHaveLength(0)
  })

  it('does nothing when no document is reachable or it has no head', () => {
    const { doc } = fakeDoc()
    const noHead = { createElement: doc.createElement } as unknown as StyleDocumentLike
    expect(() => attachTheme(noHead)()).not.toThrow()
    expect(() => attachTheme(undefined)()).not.toThrow()
  })
})

describe('resolveDoc', () => {
  it('prefers the document handed to the render', () => {
    const { doc } = fakeDoc()
    expect(resolveDoc(doc)).toBe(doc)
  })

  it('falls back to the global document, and reports absence honestly', () => {
    const { doc } = fakeDoc()
    const host = globalThis as { document?: StyleDocumentLike }
    const before = host.document
    host.document = doc
    try {
      expect(resolveDoc()).toBe(doc)
    } finally {
      host.document = before
    }
  })
})
