/**
 * dsh-mcp-registry — diagnostics timeline skin (0.3.85 slice).
 *
 * Stable stage order, failure-code advice table, card/timeline styling and the
 * stylesheet hook. The timeline is always probe -> handshake -> ready.
 */
import { CLASS } from '../theme.ts'
import { h, type VNode } from '../shell.ts'
import type { StyleDocumentLike } from '../theme.ts'
import type { StageKey, StageState } from '../views/diagnostics.ts'
import { CARD_METRICS, cardHeight } from './card.ts'
import { VISUAL, assertNoRawColor } from './tokens.ts'

export const SKIN_DIAGNOSTICS_STYLE_ID = 'mcr-v2-skin-diagnostics-style'
export const STAGE_ORDER: readonly StageKey[] = ['probe', 'handshake', 'ready']

export const SKIN_DIAGNOSTICS = {
  root: 'mcr_v2_diagnostics',
  card: 'mcr_v2_diag_card',
  timeline: 'mcr_v2_diag_timeline',
  stage: 'mcr_v2_diag_stage',
  code: 'mcr_v2_diag_code',
  suggestion: 'mcr_v2_diag_suggestion',
  lastSuccess: 'mcr_v2_diag_last_success',
} as const

export const FAILURE_CODES = [
  'E_UNPROBED', 'E_HTTP', 'E_TIMEOUT', 'E_AUTH', 'E_TLS', 'E_DNS', 'E_NOT_FOUND', 'E_CONFIG', 'E_UNKNOWN',
] as const

export const FAILURE_ADVICE: Record<string, string> = {
  E_UNPROBED: '运行一次探测，确认连接器可完成 initialize 握手。',
  E_HTTP: '检查端点路径、鉴权与请求方法后重新探测。',
  E_TIMEOUT: '确认服务可达且响应时间在超时阈值内，再重新探测。',
  E_AUTH: '检查凭据与令牌是否有效，并确认权限范围。',
  E_TLS: '检查证书链与系统时间，必要时更新 CA 信任。',
  E_DNS: '检查主机名拼写与 DNS 解析。',
  E_NOT_FOUND: '确认资源路径与连接器配置指向的位置存在。',
  E_CONFIG: '打开连接器配置并修正必填字段。',
  E_UNKNOWN: '重新探测；若仍失败，导出诊断并检查宿主日志。',
}

const FALLBACK_ADVICE = '重新探测并检查连接器配置；失败时导出诊断信息。'

export function suggestionForCode(code: string): string {
  const key = typeof code === 'string' ? code.trim() : ''
  if (key in FAILURE_ADVICE) return FAILURE_ADVICE[key]!
  if (/^http-\d{3}$/i.test(key)) return `服务返回 ${key.slice(5)}：核对端点与鉴权后重试。`
  if (key === '') return FALLBACK_ADVICE
  return FALLBACK_ADVICE
}

export function stageIndex(key: string): number {
  const at = STAGE_ORDER.indexOf(key as StageKey)
  return at < 0 ? STAGE_ORDER.length : at
}

/** Canonical probe -> handshake -> ready order; unknown keys stay last and stable. */
export function orderedStages<T extends { key: string }>(steps: readonly T[]): T[] {
  return steps
    .map((step, index) => ({ step, index, order: stageIndex(step.key) }))
    .sort((a, b) => (a.order - b.order) || (a.index - b.index))
    .map((entry) => entry.step)
}

export function stageToneClass(state: StageState): string {
  const tone = state === 'done' ? 'ok' : state === 'failed' ? 'err' : state === 'pending' ? 'idle' : 'warn'
  return `${SKIN_DIAGNOSTICS.stage} mcr_v2_diag_stage_${tone}`
}

function cloneNode(node: VNode | string): VNode | string {
  if (typeof node === 'string') return node
  const props: Record<string, unknown> = { ...node.props }
  const classes = String(props.class ?? '').split(/\s+/).filter(Boolean)
  let children = node.children.map(cloneNode)
  if (typeof props['data-id'] === 'string' && typeof props['data-phase'] === 'string') {
    if (!classes.includes(SKIN_DIAGNOSTICS.card)) classes.push(SKIN_DIAGNOSTICS.card)
    props.class = classes.join(' ')
  }
  if (props['data-stage'] !== undefined && typeof props['data-stage-state'] === 'string') {
    const toneClass = `mcr_v2_diag_stage_${props['data-stage-state'] === 'done' ? 'ok' : props['data-stage-state'] === 'failed' ? 'err' : props['data-stage-state'] === 'pending' ? 'idle' : 'warn'}`
    for (const extra of [SKIN_DIAGNOSTICS.stage, toneClass]) if (!classes.includes(extra)) classes.push(extra)
    props.class = classes.join(' ')
  }
  if (classes.includes(CLASS.badge) && typeof props['data-code'] !== 'string') {
    // keep the view's badge class; add the stable code class for the skin
    if (!classes.includes(SKIN_DIAGNOSTICS.code)) classes.push(SKIN_DIAGNOSTICS.code)
    props.class = classes.join(' ')
  }
  if (rawStageChildren(node)) {
    const ordered = orderedStages(children.filter((c): c is VNode => typeof c !== 'string').map((c) => ({ key: String(c.props['data-stage']), node: c })))
    children = ordered.map((entry) => entry.node)
  } else if (classes.includes(CLASS.list) && children.some((c) => typeof c !== 'string' && c.props['data-stage'] !== undefined)) {
    const ordered = orderedStages(children.filter((c): c is VNode => typeof c !== 'string').map((c) => ({ key: String(c.props['data-stage']), node: c })))
    children = ordered.map((entry) => entry.node)
  }
  return { ...node, props, children }
}

function rawStageChildren(node: VNode): boolean {
  return node.children.length > 0 && node.children.every((child) => typeof child !== 'string' && child.props['data-stage'] !== undefined)
}

export function skinDiagnostics(tree: VNode): VNode {
  const cloned = cloneNode(tree) as VNode
  return h('div', { class: SKIN_DIAGNOSTICS.root, 'data-view': 'diagnostics-skin' }, cloned)
}

export function diagnosticsSkinCss(): string {
  const v = VISUAL
  const m = v.motion
  const rules: string[] = []
  const add = (selector: string, body: string): void => { rules.push(`${selector}{${body}}`) }
  add(`.${SKIN_DIAGNOSTICS.root}`, 'box-sizing:border-box;min-width:0;container-type:inline-size')
  add(`.${SKIN_DIAGNOSTICS.card}`, [
    'box-sizing:border-box;position:relative;flex-direction:column;align-items:stretch;gap:' + v.space[6],
    `min-height:${cardHeight()}px;padding:${CARD_METRICS.paddingY}px ${CARD_METRICS.paddingX}px;border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-radius:${CARD_METRICS.radius};background:var(--dsw-alias-bg-layer-1, transparent)`,

    `transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing}`,
  ].join(';') + ';')
  add(`.${SKIN_DIAGNOSTICS.card}:hover`, `background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));box-shadow:${v.elevation.e1}`)
  add(`.${SKIN_DIAGNOSTICS.card} .${CLASS.list}`, `display:flex;flex-wrap:wrap;align-items:center;gap:${v.space[8]}`)
  add(`.${SKIN_DIAGNOSTICS.stage}`, `box-sizing:border-box;display:inline-flex;align-items:center;gap:${v.space[4]};min-height:24px;padding:0 ${v.space[8]};border:1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.35));border-radius:${v.radius.pill};font-size:${v.type.sm};line-height:${v.line.sm}`)
  add('.mcr_v2_diag_stage_ok', 'color:var(--dsw-alias-state-success-primary, rgba(103,194,58,.95));background:var(--dsw-alias-state-success-tertiary, rgba(103,194,58,.14))')
  add('.mcr_v2_diag_stage_err', 'color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95));background:var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.14))')
  add('.mcr_v2_diag_stage_warn', 'color:var(--dsw-alias-state-warn-primary, rgba(230,162,60,.95));background:var(--dsw-alias-state-warn-tertiary, rgba(230,162,60,.14))')
  add('.mcr_v2_diag_stage_idle', 'color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08))')
  add(`.${SKIN_DIAGNOSTICS.code}`, `box-sizing:border-box;display:inline-flex;align-items:center;height:18px;padding:0 ${v.space[6]};border-radius:${v.radius.pill};font-size:${v.type.xs};line-height:${v.line.xs};background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))`)
  add(`.${SKIN_DIAGNOSTICS.card} .${CLASS.sub}`, `margin:0;font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))`)
  rules.push(`@media (max-width:639px){.${SKIN_DIAGNOSTICS.card}{padding:${v.space[12]}}}`)
  rules.push(`@media (prefers-reduced-motion:reduce){.${SKIN_DIAGNOSTICS.card}{transition-duration:${m.reduce}}}`)
  return assertNoRawColor(rules.join('\n'))
}

export const DIAGNOSTICS_SKIN_CSS = diagnosticsSkinCss()

const injected = new WeakMap<object, { node: StyleNodeLike; refs: number }>()
interface StyleNodeLike { id?: string; textContent?: string; parentNode?: { removeChild?(node: StyleNodeLike): unknown } }

export function injectSkinDiagnosticsStyles(doc?: StyleDocumentLike): () => void {
  const host = doc ?? (globalThis as { document?: StyleDocumentLike }).document
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  const key = host as unknown as object
  let live = injected.get(key)
  if (!live) {
    const node = host.createElement('style') as StyleNodeLike
    node.id = SKIN_DIAGNOSTICS_STYLE_ID
    node.textContent = diagnosticsSkinCss()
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
