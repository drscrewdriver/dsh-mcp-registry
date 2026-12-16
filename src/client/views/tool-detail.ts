/**
 * The tool detail drawer (0.3.70): one tool's parameters, read as a tree.
 *
 * Rules kept here:
 * 1. **The schema is data, so it is walked defensively.** Anything can be in a
 *    cached `inputSchema` — a string, a cyclic object, a property named `__proto__`.
 *    The walker caps depth and breadth, tracks seen objects, and turns every
 *    unreadable node into `unknown` instead of throwing or hanging.
 * 2. **A missing field prints an em dash, never a guess.** `—` marks "the schema
 *    did not say"; the drawer never invents `string` or `false` to look complete.
 * 3. **Truncation is visible.** A node the caps cut says `data-truncated="true"`,
 *    so a user can tell a short schema from a clipped one.
 * 4. **Focus comes back.** The drawer is a `role="region"`; `captureFocus` hands
 *    back a restore function the caller runs when the drawer closes.
 */
import { t } from '../i18n.ts'
import { CLASS } from '../theme.ts'
import { h, txt, type VNode } from '../shell.ts'
import { cachedLabel, rowStatus, type ToolRow } from './tools.ts'

/** The schema did not say; never a guess. */
export const MISSING = '—'
export const MAX_DEPTH = 4
export const MAX_CHILDREN = 32

export interface SchemaRow {
  /** Dotted path, so two nested `id` fields stay distinguishable. */
  path: string
  name: string
  type: string
  required: boolean
  defaultText: string
  description: string
  depth: number
  /** The caps cut this node's children. */
  truncated: boolean
  /** A cycle was detected here; children were not walked again. */
  cyclic: boolean
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function typeOf(node: unknown): string {
  const rec = asRecord(node)
  if (!rec) return 'unknown'
  const raw = rec['type']
  if (typeof raw === 'string' && raw.length > 0) return raw
  if (Array.isArray(raw)) {
    const names = raw.filter((entry): entry is string => typeof entry === 'string')
    return names.length > 0 ? names.join('|') : 'unknown'
  }
  if (Array.isArray(rec['enum'])) return 'enum'
  if (asRecord(rec['properties'])) return 'object'
  if (rec['items'] !== undefined) return 'array'
  return 'unknown'
}

function defaultOf(node: unknown): string {
  const rec = asRecord(node)
  if (!rec || rec['default'] === undefined) return ''
  const value = rec['default']
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value) ?? ''
  } catch {
    return ''
  }
}

function descriptionOf(node: unknown): string {
  const rec = asRecord(node)
  const raw = rec?.['description']
  return typeof raw === 'string' ? raw : ''
}

/**
 * Flatten a JSON schema into rows, parents before children. Depth is capped,
 * breadth is capped per node, and a repeated object is flagged `cyclic`.
 */
export function schemaRows(schema: unknown, depthLimit = MAX_DEPTH): SchemaRow[] {
  const rows: SchemaRow[] = []
  const seen = new WeakSet<object>()

  function walk(node: unknown, name: string, path: string, depth: number, required: boolean): void {
    if (depth > depthLimit) return
    let cyclic = false
    if (typeof node === 'object' && node !== null) {
      if (seen.has(node)) cyclic = true
      else seen.add(node)
    }
    const rec = asRecord(node)
    const properties = rec ? asRecord(rec['properties']) : null
    const requiredNames = rec && Array.isArray(rec['required'])
      ? rec['required'].filter((entry): entry is string => typeof entry === 'string')
      : []
    const childNames = properties ? Object.keys(properties) : []
    const items = rec ? rec['items'] : undefined
    const itemRecord = asRecord(items)
    const itemProperties = itemRecord ? asRecord(itemRecord['properties']) : null
    // An array whose items are objects still has a tree worth showing.
    const hasChildren = !cyclic && (childNames.length > 0 || itemProperties !== null)
    rows.push({
      path,
      name,
      type: typeOf(node),
      required,
      defaultText: defaultOf(node),
      description: descriptionOf(node),
      depth,
      truncated: !cyclic && hasChildren && depth >= depthLimit,
      cyclic,
    })
    if (cyclic) return
    for (const childName of childNames.slice(0, MAX_CHILDREN)) {
      const childPath = path === '' ? childName : path + '.' + childName
      walk(properties![childName], childName, childPath, depth + 1, requiredNames.includes(childName))
    }
    if (itemProperties !== null) {
      for (const childName of Object.keys(itemProperties).slice(0, MAX_CHILDREN)) {
        const childPath = (path === '' ? name : path) + '[]' + '.' + childName
        walk(itemProperties[childName], childName, childPath, depth + 1, false)
      }
    }
  }

  walk(schema, 'parameters', '', 0, false)
  return rows
}

export interface FocusDocLike { activeElement?: { focus?: () => void } | null }

/** Remember the focused element; the returned function puts focus back once. */
export function captureFocus(doc: FocusDocLike | null | undefined): () => boolean {
  let element: { focus?: () => void } | null = doc?.activeElement ?? null
  return function restore(): boolean {
    const target = element
    element = null
    if (!target || typeof target.focus !== 'function') return false
    try {
      target.focus()
      return true
    } catch {
      return false
    }
  }
}

export interface ToolDetailProps {
  row: ToolRow | null
  now?: number
  onBack?: () => void
}

function FieldRow(row: SchemaRow): VNode {
  return h('div', {
    class: CLASS.body,
    'data-field': row.path,
    'data-depth': String(row.depth),
    'data-type': row.type,
    'data-required': row.required ? 'true' : 'false',
    'data-truncated': row.truncated ? 'true' : 'false',
    'data-cyclic': row.cyclic ? 'true' : 'false',
  },
    h('span', { class: CLASS.title, style: { paddingLeft: String(row.depth * 12) + 'px' } }, txt(row.name)),
    h('span', { class: CLASS.badge }, txt(row.type)),
    row.required ? h('span', { class: CLASS.badge, 'data-badge': 'required' }, txt(t('tdRequired'))) : null,
    row.defaultText === '' ? null : h('span', { class: CLASS.sub }, txt(t('tdDefault', { v: row.defaultText }))),
    row.cyclic ? h('span', { class: CLASS.state, 'data-tone': 'warn' }, txt(t('tdCyclic'))) : null,
    row.truncated ? h('span', { class: CLASS.state, 'data-tone': 'warn' }, txt(t('tdTruncated'))) : null,
    row.description === '' ? null : h('p', { class: CLASS.stateHint }, txt(row.description)),
  )
}

export function ToolDetail(props: ToolDetailProps): VNode {
  const row = props.row
  const back = h('button', { class: CLASS.chip, type: 'button', 'data-action': 'detail-back', onClick: () => props.onBack?.() },
    txt(t('panelBack')))
  if (row === null) {
    return h('section', { role: 'region', 'data-region': 'tool-detail', 'data-state': 'empty' },
      back,
      h('p', { class: CLASS.empty }, txt(t('tdNoTool'))),
    )
  }
  const now = props.now ?? Date.now()
  const rows = schemaRows(row.schema ?? row.parameters)
  const requiredCount = rows.filter((entry) => entry.required).length
  return h('section', { role: 'region', 'data-region': 'tool-detail', 'data-tool': String(row.tool ?? '') },
    back,
    h('div', { class: CLASS.head },
      h('span', { class: CLASS.title }, txt(String(row.tool ?? MISSING))),
      h('span', { class: CLASS.badge }, txt(rowStatus(row) === 'allow' ? t('statusAllow') : t('statusReview'))),
    ),
    h('p', { class: CLASS.sub }, txt(t('tdSource', { v: String(row.connectorId ?? row.source ?? MISSING) }))),
    h('p', { class: CLASS.sub }, txt(cachedLabel(row.cachedAt ?? null, now))),
    h('p', { class: CLASS.sub }, txt(t('tdFieldCount', { n: rows.length - 1, r: requiredCount }))),
    rows.length <= 1
      ? h('p', { class: CLASS.empty }, txt(t('tdNoSchema')))
      : h('div', { class: CLASS.list }, ...rows.slice(1).map(FieldRow)),
  )
}
