import { describe, expect, it, vi } from 'vitest'

import {
  GUIDE_MEMORY_KEY,
  GUIDE_STEPS,
  Guide,
  emptyCause,
  finishGuide,
  guideState,
  guideSteps,
  nextStep,
  normalizeGuideStatus,
  type GuideMemory,
  type GuideSignals,
} from '../src/client/guide.js'
import { t } from '../src/client/i18n.js'
import type { VNode } from '../src/client/shell.js'

const EMPTY: GuideSignals = { connectors: 0, tools: 0, probes: 0, workspace: true }

/** Depth-first text of a VNode tree (same idiom as the view suites). */
function textOf(node: VNode | string): string {
  if (typeof node === 'string') return node
  const props = node.props as Record<string, unknown>
  const children = (node.children as unknown[]).map((child) => textOf(child as VNode | string)).join(' ')
  return [String(props['class'] ?? ''), children].join(' ').trim()
}

function walk(node: VNode | string, visit: (n: VNode) => void): void {
  if (typeof node === 'string') return
  visit(node)
  for (const child of node.children as unknown[]) walk(child as VNode | string, visit)
}

function byAction(node: VNode, action: string): VNode | null {
  let found: VNode | null = null
  walk(node, (current) => {
    const props = current.props as Record<string, unknown>
    if (!found && props['data-action'] === action) found = current
  })
  return found
}

describe('first-run guide — three states', () => {
  it('is open on a first run and points at the connect step', () => {
    const state = guideState(EMPTY, undefined)
    expect(state.status).toBe('open')
    expect(state.visible).toBe(true)
    expect(state.step).toBe('connect')
    expect(state.steps.map((step) => step.done)).toEqual([false, false, false])
    expect(state.steps[0]?.active).toBe(true)
  })

  it('walks the steps from the live signals instead of a counter', () => {
    expect(nextStep({ ...EMPTY, connectors: 2 })).toBe('discover')
    expect(nextStep({ ...EMPTY, connectors: 2, tools: 5 })).toBe('diagnose')
    expect(nextStep({ ...EMPTY, connectors: 2, tools: 5, probes: 1 })).toBeNull()
    // A later signal never un-finishes an earlier step.
    const steps = guideSteps({ ...EMPTY, connectors: 1, tools: 0, probes: 3 })
    expect(steps.map((step) => step.done)).toEqual([true, false, true])
    expect(steps.filter((step) => step.active).map((step) => step.id)).toEqual(['discover'])
  })

  it('stays closed once done or skipped was recorded', () => {
    expect(normalizeGuideStatus(undefined)).toBe('open')
    expect(normalizeGuideStatus('nonsense')).toBe('open')
    for (const stored of ['done', 'skipped'] as const) {
      const state = guideState(EMPTY, stored)
      expect(state.status).toBe(stored)
      expect(state.visible).toBe(false)
    }
    // Every step already done = nothing left to walk through.
    expect(guideState({ ...EMPTY, connectors: 1, tools: 1, probes: 1 }, undefined).visible).toBe(false)
  })
})

describe('first-run guide — empty states stay distinct', () => {
  it('separates a truly empty registry from a host without a workspace', () => {
    expect(emptyCause(EMPTY)).toBe('truly-empty')
    expect(emptyCause({ ...EMPTY, workspace: false })).toBe('no-workspace')
    const noWorkspace = guideState({ ...EMPTY, workspace: false }, undefined)
    expect(noWorkspace.visible).toBe(false)
    expect(noWorkspace.empty).toBe('no-workspace')
    const card = Guide({ signals: { ...EMPTY, workspace: false } })
    expect(textOf(card)).toContain(t('guideNoWorkspace'))
  })
})

describe('first-run guide — the memory key is written once', () => {
  it('writes the decision exactly once, whatever the button', () => {
    let stored: unknown = undefined
    const writes: Array<{ value: string; key: string }> = []
    const memory: GuideMemory = {
      read: () => stored,
      write: (value, key) => { writes.push({ value, key }); stored = value },
    }
    expect(finishGuide(memory, 'done')).toBe(true)
    expect(writes).toEqual([{ value: 'done', key: GUIDE_MEMORY_KEY }])
    // A second click on either button must not append a second record.
    expect(finishGuide(memory, 'done')).toBe(false)
    expect(finishGuide(memory, 'skipped')).toBe(false)
    expect(writes).toHaveLength(1)
  })

  it('never writes when the memory is missing or refuses to read', () => {
    expect(finishGuide(null, 'skipped')).toBe(false)
    const write = vi.fn()
    expect(finishGuide({ read: () => { throw new Error('nope') }, write }, 'done')).toBe(false)
    expect(write).not.toHaveBeenCalled()
    expect(finishGuide({ read: () => undefined, write: () => { throw new Error('disk') } }, 'done')).toBe(false)
  })
})

describe('first-run guide — rendering', () => {
  it('paints the three steps with the active one marked and both exits wired', () => {
    const skipped = vi.fn()
    const done = vi.fn()
    const step = vi.fn()
    const card = Guide({ signals: { ...EMPTY, connectors: 1 }, onSkip: skipped, onDone: done, onStep: step })
    const text = textOf(card)
    for (const id of GUIDE_STEPS) expect(text).toContain(t('guide_' + id))
    const rows: VNode[] = []
    walk(card, (current) => { if ((current.props as Record<string, unknown>)['data-step'] !== undefined) rows.push(current) })
    expect(rows).toHaveLength(3)
    expect(rows.map((row) => (row.props as Record<string, unknown>)['data-active'])).toEqual(['false', 'true', 'false'])
    const skip = byAction(card, 'guide-skip')!
    const finish = byAction(card, 'guide-done')!
    ;(skip.props as Record<string, (() => void) | undefined>).onClick?.()
    ;(finish.props as Record<string, (() => void) | undefined>).onClick?.()
    ;(rows[0]!.props as Record<string, (() => void) | undefined>).onClick?.()
    expect(skipped).toHaveBeenCalledTimes(1)
    expect(done).toHaveBeenCalledTimes(1)
    expect(step).toHaveBeenCalledWith('connect')
  })
})
