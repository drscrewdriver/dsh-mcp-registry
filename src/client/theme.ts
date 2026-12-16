/**
 * dsh-mcp-registry — panel design tokens (0.3.51 slice).
 *
 * One injected stylesheet, one class vocabulary, zero bare colours: every
 * colour resolves through a `--dsw-alias-*` token with a neutral fallback for
 * hosts that do not define it. Views read these class names (`.mcr_*`)
 * instead of inline style objects so dark mode, focus rings and container
 * queries come for free.
 */

export const PREFIX = 'mcr'

/** Class vocabulary for the panel shell (all prefixed `mcr_`). */
export const CLASS = {
  root: 'mcr_root',
  header: 'mcr_header',
  title: 'mcr_title',
  sub: 'mcr_sub',
  tabbar: 'mcr_tabbar',
  tab: 'mcr_tab',
  toolbar: 'mcr_toolbar',
  search: 'mcr_search',
  chip: 'mcr_chip',
  list: 'mcr_list',
  row: 'mcr_row',
  badge: 'mcr_badge',
  empty: 'mcr_empty',
  body: 'mcr_body',
  scroll: 'mcr_scroll',
  narrow: 'mcr_narrow',
  head: 'mcr_head',
  icon: 'mcr_icon',
  tabActive: 'mcr_tab_active',
  tabLabel: 'mcr_tab_label',
  tabIcon: 'mcr_tab_icon',
  count: 'mcr_tab_count',
  close: 'mcr_close',
  actions: 'mcr_actions',
  state: 'mcr_state',
  stateMsg: 'mcr_state_msg',
  stateHint: 'mcr_state_hint',
  retry: 'mcr_retry',
  spin: 'mcr_spin',
} as const

export type ClassName = (typeof CLASS)[keyof typeof CLASS]

/** Five semantic tones shared by rows, tabs and diagnostics. */
export const STATUS_TONE = {
  ok: {
    color: 'var(--dsw-alias-state-success-primary, rgba(103,194,58,.95))',
    bg: 'var(--dsw-alias-state-success-tertiary, rgba(103,194,58,.14))',
    border: 'var(--dsw-alias-state-success-primary, rgba(103,194,58,.55))',
  },
  warn: {
    color: 'var(--dsw-alias-state-warn-primary, rgba(230,162,60,.95))',
    bg: 'var(--dsw-alias-state-warn-tertiary, rgba(230,162,60,.14))',
    border: 'var(--dsw-alias-state-warn-primary, rgba(230,162,60,.55))',
  },
  err: {
    color: 'var(--dsw-alias-state-error-primary, rgba(245,108,108,.95))',
    bg: 'var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.14))',
    border: 'var(--dsw-alias-state-error-primary, rgba(245,108,108,.55))',
  },
  idle: {
    color: 'var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))',
    bg: 'var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08))',
    border: 'var(--dsw-alias-border-l2, rgba(127,127,127,.35))',
  },
  info: {
    color: 'var(--dsw-alias-state-business-primary, rgba(64,158,255,.95))',
    bg: 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,.06))',
    border: 'var(--dsw-alias-state-business-primary, rgba(64,158,255,.45))',
  },
} as const

export type StatusTone = keyof typeof STATUS_TONE

/** Minimal document surface this module needs (tests pass a fake). */
export interface StyleDocumentLike {
  head?: { appendChild(node: any): any; removeChild?(node: any): any }
  createElement(tag: string): any
  getElementById?(id: string): any
}

export const STYLE_ID = 'mcr-panel-theme'

const SHEET: readonly string[] = [
  ".mcr_root{box-sizing:border-box;container-type:inline-size;display:flex;flex-direction:column;min-height:0;height:100%;gap:8px;padding:12px 14px;color:var(--dsw-alias-label-primary,inherit);background:var(--dsw-alias-bg-base,transparent);font:inherit;font-size:13px;line-height:1.5}",
  ".mcr_header{box-sizing:border-box;display:flex;align-items:flex-start;gap:8px;min-width:0}",
  ".mcr_title{margin:0;font-size:15px;font-weight:600;line-height:1.3;color:var(--dsw-alias-label-primary,inherit);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".mcr_sub{margin:0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));overflow:hidden;text-overflow:ellipsis}",
  ".mcr_tabbar{box-sizing:border-box;display:flex;align-items:center;gap:4px;min-width:0;border-bottom:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.25));padding-bottom:2px}",
  ".mcr_tab{box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;font:inherit;font-size:12px;color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9));cursor:pointer;white-space:nowrap}",
  ".mcr_tab:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.1))}",
  ".mcr_tab[aria-selected=true]{color:var(--dsw-alias-label-primary,inherit);font-weight:600;background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06));box-shadow:inset 0 -2px 0 var(--dsw-alias-brand-primary,rgba(127,127,127,.5))}",
  ".mcr_tab:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary,rgba(127,127,127,.6)));outline-offset:2px}",
  ".mcr_toolbar{box-sizing:border-box;display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}",
  ".mcr_search{box-sizing:border-box;flex:1 1 160px;min-width:0;height:28px;padding:0 10px;font:inherit;font-size:12px;color:var(--dsw-alias-label-primary,inherit);border-radius:var(--dsw-radius-sm,8px);border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));background:var(--dsw-alias-bg-module-platform,rgba(127,127,127,.08))}",
  ".mcr_chip{box-sizing:border-box;display:inline-flex;align-items:center;gap:4px;flex:none;height:24px;padding:0 8px;white-space:nowrap;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));border-radius:999px;background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06));color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9));font:inherit;font-size:12px;cursor:pointer}",
  ".mcr_chip[aria-pressed=true]{color:var(--dsw-alias-label-primary,inherit);font-weight:600;background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));box-shadow:inset 0 0 0 1px var(--dsw-alias-button-ghost-active-border,transparent)}",
  ".mcr_chip:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary,rgba(127,127,127,.6)));outline-offset:2px}",
  ".mcr_list{box-sizing:border-box;display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none;min-width:0}",
  ".mcr_row{box-sizing:border-box;display:flex;align-items:center;gap:8px;min-width:0;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.2));border-radius:var(--dsw-radius-lg,10px);background:var(--dsw-alias-bg-layer-1,transparent);cursor:pointer}",
  ".mcr_row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.1))}",
  ".mcr_row:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary,rgba(127,127,127,.6)));outline-offset:2px}",
  ".mcr_badge{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-on-color,var(--dsw-alias-bg-base,transparent));background:var(--dsw-alias-brand-primary,rgba(127,127,127,.6))}",
  ".mcr_badge:empty{display:none}",
  ".mcr_empty{box-sizing:border-box;display:flex;flex-direction:column;gap:4px;padding:16px 8px;text-align:center;font-size:12px;color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8))}",
  ".mcr_body{box-sizing:border-box;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:8px}",
  ".mcr_scroll{box-sizing:border-box;flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding-right:2px}",
  "@container (max-width:640px){.mcr_root{padding:10px}.mcr_tabbar{gap:2px}.mcr_tab{padding:0 6px;font-size:11px}.mcr_list{flex-direction:column}.mcr_row{padding:8px}}",
  "@supports not (container-type:inline-size){@media (max-width:640px){.mcr_root{padding:10px}.mcr_tabbar{gap:2px}.mcr_tab{padding:0 6px;font-size:11px}.mcr_list{flex-direction:column}.mcr_row{padding:8px}}}",
  ".mcr_narrow{padding:10px}",
  ".mcr_head{box-sizing:border-box;display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}",
  ".mcr_icon{display:inline-flex;align-items:center;justify-content:center;font-size:13px;line-height:1;color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9))}",
  ".mcr_tab_active{color:var(--dsw-alias-label-primary,inherit);background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.10));font-weight:600;box-shadow:inset 0 -2px 0 var(--dsw-alias-state-business-primary,rgba(64,158,255,.9))}",
  ".mcr_tab_label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".mcr_narrow .mcr_tab_label{display:none}",
  ".mcr_narrow .mcr_tab_icon{gap:0;padding:0 6px}",
  ".mcr_tab_count{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:8px;font-size:10px;font-weight:600;line-height:1;color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9));background:var(--dsw-alias-bg-module-platform,rgba(127,127,127,.12))}",
  ".mcr_close{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;flex:0 0 auto;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));font:inherit;cursor:pointer}",
  ".mcr_close:hover{background:var(--dsw-alias-bg-module-platform,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,inherit)}",
  ".mcr_actions{box-sizing:border-box;display:flex;align-items:center;gap:4px;margin-left:auto;flex:0 0 auto}",
  ".mcr_state{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:96px;padding:24px 12px;text-align:center}",
  ".mcr_state_msg{margin:0;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9))}",
  ".mcr_state_hint{margin:0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8))}",
  ".mcr_retry{box-sizing:border-box;height:26px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary,inherit);font:inherit;font-size:12px;cursor:pointer}",
  ".mcr_retry:hover{background:var(--dsw-alias-bg-module-platform,rgba(127,127,127,.12))}",
  ".mcr_spin{box-sizing:border-box;width:16px;height:16px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));border-top-color:var(--dsw-alias-state-business-primary,rgba(64,158,255,.9));animation:mcr_spin .9s linear infinite}",
  "@keyframes mcr_spin{to{transform:rotate(360deg)}}",
  "@media (prefers-reduced-motion:reduce){.mcr_spin{animation:none}}",
]

/** The full stylesheet as one string (exported for assertions). */
export const THEME_STYLES = SHEET.join('')

type Injected = { node: any; refs: number }
const injected = new WeakMap<object, Injected>()

/**
 * Inject the panel stylesheet once per document (idempotent).
 * @param doc - Document-like host; defaults to the global document.
 * @returns disposer that removes the stylesheet after the last reference.
 */
export function injectThemeStyles(doc?: StyleDocumentLike): () => void {
  const host = (doc ?? (globalThis as any).document) as StyleDocumentLike | undefined
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  const key = host as unknown as object
  let live = injected.get(key)
  if (!live) {
    const node = host.createElement('style')
    node.id = STYLE_ID
    node.textContent = THEME_STYLES
    host.head.appendChild(node)
    live = { node, refs: 0 }
    injected.set(key, live)
  }
  const record = live
  record.refs += 1
  let done = false
  return () => {
    if (done) return
    done = true
    record.refs -= 1
    if (record.refs > 0) return
    injected.delete(key)
    removeNode(host, record.node)
  }
}

function removeNode(host: StyleDocumentLike, node: any): void {
  if (typeof node?.remove === 'function') { node.remove(); return }
  if (node?.parentNode && typeof node.parentNode.removeChild === 'function') { node.parentNode.removeChild(node); return }
  host.head?.removeChild?.(node)
}