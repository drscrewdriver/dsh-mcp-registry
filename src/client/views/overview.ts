/**
 * dsh-mcp-registry — overview view (0.3.55 slice).
 *
 * The first tab answers three questions without opening a row: how many
 * connectors and tools are registered, how many are unhealthy, and which
 * probes failed last. Every count comes from the store snapshot, so the tab
 * never issues a second request of its own.
 */
import { t } from '../i18n.ts'
import { CLASS } from '../theme.ts'
import { EmptyState, ErrorState, LoadingState, h, txt, type VNode } from '../shell.ts'
import type { Row, StatusSnapshot } from '../store.ts'

/** The slice of a connector row the overview reads; the rest stays opaque. */
export interface OverviewRow extends Row {
  name?: string
  enabled?: boolean
  pendingConfirmation?: boolean
  grantedTools?: readonly string[]
  toolPermissions?: Readonly<Record<string, 'allow' | 'review'>>
  probe?: { ok: boolean; code?: string; message?: string } | null
}

export interface OverviewCounts {
  connectors: number
  tools: number
  anomalies: number
}

export interface FailureEntry {
  id: string
  label: string
  code: string
  message: string
}

/** How many failed probes the overview lists. */
export const FAILURE_LIMIT = 3

/** Unique tool names a row contributes, whichever map the host filled in. */
export function toolNames(row: OverviewRow): string[] {
  const names = new Set<string>()
  for (const name of row.grantedTools ?? []) names.add(name)
  for (const name of Object.keys(row.toolPermissions ?? {})) names.add(name)
  return [...names]
}

/** A row needs attention when its last probe failed or a grant is pending. */
export function isAnomaly(row: OverviewRow): boolean {
  if (row.probe?.ok === false) return true
  return row.pendingConfirmation === true
}

export function countRows(rows: readonly OverviewRow[]): OverviewCounts {
  let tools = 0
  let anomalies = 0
  for (const row of rows) {
    tools += toolNames(row).length
    if (isAnomaly(row)) anomalies += 1
  }
  return { connectors: rows.length, tools, anomalies }
}

/** Failed probes in source order, capped so the tab stays scannable. */
export function recentFailures(rows: readonly OverviewRow[], limit: number = FAILURE_LIMIT): FailureEntry[] {
  const out: FailureEntry[] = []
  for (const row of rows) {
    if (out.length >= limit) break
    const probe = row.probe
    if (!probe || probe.ok !== false) continue
    out.push({
      id: row.id,
      label: row.name && row.name.length > 0 ? row.name : row.id,
      code: probe.code ?? '',
      message: probe.message ?? probe.code ?? t('probeFailGeneric'),
    })
  }
  return out
}

function stat(label: string, value: number, tone?: string): VNode {
  const props: Record<string, unknown> = { class: CLASS.chip, 'data-stat': label }
  if (tone) props['data-tone'] = tone
  return h('div', props, h('span', { class: CLASS.stateMsg }, txt(value)), h('span', { class: CLASS.badge }, txt(label)))
}

function actionButton(label: string, onPress: (() => void) | undefined, disabled: boolean): VNode {
  return h('button', {
    class: CLASS.chip,
    type: 'button',
    'data-action': label,
    disabled: disabled || !onPress,
    onClick: () => { onPress?.() },
  }, txt(label))
}

export interface OverviewProps {
  snapshot: StatusSnapshot<OverviewRow>
  onProbeAll?: () => void | Promise<void>
  onImport?: () => void
  onRefresh?: () => void
  /** Set while a probe-all sweep is already running. */
  probing?: boolean
}

export function Overview(props: OverviewProps): VNode {
  const snapshot = props.snapshot
  const rows = snapshot.rows
  if (snapshot.loading && rows.length === 0) return LoadingState({ label: t('stateLoading') })
  if (snapshot.error && rows.length === 0) {
    return ErrorState({ message: snapshot.error, hint: t('retryHint'), onRetry: props.onRefresh, retryLabel: t('retry') })
  }

  const counts = countRows(rows)
  const failures = recentFailures(rows)
  const notices: VNode[] = []
  if (snapshot.staleAt !== null) {
    notices.push(h('p', { class: CLASS.stateHint, 'data-state': 'stale' }, txt(t('ovStale'))))
  }
  if (snapshot.damaged) {
    notices.push(h('p', { class: CLASS.stateHint, 'data-state': 'damaged' }, txt(t('ovDamaged'))))
  }

  const body: VNode[] = []
  if (rows.length === 0) {
    body.push(EmptyState({
      message: t('stateEmpty'),
      hint: t('ovEmptyHint'),
      action: actionButton(t('ovImport'), props.onImport, false),
    }))
  } else {
    body.push(h('div', { class: CLASS.toolbar },
      stat(t('ovConnectors'), counts.connectors),
      stat(t('ovTools'), counts.tools),
      stat(t('ovAnomalies'), counts.anomalies, counts.anomalies > 0 ? 'err' : 'ok'),
    ))
    body.push(h('div', { class: CLASS.toolbar },
      actionButton(t('ovProbeAll'), props.onProbeAll, props.probing === true),
      actionButton(t('ovImport'), props.onImport, false),
      actionButton(t('refresh'), props.onRefresh, false),
    ))
    body.push(h('div', { class: CLASS.head }, txt(t('ovRecentFailures'))))
    if (failures.length === 0) {
      body.push(h('p', { class: CLASS.stateHint, 'data-state': 'no-failures' }, txt(t('ovNoFailures'))))
    } else {
      body.push(h('div', { class: CLASS.list }, ...failures.map((failure) => h('div', {
        class: CLASS.row,
        'data-row': failure.id,
        'data-tone': 'err',
      },
        h('span', { class: CLASS.badge }, txt(failure.code)),
        h('span', { class: CLASS.stateMsg }, txt(failure.label)),
        h('span', { class: CLASS.stateHint }, txt(failure.message)),
      ))))
    }
  }

  return h('div', { class: CLASS.body, 'data-view': 'overview' }, ...notices, ...body)
}
