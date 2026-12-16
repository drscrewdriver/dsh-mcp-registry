/**
 * dsh-mcp-registry — tools view (0.3.60 slice).
 *
 * The cross-connector tool search surface. The rows come from the host's
 * cached `/tools-search` projection (0.3.59), so this tab renders decisions
 * that were already computed — it never asks a connector for a listing.
 *
 * Three contracts:
 *
 * 1. **Filtering is pure.** `filterToolRows` takes the rows plus the query and
 *    returns a new list; the tab stays a function of props and every change
 *    leaves as one callback, so the host keeps owning the state.
 * 2. **An unknown verdict reads as 'review'.** The projection is the only
 *    authority; a row whose status is missing or malformed must not look
 *    permitted, because 'allow' is the claim that gets a tool executed.
 * 3. **The parameter detail is trimmed.** A full JSON Schema in a list row is
 *    unreadable and unbounded; `schemaFields` keeps the first few properties
 *    and says out loud that it truncated the rest.
 */
import { t } from '../i18n.ts'
import { CLASS, type StatusTone } from '../theme.ts'
import { EmptyState, ErrorState, LoadingState, h, txt, type VNode } from '../shell.ts'
import type { Row, StatusSnapshot } from '../store.ts'

/** The slice of a projection row this view reads; the rest stays opaque. */
export interface ToolRow extends Row {
  connectorId?: string
  tool?: string
  status?: 'allow' | 'review'
  source?: string
  cachedAt?: number | null
  schema?: unknown
  parameters?: unknown
}

export type ToolStatus = 'allow' | 'review'
export type ToolStatusFilter = 'all' | ToolStatus

export const TOOL_STATUSES: readonly ToolStatusFilter[] = ['all', 'allow', 'review']

/** How long ago a listing produced this row, in the loosest useful unit. */
export function cachedLabel(cachedAt: number | null | undefined, now: number): string {
  if (typeof cachedAt !== 'number' || !Number.isFinite(cachedAt) || cachedAt <= 0) return t('toolsNeverListed')
  const delta = Math.max(0, now - cachedAt)
  if (delta < 60_000) return t('toolsCachedSeconds', { n: Math.round(delta / 1000) })
  if (delta < 3_600_000) return t('toolsCachedMinutes', { n: Math.round(delta / 60_000) })
  if (delta < 86_400_000) return t('toolsCachedHours', { n: Math.round(delta / 3_600_000) })
  return t('toolsCachedDays', { n: Math.round(delta / 86_400_000) })
}

/** The verdict a row carries; anything unknown falls closed to 'review'. */
export function rowStatus(row: ToolRow): ToolStatus {
  return row.status === 'allow' ? 'allow' : 'review'
}

/** Semantic tone for a verdict: a grant is ok, a review is a warning. */
export function rowTone(row: ToolRow): StatusTone {
  return rowStatus(row) === 'allow' ? 'ok' : 'warn'
}

/** Display label, falling back to the id so a row is never nameless. */
export function rowLabel(row: ToolRow): string {
  return row.tool && row.tool.length > 0 ? row.tool : row.id
}

/** Connector label used by the row (and the connector filter). */
export function rowConnector(row: ToolRow): string {
  return row.connectorId && row.connectorId.length > 0 ? row.connectorId : ''
}

export interface ToolFilter {
  query?: string
  connector?: string
  status?: ToolStatusFilter
}

/**
 * Case-insensitive substring match over the tool name, the connector id and the
 * source. Filters compose; an empty query keeps every row (and never mutates
 * the input array).
 */
export function filterToolRows(rows: readonly ToolRow[], filter: ToolFilter = {}): ToolRow[] {
  const query = typeof filter.query === 'string' ? filter.query.trim().toLowerCase() : ''
  const connector = typeof filter.connector === 'string' ? filter.connector : ''
  const status = filter.status === 'allow' || filter.status === 'review' ? filter.status : undefined
  return rows.filter((row) => {
    if (connector !== '' && rowConnector(row) !== connector) return false
    if (status !== undefined && rowStatus(row) !== status) return false
    if (query === '') return true
    const haystack = [rowLabel(row), rowConnector(row), typeof row.source === 'string' ? row.source : '']
      .join(' ')
      .toLowerCase()
    return haystack.includes(query)
  })
}

/** Every connector id the rows mention, first-seen order, for the filter chips. */
export function connectorIds(rows: readonly ToolRow[]): string[] {
  const seen: string[] = []
  for (const row of rows) {
    const id = rowConnector(row)
    if (id !== '' && !seen.includes(id)) seen.push(id)
  }
  return seen
}

export interface SchemaField { name: string; text: string }

/**
 * Trim a JSON Schema into displayable property rows. Only `properties` is read;
 * nesting inside a property is summarised by its `type`, never expanded (a
 * recursive schema would otherwise render forever).
 */
export function schemaFields(schema: unknown, limit = 6): { fields: SchemaField[]; truncated: boolean; required: string[] } {
  const source = (schema !== null && typeof schema === 'object') ? schema as Record<string, unknown> : {}
  const properties = (source.properties !== null && typeof source.properties === 'object' && !Array.isArray(source.properties))
    ? source.properties as Record<string, unknown>
    : {}
  const required = Array.isArray(source.required) ? source.required.filter((v): v is string => typeof v === 'string') : []
  const names = Object.keys(properties)
  const kept = names.slice(0, Math.max(0, limit))
  const fields = kept.map((name) => {
    const spec = properties[name]
    const record = (spec !== null && typeof spec === 'object') ? spec as Record<string, unknown> : {}
    const type = typeof record.type === 'string' ? record.type : 'any'
    const description = typeof record.description === 'string' ? record.description : ''
    return { name, text: description === '' ? type : `${type} — ${description}` }
  })
  return { fields, truncated: names.length > kept.length, required }
}

export interface ToolsProps {
  snapshot: StatusSnapshot<ToolRow>
  query?: string
  connector?: string
  status?: ToolStatusFilter
  expanded?: string | null
  now?: number
  onQuery?: (value: string) => void
  onConnector?: (id: string) => void
  onStatus?: (status: ToolStatusFilter) => void
  onExpand?: (id: string | null) => void
}

/** One row: name, connector, verdict badge, cache age and the expand toggle. */
function ToolItem(row: ToolRow, props: ToolsProps): VNode {
  const expanded = props.expanded === row.id
  const tone = rowTone(row)
  const age = cachedLabel(row.cachedAt, props.now ?? Date.now())
  const detail = expanded ? schemaFields(row.schema ?? row.parameters) : null
  return h('div', {
    class: CLASS.row,
    'data-tone': tone,
    'data-id': row.id,
    role: 'button',
    tabindex: '0',
    'aria-expanded': expanded ? 'true' : 'false',
    onClick: () => props.onExpand?.(expanded ? null : row.id),
  },
    h('span', { class: CLASS.state, 'data-tone': tone }, txt(t(rowStatus(row) === 'allow' ? 'toolsAllow' : 'toolsReview'))),
    h('span', { class: CLASS.title }, txt(rowLabel(row))),
    rowConnector(row) === '' ? null : h('span', { class: CLASS.sub }, txt(rowConnector(row))),
    h('span', { class: CLASS.badge }, txt(age)),
    detail === null ? null : h('div', { class: CLASS.body },
      detail.fields.length === 0
        ? h('p', { class: CLASS.empty }, txt(t('toolsNoSchema')))
        : h('ul', { class: CLASS.list },
          ...detail.fields.map((field) => h('li', { class: CLASS.row },
            h('span', { class: CLASS.state }, txt(field.name)),
            h('span', { class: CLASS.sub }, txt(field.text)),
            detail.required.includes(field.name) ? h('span', { class: CLASS.badge }, txt(t('toolsRequired'))) : null,
          )),
          detail.truncated ? h('li', { class: CLASS.empty }, txt(t('toolsSchemaMore', { n: detail.fields.length }))) : null,
        ),
    ),
  )
}

/** The whole tab: toolbar, filters, rows, and the three panel states. */
export function Tools(props: ToolsProps): VNode {
  const { snapshot } = props
  if (snapshot.damaged) return h('div', { class: CLASS.root }, ErrorState({ message: snapshot.damaged }))
  if (snapshot.loading && snapshot.rows.length === 0) return h('div', { class: CLASS.root }, LoadingState())
  if (snapshot.error && snapshot.rows.length === 0) {
    return h('div', { class: CLASS.root }, ErrorState({ message: snapshot.error }))
  }

  const rows = filterToolRows(snapshot.rows, { query: props.query, connector: props.connector, status: props.status })
  const ids = connectorIds(snapshot.rows)
  const status = props.status ?? 'all'

  const toolbar = h('div', { class: CLASS.toolbar },
    h('input', {
      class: CLASS.search,
      type: 'search',
      value: props.query ?? '',
      placeholder: t('searchPlaceholder'),
      'aria-label': t('searchPlaceholder'),
      onInput: (event: unknown) => {
        const target = event as { target?: { value?: unknown } }
        props.onQuery?.(typeof target.target?.value === 'string' ? target.target.value : '')
      },
    }),
    ...TOOL_STATUSES.map((key) => h('button', {
      class: CLASS.chip,
      type: 'button',
      'data-filter': key,
      'aria-pressed': status === key ? 'true' : 'false',
      onClick: () => props.onStatus?.(key),
    }, txt(key === 'all' ? t('toolsStatusAll') : key === 'allow' ? t('toolsAllow') : t('toolsReview')))),
    ...ids.map((id) => h('button', {
      class: CLASS.chip,
      type: 'button',
      'data-connector': id,
      'aria-pressed': props.connector === id ? 'true' : 'false',
      onClick: () => props.onConnector?.(props.connector === id ? '' : id),
    }, txt(id))),
  )

  const body = rows.length === 0
    ? EmptyState({
      message: snapshot.rows.length === 0 ? t('toolsEmpty') : t('toolsNoMatch'),
      hint: snapshot.rows.length === 0 ? t('toolsEmptyHint') : undefined,
    })
    : h('div', { class: CLASS.list }, ...rows.map((row) => ToolItem(row, props)))

  return h('div', { class: CLASS.root }, toolbar, body)
}
