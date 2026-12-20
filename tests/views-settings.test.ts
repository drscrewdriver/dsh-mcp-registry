import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULTS,
  SETTINGS_GROUPS,
  Settings,
  SCARD,
  SETTINGS_CARD_CSS,
  SettingsCardView,
  coerce,
  diffOf,
  fieldOf,
  injectSettingsCardCss,
  parseList,
  readSettings,
  settingFields,
  type FieldValue,
  type SettingsField,
} from '../src/client/views/settings.ts'
import { setLang } from '../src/client/i18n.ts'
import type { VNode } from '../src/client/shell.ts'

const here = fileURLToPath(new URL('.', import.meta.url))
const configSrc = readFileSync(here + '../src/config.ts', 'utf8')
const indexSrc = readFileSync(here + '../src/index.ts', 'utf8')

beforeEach(() => {
  setLang('en')
})

function walk(node: VNode, out: VNode[] = []): VNode[] {
  out.push(node)
  for (const child of node.children) {
    if (typeof child !== 'string' && child && typeof child === 'object') walk(child as VNode, out)
  }
  return out
}

function text(node: VNode): string {
  const parts: string[] = []
  const visit = (n: VNode | string): void => {
    if (typeof n === 'string') {
      parts.push(n)
      return
    }
    if (n.tag === '#text') {
      parts.push(String(n.children[0] ?? ''))
      return
    }
    for (const child of n.children) visit(child as VNode | string)
  }
  visit(node)
  return parts.join(' ')
}

function byAttr(node: VNode, name: string, value?: string): VNode[] {
  return walk(node).filter((n) => {
    const got = n.props?.[name]
    if (got === undefined) return false
    return value === undefined ? true : String(got) === value
  })
}

function field(key: string): SettingsField {
  const got = fieldOf(key)
  if (got === null) throw new Error('no such field: ' + key)
  return got
}

describe('settings — defaults mirror the host config', () => {
  it('declares every volatile config key exactly once', () => {
    const keys = settingFields().map((f) => f.k)
    expect(new Set(keys).size).toBe(keys.length)
    for (const key of keys) {
      // The schema is the contract: a field the schema does not declare would be
      // rejected by the host the moment the page wrote it.
      expect(configSrc).toContain('  ' + key + ': z')
      expect(configSrc).toMatch(new RegExp('  ' + key + ': z[\\s\\S]*?\\.volatile\\(\\)'))
    }
  })

  it('repeats the schema bounds and select options', () => {
    for (const f of settingFields()) {
      if (f.kind === 'num') {
        expect(f.min).toBeTypeOf('number')
        expect(f.max).toBeTypeOf('number')
        expect(configSrc).toContain('.min(' + String(f.min) + ')')
        expect(configSrc).toContain('.max(' + String(f.max) + ')')
        if (f.step !== undefined) expect(configSrc).toContain('.step(' + String(f.step) + ')')
      }
      if (f.kind === 'sel') {
        expect(f.options?.length).toBeGreaterThan(1)
        for (const option of f.options ?? []) expect(configSrc).toContain("'" + option + "'")
        for (const label of Object.values(f.optionLabels ?? {})) expect(label.length).toBeGreaterThan(0)
      }
    }
  })

  it('matches the fallbacks src/index.ts computes for an absent value', () => {
    // Numbers: the page must show the same fallback the host would clamp to.
    for (const f of settingFields().filter((x) => x.kind === 'num')) {
      // index.ts writes the literals with digit separators (30_000), so compare
      // the same text with separators and spaces removed.
      const flat = indexSrc.replace(/[\s_]/g, '')
      const expected = ('clampNumber(config.' + f.k + ',' + [f.min, f.max, f.def].map(String).join(',') + ')').replace(/[\s_]/g, '')
      expect(flat).toContain(expected)
    }
    // Booleans: '!= false' means the fallback is true; '=== true' means false.
    expect(DEFAULTS.enabled).toBe(true)
    expect(indexSrc.replace(/[\s_]/g, '')).toContain('enabled:config.enabled!==false')
    expect(DEFAULTS.lazyNativeTools).toBe(false)
    expect(indexSrc.replace(/[\s_]/g, '')).toContain('lazyNativeTools:config.lazyNativeTools===true')
    expect(DEFAULTS.lazyEagerIndex).toBe(true)
    expect(indexSrc.replace(/[\s_]/g, '')).toContain('lazyEagerIndex:config.lazyEagerIndex!==false')
    // Lists: the host normalizes, so an absent list is the empty list.
    expect(DEFAULTS.lazyKeepAlways).toEqual([])
    expect(DEFAULTS.plainHttpAllowlist).toEqual([])
    expect(indexSrc.replace(/[\s_]/g, '')).toContain('lazyKeepAlways:normalizeKeepAlways(config.lazyKeepAlways)')
    expect(indexSrc.replace(/[\s_]/g, '')).toContain('plainHttpAllowlist:normalizeAllowlist(config.plainHttpAllowlist)')
    // The select falls back through the same normalizer the host applies.
    expect(indexSrc.replace(/[\s_]/g, '')).toContain('defaultPermissionMode:normalizePermissionMode(config.defaultPermissionMode)')
    expect(DEFAULTS.defaultPermissionMode).toBe('review-all')
  })
})

describe('settings — reading a stored config', () => {
  it('fills every field with its default when the config is empty or useless', () => {
    for (const raw of [undefined, null, 42, 'x', {}]) {
      const read = readSettings(raw)
      expect(read.value).toEqual({ ...DEFAULTS })
      expect(read.bad).toEqual([])
    }
  })

  it('keeps valid stored values, including an explicitly empty list', () => {
    const read = readSettings({ enabled: false, probeTimeoutMs: 500, plainHttpAllowlist: [], lazyKeepAlways: ['bash'] })
    expect(read.value.enabled).toBe(false)
    expect(read.value.probeTimeoutMs).toBe(500)
    expect(read.value.plainHttpAllowlist).toEqual([])
    expect(read.value.lazyKeepAlways).toEqual(['bash'])
    expect(read.bad).toEqual([])
  })

  it('reports a malformed stored value instead of pretending it is valid', () => {
    const read = readSettings({ probeTimeoutMs: 'soon', enabled: 'yes', defaultPermissionMode: 'everything' })
    expect(read.bad.sort()).toEqual(['defaultPermissionMode', 'enabled', 'probeTimeoutMs'])
    expect(read.value.probeTimeoutMs).toBe(3000)
    expect(read.value.enabled).toBe(true)
    expect(read.value.defaultPermissionMode).toBe('review-all')
  })

  it('refuses a stored grant list that names a forbidden host', () => {
    const read = readSettings({ plainHttpAllowlist: ['169.254.169.254'] })
    expect(read.bad).toEqual(['plainHttpAllowlist'])
    expect(read.value.plainHttpAllowlist).toEqual([])
  })
})

describe('settings — one edit is validated before it is written', () => {
  it('accepts only the shapes the schema accepts', () => {
    expect(coerce(field('enabled'), true)).toEqual({ ok: true, value: true })
    expect(coerce(field('enabled'), 'true').ok).toBe(false)
    expect(coerce(field('probeTimeoutMs'), 500)).toEqual({ ok: true, value: 500 })
    expect(coerce(field('probeTimeoutMs'), '500')).toEqual({ ok: true, value: 500 })
    expect(coerce(field('probeTimeoutMs'), '').ok).toBe(false)
    expect(coerce(field('probeTimeoutMs'), Number.NaN).ok).toBe(false)
    expect(coerce(field('defaultPermissionMode'), 'allowlist')).toEqual({ ok: true, value: 'allowlist' })
    expect(coerce(field('defaultPermissionMode'), 'allow-everything').ok).toBe(false)
  })

  it('refuses an out-of-range number instead of clamping it silently', () => {
    const tooSmall = coerce(field('probeTimeoutMs'), 10)
    const tooBig = coerce(field('probeTimeoutMs'), 60_000)
    expect(tooSmall).toEqual({ ok: false, error: 'out-of-range' })
    expect(tooBig).toEqual({ ok: false, error: 'out-of-range' })
    expect(coerce(field('probeTimeoutMs'), 200).ok).toBe(true)
    expect(coerce(field('probeTimeoutMs'), 30000).ok).toBe(true)
  })

  it('splits a typed list and judges every entry by the connector write rule', () => {
    expect(parseList(' a, b  c ,, a ')).toEqual(['a', 'b', 'c'])
    const ok = coerce(field('plainHttpAllowlist'), '192.168.1.0/24 *.lan nas.lan')
    expect(ok).toEqual({ ok: true, value: ['192.168.1.0/24', '*.lan', 'nas.lan'] })
    const bad = coerce(field('plainHttpAllowlist'), '0.0.0.0')
    expect(bad.ok).toBe(false)
    expect(coerce(field('lazyKeepAlways'), 'bash, read').ok).toBe(true)
  })
})

describe('settings — the write set', () => {
  it('carries only the keys that actually changed', () => {
    const stored = { enabled: true, probeTimeoutMs: 3000 }
    expect(diffOf(stored, { enabled: true, probeTimeoutMs: 500 })).toEqual({ probeTimeoutMs: 500 })
    expect(diffOf(stored, { enabled: true })).toEqual({})
    expect(diffOf(stored, { plainHttpAllowlist: [] })).toEqual({})
    expect(diffOf(stored, { plainHttpAllowlist: ['nas.lan'] })).toEqual({ plainHttpAllowlist: ['nas.lan'] })
  })
})

describe('settings — rendering', () => {
  it('shows the basic groups and folds the advanced ones by default', () => {
    const node = Settings({ value: {}, writable: true })
    expect(node.props['data-advanced']).toBe('closed')
    const keys = byAttr(node, 'data-key').map((n) => String(n.props['data-key']))
    expect(keys).toEqual(['enabled', 'defaultPermissionMode', 'probeTimeoutMs'])
    expect(text(node)).toContain('Advanced settings (5)')
  })

  it('opens the advanced groups on request and then shows all eight fields', () => {
    let asked: boolean | null = null
    const closed = Settings({ value: {}, writable: true, onToggleAdvanced: (open) => { asked = open } })
    const toggle = byAttr(closed, 'data-action', 'advanced')[0]!
    ;(toggle.props.onClick as () => void)()
    expect(asked).toBe(true)
    const open = Settings({ value: {}, writable: true, advancedOpen: true })
    const keys = byAttr(open, 'data-key').map((n) => String(n.props['data-key']))
    expect(keys).toHaveLength(8)
    expect(keys).toContain('plainHttpAllowlist')
    expect(text(open)).toContain('Hide advanced settings (5)')
  })

  it('writes a validated boolean back and refuses a malformed one', () => {
    const written: Array<[string, FieldValue]> = []
    const invalid: Array<[string, string]> = []
    const node = Settings({
      value: { enabled: true },
      writable: true,
      onSet: (key, value) => written.push([key, value]),
      onInvalid: (key, error) => invalid.push([key, error]),
    })
    const toggle = byAttr(node, 'data-toggle', 'enabled')[0]!
    ;(toggle.props.onClick as () => void)()
    expect(written).toEqual([['enabled', false]])
    const num = byAttr(node, 'data-number', 'probeTimeoutMs')[0]!
    const onChange = num.props.onChange as (e: { target: { value: string } }) => void
    onChange({ target: { value: '999999' } })
    expect(invalid).toEqual([['probeTimeoutMs', 'out-of-range']])
    expect(written).toHaveLength(1)
  })

  it('honours the stored select and its labels', () => {
    const written: Array<[string, FieldValue]> = []
    const node = Settings({ value: { defaultPermissionMode: 'allowlist' }, writable: true, onSet: (k, v) => written.push([k, v]) })
    const options = byAttr(node, 'data-option')
    expect(options.map((n) => String(n.props['data-option']))).toEqual(['review-all', 'allowlist', 'allow-all'])
    const pressed = options.filter((n) => n.props['aria-pressed'] === 'true')
    expect(pressed.map((n) => String(n.props['data-option']))).toEqual(['allowlist'])
    ;(options[2]!.props.onClick as () => void)()
    expect(written).toEqual([['defaultPermissionMode', 'allow-all']])
  })

  it('renders a stored-malformed field as the default with a warning', () => {
    const node = Settings({ value: { probeTimeoutMs: 'soon' }, writable: true })
    expect(text(node)).toContain('stored config values are invalid')
    const row = byAttr(node, 'data-malformed', 'true')
    expect(row).toHaveLength(1)
    const num = byAttr(node, 'data-number', 'probeTimeoutMs')[0]!
    expect(String(num.props.value)).toBe('3000')
  })

  it('shows a failed write and keeps the control usable', () => {
    const node = Settings({ value: {}, writable: true, status: { enabled: { phase: 'failed', error: 'E_NO_PERM' } } })
    const failed = byAttr(node, 'data-sync', 'failed')
    expect(failed).toHaveLength(1)
    expect(text(failed[0]!)).toContain('E_NO_PERM')
  })

  it('is honest about a read-only or not-yet-arrived scope', () => {
    const readOnly = Settings({ value: { enabled: true }, writable: false })
    expect(text(readOnly)).toContain('read-only')
    const toggle = byAttr(readOnly, 'data-toggle', 'enabled')[0]!
    expect(toggle.props['aria-disabled']).toBe('true')
    let called = false
    const guarded = Settings({ value: { enabled: true }, writable: false, onSet: () => { called = true } })
    ;(byAttr(guarded, 'data-toggle', 'enabled')[0]!.props.onClick as () => void)()
    expect(called).toBe(false)
    const late = Settings({ value: {}, scopeReady: false })
    // The copy comes from the shared cfgUnavailable key, not a private string.
    expect(text(late)).toContain('Config fields unreadable')
  })

  it('renders a grant list as the parsed entries', () => {
    const node = Settings({ value: { plainHttpAllowlist: ['nas.lan', '*.lan'] }, writable: true, advancedOpen: true })
    const input = byAttr(node, 'data-list', 'plainHttpAllowlist')[0]!
    expect(String(input.props.value)).toBe('nas.lan, *.lan')
  })
})

describe('settings — group metadata', () => {
  it('keeps the advanced groups folded-eligible and the basic ones always visible', () => {
    expect(SETTINGS_GROUPS.filter((g) => g.advanced).map((g) => g.gk)).toEqual(['gLazy', 'gNet'])
    expect(SETTINGS_GROUPS.filter((g) => !g.advanced).map((g) => g.gk)).toEqual(['gCore'])
  })
})

describe('settings — family card skin', () => {
  const indexSrc = readFileSync(here + '../src/client/index.ts', 'utf8')

  it('renders a card with a header, structured rows and a star slot', () => {
    const node = SettingsCardView({ value: {}, writable: true, title: 'MCP 注册表', subtitle: 'governed registry' })
    expect(node.props['class']).toContain(SCARD.root)
    expect(node.props['data-card-open']).toBe('true')
    const header = byAttr(node, 'data-action', 'card-toggle')[0]!
    expect(text(header)).toContain('MCP 注册表')
    expect(text(header)).toContain('governed registry')
    expect(header.props['aria-expanded']).toBe('true')
    // Bool fields are pill switches, not bare chips; the rest are labelled controls.
    expect(byAttr(node, 'data-toggle', 'enabled')[0]!.props['type']).toBe('checkbox')
    expect(byAttr(node, 'data-select', 'defaultPermissionMode')[0]!.tag).toBe('select')
    expect(byAttr(node, 'data-number', 'probeTimeoutMs')[0]!.props['type']).toBe('number')
    expect(byAttr(node, 'data-star-slot').length).toBe(1)
    expect(byAttr(node, 'data-group').map((n) => String(n.props['data-group']))).toEqual(['gCore'])
  })

  it('folds the advanced groups and honours the whole-card disclosure', () => {
    const closed = SettingsCardView({ value: {}, writable: true })
    expect(closed.props['data-advanced']).toBe('closed')
    expect(byAttr(closed, 'data-key', 'lazyNativeTools')).toHaveLength(0)
    const open = SettingsCardView({ value: {}, writable: true, advancedOpen: true })
    expect(byAttr(open, 'data-key')).toHaveLength(8)
    const collapsed = SettingsCardView({ value: {}, writable: true, cardOpen: false })
    expect(collapsed.props['data-card-open']).toBe('false')
    expect(byAttr(collapsed, 'data-key')).toHaveLength(0)
    let asked: boolean | null = null
    const wired = SettingsCardView({ value: {}, writable: true, cardOpen: false, onToggleCard: (open) => { asked = open } })
    ;(byAttr(wired, 'data-action', 'card-toggle')[0]!.props.onClick as () => void)()
    expect(asked).toBe(true)
  })

  it('keeps the honest unavailable notice instead of a fake form', () => {
    const node = SettingsCardView({ value: {}, scopeReady: false })
    expect(byAttr(node, 'data-cfg-unavailable', 'true')).toHaveLength(1)
    expect(text(node)).toContain('Config fields unreadable')
    expect(byAttr(node, 'data-key')).toHaveLength(0)
  })

  it('ships its own stylesheet with host aliases and no raw colour outside a fallback', () => {
    for (const name of Object.values(SCARD)) expect(SETTINGS_CARD_CSS).toContain('.' + name)
    expect(SETTINGS_CARD_CSS).toContain('--dsw-alias-border-l2')
    expect(SETTINGS_CARD_CSS).toContain('--dsw-alias-brand-primary')
    const withoutFallbacks = SETTINGS_CARD_CSS.replace(/var\((?:[^()]|\([^()]*\))*\)/g, '')
    expect(withoutFallbacks).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/)
  })

  it('is injected once into the card document, tagged for idempotency', () => {
    const nodes: Array<{ attrs: Record<string, string>; textContent?: string }> = []
    const doc = {
      head: { appendChild(node: { attrs: Record<string, string>; textContent?: string }): void { nodes.push(node) } },
      createElement(): { attrs: Record<string, string>; textContent?: string; setAttribute(k: string, v: string): void } {
        return { attrs: {}, setAttribute(k, v): void { this.attrs[k] = v } }
      },
      querySelector(): unknown { return nodes.length > 0 ? {} : undefined },
    }
    injectSettingsCardCss(doc as never)
    injectSettingsCardCss(doc as never)
    expect(nodes).toHaveLength(1)
    expect(nodes[0]!.attrs['data-plugin-css']).toBe('mcp-registry-settings-card')
    expect(nodes[0]!.textContent).toBe(SETTINGS_CARD_CSS)
  })

  it('wires the card view, its stylesheet and the family star row from the client entry', () => {
    expect(indexSrc).toContain('SettingsCardView(')
    expect(indexSrc).toContain('injectSettingsCardCss(documentLike)')
    expect(indexSrc).toContain('mountStarRow(documentLike)')
    expect(indexSrc).not.toContain('render(Settings(')
  })
})
