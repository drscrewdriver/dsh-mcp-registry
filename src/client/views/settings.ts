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
import { CLASS, type StyleDocumentLike } from '../theme.ts'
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

/* ── family-settings card skin ───────────────────────────────────────────── */

/**
 * The `dsh-family.tab` and `plugins.bundle.config` cards mount OUTSIDE the main
 * panel, so `attachTheme()` (called only from `createPanel`) never styles them.
 * Rendering the panel's `Settings()` there produced bare `.mcr_*` nodes with no
 * rules — a flat list that looked nothing like the other family plugins. This
 * skin is deliberately self-contained: one injected stylesheet, a card/row/
 * switch vocabulary, and host alias tokens only. `Settings()` above stays the
 * panel's own view; both share `SETTINGS_GROUPS`, `readSettings` and `coerce`.
 */
export const SCARD = {
  root: 'mcr_scard',
  open: 'mcr_scard_open',
  header: 'mcr_scard_header',
  headText: 'mcr_scard_headtext',
  name: 'mcr_scard_name',
  desc: 'mcr_scard_desc',
  chevron: 'mcr_scard_chevron',
  chevronOpen: 'mcr_scard_chevron_open',
  body: 'mcr_scard_body',
  group: 'mcr_scard_group',
  groupTitle: 'mcr_scard_grouptitle',
  row: 'mcr_scard_row',
  rowText: 'mcr_scard_rowtext',
  rowTextWide: 'mcr_scard_rowtext_wide',
  title: 'mcr_scard_title',
  switch: 'mcr_scard_switch',
  track: 'mcr_scard_track',
  thumb: 'mcr_scard_thumb',
  control: 'mcr_scard_control',
  selectWrap: 'mcr_scard_selectwrap',
  selectChevron: 'mcr_scard_selectchevron',
  chip: 'mcr_scard_chip',
  hint: 'mcr_scard_hint',
  readonly: 'mcr_scard_readonly',
  warn: 'mcr_scard_warn',
  err: 'mcr_scard_err',
  star: 'mcr_scard_star',
} as const

/** Every colour is a host alias with a neutral fallback, so dark shells stay dark. */
export const SETTINGS_CARD_CSS = `
.mcr_scard{box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));background:var(--dsw-alias-bg-layer-3,rgba(127,127,127,.05));border-radius:var(--dsw-radius-lg,16px);transition:border-color .16s,background .16s}
.mcr_scard:hover{border-color:var(--dsw-alias-label-dimmed,var(--dsw-alias-label-tertiary,rgba(127,127,127,.8)))}
.mcr_scard_open{background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.08))}
.mcr_scard_header{appearance:none;width:100%;font:inherit;color:inherit;text-align:left;cursor:pointer;background:transparent;border:0;border-radius:var(--dsw-radius-lg,16px);display:flex;align-items:center;gap:12px;padding:14px 16px}
.mcr_scard_header:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,rgba(64,158,255,.9)));outline-offset:2px}
.mcr_scard_headtext{flex:1 1 0%;min-width:0;display:flex;flex-direction:column;gap:4px}
.mcr_scard_name{color:var(--dsw-alias-label-primary,inherit);font-size:15px;font-weight:600;line-height:1.4}
.mcr_scard_desc{color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));font-size:13px;line-height:1.5}
.mcr_scard_chevron{flex:none;color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));font-size:12px;transition:transform .16s}
.mcr_scard_chevron_open{transform:rotate(180deg)}
.mcr_scard_body{border-top:.5px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));margin:0 16px;padding:4px 0 12px}
.mcr_scard_group{display:flex;flex-direction:column;padding:8px 0 2px}
.mcr_scard_group+.mcr_scard_group{border-top:.5px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35))}
.mcr_scard_grouptitle{color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9));font-size:11px;font-weight:600;letter-spacing:.04em;padding:6px 0}
.mcr_scard_row{display:flex;align-items:center;gap:8px;padding:12px 0;border-bottom:.5px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35))}
.mcr_scard_row:last-child{border-bottom:0}
.mcr_scard_rowtext{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;padding-right:48px}
.mcr_scard_rowtext_wide{padding-right:0}
.mcr_scard_title{color:var(--dsw-alias-label-primary,inherit);font-size:13px;font-weight:500;line-height:1.5}
.mcr_scard_switch{position:relative;width:36px;height:20px;flex:none}
.mcr_scard_switch>input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:pointer}
.mcr_scard_switch>input:disabled{cursor:not-allowed}
.mcr_scard_track{position:absolute;inset:0;border-radius:999px;background:var(--dsw-alias-border-l3,rgba(127,127,127,.5));transition:background .16s}
.mcr_scard_switch>input:checked+.mcr_scard_track{background:var(--dsw-alias-brand-primary,var(--dsw-alias-button-primary-fill,rgba(64,158,255,.9)))}
.mcr_scard_thumb{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-bg-base,#fff));box-shadow:var(--dsw-alias-elevation-1,0 1px 2px rgba(15,23,42,.06));transition:transform .16s}
.mcr_scard_switch>input:checked~.mcr_scard_thumb{transform:translateX(16px)}
.mcr_scard_switch>input:focus-visible~.mcr_scard_track{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,rgba(64,158,255,.9)));outline-offset:2px}
.mcr_scard_control{box-sizing:border-box;appearance:none;min-width:0;width:100%;height:34px;padding:0 12px;margin-top:8px;font:inherit;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-primary,inherit);background:var(--dsw-alias-bg-layer-3,rgba(127,127,127,.06));border:.5px solid var(--dsw-alias-border-l4,rgba(127,127,127,.35));border-radius:var(--dsw-radius-md,12px);transition:border-color .16s,background .16s}
.mcr_scard_control:focus-visible{outline:none;border-color:var(--dsw-alias-state-business-primary,rgba(64,158,255,.9))}
.mcr_scard_control:disabled{color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));cursor:default;opacity:.6}
.mcr_scard_selectwrap{position:relative;display:block;margin-top:8px}
.mcr_scard_selectwrap>.mcr_scard_control{margin-top:0;padding-right:34px;cursor:pointer}
.mcr_scard_selectchevron{position:absolute;top:50%;right:10px;transform:translateY(-50%);color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));pointer-events:none}
.mcr_scard_chip{box-sizing:border-box;display:inline-flex;align-items:center;height:28px;padding:0 12px;margin-top:12px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.35));border-radius:var(--dsw-radius-pill,999px);background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06));color:var(--dsw-alias-label-secondary,rgba(127,127,127,.9));font:inherit;font-size:12px;cursor:pointer}
.mcr_scard_chip:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,rgba(64,158,255,.9)));outline-offset:2px}
.mcr_scard_hint{color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));font-size:12px;line-height:1.5;margin:6px 0 0}
.mcr_scard_readonly{color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.8));font-size:12px;margin:8px 0 0}
.mcr_scard_warn{color:var(--dsw-alias-state-warn-primary,rgba(230,162,60,.95));font-size:12px;margin:8px 0 0}
.mcr_scard_err{color:var(--dsw-alias-state-error-primary,rgba(245,108,108,.95));font-size:12px;margin:4px 0 0}
.mcr_scard_star{display:block}
@container (max-width:639px){.mcr_scard_header{padding:12px}.mcr_scard_body{margin:0 12px}.mcr_scard_rowtext{padding-right:0}}
@media (prefers-reduced-motion:reduce){.mcr_scard,.mcr_scard_track,.mcr_scard_thumb,.mcr_scard_chevron{transition-duration:0ms}}
`

const CARD_STYLE_ATTR = 'data-plugin-css'
const CARD_STYLE_VALUE = 'mcp-registry-settings-card'
let cardCssInjected = false

/**
 * Inject the card sheet once into the document that actually owns the card.
 * The card is mounted on a settings surface, where the panel's `attachTheme`
 * never runs — without this call the `.mcr_scard_*` classes style nothing.
 */
export function injectSettingsCardCss(doc?: StyleDocumentLike): () => void {
  if (cardCssInjected) return () => {}
  const host = doc ?? (globalThis as { document?: StyleDocumentLike }).document
  if (!host || typeof host.createElement !== 'function' || !host.head) return () => {}
  try {
    const anyHost = host as StyleDocumentLike & { querySelector?: (sel: string) => unknown }
    if (anyHost.querySelector?.('style[' + CARD_STYLE_ATTR + '="' + CARD_STYLE_VALUE + '"]')) {
      cardCssInjected = true
      return () => {}
    }
    const node = host.createElement('style') as { setAttribute?: (k: string, v: string) => void; textContent?: string }
    node.setAttribute?.(CARD_STYLE_ATTR, CARD_STYLE_VALUE)
    node.textContent = SETTINGS_CARD_CSS
    host.head.appendChild(node)
    cardCssInjected = true
  } catch {
    /* a headless render has no document to style */
  }
  return () => {}
}

export interface SettingsCardViewProps extends SettingsProps {
  /** Card header copy; defaults to the plugin's family-tab title. */
  title?: string
  subtitle?: string
  /** Whole-card disclosure state (independent of the advanced-fields fold). */
  cardOpen?: boolean
  onToggleCard?: (open: boolean) => void
}

function cardSwitch(field: SettingsField, value: FieldValue, writable: boolean, props: SettingsCardViewProps): VNode {
  const on = value === true
  return h('label', { class: SCARD.switch },
    h('input', {
      type: 'checkbox',
      'data-toggle': field.k,
      checked: on,
      disabled: !writable,
      onChange: (event: { target?: { checked?: unknown } }) => {
        if (writable) commit(field, event?.target?.checked === true, props)
      },
    }),
    h('span', { class: SCARD.track }),
    h('span', { class: SCARD.thumb }),
  )
}

function cardControl(field: SettingsField, value: FieldValue, writable: boolean, props: SettingsCardViewProps): VNode {
  if (field.kind === 'bool') return cardSwitch(field, value, writable, props)
  if (field.kind === 'sel') {
    const options = field.options ?? []
    return h('span', { class: SCARD.selectWrap },
      h('select', {
        class: SCARD.control,
        'data-select': field.k,
        disabled: !writable,
        onChange: (event: { target?: { value?: unknown } }) => { commit(field, event?.target?.value, props) },
      }, ...options.map((option) => h('option', {
        value: option,
        selected: value === option,
      }, txt(field.optionLabels?.[option] ? t(field.optionLabels[option]!) : option)))),
      h('span', { class: SCARD.selectChevron, 'aria-hidden': 'true' }, txt('▾')),
    )
  }
  const isList = field.kind === 'list'
  return h('input', {
    class: SCARD.control,
    type: isList ? 'text' : 'number',
    'data-number': isList ? undefined : field.k,
    'data-list': isList ? field.k : undefined,
    min: field.min === undefined ? undefined : String(field.min),
    max: field.max === undefined ? undefined : String(field.max),
    step: field.step === undefined ? undefined : String(field.step),
    value: isList ? (Array.isArray(value) ? value.join(', ') : '') : String(value),
    placeholder: isList ? t('settingsListHint') : undefined,
    disabled: !writable,
    onChange: (event: { target?: { value?: unknown } }) => { commit(field, event?.target?.value ?? '', props) },
  })
}

function cardRow(field: SettingsField, read: SettingsRead, props: SettingsCardViewProps): VNode {
  const writable = props.writable === true && props.scopeReady !== false
  const value = read.value[field.k] ?? field.def
  const status = props.status?.[field.k]
  const malformed = read.bad.includes(field.k)
  const failure = status && status.phase === 'failed' ? t('settingsSyncFailed', { msg: status.error ?? '' }) : null
  const wide = field.kind !== 'bool'
  return h('div', { class: SCARD.row, 'data-key': field.k, 'data-kind': field.kind },
    h('div', { class: wide ? SCARD.rowText + ' ' + SCARD.rowTextWide : SCARD.rowText },
      h('span', { class: SCARD.title }, txt(labelOf(field))),
      field.dk ? h('span', { class: SCARD.desc }, txt(t(field.dk))) : null,
      wide ? cardControl(field, value, writable, props) : null,
      malformed ? h('span', { class: SCARD.warn, 'data-malformed': 'true' }, txt(t('settingsBadValue', { v: String(value) }))) : null,
      failure ? h('span', { class: SCARD.err, 'data-sync': 'failed' }, txt(failure)) : null,
    ),
    wide ? null : cardSwitch(field, value, writable, props),
  )
}

/** The card shape used by `dsh-family.tab` and `plugins.bundle.config`. */
export function SettingsCardView(props: SettingsCardViewProps = {}): VNode {
  const open = props.cardOpen !== false
  const header = h('button', {
    class: SCARD.header,
    type: 'button',
    'aria-expanded': open ? 'true' : 'false',
    'data-action': 'card-toggle',
    onClick: () => props.onToggleCard?.(!open),
  },
    h('span', { class: SCARD.headText },
      h('span', { class: SCARD.name }, txt(props.title ?? t('famTitle'))),
      h('span', { class: SCARD.desc }, txt(props.subtitle ?? t('cardDesc'))),
    ),
    h('span', {
      class: open ? SCARD.chevron + ' ' + SCARD.chevronOpen : SCARD.chevron,
      'aria-hidden': 'true',
    }, txt('▾')),
  )
  if (props.scopeReady === false) {
    return h('div', { class: SCARD.root, 'data-card-open': 'false' }, header,
      h('div', { class: SCARD.body }, h('p', { class: SCARD.hint, 'data-cfg-unavailable': 'true' }, txt(t('cfgUnavailable')))))
  }
  const read = readSettings(props.value)
  const advancedOpen = props.advancedOpen === true
  const advanced = SETTINGS_GROUPS.filter((group) => group.advanced).flatMap((group) => group.fields)
  const basic = SETTINGS_GROUPS.filter((group) => !group.advanced).flatMap((group) => group.fields)
  const shown = SETTINGS_GROUPS.filter((group) => !group.advanced || advancedOpen)
  const body = h('div', { class: SCARD.body },
    props.writable === true ? null : h('p', { class: SCARD.readonly, 'data-readonly': 'true' }, txt(t('settingsReadOnly'))),
    read.bad.length > 0
      ? h('p', { class: SCARD.warn, 'data-tone': 'warn', 'data-bad-count': String(read.bad.length) }, txt(t('settingsBadValues', { n: read.bad.length })))
      : null,
    ...shown.map((group) => h('div', { class: SCARD.group, 'data-group': group.gk },
      h('span', { class: SCARD.groupTitle }, txt(t(group.gk))),
      ...group.fields.map((field) => cardRow(field, read, props)),
    )),
    h('button', {
      class: SCARD.chip,
      type: 'button',
      'data-action': 'advanced',
      'aria-pressed': advancedOpen ? 'true' : 'false',
      onClick: () => props.onToggleAdvanced?.(!advancedOpen),
    }, txt(t(advancedOpen ? 'settingsAdvancedHide' : 'settingsAdvancedShow', { n: advanced.length }))),
    h('span', { class: SCARD.hint, 'data-count': String(basic.length) }, txt(t('settingsBasicCount', { n: basic.length }))),
    h('span', { class: SCARD.star, 'data-star-slot': 'true' }),
  )
  return h('div', {
    class: open ? SCARD.root + ' ' + SCARD.open : SCARD.root,
    'data-card-open': open ? 'true' : 'false',
    'data-advanced': advancedOpen ? 'open' : 'closed',
  }, header, open ? body : null)
}
