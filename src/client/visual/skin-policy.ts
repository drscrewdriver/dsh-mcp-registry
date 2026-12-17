/**
 * dsh-mcp-registry — policy console skin (0.3.86 slice).
 *
 * Three policy groups (Connection / Server / Tool) with consistent indent
 * levels, preview box and a rollback/discard button with a pure disabled rule.
 */
import { CLASS } from '../theme.ts'
import { h, type VNode } from '../shell.ts'
import type { StyleDocumentLike } from '../theme.ts'
import type { LayerScope } from '../views/policy.ts'
import { VISUAL, assertNoRawColor } from './tokens.ts'

export const SKIN_POLICY_STYLE_ID = 'mcr-v2-skin-policy-style'

export const SKIN_POLICY = {
  root: 'mcr_v2_policy',
  card: 'mcr_v2_policy_card',
  layerGroup: 'mcr_v2_layer_group',
  layerItem: 'mcr_v2_layer_item',
  preview: 'mcr_v2_policy_preview',
  actions: 'mcr_v2_policy_actions',
  rollback: 'mcr_v2_policy_rollback',
} as const

export const POLICY_GROUPS: readonly LayerScope[] = ['connection', 'server', 'tool']

/** Consistent indentation for the three layers: connection 0, server 12, tool 24. */
export function layerIndent(scope: string): number {
  if (scope === 'connection') return 0
  if (scope === 'server') return 12
  if (scope === 'tool') return 24
  return 0
}

export function groupPolicyLayers<T extends { scope: string }>(layers: readonly T[]): T[] {
  const order = (scope: string): number => {
    const at = POLICY_GROUPS.indexOf(scope as LayerScope)
    return at < 0 ? POLICY_GROUPS.length : at
  }
  return layers
    .map((layer, index) => ({ layer, index, order: order(layer.scope) }))
    .sort((a, b) => (a.order - b.order) || (a.index - b.index))
    .map((entry) => entry.layer)
}

/** Discard/rollback is available only when there is a dirty draft and nothing is saving. */
export function rollbackDisabled(state: { dirty?: boolean; saving?: boolean; previewLoading?: boolean } = {}): boolean {
  return state.saving === true || state.previewLoading === true || state.dirty !== true
}

export function renderLayerGroups(): VNode {
  return h('div', { class: SKIN_POLICY.layerGroup },
    ...POLICY_GROUPS.map((scope) => h('span', {
      class: `${SKIN_POLICY.layerItem} mcr_v2_layer_indent_${layerIndent(scope) / 12}`,
      'data-scope': scope,
      style: `margin-left:${layerIndent(scope)}px`,
    }, scope === 'connection' ? 'Connection' : scope === 'server' ? 'Server' : 'Tool')),
  )
}

function cloneNode(node: VNode | string, state: { dirty?: boolean; saving?: boolean; previewLoading?: boolean }): VNode | string {
  if (typeof node === 'string') return node
  const props: Record<string, unknown> = { ...node.props }
  const classes = String(props.class ?? '').split(/\s+/).filter(Boolean)
  let children = node.children.map((child) => cloneNode(child, state))
  if (typeof props['data-id'] === 'string' && classes.includes(CLASS.row)) {
    if (!classes.includes(SKIN_POLICY.card)) classes.push(SKIN_POLICY.card)
    props.class = classes.join(' ')
  }
  if (typeof props['data-editor'] === 'string') {
    children = [renderLayerGroups(), ...children]
  }
  if (props['data-preview'] === 'true') {
    if (!classes.includes(SKIN_POLICY.preview)) classes.push(SKIN_POLICY.preview)
    props.class = classes.join(' ')
  }
  if (classes.includes(CLASS.actions)) {
    if (!classes.includes(SKIN_POLICY.actions)) classes.push(SKIN_POLICY.actions)
    props.class = classes.join(' ')
    children = children.map((child) => {
      if (typeof child === 'string' || child.props['data-action'] !== 'discard') return child
      const discProps = { ...child.props }
      const cls = String(discProps.class ?? '')
      if (!cls.split(/\s+/).includes(SKIN_POLICY.rollback)) discProps.class = `${cls} ${SKIN_POLICY.rollback}`.trim()
      if (rollbackDisabled(state)) {
        discProps['disabled'] = true
        discProps['aria-disabled'] = 'true'
      }
      return { ...child, props: discProps }
    })
  }
  return { ...node, props, children }
}

export function skinPolicy(tree: VNode, state: { dirty?: boolean; saving?: boolean; previewLoading?: boolean } = {}): VNode {
  return h('div', { class: SKIN_POLICY.root, 'data-view': 'policy-skin' }, cloneNode(tree, state) as VNode)
}

export function policySkinCss(): string {
  const v = VISUAL
  const m = v.motion
  const rules: string[] = []
  const add = (selector: string, body: string): void => { rules.push(`${selector}{${body}}`) }
  add(`.${SKIN_POLICY.root}`, 'box-sizing:border-box;min-width:0;container-type:inline-size')
  add(`.${SKIN_POLICY.card}`, `box-sizing:border-box;padding:${v.space[12]} ${v.space[16]};border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-radius:${v.radius.md};background:var(--dsw-alias-bg-layer-1, transparent);transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing}`)
  add(`.${SKIN_POLICY.card}:hover`, `background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));box-shadow:${v.elevation.e1}`)
  add(`.${SKIN_POLICY.layerGroup}`, `display:flex;flex-wrap:wrap;align-items:center;gap:${v.space[8]};margin-bottom:${v.space[8]}`)
  add(`.${SKIN_POLICY.layerItem}`, `box-sizing:border-box;display:inline-flex;align-items:center;height:22px;padding:0 ${v.space[8]};border-radius:${v.radius.pill};border:1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35));font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))`)
  add('.mcr_v2_layer_indent_0', 'margin-left:0')
  add('.mcr_v2_layer_indent_1', 'margin-left:12px')
  add('.mcr_v2_layer_indent_2', 'margin-left:24px')
  add(`.${SKIN_POLICY.preview}`, `box-sizing:border-box;display:flex;flex-direction:column;gap:${v.space[6]};padding:${v.space[12]};border:1px dashed var(--dsw-alias-border-l2, rgba(127,127,127,.35));border-radius:${v.radius.sm};background:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.06))`)
  add(`.${SKIN_POLICY.actions}`, `display:flex;justify-content:flex-end;align-items:center;gap:${v.space[8]};margin-top:${v.space[8]}`)
  add(`.${SKIN_POLICY.rollback}[disabled]`, 'opacity:.5;cursor:not-allowed')
  rules.push(`@container (max-width:639px){.${SKIN_POLICY.card}{padding:${v.space[12]}}}`)
  rules.push(`@media (prefers-reduced-motion:reduce){.${SKIN_POLICY.card}{transition-duration:${m.reduce}}}`)
  return assertNoRawColor(rules.join('\n'))
}

export const POLICY_SKIN_CSS = policySkinCss()

const injected = new WeakMap<object, { node: StyleNodeLike; refs: number }>()
interface StyleNodeLike { id?: string; textContent?: string; parentNode?: { removeChild?(node: StyleNodeLike): unknown } }

export function injectSkinPolicyStyles(doc?: StyleDocumentLike): () => void {
  const host = doc ?? (globalThis as { document?: StyleDocumentLike }).document
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  const key = host as unknown as object
  let live = injected.get(key)
  if (!live) {
    const node = host.createElement('style') as StyleNodeLike
    node.id = SKIN_POLICY_STYLE_ID
    node.textContent = policySkinCss()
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
