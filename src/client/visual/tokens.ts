/**
 * dsh-mcp-registry — visual design system v2 tokens (0.3.75 slice).
 *
 * One source for the visual language: type scale, spacing, radii, elevation,
 * motion and the card grid. Colours never live here as literals — elevation
 * is always a `--dsw-alias-elevation-*` token with the host fallback inside
 * `var(...)`, so light/dark themes switch without a second palette.
 */

export interface VisualTokens {
  type: { xs: string; sm: string; base: string; md: string; lg: string; xl: string }
  line: { xs: string; sm: string; base: string; md: string; xl: string }
  weight: { regular: number; medium: number; semibold: number }
  space: { 2: string; 4: string; 6: string; 8: string; 12: string; 16: string; 20: string; 24: string; 32: string }
  radius: { sm: string; md: string; lg: string; pill: string }
  elevation: { e1: string; e2: string; e3: string }
  motion: { hover: string; enter: string; progress: string; reduce: string; easing: string }
  grid: { template: string; minCard: string; gap: string }
}

/** The six-step type scale, four radii, three elevations and motion contract. */
export const VISUAL: VisualTokens = {
  type: { xs: '11px', sm: '12px', base: '13px', md: '15px', lg: '18px', xl: '24px' },
  line: { xs: '16px', sm: '18px', base: '20px', md: '22px', xl: '32px' },
  weight: { regular: 400, medium: 500, semibold: 600 },
  space: {
    2: '2px', 4: '4px', 6: '6px', 8: '8px', 12: '12px',
    16: '16px', 20: '20px', 24: '24px', 32: '32px',
  },
  radius: { sm: '8px', md: '12px', lg: '16px', pill: '999px' },
  elevation: {
    e1: 'var(--dsw-alias-elevation-1, 0 1px 2px rgba(15,23,42,.06), 0 1px 1px rgba(15,23,42,.04))',
    e2: 'var(--dsw-alias-elevation-2, 0 4px 12px rgba(15,23,42,.10), 0 1px 2px rgba(15,23,42,.06))',
    e3: 'var(--dsw-alias-elevation-3, 0 12px 32px rgba(15,23,42,.16), 0 2px 6px rgba(15,23,42,.08))',
  },
  motion: { hover: '120ms', enter: '180ms', progress: '200ms', reduce: '0ms', easing: 'cubic-bezier(.2,.8,.2,1)' },
  grid: { template: 'repeat(auto-fill, minmax(280px, 1fr))', minCard: '280px', gap: '12px' },
}

const RAW_COLOUR = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/

/**
 * Throw when a stylesheet carries a raw colour outside a `var(...)` fallback.
 * Fallbacks inside `var(--token, ...)` are the one legal host-token pattern.
 */
export function assertNoRawColor(css: string): string {
  const withoutFallbacks = css.replace(/var\((?:[^()]|\([^()]*\))*\)/g, '')
  const hit = withoutFallbacks.match(RAW_COLOUR)
  if (hit) throw new Error('visual tokens contain a raw colour: ' + hit[0])
  return css
}

/**
 * Token declarations for the host root, scoped by the plugin prefix so two
 * plugins can never overwrite each other's variables. Every colour stays a
 * host alias; the stylesheet is self-checked before it is returned.
 */
export function tokenCss(): string {
  const declarations: string[] = []
  for (const [key, value] of Object.entries(VISUAL.type)) declarations.push(`--mcr-v2-type-${key}:${value}`)
  for (const [key, value] of Object.entries(VISUAL.line)) declarations.push(`--mcr-v2-line-${key}:${value}`)
  for (const [key, value] of Object.entries(VISUAL.weight)) declarations.push(`--mcr-v2-weight-${key}:${value}`)
  for (const [key, value] of Object.entries(VISUAL.space)) declarations.push(`--mcr-v2-space-${key}:${value}`)
  for (const [key, value] of Object.entries(VISUAL.radius)) declarations.push(`--mcr-v2-radius-${key}:${value}`)
  for (const [key, value] of Object.entries(VISUAL.elevation)) declarations.push(`--mcr-v2-elevation-${key}:${value}`)
  for (const [key, value] of Object.entries(VISUAL.motion)) declarations.push(`--mcr-v2-motion-${key}:${value}`)
  declarations.push(`--mcr-v2-grid-template:${VISUAL.grid.template}`)
  declarations.push(`--mcr-v2-grid-min-card:${VISUAL.grid.minCard}`)
  declarations.push(`--mcr-v2-grid-gap:${VISUAL.grid.gap}`)
  return assertNoRawColor(':root{' + declarations.join(';') + '}')
}
