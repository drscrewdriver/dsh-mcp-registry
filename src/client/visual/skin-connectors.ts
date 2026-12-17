/**
 * dsh-mcp-registry — connectors market skin (0.3.82 slice).
 *
 * Turns the connector list into a card grid: status dot (ok / pending / failed),
 * tool-count badge, probe action class, and a failure tint scoped to the single
 * failed card. `applyProbeOutcome` patches one row in place so a failed probe
 * never triggers a full status refresh.
 */
import { CLASS } from '../theme.ts'
import { h, type VNode } from '../shell.ts'
import type { StatusSnapshot } from '../store.ts'
import type { ConnectorRow } from '../views/connectors.ts'
import { CARD_METRICS, cardHeight } from './card.ts'
import { VISUAL, assertNoRawColor } from './tokens.ts'
import type { StyleDocumentLike } from '../theme.ts'

export const SKIN_CONNECTORS_STYLE_ID = 'mcr-v2-skin-connectors-style'

export const SKIN = {
  root: 'mcr_v2_connectors',
  card: 'mcr_v2_connector_card',
  dot: 'mcr_v2_status_dot',
  dotOk: 'mcr_v2_status_dot_ok',
  dotPending: 'mcr_v2_status_dot_pending',
  dotFailed: 'mcr_v2_status_dot_failed',
  toolBadge: 'mcr_v2_tool_badge',
  probeAction: 'mcr_v2_connector_probe',
} as const

export type ConnectorStatus = 'ok' | 'pending' | 'failed'
export type ConnectorViewState = 'loading' | 'error' | 'empty' | 'ready'

/** Success / pending confirmation / failure; unprobed rows count as pending. */
export function connectorStatus(row: ConnectorRow): ConnectorStatus {
  if (row.pendingConfirmation === true) return 'pending'
  if (row.probe && row.probe.ok === true) return 'ok'
  if (row.probe && row.probe.ok === false) return 'failed'
  return 'pending'
}

export function statusDotClass(status: ConnectorStatus): string {
  const tone = status === 'ok' ? SKIN.dotOk : status === 'failed' ? SKIN.dotFailed : SKIN.dotPending
  return `${SKIN.dot} ${tone}`
}

export function connectorToolCount(row: ConnectorRow): number {
  const names = new Set<string>()
  for (const name of row.grantedTools ?? []) names.add(name)
  for (const name of Object.keys(row.toolPermissions ?? {})) names.add(name)
  return names.size
}

export function toolCountBadge(row: ConnectorRow): VNode {
  const count = connectorToolCount(row)
  return h('span', {
    class: SKIN.toolBadge,
    'data-tools': String(count),
    title: String(count),
  }, String(count))
}

/** Four view branches so loading/error/empty are explicit, not vague fallthroughs. */
export function connectorViewState(snapshot: StatusSnapshot<ConnectorRow>): ConnectorViewState {
  const rows = snapshot.rows ?? []
  if (snapshot.loading && rows.length === 0) return 'loading'
  if (snapshot.error && rows.length === 0) return 'error'
  if (rows.length === 0) return 'empty'
  return 'ready'
}

/**
 * Patch exactly one row from a probe outcome. The snapshot revision increments
 * once; every other row keeps its identity. No full status refresh is issued.
 */
export function applyProbeOutcome(
  snapshot: StatusSnapshot<ConnectorRow>,
  id: string,
  outcome: { ok?: unknown; code?: unknown; message?: unknown; latencyMs?: unknown },
): StatusSnapshot<ConnectorRow> {
  const index = snapshot.rows.findIndex((row) => row.id === id)
  if (index < 0) return snapshot
  const row = snapshot.rows[index]!
  const probe = {
    ok: outcome.ok === true,
    ...(typeof outcome.code === 'string' ? { code: outcome.code } : {}),
    ...(typeof outcome.message === 'string' ? { message: outcome.message } : {}),
    ...(typeof outcome.latencyMs === 'number' ? { latencyMs: outcome.latencyMs } : {}),
  }
  const rows = snapshot.rows.slice()
  rows[index] = { ...row, probe }
  return { ...snapshot, rows, revision: snapshot.revision + 1, loading: false }
}

function cloneSkinned(node: VNode, rows: ReadonlyMap<string, ConnectorRow>): VNode {
  const props: Record<string, unknown> = { ...node.props }
  let children: Array<VNode | string> = node.children.map((child) => (typeof child === 'string' ? child : cloneSkinned(child, rows)))
  const classText = typeof props.class === 'string' ? props.class : ''
  const classes = classText.split(/\s+/).filter(Boolean)
  if (props['data-action'] === 'probe') {
    if (!classes.includes(SKIN.probeAction)) classes.push(SKIN.probeAction)
    props.class = classes.join(' ')
  }
  if (classes.includes(CLASS.row) && typeof props['data-row'] === 'string') {
    const row = rows.get(props['data-row'])
    if (row) {
      const status = connectorStatus(row)
      if (!classes.includes(SKIN.card)) classes.push(SKIN.card)
      props.class = classes.join(' ')
      props['data-status'] = status
      const dot = h('span', { class: statusDotClass(status), 'aria-hidden': 'true' })
      children = [dot, ...children]
      const headIndex = children.findIndex((child) =>
        typeof child !== 'string' && String(child.props.class ?? '').split(/\s+/).includes(CLASS.head))
      if (headIndex >= 0) {
        const head = children[headIndex] as VNode
        children[headIndex] = { ...head, children: [...head.children, toolCountBadge(row)] }
      }
    }
  }
  return { ...node, props, children }
}

export function skinConnectors(
  tree: VNode,
  rows: readonly ConnectorRow[],
  snapshot: StatusSnapshot<ConnectorRow>,
): VNode {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const skinned = cloneSkinned(tree, byId)
  return h('div', {
    class: SKIN.root,
    'data-view': 'connectors-skin',
    'data-view-state': connectorViewState(snapshot),
  }, skinned)
}

export function connectorSkinCss(): string {
  const v = VISUAL
  const m = v.motion
  const rules: string[] = []
  const add = (selector: string, body: string): void => { rules.push(`${selector}{${body}}`) }
  add(`.${SKIN.root}`, 'box-sizing:border-box;min-width:0;container-type:inline-size')
  add(`.${SKIN.root} .${CLASS.list}`, `display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:${v.grid.gap}`)
  add(`.${SKIN.card}`, [
    'box-sizing:border-box;position:relative;flex-wrap:wrap;align-items:flex-start;gap:' + v.space[8],
    `min-height:${cardHeight()}px;padding:${CARD_METRICS.paddingY}px ${CARD_METRICS.paddingX}px;border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-radius:${CARD_METRICS.radius}`,
    'background:var(--dsw-alias-bg-layer-1, transparent)',
    `transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing},border-color ${m.hover} ${m.easing}`,
  ].join(';') + ';')
  add(`.${SKIN.card}:hover`, `background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));box-shadow:${v.elevation.e1};border-color:var(--dsw-alias-border-l2, rgba(127,127,127,.35))`)
  add(`.${SKIN.card}[data-status='failed']`, 'border-color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.45));background:var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.10))')
  add(`.${SKIN.dot}`, `box-sizing:border-box;display:inline-block;flex:none;width:8px;height:8px;margin-top:6px;border-radius:${v.radius.pill}`)
  add(`.${SKIN.dotOk}`, 'background:var(--dsw-alias-state-success-primary, rgba(103,194,58,.95))')
  add(`.${SKIN.dotPending}`, 'background:var(--dsw-alias-state-warn-primary, rgba(230,162,60,.95))')
  add(`.${SKIN.dotFailed}`, 'background:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95))')
  add(`.${SKIN.toolBadge}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 ${v.space[6]};margin-left:auto;border-radius:${v.radius.pill};background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.12));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:${v.type.xs};font-weight:${v.weight.semibold};line-height:1`)
  add(`.${SKIN.probeAction}`, `min-height:24px;border-radius:${v.radius.sm}`)
  rules.push(`@container (max-width:959px){.${SKIN.root} .${CLASS.list}{grid-template-columns:repeat(2,minmax(0,1fr))}}`)
  rules.push(`@container (max-width:639px){.${SKIN.root} .${CLASS.list}{grid-template-columns:1fr}}`)
  rules.push(`@supports not (container-type:inline-size){@media (max-width:959px){.${SKIN.root} .${CLASS.list}{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:639px){.${SKIN.root} .${CLASS.list}{grid-template-columns:1fr}}}`)
  return assertNoRawColor(rules.join('\n'))
}

export const CONNECTOR_SKIN_CSS = connectorSkinCss()

const injected = new WeakMap<object, { node: StyleNodeLike; refs: number }>()
interface StyleNodeLike { id?: string; textContent?: string; parentNode?: { removeChild?(node: StyleNodeLike): unknown } }

export function injectSkinConnectorsStyles(doc?: StyleDocumentLike): () => void {
  const host = doc ?? (globalThis as { document?: StyleDocumentLike }).document
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  const key = host as unknown as object
  let live = injected.get(key)
  if (!live) {
    const node = host.createElement('style') as StyleNodeLike
    node.id = SKIN_CONNECTORS_STYLE_ID
    node.textContent = connectorSkinCss()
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
