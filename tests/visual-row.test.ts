import { describe, expect, it } from 'vitest'
import { ROW, ROW_CSS, ROW_HEIGHT, ROW_METRICS, rowClass, rowCss, rowHeight } from '../src/client/visual/row.ts'
import { VISUAL, assertNoRawColor } from '../src/client/visual/tokens.ts'

describe('visual row', () => {
  it('pins the row height to 40px with a 20px lead', () => {
    expect(ROW_HEIGHT).toBe(40)
    expect(rowHeight()).toBe(40)
    expect(ROW_METRICS.height).toBe(40)
    expect(ROW_METRICS.lead).toBe(20)
    expect(rowCss()).toContain('height:40px;min-height:40px')
    expect(rowCss()).toContain(`width:${ROW_METRICS.lead}px;height:${ROW_METRICS.lead}px`)
  })

  it('uses the 13px/500 title and 12px tertiary secondary line', () => {
    const css = rowCss()
    expect(css).toMatch(new RegExp(`\\.${ROW.title}\\{[^}]*font-size:${VISUAL.type.base};font-weight:${VISUAL.weight.medium}`))
    expect(css).toMatch(new RegExp(`\\.${ROW.sub}\\{[^}]*font-size:${VISUAL.type.sm};font-weight:${VISUAL.weight.regular};line-height:${VISUAL.line.sm};color:var\\(--dsw-alias-label-tertiary`))
    expect(css).toContain(`.${ROW.trailing}`)
  })

  it('hover changes only the row background colour', () => {
    const hover = new RegExp(`\\.${ROW.base}:hover\\{([^}]*)\\}`).exec(rowCss())?.[1] ?? ''
    expect(hover).toMatch(/^background-color:var\(--dsw-alias-interactive-bg-hover, /)
    expect(hover).not.toMatch(/box-shadow|border|opacity|transform|(^|;)color:/)
    expect(rowCss()).toContain('background-color:var(--dsw-alias-interactive-bg-hover')
  })

  it('keeps the selected class exclusive and paints a 2px left bar', () => {
    expect(rowClass()).toBe(ROW.base)
    expect(rowClass(false)).toBe(ROW.base)
    expect(rowClass(true)).toBe(`${ROW.base} ${ROW.selected}`)
    expect(rowClass(true).split(' ')).toEqual([ROW.base, ROW.selected])
    const css = rowCss()
    expect(css).toMatch(new RegExp(`\\.${ROW.selected}::before\\{[^}]*width:2px`))
    expect(css).toContain('background:var(--dsw-alias-brand-primary')
    expect(css).toContain(`.${ROW.selected}{background:var(--dsw-alias-bg-layer-2`)
  })

  it('never emits raw colours outside var fallbacks', () => {
    expect(() => assertNoRawColor(rowCss())).not.toThrow()
    expect(ROW_CSS).toContain('mcr_v2_row')
  })
})
