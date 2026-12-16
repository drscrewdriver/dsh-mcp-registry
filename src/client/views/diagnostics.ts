/**
 * dsh-mcp-registry — diagnostics view (0.3.62 slice).
 *
 * One row per connector: the three stages of an initialize handshake, the
 * stable failure code, the next action, how long ago it last worked, and a
 * re-probe button. The host computed the verdict (0.3.61 `describeProbe`);
 * this view only displays it, which is why everything it reads stays
 * `unknown` through a type check instead of a cast.
 *
 * Fail-closed in the display layer too:
 *
 * 1. Only an explicit `phase: 'ready'` paints green. A missing detail, a
 *    malformed phase, or a `ready` that still carries a failure code all read
 *    `unknown` — a registry that guesses "probably fine" is worse than one
 *    that admits it does not know.
 * 2. The stage timeline never shows a completed handshake for a connector
 *    that has not been probed; the unprobed row's probe stage is `pending`.
 * 3. Ages are formatted from the caller's `now`, so nothing here reads a
 *    clock the test cannot control.
 */
import { t } from '../i18n.ts'
import { CLASS, type StatusTone } from '../theme.ts'
import { EmptyState, ErrorState, LoadingState, h, txt, type VNode } from '../shell.ts'
import type { Row, StatusSnapshot } from '../store.ts'

export type ProbePhase = 'ready' | 'down' | 'unknown'
export type PhaseFilter = 'all' | ProbePhase

/** The probe detail the host's probe route returns; this view only displays it. */
export interface ProbeDetailLike {
  phase?: unknown
  code?: unknown
  suggestion?: unknown
  lastSuccessAt?: unknown
  checkedAt?: unknown
}

export interface DiagnosticsRow extends Row {
  name?: string
  probe?: ProbeDetailLike | null
}

export type StageKey = 'probe' | 'handshake' | 'ready'
export type StageState = 'done' | 'failed' | 'pending' | 'unknown'
export interface StageStep { key: StageKey; state: StageState }

export const STAGE_KEYS: readonly StageKey[] = ['probe', 'handshake', 'ready']
export const PHASE_FILTERS: readonly PhaseFilter[] = ['all', 'down', 'unknown', 'ready']
/** The code the host uses for a connector that has never been probed. */
export const UNPROBED_CODE = 'E_UNPROBED'

function finiteTime(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

/** The detail object, or null when the row carries none. */
export function probeDetail(row: DiagnosticsRow): ProbeDetailLike | null {
  const probe = row.probe
  return probe !== null && typeof probe === 'object' ? probe : null
}

/** Display label, falling back to the id so a row is never nameless. */
export function rowLabel(row: DiagnosticsRow): string {
  return row.name && row.name.length > 0 ? row.name : row.id
}

/** Fail-closed phase: anything this build cannot read as ready or down is unknown. */
export function phaseOf(row: DiagnosticsRow): ProbePhase {
  const detail = probeDetail(row)
  if (detail === null) return 'unknown'
  if (detail.phase === 'ready') {
    const code = detail.code
    return typeof code === 'string' && code !== '' ? 'unknown' : 'ready'
  }
  return detail.phase === 'down' ? 'down' : 'unknown'
}

export function phaseTone(phase: ProbePhase): StatusTone {
  return phase === 'ready' ? 'ok' : phase === 'down' ? 'err' : 'warn'
}

export function phaseLabel(phase: ProbePhase): string {
  return t(phase === 'ready' ? 'diagPhaseReady' : phase === 'down' ? 'diagPhaseDown' : 'diagPhaseUnknown')
}

export function stageLabel(key: StageKey): string {
  return t(key === 'probe' ? 'diagStageProbe' : key === 'handshake' ? 'diagStageHandshake' : 'diagStageReady')
}

export function stageStateLabel(state: StageState): string {
  const key = state === 'done'
    ? 'diagStageDone'
    : state === 'failed'
      ? 'diagStageFailed'
      : state === 'pending'
        ? 'diagStagePending'
        : 'diagStageUnknown'
  return t(key)
}

/** A failed stage is an error, never a warning: it is a verdict, not a doubt. */
export function stageTone(state: StageState): StatusTone {
  if (state === 'done') return 'ok'
  if (state === 'failed') return 'err'
  if (state === 'pending') return 'idle'
  return 'warn'
}

/**
 * The three-step timeline. A handshake verdict (ready or down) proves the
 * probe ran; without one, an unprobed connector stays `pending` and any other
 * unknown stays `unknown` — never `done`.
 */
export function stageStates(row: DiagnosticsRow): StageStep[] {
  const detail = probeDetail(row)
  const phase = phaseOf(row)
  const probeState: StageState = phase === 'ready' || phase === 'down'
    ? 'done'
    : detail === null || detail.code === UNPROBED_CODE
      ? 'pending'
      : 'unknown'
  const handshake: StageState = phase === 'ready' ? 'done' : phase === 'down' ? 'failed' : 'unknown'
  const ready: StageState = phase === 'ready' ? 'done' : phase === 'down' ? 'pending' : 'unknown'
  return [
    { key: 'probe', state: probeState },
    { key: 'handshake', state: handshake },
    { key: 'ready', state: ready },
  ]
}

/** How long ago a stamp was taken, in the loosest useful unit. */
export function ageLabel(at: number | null | undefined, now: number): string {
  const stamp = finiteTime(at)
  if (stamp === null) return t('diagNever')
  const delta = Math.max(0, now - stamp)
  if (delta < 60_000) return t('diagJustNow')
  if (delta < 3_600_000) return t('diagAgeMinutes', { n: Math.round(delta / 60_000) })
  if (delta < 86_400_000) return t('diagAgeHours', { n: Math.round(delta / 3_600_000) })
  return t('diagAgeDays', { n: Math.round(delta / 86_400_000) })
}

/** The operator-facing suggestion; a missing one is said out loud, never guessed. */
export function suggestionOf(row: DiagnosticsRow): string {
  const detail = probeDetail(row)
  const suggestion = detail === null ? undefined : detail.suggestion
  return typeof suggestion === 'string' && suggestion.length > 0 ? suggestion : t('diagNoSuggestion')
}

/** The failure code, or null when the row carries none. */
export function codeOf(row: DiagnosticsRow): string | null {
  const detail = probeDetail(row)
  const code = detail === null ? undefined : detail.code
  return typeof code === 'string' && code !== '' ? code : null
}

/** Last successful handshake stamp, or null. */
export function lastSuccessOf(row: DiagnosticsRow): number | null {
  const detail = probeDetail(row)
  return detail === null ? null : finiteTime(detail.lastSuccessAt)
}

/** When the outcome was taken, or null. */
export function checkedAtOf(row: DiagnosticsRow): number | null {
  const detail = probeDetail(row)
  return detail === null ? null : finiteTime(detail.checkedAt)
}

/** Filter by phase; 'all' (or anything unrecognised) keeps every row. */
export function filterDiagnostics(rows: readonly DiagnosticsRow[], phase: PhaseFilter = 'all'): DiagnosticsRow[] {
  if (phase === 'all') return [...rows]
  return rows.filter((row) => phaseOf(row) === phase)
}

/** The ones that need a human first: down, then unknown, then ready (stable). */
export function sortDiagnostics(rows: readonly DiagnosticsRow[]): DiagnosticsRow[] {
  const rank = (row: DiagnosticsRow): number => {
    const phase = phaseOf(row)
    return phase === 'down' ? 0 : phase === 'unknown' ? 1 : 2
  }
  return rows
    .map((row, index) => ({ row, index, rank: rank(row) }))
    .sort((a, b) => (a.rank - b.rank) || (a.index - b.index))
    .map((entry) => entry.row)
}

export interface PhaseCounts { ready: number; down: number; unknown: number; total: number }

export function countPhases(rows: readonly DiagnosticsRow[]): PhaseCounts {
  const counts: PhaseCounts = { ready: 0, down: 0, unknown: 0, total: rows.length }
  for (const row of rows) counts[phaseOf(row)] += 1
  return counts
}

export interface DiagnosticsProps {
  snapshot: StatusSnapshot<DiagnosticsRow>
  phase?: PhaseFilter
  now?: number
  onPhase?: (phase: PhaseFilter) => void
  onProbe?: (id: string) => void
  onProbeAll?: () => void
}

/** One connector: verdict, timeline, code, next action, ages and the re-probe button. */
function DiagnosticsItem(row: DiagnosticsRow, props: DiagnosticsProps): VNode {
  const now = props.now ?? Date.now()
  const phase = phaseOf(row)
  const tone = phaseTone(phase)
  const code = codeOf(row)
  const steps = stageStates(row)
  return h('div', {
    class: CLASS.row,
    'data-tone': tone,
    'data-id': row.id,
    'data-phase': phase,
  },
    h('span', { class: CLASS.state, 'data-tone': tone }, txt(phaseLabel(phase))),
    h('span', { class: CLASS.title }, txt(rowLabel(row))),
    code === null ? null : h('span', { class: CLASS.badge }, txt(code)),
    h('div', { class: CLASS.body },
      h('ul', { class: CLASS.list },
        ...steps.map((step) => h('li', {
          class: CLASS.row,
          'data-stage': step.key,
          'data-stage-state': step.state,
          'data-tone': stageTone(step.state),
        },
          h('span', { class: CLASS.state }, txt(stageLabel(step.key))),
          h('span', { class: CLASS.sub }, txt(stageStateLabel(step.state))),
        )),
      ),
      h('p', { class: CLASS.sub }, txt(suggestionOf(row))),
      h('p', { class: CLASS.sub }, txt(`${t('diagLastSuccess', { age: ageLabel(lastSuccessOf(row), now) })} · ${t('diagChecked', { age: ageLabel(checkedAtOf(row), now) })}`)),
      h('button', {
        class: CLASS.chip,
        type: 'button',
        'data-action': 'probe',
        'aria-label': `${t('diagReprobe')} ${rowLabel(row)}`,
        onClick: () => props.onProbe?.(row.id),
      }, txt(t('diagReprobe'))),
    ),
  )
}

/** The whole tab: phase chips with counts, the probe-all action, and every row. */
export function Diagnostics(props: DiagnosticsProps): VNode {
  const { snapshot } = props
  if (snapshot.damaged) return h('div', { class: CLASS.root }, ErrorState({ message: snapshot.damaged }))
  if (snapshot.loading && snapshot.rows.length === 0) return h('div', { class: CLASS.root }, LoadingState())
  if (snapshot.error && snapshot.rows.length === 0) {
    return h('div', { class: CLASS.root }, ErrorState({ message: snapshot.error }))
  }

  const counts = countPhases(snapshot.rows)
  const phase = props.phase ?? 'all'
  const rows = sortDiagnostics(filterDiagnostics(snapshot.rows, phase))
  const countOf = (key: PhaseFilter): number => (key === 'all' ? counts.total : counts[key])

  const toolbar = h('div', { class: CLASS.toolbar },
    ...PHASE_FILTERS.map((key) => h('button', {
      class: CLASS.chip,
      type: 'button',
      'data-filter': key,
      'aria-pressed': phase === key ? 'true' : 'false',
      onClick: () => props.onPhase?.(key),
    }, txt(`${key === 'all' ? t('diagFilterAll') : phaseLabel(key)} ${countOf(key)}`))),
    snapshot.rows.length === 0 ? null : h('button', {
      class: CLASS.chip,
      type: 'button',
      'data-action': 'probe-all',
      onClick: () => props.onProbeAll?.(),
    }, txt(t('diagProbeAll'))),
  )

  const body = rows.length === 0
    ? EmptyState({
      message: snapshot.rows.length === 0 ? t('diagEmpty') : t('diagNoMatch'),
      hint: snapshot.rows.length === 0 ? t('diagEmptyHint') : undefined,
    })
    : h('div', { class: CLASS.list }, ...rows.map((row) => DiagnosticsItem(row, props)))

  return h('div', { class: CLASS.root }, toolbar, body)
}
