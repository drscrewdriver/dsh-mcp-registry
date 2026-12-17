/**
 * dsh-mcp-registry — overview skin (0.3.83 slice).
 *
 * Wraps the overview VNode tree with KPI cards (connectors / tools / anomalies),
 * number formatting, severity-sorted anomaly rows and their stylesheet.
 */
import { CLASS } from '../theme.ts'
import { h, type VNode } from '../shell.ts'
import { VISUAL, assertNoRawColor } from './tokens.ts'
import type { StyleDocumentLike } from '../theme.ts'
import type { FailureEntry } from '../views/overview.ts'

export const SKIN_OVERVIEW_STYLE_ID = 'mcr-v2-skin-overview-style'

export const SKIN_OVERVIEW = {
  root: 'mcr_v2_overview',
  kpiGrid: 'mcr_v2_kpi_grid',
  kpi: 'mcr_v2_kpi',
  kpiValue: 'mcr_v2_kpi_value',
  kpiLabel: 'mcr_v2_kpi_label',
  anomalyList: 'mcr_v2_anomaly_list',
  anomalyRow: 'mcr_v2_anomaly_row',
} as const

export interface AnomalyLike {
  id?: string
  code?: string
  message?: string
  severity?: number
}

/** Deterministic KPI formatting: rounded, thousands-grouped, invalid -> 0. */
export function formatKpi(value: unknown): string {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return '0'
  const rounded = Math.round(n)
  const sign = rounded < 0 ? '-' : ''
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return sign + digits
}

/** 3 auth/permission, 2 timeout/connection/http, 1 everything else. */
export function anomalySeverity(entry: AnomalyLike): number {
  if (typeof entry.severity === 'number' && Number.isFinite(entry.severity)) return entry.severity
  const code = String(entry.code ?? '') + ' ' + String(entry.message ?? '')
  if (/E_(AUTH|PERM|FORBID)|\b40[13]\b/i.test(code)) return 3
  if (/E_(TIMEOUT|CONN|HTTP|TLS|DNS)|\b5\d\d\b|timeout|refused/i.test(code)) return 2
  return 1
}

/** Most severe first; equal severity keeps source order. */
export function sortAnomalies<T extends AnomalyLike>(entries: readonly T[]): T[] {
  return entries
    .map((entry, index) => ({ entry, index, severity: anomalySeverity(entry) }))
    .sort((a, b) => (b.severity - a.severity) || (a.index - b.index))
    .map((item) => item.entry)
}

function textOf(node: VNode | string | undefined): string {
  if (typeof node === 'string') return node
  if (!node) return ''
  return node.children.map((child) => textOf(child)).join('').trim()
}

function isStat(node: VNode | string): boolean {
  return typeof node !== 'string' && node.props?.['data-stat'] !== undefined
}

function isAnomalyRow(node: VNode | string): boolean {
  return typeof node !== 'string' && node.props?.['data-row'] !== undefined
}

function skinStat(node: VNode): VNode {
  const valueNode = node.children.find((child) => typeof child !== 'string' && String(child.props.class ?? '').split(/\s+/).includes(CLASS.stateMsg))
  const labelNode = node.children.find((child) => typeof child !== 'string' && String(child.props.class ?? '').split(/\s+/).includes(CLASS.badge))
  const raw = textOf(valueNode)
  const tone = typeof node.props['data-tone'] === 'string' ? node.props['data-tone'] : undefined
  const props: Record<string, unknown> = {
    class: SKIN_OVERVIEW.kpi,
    'data-kpi': String(node.props['data-stat']),
  }
  if (tone !== undefined) props['data-tone'] = tone
  return h('div', props,
    h('span', { class: SKIN_OVERVIEW.kpiValue }, formatKpi(raw)),
    h('span', { class: SKIN_OVERVIEW.kpiLabel }, textOf(labelNode) || String(node.props['data-stat'])),
  )
}

function cloneNode(node: VNode | string, codeById: ReadonlyMap<string, string>): VNode | string {
  if (typeof node === 'string') return node
  if (isStat(node)) return skinStat(node)
  const props: Record<string, unknown> = { ...node.props }
  const classText = String(props.class ?? '')
  if (props['data-view'] === 'overview') {
    props.class = classText.includes(SKIN_OVERVIEW.root) ? classText : `${classText} ${SKIN_OVERVIEW.root}`.trim()
  }
  const rawChildren = node.children
  let children = rawChildren.map((child) => cloneNode(child, codeById))
  if (rawChildren.length > 0 && rawChildren.every(isStat)) {
    children = [h('div', { class: SKIN_OVERVIEW.kpiGrid }, ...(children as VNode[]))]
  } else if (rawChildren.length > 0 && rawChildren.every(isAnomalyRow)) {
    const items = (children as VNode[]).map((child, index) => {
      const original = rawChildren[index] as VNode
      const id = String(original.props['data-row'] ?? '')
      const code = codeById.get(id) ?? textOf(original.children[0])
      const severity = anomalySeverity({ code })
      const nextProps = { ...child.props }
      const cls = String(nextProps.class ?? '')
      if (!cls.split(/\s+/).includes(SKIN_OVERVIEW.anomalyRow)) nextProps.class = `${cls} ${SKIN_OVERVIEW.anomalyRow}`.trim()
      nextProps['data-severity'] = String(severity)
      return { node: { ...child, props: nextProps }, severity, index }
    })
    items.sort((a, b) => (b.severity - a.severity) || (a.index - b.index))
    children = items.map((item) => item.node)
  }
  return { ...node, props, children }
}

/** Wrap an Overview VNode with KPI cards and severity-sorted anomaly rows. */
export function skinOverview(tree: VNode, failures: readonly FailureEntry[] = []): VNode {
  const codeById = new Map(failures.map((entry) => [entry.id, entry.code]))
  return cloneNode(tree, codeById) as VNode
}

export function overviewSkinCss(): string {
  const v = VISUAL
  const m = v.motion
  const rules: string[] = []
  const add = (selector: string, body: string): void => { rules.push(`${selector}{${body}}`) }
  add(`.${SKIN_OVERVIEW.root}`, 'box-sizing:border-box;min-width:0;container-type:inline-size')
  add(`.${SKIN_OVERVIEW.kpiGrid}`, `display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${v.grid.gap};min-width:0`)
  add(`.${SKIN_OVERVIEW.kpi}`, `box-sizing:border-box;display:flex;flex-direction:column;align-items:flex-start;gap:${v.space[4]};padding:${v.space[16]};border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-radius:${v.radius.md};background:var(--dsw-alias-bg-layer-1, transparent);transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing}`)
  add(`.${SKIN_OVERVIEW.kpi}:hover`, `background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));box-shadow:${v.elevation.e1}`)
  add(`.${SKIN_OVERVIEW.kpiValue}`, `font-size:${v.type.xl};font-weight:${v.weight.semibold};line-height:${v.line.xl};color:var(--dsw-alias-label-primary, inherit)`)
  add(`.${SKIN_OVERVIEW.kpi}[data-tone='err'] .${SKIN_OVERVIEW.kpiValue}`, 'color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95))')
  add(`.${SKIN_OVERVIEW.kpi}[data-tone='ok'] .${SKIN_OVERVIEW.kpiValue}`, 'color:var(--dsw-alias-state-success-primary, rgba(103,194,58,.95))')
  add(`.${SKIN_OVERVIEW.kpiLabel}`, `font-size:${v.type.sm};font-weight:${v.weight.regular};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))`)
  add(`.${SKIN_OVERVIEW.anomalyRow}`, `box-sizing:border-box;display:flex;align-items:center;gap:${v.space[8]};min-height:40px;padding:${v.space[8]} ${v.space[12]};border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-left-width:3px;border-radius:${v.radius.sm};background:var(--dsw-alias-bg-layer-1, transparent);transition:background-color ${m.hover} ${m.easing}`)
  add(`.${SKIN_OVERVIEW.anomalyRow}:hover`, 'background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10))')
  add(`.${SKIN_OVERVIEW.anomalyRow}[data-severity='3']`, 'border-left-color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95))')
  add(`.${SKIN_OVERVIEW.anomalyRow}[data-severity='2']`, 'border-left-color:var(--dsw-alias-state-warn-primary, rgba(230,162,60,.95))')
  add(`.${SKIN_OVERVIEW.anomalyRow}[data-severity='1']`, 'border-left-color:var(--dsw-alias-border-l2, rgba(127,127,127,.35))')
  rules.push(`@container (max-width:959px){.${SKIN_OVERVIEW.kpiGrid}{grid-template-columns:repeat(2,minmax(0,1fr))}}`)
  rules.push(`@container (max-width:639px){.${SKIN_OVERVIEW.kpiGrid}{grid-template-columns:1fr}}`)
  rules.push(`@supports not (container-type:inline-size){@media (max-width:959px){.${SKIN_OVERVIEW.kpiGrid}{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:639px){.${SKIN_OVERVIEW.kpiGrid}{grid-template-columns:1fr}}}`)
  return assertNoRawColor(rules.join('\n'))
}

export const OVERVIEW_SKIN_CSS = overviewSkinCss()

const injected = new WeakMap<object, { node: StyleNodeLike; refs: number }>()
interface StyleNodeLike { id?: string; textContent?: string; parentNode?: { removeChild?(node: StyleNodeLike): unknown } }

export function injectSkinOverviewStyles(doc?: StyleDocumentLike): () => void {
  const host = doc ?? (globalThis as { document?: StyleDocumentLike }).document
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  const key = host as unknown as object
  let live = injected.get(key)
  if (!live) {
    const node = host.createElement('style') as StyleNodeLike
    node.id = SKIN_OVERVIEW_STYLE_ID
    node.textContent = overviewSkinCss()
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
