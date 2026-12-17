import { describe, expect, it, vi } from 'vitest'
import { EmptyVisual, ErrorVisual, ERROR_DEFAULT_ADVICE_KEY, SkeletonVisual, STATE, skeletonMetrics, statesCss } from '../src/client/visual/states.ts'
import { CARD_METRICS, cardHeight } from '../src/client/visual/card.ts'
import { ROW_METRICS, rowHeight } from '../src/client/visual/row.ts'
import { SKELETON, SKELETON_SIZE, buttonClass, primitivesCss } from '../src/client/visual/primitives.ts'
import { assertNoRawColor } from '../src/client/visual/tokens.ts'
import type { VNode } from '../src/client/shell.ts'

function all(node: VNode, out: VNode[] = []): VNode[] {
  out.push(node)
  for (const child of node.children) if (typeof child !== 'string') all(child, out)
  return out
}

describe('visual states', () => {
  it('renders an empty state with icon, 15/600 title, hint and CTA', () => {
    const onAction = vi.fn()
    const node = EmptyVisual({ title: '还没有连接器', hint: '先导入一个连接器', actionLabel: '导入连接器', onAction })
    const nodes = all(node)
    expect(node.props).toMatchObject({ class: STATE.empty, role: 'status', 'data-state': 'empty' })
    expect(nodes.find((n) => n.props.class === STATE.emptyIcon)?.children).toEqual(['∅'])
    expect(nodes.find((n) => n.props.class === STATE.emptyTitle)?.children).toEqual(['还没有连接器'])
    expect(nodes.find((n) => n.props.class === STATE.emptyHint)?.children).toEqual(['先导入一个连接器'])
    const button = nodes.find((n) => n.tag === 'button')!
    expect(button.props.class).toContain(buttonClass('primary'))
    expect(button.children).toEqual(['导入连接器'])
    ;(button.props.onClick as () => void)()
    expect(onAction).toHaveBeenCalledTimes(1)
    const css = statesCss()
    expect(css).toContain(`.${STATE.emptyIcon}{`)
    expect(css).toMatch(new RegExp(`\\.${STATE.emptyIcon}\\{[^}]*width:40px;height:40px`))
    expect(css).toContain('font-size:15px;font-weight:600')
    expect(css).toContain('font-size:12px;line-height:18px')
  })

  it('keeps skeleton row/card sizes equal to the real row/card metrics', () => {
    expect(skeletonMetrics('card')).toEqual({ height: cardHeight(), paddingY: CARD_METRICS.paddingY, paddingX: CARD_METRICS.paddingX })
    expect(skeletonMetrics('row')).toEqual({ height: rowHeight(), paddingY: 0, paddingX: ROW_METRICS.paddingX })
    expect(skeletonMetrics('row').height).toBe(40)
    expect(skeletonMetrics('text')).toEqual({ height: 18, paddingY: 0, paddingX: 0 })
    expect(SKELETON_SIZE).toMatchObject({ card: cardHeight(), row: rowHeight(), text: 18 })
    expect(primitivesCss()).toContain(`.${SKELETON.card}{height:${cardHeight()}px`)
    expect(primitivesCss()).toContain(`.${SKELETON.row}{height:${rowHeight()}px`)
    const skeleton = SkeletonVisual('card')
    expect(skeleton.props).toMatchObject({ class: `${SKELETON.base} ${SKELETON.card}`, 'data-skeleton': 'card', 'aria-hidden': 'true' })
  })

  it('always carries an executable advice key and a retry action in errors', () => {
    const onRetry = vi.fn()
    const node = ErrorVisual({ title: '连接失败', reason: 'connection refused', adviceKey: 'check-daemon-and-retry', advice: '确认本地服务已启动后重试', retryLabel: '重试', onRetry })
    const nodes = all(node)
    expect(node.props).toMatchObject({ class: STATE.error, role: 'alert', 'data-state': 'error' })
    expect(nodes.find((n) => n.props.class === STATE.errorReason)?.children).toEqual(['connection refused'])
    const advice = nodes.find((n) => n.props.class === STATE.errorAdvice)!
    expect(advice.props['data-advice-key']).toBe('check-daemon-and-retry')
    expect(advice.children).toEqual(['确认本地服务已启动后重试'])
    const retry = nodes.find((n) => n.tag === 'button')!
    expect(String(retry.props.class)).toContain(STATE.errorRetry)
    ;(retry.props.onClick as () => void)()
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('falls back to a non-empty advice key rather than omitting it', () => {
    const node = ErrorVisual({ reason: 'boom' })
    const advice = all(node).find((n) => n.props.class === STATE.errorAdvice)!
    expect(advice.props['data-advice-key']).toBe(ERROR_DEFAULT_ADVICE_KEY)
    expect(String(advice.props['data-advice-key']).length).toBeGreaterThan(0)
    expect(advice.children).toEqual([ERROR_DEFAULT_ADVICE_KEY])
  })

  it('styles error surfaces with host state tokens and no raw colours', () => {
    const css = statesCss()
    expect(css).toMatch(new RegExp(`\\.${STATE.error}\\{[^}]*background:var\\(--dsw-alias-state-error-tertiary`))
    expect(css).toContain('border:1px solid var(--dsw-alias-state-error-primary')
    expect(() => assertNoRawColor(css)).not.toThrow()
  })
})
