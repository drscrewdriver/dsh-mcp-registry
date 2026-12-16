/**
 * dsh-mcp-registry — connectors view (0.3.56 slice).
 *
 * The second tab is the filterable list of registered connectors. Filtering and
 * sorting live in `filterRows`, a pure function, so the tab is testable without a
 * DOM and the host keeps owning the state: query/status/sort arrive as props and
 * every change leaves as one callback.
 *
 * Removal is deliberately two-step. The first click only arms the confirmation
 * (`onArmRemove`); the second click on the *same* row dispatches `onRemove`. A
 * render pass can therefore never remove a connector on its own, and a host that
 * supplies no arming channel gets a disabled button instead of a live one.
 */
import { t } from '../i18n.ts'
import { CLASS, type StatusTone } from '../theme.ts'
import { EmptyState, ErrorState, LoadingState, h, txt, type VNode } from '../shell.ts'
import type { Row, StatusSnapshot } from '../store.ts'

/** The slice of a connector row this view reads; the rest stays opaque. */
export interface ConnectorRow extends Row {
  name?: string
  transport?: string
  target?: string
  enabled?: boolean
  pendingConfirmation?: boolean
  grantedTools?: readonly string[]
  toolPermissions?: Readonly<Record<string, 'allow' | 'review'>>
  probe?: { ok: boolean; code?: string; message?: string; latencyMs?: number } | null
}

/** The three things a row's last probe can have said. */
export type RowState = 'alive' | 'down' | 'unprobed'
/** Status filter: one state, or everything. */
export type StatusFilter = 'all' | RowState
/** Sort key: source order, by label, or failures first then by label. */
export type SortKey = 'none' | 'name' | 'state'

export const STATUS_FILTERS: readonly StatusFilter[] = ['all', 'alive', 'down', 'unprobed']
export const SORT_KEYS: readonly SortKey[] = ['none', 'name', 'state']

/** Rank used by the state sort; failures lead so a broken row cannot hide. */
const STATE_RANK: Record<RowState, number> = { down: 0, unprobed: 1, alive: 2 }

export interface FilterOptions {
  query?: string
  status?: StatusFilter
  sort?: SortKey
}

/** Which badge a row earns from its last probe. */
export function rowState(row: ConnectorRow): RowState {
  const probe = row.probe
  if (!probe) return 'unprobed'
  return probe.ok ? 'alive' : 'down'
}

/** The semantic tone for that state; rows and badges share it. */
export function rowTone(row: ConnectorRow): StatusTone {
  const state = rowState(row)
  if (state === 'alive') return 'ok'
  if (state === 'down') return 'err'
  return 'idle'
}

/** Display label, falling back to the id so a row is never nameless. */
export function rowLabel(row: ConnectorRow): string {
  return row.name && row.name.length > 0 ? row.name : row.id
}

/** Every tool name a row contributes, whichever map the host filled in. */
export function toolNames(row: ConnectorRow): string[] {
  const names = new Set<string>()
  for (const name of row.grantedTools ?? []) names.add(name)
  for (const name of Object.keys(row.toolPermissions ?? {})) names.add(name)
  return [...names]
}

/** Does one row match a already-lowercased query? */
export function rowMatches(row: ConnectorRow, query: string): boolean {
  if (query.length === 0) return true
  const haystack = [row.id, rowLabel(row), row.target ?? '', row.transport ?? '', ...toolNames(row)]
    .join('\n')
    .toLowerCase()
  return haystack.includes(query)
}

/** Filter, then order. Never mutates the input and never drops rows silently. */
export function filterRows(rows: readonly ConnectorRow[], options: FilterOptions = {}): ConnectorRow[] {
  const query = (options.query ?? '').trim().toLowerCase()
  const status = options.status ?? 'all'
  const sort = options.sort ?? 'none'
  const kept = rows.filter((row) => (status === 'all' || rowState(row) === status) && rowMatches(row, query))
  if (sort === 'none') return kept
  const label = (row: ConnectorRow): string => rowLabel(row).toLowerCase()
  return kept.slice().sort((a, b) => {
    if (sort === 'state') {
      const rank = STATE_RANK[rowState(a)] - STATE_RANK[rowState(b)]
      if (rank !== 0) return rank
    }
    const la = label(a)
    const lb = label(b)
    if (la !== lb) return la < lb ? -1 : 1
    if (a.id === b.id) return 0
    return a.id < b.id ? -1 : 1
  })
}

interface ChipOptions {
  pressed?: boolean
  disabled?: boolean
  tone?: StatusTone
  title?: string
}

function chipButton(label: string, action: string, onPress: (() => void) | undefined, options: ChipOptions = {}): VNode {
  const props: Record<string, unknown> = {
    class: CLASS.chip,
    type: 'button',
    'data-action': action,
    'aria-pressed': options.pressed === true ? 'true' : 'false',
    onClick: () => { onPress?.() },
  }
  if (options.disabled === true || !onPress) props.disabled = true
  if (options.tone) props['data-tone'] = options.tone
  if (options.title) props.title = options.title
  return h('button', props, txt(label))
}

function filterChip(label: string, filter: StatusFilter, active: boolean, onPick: ((next: StatusFilter) => void) | undefined): VNode {
  return chipButton(label, `filter-${filter}`, onPick ? () => onPick(filter) : undefined, {
    pressed: active,
    disabled: !onPick,
  })
}

function sortChip(label: string, key: SortKey, active: boolean, onPick: ((next: SortKey) => void) | undefined): VNode {
  return chipButton(label, `sort-${key}`, onPick ? () => onPick(key) : undefined, {
    pressed: active,
    disabled: !onPick,
  })
}

function filterLabel(filter: StatusFilter): string {
  if (filter === 'all') return t('filterAll')
  if (filter === 'alive') return t('filterAlive')
  if (filter === 'down') return t('filterDown')
  return t('filterUnprobed')
}

function sortLabel(key: SortKey): string {
  if (key === 'name') return t('sortName')
  if (key === 'state') return t('sortState')
  return t('sortDefault')
}

export interface ConnectorsProps {
  snapshot: StatusSnapshot<ConnectorRow>
  query?: string
  status?: StatusFilter
  sort?: SortKey
  onQuery?: (next: string) => void
  onStatus?: (next: StatusFilter) => void
  onSort?: (next: SortKey) => void
  onClearFilters?: () => void
  onRefresh?: () => void
  /** Per-row probe; the button is disabled while that row is already probing. */
  onProbe?: (id: string) => void
  /** Enable/disable a row; the second argument is the value it should take. */
  onToggle?: (id: string, enabled: boolean) => void
  /** Arming side of the two-step removal; `null` disarms. */
  onArmRemove?: (id: string | null) => void
  /** The row whose removal is armed; nothing else can dispatch a removal. */
  pendingRemove?: string | null
  onRemove?: (id: string) => void
  expanded?: readonly string[]
  onToggleExpand?: (id: string) => void
  /** Row ids with a probe in flight. */
  probing?: readonly string[]
}

function rowNode(row: ConnectorRow, props: ConnectorsProps): VNode {
  const state = rowState(row)
  const tone = rowTone(row)
  const isExpanded = (props.expanded ?? []).includes(row.id)
  const isProbing = (props.probing ?? []).includes(row.id)
  const isArmed = props.pendingRemove === row.id
  const label = rowLabel(row)
  const parts: VNode[] = []
  parts.push(h('span', { class: CLASS.badge, 'data-badge': 'state', 'data-tone': tone }, txt(t(state))))
  if (row.pendingConfirmation === true) {
    parts.push(h('span', { class: CLASS.badge, 'data-badge': 'unconfirmed', 'data-tone': 'warn' }, txt(t('unconfirmed'))))
  }
  if (row.enabled === false) {
    parts.push(h('span', { class: CLASS.badge, 'data-badge': 'disabled', 'data-tone': 'idle' }, txt(t('disable'))))
  }
  const head: VNode[] = [h('span', { class: CLASS.stateMsg, 'data-cell': 'label' }, txt(label))]
  if (row.target && row.target.length > 0) {
    head.push(h('span', { class: CLASS.stateHint, 'data-cell': 'target', title: row.target }, txt(row.target)))
  }
  if (row.transport && row.transport.length > 0) {
    head.push(h('span', { class: CLASS.stateHint, 'data-cell': 'transport' }, txt(row.transport)))
  }
  parts.push(h('div', { class: CLASS.head }, ...head))
  const removePress = isArmed
    ? props.onRemove ? () => props.onRemove?.(row.id) : undefined
    : props.onArmRemove ? () => props.onArmRemove?.(row.id) : undefined
  const actions: VNode[] = [
    chipButton(isProbing ? t('syncPending') : t('probe'), 'probe',
      isProbing || !props.onProbe ? undefined : () => props.onProbe?.(row.id)),
    chipButton(row.enabled === false ? t('enable') : t('disable'), 'toggle',
      props.onToggle ? () => props.onToggle?.(row.id, row.enabled === false) : undefined),
    chipButton(isExpanded ? t('collapse') : t('expand'), 'expand',
      props.onToggleExpand ? () => props.onToggleExpand?.(row.id) : undefined, { pressed: isExpanded }),
    chipButton(isArmed ? t('removeConfirm') : t('removeBtn'), isArmed ? 'remove-confirmed' : 'remove',
      removePress, { tone: isArmed ? 'err' : undefined }),
  ]
  parts.push(h('div', { class: CLASS.actions, 'data-cell': 'actions' }, ...actions))
  if (isArmed) {
    parts.push(h('span', { class: CLASS.stateHint, 'data-cell': 'remove-hint', 'data-tone': 'err' }, txt(t('connRemoveHint'))))
  }
  return h('div', {
    class: CLASS.row,
    'data-row': row.id,
    'data-state': state,
    'data-tone': tone,
    'data-expanded': isExpanded ? 'true' : 'false',
  }, ...parts)
}

function detailNode(row: ConnectorRow): VNode {
  const tools = toolNames(row)
  const children: VNode[] = [h('span', { class: CLASS.head }, txt(t('toolsGrants')))]
  if (tools.length === 0) {
    children.push(h('span', { class: CLASS.stateHint, 'data-cell': 'no-tools' }, txt(t('grantsNone'))))
  } else {
    children.push(h('div', { class: CLASS.list }, ...tools.map((name) => h('span', { class: CLASS.chip, 'data-tool': name }, txt(name)))))
  }
  return h('div', { class: CLASS.stateHint, 'data-detail': row.id, 'data-tools': String(tools.length) }, ...children)
}

export function Connectors(props: ConnectorsProps): VNode {
  const snapshot = props.snapshot
  const rows = snapshot.rows as readonly ConnectorRow[]
  if (snapshot.loading && rows.length === 0) return LoadingState({ label: t('stateLoading') })
  if (snapshot.error && rows.length === 0) {
    return ErrorState({ message: snapshot.error, hint: t('retryHint'), onRetry: props.onRefresh, retryLabel: t('retry') })
  }
  const status = props.status ?? 'all'
  const sort = props.sort ?? 'none'
  const query = props.query ?? ''
  const shown = filterRows(rows, { query, status, sort })

  const notices: VNode[] = []
  if (snapshot.staleAt !== null) {
    notices.push(h('p', { class: CLASS.stateHint, 'data-state': 'stale' }, txt(t('ovStale'))))
  }
  if (snapshot.damaged) {
    notices.push(h('p', { class: CLASS.stateHint, 'data-state': 'damaged' }, txt(t('ovDamaged'))))
  }

  const search = h('input', {
    class: CLASS.search,
    type: 'search',
    value: query,
    placeholder: t('searchPlaceholder'),
    'data-action': 'search',
    onInput: (event?: { target?: { value?: unknown } }) => { props.onQuery?.(String(event?.target?.value ?? '')) },
    onChange: (event?: { target?: { value?: unknown } }) => { props.onQuery?.(String(event?.target?.value ?? '')) },
  })
  const toolbar = h('div', { class: CLASS.toolbar },
    search,
    ...STATUS_FILTERS.map((filter) => filterChip(filterLabel(filter), filter, status === filter, props.onStatus)),
    h('span', { class: CLASS.chip, 'data-cell': 'count' }, txt(`${shown.length}/${rows.length}`)),
  )
  const sortbar = h('div', { class: CLASS.toolbar },
    h('span', { class: CLASS.stateHint, 'data-cell': 'sort-label' }, txt(t('cSort'))),
    ...SORT_KEYS.map((key) => sortChip(sortLabel(key), key, sort === key, props.onSort)),
    chipButton(t('refresh'), 'refresh', props.onRefresh),
  )

  const body: VNode[] = []
  if (rows.length === 0) {
    body.push(EmptyState({ message: t('stateEmpty'), hint: t('connEmptyHint') }))
  } else if (shown.length === 0) {
    body.push(EmptyState({
      message: t('connNoMatch'),
      hint: t('stateEmpty'),
      action: chipButton(t('filterAll'), 'clear-filters', props.onClearFilters ? () => props.onClearFilters?.() : undefined),
    }))
  } else {
    const items: VNode[] = []
    for (const row of shown) {
      items.push(rowNode(row, props))
      if ((props.expanded ?? []).includes(row.id)) items.push(detailNode(row))
    }
    body.push(h('div', { class: CLASS.list }, ...items))
  }

  // With nothing registered the search box and the filters would be dead controls.
  const chrome: VNode[] = rows.length === 0 ? [] : [toolbar, sortbar]
  return h('div', { class: CLASS.body, 'data-view': 'connectors', 'data-count': String(shown.length) },
    ...notices, ...chrome, ...body)
}
