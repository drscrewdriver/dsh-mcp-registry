/**
 * The first-run guide (0.3.68). Three steps, one memory key, never a nag.
 *
 * Four rules this module keeps:
 * 1. **The step is derived, never stored.** Which step is current comes from the
 *    live signals (connector count, cached tool count, probe count); the memory
 *    key only records that the guide was finished or skipped. A user who adds a
 *    connector later does not have to re-read a tour they already dismissed.
 * 2. **"Nothing here" and "no workspace" are different states.** An empty list
 *    on a host without a workspace is not an invitation to add a connector: the
 *    empty state says why it is empty (`emptyCause`).
 * 3. **Finishing writes the memory key exactly once.** `finishGuide` is
 *    idempotent through the memory handle it is given; a second click on either
 *    button is a no-op, and the return value says whether anything was written.
 * 4. **Skipping is as honest as finishing.** Both record the same key, so a
 *    skipped guide never comes back on the next mount.
 */
import { t } from './i18n.ts'
import { CLASS } from './theme.ts'
import { h, txt, type VNode } from './shell.ts'

export type GuideStep = 'connect' | 'discover' | 'diagnose'
export const GUIDE_STEPS: readonly GuideStep[] = ['connect', 'discover', 'diagnose']
/** The one settings-memory key: 'open' is never written, only done/skipped. */
export const GUIDE_MEMORY_KEY = 'guideProgress'

export type GuideStatus = 'open' | 'done' | 'skipped'

export interface GuideSignals {
  connectors: number
  tools: number
  probes: number
  /** False when the host line has no workspace to read a registry from. */
  workspace: boolean
}

export type EmptyCause = 'truly-empty' | 'no-workspace'

/** Why a list is empty. A missing workspace is not a missing connector. */
export function emptyCause(signals: GuideSignals): EmptyCause {
  return signals.workspace ? 'truly-empty' : 'no-workspace'
}

const DONE_AT: Readonly<Record<GuideStep, (s: GuideSignals) => boolean>> = {
  connect: (s) => s.connectors > 0,
  discover: (s) => s.tools > 0,
  diagnose: (s) => s.probes > 0,
}

export interface GuideStepView { id: GuideStep; labelKey: string; done: boolean; active: boolean }

/** First unfinished step wins; a finished later step never un-finishes earlier ones. */
export function nextStep(signals: GuideSignals): GuideStep | null {
  for (const step of GUIDE_STEPS) {
    if (!DONE_AT[step](signals)) return step
  }
  return null
}

export function guideSteps(signals: GuideSignals): GuideStepView[] {
  const current = nextStep(signals)
  return GUIDE_STEPS.map((id) => ({
    id,
    labelKey: 'guide_' + id,
    done: DONE_AT[id](signals),
    active: id === current,
  }))
}

export function normalizeGuideStatus(stored: unknown): GuideStatus {
  return stored === 'done' || stored === 'skipped' ? stored : 'open'
}

export interface GuideState {
  /** Whether the guide should be painted at all. */
  visible: boolean
  status: GuideStatus
  steps: GuideStepView[]
  /** The step to point at, or null when every step is done. */
  step: GuideStep | null
  empty: EmptyCause
}

export function guideState(signals: GuideSignals, stored: unknown): GuideState {
  const status = normalizeGuideStatus(stored)
  const steps = guideSteps(signals)
  const step = nextStep(signals)
  return {
    // A recorded decision closes the guide; so does an honest empty state on a
    // host without a workspace — there is nothing to walk a user through.
    visible: status === 'open' && step !== null && emptyCause(signals) === 'truly-empty',
    status,
    steps,
    step,
    empty: emptyCause(signals),
  }
}

export interface GuideMemory {
  read(): unknown
  write(value: GuideStatus, key: string): void
}

/**
 * Record the decision. Writes at most once: an already-recorded memory (or one
 * that throws on read) is left alone, so a double click cannot append twice.
 */
export function finishGuide(memory: GuideMemory | null, status: 'done' | 'skipped'): boolean {
  if (memory === null) return false
  const stored = readSafely(memory)
  if (!stored.ok) return false
  if (normalizeGuideStatus(stored.value) !== 'open') return false
  try {
    memory.write(status, GUIDE_MEMORY_KEY)
    return true
  } catch {
    return false
  }
}

/** A memory that throws on read is treated as unwritable, never as empty. */
function readSafely(memory: GuideMemory): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: memory.read() }
  } catch {
    return { ok: false }
  }
}

export interface GuideProps {
  signals: GuideSignals
  /** The stored memory value, read by the caller. */
  stored?: unknown
  onSkip?: () => void
  onDone?: () => void
  onStep?: (step: GuideStep) => void
}

/** The card: steps as a list, plus the two ways out (skip and finish). */
export function Guide(props: GuideProps): VNode {
  const state = guideState(props.signals, props.stored)
  if (!state.visible) {
    return h('div', { class: CLASS.empty, 'data-guide': 'hidden', 'data-empty': state.empty },
      h('p', { class: CLASS.stateMsg }, txt(t(state.empty === 'no-workspace' ? 'guideNoWorkspace' : 'guideFinished'))),
    )
  }
  return h('section', { class: CLASS.body, 'data-guide': 'open', role: 'region' },
    h('span', { class: CLASS.title }, txt(t('guideTitle'))),
    h('p', { class: CLASS.sub }, txt(t('guideHint'))),
    h('ol', { class: CLASS.list },
      ...state.steps.map((step) => h('li', {
        class: CLASS.row,
        'data-step': step.id,
        'data-done': step.done ? 'true' : 'false',
        'data-active': step.active ? 'true' : 'false',
        'aria-current': step.active ? 'step' : 'false',
        onClick: () => props.onStep?.(step.id),
      },
        h('span', { class: CLASS.badge }, txt(String(GUIDE_STEPS.indexOf(step.id) + 1))),
        h('span', { class: CLASS.body }, txt(t(step.labelKey))),
      )),
    ),
    h('div', { class: CLASS.actions },
      h('button', { class: CLASS.chip, type: 'button', 'data-action': 'guide-skip', onClick: () => props.onSkip?.() },
        txt(t('guideSkip'))),
      h('button', { class: CLASS.chip, type: 'button', 'data-action': 'guide-done', onClick: () => props.onDone?.() },
        txt(t('guideDone'))),
    ),
  )
}
