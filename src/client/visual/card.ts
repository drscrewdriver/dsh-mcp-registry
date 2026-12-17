/**
 * dsh-mcp-registry — visual card and grid (0.3.77 slice).
 *
 * Card vocabulary, whole-card click overlay (`::after`), the auto-fill grid
 * with container-query fallbacks, and the pure `columnsFor(width)` helper
 * (320/640/960 -> 1/2/3 columns) shared by views and tests.
 */
import { VISUAL, assertNoRawColor } from './tokens.ts'

export const GRID_TEMPLATE = VISUAL.grid.template

/** Shared card metrics so skeletons and real cards line up to the pixel. */
export const CARD_METRICS = {
  paddingX: 16, paddingY: 14, gap: 6, lead: 36,
  radius: VISUAL.radius.md, minHeight: 132,
} as const

export function cardHeight(): number {
  return CARD_METRICS.minHeight
}

export const CARD = {
  base: 'mcr_v2_card',
  clickable: 'mcr_v2_card_clickable',
  lead: 'mcr_v2_card_lead',
  title: 'mcr_v2_card_title',
  meta: 'mcr_v2_card_meta',
  desc: 'mcr_v2_card_desc',
  footer: 'mcr_v2_card_footer',
  link: 'mcr_v2_card_link',
  grid: 'mcr_v2_grid',
} as const

export type ColumnCount = 1 | 2 | 3

/** Container buckets: below 640 -> 1, 640..959 -> 2, 960+ -> 3 columns. */
export function columnsFor(width: number): ColumnCount {
  if (!Number.isFinite(width) || width < 640) return 1
  if (width < 960) return 2
  return 3
}

export function cardCss(): string {
  const v = VISUAL
  const m = v.motion
  const rules: string[] = []
  const add = (selector: string, body: string): void => { rules.push(`${selector}{${body}}`) }

  add(`.${CARD.base}`, [
    'box-sizing:border-box;position:relative;display:flex;flex-direction:column;gap:' + CARD_METRICS.gap + 'px',
    `padding:${CARD_METRICS.paddingY}px ${CARD_METRICS.paddingX}px;min-height:${CARD_METRICS.minHeight}px`,
    'border:1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));border-radius:' + CARD_METRICS.radius,
    'background:var(--dsw-alias-bg-layer-1, transparent);color:var(--dsw-alias-label-primary, inherit)',
    `transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing},border-color ${m.hover} ${m.easing},opacity ${m.hover} ${m.easing}`,
  ].join(';') + ';')
  add(`.${CARD.base}:hover`, `background-color:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10));box-shadow:${v.elevation.e1};border-color:var(--dsw-alias-border-l2, rgba(127,127,127,.35))`)
  add(`.${CARD.base}:active`, 'background-color:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.12));opacity:.94')
  add(`.${CARD.base}:focus-within`, 'outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px')
  add(`.${CARD.base}[disabled]`, 'opacity:.5;pointer-events:none')
  add(`.${CARD.clickable}`, 'cursor:pointer')
  add(`.${CARD.clickable}::after`, "content:'';position:absolute;inset:0;border-radius:inherit")
  add(`.${CARD.link}`, 'color:inherit;text-decoration:none')
  add(`.${CARD.link}::after`, "content:'';position:absolute;inset:0;border-radius:inherit")
  add(`.${CARD.link}:focus-visible`, 'outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px')
  add(`.${CARD.lead}`, `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:${CARD_METRICS.lead}px;height:${CARD_METRICS.lead}px;border-radius:${v.radius.md};background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.10));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:${v.type.md};font-weight:${v.weight.semibold};line-height:${v.line.md};overflow:hidden`)
  add(`.${CARD.title}`, `margin:0;font-size:${v.type.md};font-weight:${v.weight.semibold};line-height:${v.line.md};color:var(--dsw-alias-label-primary, inherit);overflow:hidden;text-overflow:ellipsis;white-space:nowrap`)
  add(`.${CARD.meta}`, `margin:0;display:flex;align-items:center;gap:${v.space[6]};font-size:${v.type.sm};line-height:${v.line.sm};color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));min-width:0`)
  add(`.${CARD.desc}`, `margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:${v.type.base};line-height:${v.line.base};color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))`)
  add(`.${CARD.footer}`, `display:flex;align-items:center;gap:${v.space[8]};margin-top:auto;padding-top:${v.space[4]};min-width:0`)
  add(`.${CARD.grid}`, `box-sizing:border-box;display:grid;grid-template-columns:${GRID_TEMPLATE};gap:${v.grid.gap};min-width:0`)
  rules.push(`@container (max-width:959px){.${CARD.grid}{grid-template-columns:repeat(2,minmax(0,1fr))}}`)
  rules.push(`@container (max-width:639px){.${CARD.grid}{grid-template-columns:1fr}}`)
  rules.push(`@supports not (container-type:inline-size){@media (max-width:959px){.${CARD.grid}{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:639px){.${CARD.grid}{grid-template-columns:1fr}}}`)
  return assertNoRawColor(rules.join('\n'))
}

export const CARD_CSS = cardCss()
