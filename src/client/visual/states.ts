/**
 * dsh-mcp-registry — empty / loading / error states (0.3.79 slice).
 *
 * Pure VNode builders so views can swap the three states without re-layout:
 * the card skeleton uses the same height/padding as a real card and the row
 * skeleton matches the 40px row. ErrorVisual always carries an executable
 * advice key plus the reason and retry action.
 */
import { h, type VNode } from '../shell.ts'
import { VISUAL, assertNoRawColor } from './tokens.ts'
import { CARD_METRICS, cardHeight } from './card.ts'
import { ROW_METRICS, rowHeight } from './row.ts'
import { buttonClass, skeletonClass } from './primitives.ts'

export type SkeletonKind = 'row' | 'card' | 'text'

export const ERROR_DEFAULT_ADVICE_KEY = 'retry-then-check-connection'

export const STATE = {
  empty: 'mcr_v2_state_empty',
  emptyIcon: 'mcr_v2_state_empty_icon',
  emptyTitle: 'mcr_v2_state_empty_title',
  emptyHint: 'mcr_v2_state_empty_hint',
  error: 'mcr_v2_state_error',
  errorTitle: 'mcr_v2_state_error_title',
  errorReason: 'mcr_v2_state_error_reason',
  errorAdvice: 'mcr_v2_state_error_advice',
  errorRetry: 'mcr_v2_state_error_retry',
} as const

export interface EmptyVisualProps {
  title: string
  hint?: string
  icon?: string
  actionLabel?: string
  onAction?: () => void
}

export interface ErrorVisualProps {
  title?: string
  reason: string
  adviceKey?: string
  advice?: string
  retryLabel?: string
  onRetry?: () => void
}

/** Metrics shared with the real card/row so a skeleton never shifts layout. */
export function skeletonMetrics(kind: SkeletonKind): { height: number; paddingY: number; paddingX: number } {
  if (kind === 'card') {
    return { height: cardHeight(), paddingY: CARD_METRICS.paddingY, paddingX: CARD_METRICS.paddingX }
  }
  if (kind === 'row') {
    return { height: rowHeight(), paddingY: 0, paddingX: ROW_METRICS.paddingX }
  }
  return { height: 18, paddingY: 0, paddingX: 0 }
}

export function EmptyVisual(props: EmptyVisualProps): VNode {
  return h('div', { class: STATE.empty, role: 'status', 'data-state': 'empty' },
    h('span', { class: STATE.emptyIcon, 'aria-hidden': 'true' }, props.icon ?? '∅'),
    h('p', { class: STATE.emptyTitle }, props.title),
    props.hint ? h('p', { class: STATE.emptyHint }, props.hint) : null,
    props.actionLabel && props.onAction
      ? h('button', { type: 'button', class: buttonClass('primary'), onClick: props.onAction }, props.actionLabel)
      : null,
  )
}

export function SkeletonVisual(kind: SkeletonKind = 'text'): VNode {
  return h('div', {
    class: skeletonClass(kind),
    'data-skeleton': kind,
    'aria-hidden': 'true',
  })
}

export function ErrorVisual(props: ErrorVisualProps): VNode {
  const adviceKey = props.adviceKey && props.adviceKey.length > 0 ? props.adviceKey : ERROR_DEFAULT_ADVICE_KEY
  return h('div', { class: STATE.error, role: 'alert', 'data-state': 'error' },
    props.title ? h('p', { class: STATE.errorTitle }, props.title) : null,
    h('p', { class: STATE.errorReason }, props.reason),
    h('p', { class: STATE.errorAdvice, 'data-advice-key': adviceKey }, props.advice ?? adviceKey),
    props.onRetry && props.retryLabel
      ? h('button', {
          type: 'button',
          class: `${buttonClass('ghost')} ${STATE.errorRetry}`,
          onClick: props.onRetry,
        }, props.retryLabel)
      : null,
  )
}

export function statesCss(): string {
  const v = VISUAL
  const rules: string[] = []
  const add = (selector: string, body: string): void => { rules.push(`${selector}{${body}}`) }
  add(`.${STATE.empty}`, `box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${v.space[8]};min-height:160px;padding:${v.space[24]} ${v.space[12]};text-align:center`)
  add(`.${STATE.emptyIcon}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:${v.radius.pill};background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.10));color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));font-size:${v.type.lg};line-height:${v.line.xl}`)
  add(`.${STATE.emptyTitle}`, `margin:0;font-size:${v.type.md};font-weight:${v.weight.semibold};line-height:${v.line.md};color:var(--dsw-alias-label-primary, inherit)`)
  add(`.${STATE.emptyHint}`, `margin:0;max-width:360px;font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))`)
  add(`.${STATE.error}`, `box-sizing:border-box;display:flex;flex-direction:column;align-items:flex-start;gap:${v.space[6]};padding:${v.space[16]};border:1px solid var(--dsw-alias-state-error-primary, rgba(245,108,108,.45));border-radius:${v.radius.md};background:var(--dsw-alias-state-error-tertiary, rgba(245,108,108,.10))`)
  add(`.${STATE.errorTitle}`, `margin:0;font-size:${v.type.base};font-weight:${v.weight.semibold};line-height:${v.line.base};color:var(--dsw-alias-state-error-primary, rgba(245,108,108,.95))`)
  add(`.${STATE.errorReason}`, `margin:0;font-size:${v.type.base};line-height:${v.line.base};color:var(--dsw-alias-label-primary, inherit);word-break:break-word`)
  add(`.${STATE.errorAdvice}`, `margin:0;font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))`)
  add(`.${STATE.errorRetry}`, 'align-self:flex-start')
  return assertNoRawColor(rules.join('\n'))
}

export const STATES_CSS = statesCss()
