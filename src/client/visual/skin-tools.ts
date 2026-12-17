/**
 * dsh-mcp-registry — tools search skin (0.3.84 slice).
 *
 * Cardifies tool search results and renders a cycle-safe parameter tree up to
 * three nested levels with indentation levels and required markers. Missing
 * fields render as an em dash instead of disappearing.
 */
import { CLASS } from '../theme.ts'
import { h, type VNode } from '../shell.ts'
import type { StyleDocumentLike } from '../theme.ts'
import type { ToolRow } from '../views/tools.ts'
import { CARD_METRICS, cardHeight } from './card.ts'
import { VISUAL, assertNoRawColor } from './tokens.ts'

export const SKIN_TOOLS_STYLE_ID = 'mcr-v2-skin-tools-style'
export const PARAM_MAX_DEPTH = 3

export const SKIN_TOOLS = {
  root: 'mcr_v2_tools',
  card: 'mcr_v2_tool_card',
  paramTree: 'mcr_v2_param_tree',
  param: 'mcr_v2_param',
  paramName: 'mcr_v2_param_name',
  paramType: 'mcr_v2_param_type',
  paramDesc: 'mcr_v2_param_desc',
  required: 'mcr_v2_param_required',
  cycle: 'mcr_v2_param_cycle',
  missing: 'mcr_v2_param_missing',
} as const

export interface ParamNode {
  name: string
  type: string
  description: string
  required: boolean
  level: number
  missing?: boolean
  cycle?: boolean
  cycleRef?: boolean
  children: ParamNode[]
}

export function dash(value: unknown): string {
  return typeof value === 'string' && value.trim() !== '' ? value : '—'
}

function typeOf(spec: Record<string, unknown>): string {
  if (typeof spec.type === 'string' && spec.type.trim() !== '') return spec.type
  if (Array.isArray(spec.type) && spec.type.length > 0) return spec.type.map(String).join(' | ')
  return '—'
}

function childSpecs(spec: Record<string, unknown>): Record<string, unknown> {
  if (spec.properties !== null && typeof spec.properties === 'object' && !Array.isArray(spec.properties)) {
    return spec.properties as Record<string, unknown>
  }
  if (spec.items !== null && typeof spec.items === 'object' && !Array.isArray(spec.items)) {
    return { items: spec.items }
  }
  return {}
}

function paramNode(
  name: string,
  spec: unknown,
  required: boolean,
  level: number,
  ancestors: WeakSet<object>,
  maxDepth: number,
): ParamNode {
  const record = spec !== null && typeof spec === 'object' ? spec as Record<string, unknown> : {}
  if (ancestors.has(record)) {
    return { name: dash(name), type: 'cycle', description: '—', required, level, cycle: true, children: [] }
  }
  const node: ParamNode = {
    name: dash(name),
    type: typeOf(record),
    description: dash(record.description),
    required,
    level,
    children: [],
  }
  if (level < maxDepth) {
    const children = childSpecs(record)
    const names = Object.keys(children)
    if (names.length > 0) {
      ancestors.add(record)
      const requiredList = Array.isArray(record.required) ? record.required.filter((v): v is string => typeof v === 'string') : []
      node.children = names.map((childName) => paramNode(childName, children[childName], requiredList.includes(childName), level + 1, ancestors, maxDepth))
      ancestors.delete(record)
    }
  }
  return node
}

/** Build up to three levels of parameter nodes; cycles become a marker node. */
export function paramTree(schema: unknown, maxDepth: number = PARAM_MAX_DEPTH): ParamNode[] {
  if (schema === null || schema === undefined || typeof schema !== 'object') {
    return [{ name: '—', type: '—', description: '—', required: false, level: 1, missing: true, children: [] }]
  }
  const root = schema as Record<string, unknown>
  const properties = childSpecs(root)
  const names = Object.keys(properties)
  if (names.length === 0) {
    return [{ name: '—', type: typeOf(root), description: dash(root.description), required: false, level: 1, missing: true, children: [] }]
  }
  const required = Array.isArray(root.required) ? root.required.filter((v): v is string => typeof v === 'string') : []
  const ancestors = new WeakSet<object>()
  ancestors.add(root)
  const nodes = names.map((name) => paramNode(name, properties[name], required.includes(name), 1, ancestors, Math.max(1, maxDepth)))
  ancestors.delete(root)
  return nodes
}

function paramVNode(node: ParamNode): VNode {
  const classes = [
    SKIN_TOOLS.param,
    `mcr_v2_param_l${Math.min(3, Math.max(1, node.level))}`,
    node.required ? SKIN_TOOLS.required : '',
    node.missing ? SKIN_TOOLS.missing : '',
    node.cycle ? SKIN_TOOLS.cycle : '',
  ].filter(Boolean).join(' ')
  const props: Record<string, unknown> = {
    class: classes,
    'data-level': String(node.level),
    'data-required': node.required ? 'true' : 'false',
  }
  if (node.missing) props['data-missing'] = 'true'
  if (node.cycle) props['data-cycle'] = 'true'
  return h('div', props,
    h('span', { class: SKIN_TOOLS.paramName }, node.name),
    h('span', { class: SKIN_TOOLS.paramType }, node.type),
    node.required ? h('span', { class: SKIN_TOOLS.required, 'aria-label': 'required' }, '*') : null,
    node.description === '—' ? null : h('span', { class: SKIN_TOOLS.paramDesc }, node.description),
    node.children.length > 0 ? h('div', { class: SKIN_TOOLS.paramTree }, ...node.children.map(paramVNode)) : null,
  )
}

export function renderParamTree(nodes: readonly ParamNode[]): VNode {
  return h('div', { class: SKIN_TOOLS.paramTree, 'data-param-tree': 'true' }, ...nodes.map(paramVNode))
}

function cloneNode(node: VNode | string, rows: ReadonlyMap<string, ToolRow>): VNode | string {
  if (typeof node === 'string') return node
  const props: Record<string, unknown> = { ...node.props }
  const classText = String(props.class ?? '')
  const classes = classText.split(/\s+/).filter(Boolean)
  let children = node.children.map((child) => cloneNode(child, rows))
  if (typeof props['data-id'] === 'string' && classes.includes(CLASS.row)) {
    const row = rows.get(props['data-id'])
    if (row) {
      if (!classes.includes(SKIN_TOOLS.card)) classes.push(SKIN_TOOLS.card)
      props.class = classes.join(' ')
      props['data-tool'] = row.tool ?? row.id
      if (props['aria-expanded'] === 'true') {
        const tree = paramTree(row.schema ?? row.parameters)
        children = [...children, renderParamTree(tree)]
      }
    }
  }
  return { ...node, props, children }
}

export function skinTools(tree: VNode, rows: readonly ToolRow[]): VNode {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const cloned = cloneNode(tree, byId) as VNode
  return h('div', { class: SKIN_TOOLS.root, 'data-view': 'tools-skin' }, cloned)
}

export function toolsSkinCss(): string {
  const v = VISUAL
  const m = v.motion
  const rules: string[] = []
  const add = (selector: string, body: string): void => { rules.push(`${selector}{${body}}`) }
  add(`.${SKIN_TOOLS.root}`, 'box-sizing:border-box;min-width:0;container-type:inline-size')
  add(`.${SKIN_TOOLS.root} .${CLASS.list}`, `display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${v.grid.gap};min-width:0`)
  add(`.${SKIN_TOOLS.card}`, [
    'box-sizing:border-box;position:relative;flex-direction:column;align-items:flex-start;gap:' + v.space[6],
    `min-height:${cardHeight()}px;padding:${CARD_METRICS.paddingY}px ${CARD_METRICS.paddingX}px;border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-radius:${CARD_METRICS.radius};background:var(--dsw-alias-bg-layer-1, transparent)`,

    `transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing},border-color ${m.hover} ${m.easing}`,
  ].join(';') + ';')
  add(`.${SKIN_TOOLS.card}:hover`, `background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));box-shadow:${v.elevation.e1};border-color:var(--dsw-alias-border-l3, rgba(127,127,127,.45))`)
  add(`.${SKIN_TOOLS.paramTree}`, `display:flex;flex-direction:column;gap:${v.space[4]};width:100%;min-width:0`)
  add(`.${SKIN_TOOLS.param}`, `box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:${v.space[6]};font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))`)
  add('.mcr_v2_param_l1', 'padding-left:0')
  add('.mcr_v2_param_l2', 'padding-left:12px')
  add('.mcr_v2_param_l3', 'padding-left:24px')
  add(`.${SKIN_TOOLS.paramName}`, `font-weight:${v.weight.medium};color:var(--dsw-alias-label-primary, inherit)`)
  add(`.${SKIN_TOOLS.paramType}`, 'color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))')
  add(`.${SKIN_TOOLS.paramDesc}`, 'color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));min-width:0;word-break:break-word')
  add(`.${SKIN_TOOLS.required}`, 'color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95));font-weight:' + v.weight.semibold)
  add(`.${SKIN_TOOLS.missing}`, 'color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))')
  add(`.${SKIN_TOOLS.cycle}`, 'color:var(--dsw-alias-state-warn-primary, rgba(230,162,60,.95))')
  rules.push(`@container (max-width:959px){.${SKIN_TOOLS.root} .${CLASS.list}{grid-template-columns:repeat(2,minmax(0,1fr))}}`)
  rules.push(`@container (max-width:639px){.${SKIN_TOOLS.root} .${CLASS.list}{grid-template-columns:1fr}}`)
  rules.push(`@supports not (container-type:inline-size){@media (max-width:959px){.${SKIN_TOOLS.root} .${CLASS.list}{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:639px){.${SKIN_TOOLS.root} .${CLASS.list}{grid-template-columns:1fr}}}`)
  return assertNoRawColor(rules.join('\n'))
}

export const TOOLS_SKIN_CSS = toolsSkinCss()

const injected = new WeakMap<object, { node: StyleNodeLike; refs: number }>()
interface StyleNodeLike { id?: string; textContent?: string; parentNode?: { removeChild?(node: StyleNodeLike): unknown } }

export function injectSkinToolsStyles(doc?: StyleDocumentLike): () => void {
  const host = doc ?? (globalThis as { document?: StyleDocumentLike }).document
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  const key = host as unknown as object
  let live = injected.get(key)
  if (!live) {
    const node = host.createElement('style') as StyleNodeLike
    node.id = SKIN_TOOLS_STYLE_ID
    node.textContent = toolsSkinCss()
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
