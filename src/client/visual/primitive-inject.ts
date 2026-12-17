/**
 * dsh-mcp-registry — primitive stylesheet injection (0.3.93 slice).
 *
 * The stylesheet itself lives in primitives.ts; this module owns its document
 * lifecycle so market buttons get the shared rules without duplicate nodes.
 */
import type { StyleDocumentLike } from '../theme.ts'
import { primitivesCss } from './primitives.ts'

export const PRIMITIVES_STYLE_ID = 'mcr-v2-primitives-style'

const injected = new WeakMap<object, { node: StyleNodeLike; refs: number }>()
interface StyleNodeLike { id?: string; textContent?: string; parentNode?: { removeChild?(node: StyleNodeLike): unknown } }

/** Inject the primitive stylesheet once per document; disposers are idempotent and ref-counted. */
export function injectPrimitivesStyles(doc?: StyleDocumentLike): () => void {
  const host = doc ?? (globalThis as { document?: StyleDocumentLike }).document
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  const key = host as unknown as object
  let live = injected.get(key)
  if (!live) {
    const node = host.createElement('style') as StyleNodeLike
    node.id = PRIMITIVES_STYLE_ID
    node.textContent = primitivesCss()
    host.head.appendChild(node)
    live = { node, refs: 0 }
    injected.set(key, live)
  }
  const record = live
  record.refs += 1
  let released = false
  return () => {
    if (released) return
    released = true
    record.refs -= 1
    if (record.refs > 0) return
    injected.delete(key)
    try {
      const parent = record.node.parentNode
      if (parent && typeof parent.removeChild === 'function') parent.removeChild(record.node)
    } catch { /* document gone */ }
  }
}
