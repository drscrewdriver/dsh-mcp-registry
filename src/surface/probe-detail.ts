/**
 * Probe detail — the four facts the diagnostics view needs out of one probe
 * outcome: which phase the connector is in, the stable failure code, the next
 * action, and when it last worked.
 *
 * Fail-closed by construction. Only a completed initialize handshake is
 * `ready`; only a code this build can explain is `down`; an unexplained code,
 * an outcome whose `ok` is not a boolean, and a connector that was never
 * probed all land on `unknown`. A registry that guesses "probably fine" is
 * worse than one that says it does not know.
 */
import type { ProbeOutcome } from '../bridge.ts'

export type ProbePhase = 'ready' | 'down' | 'unknown'

export interface ProbeDetail {
  phase: ProbePhase
  /** Stable failure code, or null when the handshake succeeded. */
  code: string | null
  /** One sentence an operator can act on. */
  suggestion: string
  /** Epoch ms of the last successful handshake, or null when none is known. */
  lastSuccessAt: number | null
  /** Epoch ms of the outcome this detail was derived from, or null. */
  checkedAt: number | null
}

export const UNPROBED_CODE = 'E_UNPROBED'
export const UNKNOWN_OUTCOME_CODE = 'E_UNKNOWN_OUTCOME'
export const MISSING_CODE_CODE = 'E_NO_CODE'

/** Failure codes this build knows how to explain. Anything else is unknown. */
export const KNOWN_FAILURE_CODES: readonly string[] = [
  'timeout',
  'connect-failed',
  'host-unresolved',
  'bad-json',
  'rpc-error',
  'process-exited',
  'stdin-failed',
  'invalid-url',
  'plaintext-blocked',
  'unknown-connector',
  'connector-disabled',
  'pending-confirmation',
  'probe-failed',
]

const SUGGESTIONS: Readonly<Record<string, string>> = {
  timeout: 'The handshake did not answer in time — raise the probe timeout or check the server load, then probe again.',
  'connect-failed': 'Nothing accepted the connection — start the server or fix the host:port, then probe again.',
  'host-unresolved': 'The host name did not resolve — check DNS, or use an IP literal instead.',
  'bad-json': 'The server answered, but not with a JSON-RPC response — point the connector at the initialize endpoint.',
  'rpc-error': 'The server answered with a JSON-RPC error — read its message, fix the server, then probe again.',
  'process-exited': 'The stdio child exited — check its command and arguments, then probe again.',
  'stdin-failed': 'Writing to the stdio child failed — the process is gone or its stdin is closed.',
  'invalid-url': 'The endpoint URL does not parse — fix the url field, then probe again.',
  'plaintext-blocked': 'The endpoint is plain HTTP on a non-loopback host — move it behind TLS, or allowlist the host explicitly.',
  'unknown-connector': 'No connector has this id — refresh the list; it may have been removed.',
  'connector-disabled': 'The connector is disabled — enable it first, then probe.',
  'pending-confirmation': 'The connector was imported and still awaits confirmation — confirm it, then probe.',
  'probe-failed': 'The probe threw before a stable code existed — check the host log, then probe again.',
  [MISSING_CODE_CODE]: 'The probe failed without reporting a code — check the server log, then probe again.',
}

const UNKNOWN_CODE_HINT = 'this build has no advice for it — treat the connector as down until the code is explained.'

/** Suggestion for a code, or null when this build cannot explain it. */
export function suggestionFor(code: string): string | null {
  const named = SUGGESTIONS[code]
  if (named !== undefined) return named
  const http = /^http-(\d{3})$/.exec(code)
  if (http !== null) {
    return `The server answered HTTP ${http[1]} — check the endpoint path, the auth and the method, then probe again.`
  }
  return null
}

/**
 * Project one probe outcome into a display detail. `lastSuccessAt` is the
 * caller's own memory of the last good handshake (the cache holds only the
 * newest outcome): a fresh success stamps it, a failure keeps the old stamp.
 */
export function describeProbe(
  outcome: ProbeOutcome | null | undefined,
  lastSuccessAt: number | null = null,
): ProbeDetail {
  if (!outcome) {
    return {
      phase: 'unknown',
      code: UNPROBED_CODE,
      suggestion: 'Nothing has probed this connector yet — run Probe to attempt one initialize handshake.',
      lastSuccessAt,
      checkedAt: null,
    }
  }
  const checkedAt = typeof outcome.at === 'number' ? outcome.at : null
  if (outcome.ok === true) {
    return {
      phase: 'ready',
      code: null,
      suggestion: 'No action needed — the initialize handshake completed.',
      lastSuccessAt: checkedAt ?? lastSuccessAt,
      checkedAt,
    }
  }
  if (typeof outcome.ok !== 'boolean') {
    return {
      phase: 'unknown',
      code: UNKNOWN_OUTCOME_CODE,
      suggestion: 'The probe outcome carries no usable result — probe again; this build will not call it healthy.',
      lastSuccessAt,
      checkedAt,
    }
  }
  const code = typeof outcome.code === 'string' && outcome.code !== '' ? outcome.code : MISSING_CODE_CODE
  const suggestion = suggestionFor(code)
  if (suggestion === null) {
    return {
      phase: 'unknown',
      code,
      suggestion: `"${code}" is not a failure code this build understands — ${UNKNOWN_CODE_HINT}`,
      lastSuccessAt,
      checkedAt,
    }
  }
  return { phase: 'down', code, suggestion, lastSuccessAt, checkedAt }
}