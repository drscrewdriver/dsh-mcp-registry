/**
 * The settings tab (0.3.64): the config the host's settings card edits, rendered
 * inside the page itself.
 *
 * Four rules this module keeps:
 * 1. **Defaults are mirrored, never invented.** `DEFAULTS` carries the same
 *    fallbacks `src/index.ts` computes; `tests/views-settings.test.ts` reads both
 *    `src/config.ts` (bounds and select options) and `src/index.ts` (fallbacks)
 *    and fails when they drift, so the page can never show a default the host
 *    would not use.
 * 2. **A malformed stored value is reported, not silently repaired.** A value
 *    that fails validation lands in `bad`; the row shows the default and says
 *    so, instead of pretending the stored value was what it is not.
 * 3. **Nothing is written until the value validates.** `coerce` refuses, the
 *    control reports the reason through `onInvalid`, and `onSet` never fires.
 * 4. **Advanced fields stay folded.** Lazy loading, the description budget and
 *    the plain-http grant list sit behind one toggle (closed by default); the
 *    three fields an ordinary user needs never hide.
 */
import { checkAllowlistEntry, isForbiddenPlainHttpHost, normalizeAllowlist } from '../../core/plain-http.ts'
import { t } from '../i18n.ts'
import { CLASS } from '../theme.ts'
import { h, txt, type VNode } from '../shell.ts'

export type FieldKind = 'bool' | 'num' | 'sel' | 'list'
export type FieldValue = boolean | number | string | string[]

export interface SettingsField {
  /** Config key, exactly as `src/config.ts` declares it. */
  k: string
  kind: FieldKind
  /** i18n key of the label. */
  lk: string
  /** i18n key of the one-line description. */
  dk?: string
  min?: number
  max?: number
  step?: number
  options?: readonly string[]
  optionLabels?: Record<string, string>
  /** The fallback `src/index.ts` computes when the key is absent. */
  def: FieldValue
}

export interface SettingsGroup {
  gk: string
  advanced: boolean
  fields: readonly SettingsField[]
}

export const SETTINGS_GROUPS: readonly SettingsGroup[] = [
  {
    gk: 'gCore',
    advanced: false,
    fields: [
      { k: 'enabled', kind: 'bool', lk: 'enabled', dk: 'enabledDesc', def: true },
      {
        k: 'defaultPermissionMode',
        kind: 'sel',
        lk: 'defaultPermissionMode',
        dk: 'defaultPermissionModeDesc',
        options: ['review-all', 'allowlist', 'allow-all'],
        optionLabels: { 'review-all': 'modeReviewAll', allowlist: 'modeAllowlist', 'allow-all': 'modeAllowAll' },
        def: 'review-all',
      },
      { k: 'probeTimeoutMs', kind: 'num', lk: 'probeTimeoutMs', dk: 'probeTimeoutMsDesc', min: 200, max: 30000, step: 100, def: 3000 },
    ],
  },
  {
    gk: 'gLazy',
    advanced: true,
    fields: [
      { k: 'lazyNativeTools', kind: 'bool', lk: 'lazyNativeTools', dk: 'lazyNativeToolsDesc', def: false },
      { k: 'lazyEagerIndex', kind: 'bool', lk: 'lazyEagerIndex', dk: 'lazyEagerIndexDesc', def: true },
      { k: 'lazyKeepAlways', kind: 'list', lk: 'lazyKeepAlways', dk: 'lazyKeepAlwaysDesc', def: [] },
      { k: 'lazyDescriptionLimit', kind: 'num', lk: 'lazyDescriptionLimit', dk: 'lazyDescriptionLimitDesc', min: 20, max: 2000, step: 10, def: 160 },
    ],
  },
  {
    gk: 'gNet',
    advanced: true,
    fields: [
      { k: 'plainHttpAllowlist', kind: 'list', lk: 'plainHttpAllowlist', dk: 'plainHttpAllowlistDesc', def: [] },
    ],
  },
]

export function settingFields(): readonly SettingsField[] {
  return SETTINGS_GROUPS.flatMap((group) => group.fields)
}

export const DEFAULTS: Readonly<Record<string, FieldValue>> = Object.freeze(
  Object.fromEntries(settingFields().map((field) => [field.k, field.def])),
)

export function fieldOf(key: string): SettingsField | null {
  return settingFields().find((field) => field.k === key) ?? null
}

/** Split a grant/tool list on commas or whitespace; order kept, duplicates gone. */
export function parseList(raw: string): string[] {
  const out: string[] = []
  for (const part of raw.split(/[\s,]+/)) {
    const item = part.trim()
    if (item === '' || out.includes(item)) continue
    out.push(item)
  }
  return out
}

export type Coerce = { ok: true; value: FieldValue } | { ok: false; error: string }

/** One grant entry names a host on the never-plaintext floor. */
export function isForbiddenEntry(entry: string): boolean {
  const base = entry.startsWith('*.') ? entry.slice(2) : entry.split('/')[0] ?? entry
  return isForbiddenPlainHttpHost(base)
}

/**
 * Validate one edit. A refusal carries the reason; nothing here ever invents a
 * value (no clamping, no boolean-from-string), because a repaired write hides a
 * user mistake behind a setting the user never chose.
 */
export function coerce(field: SettingsField, raw: unknown): Coerce {
  if (field.kind === 'bool') {
    if (typeof raw !== 'boolean') return { ok: false, error: 'not-a-boolean' }
    return { ok: true, value: raw }
  }
  if (field.kind === 'num') {
    const n = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : Number.NaN
    if (!Number.isFinite(n)) return { ok: false, error: 'not-a-number' }
    if ((field.min !== undefined && n < field.min) || (field.max !== undefined && n > field.max)) {
      return { ok: false, error: 'out-of-range' }
    }
    return { ok: true, value: n }
  }
  if (field.kind === 'sel') {
    const options = field.options ?? []
    if (typeof raw !== 'string' || !options.includes(raw)) return { ok: false, error: 'not-an-option' }
    return { ok: true, value: raw }
  }
  // list: every entry is judged by the same rule the connector write path uses,
  // so the page cannot accept a grant the registry would later refuse.
  const entries: unknown[] = typeof raw === 'string' ? parseList(raw) : Array.isArray(raw) ? raw : []
  for (const entry of entries) {
    const check = checkAllowlistEntry(entry)
    if (check.ok !== true) return { ok: false, error: 'forbidden-entry:' + String(entry) }
    // Shape is not enough: the never-plaintext floor is enforced separately at the
    // connect seam, so the page asks the same floor before it offers to write.
    if (isForbiddenEntry(check.entry)) return { ok: false, error: 'forbidden-entry:' + check.entry }
  }
  return { ok: true, value: normalizeAllowlist(entries) }
}

export interface SettingsRead {
  value: Record<string, FieldValue>
  /** Keys whose stored value was malformed and now shows the default. */
  bad: string[]
}

/** Project the raw config onto the known fields, defaulting the rest. */
export function readSettings(raw: unknown): SettingsRead {
  const src = raw !== null && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const value: Record<string, FieldValue> = {}
  const bad: string[] = []
  for (const field of settingFields()) {
    const got = src[field.k]
    if (got === undefined || got === null) {
      value[field.k] = field.def
      continue
    }
    // An empty list is a legitimate value, not a malformed one.
    if (field.kind === 'list' && Array.isArray(got) && got.length === 0) {
      value[field.k] = []
      continue
    }
    const checked = coerce(field, got)
    if (checked.ok) value[field.k] = checked.value
    else {
      value[field.k] = field.def
      bad.push(field.k)
    }
  }
  return { value, bad }
}

/** The keys whose draft differs from the stored config — the write set. */
export function diffOf(stored: unknown, draft: Record<string, FieldValue>): Record<string, FieldValue> {
  const current = readSettings(stored).value
  const changed: Record<string, FieldValue> = {}
  for (const field of settingFields()) {
    const next = draft[field.k]
    if (next === undefined) continue
    const before = current[field.k]
    const same = Array.isArray(before) && Array.isArray(next)
      ? before.join('\u0000') === next.join('\u0000')
      : before === next
    if (!same) changed[field.k] = next
  }
  return changed
}

export interface FieldStatus { phase: 'idle' | 'pending' | 'failed'; error?: string }

export interface SettingsProps {
  /** The scope snapshot's `value` (whatever the host handed over). */
  value?: unknown
  writable?: boolean
  /** False while the config scope has not arrived yet. */
  scopeReady?: boolean
  /** The advanced groups are folded until this flips true. */
  advancedOpen?: boolean
  status?: Record<string, FieldStatus>
  onSet?: (key: string, value: FieldValue) => void
  onInvalid?: (key: string, error: string) => void
  onToggleAdvanced?: (open: boolean) => void
}

function labelOf(field: SettingsField): string {
  return t(field.lk)
}

function commit(field: SettingsField, raw: unknown, props: SettingsProps): void {
  const checked = coerce(field, raw)
  if (!checked.ok) {
    props.onInvalid?.(field.k, checked.error)
    return
  }
  props.onSet?.(field.k, checked.value)
}

function BoolControl(field: SettingsField, value: FieldValue, writable: boolean, props: SettingsProps): VNode {
  const on = value === true
  return h('button', {
    class: CLASS.chip,
    type: 'button',
    'data-toggle': field.k,
    'aria-pressed': on ? 'true' : 'false',
    'aria-disabled': writable ? 'false' : 'true',
    onClick: () => { if (writable) commit(field, !on, props) },
  }, txt(t(on ? 'settingsOn' : 'settingsOff')))
}

function SelectControl(field: SettingsField, value: FieldValue, writable: boolean, props: SettingsProps): VNode {
  const options = field.options ?? []
  return h('div', { class: CLASS.toolbar, 'data-select': field.k },
    ...options.map((option) => h('button', {
      class: CLASS.chip,
      type: 'button',
      'data-option': option,
      'aria-pressed': value === option ? 'true' : 'false',
      'aria-disabled': writable ? 'false' : 'true',
      onClick: () => { if (writable) commit(field, option, props) },
    }, txt(field.optionLabels?.[option] ? t(field.optionLabels[option]!) : option))),
  )
}

function NumberControl(field: SettingsField, value: FieldValue, writable: boolean, props: SettingsProps): VNode {
  return h('input', {
    class: CLASS.search,
    type: 'number',
    'data-number': field.k,
    min: field.min === undefined ? null : String(field.min),
    max: field.max === undefined ? null : String(field.max),
    step: field.step === undefined ? null : String(field.step),
    value: String(value),
    disabled: !writable,
    onChange: (event: { target?: { value?: unknown } }) => { commit(field, event?.target?.value, props) },
  })
}

function ListControl(field: SettingsField, value: FieldValue, writable: boolean, props: SettingsProps): VNode {
  const entries = Array.isArray(value) ? value : []
  return h('input', {
    class: CLASS.search,
    type: 'text',
    'data-list': field.k,
    value: entries.join(', '),
    placeholder: t('settingsListHint'),
    disabled: !writable,
    onChange: (event: { target?: { value?: unknown } }) => { commit(field, event?.target?.value ?? '', props) },
  })
}

function Control(field: SettingsField, value: FieldValue, writable: boolean, props: SettingsProps): VNode {
  if (field.kind === 'bool') return BoolControl(field, value, writable, props)
  if (field.kind === 'sel') return SelectControl(field, value, writable, props)
  if (field.kind === 'num') return NumberControl(field, value, writable, props)
  return ListControl(field, value, writable, props)
}

function FieldRow(field: SettingsField, read: SettingsRead, props: SettingsProps): VNode {
  const writable = props.writable === true && props.scopeReady !== false
  const value = read.value[field.k] ?? field.def
  const status = props.status?.[field.k]
  const malformed = read.bad.includes(field.k)
  const failure = status && status.phase === 'failed' ? t('settingsSyncFailed', { msg: status.error ?? '' }) : null
  return h('div', { class: CLASS.body, 'data-key': field.k, 'data-kind': field.kind },
    h('span', { class: CLASS.title }, txt(labelOf(field))),
    field.dk ? h('p', { class: CLASS.sub }, txt(t(field.dk))) : null,
    Control(field, value, writable, props),
    malformed ? h('p', { class: CLASS.state, 'data-tone': 'warn', 'data-malformed': 'true' }, txt(t('settingsBadValue', { v: String(value) }))) : null,
    failure ? h('p', { class: CLASS.state, 'data-tone': 'err', 'data-sync': 'failed' }, txt(failure)) : null,
  )
}

function GroupBlock(group: SettingsGroup, read: SettingsRead, props: SettingsProps): VNode {
  return h('div', { class: CLASS.list, 'data-group': group.gk },
    h('span', { class: CLASS.sub }, txt(t(group.gk))),
    ...group.fields.map((field) => FieldRow(field, read, props)),
  )
}

/** The tab: basic groups always, advanced groups behind one toggle. */
export function Settings(props: SettingsProps = {}): VNode {
  if (props.scopeReady === false) {
    return h('div', { class: CLASS.root }, h('p', { class: CLASS.empty }, txt(t('cfgUnavailable'))))
  }
  const read = readSettings(props.value)
  const open = props.advancedOpen === true
  const advanced = SETTINGS_GROUPS.filter((group) => group.advanced).flatMap((group) => group.fields)
  const basic = SETTINGS_GROUPS.filter((group) => !group.advanced)
  const shown = SETTINGS_GROUPS.filter((group) => !group.advanced || open)
  return h('div', { class: CLASS.root, 'data-advanced': open ? 'open' : 'closed' },
    props.writable === true ? null : h('p', { class: CLASS.sub, 'data-readonly': 'true' }, txt(t('settingsReadOnly'))),
    read.bad.length > 0
      ? h('p', { class: CLASS.state, 'data-tone': 'warn', 'data-bad-count': String(read.bad.length) }, txt(t('settingsBadValues', { n: read.bad.length })))
      : null,
    ...shown.map((group) => GroupBlock(group, read, props)),
    h('button', {
      class: CLASS.chip,
      type: 'button',
      'data-action': 'advanced',
      'aria-pressed': open ? 'true' : 'false',
      onClick: () => props.onToggleAdvanced?.(!open),
    }, txt(t(open ? 'settingsAdvancedHide' : 'settingsAdvancedShow', { n: advanced.length }))),
    // The basic block count is rendered for the caller's progress badge; it also
    // keeps `basic` referenced so the fold logic cannot silently drop a group.
    h('span', { class: CLASS.sub, 'data-count': String(basic.reduce((n, group) => n + group.fields.length, 0)) },
      txt(t('settingsBasicCount', { n: basic.reduce((n, group) => n + group.fields.length, 0) }))),
  )
}
