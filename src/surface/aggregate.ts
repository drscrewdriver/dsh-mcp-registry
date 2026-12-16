/**
 * Cross-connector tool search (0.3.59).
 *
 * Why a cache and not a fan-out: every connector listing is a live MCP
 * roundtrip (10s timeout each), so a search box that calls `tools/list` on
 * every keystroke would both hammer the servers and hand a slow connector the
 * power to freeze the page. This module therefore only projects the
 * observations a listing already produced and says nothing it has not seen.
 *
 * Three contracts, each from a real failure mode:
 *
 * 1. **No row is invented.** A connector that was never listed contributes no
 *    rows; an empty search is an empty list, not a placeholder 'unknown' tool.
 * 2. **Status is the SAME verdict the executor uses.** `resolveToolAccess` is
 *    the single authorization seam, so a search result cannot claim 'allow'
 *    while the call path would demand review.
 * 3. **Nothing secret crosses.** Rows carry connector id, tool name, verdict,
 *    source and timestamp — never the endpoint URL, command line or headers.
 */
import { resolveToolAccess, type AccessKind, type ToolAnnotations } from '../authz.ts'

/** Projection of `McpBridge`'s in-memory listing evidence (never persisted). */
export interface CachedToolTable {
  connectorId: string
  listedAt: number
  tools: Record<string, ToolAnnotations>
}

/** The policy fields `resolveToolAccess` needs, read straight off a record. */
export interface AggregateConnector {
  id: string
  enabled: boolean
  permissionMode: unknown
  trustReadOnlyHint: boolean
  toolPermissions?: Record<string, unknown>
}

export interface ToolSearchRow {
  connectorId: string
  tool: string
  /** 'allow' | 'review' — the same verdict the execution path computes. */
  status: AccessKind
  /** Where the row came from. Only live listings contribute today. */
  source: 'tools/list'
  /** When the listing that produced this row ran (ms epoch). */
  cachedAt: number
}

export interface ToolSearchQuery {
  query?: string
  connector?: string
  status?: AccessKind
}

function sameText(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle)
}

/**
 * Join listing evidence with each connector's policy and apply the filters.
 * Ordering is (connectorId, tool) so the same snapshot always renders the same
 * table — an unstable order makes rows look like they 'jumped' between polls.
 */
export function aggregateTools(
  connectors: readonly AggregateConnector[],
  tables: readonly CachedToolTable[],
  search: ToolSearchQuery = {},
): ToolSearchRow[] {
  const policyById = new Map<string, AggregateConnector>()
  for (const connector of connectors) policyById.set(connector.id, connector)

  const query = typeof search.query === 'string' ? search.query.trim().toLowerCase() : ''
  const onlyConnector = typeof search.connector === 'string' ? search.connector : ''
  const onlyStatus = search.status === 'allow' || search.status === 'review' ? search.status : undefined

  const rows: ToolSearchRow[] = []
  for (const table of tables) {
    // A disabled or removed connector keeps no place in the search surface: the
    // executor would refuse it outright, so listing its tools would be a lie.
    const policy = policyById.get(table.connectorId)
    if (!policy || !policy.enabled) continue
    if (onlyConnector !== '' && table.connectorId !== onlyConnector) continue
    const toolNames = Object.keys(table.tools).sort()
    for (const tool of toolNames) {
      if (query !== '' && !sameText(tool, query)) continue
      const annotations = table.tools[tool]
      const access = resolveToolAccess(
        {
          permissionMode: policy.permissionMode,
          toolPermission: policy.toolPermissions?.[tool],
          trustReadOnlyHint: policy.trustReadOnlyHint,
        },
        annotations === undefined ? { listed: true } : { listed: true, annotations },
      )
      if (onlyStatus !== undefined && access !== onlyStatus) continue
      rows.push({
        connectorId: table.connectorId,
        tool,
        status: access,
        source: 'tools/list',
        cachedAt: table.listedAt,
      })
    }
  }

  rows.sort((a, b) => (a.connectorId === b.connectorId
    ? a.tool.localeCompare(b.tool)
    : a.connectorId.localeCompare(b.connectorId)))
  return rows
}

/** Same rows, with the cache emptied out — kept so callers can state it explicitly. */
export function emptySearch(search: ToolSearchQuery = {}): ToolSearchRow[] {
  void search
  return aggregateTools([], [], search)
}

