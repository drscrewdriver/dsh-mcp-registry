import { beforeEach, describe, expect, it } from 'vitest'
import {
  PERMISSION_MODES,
  Policy,
  accessLabel,
  connectorOfDraft,
  draftOf,
  effectiveAccess,
  grantsOf,
  guardCommit,
  isPlaintextRoute,
  modeOf,
  patchOf,
  policyLayers,
  policyOf,
  previewOf,
  rowLabel,
  scopeLabel,
  traceAccess,
  withGrant,
  withMode,
  withTrust,
  type PermitConnector,
} from '../src/client/views/policy.ts'
import { resolveToolAccess, type AccessPolicy, type LiveEvidence } from '../src/authz.ts'
import { setLang, t } from '../src/client/i18n.ts'
import type { VNode } from '../src/client/shell.ts'
import type { StatusSnapshot } from '../src/client/store.ts'

beforeEach(() => {
  setLang('en')
})

function conn(overrides: Partial<PermitConnector> = {}): PermitConnector {
  return { id: 'a', name: 'Files', ...overrides }
}

function snap(overrides: Partial<StatusSnapshot<PermitConnector>> = {}): StatusSnapshot<PermitConnector> {
  return { rows: [], damaged: null, error: null, staleAt: null, loading: false, revision: 0, ...overrides }
}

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
    if (typeof n === 'string') { parts.push(n); return }
    if (n.tag === '#text') { parts.push(String(n.children[0] ?? '')); return }
    for (const child of n.children) visit(child as VNode | string)
  }
  visit(node)
  return parts.join(' ')
}

function props(node: VNode): Record<string, unknown> {
  return node.props as Record<string, unknown>
}

function byAttr(node: VNode, attr: string, value?: unknown): VNode[] {
  return walk(node).filter((n) => value === undefined ? props(n)[attr] !== undefined : props(n)[attr] === value)
}

describe('policy view — normalisation', () => {
  it('an unrecognised mode falls back to review-all, never to a grant', () => {
    for (const mode of PERMISSION_MODES) expect(modeOf(mode)).toBe(mode)
    expect(modeOf(undefined)).toBe('review-all')
    expect(modeOf('allow-everything')).toBe('review-all')
    expect(modeOf(42)).toBe('review-all')
  })

  it('drops malformed grants instead of coercing them into a permission', () => {
    const grants = grantsOf(conn({ toolPermissions: { read: 'allow', write: 'review', nope: 'deny', blank: '', ' ': 'allow' } }))
    expect(grants).toEqual({ read: 'allow', write: 'review' })
    expect(grantsOf(conn({ toolPermissions: null }))).toEqual({})
  })

  it('reads the three layers into one view', () => {
    const view = policyOf(conn({ permissionMode: 'allowlist', trustReadOnlyHint: true, toolPermissions: { read: 'allow' } }))
    expect(view).toEqual({ mode: 'allowlist', trustReadOnly: true, grants: { read: 'allow' } })
    expect(policyOf(conn()).mode).toBe('review-all')
  })
})

describe('policy view — verdict parity with the host seam', () => {
  const MODES = ['review-all', 'allowlist', 'allow-all', 'weird'] as const
  const GRANTS = [undefined, 'allow', 'review', 'deny'] as const
  const EVIDENCE: Array<LiveEvidence | undefined> = [
    undefined,
    { listed: false },
    { listed: true },
    { listed: true, annotations: {} },
    { listed: true, annotations: { readOnlyHint: true } },
    { listed: true, annotations: { destructiveHint: true } },
    { listed: true, annotations: { readOnlyHint: true, destructiveHint: true } },
    { listed: true, annotations: { readOnlyHint: 'true' } },
  ]

  it('agrees with resolveToolAccess over the whole mode x grant x evidence matrix', () => {
    let checked = 0
    for (const mode of MODES) {
      for (const grant of GRANTS) {
        for (const trust of [false, true]) {
          for (const evidence of EVIDENCE) {
            const connector = conn({
              permissionMode: mode,
              toolPermissions: grant === undefined ? {} : { read: grant },
              trustReadOnlyHint: trust,
            })
            const policy: AccessPolicy = {
              permissionMode: mode,
              toolPermission: grant,
              trustReadOnlyHint: trust,
            }
            const host = resolveToolAccess(policy, evidence)
            expect(effectiveAccess(connector, 'read', evidence as never)).toBe(host)
            expect(traceAccess(connector, 'read', evidence as never).verdict).toBe(host)
            checked += 1
          }
        }
      }
    }
    expect(checked).toBe(MODES.length * GRANTS.length * 2 * EVIDENCE.length)
  })

  it('names the layer that decided, in the order the host enforces', () => {
    expect(traceAccess(conn({ permissionMode: 'allowlist', toolPermissions: { read: 'allow' } }), 'read')).toEqual({ scope: 'tool', verdict: 'allow' })
    expect(traceAccess(conn({ permissionMode: 'allowlist' }), 'read')).toEqual({ scope: 'default', verdict: 'review' })
    expect(traceAccess(conn({ permissionMode: 'review-all', toolPermissions: { read: 'allow' } }), 'read')).toEqual({ scope: 'server', verdict: 'review' })
    expect(traceAccess(conn({ permissionMode: 'allow-all' }), 'read')).toEqual({ scope: 'server', verdict: 'allow' })
    expect(traceAccess(conn({ permissionMode: 'allow-all', toolPermissions: { read: 'review' } }), 'read')).toEqual({ scope: 'tool', verdict: 'review' })
    const destructive = { listed: true, annotations: { destructiveHint: true } }
    expect(traceAccess(conn({ permissionMode: 'allow-all' }), 'read', destructive)).toEqual({ scope: 'tool', verdict: 'review' })
    const readOnly = { listed: true, annotations: { readOnlyHint: true } }
    expect(traceAccess(conn({ permissionMode: 'allowlist', trustReadOnlyHint: true }), 'read', readOnly)).toEqual({ scope: 'server', verdict: 'allow' })
    expect(traceAccess(conn({ permissionMode: 'allowlist', trustReadOnlyHint: true }), 'read', { listed: false, annotations: { readOnlyHint: true } })).toEqual({ scope: 'default', verdict: 'review' })
  })

  it('marks exactly one layer active and keeps the documented order', () => {
    const rows = policyLayers(conn({ permissionMode: 'allowlist' }), 'read')
    expect(rows.map((r) => r.scope)).toEqual(['tool', 'server', 'connection', 'default'])
    expect(rows.filter((r) => r.active)).toHaveLength(1)
    expect(rows.find((r) => r.active)?.scope).toBe('default')
  })
})

describe('policy view — connection layer', () => {
  it('flags a plaintext remote route and leaves TLS or stdio alone', () => {
    expect(isPlaintextRoute(conn({ transport: 'streamable-http', url: 'http://mcp.example.test/mcp' }))).toBe(true)
    // loopback plain http is a local dev convenience, not a plaintext route
    expect(isPlaintextRoute(conn({ transport: 'streamable-http', url: 'http://127.0.0.1:4318/mcp' }))).toBe(false)
    expect(isPlaintextRoute(conn({ transport: 'streamable-http', url: 'https://example.test/mcp' }))).toBe(false)
    expect(isPlaintextRoute(conn({ transport: 'stdio', url: '' }))).toBe(false)
    expect(isPlaintextRoute(conn({ transport: 'streamable-http', url: 'not a url' }))).toBe(false)
  })
})

describe('policy view — drafts, preview, commit', () => {
  const BASE = conn({ permissionMode: 'allowlist', toolPermissions: { read: 'allow' }, updatedAt: 7 })

  it('edits never mutate the draft they were given', () => {
    const draft = draftOf(BASE)
    const edited = withGrant(withTrust(withMode(draft, 'allow-all'), true), 'write', 'review')
    expect(draft).toEqual({ mode: 'allowlist', trustReadOnly: false, grants: { read: 'allow' } })
    expect(edited).toEqual({ mode: 'allow-all', trustReadOnly: true, grants: { read: 'allow', write: 'review' } })
    expect(withGrant(draft, 'read', 'unset').grants).toEqual({})
  })

  it('previews only the tools whose verdict would move', () => {
    const draft = withMode(draftOf(BASE), 'allow-all')
    const preview = previewOf(BASE, draft, ['read', 'write'])
    expect(preview).toEqual([{ tool: 'write', before: 'review', after: 'allow', changed: true }])
    expect(previewOf(BASE, draftOf(BASE), ['read', 'write'])).toEqual([])
  })

  it('builds the exact patch the route accepts, and null when nothing changed', () => {
    expect(patchOf(BASE, draftOf(BASE))).toBeNull()
    expect(patchOf(BASE, withMode(draftOf(BASE), 'review-all'))).toEqual({ permissionMode: 'review-all' })
    expect(patchOf(BASE, withTrust(draftOf(BASE), true))).toEqual({ trustReadOnlyHint: true })
    expect(patchOf(BASE, withGrant(draftOf(BASE), 'read', 'unset'))).toEqual({ revoke: '*' })
    expect(patchOf(BASE, withGrant(draftOf(BASE), 'write', 'allow'))).toEqual({ toolPermissions: { read: 'allow', write: 'allow' } })
  })

  it('previews through a connector the draft would produce', () => {
    const next = connectorOfDraft(BASE, withMode(draftOf(BASE), 'allow-all'))
    expect(next.permissionMode).toBe('allow-all')
    expect(effectiveAccess(next, 'write')).toBe('allow')
    expect(BASE.permissionMode).toBe('allowlist')
  })

  it('refuses a commit planned against an older stamp', () => {
    expect(guardCommit(BASE, 7)).toEqual({ ok: true })
    expect(guardCommit(BASE, 6)).toEqual({ ok: false, reason: 'stale' })
    expect(guardCommit(conn(), 7)).toEqual({ ok: false, reason: 'stale' })
    expect(guardCommit(BASE, undefined)).toEqual({ ok: false, reason: 'stale' })
  })
})

describe('policy view — rendering', () => {
  const ROWS = [
    conn({ id: 'a', name: 'Files', permissionMode: 'allowlist', toolPermissions: { read: 'allow' }, updatedAt: 7 }),
    conn({ id: 'b', name: 'Remote', transport: 'streamable-http', url: 'http://mcp.example.test/mcp' }),
  ]

  it('lists the connectors with their mode and a plaintext warning', () => {
    const node = Policy({ snapshot: snap({ rows: ROWS }) })
    const rows = byAttr(node, 'data-id')
    expect(rows.map((r) => props(r)['data-id'])).toEqual(['a', 'b'])
    expect(text(node)).toContain('allowlist')
    expect(text(node)).toContain(t('policyPlaintext'))
  })

  it('an empty registry explains itself', () => {
    const node = Policy({ snapshot: snap() })
    expect(text(node)).toContain(t('policyEmpty'))
  })

  it('selecting a row reports the id', () => {
    const picked: string[] = []
    const node = Policy({ snapshot: snap({ rows: ROWS }), onSelect: (id) => picked.push(id) })
    const first = byAttr(node, 'data-id')[0]!
    ;(props(first).onClick as () => void)()
    expect(picked).toEqual(['a'])
  })

  it('the editor renders the order hint, the mode chips and the tool grants', () => {
    const node = Policy({ snapshot: snap({ rows: ROWS }), selected: 'a', tools: ['read', 'write'], draft: draftOf(ROWS[0]!) })
    expect(text(node)).toContain(t('policyOrderHint'))
    const chips = byAttr(node, 'data-mode')
    expect(chips.map((c) => props(c)['data-mode'])).toEqual([...PERMISSION_MODES])
    const active = chips.filter((c) => props(c)['aria-pressed'] === 'true').map((c) => props(c)['data-mode'])
    expect(active).toEqual(['allowlist'])
    expect(byAttr(node, 'data-tool').map((n) => props(n)['data-tool'])).toEqual(['read', 'write'])
  })

  it('editing reports mode, trust and grant changes', () => {
    const events: string[] = []
    const node = Policy({
      snapshot: snap({ rows: ROWS }),
      selected: 'a',
      tools: ['read'],
      draft: draftOf(ROWS[0]!),
      onMode: (mode) => events.push(`mode:${mode}`),
      onTrust: (value) => events.push(`trust:${value}`),
      onGrant: (tool, grant) => events.push(`grant:${tool}:${grant}`),
    })
    const chips = byAttr(node, 'data-mode')
    ;(props(chips[2]!).onClick as () => void)()
    const trust = byAttr(node, 'data-trust')[0]!
    ;(props(trust).onClick as () => void)()
    const grants = byAttr(node, 'data-grant-action')
    ;(props(grants[1]!).onClick as () => void)()
    expect(events).toEqual(['mode:allow-all', 'trust:true', 'grant:read:review'])
  })

  it('a draft with changes shows the preview and submits; an unchanged one does not', () => {
    const submitted: string[] = []
    const changed = Policy({
      snapshot: snap({ rows: ROWS }),
      selected: 'a',
      tools: ['read', 'write'],
      draft: withMode(draftOf(ROWS[0]!), 'allow-all'),
      onSubmit: () => submitted.push('submit'),
    })
    expect(byAttr(changed, 'data-preview-tool').map((n) => props(n)['data-preview-tool'])).toEqual(['write'])
    expect(text(changed)).toContain(t('policyPreviewTitle', { n: 1 }))
    const submit = byAttr(changed, 'data-action', 'submit')[0]!
    expect(props(submit)['aria-disabled']).toBe('false')
    ;(props(submit).onClick as () => void)()
    expect(submitted).toEqual(['submit'])

    const unchanged = Policy({ snapshot: snap({ rows: ROWS }), selected: 'a', tools: ['read'], draft: draftOf(ROWS[0]!) })
    expect(text(unchanged)).toContain(t('policyNoChange'))
    expect(props(byAttr(unchanged, 'data-action', 'submit')[0]!)['aria-disabled']).toBe('true')
  })

  it('a stale conflict shows the reason and keeps the discard path', () => {
    const discarded: string[] = []
    const node = Policy({
      snapshot: snap({ rows: ROWS }),
      selected: 'a',
      tools: ['read'],
      draft: withMode(draftOf(ROWS[0]!), 'allow-all'),
      conflict: t('policyConflict'),
      onDiscard: () => discarded.push('discard'),
    })
    expect(byAttr(node, 'data-conflict')).toHaveLength(1)
    expect(text(node)).toContain(t('policyConflict'))
    ;(props(byAttr(node, 'data-action', 'discard')[0]!).onClick as () => void)()
    expect(discarded).toEqual(['discard'])
  })

  it('labels stay readable in both languages', () => {
    expect(accessLabel('allow')).toBe(t('policyAllow'))
    expect(accessLabel('review')).toBe(t('policyReview'))
    expect(scopeLabel('tool')).toBe(t('policyScopeTool'))
    expect(rowLabel(conn())).toBe('Files')
    expect(rowLabel(conn({ name: undefined }))).toBe('a')
  })
})
