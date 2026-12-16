/**
 * dsh-mcp-registry — import/export tab (0.3.58 slice).
 *
 * The host already owns the hard parts: `importMcpJson` rejects the WHOLE
 * payload on any malformed entry (fail-loud), and `exportMcpJson` masks env,
 * headers and never emits authToken. This module is the panel side of that
 * contract, and it adds the one thing the host cannot know: whether a record
 * collides with a registration that is ALREADY here.
 *
 * So the flow is validate → plan → apply:
 * - validate wraps the throwing host parser into a value, so the tab can render
 *   the error instead of dying on it;
 * - plan splits the parse result into added / updated / skipped, where a known
 *   id with a DIFFERENT target is a conflict and is SKIPPED — an import must
 *   never silently rewrite a registration the user edited by hand;
 * - apply is only reachable when the plan is ok, which is what the disabled
 *   button enforces.
 */
import { t } from '../i18n.ts'
import { CLASS } from '../theme.ts'
import { h, txt, type VNode } from '../shell.ts'
import { McpImportError, importMcpJson } from '../../io/import.ts'
import type { ConnectorRecord } from '../../core/model.ts'

/** A connector row as this tab needs to read it for collision checks. */
export interface IoRow {
  id: string
  transport?: string
  target?: string
}

/** One rejected import, in the shape the tab renders. */
export interface ImportError {
  id: string
  code: string
  message: string
}

export interface ImportValidation {
  ok: boolean
  records: ConnectorRecord[]
  error: ImportError | null
}

/** What the import will do to one id. */
export type ImportAction = 'added' | 'updated' | 'skipped'

export interface ImportItem {
  id: string
  action: ImportAction
  /** Why it was skipped (`conflict` keeps the local row untouched). */
  reason?: string
}

export interface ImportPlan {
  ok: boolean
  error: ImportError | null
  items: ImportItem[]
  /** The records apply would write: added + updated, never the skipped ones. */
  apply: ConnectorRecord[]
  counts: { added: number; updated: number; skipped: number }
}

export const CONFLICT = 'conflict'

/** The identity an import compares: stdio by command+args, remote by url. */
export function recordFingerprint(record: ConnectorRecord): string {
  if (record.transport === 'stdio') return `stdio:${record.command} ${record.args.join(' ')}`.trim()
  return `http:${record.url}`
}

/** The same identity for a row that is already registered. */
export function rowFingerprint(row: IoRow): string {
  return `${row.transport ?? ''}:${row.target ?? ''}`
}

/**
 * Validate pasted JSON without letting the host parser throw at the view.
 *
 * `now` is a parameter so a caller (and a test) can pin the record timestamps.
 */
export function validateImport(text: string, now: number = Date.now()): ImportValidation {
  try {
    const outcome = importMcpJson(text, { now })
    return { ok: true, records: outcome.records, error: null }
  } catch (error) {
    if (error instanceof McpImportError) {
      return { ok: false, records: [], error: { id: error.connectorId, code: error.code, message: error.message } }
    }
    return { ok: false, records: [], error: { id: '*', code: 'unknown', message: (error as Error).message } }
  }
}

/**
 * Turn a payload into a reviewable plan against the rows already registered.
 *
 * A known id whose fingerprint differs is a CONFLICT and is skipped; the same
 * id with the same target counts as updated (re-import is idempotent).
 */
export function planImport(text: string, rows: readonly IoRow[], now: number = Date.now()): ImportPlan {
  const validation = validateImport(text, now)
  const counts = { added: 0, updated: 0, skipped: 0 }
  if (!validation.ok || !validation.error) {
    if (!validation.ok) {
      return { ok: false, error: validation.error, items: [], apply: [], counts }
    }
  }
  const existing = new Map<string, IoRow>()
  for (const row of rows) existing.set(row.id, row)
  const items: ImportItem[] = []
  const apply: ConnectorRecord[] = []
  for (const record of validation.records) {
    const known = existing.get(record.id)
    if (!known) {
      counts.added += 1
      items.push({ id: record.id, action: 'added' })
      apply.push(record)
      continue
    }
    if (rowFingerprint(known) === recordFingerprint(record)) {
      counts.updated += 1
      items.push({ id: record.id, action: 'updated' })
      apply.push(record)
      continue
    }
    counts.skipped += 1
    items.push({ id: record.id, action: 'skipped', reason: CONFLICT })
  }
  return { ok: true, error: null, items, apply, counts }
}

export interface IoProps {
  importText?: string
  onImportText?: (next: string) => void
  /** Validate on demand; the button is always available. */
  onValidate?: () => void
  /** Result of the last validation, or null before the first one. */
  plan?: ImportPlan | null
  /** Only reachable when `plan.ok`; the button is disabled otherwise. */
  onApply?: () => void
  applying?: boolean
  /** What the last apply reported. */
  applied?: { added: number; updated: number; skipped: number } | null
  exportText?: string
  onCopy?: (text: string) => void
  copied?: boolean
}

function button(label: string, action: string, onPress: (() => void) | undefined, disabled = false): VNode {
  const props: Record<string, unknown> = {
    class: CLASS.chip,
    type: 'button',
    'data-action': action,
  }
  if (disabled || !onPress) props.disabled = true
  props.onClick = () => { onPress?.() }
  return h('button', props, txt(label))
}

function tally(label: string, value: number, tone: string): VNode {
  return h('span', { class: CLASS.chip, 'data-tone': tone, 'data-count': label }, txt(`${label} ${value}`))
}

function errorBlock(error: ImportError): VNode {
  return h('div', { class: CLASS.row, 'data-import-error': error.code, 'data-tone': 'err' },
    h('span', { class: CLASS.badge, 'data-tone': 'err' }, txt(error.code)),
    h('span', { class: CLASS.stateMsg }, txt(error.message)),
    h('span', { class: CLASS.stateHint }, txt(error.id)),
  )
}

export function Io(props: IoProps): VNode {
  const plan = props.plan ?? null
  const importText = props.importText ?? ''
  const exportText = props.exportText ?? ''
  const body: VNode[] = []

  body.push(h('div', { class: CLASS.head }, txt(t('importTitle'))))
  body.push(h('textarea', {
    class: CLASS.search,
    rows: 6,
    'data-action': 'import-input',
    placeholder: '{"mcpServers": {"<id>": { ... }}}',
    value: importText,
    onInput: (event?: { target?: { value?: unknown } }) => { props.onImportText?.(String(event?.target?.value ?? '')) },
  }))
  body.push(h('div', { class: CLASS.toolbar },
    button(t('ioValidate'), 'validate-import', props.onValidate),
    button(t('ioApply'), 'apply-import', props.onApply, props.applying === true || plan === null || !plan.ok),
  ))

  if (plan === null) {
    body.push(h('p', { class: CLASS.stateHint, 'data-cell': 'plan-empty' }, txt(t('ioNotValidated'))))
  } else if (!plan.ok && plan.error) {
    body.push(errorBlock(plan.error))
    body.push(h('p', { class: CLASS.stateHint, 'data-cell': 'apply-blocked', 'data-tone': 'err' }, txt(t('ioApplyBlocked'))))
  } else {
    body.push(h('div', { class: CLASS.toolbar },
      tally(t('ioAdded'), plan.counts.added, plan.counts.added > 0 ? 'ok' : 'idle'),
      tally(t('ioUpdated'), plan.counts.updated, plan.counts.updated > 0 ? 'info' : 'idle'),
      tally(t('ioSkipped'), plan.counts.skipped, plan.counts.skipped > 0 ? 'warn' : 'idle'),
    ))
    if (plan.items.length === 0) {
      body.push(h('p', { class: CLASS.stateHint, 'data-cell': 'plan-empty' }, txt(t('ioNothingToDo'))))
    } else {
      body.push(h('div', { class: CLASS.list }, ...plan.items.map((item) => h('div', {
        class: CLASS.row,
        'data-item': item.id,
        'data-action-kind': item.action,
        'data-tone': item.action === 'skipped' ? 'warn' : item.action === 'added' ? 'ok' : 'info',
      },
        h('span', { class: CLASS.badge }, txt(item.action)),
        h('span', { class: CLASS.stateMsg }, txt(item.id)),
        item.reason ? h('span', { class: CLASS.stateHint, 'data-reason': item.reason }, txt(t('ioConflict'))) : null,
      ))))
    }
  }
  if (props.applied) {
    body.push(h('p', { class: CLASS.stateHint, 'data-cell': 'applied' }, txt(t('ioApplied', {
      added: props.applied.added,
      updated: props.applied.updated,
      skipped: props.applied.skipped,
    }))))
  }

  body.push(h('div', { class: CLASS.head }, txt(t('exportBtn'))))
  body.push(h('p', { class: CLASS.stateHint, 'data-cell': 'redaction' }, txt(t('ioRedacted'))))
  body.push(h('textarea', {
    class: CLASS.search,
    rows: 6,
    readonly: true,
    'data-action': 'export-output',
    value: exportText,
  }))
  body.push(h('div', { class: CLASS.toolbar },
    button(t('ioCopy'), 'copy-export', props.onCopy ? () => props.onCopy?.(exportText) : undefined, exportText.length === 0),
    props.copied === true ? h('span', { class: CLASS.stateHint, 'data-cell': 'copied' }, txt(t('ioCopied'))) : null,
  ))

  return h('div', { class: CLASS.body, 'data-view': 'io' }, ...body)
}
