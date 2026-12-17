/**
 * dsh-mcp-registry — sidebar row glyph (0.3.74 slice).
 *
 * `sidebar.panellist` is the host's row-icon list (16/18 px, host PanelIcon.tsx):
 * it paints each registration inside the row's `span.panelGlyph`. The page goes to
 * `main` only; this module owns what the row receives — the icon component and the
 * `renderRow(props)` contract the host calls with `{ size, active }`.
 */
declare function require(id: string): any

const React = require('react')

/** Props the host hands a `sidebar.panellist` component. */
export interface RowGlyphProps {
  size?: number
  active?: boolean
}

/**
 * The sidebar row glyph (16/18 px). Drawn with `currentColor` so it follows the
 * row's own text colour in every theme.
 */
export function McpRowIcon(props: RowGlyphProps = {}): any {
  const edge = typeof props?.size === 'number' && props.size > 0 ? props.size : 16
  return React.createElement('svg', {
    width: edge, height: edge, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true,
  },
  React.createElement('path', {
    d: 'M4 2v3.2M12 2v3.2M3 5.2h10v3H3z',
    stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round', strokeLinecap: 'round',
  }),
  React.createElement('path', {
    d: 'M5.6 8.2v2.1a2.4 2.4 0 0 0 4.8 0V8.2',
    stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round',
  }),
  React.createElement('circle', { cx: 8, cy: 13.2, r: 0.9, fill: 'currentColor' }))
}

/**
 * The row's `renderRow(props)` entry: accepts the host's `{ size, active }` props
 * and renders the glyph — never the page.
 */
export function renderRow(props: RowGlyphProps = {}): any {
  return React.createElement(McpRowIcon, props)
}
