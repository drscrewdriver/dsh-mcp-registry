/**
 * MCP connector market — v2 skin class vocabulary and stylesheet.
 *
 * Every colour is a host `--dsw-alias-*` token (fallbacks live only inside
 * `var(...)`). The grid is 3/2/1 columns via container queries with a viewport
 * fallback for hosts without inline-size containment.
 */
import type { StyleDocumentLike } from '../theme.ts'
import { VISUAL, assertNoRawColor } from './tokens.ts'

export const SKIN_MARKET_STYLE_ID = 'mcr-v2-skin-market-style'

export const SKIN_MARKET = {
  root: 'mcr_v2_market',
  toolbar: 'mcr_v2_market_toolbar',
  search: 'mcr_v2_market_search',
  segments: 'mcr_v2_market_segments',
  segment: 'mcr_v2_market_segment',
  segmentActive: 'mcr_v2_market_segment_active',
  chips: 'mcr_v2_market_chips',
  chip: 'mcr_v2_market_chip',
  chipActive: 'mcr_v2_market_chip_active',
  content: 'mcr_v2_market_content',
  section: 'mcr_v2_market_section',
  sectionHead: 'mcr_v2_market_section_head',
  sectionTitle: 'mcr_v2_market_section_title',
  sectionCount: 'mcr_v2_market_section_count',
  sectionMore: 'mcr_v2_market_section_more',
  grid: 'mcr_v2_market_grid',
  card: 'mcr_v2_market_card',
  cardFeatured: 'mcr_v2_market_card_featured',
  cardHead: 'mcr_v2_market_card_head',
  cardTitles: 'mcr_v2_market_card_titles',
  lead: 'mcr_v2_market_lead',
  title: 'mcr_v2_market_title',
  vendor: 'mcr_v2_market_vendor',
  summary: 'mcr_v2_market_summary',
  badges: 'mcr_v2_market_badges',
  badge: 'mcr_v2_market_badge',
  actions: 'mcr_v2_market_actions',
  detail: 'mcr_v2_market_detail',
  detailMeta: 'mcr_v2_market_detail_meta',
  detailLabel: 'mcr_v2_market_detail_label',
  detailValue: 'mcr_v2_market_detail_value',
  detailDesc: 'mcr_v2_market_detail_desc',
  detailSection: 'mcr_v2_market_detail_section',
  detailTags: 'mcr_v2_market_detail_tags',
  tag: 'mcr_v2_market_tag',
  detailServers: 'mcr_v2_market_detail_servers',
  server: 'mcr_v2_market_server',
  tokenRow: 'mcr_v2_market_token_row',
  tokenInput: 'mcr_v2_market_token_input',
  detailActions: 'mcr_v2_market_detail_actions',
} as const

export function marketSkinCss(): string {
  const v = VISUAL
  const m = v.motion
  const rules: string[] = []
  const add = (selector: string, body: string): void => { rules.push(`${selector}{${body}}`) }
  const focus = 'outline:2px solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary, rgba(127,127,127,.6)));outline-offset:2px'
  const hoverBg = 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10))'
  const border = 'var(--dsw-alias-border-l1, rgba(127,127,127,.2))'
  const borderHover = 'var(--dsw-alias-border-l2, rgba(127,127,127,.35))'
  const s = SKIN_MARKET

  add(`.${s.root}`, 'box-sizing:border-box;display:flex;flex-direction:column;gap:' + v.space[12] + ';min-width:0;container-type:inline-size')
  add(`.${s.toolbar}`, 'display:flex;align-items:center;flex-wrap:wrap;gap:' + v.space[8] + ';min-width:0')
  add(`.${s.search}`, [
    'box-sizing:border-box;flex:1 1 200px;min-width:0;height:32px;padding:0 ' + v.space[12],
    'border:1px solid ' + borderHover + ';border-radius:' + v.radius.sm,
    'background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08));color:var(--dsw-alias-label-primary, inherit)',
    'font:inherit;font-size:' + v.type.sm + ';line-height:' + v.line.sm,
    `transition:border-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing}`,
  ].join(';') + ';')
  add(`.${s.search}:focus-visible`, focus)
  add(`.${s.segments}`, 'display:inline-flex;align-self:flex-start;gap:' + v.space[2] + ';padding:' + v.space[2] + ';border-radius:' + v.radius.pill + ';background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08));min-width:0')
  add(`.${s.segment}`, [
    'box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 ' + v.space[12],
    'border:0;border-radius:' + v.radius.pill + ';background:transparent;color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))',
    'font:inherit;font-size:' + v.type.sm + ';line-height:' + v.line.sm + ';cursor:pointer;white-space:nowrap',
    `transition:background-color ${m.hover} ${m.easing},color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing}`,
  ].join(';') + ';')
  add(`.${s.segment}:hover`, 'background-color:' + hoverBg)
  add(`.${s.segment}:focus-visible`, focus)
  add(`.${s.segment}[aria-selected='true']`, 'background:var(--dsw-alias-bg-layer-1, transparent);color:var(--dsw-alias-label-primary, inherit);font-weight:' + v.weight.semibold + ';box-shadow:' + v.elevation.e1)
  add(`.${s.segmentActive}`, 'background:var(--dsw-alias-bg-layer-1, transparent);color:var(--dsw-alias-label-primary, inherit);font-weight:' + v.weight.semibold + ';box-shadow:' + v.elevation.e1)
  add(`.${s.chips}`, 'display:flex;align-items:center;flex-wrap:wrap;gap:' + v.space[6] + ';min-width:0')
  add(`.${s.chip}`, [
    'box-sizing:border-box;display:inline-flex;align-items:center;gap:' + v.space[4] + ';height:26px;padding:0 ' + v.space[8],
    'border:1px solid ' + borderHover + ';border-radius:' + v.radius.pill,
    'background:var(--dsw-alias-bg-layer-2, rgba(127,127,127,.06));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))',
    'font:inherit;font-size:' + v.type.sm + ';line-height:' + v.line.sm + ';cursor:pointer;white-space:nowrap',
    `transition:background-color ${m.hover} ${m.easing},color ${m.hover} ${m.easing},border-color ${m.hover} ${m.easing}`,
  ].join(';') + ';')
  add(`.${s.chip}:hover`, 'background-color:' + hoverBg)
  add(`.${s.chip}:focus-visible`, focus)
  add(`.${s.chip}[aria-pressed='true']`, 'border-color:transparent;background:' + hoverBg + ';color:var(--dsw-alias-label-primary, inherit);font-weight:' + v.weight.semibold)
  add(`.${s.chipActive}`, 'border-color:transparent;background:' + hoverBg + ';color:var(--dsw-alias-label-primary, inherit);font-weight:' + v.weight.semibold)
  add(`.${s.content}`, 'display:flex;flex-direction:column;gap:' + v.space[16] + ';min-width:0')
  add(`.${s.section}`, 'display:flex;flex-direction:column;gap:' + v.space[8] + ';min-width:0')
  add(`.${s.sectionHead}`, 'display:flex;align-items:center;gap:' + v.space[8] + ';min-width:0')
  add(`.${s.sectionTitle}`, 'margin:0;font-size:' + v.type.md + ';font-weight:' + v.weight.semibold + ';line-height:' + v.line.md + ';color:var(--dsw-alias-label-primary, inherit)')
  add(`.${s.sectionCount}`, 'font-size:' + v.type.sm + ';line-height:' + v.line.sm + ';color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))')
  add(`.${s.sectionMore}`, 'margin-left:auto;box-sizing:border-box;display:inline-flex;align-items:center;height:24px;padding:0 ' + v.space[8] + ';border:0;border-radius:' + v.radius.sm + ';background:transparent;color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font:inherit;font-size:' + v.type.sm + ';cursor:pointer;transition:background-color ' + m.hover + ' ' + m.easing)
  add(`.${s.sectionMore}:hover`, 'background-color:' + hoverBg + ';color:var(--dsw-alias-label-primary, inherit)')
  add(`.${s.sectionMore}:focus-visible`, focus)
  add(`.${s.grid}`, 'box-sizing:border-box;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:' + v.grid.gap + ';min-width:0')
  add(`.${s.card}`, [
    'box-sizing:border-box;position:relative;display:flex;flex-direction:column;gap:' + v.space[8],
    'min-width:0;min-height:132px;padding:14px 16px;border:1px solid ' + border + ';border-radius:' + v.radius.md,
    'background:var(--dsw-alias-bg-layer-1, transparent);color:var(--dsw-alias-label-primary, inherit);cursor:pointer',
    `transition:background-color ${m.hover} ${m.easing},box-shadow ${m.hover} ${m.easing},border-color ${m.hover} ${m.easing},opacity ${m.hover} ${m.easing}`,
  ].join(';') + ';')
  add(`.${s.card}:hover`, 'background-color:' + hoverBg + ';box-shadow:' + v.elevation.e1 + ';border-color:' + borderHover)
  add(`.${s.card}:active`, 'opacity:.94')
  add(`.${s.card}:focus-visible`, focus)
  add(`.${s.card}:focus-within`, focus)
  add(`.${s.card}[disabled]`, 'opacity:.5;cursor:not-allowed')
  add(`.${s.cardFeatured}`, 'border-color:var(--dsw-alias-state-warn-primary, rgba(230,162,60,.65))')
  add(`.${s.card}[data-featured='true']`, 'border-color:var(--dsw-alias-state-warn-primary, rgba(230,162,60,.65))')
  add(`.${s.cardHead}`, 'display:flex;align-items:flex-start;gap:' + v.space[12] + ';min-width:0')
  add(`.${s.cardTitles}`, 'display:flex;flex-direction:column;gap:' + v.space[2] + ';min-width:0;flex:1 1 auto')
  add(`.${s.lead}`, 'box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:36px;height:36px;border-radius:' + v.radius.md + ';background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.10));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:' + v.type.md + ';font-weight:' + v.weight.semibold + ';line-height:' + v.line.md + ';overflow:hidden')
  add(`.${s.title}`, 'margin:0;font-size:' + v.type.md + ';font-weight:' + v.weight.semibold + ';line-height:' + v.line.md + ';color:var(--dsw-alias-label-primary, inherit);overflow:hidden;text-overflow:ellipsis;white-space:nowrap')
  add(`.${s.vendor}`, 'margin:0;font-size:' + v.type.sm + ';line-height:' + v.line.sm + ';color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8));overflow:hidden;text-overflow:ellipsis;white-space:nowrap')
  add(`.${s.summary}`, 'margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:' + v.type.base + ';line-height:' + v.line.base + ';color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));word-break:break-word')
  add(`.${s.badges}`, 'display:flex;align-items:center;flex-wrap:wrap;gap:' + v.space[4] + ';min-width:0')
  add(`.${s.badge}`, 'box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:18px;padding:0 ' + v.space[6] + ';border-radius:' + v.radius.pill + ';background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.10));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:' + v.type.xs + ';font-weight:' + v.weight.medium + ';line-height:' + v.line.xs + ';white-space:nowrap')
  add(`.${s.badge}[data-tone='category']`, 'background:var(--dsw-alias-state-business-tertiary, rgba(64,158,255,.14));color:var(--dsw-alias-state-business-primary, rgba(64,158,255,.95))')
  add(`.${s.actions}`, 'display:flex;align-items:center;gap:' + v.space[8] + ';margin-top:auto;padding-top:' + v.space[4] + ';min-width:0')
  add(`.${s.detail}`, 'display:flex;flex-direction:column;gap:' + v.space[12] + ';min-width:0')
  add(`.${s.detailMeta}`, 'display:flex;flex-wrap:wrap;align-items:center;gap:' + v.space[8] + ';font-size:' + v.type.sm + ';line-height:' + v.line.sm + ';color:var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))')
  add(`.${s.detailLabel}`, 'margin:0;font-size:' + v.type.sm + ';font-weight:' + v.weight.semibold + ';line-height:' + v.line.sm + ';color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9))')
  add(`.${s.detailValue}`, 'margin:0;font-size:' + v.type.base + ';line-height:' + v.line.base + ';color:var(--dsw-alias-label-primary, inherit);word-break:break-word')
  add(`.${s.detailDesc}`, 'margin:0;font-size:' + v.type.base + ';line-height:' + v.line.base + ';color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));white-space:pre-wrap;word-break:break-word')
  add(`.${s.detailSection}`, 'display:flex;flex-direction:column;gap:' + v.space[6] + ';min-width:0')
  add(`.${s.detailTags}`, 'display:flex;flex-wrap:wrap;gap:' + v.space[4] + ';min-width:0')
  add(`.${s.tag}`, 'display:inline-flex;align-items:center;height:20px;padding:0 ' + v.space[8] + ';border-radius:' + v.radius.pill + ';background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.10));color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));font-size:' + v.type.xs + ';line-height:' + v.line.xs)
  add(`.${s.detailServers}`, 'display:flex;flex-direction:column;gap:' + v.space[4] + ';min-width:0')
  add(`.${s.server}`, 'box-sizing:border-box;padding:' + v.space[8] + ';border:1px solid ' + border + ';border-radius:' + v.radius.sm + ';background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.06));font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:' + v.type.sm + ';line-height:' + v.line.sm + ';color:var(--dsw-alias-label-secondary, rgba(127,127,127,.9));word-break:break-all')
  add(`.${s.tokenRow}`, 'display:flex;flex-direction:column;gap:' + v.space[4] + ';min-width:0')
  add(`.${s.tokenInput}`, 'box-sizing:border-box;width:100%;height:32px;padding:0 ' + v.space[12] + ';border:1px solid ' + borderHover + ';border-radius:' + v.radius.sm + ';background:var(--dsw-alias-bg-module-platform, rgba(127,127,127,.08));color:var(--dsw-alias-label-primary, inherit);font:inherit;font-size:' + v.type.sm)
  add(`.${s.tokenInput}:focus-visible`, focus)
  add(`.${s.detailActions}`, 'display:flex;align-items:center;gap:' + v.space[8] + ';padding-top:' + v.space[4])

  rules.push(`@container (max-width:959px){.${s.grid}{grid-template-columns:repeat(2,minmax(0,1fr))}}`)
  rules.push(`@container (max-width:639px){.${s.grid}{grid-template-columns:1fr}}`)
  rules.push(`@supports not (container-type:inline-size){@media (max-width:959px){.${s.grid}{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:639px){.${s.grid}{grid-template-columns:1fr}}}`)
  rules.push(`@media (prefers-reduced-motion:reduce){.${s.root},.${s.root} *{transition-duration:${m.reduce} !important;animation:none !important}}`)
  return assertNoRawColor(rules.join('\n'))
}

export const MARKET_SKIN_CSS = marketSkinCss()

const injected = new WeakMap<object, { node: StyleNodeLike; refs: number }>()
interface StyleNodeLike { id?: string; textContent?: string; parentNode?: { removeChild?(node: StyleNodeLike): unknown } }

/** Inject the market stylesheet once per document; disposers are idempotent and ref-counted. */
export function injectMarketStyles(doc?: StyleDocumentLike): () => void {
  const host = doc ?? (globalThis as { document?: StyleDocumentLike }).document
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  const key = host as unknown as object
  let live = injected.get(key)
  if (!live) {
    const node = host.createElement('style') as StyleNodeLike
    node.id = SKIN_MARKET_STYLE_ID
    node.textContent = marketSkinCss()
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
