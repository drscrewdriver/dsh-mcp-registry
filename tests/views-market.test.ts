import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setLang } from '../src/client/i18n.ts'
import { BUNDLED_CATALOG, type CatalogEntry } from '../src/market/catalog.ts'
import { MARKET_GROUP_PREVIEW, MarketDetail, MarketView, marketGroups, type MarketViewProps } from '../src/client/views/market.ts'
import { SKIN_MARKET } from '../src/client/visual/skin-market.ts'
import { h, type VNode } from '../src/client/shell.ts'

function walk(node: VNode, out: VNode[] = []): VNode[] {
  out.push(node)
  for (const child of node.children) if (typeof child !== 'string') walk(child, out)
  return out
}
function text(node: VNode): string {
  return node.children.map((child) => typeof child === 'string' ? child : text(child)).join('')
}
function byAction(root: VNode, action: string): VNode[] {
  return walk(root).filter((node) => node.props['data-action'] === action)
}
function byClass(root: VNode, cls: string): VNode[] {
  return walk(root).filter((node) => String(node.props.class ?? '').split(/\s+/).includes(cls))
}
function click(node: VNode): void {
  ;(node.props.onClick as (() => void) | undefined)?.()
}

beforeEach(() => { setLang('en') })

const NOOP_PROPS: MarketViewProps = { entries: BUNDLED_CATALOG }
const labelsZh = { recommended: '推荐', detail: '详情', connect: '连接', config: '配置', showAll: '查看全部 {count} 个', groupCount: '{count} 个' }

describe('marketGroups', () => {
  it('groups by category in first-seen order and counts every member', () => {
    const groups = marketGroups(BUNDLED_CATALOG)
    expect(groups.map((group) => group.category)).toEqual(['开发工具', '效率工具', '知识检索'])
    expect(groups.map((group) => group.count)).toEqual([2, 2, 3])
    expect(groups[0]!.entries.map((entry) => entry.id)).toEqual(['filesystem', 'playwright'])
    expect(marketGroups([])).toEqual([])
  })
})

describe('MarketView segments and toolbar', () => {
  it('renders market/connected segments with counts and emits segment changes', () => {
    const onSegment = vi.fn()
    const tree = MarketView({ ...NOOP_PROPS, onSegment, connectedIds: ['memory', 'filesystem'] })
    expect(tree.props['data-segment']).toBe('market')
    const tabs = walk(tree).filter((node) => node.props.role === 'tab')
    expect(tabs).toHaveLength(2)
    expect(tabs.map((tab) => text(tab))).toEqual(['市场7', '已连接2'])
    expect(tabs[0]!.props['aria-selected']).toBe('true')
    expect(tabs[1]!.props['aria-selected']).toBe('false')
    click(tabs[1]!)
    expect(onSegment).toHaveBeenCalledWith('connected')
    click(tabs[0]!)
    expect(onSegment).toHaveBeenLastCalledWith('market')
  })

  it('mounts the existing connected content in the connected segment', () => {
    const connected = h('div', { 'data-existing-connectors': 'keep' }, 'Files probe rows')
    const tree = MarketView({ ...NOOP_PROPS, segment: 'connected', connectedContent: connected, connectedIds: ['a'] })
    expect(tree.props['data-segment']).toBe('connected')
    expect(walk(tree).some((node) => node.props['data-existing-connectors'] === 'keep')).toBe(true)
    expect(text(tree)).toContain('Files probe rows')
    expect(byClass(tree, SKIN_MARKET.card)).toHaveLength(0)
    const empty = MarketView({ ...NOOP_PROPS, segment: 'connected', connectedIds: [] })
    expect(walk(empty).some((node) => node.props['data-state'] === 'empty')).toBe(true)
  })

  it('wires search input and refresh, and shows the catalog source', () => {
    const onQuery = vi.fn()
    const onRefresh = vi.fn()
    const tree = MarketView({ ...NOOP_PROPS, query: '', source: 'remote', labels: labelsZh, onQuery, onRefresh })
    const search = byAction(tree, 'market-search')[0]!
    ;(search.props.onInput as (e: unknown) => void)({ target: { value: 'docs' } })
    expect(onQuery).toHaveBeenCalledWith('docs')
    expect(text(tree)).toContain('远程目录')
    click(byAction(tree, 'market-refresh')[0]!)
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })
})

describe('MarketView chips, groups and cards', () => {
  it('renders all/featured/category pills with counts and reports category picks', () => {
    const onCategory = vi.fn()
    const tree = MarketView({ ...NOOP_PROPS, labels: labelsZh, onCategory })
    const all = byAction(tree, 'market-chip-all')[0]!
    const featured = byAction(tree, 'market-chip-featured')[0]!
    const dev = byAction(tree, 'market-chip-开发工具')[0]!
    expect(all.props['data-count']).toBe('7')
    expect(featured.props['data-count']).toBe('3')
    expect(dev.props['data-count']).toBe('2')
    expect(text(all)).toBe('全部7')
    expect(text(featured)).toBe('推荐3')
    expect(text(dev)).toBe('开发工具2')
    expect(all.props['aria-pressed']).toBe('true')
    expect(String(all.props.class)).toContain(SKIN_MARKET.chipActive)
    click(dev)
    expect(onCategory).toHaveBeenCalledWith('开发工具')
    click(featured)
    expect(onCategory).toHaveBeenLastCalledWith('featured')
  })

  it('shows a featured area plus category groups with a 查看全部 N 个 action', () => {
    const onShowAll = vi.fn()
    const tree = MarketView({ ...NOOP_PROPS, labels: labelsZh, onShowAll })
    const featuredSection = walk(tree).find((node) => node.props['data-section'] === 'featured')!
    expect(text(featuredSection)).toContain('推荐')
    expect(byClass(featuredSection, SKIN_MARKET.card)).toHaveLength(3)
    const groups = walk(tree).filter((node) => node.props['data-section'] === '开发工具' || node.props['data-section'] === '效率工具' || node.props['data-section'] === '知识检索')
    expect(groups).toHaveLength(3)
    const actions = byAction(tree, 'market-show-all')
    expect(actions.length).toBeGreaterThanOrEqual(3)
    expect(actions.some((node) => text(node) === '查看全部 2 个')).toBe(true)
    click(actions.find((node) => node.props['data-category'] === '开发工具')!)
    expect(onShowAll).toHaveBeenCalledWith('开发工具')
  })

  it('truncates a large category to previewLimit while keeping the real total on the button', () => {
    const base = BUNDLED_CATALOG[0]!
    const many: CatalogEntry[] = Array.from({ length: 6 }, (_, i) => ({ ...base, id: `item-${i}`, name: `Item ${i}`, featured: false }))
    const tree = MarketView({ entries: many, labels: labelsZh, previewLimit: 2, onShowAll: () => {} })
    expect(byClass(tree, SKIN_MARKET.grid).filter((node) => node.props['data-group'] === '开发工具')).toHaveLength(1)
    const cards = byClass(tree, SKIN_MARKET.card)
    expect(cards).toHaveLength(2)
    expect(byAction(tree, 'market-show-all')[0]!.props['data-category']).toBe('开发工具')
    expect(text(byAction(tree, 'market-show-all')[0]!)).toBe('查看全部 6 个')
  })

  it('renders a selected category in full without the preview cap', () => {
    const tree = MarketView({ ...NOOP_PROPS, labels: labelsZh, category: '开发工具', onShowAll: () => {} })
    expect(byClass(tree, SKIN_MARKET.card)).toHaveLength(2)
    expect(walk(tree).some((node) => node.props['data-section'] === 'featured')).toBe(false)
    expect(byAction(tree, 'market-show-all')).toHaveLength(0)
  })

  it('renders card fields, featured border class and Detail/Connect buttons', () => {
    const onOpen = vi.fn()
    const onConnect = vi.fn()
    const tree = MarketView({ ...NOOP_PROPS, labels: labelsZh, onOpen, onConnect })
    const card = byClass(tree, SKIN_MARKET.card).find((node) => node.props['data-entry'] === 'filesystem')!
    expect(card.props.class).toContain(SKIN_MARKET.cardFeatured)
    expect(card.props['data-featured']).toBe('true')
    expect(text(card)).toContain('Filesystem')
    expect(text(card)).toContain('开发工具')
    expect(text(card)).toContain('无需认证')
    expect(byClass(card, SKIN_MARKET.lead)[0]!.children).toEqual(['F'])
    expect(byClass(card, SKIN_MARKET.summary)).toHaveLength(1)
    expect(byClass(card, SKIN_MARKET.title)[0]!.children).toEqual(['Filesystem'])
    const detail = byAction(card, 'market-detail')[0]!
    const connect = byAction(card, 'market-connect')[0]!
    expect(text(detail)).toBe('详情')
    expect(text(connect)).toBe('连接')
    click(detail)
    expect(onOpen).toHaveBeenCalledWith(BUNDLED_CATALOG[0])
    click(connect)
    expect(onConnect).toHaveBeenCalledWith(BUNDLED_CATALOG[0], '')
  })

  it('keeps whole-card click opening details and stops action clicks from bubbling', () => {
    const onOpen = vi.fn()
    const onConnect = vi.fn()
    const tree = MarketView({ ...NOOP_PROPS, labels: labelsZh, onOpen, onConnect })
    const card = byClass(tree, SKIN_MARKET.card).find((node) => node.props['data-entry'] === 'memory')!
    const stop = vi.fn()
    ;(card.props.onClick as () => void)()
    expect(onOpen).toHaveBeenCalledWith(BUNDLED_CATALOG[1])
    const connect = byAction(card, 'market-connect')[0]!
    ;(connect.props.onClick as (e: unknown) => void)({ stopPropagation: stop })
    expect(stop).toHaveBeenCalledTimes(1)
    expect(onConnect).toHaveBeenCalledWith(BUNDLED_CATALOG[1], '')
  })

  it('turns the primary button into 配置 for an already-connected id', () => {
    const onConfig = vi.fn()
    const onOpen = vi.fn()
    const tree = MarketView({ ...NOOP_PROPS, labels: labelsZh, connectedIds: ['memory'], onConfig, onOpen })
    const card = byClass(tree, SKIN_MARKET.card).find((node) => node.props['data-entry'] === 'memory')!
    expect(byAction(card, 'market-connect')).toHaveLength(0)
    const config = byAction(card, 'market-config')[0]!
    expect(text(config)).toBe('配置')
    click(config)
    expect(onConfig).toHaveBeenCalledWith('memory')
    expect(onOpen).not.toHaveBeenCalled()
  })
})

describe('MarketView loading / error / empty states', () => {
  it('shows six card skeletons while loading', () => {
    const tree = MarketView({ entries: [], loading: true })
    expect(tree.props['data-state']).toBe('loading')
    const skeletons = walk(tree).filter((node) => node.props['data-skeleton'] === 'card')
    expect(skeletons).toHaveLength(6)
    expect(walk(tree).some((node) => node.props['data-skeleton-count'] === '6')).toBe(true)
    expect(byAction(tree, 'market-chip-all')).toHaveLength(0)
  })

  it('shows a retryable ErrorVisual on failure and can keep bundled cards under a banner', () => {
    const onRetry = vi.fn()
    const failed = MarketView({ entries: [], error: 'network down', onRetry })
    expect(failed.props['data-state']).toBe('error')
    const errorBox = walk(failed).find((node) => node.props['data-state'] === 'error' && node.props.role === 'alert')!
    expect(text(errorBox)).toContain('network down')
    const retry = walk(errorBox).find((node) => text(node) === '重试' && node.tag === 'button')!
    click(retry)
    expect(onRetry).toHaveBeenCalledTimes(1)
    const withFallback = MarketView({ entries: BUNDLED_CATALOG, error: 'remote down', onRetry, labels: labelsZh })
    expect(walk(withFallback).some((node) => node.props.role === 'alert' && text(node).includes('remote down'))).toBe(true)
    expect(byClass(withFallback, SKIN_MARKET.card).length).toBeGreaterThan(0)
  })

  it('shows the empty market prompt with an Add connector action', () => {
    const onAdd = vi.fn()
    const tree = MarketView({ entries: [], onAdd })
    expect(tree.props['data-state']).toBe('empty')
    expect(text(tree)).toContain('配置远程目录源（catalogUrl）')
    const add = walk(tree).find((node) => node.tag === 'button' && text(node) === '添加连接器')!
    click(add)
    expect(onAdd).toHaveBeenCalledTimes(1)
    expect(MARKET_GROUP_PREVIEW).toBe(4)
  })

  it('shows a no-match EmptyVisual instead of pretending the catalog is empty', () => {
    const tree = MarketView({ ...NOOP_PROPS, query: 'zzz-no-such', labels: labelsZh, onCategory: () => {} })
    expect(text(tree)).toContain('没有匹配的连接器')
    expect(byClass(tree, SKIN_MARKET.card)).toHaveLength(0)
  })
})

describe('MarketDetail', () => {
  const bearer: CatalogEntry = { ...BUNDLED_CATALOG[4]!, auth: 'bearer', tags: ['docs', 'remote'] }

  it('renders description, vendor, tags, server, auth, homepage and a password token field', () => {
    const tree = MarketDetail({ entry: bearer, token: '' })
    expect(tree.props['data-market-detail']).toBe('context7')
    expect(tree.props['data-auth']).toBe('bearer')
    expect(text(tree)).toContain(bearer.vendor)
    expect(text(tree)).toContain(bearer.description)
    expect(text(tree)).toContain('https://mcp.context7.com/mcp')
    expect(text(tree)).toContain('Bearer')
    expect(byClass(tree, SKIN_MARKET.tag).map((node) => text(node))).toEqual(['docs', 'remote'])
    const link = walk(tree).find((node) => node.tag === 'a')!
    expect(link.props.href).toBe('https://context7.com')
    const input = byAction(tree, 'market-token')[0]!
    expect(input.tag).toBe('input')
    expect(input.props.type).toBe('password')
    expect(String(input.props.class)).toContain(SKIN_MARKET.tokenInput)
  })

  it('keeps bearer connect disabled until a token is entered, then emits entry + token', () => {
    const onToken = vi.fn()
    const onConnect = vi.fn()
    const empty = MarketDetail({ entry: bearer, token: '', onToken, onConnect })
    const input = byAction(empty, 'market-token')[0]!
    ;(input.props.onInput as (e: unknown) => void)({ target: { value: 'tok-123' } })
    expect(onToken).toHaveBeenCalledWith('tok-123')
    const button = byAction(empty, 'market-connect')[0]!
    expect(button.props.disabled).toBe(true)
    click(button)
    expect(onConnect).not.toHaveBeenCalled()
    const filled = MarketDetail({ entry: bearer, token: 'tok-123', onConnect })
    const enabled = byAction(filled, 'market-connect')[0]!
    expect(enabled.props.disabled).toBeUndefined()
    click(enabled)
    expect(onConnect).toHaveBeenCalledWith(bearer, 'tok-123')
  })

  it('offers 配置 instead of the token form for a connected bearer entry', () => {
    const onConfig = vi.fn()
    const tree = MarketDetail({ entry: bearer, connected: true, onConfig })
    expect(tree.props['data-connected']).toBe('true')
    expect(byAction(tree, 'market-token')).toHaveLength(0)
    const button = byAction(tree, 'market-config')[0]!
    expect(text(button)).toBe('配置')
    click(button)
    expect(onConfig).toHaveBeenCalledWith('context7')
  })
})