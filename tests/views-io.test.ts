import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CONFLICT,
  Io,
  planImport,
  recordFingerprint,
  rowFingerprint,
  validateImport,
  type IoRow,
  type ImportPlan,
} from '../src/client/views/io.ts'
import { setLang } from '../src/client/i18n.ts'
import type { VNode } from '../src/client/shell.ts'

beforeEach(() => {
  setLang('en')
})

function payload(servers: Record<string, unknown>): string {
  return JSON.stringify({ mcpServers: servers }, null, 2)
}

function walk(node: VNode, out: VNode[] = []): VNode[] {
  out.push(node)
  for (const child of node.children) {
    if (typeof child !== 'string' && child && typeof child === 'object') walk(child as VNode, out)
  }
  return out
}

function props(node: VNode): Record<string, unknown> {
  return node.props as Record<string, unknown>
}

/** Invoke one handler prop, ignoring a host that did not supply it. */
function call(node: VNode, key: string, ...args: unknown[]): void {
  const fn = props(node)[key]
  if (typeof fn === 'function') (fn as (...passed: unknown[]) => void)(...args)
}

function findAll(root: VNode, match: (node: VNode) => boolean): VNode[] {
  return walk(root).filter(match)
}
function byAction(root: VNode, action: string): VNode | undefined {
  return findAll(root, (node) => props(node)['data-action'] === action)[0]
}
function texts(root: VNode): string[] {
  const out: string[] = []
  for (const node of walk(root)) {
    if (node.tag === '#text') out.push(String(node.children[0]))
    else for (const child of node.children) if (typeof child === 'string') out.push(child)
  }
  return out
}

const STDIO = { command: 'npx', args: ['-y', 'alpha-server'] }

describe('validateImport', () => {
  it('turns a JSON syntax error into a value instead of a throw', () => {
    const out = validateImport('{nope', 1)
    expect(out.ok).toBe(false)
    expect(out.error?.code).toBe('invalid-json')
    expect(out.records).toHaveLength(0)
  })

  it('rejects a payload without mcpServers', () => {
    const out = validateImport('{"other": {}}', 1)
    expect(out.ok).toBe(false)
    expect(out.error?.code).toBe('missing-mcpServers')
  })

  it('rejects glued args loudly rather than dropping them', () => {
    const out = validateImport(payload({ broken: { command: 'npx', args: '-y server' } }), 1)
    expect(out.ok).toBe(false)
    expect(out.error?.message).toContain('broken')
  })

  it('accepts a well-formed payload and stamps the records', () => {
    const out = validateImport(payload({ nova: { command: 'npx', args: ['-y', 'nova'] } }), 1234)
    expect(out.ok).toBe(true)
    expect(out.error).toBeNull()
    expect(out.records.map((record) => record.id)).toEqual(['nova'])
    expect(out.records[0]!.createdAt).toBe(1234)
  })
})

describe('fingerprints', () => {
  it('identifies a stdio record by command plus args', () => {
    const out = validateImport(payload({ nova: STDIO }), 1)
    expect(recordFingerprint(out.records[0]!)).toBe('stdio:npx -y alpha-server')
  })

  it('identifies a remote record by url and a row by transport plus target', () => {
    const out = validateImport(payload({ web: { url: 'https://nova.example' } }), 1)
    expect(recordFingerprint(out.records[0]!)).toBe('http:https://nova.example')
    expect(rowFingerprint({ id: 'web', transport: 'streamable-http', target: 'https://nova.example' }))
      .toBe('streamable-http:https://nova.example')
  })
})

describe('planImport', () => {
  const rows: IoRow[] = [
    { id: 'alpha', transport: 'stdio', target: 'npx -y alpha-server' },
    { id: 'zeta', transport: 'stdio', target: 'node old.js' },
  ]
  const text = payload({
    alpha: STDIO,
    zeta: { command: 'npx', args: ['-y', 'zeta'] },
    nova: { url: 'https://nova.example' },
  })

  it('splits the payload into added, updated and skipped-with-conflict', () => {
    const plan = planImport(text, rows, 1)
    expect(plan.ok).toBe(true)
    expect(plan.counts).toEqual({ added: 1, updated: 1, skipped: 1 })
    const actions = Object.fromEntries(plan.items.map((item) => [item.id, item.action]))
    expect(actions).toEqual({ alpha: 'updated', zeta: 'skipped', nova: 'added' })
    const conflict = plan.items.find((item) => item.id === 'zeta')!
    expect(conflict.reason).toBe(CONFLICT)
  })

  it('keeps the conflicting row out of the apply list', () => {
    const plan = planImport(text, rows, 1)
    expect(plan.apply.map((record) => record.id).sort()).toEqual(['alpha', 'nova'])
  })

  it('treats a re-import of an identical row as idempotent update', () => {
    const plan = planImport(payload({ alpha: STDIO }), rows, 1)
    expect(plan.counts).toEqual({ added: 0, updated: 1, skipped: 0 })
  })

  it('carries the parse error and applies nothing when the payload is invalid', () => {
    const plan = planImport('{nope', rows, 1)
    expect(plan.ok).toBe(false)
    expect(plan.error?.code).toBe('invalid-json')
    expect(plan.apply).toHaveLength(0)
    expect(plan.items).toHaveLength(0)
    expect(plan.counts).toEqual({ added: 0, updated: 0, skipped: 0 })
  })

  it('adds every entry when nothing is registered yet', () => {
    const plan = planImport(text, [], 1)
    expect(plan.counts).toEqual({ added: 3, updated: 0, skipped: 0 })
  })
})

describe('Io view', () => {
  const badPlan: ImportPlan = { ok: false, error: { id: '*', code: 'invalid-json', message: 'input is not valid JSON: x' }, items: [], apply: [], counts: { added: 0, updated: 0, skipped: 0 } }

  it('says the input has not been validated yet and disables apply', () => {
    const node = Io({ importText: '{', onValidate: () => {} })
    expect(texts(node).join(' ')).toContain('Not validated yet')
    expect(props(byAction(node, 'apply-import')!).disabled).toBe(true)
  })

  it('routes typing and the validate button to the host', () => {
    const onImportText = vi.fn()
    const onValidate = vi.fn()
    const node = Io({ importText: '', onImportText, onValidate })
    call(byAction(node, 'import-input')!, 'onInput', { target: { value: '{"mcpServers":{}}' } })
    expect(onImportText).toHaveBeenCalledWith('{"mcpServers":{}}')
    call(byAction(node, 'validate-import')!, 'onClick')
    expect(onValidate).toHaveBeenCalledTimes(1)
  })

  it('renders the rejection and never enables apply when validation failed', () => {
    const onApply = vi.fn()
    const node = Io({ importText: '{', plan: badPlan, onApply })
    expect(props(byAction(node, 'apply-import')!).disabled).toBe(true)
    const errorRow = findAll(node, (entry) => props(entry)['data-import-error'] === 'invalid-json')[0]!
    expect(texts(errorRow).join(' ')).toContain('not valid JSON')
    expect(texts(node).join(' ')).toContain('whole input is rejected')
  })

  it('shows the three counts and the per-item actions of a good plan', () => {
    const plan = planImport(payload({ nova: novaServer(), beta: { command: 'npx', args: ['-y', 'beta'] } }), [], 1)
    const node = Io({ importText: 'x', plan })
    const counts = findAll(node, (entry) => typeof props(entry)['data-count'] === 'string')
    expect(counts.map((entry) => texts(entry).join(''))).toEqual(['added 2', 'updated 0', 'skipped 0'])
    const items = findAll(node, (entry) => typeof props(entry)['data-item'] === 'string')
    expect(items.map((entry) => props(entry)['data-item'])).toEqual(['nova', 'beta'])
  })

  it('marks a conflict row so the overwrite is visible as a skip', () => {
    const rows: IoRow[] = [{ id: 'zeta', transport: 'stdio', target: 'node old.js' }]
    const plan = planImport(payload({ zeta: { command: 'npx', args: ['-y', 'zeta'] } }), rows, 1)
    const node = Io({ plan })
    const conflictRow = findAll(node, (entry) => typeof props(entry)['data-item'] === 'string')[0]!
    expect(props(conflictRow)['data-action-kind']).toBe('skipped')
    expect(texts(conflictRow).join(' ')).toContain('same id, different target')
  })

  it('applies a good plan and reports what happened', () => {
    const onApply = vi.fn()
    const plan = planImport(payload({ nova: { command: 'npx', args: ['-y', 'nova'] } }), [], 1)
    const node = Io({ plan, onApply, applied: { added: 1, updated: 0, skipped: 0 } })
    call(byAction(node, 'apply-import')!, 'onClick')
    expect(onApply).toHaveBeenCalledTimes(1)
    expect(texts(node).join(' ')).toContain('Applied: added 1')
  })

  it('locks apply while an apply is already running', () => {
    const plan = planImport(payload({ nova: { command: 'npx', args: ['-y', 'nova'] } }), [], 1)
    const node = Io({ plan, onApply: () => {}, applying: true })
    expect(props(byAction(node, 'apply-import')!).disabled).toBe(true)
  })

  it('declares the redaction and copies the export text verbatim', () => {
    const onCopy = vi.fn()
    const exportText = '{"mcpServers":{"nova":{"command":"npx","env":{"TOKEN":"********"}}}}'
    const node = Io({ exportText, onCopy, copied: true })
    expect(texts(node).join(' ')).toContain('authToken is never exported')
    expect(props(byAction(node, 'export-output')!).value).toBe(exportText)
    call(byAction(node, 'copy-export')!, 'onClick')
    expect(onCopy).toHaveBeenCalledWith(exportText)
    expect(texts(node).join(' ')).toContain('Copied')
  })

  it('disables copy when there is nothing to export', () => {
    const node = Io({ exportText: '', onCopy: () => {} })
    expect(props(byAction(node, 'copy-export')!).disabled).toBe(true)
  })
})

function novaServer(): unknown {
  return { command: 'npx', args: ['-y', 'nova'] }
}
