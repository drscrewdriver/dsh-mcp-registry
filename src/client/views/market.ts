/**
 * MCP connector market view (pure VNode builders).
 *
 * MarketView renders the segmented market/connected screen, search, category
 * pills, featured area, per-category groups and cards. MarketDetail is the
 * drawer body. The host (panel) owns state and supplies callbacks.
 */
import { h, type VNode } from '../shell.ts'
import { buttonClass } from '../visual/primitives.ts'
import { SKIN_MARKET } from '../visual/skin-market.ts'
import { EmptyVisual, ErrorVisual, SkeletonVisual } from '../visual/states.ts'
import { categoryCounts, isConnectable, listCatalog, type CatalogEntry } from '../../market/catalog.ts'
import { catalogText } from '../../market/catalog-text.ts'
import { getLang } from '../i18n.ts'

export type MarketSegment = 'market' | 'connected'
export type MarketCategory = string

export interface MarketGroup {
  category: string
  entries: CatalogEntry[]
  count: number
}

/** Group entries by category, preserving first-seen category and entry order. */
export function marketGroups(entries: readonly CatalogEntry[]): MarketGroup[] {
  const map = new Map<string, CatalogEntry[]>()
  for (const entry of entries) {
    const bucket = map.get(entry.category)
    if (bucket) bucket.push(entry)
    else map.set(entry.category, [entry])
  }
  return [...map].map(([category, list]) => ({ category, entries: list, count: list.length }))
}

export interface MarketLabels {
  marketTab: string
  connectedTab: string
  segmentsLabel: string
  searchPlaceholder: string
  refresh: string
  all: string
  recommended: string
  showAll: string
  groupCount: string
  categoriesLabel: string
  sourceBundled: string
  sourceRemote: string
  loading: string
  loadErrorTitle: string
  errorAdvice: string
  retry: string
  emptyTitle: string
  emptyHint: string
  addConnector: string
  noMatchTitle: string
  noMatchHint: string
  connectedEmptyTitle: string
  connectedEmptyHint: string
  authNone: string
  authBearer: string
  connect: string
  config: string
  detail: string
  tags: string
  servers: string
  authMode: string
  homepage: string
  tokenLabel: string
  tokenPlaceholder: string
  /** Badge shown when the UI language is not English but the entry has no translation. */
  original: string
}

export const MARKET_LABELS_ZH: MarketLabels = {
  marketTab: '市场', connectedTab: '已连接', segmentsLabel: '连接器分段',
  searchPlaceholder: '搜索连接器或场景…', refresh: '刷新',
  all: '全部', recommended: '推荐', showAll: '查看全部 {count} 个', groupCount: '{count} 个', categoriesLabel: '分类',
  sourceBundled: '内置目录', sourceRemote: '远程目录', loading: '正在加载连接器市场…',
  loadErrorTitle: '连接器市场加载失败', errorAdvice: '检查网络或 catalogUrl 配置后重试；内置目录仍可离线使用。', retry: '重试',
  emptyTitle: '市场里还没有可用的连接器', emptyHint: '配置远程目录源（catalogUrl），或先手动添加一个连接器。', addConnector: '添加连接器',
  noMatchTitle: '没有匹配的连接器', noMatchHint: '换个关键词，或切回「全部」查看更多连接器。',
  connectedEmptyTitle: '还没有已连接的连接器', connectedEmptyHint: '到「市场」选一个连接器，连接后会出现在这里。',
  authNone: '无需认证', authBearer: 'Bearer', connect: '连接', config: '配置', detail: '详情',
  tags: '标签', servers: '服务器', authMode: '认证方式', homepage: '主页',
  tokenLabel: 'Bearer Token', tokenPlaceholder: '粘贴访问令牌（仅保存在本机连接器配置）',
  original: '原文',
}

export const MARKET_LABELS_EN: MarketLabels = {
  marketTab: 'Market', connectedTab: 'Connected', segmentsLabel: 'Connector sections',
  searchPlaceholder: 'Search connectors or use cases…', refresh: 'Refresh',
  all: 'All', recommended: 'Featured', showAll: 'View all {count}', groupCount: '{count}', categoriesLabel: 'Categories',
  sourceBundled: 'Built-in catalog', sourceRemote: 'Remote catalog', loading: 'Loading the connector market…',
  loadErrorTitle: 'Failed to load the connector market', errorAdvice: 'Check the network or catalogUrl, then retry; built-in entries remain available offline.', retry: 'Retry',
  emptyTitle: 'No connectors in the market yet', emptyHint: 'Configure a remote catalogUrl or add a connector manually.', addConnector: 'Add connector',
  noMatchTitle: 'No matching connectors', noMatchHint: 'Try another keyword or switch back to All.',
  connectedEmptyTitle: 'No connected connectors yet', connectedEmptyHint: 'Pick one from Market; it appears here after connecting.',
  authNone: 'No auth', authBearer: 'Bearer', connect: 'Connect', config: 'Configure', detail: 'Details',
  tags: 'Tags', servers: 'Server', authMode: 'Authentication', homepage: 'Homepage',
  tokenLabel: 'Bearer token', tokenPlaceholder: 'Paste an access token (stored only in the local connector config)',
  original: 'Original',
}

export const MARKET_GROUP_PREVIEW = 4

function resolveLabels(labels?: Partial<MarketLabels>): MarketLabels {
  return { ...MARKET_LABELS_ZH, ...(labels ?? {}) }
}

function withCount(template: string, count: number): string {
  return template.replace(/\{count\}/g, String(count))
}

function initialOf(entry: CatalogEntry, displayName: string): string {
  const name = (displayName || entry.vendor || entry.id).trim()
  return name.length > 0 ? name.slice(0, 1).toUpperCase() : '?'
}

function authLabel(entry: CatalogEntry, labels: MarketLabels): string {
  return entry.auth === 'bearer' ? labels.authBearer : labels.authNone
}

type ClickEvent = { stopPropagation?: () => void }

export interface MarketViewProps {
  entries?: readonly CatalogEntry[]
  categories?: Record<string, number>
  loading?: boolean
  error?: string | null
  source?: string
  fetchedAt?: number | null
  segment?: MarketSegment
  query?: string
  category?: MarketCategory
  connectedIds?: readonly string[]
  previewLimit?: number
  labels?: Partial<MarketLabels>
  /** Existing 0.3.82-skinned connected list, mounted as the connected segment. */
  connectedContent?: VNode
  onSegment?: (next: MarketSegment) => void
  onQuery?: (next: string) => void
  onCategory?: (next: MarketCategory) => void
  onShowAll?: (category: string) => void
  onRetry?: () => void
  onRefresh?: () => void
  onOpen?: (entry: CatalogEntry) => void
  onConnect?: (entry: CatalogEntry, token: string) => void
  onConfig?: (id: string) => void
  onAdd?: () => void
}

function segmentButton(id: MarketSegment, label: string, count: number, active: boolean, onPick?: (next: MarketSegment) => void): VNode {
  return h('button', {
    type: 'button', role: 'tab', class: `${SKIN_MARKET.segment}${active ? ' ' + SKIN_MARKET.segmentActive : ''}`,
    'aria-selected': active ? 'true' : 'false', 'data-action': `market-segment-${id}`, 'data-count': String(count),
    onClick: () => { onPick?.(id) },
  }, label, h('span', { class: SKIN_MARKET.sectionCount }, String(count)))
}

function cardNode(entry: CatalogEntry, props: MarketViewProps, labels: MarketLabels): VNode {
  const copy = catalogText(entry, getLang())
  const untranslated = !copy.localized && getLang() !== 'en'
  const connected = (props.connectedIds ?? []).includes(entry.id)
  const stop = (event?: ClickEvent): void => { event?.stopPropagation?.() }
  const open = (): void => { props.onOpen?.(entry) }
  const primary = (event?: ClickEvent): void => {
    stop(event)
    if (connected) { props.onConfig?.(entry.id); return }
    if (entry.auth === 'bearer' || !props.onConnect) { open(); return }
    props.onConnect(entry, '')
  }
  const cardClass = `${SKIN_MARKET.card}${entry.featured ? ' ' + SKIN_MARKET.cardFeatured : ''}`
  return h('article', {
    class: cardClass, 'data-entry': entry.id, 'data-featured': entry.featured ? 'true' : undefined,
    tabIndex: 0, 'aria-label': copy.name,
    onClick: open,
    onKeyDown: (event?: { key?: string; preventDefault?: () => void }) => {
      if (event?.key === 'Enter' || event?.key === ' ') { event.preventDefault?.(); open() }
    },
  },
    h('div', { class: SKIN_MARKET.cardHead },
      h('span', { class: SKIN_MARKET.lead, 'aria-hidden': 'true' }, initialOf(entry, copy.name)),
      h('div', { class: SKIN_MARKET.cardTitles },
        h('h3', { class: SKIN_MARKET.title, title: copy.name }, copy.name),
        h('p', { class: SKIN_MARKET.vendor }, entry.vendor),
      ),
    ),
    h('p', { class: SKIN_MARKET.summary }, copy.summary),
    h('div', { class: SKIN_MARKET.badges },
      h('span', { class: SKIN_MARKET.badge, 'data-tone': 'category', 'data-badge': 'category' }, entry.category),
      h('span', { class: SKIN_MARKET.badge, 'data-tone': 'auth', 'data-badge': 'auth' }, authLabel(entry, labels)),
      untranslated ? h('span', { class: SKIN_MARKET.badge, 'data-badge': 'original' }, labels.original) : null,
    ),
    h('div', { class: SKIN_MARKET.actions },
      h('button', { type: 'button', class: buttonClass('ghost'), 'data-action': 'market-detail', 'data-entry': entry.id, onClick: (event?: ClickEvent) => { stop(event); open() } }, labels.detail),
      h('button', {
        type: 'button', class: buttonClass('primary'), 'data-action': connected ? 'market-config' : 'market-connect', 'data-entry': entry.id,
        disabled: !isConnectable(entry) ? true : undefined,
        onClick: primary,
      }, connected ? labels.config : labels.connect),
    ),
  )
}

function gridNode(entries: readonly CatalogEntry[], props: MarketViewProps, labels: MarketLabels, group?: string): VNode {
  return h('div', { class: SKIN_MARKET.grid, 'data-group': group }, ...entries.map((entry) => cardNode(entry, props, labels)))
}

function sectionNode(title: string, entries: readonly CatalogEntry[], props: MarketViewProps, labels: MarketLabels, options: { group?: string; more?: boolean; preview?: number } = {}): VNode {
  const preview = options.preview ?? MARKET_GROUP_PREVIEW
  const shown = options.more ? entries.slice(0, Math.max(0, preview)) : entries
  const moreNode = options.more && options.group !== undefined
    ? h('button', {
        type: 'button', class: SKIN_MARKET.sectionMore, 'data-action': 'market-show-all', 'data-category': options.group,
        onClick: () => { const pick = props.onShowAll ?? props.onCategory; pick?.(options.group!) },
      }, withCount(labels.showAll, entries.length))
    : null
  return h('section', { class: SKIN_MARKET.section, 'data-section': options.group ?? title },
    h('div', { class: SKIN_MARKET.sectionHead },
      h('h3', { class: SKIN_MARKET.sectionTitle }, title),
      h('span', { class: SKIN_MARKET.sectionCount }, withCount(labels.groupCount, entries.length)),
      moreNode,
    ),
    gridNode(shown, props, labels, options.group),
  )
}

export function MarketView(props: MarketViewProps): VNode {
  const labels = resolveLabels(props.labels)
  const all = props.entries ?? []
  const segment: MarketSegment = props.segment ?? 'market'
  const connectedIds = props.connectedIds ?? []
  const segments = h('div', { class: SKIN_MARKET.segments, role: 'tablist', 'aria-label': labels.segmentsLabel },
    segmentButton('market', labels.marketTab, all.length, segment === 'market', props.onSegment),
    segmentButton('connected', labels.connectedTab, connectedIds.length, segment === 'connected', props.onSegment),
  )
  if (segment === 'connected') {
    return h('div', { class: SKIN_MARKET.root, 'data-view': 'market', 'data-segment': 'connected' },
      segments,
      h('div', { class: SKIN_MARKET.content, 'data-panel': 'connected' },
        props.connectedContent ?? EmptyVisual({ title: labels.connectedEmptyTitle, hint: labels.connectedEmptyHint }),
      ),
    )
  }

  if (props.loading && all.length === 0) {
    const skeletons = Array.from({ length: 6 }, () => SkeletonVisual('card'))
    return h('div', { class: SKIN_MARKET.root, 'data-view': 'market', 'data-segment': 'market', 'data-state': 'loading' },
      segments,
      h('div', { class: SKIN_MARKET.content, 'data-panel': 'market', role: 'status', 'aria-label': labels.loading },
        h('div', { class: SKIN_MARKET.grid, 'data-skeleton-count': '6' }, ...skeletons),
      ),
    )
  }

  const error = typeof props.error === 'string' && props.error.length > 0 ? props.error : null
  if (error && all.length === 0) {
    return h('div', { class: SKIN_MARKET.root, 'data-view': 'market', 'data-segment': 'market', 'data-state': 'error' },
      segments,
      h('div', { class: SKIN_MARKET.content, 'data-panel': 'market' },
        ErrorVisual({ title: labels.loadErrorTitle, reason: error, advice: labels.errorAdvice, retryLabel: labels.retry, onRetry: props.onRetry }),
      ),
    )
  }

  if (all.length === 0) {
    return h('div', { class: SKIN_MARKET.root, 'data-view': 'market', 'data-segment': 'market', 'data-state': 'empty' },
      segments,
      h('div', { class: SKIN_MARKET.content, 'data-panel': 'market' },
        EmptyVisual({
          title: labels.emptyTitle, hint: labels.emptyHint,
          actionLabel: props.onAdd ? labels.addConnector : undefined, onAction: props.onAdd,
        }),
      ),
    )
  }

  const query = props.query ?? ''
  const selected = props.category ?? 'all'
  const counts = props.categories ?? categoryCounts(all)
  const chips = [
    { key: 'all', label: labels.all, count: all.length },
    { key: 'featured', label: labels.recommended, count: all.filter((entry) => entry.featured).length },
    ...Object.keys(counts).map((category) => ({ key: category, label: category, count: counts[category] ?? 0 })),
  ]
  const activeCategory = selected === 'all' || selected === 'featured' || Object.prototype.hasOwnProperty.call(counts, selected) ? selected : 'all'
  let scoped = listCatalog(all, { query, category: activeCategory === 'all' || activeCategory === 'featured' ? 'all' : activeCategory })
  if (activeCategory === 'featured') scoped = scoped.filter((entry) => entry.featured)

  const search = h('input', {
    type: 'search', class: SKIN_MARKET.search, value: query, placeholder: labels.searchPlaceholder,
    'aria-label': labels.searchPlaceholder, 'data-action': 'market-search',
    onInput: (event?: { target?: { value?: unknown } }) => { props.onQuery?.(String(event?.target?.value ?? '')) },
    onChange: (event?: { target?: { value?: unknown } }) => { props.onQuery?.(String(event?.target?.value ?? '')) },
  })
  const sourceLabel = props.source === 'remote' ? labels.sourceRemote : props.source === 'bundled' ? labels.sourceBundled : ''
  const toolbar = h('div', { class: SKIN_MARKET.toolbar },
    search,
    h('button', { type: 'button', class: buttonClass('ghost'), 'data-action': 'market-refresh', onClick: () => { props.onRefresh?.() } }, labels.refresh),
    sourceLabel ? h('span', { class: SKIN_MARKET.sectionCount, 'data-role': 'market-source' }, sourceLabel) : null,
  )
  const chipRow = h('div', { class: SKIN_MARKET.chips, role: 'group', 'aria-label': labels.categoriesLabel },
    ...chips.map((chip) => h('button', {
      type: 'button', class: `${SKIN_MARKET.chip}${activeCategory === chip.key ? ' ' + SKIN_MARKET.chipActive : ''}`,
      'aria-pressed': activeCategory === chip.key ? 'true' : 'false',
      'data-action': `market-chip-${chip.key}`, 'data-category': chip.key, 'data-count': String(chip.count),
      onClick: () => { props.onCategory?.(chip.key) },
    }, chip.label, h('span', { class: SKIN_MARKET.sectionCount }, String(chip.count))))
  )
  const errorBanner = error ? ErrorVisual({ title: labels.loadErrorTitle, reason: error, advice: labels.errorAdvice, retryLabel: labels.retry, onRetry: props.onRetry }) : null

  const sections: VNode[] = []
  if (scoped.length === 0) {
    sections.push(EmptyVisual({
      title: labels.noMatchTitle, hint: labels.noMatchHint,
      actionLabel: activeCategory !== 'all' && query === '' ? labels.all : undefined,
      onAction: activeCategory !== 'all' && query === '' ? () => { props.onCategory?.('all') } : undefined,
    }))
  } else if (activeCategory === 'featured') {
    sections.push(sectionNode(labels.recommended, scoped, props, labels))
  } else if (activeCategory !== 'all') {
    sections.push(sectionNode(activeCategory, scoped, props, labels, { group: activeCategory }))
  } else {
    const featured = scoped.filter((entry) => entry.featured)
    if (featured.length > 0) sections.push(sectionNode(labels.recommended, featured, props, labels, { group: 'featured' }))
    const preview = Number.isFinite(props.previewLimit) && (props.previewLimit ?? 0) > 0 ? props.previewLimit! : MARKET_GROUP_PREVIEW
    for (const group of marketGroups(scoped)) {
      sections.push(sectionNode(group.category, group.entries, props, labels, { group: group.category, more: true, preview }))
    }
  }

  return h('div', { class: SKIN_MARKET.root, 'data-view': 'market', 'data-segment': 'market' },
    segments,
    h('div', { class: SKIN_MARKET.content, 'data-panel': 'market' },
      errorBanner, toolbar, chipRow, ...sections,
    ),
  )
}

export interface MarketDetailProps {
  entry: CatalogEntry
  connected?: boolean
  token?: string
  busy?: boolean
  error?: string | null
  labels?: Partial<MarketLabels>
  onToken?: (next: string) => void
  onConnect?: (entry: CatalogEntry, token: string) => void
  onConfig?: (id: string) => void
}

/** Drawer body for one catalog entry (the panel wraps this in DrawerVisual). */
export function MarketDetail(props: MarketDetailProps): VNode {
  const entry = props.entry
  const labels = resolveLabels(props.labels)
  const copy = catalogText(entry, getLang())
  const untranslated = !copy.localized && getLang() !== 'en'
  const token = props.token ?? ''
  const connected = props.connected === true
  const needsToken = entry.auth === 'bearer' && !connected
  const disabled = !isConnectable(entry) || (needsToken && token.trim() === '')
  const serverText = entry.transport === 'streamable-http'
    ? entry.url
    : [entry.command, ...entry.args].filter(Boolean).join(' ')
  const liveConnect = (): void => {
    if (disabled) return
    if (connected) { props.onConfig?.(entry.id); return }
    props.onConnect?.(entry, token.trim())
  }
  const tokenRow = needsToken
    ? h('label', { class: SKIN_MARKET.tokenRow },
        h('span', { class: SKIN_MARKET.detailLabel }, labels.tokenLabel),
        h('input', {
          type: 'password', class: SKIN_MARKET.tokenInput, value: token, placeholder: labels.tokenPlaceholder,
          'aria-label': labels.tokenLabel, autocomplete: 'off', 'data-action': 'market-token',
          onInput: (event?: { target?: { value?: unknown } }) => { props.onToken?.(String(event?.target?.value ?? '')) },
          onChange: (event?: { target?: { value?: unknown } }) => { props.onToken?.(String(event?.target?.value ?? '')) },
        }),
      )
    : null
  return h('div', { class: SKIN_MARKET.detail, 'data-market-detail': entry.id, 'data-auth': entry.auth, 'data-connected': connected ? 'true' : 'false' },
    h('div', { class: SKIN_MARKET.detailMeta },
      h('span', { class: SKIN_MARKET.badge, 'data-tone': 'category' }, entry.category),
      h('span', { class: SKIN_MARKET.badge, 'data-tone': 'auth' }, authLabel(entry, labels)),
      untranslated ? h('span', { class: SKIN_MARKET.badge, 'data-badge': 'original' }, labels.original) : null,
      h('span', {}, entry.vendor),
    ),
    h('p', { class: SKIN_MARKET.detailDesc }, copy.description),
    copy.tags.length > 0
      ? h('div', { class: SKIN_MARKET.detailSection },
          h('p', { class: SKIN_MARKET.detailLabel }, labels.tags),
          h('div', { class: SKIN_MARKET.detailTags }, ...copy.tags.map((tag) => h('span', { class: SKIN_MARKET.tag }, tag))),
        )
      : null,
    h('div', { class: SKIN_MARKET.detailSection },
      h('p', { class: SKIN_MARKET.detailLabel }, labels.servers),
      h('div', { class: SKIN_MARKET.detailServers }, h('code', { class: SKIN_MARKET.server, 'data-transport': entry.transport }, serverText)),
    ),
    h('div', { class: SKIN_MARKET.detailSection },
      h('p', { class: SKIN_MARKET.detailLabel }, labels.authMode),
      h('p', { class: SKIN_MARKET.detailValue, 'data-auth-mode': entry.auth }, authLabel(entry, labels)),
    ),
    entry.homepage !== ''
      ? h('div', { class: SKIN_MARKET.detailSection },
          h('p', { class: SKIN_MARKET.detailLabel }, labels.homepage),
          h('a', { class: SKIN_MARKET.detailValue, href: entry.homepage, target: '_blank', rel: 'noreferrer noopener' }, entry.homepage),
        )
      : null,
    tokenRow,
    props.error ? ErrorVisual({ reason: props.error, advice: labels.errorAdvice }) : null,
    h('div', { class: SKIN_MARKET.detailActions },
      h('button', {
        type: 'button', class: buttonClass('primary'), 'data-action': connected ? 'market-config' : 'market-connect', 'data-entry': entry.id,
        disabled: disabled || props.busy === true ? true : undefined,
        onClick: liveConnect,
      }, connected ? labels.config : labels.connect),
    ),
  )
}
