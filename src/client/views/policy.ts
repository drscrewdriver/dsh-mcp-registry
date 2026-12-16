/**
 * dsh-mcp-registry — policy view (0.3.63 slice).
 *
 * The console for the three layers a tool decision passes through, in the
 * order the host enforces them (`src/authz.ts`):
 *
 *   tool rule  >  server mode  >  connection gate  >  default (review)
 *
 * 1. **The verdict is mirrored, not re-invented.** `effectiveAccess` is a
 *    faithful projection of `resolveToolAccess`; `tests/views-policy.test.ts`
 *    runs both over the whole mode x grant x evidence matrix and fails on any
 *    disagreement, so the panel can never claim a verdict the execution seam
 *    would not reach.
 * 2. **Preview before commit.** The editor holds a draft; `patchOf` turns the
 *    draft into the exact body `policy` route accepts, and `previewOf` shows
 *    which tools would change verdict — nothing is committed from a view that
 *    cannot say what it changes.
 * 3. **A stale connector rolls back.** The store hands out `updatedAt`; a
 *    commit planned against an older stamp is refused so another window's edit
 *    is never silently clobbered (the same discipline `core/store.ts` keeps).
 */
import { isPlainHttpRecord } from '../../core/plain-http.ts'
import { t } from '../i18n.ts'
import { CLASS, type StatusTone } from '../theme.ts'
import { EmptyState, ErrorState, LoadingState, h, txt, type VNode } from '../shell.ts'
import type { Row, StatusSnapshot } from '../store.ts'

export type PermissionMode = 'review-all' | 'allowlist' | 'allow-all'
export const PERMISSION_MODES: readonly PermissionMode[] = ['review-all', 'allowlist', 'allow-all']
export type Access = 'allow' | 'review'
export type Grant = Access | 'unset'
export type LayerScope = 'tool' | 'server' | 'connection' | 'default'

/** The connector fields this view reads; the rest stays opaque. */
export interface PermitConnector extends Row {
  name?: string
  permissionMode?: unknown
  toolPermissions?: Record<string, unknown> | null
  trustReadOnlyHint?: unknown
  transport?: unknown
  url?: unknown
  updatedAt?: unknown
}

export interface AnnotationView { readOnlyHint?: unknown; destructiveHint?: unknown }
export interface EvidenceView { listed?: unknown; annotations?: AnnotationView | null }

export interface PolicyView {
  mode: PermissionMode
  trustReadOnly: boolean
  grants: Record<string, Access>
}

export interface LayerRow { scope: LayerScope; verdict: Access; active: boolean }
export interface PreviewRow { tool: string; before: Access; after: Access; changed: boolean }
export interface PolicyPatch {
  permissionMode?: PermissionMode
  trustReadOnlyHint?: boolean
  /**
   * The COMPLETE grant map, never a partial one: the route replaces the map
   * wholesale, so a diff-shaped patch would silently delete every grant it
   * left out.
   */
  toolPermissions?: Record<string, Access>
  /** Sent instead of an empty map, which the route refuses as a no-op. */
  revoke?: '*'
}
export interface CommitGuard { ok: boolean; reason?: 'stale' | 'no-change' }

/** Host normalisation: anything unrecognised is the strictest mode. */
export function modeOf(value: unknown): PermissionMode {
  return typeof value === 'string' && (PERMISSION_MODES as readonly string[]).includes(value)
    ? (value as PermissionMode)
    : 'review-all'
}

/** Per-tool grants; unknown values are dropped, never coerced. */
export function grantsOf(connector: PermitConnector): Record<string, Access> {
  const raw = connector.toolPermissions
  const grants: Record<string, Access> = {}
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return grants
  for (const [tool, value] of Object.entries(raw)) {
    if (tool.trim() === '') continue
    if (value === 'allow' || value === 'review') grants[tool.trim()] = value
  }
  return grants
}

export function policyOf(connector: PermitConnector): PolicyView {
  return {
    mode: modeOf(connector.permissionMode),
    trustReadOnly: connector.trustReadOnlyHint === true,
    grants: grantsOf(connector),
  }
}

/** Display label, falling back to the id so a row is never nameless. */
export function rowLabel(connector: PermitConnector): string {
  return connector.name && connector.name.length > 0 ? connector.name : connector.id
}

/** The connection layer: a plaintext remote route is refused at connect time. */
export function isPlaintextRoute(connector: PermitConnector): boolean {
  const transport = typeof connector.transport === 'string' ? connector.transport : ''
  const url = typeof connector.url === 'string' ? connector.url : ''
  return isPlainHttpRecord({ transport, url })
}

function annotationsOf(evidence: EvidenceView | null | undefined): { destructive: boolean; readOnly: boolean } | null {
  // The host only trusts annotations that came from a live listing; a stale row
  // must not become the reason a tool is allowed.
  if (!evidence || evidence.listed !== true) return null
  const annotations = evidence.annotations
  if (annotations === null || typeof annotations !== 'object') return null
  return { destructive: annotations.destructiveHint === true, readOnly: annotations.readOnlyHint === true }
}

/**
 * Mirror of `resolveToolAccess` that also names the layer that decided. The
 * verdict half is checked against the host implementation by the parity test;
 * the scope half is what the panel's order hint renders.
 */
export function traceAccess(
  connector: PermitConnector,
  tool: string,
  evidence?: EvidenceView | null,
): { scope: LayerScope; verdict: Access } {
  const view = policyOf(connector)
  const annotations = annotationsOf(evidence)
  const grant = view.grants[tool]
  if (view.mode === 'allow-all') {
    if (annotations?.destructive === true) return { scope: 'tool', verdict: 'review' }
    if (grant === 'review') return { scope: 'tool', verdict: 'review' }
    return { scope: 'server', verdict: 'allow' }
  }
  if (view.mode !== 'allowlist') return { scope: 'server', verdict: 'review' }
  if (annotations?.destructive === true) return { scope: 'tool', verdict: 'review' }
  if (grant === 'allow') return { scope: 'tool', verdict: 'allow' }
  if (grant === 'review') return { scope: 'tool', verdict: 'review' }
  if (view.trustReadOnly === true && annotations?.readOnly === true) return { scope: 'server', verdict: 'allow' }
  return { scope: 'default', verdict: 'review' }
}

export function effectiveAccess(connector: PermitConnector, tool: string, evidence?: EvidenceView | null): Access {
  return traceAccess(connector, tool, evidence).verdict
}

/** The four layers in precedence order, with the one that decided the tool marked. */
export function policyLayers(connector: PermitConnector, tool: string, evidence?: EvidenceView | null): LayerRow[] {
  const view = policyOf(connector)
  const grant = view.grants[tool]
  const decided = traceAccess(connector, tool, evidence)
  const rows: LayerRow[] = [
    { scope: 'tool', verdict: grant ?? 'review', active: decided.scope === 'tool' },
    { scope: 'server', verdict: view.mode === 'allow-all' ? 'allow' : 'review', active: decided.scope === 'server' },
    { scope: 'connection', verdict: isPlaintextRoute(connector) ? 'review' : 'allow', active: decided.scope === 'connection' },
    { scope: 'default', verdict: 'review', active: decided.scope === 'default' },
  ]
  return rows
}

export interface PolicyDraft { mode: PermissionMode; trustReadOnly: boolean; grants: Record<string, Access> }

export function draftOf(connector: PermitConnector): PolicyDraft {
  const view = policyOf(connector)
  return { mode: view.mode, trustReadOnly: view.trustReadOnly, grants: { ...view.grants } }
}

export function withMode(draft: PolicyDraft, mode: PermissionMode): PolicyDraft {
  return { ...draft, mode }
}

export function withTrust(draft: PolicyDraft, trustReadOnly: boolean): PolicyDraft {
  return { ...draft, trustReadOnly }
}

/** Set or clear one tool grant; always returns a new draft. */
export function withGrant(draft: PolicyDraft, tool: string, grant: Grant): PolicyDraft {
  const grants = { ...draft.grants }
  if (grant === 'unset') delete grants[tool]
  else grants[tool] = grant
  return { ...draft, grants }
}

/** The connector the draft would produce — used to preview verdicts before committing. */
export function connectorOfDraft(connector: PermitConnector, draft: PolicyDraft): PermitConnector {
  return { ...connector, permissionMode: draft.mode, trustReadOnlyHint: draft.trustReadOnly, toolPermissions: draft.grants }
}

/** Which tools would change verdict, and to what. Unchanged tools are omitted. */
export function previewOf(
  connector: PermitConnector,
  draft: PolicyDraft,
  tools: readonly string[],
  evidence?: Record<string, EvidenceView>,
): PreviewRow[] {
  const next = connectorOfDraft(connector, draft)
  const rows: PreviewRow[] = []
  for (const tool of tools) {
    const before = effectiveAccess(connector, tool, evidence?.[tool])
    const after = effectiveAccess(next, tool, evidence?.[tool])
    if (before === after) continue
    rows.push({ tool, before, after, changed: true })
  }
  return rows
}

/** The exact `policy` route body the draft implies, or null when nothing changed. */
export function patchOf(connector: PermitConnector, draft: PolicyDraft): PolicyPatch | null {
  const current = policyOf(connector)
  const patch: PolicyPatch = {}
  if (draft.mode !== current.mode) patch.permissionMode = draft.mode
  if (draft.trustReadOnly !== current.trustReadOnly) patch.trustReadOnlyHint = draft.trustReadOnly
  const keys = new Set([...Object.keys(current.grants), ...Object.keys(draft.grants)])
  let grantsChanged = false
  for (const key of keys) {
    if (current.grants[key] === draft.grants[key]) continue
    grantsChanged = true
    break
  }
  if (grantsChanged) {
    // The route replaces the whole map, so the patch always carries every grant
    // the draft keeps; an all-unset draft needs the explicit revoke form, because
    // an empty map is dropped by the route as "no change".
    const entries = Object.keys(draft.grants).length
    if (entries === 0) patch.revoke = '*'
    else patch.toolPermissions = { ...draft.grants }
  }
  return Object.keys(patch).length === 0 ? null : patch
}

/** Refuse a commit planned against an older connector stamp. */
export function guardCommit(connector: PermitConnector, expectedUpdatedAt: unknown): CommitGuard {
  const current = connector.updatedAt
  if (typeof current !== 'number' || typeof expectedUpdatedAt !== 'number') return { ok: false, reason: 'stale' }
  return current === expectedUpdatedAt ? { ok: true } : { ok: false, reason: 'stale' }
}

export function accessTone(access: Access): StatusTone {
  return access === 'allow' ? 'ok' : 'warn'
}

export function accessLabel(access: Access): string {
  return t(access === 'allow' ? 'policyAllow' : 'policyReview')
}

export function scopeLabel(scope: LayerScope): string {
  return t(scope === 'tool'
    ? 'policyScopeTool'
    : scope === 'server'
      ? 'policyScopeServer'
      : scope === 'connection'
        ? 'policyScopeConnection'
        : 'policyScopeDefault')
}

export interface PolicyProps {
  snapshot: StatusSnapshot<PermitConnector>
  selected?: string | null
  draft?: PolicyDraft | null
  tools?: readonly string[]
  evidence?: Record<string, EvidenceView>
  conflict?: string | null
  onSelect?: (id: string) => void
  onMode?: (mode: PermissionMode) => void
  onTrust?: (value: boolean) => void
  onGrant?: (tool: string, grant: Grant) => void
  onSubmit?: () => void
  onDiscard?: () => void
}

function ConnectorRow(connector: PermitConnector, props: PolicyProps): VNode {
  const view = policyOf(connector)
  return h('div', {
    class: CLASS.row,
    'data-id': connector.id,
    'data-mode': view.mode,
    role: 'button',
    tabindex: '0',
    onClick: () => props.onSelect?.(connector.id),
  },
    h('span', { class: CLASS.title }, txt(rowLabel(connector))),
    h('span', { class: CLASS.badge }, txt(view.mode)),
    h('span', { class: CLASS.sub }, txt(t('policyGrants', { n: Object.keys(view.grants).length }))),
    isPlaintextRoute(connector)
      ? h('span', { class: CLASS.state, 'data-tone': 'err' }, txt(t('policyPlaintext')))
      : null,
  )
}

function Editor(connector: PermitConnector, draft: PolicyDraft, props: PolicyProps): VNode {
  const tools = props.tools ?? []
  const preview = previewOf(connector, draft, tools, props.evidence)
  const patch = patchOf(connector, draft)
  return h('div', { class: CLASS.body, 'data-editor': connector.id },
    h('div', { class: CLASS.toolbar },
      ...PERMISSION_MODES.map((mode) => h('button', {
        class: CLASS.chip,
        type: 'button',
        'data-mode': mode,
        'aria-pressed': draft.mode === mode ? 'true' : 'false',
        onClick: () => props.onMode?.(mode),
      }, txt(mode))),
      h('button', {
        class: CLASS.chip,
        type: 'button',
        'data-trust': draft.trustReadOnly ? 'on' : 'off',
        'aria-pressed': draft.trustReadOnly ? 'true' : 'false',
        onClick: () => props.onTrust?.(!draft.trustReadOnly),
      }, txt(t('policyTrust'))),
    ),
    h('p', { class: CLASS.sub }, txt(t('policyOrderHint'))),
    tools.length === 0
      ? h('p', { class: CLASS.empty }, txt(t('policyNoTools')))
      : h('ul', { class: CLASS.list },
        ...tools.map((tool) => h('li', { class: CLASS.row, 'data-tool': tool, 'data-grant': draft.grants[tool] ?? 'unset' },
          h('span', { class: CLASS.title }, txt(tool)),
          h('span', { class: CLASS.badge }, txt(draft.grants[tool] ?? 'unset')),
          ...(['allow', 'review', 'unset'] as const).map((grant) => h('button', {
            class: CLASS.chip,
            type: 'button',
            'data-grant-action': grant,
            'aria-pressed': (draft.grants[tool] ?? 'unset') === grant ? 'true' : 'false',
            onClick: () => props.onGrant?.(tool, grant),
          }, txt(grant))),
        )),
      ),
    h('div', { class: CLASS.list, 'data-preview': 'true' },
      preview.length === 0
        ? h('p', { class: CLASS.empty }, txt(t('policyNoChange')))
        : h('div', {},
          h('p', { class: CLASS.sub }, txt(t('policyPreviewTitle', { n: preview.length }))),
          ...preview.map((row) => h('p', { class: CLASS.row, 'data-preview-tool': row.tool },
            h('span', { class: CLASS.title }, txt(row.tool)),
            h('span', { class: CLASS.state, 'data-tone': accessTone(row.before) }, txt(accessLabel(row.before))),
            h('span', { class: CLASS.sub }, txt('→')),
            h('span', { class: CLASS.state, 'data-tone': accessTone(row.after) }, txt(accessLabel(row.after))),
          )),
        ),
    ),
    props.conflict
      ? h('p', { class: CLASS.state, 'data-tone': 'err', 'data-conflict': 'true' }, txt(props.conflict))
      : null,
    h('div', { class: CLASS.actions },
      h('button', {
        class: CLASS.chip,
        type: 'button',
        'data-action': 'submit',
        'aria-disabled': patch === null ? 'true' : 'false',
        onClick: () => { if (patch !== null) props.onSubmit?.() },
      }, txt(t('policySubmit'))),
      h('button', {
        class: CLASS.chip,
        type: 'button',
        'data-action': 'discard',
        onClick: () => props.onDiscard?.(),
      }, txt(t('policyDiscard'))),
    ),
  )
}

/** The tab: a connector list, or the editor for the selected connector. */
export function Policy(props: PolicyProps): VNode {
  const { snapshot } = props
  if (snapshot.damaged) return h('div', { class: CLASS.root }, ErrorState({ message: snapshot.damaged }))
  if (snapshot.loading && snapshot.rows.length === 0) return h('div', { class: CLASS.root }, LoadingState())
  if (snapshot.error && snapshot.rows.length === 0) {
    return h('div', { class: CLASS.root }, ErrorState({ message: snapshot.error }))
  }
  if (snapshot.rows.length === 0) {
    return h('div', { class: CLASS.root }, EmptyState({ message: t('policyEmpty'), hint: t('policyEmptyHint') }))
  }
  const selected = props.selected === undefined || props.selected === null
    ? null
    : snapshot.rows.find((row) => row.id === props.selected) ?? null
  if (selected === null) {
    return h('div', { class: CLASS.root },
      h('div', { class: CLASS.list }, ...snapshot.rows.map((row) => ConnectorRow(row, props))),
    )
  }
  const draft = props.draft ?? draftOf(selected)
  return h('div', { class: CLASS.root },
    h('div', { class: CLASS.header },
      h('h3', { class: CLASS.title }, txt(rowLabel(selected))),
      h('span', { class: CLASS.sub }, txt(selected.id)),
    ),
    Editor(selected, draft, props),
  )
}