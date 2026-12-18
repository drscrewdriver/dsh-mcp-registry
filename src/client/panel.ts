/**
 * dsh-mcp-registry — page assembly (0.3.65 slice).
 *
 * Six tabs, one state machine, no second truth: every tab renders a gateway
 * response through the pure view of the same name, so the page can never claim
 * a verdict the execution seam would not reach.
 *
 * Two contracts shape this module:
 * - **DOM-direct.** `createPanel` builds a plain node that the seat appends
 *   inside its React wrapper; a repaint replaces that node's children. Nothing
 *   here needs React, so the client bundle keeps its one framework dependency.
 * - **The caret survives a repaint.** The search boxes are controlled, so every
 *   `input` event repaints; the focused field is re-found by tag + class +
 *   placeholder and its selection restored. Without that the box would blur on
 *   each keystroke.
 */
import { getLang, t } from './i18n.ts'
import { CLASS } from './theme.ts'
import { attachTheme } from './theme-attach.ts'
import {
  ErrorState,
  LoadingState,
  NARROW_BREAKPOINT,
  PageShell,
  h,
  render,
  type DocLike,
  type TabSpec,
  type VNode,
} from './shell.ts'
import type { Row, StatusSnapshot } from './store.ts'
import { Connectors, rowLabel, toolNames, type ConnectorRow, type SortKey, type StatusFilter } from './views/connectors.ts'
import { MarketDetail, MarketView, type MarketLabels, type MarketSegment } from './views/market.ts'
import { categoryCounts, entryToConnector, isConnectable, type CatalogEntry } from '../market/catalog.ts'
import { catalogText } from '../market/catalog-text.ts'
import { injectMarketStyles } from './visual/skin-market.ts'
import { injectPrimitivesStyles } from './visual/primitive-inject.ts'
import {
  Diagnostics,
  countPhases,
  type DiagnosticsRow,
  type PhaseFilter,
  type ProbeDetailLike,
} from './views/diagnostics.ts'
import { Io, planImport, type ImportPlan, type IoRow } from './views/io.ts'
import { Overview, type OverviewRow } from './views/overview.ts'
import {
  Policy,
  draftOf,
  guardCommit,
  patchOf,
  withGrant,
  withMode,
  withTrust,
  type Grant,
  type PermissionMode,
  type PermitConnector,
  type PolicyDraft,
} from './views/policy.ts'
import { Settings } from './views/settings.ts'
import { Tools, type ToolRow, type ToolStatusFilter } from './views/tools.ts'
import { HeaderVisual, TabBarVisual, injectHeaderStyles } from './visual/header.ts'
import { DrawerVisual, injectDrawerStyles, restoreFocus } from './visual/drawer.ts'
import { applyProbeOutcome, injectSkinConnectorsStyles, skinConnectors } from './visual/skin-connectors.ts'
import { injectSkinOverviewStyles, skinOverview } from './visual/skin-overview.ts'
import { injectSkinToolsStyles, skinTools } from './visual/skin-tools.ts'
import { injectSkinDiagnosticsStyles, skinDiagnostics } from './visual/skin-diagnostics.ts'
import { injectSkinPolicyStyles, skinPolicy } from './visual/skin-policy.ts'
import { injectMotionStyles } from './visual/motion.ts'
import { injectDarkParityStyles } from './visual/dark-parity.ts'

export type PanelTab = 'overview' | 'connectors' | 'tools' | 'policy' | 'diagnostics' | 'settings'
export const PANEL_TABS: readonly PanelTab[] = ['overview', 'connectors', 'tools', 'policy', 'diagnostics', 'settings']

const TAB_LABEL: Record<PanelTab, string> = {
  overview: 'tabOverview', connectors: 'tabConnectors', tools: 'tabTools',
  policy: 'tabPolicy', diagnostics: 'tabDiagnostics', settings: 'tabSettings',
}
const TAB_ICON: Record<PanelTab, string> = {
  overview: '◇', connectors: '⇄', tools: '⌕', policy: '⚖', diagnostics: '⚕', settings: '⚙',
}

export interface TabCounts { connectors?: number; tools?: number; down?: number }

/** The tab strip; the badges are the live counts, never guesses. */
export function tabSpecs(counts: TabCounts = {}): TabSpec[] {
  return PANEL_TABS.map((id) => ({
    id,
    label: t(TAB_LABEL[id]),
    icon: TAB_ICON[id],
    count: id === 'overview' || id === 'connectors'
      ? counts.connectors
      : id === 'tools'
        ? counts.tools
        : id === 'diagnostics'
          ? counts.down
          : undefined,
  }))
}

/** `status` response → snapshot. A damaged file keeps its reason, never a blank. */
export function statusOf(value: unknown, previous?: StatusSnapshot<Row>): StatusSnapshot<Row> {
  const raw = (value ?? {}) as Record<string, unknown>
  const rows = Array.isArray(raw.connectors) ? (raw.connectors as Row[]) : []
  return {
    rows,
    damaged: raw.damaged === true ? String(raw.damageReason ?? 'damaged') : null,
    error: null,
    staleAt: null,
    loading: false,
    revision: (previous?.revision ?? 0) + 1,
  }
}

/** A failed call keeps the previous good rows and says so (fail-loud, not blank). */
export function failedSnapshot<T extends Row>(previous: StatusSnapshot<T>, message: string, at: number): StatusSnapshot<T> {
  return { ...previous, error: message, staleAt: at, loading: false, revision: previous.revision + 1 }
}

export type PanelApi = (method: string, body?: Record<string, unknown>) => Promise<any>

export interface PanelDeps {
  api: PanelApi
  doc?: DocLike
  now?: () => number
  /** The host configForms handle for this namespace; undefined without one. */
  scope?: () => any
  onClose?: () => void
}

export interface PanelHandle {
  /** The node the seat appends inside its wrapper. */
  node: any
  tab(): PanelTab
  refresh(): Promise<void>
  destroy(): void
}

interface MarketCatalogState {
  entries: CatalogEntry[]
  categories: Record<string, number>
  loading: boolean
  error: string | null
  source: string
  fetchedAt: number | null
  loaded: boolean
}

interface PanelState {
  tab: PanelTab
  ioOpen: boolean
  connectors: StatusSnapshot<ConnectorRow>
  tools: StatusSnapshot<ToolRow>
  notice: string
  probing: string[]
  sweeping: boolean
  query: string
  filter: StatusFilter
  sort: SortKey
  pendingRemove: string | null
  expanded: string[]
  toolQuery: string
  toolConnector: string
  toolFilter: ToolStatusFilter
  toolExpanded: string | null
  phase: PhaseFilter
  selected: string | null
  draft: PolicyDraft | null
  policyTools: string[]
  conflict: string | null
  advancedOpen: boolean
  importText: string
  plan: ImportPlan | null
  applying: boolean
  applied: { added: number; updated: number; skipped: number } | null
  exportText: string
  copied: boolean
  details: Record<string, ProbeDetailLike>
  market: MarketCatalogState
  marketSegment: MarketSegment | null
  marketQuery: string
  marketCategory: string
  marketSelectedId: string | null
  marketToken: string
  marketBusy: boolean
  marketDetailError: string | null
}

const EMPTY: StatusSnapshot<Row> = { rows: [], damaged: null, error: null, staleAt: null, loading: true, revision: 0 }

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message
  return typeof error === 'string' ? error : t('stateError')
}

function marketLabels(): MarketLabels {
  return {
    marketTab: t('mktTabMarket'), connectedTab: t('mktTabConnected'), segmentsLabel: t('mktSegmentsLabel'),
    searchPlaceholder: t('mktSearch'), refresh: t('refresh'),
    all: t('mktAll'), recommended: t('mktRecommended'), showAll: t('mktShowAll'), groupCount: t('mktGroupCount'), categoriesLabel: t('mktCategoriesLabel'),
    sourceBundled: t('mktSourceBundled'), sourceRemote: t('mktSourceRemote'), loading: t('mktLoading'),
    loadErrorTitle: t('mktLoadError'), errorAdvice: t('mktErrorAdvice'), retry: t('retry'),
    emptyTitle: t('mktEmptyTitle'), emptyHint: t('mktEmptyHint'), addConnector: t('mktAddConnector'),
    noMatchTitle: t('mktNoMatchTitle'), noMatchHint: t('mktNoMatchHint'),
    connectedEmptyTitle: t('mktConnectedEmptyTitle'), connectedEmptyHint: t('mktConnectedEmptyHint'),
    authNone: t('mktAuthNone'), authBearer: t('mktAuthBearer'), connect: t('mktConnect'), config: t('mktConfig'), detail: t('mktDetail'),
    tags: t('mktTags'), servers: t('mktServers'), authMode: t('mktAuthMode'), homepage: t('mktHomepage'),
    tokenLabel: t('mktTokenLabel'), tokenPlaceholder: t('mktTokenPlaceholder'),
    original: t('mktOriginal'),
  }
}

function initialState(): PanelState {
  return {
    tab: 'overview',
    ioOpen: false,
    connectors: { ...EMPTY, rows: [] },
    tools: { ...EMPTY, rows: [] },
    notice: '',
    probing: [],
    sweeping: false,
    query: '',
    filter: 'all',
    sort: 'none',
    pendingRemove: null,
    expanded: [],
    toolQuery: '',
    toolConnector: '',
    toolFilter: 'all',
    toolExpanded: null,
    phase: 'all',
    selected: null,
    draft: null,
    policyTools: [],
    conflict: null,
    advancedOpen: false,
    importText: '',
    plan: null,
    applying: false,
    applied: null,
    exportText: '',
    copied: false,
    details: {},
    market: { entries: [], categories: {}, loading: false, error: null, source: 'bundled', fetchedAt: null, loaded: false },
    marketSegment: null,
    marketQuery: '',
    marketCategory: 'all',
    marketSelectedId: null,
    marketToken: '',
    marketBusy: false,
    marketDetailError: null,
  }
}

/** Build the page. The seat appends `node`; every action repaints it. */
export function createPanel(deps: PanelDeps): PanelHandle {
  const doc = deps.doc ?? (globalThis as { document?: DocLike }).document
  const now = deps.now ?? (() => Date.now())
  const node = doc ? doc.createElement('div') : null
  // Without this the page renders class names against an empty document.
  const detachTheme = attachTheme(doc)
  const detachHeader = injectHeaderStyles(doc)
  const detachDrawer = injectDrawerStyles(doc)
  // Market actions and state views use the shared primitive button classes.
  const detachPrimitives = injectPrimitivesStyles(doc)
  const detachSkin = injectSkinConnectorsStyles(doc)
  const detachMarketSkin = injectMarketStyles(doc)
  const detachOverviewSkin = injectSkinOverviewStyles(doc)
  const detachToolsSkin = injectSkinToolsStyles(doc)
  const detachDiagnosticsSkin = injectSkinDiagnosticsStyles(doc)
  const detachPolicySkin = injectSkinPolicyStyles(doc)
  const detachMotion = injectMotionStyles(doc)
  const detachDarkParity = injectDarkParityStyles(doc)
  const state = initialState()
  const sync: Record<string, { phase: 'pending' | 'failed'; error?: string }> = {}

  const docEvents = doc as unknown as {
    activeElement?: { focus?: () => void } | null
    addEventListener?: (type: string, fn: (event?: { key?: string }) => void) => void
    removeEventListener?: (type: string, fn: (event?: { key?: string }) => void) => void
  } | undefined
  let lastFocus: { focus?: () => void } | null = null

  function closeConnectorDrawer(): void {
    if (state.expanded.length === 0) return
    restoreFocus(lastFocus)
    lastFocus = null
    set({ expanded: [] })
  }

  function closeMarketDrawer(): void {
    if (state.marketSelectedId === null) return
    restoreFocus(lastFocus)
    lastFocus = null
    set({ marketSelectedId: null, marketToken: '', marketDetailError: null })
  }

  const onKeyDown = function (event?: { key?: string }): void {
    if (event?.key !== 'Escape') return
    if (state.expanded.length > 0) closeConnectorDrawer()
    else if (state.marketSelectedId !== null) closeMarketDrawer()
  }
  docEvents?.addEventListener?.('keydown', onKeyDown)

  function set(patch: Partial<PanelState>): void {
    Object.assign(state, patch)
    paint()
  }

  function message(text: string): void {
    set({ notice: text })
  }

  function counts(): TabCounts {
    const phases = countPhases(state.connectors.rows as unknown as DiagnosticsRow[])
    return {
      connectors: state.connectors.rows.length,
      tools: state.tools.rows.length,
      down: phases.down,
    }
  }

  function scopeSnapshot(): any {
    const scope = deps.scope?.()
    try {
      return scope && typeof scope.getSnapshot === 'function' ? scope.getSnapshot() : null
    } catch { return null }
  }

  // ── the six tabs ──────────────────────────────────────────────────────────
  function overviewBody(): VNode {
    const view = Overview({
      snapshot: state.connectors as unknown as StatusSnapshot<OverviewRow>,
      probing: state.sweeping,
      onProbeAll: function (): void { void sweep() },
      onImport: openIo,
      onRefresh: function (): void { void refresh() },
    })
    return skinOverview(view)
  }

  function connectorsBody(): VNode {
    const view = Connectors({
      snapshot: state.connectors,
      query: state.query,
      status: state.filter,
      sort: state.sort,
      onQuery: function (next: string): void { set({ query: next }) },
      onStatus: function (next: StatusFilter): void { set({ filter: next }) },
      onSort: function (next: SortKey): void { set({ sort: next }) },
      onClearFilters: function (): void { set({ query: '', filter: 'all', sort: 'none' }) },
      onRefresh: function (): void { void refresh() },
      onProbe: function (id: string): void { void probe(id) },
      onToggle: function (id: string, on: boolean): void { void act(on ? 'enable' : 'disable', { id }) },
      onArmRemove: function (id: string | null): void { set({ pendingRemove: id }) },
      pendingRemove: state.pendingRemove,
      onRemove: function (id: string): void {
        const armed = state.pendingRemove === id
        set({ pendingRemove: null })
        if (armed) void act('remove', { id })
      },
      expanded: [],
      onToggleExpand: function (id: string): void {
        if (state.expanded.includes(id)) {
          closeConnectorDrawer()
          return
        }
        lastFocus = docEvents?.activeElement ?? null
        set({ expanded: [id], marketSelectedId: null })
      },
      probing: state.probing,
    })
    const rows = state.connectors.rows as ConnectorRow[]
    const skinned = skinConnectors(view, rows, state.connectors)
    let connected: VNode = skinned
    const drawerId = state.expanded[0]
    const row = drawerId !== undefined
      ? rows.find((candidate) => candidate.id === drawerId)
      : undefined
    if (row !== undefined) {
      const tools = toolNames(row)
      const detail: VNode[] = [
        h('p', { class: CLASS.stateHint }, t('toolsGrants')),
        tools.length === 0
          ? h('p', { class: CLASS.stateHint, 'data-cell': 'no-tools' }, t('grantsNone'))
          : h('div', { class: CLASS.list }, ...tools.map((name) => h('span', { class: CLASS.chip, 'data-tool': name }, name))),
      ]
      connected = h('div', { class: 'mcr_connectors_view' }, skinned, DrawerVisual({
        title: rowLabel(row),
        onClose: closeConnectorDrawer,
        closeLabel: t('close'),
        children: detail,
      }))
    }

    const segment: MarketSegment = state.marketSegment ?? (rows.length > 0 ? 'connected' : 'market')
    const labels = marketLabels()
    const catalogView = MarketView({
      entries: state.market.entries,
      categories: state.market.categories,
      loading: state.market.loading,
      error: state.market.error,
      source: state.market.source,
      fetchedAt: state.market.fetchedAt,
      segment,
      query: state.marketQuery,
      category: state.marketCategory,
      connectedIds: rows.map((entry) => entry.id),
      labels,
      connectedContent: connected,
      onSegment: function (next: MarketSegment): void {
        set({ marketSegment: next, marketSelectedId: null, expanded: [] })
        if (next === 'market' && !state.market.loaded && !state.market.loading) void loadCatalog(false)
      },
      onQuery: function (next: string): void { set({ marketQuery: next }) },
      onCategory: function (next: string): void { set({ marketCategory: next }) },
      onShowAll: function (category: string): void { set({ marketCategory: category }) },
      onRetry: function (): void { void loadCatalog(false) },
      onRefresh: function (): void { void loadCatalog(true) },
      onOpen: function (entry: CatalogEntry): void {
        lastFocus = docEvents?.activeElement ?? null
        set({ marketSelectedId: entry.id, marketToken: '', marketDetailError: null, expanded: [] })
      },
      onConnect: function (entry: CatalogEntry, token: string): void { void connectCatalog(entry, token) },
      onConfig: function (id: string): void { openConnectedConfig(id) },
      onAdd: function (): void { openIo() },
    })

    const selected = state.marketSelectedId !== null
      ? state.market.entries.find((entry) => entry.id === state.marketSelectedId)
      : undefined
    const marketDrawer = selected !== undefined && segment === 'market'
      ? DrawerVisual({
          title: catalogText(selected, getLang()).name,
          onClose: closeMarketDrawer,
          closeLabel: t('close'),
          children: [MarketDetail({
            entry: selected,
            connected: rows.some((entry) => entry.id === selected.id),
            token: state.marketToken,
            busy: state.marketBusy,
            error: state.marketDetailError,
            labels,
            onToken: function (next: string): void { set({ marketToken: next, marketDetailError: null }) },
            onConnect: function (entry: CatalogEntry, token: string): void { void connectCatalog(entry, token) },
            onConfig: function (id: string): void { openConnectedConfig(id) },
          })],
        })
      : null
    return h('div', { class: 'mcr_market_shell', 'data-segment': segment }, catalogView, marketDrawer)
  }

  function toolsBody(): VNode {
    const view = Tools({
      snapshot: state.tools,
      query: state.toolQuery,
      connector: state.toolConnector,
      status: state.toolFilter,
      expanded: state.toolExpanded,
      now: now(),
      onQuery: function (value: string): void {
        Object.assign(state, { toolQuery: value })
        paint()
        void refreshTools()
      },
      onConnector: function (id: string): void {
        Object.assign(state, { toolConnector: id })
        paint()
        void refreshTools()
      },
      onStatus: function (status: ToolStatusFilter): void {
        Object.assign(state, { toolFilter: status })
        paint()
        void refreshTools()
      },
      onExpand: function (id: string | null): void { set({ toolExpanded: id }) },
    })
    return skinTools(view, state.tools.rows as ToolRow[])
  }

  function policyBody(): VNode {
    const view = Policy({
      snapshot: state.connectors as unknown as StatusSnapshot<PermitConnector>,
      selected: state.selected,
      draft: state.draft,
      tools: state.policyTools,
      evidence: {},
      conflict: state.conflict,
      onSelect: selectPolicy,
      onMode: function (mode: PermissionMode): void {
        if (state.draft) set({ draft: withMode(state.draft, mode) })
      },
      onTrust: function (value: boolean): void {
        if (state.draft) set({ draft: withTrust(state.draft, value) })
      },
      onGrant: function (tool: string, grant: Grant): void {
        if (state.draft) set({ draft: withGrant(state.draft, tool, grant) })
      },
      onSubmit: submitPolicy,
      onDiscard: function (): void { set({ draft: null, conflict: null }) },
    })
    return skinPolicy(view, { dirty: state.draft !== null })
  }

  function diagnosticsBody(): VNode {
    const view = Diagnostics({
      snapshot: state.connectors as unknown as StatusSnapshot<DiagnosticsRow>,
      phase: state.phase,
      now: now(),
      onPhase: function (phase: PhaseFilter): void { set({ phase }) },
      onProbe: function (id: string): void { void probe(id) },
      onProbeAll: function (): void { void sweep() },
    })
    return skinDiagnostics(view)
  }

  function settingsBody(): VNode {
    const scope = deps.scope?.()
    const snapshot = scopeSnapshot()
    return Settings({
      value: (snapshot && snapshot.value) || {},
      writable: Boolean(snapshot) && snapshot.writable === true,
      scopeReady: Boolean(scope && typeof scope.set === 'function'),
      advancedOpen: state.advancedOpen,
      status: sync,
      onSet: setField,
      onToggleAdvanced: function (open: boolean): void { set({ advancedOpen: open }) },
    })
  }

  function ioBody(): VNode {
    return h('div', { class: CLASS.root, 'data-page': 'io' },
      h('div', { class: CLASS.toolbar },
        h('button', {
          type: 'button',
          class: CLASS.chip,
          'data-action': 'io-back',
          onClick: closeIo,
        }, t('panelBack')),
      ),
      Io({
        importText: state.importText,
        onImportText: function (next: string): void { set({ importText: next, plan: null }) },
        onValidate: validateIo,
        plan: state.plan,
        onApply: applyIo,
        applying: state.applying,
        applied: state.applied,
        exportText: state.exportText,
        onCopy: copyExport,
        copied: state.copied,
      }),
    )
  }

  function body(): VNode {
    if (state.ioOpen) return ioBody()
    if (state.tab === 'settings') return settingsBody()
    if (state.tab === 'tools') return toolsBody()
    if (state.tab === 'connectors') return connectorsBody()
    if (state.connectors.loading && state.connectors.rows.length === 0) return LoadingState({ label: t('stateLoading') })
    if (state.connectors.error && state.connectors.rows.length === 0) {
      return ErrorState({
        message: state.connectors.error,
        onRetry: function (): void { void refresh() },
        retryLabel: t('retry'),
      })
    }
    if (state.tab === 'policy') return policyBody()
    if (state.tab === 'diagnostics') return diagnosticsBody()
    return overviewBody()
  }

  function tree(): VNode {
    const narrow = typeof (globalThis as { innerWidth?: number }).innerWidth === 'number'
      && (globalThis as { innerWidth?: number }).innerWidth! <= NARROW_BREAKPOINT
    const children: VNode[] = [body()]
    if (state.notice) {
      children.unshift(h('div', { class: CLASS.state, 'data-state': 'notice', role: 'status' },
        h('p', { class: CLASS.stateMsg }, state.notice)))
    }
    const tabs = tabSpecs(counts())
    return PageShell({
      title: t('panelTitle'),
      subtitle: t('panelSubtitle'),
      tabs,
      active: state.tab,
      onTab: switchTab,
      onClose: deps.onClose,
      fill: true,
      narrow,
      header: HeaderVisual({
        title: t('panelTitle'),
        subtitle: t('panelSubtitle'),
        icon: '◇',
        onClose: deps.onClose,
        closeLabel: t('close'),
      }),
      tabbar: TabBarVisual({ tabs, active: state.tab, variant: 'underline', narrow, onTab: switchTab }),
      children,
    })
  }

  // ── focus across a repaint ────────────────────────────────────────────────
  interface Focus { tag: string; cls: string; extra: string; start: number | null }

  function focused(docLike: any): Focus | null {
    const el = docLike?.activeElement
    if (!el || typeof el.tagName !== 'string') return null
    const tag = el.tagName.toLowerCase()
    if (tag !== 'input' && tag !== 'textarea') return null
    const extra = typeof el.getAttribute === 'function'
      ? String(el.getAttribute('placeholder') ?? el.getAttribute('data-action') ?? '')
      : ''
    return { tag, cls: String(el.className ?? ''), extra, start: typeof el.selectionStart === 'number' ? el.selectionStart : null }
  }

  function restore(root: any, focus: Focus | null): void {
    if (!focus || typeof root.querySelectorAll !== 'function') return
    const nodes = root.querySelectorAll(focus.tag) as any[]
    for (const candidate of nodes) {
      if (String(candidate.className ?? '') !== focus.cls) continue
      const extra = typeof candidate.getAttribute === 'function'
        ? String(candidate.getAttribute('placeholder') ?? candidate.getAttribute('data-action') ?? '')
        : ''
      if (extra !== focus.extra) continue
      if (typeof candidate.focus === 'function') candidate.focus()
      if (focus.start !== null && typeof candidate.setSelectionRange === 'function') {
        candidate.setSelectionRange(focus.start, focus.start)
      }
      return
    }
  }

  function paint(): void {
    if (!doc || !node || typeof node.replaceChildren !== 'function') return
    const focus = focused(doc)
    node.replaceChildren(render(tree(), doc))
    restore(node, focus)
  }

  // ── data flow ─────────────────────────────────────────────────────────────
  async function refresh(): Promise<void> {
    if (state.connectors.rows.length === 0) {
      state.connectors = { ...state.connectors, loading: true }
      paint()
    }
    try {
      const value = await deps.api('status')
      state.connectors = statusOf(value, state.connectors) as StatusSnapshot<ConnectorRow>
    } catch (error) {
      state.connectors = failedSnapshot(state.connectors, messageOf(error), now())
    }
    paint()
  }

  async function loadCatalog(refresh: boolean): Promise<void> {
    if (state.market.loading) return
    state.market = { ...state.market, loading: true, error: null }
    paint()
    try {
      const value = await deps.api(refresh ? 'catalog-refresh' : 'catalog')
      const entries: CatalogEntry[] = value && Array.isArray(value.entries) ? value.entries as CatalogEntry[] : []
      const categories = value && value.categories && typeof value.categories === 'object' && !Array.isArray(value.categories)
        ? value.categories as Record<string, number>
        : categoryCounts(entries)
      const error = value && typeof value.error === 'string' && value.error.length > 0 ? value.error : null
      state.market = {
        entries,
        categories,
        loading: false,
        error,
        source: value && typeof value.source === 'string' ? value.source : 'bundled',
        fetchedAt: value && typeof value.fetchedAt === 'number' ? value.fetchedAt : null,
        loaded: true,
      }
    } catch (error) {
      state.market = { ...state.market, loading: false, error: messageOf(error), loaded: true }
    }
    paint()
  }

  function openConnectedConfig(id: string): void {
    set({ marketSegment: 'connected', expanded: [id], marketSelectedId: null, marketToken: '', marketDetailError: null, pendingRemove: null })
  }

  async function connectCatalog(entry: CatalogEntry, token: string): Promise<void> {
    if (state.marketBusy) return
    if (!isConnectable(entry)) {
      set({ marketDetailError: t('mktNotConnectable') })
      return
    }
    if (entry.auth === 'bearer' && token.trim() === '') {
      set({ marketDetailError: t('mktTokenRequired') })
      return
    }
    const existing = state.connectors.rows.find((row) => row.id === entry.id)
    if (existing !== undefined) {
      openConnectedConfig(entry.id)
      return
    }
    set({ marketBusy: true, marketDetailError: null })
    let added = false
    try {
      await deps.api('add', { id: entry.id, connector: entryToConnector(entry, token.trim()) })
      added = true
      await deps.api('probe', { id: entry.id })
    } catch (error) {
      if (added) await refresh()
      state.marketBusy = false
      state.marketDetailError = t('mktConnectFailed', { message: messageOf(error) })
      paint()
      return
    }
    await refresh()
    set({
      marketBusy: false, marketSelectedId: null, marketToken: '', marketDetailError: null,
      marketSegment: 'connected', expanded: [entry.id], pendingRemove: null,
    })
  }

  async function refreshTools(): Promise<void> {
    try {
      const value = await deps.api('tools-search', {
        query: state.toolQuery,
        connector: state.toolConnector || undefined,
        status: state.toolFilter === 'all' ? undefined : state.toolFilter,
      })
      const rows = value && Array.isArray(value.rows) ? (value.rows as ToolRow[]) : []
      state.tools = {
        rows, damaged: null, error: null, staleAt: null, loading: false,
        revision: state.tools.revision + 1,
      }
    } catch (error) {
      state.tools = failedSnapshot(state.tools, messageOf(error), now())
    }
    paint()
  }

  async function loadPolicyTools(): Promise<void> {
    const id = state.selected
    if (!id) return
    try {
      const value = await deps.api('tools', { id })
      const rows = value && Array.isArray(value.tools) ? value.tools : []
      const names = rows
        .map((entry: any) => (entry && typeof entry.name === 'string' ? entry.name : ''))
        .filter((name: string) => name !== '')
      if (state.selected === id) set({ policyTools: names })
    } catch {
      if (state.selected === id) set({ policyTools: [] })
    }
  }

  async function act(method: string, payload?: Record<string, unknown>): Promise<void> {
    try {
      await deps.api(method, payload)
    } catch (error) {
      message(messageOf(error))
    }
    await refresh()
  }

  async function probe(id: string): Promise<void> {
    if (state.probing.includes(id)) return
    set({ probing: [...state.probing, id] })
    let outcome: { ok?: unknown; code?: unknown; message?: unknown; latencyMs?: unknown } | null = null
    try {
      const value = await deps.api('probe', { id })
      if (value && value.detail && typeof value.detail === 'object') {
        state.details[id] = value.detail as ProbeDetailLike
      }
      if (value && value.outcome && typeof value.outcome === 'object') {
        outcome = value.outcome as { ok?: unknown; code?: unknown; message?: unknown; latencyMs?: unknown }
      }
    } catch (error) {
      message(messageOf(error))
    }
    if (outcome !== null) {
      state.connectors = applyProbeOutcome(state.connectors, id, outcome) as unknown as typeof state.connectors
      set({ probing: state.probing.filter((entry) => entry !== id) })
      return
    }
    set({ probing: state.probing.filter((entry) => entry !== id) })
    await refresh()
  }

  async function sweep(): Promise<void> {
    if (state.sweeping) return
    set({ sweeping: true })
    for (const row of state.connectors.rows) {
      if (row.enabled === false) continue
      try {
        const value = await deps.api('probe', { id: row.id })
        if (value && value.detail && typeof value.detail === 'object') {
          state.details[row.id] = value.detail as ProbeDetailLike
        }
      } catch (error) {
        message(messageOf(error))
      }
    }
    set({ sweeping: false })
    await refresh()
  }

  function selectPolicy(id: string): void {
    const connector = state.connectors.rows.find((row) => row.id === id) as unknown as PermitConnector | undefined
    set({
      selected: id,
      draft: connector ? draftOf(connector) : null,
      conflict: null,
      policyTools: [],
    })
    void loadPolicyTools()
  }

  async function submitPolicy(): Promise<void> {
    const connector = state.connectors.rows.find((row) => row.id === state.selected) as unknown as PermitConnector | undefined
    if (!connector || !state.draft) {
      set({ conflict: t('policyNoChange') })
      return
    }
    const guard = guardCommit(connector, connector.updatedAt)
    if (!guard.ok) {
      set({ conflict: t(guard.reason === 'stale' ? 'policyConflict' : 'policyNoChange') })
      return
    }
    const patch = patchOf(connector, state.draft)
    if (!patch) {
      set({ conflict: t('policyNoChange') })
      return
    }
    try {
      await deps.api('policy', { id: connector.id, ...patch })
    } catch (error) {
      set({ conflict: messageOf(error) })
      return
    }
    set({ draft: null, conflict: null })
    await refresh()
  }

  function setField(key: string, value: unknown): void {
    const scope = deps.scope?.()
    if (!scope || typeof scope.set !== 'function') {
      sync[key] = { phase: 'failed', error: t('settingsReadOnly') }
      paint()
      return
    }
    sync[key] = { phase: 'pending' }
    paint()
    Promise.resolve(scope.set(key, value)).then(function (): void {
      delete sync[key]
      paint()
    }).catch(function (error: Error): void {
      sync[key] = { phase: 'failed', error: messageOf(error) }
      paint()
    })
  }

  function validateIo(): void {
    const rows = state.connectors.rows as unknown as IoRow[]
    set({ plan: planImport(state.importText, rows, now()) })
  }

  function applyIo(): void {
    const plan = state.plan
    if (!plan || !plan.ok) {
      message(t('ioApplyBlocked'))
      return
    }
    set({ applying: true })
    deps.api('import', { json: state.importText }).then(function (): void {
      set({ applying: false, applied: plan.counts })
    }).catch(function (error: Error): void {
      set({ applying: false })
      message(messageOf(error))
    }).then(function (): Promise<void> { return refresh() })
  }

  function copyExport(text: string): void {
    const clipboard = (globalThis as { navigator?: { clipboard?: { writeText?: (value: string) => Promise<void> } } }).navigator?.clipboard
    if (clipboard && typeof clipboard.writeText === 'function') {
      void clipboard.writeText(text).then(function (): void { set({ copied: true }) }).catch(function (): void { set({ copied: true }) })
      return
    }
    set({ copied: true })
  }

  function openIo(): void {
    set({ ioOpen: true, notice: '' })
    deps.api('export').then(function (value: any): void {
      set({ exportText: value && typeof value.json === 'string' ? value.json : '' })
    }).catch(function (error: Error): void { message(messageOf(error)) })
  }

  function closeIo(): void { set({ ioOpen: false, notice: '' }) }

  function switchTab(id: string): void {
    const next = (PANEL_TABS as readonly string[]).includes(id) ? (id as PanelTab) : 'overview'
    set({ tab: next, ioOpen: false, notice: '' })
    if (next === 'tools') void refreshTools()
    if (next === 'policy') void loadPolicyTools()
    if (next === 'overview' || next === 'connectors' || next === 'policy' || next === 'diagnostics') void refresh()
    if (next === 'connectors' && !state.market.loaded && !state.market.loading) void loadCatalog(false)
  }

  paint()

  return {
    node,
    tab: function (): PanelTab { return state.tab },
    refresh,
    destroy: function (): void {
      // No timers, no listeners: the seat drops the node; release the stylesheet.
      docEvents?.removeEventListener?.('keydown', onKeyDown)
      detachDarkParity()
      detachMotion()
      detachPolicySkin()
      detachDiagnosticsSkin()
      detachToolsSkin()
      detachOverviewSkin()
      detachMarketSkin()
      detachPrimitives()
      detachSkin()
      detachDrawer()
      detachHeader()
      detachTheme()
    },
  }
}

// ── gateway transport (the one POST seam every caller shares) ───────────────
export const API = '/mcp-registry/api'
export const GATEWAY_TIMEOUT_MS = 8000

/** DOM-free window origin (the CJS build has no DOM lib: bare `location` fails typecheck). */
export function pageOrigin(): string {
  try {
    const loc = (globalThis as { location?: { origin?: string } }).location
    return loc && loc.origin && loc.origin !== 'null' ? loc.origin : ''
  } catch { return '' }
}

/**
 * Build one gateway call. Desktop shells may not share the web origin
 * (Electron): a relative URL can hang forever, so the call is bounded by an
 * abort timer and tries the absolute same-origin URL before the relative path.
 */
export function createGateway(): PanelApi {
  return async function api(method: string, body?: Record<string, unknown>): Promise<any> {
    const ctrl = new AbortController()
    const timer = setTimeout(function (): void { ctrl.abort() }, GATEWAY_TIMEOUT_MS)
    let res: Response
    try {
      const init: RequestInit = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body ?? {}),
        signal: ctrl.signal,
      }
      const origin = pageOrigin()
      const base = origin ? origin + '/' : undefined
      try {
        res = await fetch(base ? new URL('mcp-registry/api/' + method, base) : API + '/' + method, init)
      } catch (e) {
        if (!base) throw e
        res = await fetch(API, init)
      }
    } finally { clearTimeout(timer) }
    const payload: any = await res.json().catch(() => null)
    if (!payload || typeof payload !== 'object' || payload.ok !== true) {
      const message = payload && payload.error ? payload.error.message : `HTTP ${res.status}`
      throw new Error(message)
    }
    return payload.value
  }
}
