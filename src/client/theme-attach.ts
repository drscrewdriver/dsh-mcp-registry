/**
 * dsh-mcp-registry — attach the panel stylesheet to the document the panel
 * actually renders into (0.3.73 slice).
 *
 * `injectThemeStyles` shipped with no caller at all, so the page rendered every
 * `.mcr_` class against an empty document: a real host showed 35 styled-class
 * nodes and zero rules (measured on farm lane 0.3.0-rc.2). The fix is a caller,
 * not a new stylesheet: the sheet is refcounted and idempotent, so several
 * panels in one document share one `<style>` node and release it in order.
 *
 * The document is resolved at attach time, softly: a seat can render before the
 * document is reachable, and a renderer test gives its own document-like.
 */
import { injectThemeStyles, type StyleDocumentLike } from './theme.ts'

/** Anything that can hand out a document (the real global or a test stub). */
export interface DocHolder {
  document?: StyleDocumentLike
}

/** The document this render should style: the explicit one, else the global. */
export function resolveDoc(doc?: StyleDocumentLike): StyleDocumentLike | undefined {
  if (doc) return doc
  return (globalThis as DocHolder).document
}

/**
 * Attach the panel stylesheet once for this render.
 *
 * @returns a disposer that releases exactly one reference; safe to call twice,
 *   and a no-op when no document is reachable (headless render).
 */
export function attachTheme(doc?: StyleDocumentLike): () => void {
  const host = resolveDoc(doc)
  if (!host) return () => {}
  let released = false
  let detach: (() => void) | undefined
  try {
    detach = injectThemeStyles(host)
  } catch {
    return () => {}
  }
  return () => {
    if (released) return
    released = true
    try {
      detach?.()
    } catch {
      // A broken release must not keep the node claimed.
    }
  }
}
