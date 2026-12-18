import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BUNDLED_CATALOG, type CatalogEntry } from '../src/market/catalog.ts'
import { MarketDetail, MarketView } from '../src/client/views/market.ts'
import { SKIN_MARKET } from '../src/client/visual/skin-market.ts'
import { getLang, setLang, t } from '../src/client/i18n.ts'
import type { VNode } from '../src/client/shell.ts'

function walk(node: VNode, out: VNode[] = []): VNode[] {
  out.push(node)
  for (const child of node.children) if (typeof child !== 'string') walk(child, out)
  return out
}
function text(node: VNode): string {
  return node.children.map((child) => typeof child === 'string' ? child : text(child)).join('')
}
function byClass(root: VNode, cls: string): VNode[] {
  return walk(root).filter((node) => String(node.props.class ?? '').split(/\s+/).includes(cls))
}
function card(root: VNode, id: string): VNode {
  const found = byClass(root, SKIN_MARKET.card).find((node) => node.props['data-entry'] === id)
  if (!found) throw new Error('missing card ' + id)
  return found
}
function originalBadges(root: VNode): VNode[] {
  return walk(root).filter((node) => node.props['data-badge'] === 'original')
}

const filesystem = BUNDLED_CATALOG.find((entry) => entry.id === 'filesystem')!
const zh = filesystem.i18n!.zh!
const englishFields = { ...filesystem }
delete englishFields.i18n
const remote: CatalogEntry = {
  ...englishFields, id: 'remote-no-i18n', name: 'Remote Only', summary: 'Remote summary',
  description: 'Remote description', tags: ['remote-tag'],
}

beforeEach(() => { setLang('en') })
afterEach(() => { setLang('en') })

describe('MarketView content language', () => {
  it('renders Chinese copy for zh and the English original for en', () => {
    setLang('zh')
    expect(getLang()).toBe('zh')
    const zhTree = MarketView({ entries: BUNDLED_CATALOG })
    const zhCard = card(zhTree, 'filesystem')
    expect(byClass(zhCard, SKIN_MARKET.title).map(text)).toEqual([zh.name])
    expect(zh.name).toBe('文件系统')
    expect(byClass(zhCard, SKIN_MARKET.summary).map(text)).toEqual([zh.summary])
    expect(byClass(zhCard, SKIN_MARKET.lead).map(text)).toEqual(['文'])
    expect(zhCard.props['aria-label']).toBe(zh.name)
    expect(byClass(zhCard, SKIN_MARKET.title)[0]!.props.title).toBe(zh.name)
    expect(originalBadges(zhCard)).toHaveLength(0)

    setLang('en')
    const enTree = MarketView({ entries: BUNDLED_CATALOG })
    const enCard = card(enTree, 'filesystem')
    expect(byClass(enCard, SKIN_MARKET.title).map(text)).toEqual([filesystem.name])
    expect(byClass(enCard, SKIN_MARKET.summary).map(text)).toEqual([filesystem.summary])
    expect(byClass(enCard, SKIN_MARKET.lead).map(text)).toEqual(['F'])
    expect(enCard.props['aria-label']).toBe(filesystem.name)
    expect(originalBadges(enCard)).toHaveLength(0)
  })

  it('renders Chinese description and tags in the detail drawer and falls back on en', () => {
    setLang('zh')
    const zhDetail = MarketDetail({ entry: filesystem })
    expect(byClass(zhDetail, SKIN_MARKET.detailDesc).map(text)).toEqual([zh.description])
    expect(byClass(zhDetail, SKIN_MARKET.tag).map(text)).toEqual(zh.tags)
    expect(originalBadges(zhDetail)).toHaveLength(0)

    setLang('en')
    const enDetail = MarketDetail({ entry: filesystem })
    expect(byClass(enDetail, SKIN_MARKET.detailDesc).map(text)).toEqual([filesystem.description])
    expect(byClass(enDetail, SKIN_MARKET.tag).map(text)).toEqual(filesystem.tags)
  })

  it('falls back to the English original with an 原文 badge for an entry missing i18n in zh', () => {
    setLang('zh')
    const tree = MarketView({ entries: [remote] })
    const remoteCard = card(tree, remote.id)
    expect(byClass(remoteCard, SKIN_MARKET.title).map(text)).toEqual(['Remote Only'])
    expect(byClass(remoteCard, SKIN_MARKET.summary).map(text)).toEqual(['Remote summary'])
    expect(byClass(remoteCard, SKIN_MARKET.lead).map(text)).toEqual(['R'])
    expect(originalBadges(remoteCard).map(text)).toEqual(['原文'])
    expect(text(tree)).not.toContain('undefined')
    expect(text(tree)).not.toContain('[object Object]')

    const detail = MarketDetail({ entry: remote })
    expect(byClass(detail, SKIN_MARKET.detailDesc).map(text)).toEqual(['Remote description'])
    expect(byClass(detail, SKIN_MARKET.tag).map(text)).toEqual(['remote-tag'])
    expect(originalBadges(detail).map(text)).toEqual(['原文'])

    setLang('en')
    const enTree = MarketView({ entries: [remote] })
    expect(originalBadges(enTree)).toHaveLength(0)
    expect(originalBadges(MarketDetail({ entry: remote }))).toHaveLength(0)
  })

  it('mixes translated and fallback fields without marking a partially translated entry as original', () => {
    const partial: CatalogEntry = { ...remote, id: 'partial-zh', i18n: { zh: { name: '部分译文' } } }
    setLang('zh')
    const tree = MarketView({ entries: [partial] })
    const partialCard = card(tree, partial.id)
    expect(byClass(partialCard, SKIN_MARKET.title).map(text)).toEqual(['部分译文'])
    expect(byClass(partialCard, SKIN_MARKET.summary).map(text)).toEqual(['Remote summary'])
    expect(originalBadges(partialCard)).toHaveLength(0)
    const detail = MarketDetail({ entry: partial })
    expect(byClass(detail, SKIN_MARKET.detailDesc).map(text)).toEqual(['Remote description'])
    expect(originalBadges(detail)).toHaveLength(0)
  })

  it('renders a third locale (ja) from catalog data while unknown chrome falls back to English', () => {
    const ja: CatalogEntry = {
      ...remote, id: 'ja-only', name: 'Japanese Fallback Name',
      i18n: { ja: { name: 'サンプル', summary: '日本語の要約', description: '日本語の説明', tags: ['文書'] } },
    }
    setLang('ja-JP')
    expect(getLang()).toBe('ja-JP')
    expect(t('retry')).toBe('Retry')
    const tree = MarketView({ entries: [ja] })
    const jaCard = card(tree, ja.id)
    expect(byClass(jaCard, SKIN_MARKET.title).map(text)).toEqual(['サンプル'])
    expect(byClass(jaCard, SKIN_MARKET.summary).map(text)).toEqual(['日本語の要約'])
    expect(originalBadges(jaCard)).toHaveLength(0)
    const detail = MarketDetail({ entry: ja })
    expect(byClass(detail, SKIN_MARKET.detailDesc).map(text)).toEqual(['日本語の説明'])
    expect(byClass(detail, SKIN_MARKET.tag).map(text)).toEqual(['文書'])
  })
})