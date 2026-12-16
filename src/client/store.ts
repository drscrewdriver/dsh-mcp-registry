/**
 * dsh-mcp-registry — status store (0.3.54 slice).
 *
 * `refresh()` used to re-pull the whole table after every action. This store
 * keeps one snapshot instead: concurrent callers share a single in-flight
 * request, a failed request keeps the last good rows and stamps `staleAt`,
 * and `patchRow` swaps one row without waking the whole-table subscribers.
 */

export interface Row {
  id: string
}

/** The shape the host `status` method returns (rest of the row is opaque). */
export interface StatusProviderInput<T extends Row> {
  connectors?: readonly T[]
  damaged?: boolean
  damageReason?: string
  corruptFile?: string
}

export interface StatusSnapshot<T extends Row = Row> {
  rows: readonly T[]
  damaged: string | null
  error: string | null
  /** When the last good snapshot was superseded by a failure; null while fresh. */
  staleAt: number | null
  loading: boolean
  revision: number
}

export interface StatusStore<T extends Row = Row> {
  getSnapshot(): StatusSnapshot<T>
  subscribe(listener: (snapshot: StatusSnapshot<T>) => void): () => void
  subscribeRow(id: string, listener: (row: T | undefined) => void): () => void
  refresh(): Promise<StatusSnapshot<T>>
  patchRow(id: string, patch: Partial<T>): void
  row(id: string): T | undefined
}

export interface StatusStoreOptions {
  /** Injectable clock so tests can assert `staleAt` without sleeping. */
  now?: () => number
  onError?: (error: Error) => void
}

function emptySnapshot<T extends Row>(): StatusSnapshot<T> {
  return { rows: [], damaged: null, error: null, staleAt: null, loading: false, revision: 0 }
}

export function createStatusStore<T extends Row>(
  fetchStatus: () => Promise<StatusProviderInput<T>>,
  options: StatusStoreOptions = {},
): StatusStore<T> {
  const now = options.now ?? (() => Date.now())
  let state: StatusSnapshot<T> = emptySnapshot<T>()
  const listeners = new Set<(snapshot: StatusSnapshot<T>) => void>()
  const rowListeners = new Map<string, Set<(row: T | undefined) => void>>()
  let inflight: Promise<StatusSnapshot<T>> | null = null

  function emit(): void {
    for (const listener of [...listeners]) listener(state)
  }

  function emitRow(id: string, row: T | undefined): void {
    const set = rowListeners.get(id)
    if (!set) return
    for (const listener of [...set]) listener(row)
  }

  function setState(patch: Partial<StatusSnapshot<T>>): void {
    state = { ...state, ...patch }
  }

  function damageText(value: StatusProviderInput<T>): string | null {
    if (value.damaged !== true) return null
    const reason = value.damageReason ?? ''
    const file = value.corruptFile ? ` — ${value.corruptFile}` : ''
    const text = `${reason}${file}`.trim()
    return text.length > 0 ? text : 'damaged'
  }

  async function load(): Promise<StatusSnapshot<T>> {
    setState({ loading: true })
    emit()
    try {
      const value = await fetchStatus()
      setState({
        rows: value.connectors ?? [],
        damaged: damageText(value),
        error: null,
        staleAt: null,
        loading: false,
        revision: state.revision + 1,
      })
      emit()
      return state
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause))
      options.onError?.(error)
      setState({ error: error.message, staleAt: now(), loading: false, revision: state.revision + 1 })
      emit()
      return state
    }
  }

  return {
    getSnapshot(): StatusSnapshot<T> {
      return state
    },
    subscribe(listener: (snapshot: StatusSnapshot<T>) => void): () => void {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    subscribeRow(id: string, listener: (row: T | undefined) => void): () => void {
      let set = rowListeners.get(id)
      if (!set) {
        set = new Set()
        rowListeners.set(id, set)
      }
      const bucket = set
      bucket.add(listener)
      return () => {
        bucket.delete(listener)
        if (bucket.size === 0) rowListeners.delete(id)
      }
    },
    row(id: string): T | undefined {
      return state.rows.find((item) => item.id === id)
    },
    patchRow(id: string, patch: Partial<T>): void {
      let patched: T | undefined
      const rows = state.rows.map((item) => {
        if (item.id !== id) return item
        patched = { ...item, ...patch }
        return patched
      })
      if (!patched) return
      setState({ rows })
      emitRow(id, patched)
    },
    refresh(): Promise<StatusSnapshot<T>> {
      if (inflight) return inflight
      const run = load().finally(() => { inflight = null })
      inflight = run
      return run
    },
  }
}
