/**
 * dsh-mcp-registry — visual row (0.3.78 slice).
 *
 * List rows are 40px high with a 20px leading slot, a 13px/500 title, a 12px
 * tertiary secondary line and a trailing slot. Hover changes only the row
 * background; the selected state is exclusive and paints a 2px primary bar
 * at the left edge.
 */
import { VISUAL, assertNoRawColor } from './tokens.ts'

export const ROW_HEIGHT = 40

export const ROW_METRICS = { height: ROW_HEIGHT, lead: 20, gap: 8, paddingX: 10 } as const

export function rowHeight(): number {
  return ROW_HEIGHT
}

export const ROW = {
  base: 'mcr_v2_row',
  selected: 'mcr_v2_row_selected',
  lead: 'mcr_v2_row_lead',
  main: 'mcr_v2_row_main',
  title: 'mcr_v2_row_title',
  sub: 'mcr_v2_row_sub',
  trailing: 'mcr_v2_row_trailing',
} as const

/** Exactly one selection class: selected when true, none when false. */
export function rowClass(selected = false): string {
  return selected ? `${ROW.base} ${ROW.selected}` : ROW.base
}

export function rowCss(): string {
  const v = VISUAL
  const m = v.motion
  const rules: string[] = []
  const add = (selector: string, body: string): void => { rules.push(`${selector}{${body}}`) }

  add(`.${ROW.base}`, [
    'box-sizing:border-box;position:relative;display:flex;align-items:center;gap:' + ROW_METRICS.gap + 'px',
    `height:${ROW_HEIGHT}px;min-height:${ROW_HEIGHT}px;padding:0 ${ROW_METRICS.paddingX}px;min-width:0`,
    `border:0;border-radius:${v.radius.sm};background:transparent;color:var(--dsw-alias-label-primary, inherit);font:inherit;cursor:pointer`,
    `transition:background-color ${m.hover} ${m.easing},opacity ${m.hover} ${m.easing}`,
  ].join(';') + ';')
  add(`.${ROW.base}:hover`, 'background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10))')
  add(`.${ROW.base}:active`, 'opacity:.86')
  add(`.${ROW.base}:focus-visible`, 'outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px')
  add(`.${ROW.base}[disabled]`, 'opacity:.5;cursor:not-allowed')
  add(`.${ROW.selected}`, 'background:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.10));font-weight:' + v.weight.medium)
  add(`.${ROW.selected}::before`, "content:'';position:absolute;left:0;top:6px;bottom:6px;width:2px;border-radius:" + v.radius.pill + ';background:var(--dsw-alias-brand-primary, rgba(127,127,127,.6))')
  add(`.${ROW.lead}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:${ROW_METRICS.lead}px;height:${ROW_METRICS.lead}px;border-radius:${v.radius.sm};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:${v.type.sm};line-height:${v.line.sm};overflow:hidden`)
  add(`.${ROW.main}`, 'display:flex;flex-direction:column;justify-content:center;gap:' + v.space[2] + ';flex:1 1 auto;min-width:0')
  add(`.${ROW.title}`, `margin:0;font-size:${v.type.base};font-weight:${v.weight.medium};line-height:${v.line.base};color:var(--dsw-alias-label-primary, inherit);overflow:hidden;text-overflow:ellipsis;white-space:nowrap`)
  add(`.${ROW.sub}`, `margin:0;font-size:${v.type.sm};font-weight:${v.weight.regular};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));overflow:hidden;text-overflow:ellipsis;white-space:nowrap`)
  add(`.${ROW.trailing}`, `display:inline-flex;align-items:center;gap:${v.space[6]};flex:none;margin-left:auto;min-width:0;font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))`)
  return assertNoRawColor(rules.join('\n'))
}

export const ROW_CSS = rowCss()
