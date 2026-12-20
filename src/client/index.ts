/**
 * dsh-mcp-registry — web client half, assembly layer (0.3.65 slice).
 *
 * Three host faces, one page: the panel (seat.ts picks page / footer / none,
 * panel.ts owns the six tabs), the `dsh-family.tab` config card, and the
 * plugin-detail-page `plugins.bundle.config` card plus the family-host
 * election that keeps the shared section in its place.
 *
 * `configForms` is read SOFT and never declared in `inject`: a top-level
 * declaration pends the whole client tree on ≤0.1.5 hosts (the 0.2.10
 * tree-killer, measured 2026-10-08).
 */
import { t } from './i18n.ts'
import { createGateway, createPanel } from './panel.ts'
import { renderRow } from './seat-row.ts'
import { installSeat } from './seat.ts'
import { render } from './shell.ts'
import { SCOPE_POLL_MS, resolveScope, scopeReadiness } from './scope-face.ts'
import { SettingsCardView, injectSettingsCardCss } from './views/settings.ts'
import { mountStarRow } from './star-row-copy.ts'

declare function require(id: string): any

const React = require('react')
const ID = 'dsh-mcp-registry'

export const inject = ['slots']

const gateway = createGateway()

function configScope(ctx: any): any {
  try {
    return typeof ctx.configForms?.get === 'function' ? ctx.configForms.get(ID) : undefined
  } catch {
    return undefined
  }
}

/** The configForms handle only materializes INSIDE a ['configForms'] fiber, so
 *  it is armed once and re-read on every card render (a plain apply-time
 *  property read is undefined on every line). */
const configRef: { current: any } = { current: undefined }
function armConfigForms(ctx: any): void {
  try {
    ctx.inject?.(['configForms'], function (host: any): void {
      const handle = host?.configForms ?? host
      if (handle && typeof handle.get === 'function') configRef.current = handle
    })
  } catch { /* old line: no such service */ }
}
function configScopeLive(ctx: any): any {
  const service = configRef.current
  if (service && typeof service.get === 'function') {
    try { return service.get(ID) } catch { /* fall through */ }
  }
  return configScope(ctx)
}

/** Per-field sync status; a failed write is shown, never swallowed. */
const SYNC_STATUS: Record<string, { phase: 'pending' | 'failed'; error?: string }> = {}

/** The config card: the self-skinned card view mounted inside a React wrapper. */
function SettingsCard(props: any): any {
  // Both shapes reach here (see scope-face.ts): a getter (family tab, plugins
  // card — the configForms service can arm after the slot factory ran) and a
  // plain handle (renderOwn). Reading only the handle made every card claim
  // "no config surface on this host" on a host that has one.
  const scope = resolveScope(props.scope)
  const ready = scope !== undefined
  const [, rerender] = React.useState(0)
  React.useEffect(function (): (() => void) | undefined {
    if (ready) return undefined
    const timer = setInterval(function (): void {
      rerender(function (n: number): number { return n + 1 })
    }, SCOPE_POLL_MS)
    return function (): void { clearInterval(timer) }
  }, [ready])
  const snapshot = React.useSyncExternalStore(
    function (listener: () => void) { return scope ? scope.subscribe(listener) : function (): void {} },
    function () { return scope ? scope.getSnapshot() : null },
  )
  // "No handle" and "host serves configForms but not this namespace" both mean
  // unreadable; a live handle with a `loading` snapshot does NOT — it just has
  // no values yet, so the form renders with defaults instead of the notice.
  const readiness = scopeReadiness(scope, snapshot)
  const box = React.useRef(null)
  const advanced = React.useState(false)
  const cardOpen = React.useState(true)
  const tick = React.useState(0)
  const bump = function (): void { tick[1](function (n: number): number { return n + 1 }) }
  React.useEffect(function (): void {
    const host = box.current
    if (!host) return
    const documentLike = host.ownerDocument ?? (globalThis as any).document
    if (!documentLike) return
    // This surface never runs createPanel's attachTheme: the card must carry
    // its own stylesheet or every .mcr_scard_* class styles nothing.
    injectSettingsCardCss(documentLike)
    const tree = render(SettingsCardView({
      value: (snapshot && snapshot.value) || {},
      writable: Boolean(snapshot) && snapshot.writable === true,
      scopeReady: readiness === 'ready',
      advancedOpen: advanced[0] === true,
      cardOpen: cardOpen[0] === true,
      status: SYNC_STATUS as any,
      onSet: function (key: string, value: unknown): void {
        if (!scope || typeof scope.set !== 'function') return
        SYNC_STATUS[key] = { phase: 'pending' }
        bump()
        Promise.resolve(scope.set(key, value)).then(function (): void {
          delete SYNC_STATUS[key]
          bump()
        }).catch(function (error: Error): void {
          SYNC_STATUS[key] = { phase: 'failed', error: String(error?.message ?? error) }
          bump()
        })
      },
      onInvalid: function (key: string, error: string): void {
        SYNC_STATUS[key] = { phase: 'failed', error }
        bump()
      },
      onToggleAdvanced: function (open: boolean): void { advanced[1](open) },
      onToggleCard: function (open: boolean): void { cardOpen[1](open) },
    }), documentLike)
    host.replaceChildren(tree)
    // The family cards all end with the same GitHub/star fast-lane row.
    const starSlot = (tree as any)?.querySelector?.('[data-star-slot]')
    if (starSlot && !starSlot.firstChild) {
      try { starSlot.appendChild(mountStarRow(documentLike)) } catch { /* no document */ }
    }
  }, [snapshot, advanced[0], cardOpen[0], tick[0], readiness])
  return React.createElement('div', { ref: box })
}

// ── mounting: the page, the config faces, the family-host election ──────────
function apply(ctx: any): void {
  if (!ctx.slots || typeof ctx.slots.inject !== 'function') return
  armConfigForms(ctx)

  // Face 1: the six-tab page on whichever seat this host line offers.
  const McpPanel = function (): any {
    const host = React.useRef(null)
    React.useEffect(function (): (() => void) | undefined {
      const mount = host.current
      if (!mount) return undefined
      const panel = createPanel({
        api: gateway,
        scope: function (): any { return configScopeLive(ctx) },
      })
      if (panel.node) mount.appendChild(panel.node)
      void panel.refresh()
      return function (): void {
        panel.destroy()
        mount.replaceChildren()
      }
    }, [])
    return React.createElement('div', { className: 'mcr_mount', ref: host })
  }
  const seat = installSeat(ctx, {
    render: function (): any { return React.createElement(McpPanel) },
    // `sidebar.panellist` is the row ICON list (16/18 px, host PanelIcon.tsx): it gets the
    // glyph, never the panel. Registering the panel there is what blew up the sidebar row.
    renderRow: renderRow,
  })
  ctx.effect?.(function (): () => void { return function (): void { seat.dispose() } })

  // Face 2: family settings tab (a TAB inside the shared 起子插件设置 section).
  ctx.slots.inject('dsh-family.tab', function (): any {
    return ctx.slots.register({
      name: 'dsh-family.tab',
      id: ID,
      order: 40,
      label: function (): string { return t('famTitle') },
      inject: function (): any { return { scope: function (): any { return configScopeLive(ctx) } } },
    }, SettingsCard)
  }, 'dsh-mcp-registry: family settings tab')

  // Face 3: plugin-detail-page config card (keyed by package name).
  ctx.slots.inject('plugins.bundle.config', function (): any {
    return ctx.slots.register({
      name: 'plugins.bundle.config',
      key: ID,
      inject: function (): any { return { scope: function (): any { return configScopeLive(ctx) } } },
    }, SettingsCard)
  }, 'dsh-mcp-registry: plugins-page config card')

  // Family-host election fallback (dsh-session-steward pattern): after a grace
  // period, if nobody registered the shared family section (id `dsh-family`,
  // normally dsh-thinking-levels or dsh-session-guard), claim it OURSELVES with
  // the same id and child slot. When it already exists this is a no-op; a
  // concurrent race is arbitrated by ui-slots throwing on the duplicate id.
  const familyTabsHooks = makeFamilyTabsHooks(ctx.slots)
  ctx.effect?.(function (): () => void {
    let claimed: unknown
    let done = false
    const tryClaim = function (): void {
      if (done) return
      let hosted: boolean
      try {
        const sections = typeof ctx.slots.entries === 'function' ? ctx.slots.entries('settings.section') : []
        hosted = sections.some(function (entry: any) { return entry?.options?.id === FAMILY_SECTION_ID })
      } catch { return }
      if (hosted) return
      try {
        claimed = ctx.slots.register({
          name: 'settings.section',
          id: FAMILY_SECTION_ID,
          order: 40,
          // Fallback-host bucket (50) > every real owner's rank (TL 0, guard 10).
          priority: 50,
          label: function (): string { return t('familyTitle') },
          inject: function (): any { return {
            hooks: { tabs: familyTabsHooks },
            ownId: ID,
            // The OWN tab carries the plugin's tab title (famTitle, "MCP 注册表"),
            // never the section title (familyTitle, "起子插件设置") — the section
            // nav already says that; a tab repeating it reads as a mislabeled card.
            ownLabel: t('famTitle'),
            renderOwn: function (): any { return React.createElement(SettingsCard, { scope: function (): any { return configScopeLive(ctx) } }) },
          } },
          children: { 'dsh-family.tab': { kind: 'list', scope: 'root' } },
        }, FamilySection)
        done = true
      } catch {
        // Lost an election race (the winner serves the whole family).
        done = true
      }
    }
    const initial = setTimeout(tryClaim, FAMILY_HOST_GRACE_MS)
    // Re-arm when the hosting section disappears: it must KEEP ITS PLACE.
    const offChange = typeof ctx.slots.subscribe === 'function'
      ? ctx.slots.subscribe('settings.section', function (): void { setTimeout(tryClaim, 300) })
      : undefined
    const interval = setInterval(tryClaim, 5000)
    return function (): void {
      clearTimeout(initial)
      clearInterval(interval)
      if (typeof offChange === 'function') offChange()
      if (typeof claimed === 'function') (claimed as () => void)()
    }
  }, 'dsh-mcp-registry: family fallback host')
}

/** 家族节固定 id（与 thinking-levels / guard / steward 严格一致）。 */
const FAMILY_SECTION_ID = 'dsh-family'
const FAMILY_CHILD_KEY = 'dsh-family.tab'
/** 接管分级——唯一真源 `mine-dsh-plugins/_tools/family-rank.mjs`。 */
const FAMILY_CLAIM_RANK = 8
const FAMILY_CLAIM_BASE_MS = 200
const FAMILY_CLAIM_STEP_MS = 900
const FAMILY_HOST_GRACE_MS = FAMILY_CLAIM_BASE_MS + FAMILY_CLAIM_RANK * FAMILY_CLAIM_STEP_MS

interface FamilyTabEntry { id: string; order: number; label: string }

function makeFamilyTabsHooks(slots: any): {
  getSnapshot: () => readonly FamilyTabEntry[]
  subscribe: (listener: () => void) => () => void
} {
  let version = -1
  let tabs: readonly FamilyTabEntry[] = []
  return {
    getSnapshot: function (): readonly FamilyTabEntry[] {
      const next = slots.getVersion(FAMILY_CHILD_KEY)
      if (next !== version) {
        version = next
        tabs = slots.entries(FAMILY_CHILD_KEY).map(function (entry: any): FamilyTabEntry {
          const raw = entry?.options?.label
          let label = String(entry?.options?.id ?? '')
          if (typeof raw === 'function') {
            try { label = String(raw() ?? label) } catch { /* bad contributor label */ }
          } else if (typeof raw === 'string') {
            label = raw
          }
          return { id: entry?.options?.id ?? '', order: entry?.options?.order ?? 0, label: label }
        }).sort(function (a: FamilyTabEntry, b: FamilyTabEntry) { return a.order - b.order })
      }
      return tabs
    },
    subscribe: function (listener: () => void): () => void { return slots.subscribe(FAMILY_CHILD_KEY, listener) },
  }
}

/**
 * 家族节接管组件：纯通用渲染 —— 把 `dsh-family.tab` 账本里的每张贡献卡（含本插件
 * 自己的）按 order 依次 renderSlot。照 dsh-session-steward 的 StewardFamilySection。
 */
function FamilySection(props: any): any {
  const h = React.createElement
  try {
    // The settings shell transforms the inject face: `hooks.tabs` arrives as a
    // bound `useTabs` selector hook, and renderSlot as a child-slot dispatcher.
    const useTabs = props.useTabs
    const renderSlot = typeof props.renderSlot === 'function' ? props.renderSlot : null
    const contributors: readonly FamilyTabEntry[] = typeof useTabs === 'function'
      ? useTabs(function (value: readonly FamilyTabEntry[]) { return value })
      : []
    // 接管时本插件既是 owner 又是成员：自宣 dsh-family.tab 不触发自身 inject（账本恒无本卡），
    // 故本卡作首行内联直挂（tab）、其余走账本；已在账本则去重。对齐 thinking-levels OWN_TAB_ID。
    const ownId = props.ownId != null ? String(props.ownId) : '__own__'
    const ownLabel = typeof props.ownLabel === 'string' ? props.ownLabel : ownId
    const renderOwn = typeof props.renderOwn === 'function' ? props.renderOwn : null
    const rows: readonly FamilyTabEntry[] = renderOwn
      ? [{ id: ownId, order: Number.NEGATIVE_INFINITY, label: ownLabel }, ...contributors.filter(c => c.id !== ownId)]
      : contributors
    const draft = React.useState(rows[0]?.id ?? '')
    const activeId = draft[0]
    const setActiveId = draft[1]
    const exists = rows.some(function (c: FamilyTabEntry) { return c.id === activeId })
    const effective = exists ? activeId : (rows[0]?.id ?? '')
    const tabBar = h('div', { role: 'tablist', style: { display: 'flex', flexWrap: 'wrap', gap: '4px' } },
      rows.map(function (c: FamilyTabEntry): any {
        const active = c.id === effective
        return h('button', {
          key: c.id, type: 'button', role: 'tab', 'aria-selected': active,
          style: {
            appearance: 'none', font: 'inherit', cursor: 'pointer',
            border: '1px solid var(--dsw-alias-border-l2, rgba(127,127,127,0.35))',
            background: active ? 'var(--dsw-alias-bg-layer-3, rgba(127,127,127,0.08))' : 'none',
            color: 'var(--dsw-alias-label-primary, inherit)',
            borderRadius: '8px', padding: '5px 12px', fontSize: '13px',
          },
          onClick: function (): void { setActiveId(c.id) },
        }, c.label)
      }))
    const panel = effective === ownId && renderOwn
      ? h('div', {}, renderOwn())
      : renderSlot && effective !== ''
        ? h('div', {}, renderSlot('dsh-family.tab', {}, { only: effective, fallback: null }))
        : null
    return h('div', { style: { display: 'grid', gap: '10px' } },
      rows.length > 0 ? tabBar : null,
      panel)
  } catch (e) {
    return h('div', { style: { color: '#f56c6c', fontSize: '12px' } }, 'family section error: ' + (e as Error).message)
  }
}

export const name = ID
export { apply }
