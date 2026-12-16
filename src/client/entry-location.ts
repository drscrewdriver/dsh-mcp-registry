/**
 * Entry location for the plugin's surfaces (0.3.66 slice).
 *
 * The plugin registers three surfaces: the main page (panel), the sidebar row
 * (`sidebar.panellist`) and the settings section (`settings.section`). Until now
 * the only switch was the legacy `showSidebarEntry` boolean, and any garbage
 * value silently meant "rows everywhere". This module keeps the mapping honest:
 *
 * 1. **Unknown never guesses "both"**: a malformed value falls back to
 *    `'sidebar'` (the historical default) instead of turning every surface on.
 * 2. **The legacy key migrates once**: `true` → `'sidebar'`, `false` →
 *    `'settings'`; an absent legacy key yields `undefined` so the caller can
 *    tell "not configured" from "configured to sidebars only".
 * 3. **DOM probing degrades silently**: `openSettingsSection()` returns
 *    `false` when the host has no settings slot, never throws.
 *
 * No host imports: this is a pure client module, callable from tests and from
 * the sandboxed PTC projection alike.
 */

/** Every location the plugin can be mounted at. */
export const ENTRY_LOCATIONS = ['both', 'sidebar', 'settings'] as const

export type EntryLocation = (typeof ENTRY_LOCATIONS)[number]

/** Historical fallback: the sidebar row existed before the setting did. */
export const DEFAULT_ENTRY_LOCATION: EntryLocation = 'sidebar'

const LOCATION_SET: ReadonlySet<string> = new Set(ENTRY_LOCATIONS)

function asLocation(raw: unknown): EntryLocation | undefined {
  if (typeof raw !== 'string') return undefined
  const word = raw.trim().toLowerCase()
  return LOCATION_SET.has(word) ? (word as EntryLocation) : undefined
}

/**
 * Normalize a stored location.
 * Unknown, empty or non-string values fall back to `DEFAULT_ENTRY_LOCATION`;
 * this function never throws.
 */
export function normalizeEntryLocation(raw: unknown): EntryLocation {
  return asLocation(raw) ?? DEFAULT_ENTRY_LOCATION
}

/**
 * Migrate the legacy `showSidebarEntry` boolean.
 * `true` → `'sidebar'`, `false` → `'settings'`; anything else → `undefined`
 * ("the key was not configured"), so callers can keep their own default.
 */
export function migrateShowSidebarEntry(legacy: unknown): EntryLocation | undefined {
  if (legacy === true) return 'sidebar'
  if (legacy === false) return 'settings'
  return undefined
}

/**
 * Resolve the effective location: an explicit value wins, the legacy key is
 * consulted next, and the historical default applies last.
 */
export function resolveEntryLocation(raw: unknown, legacy?: unknown): EntryLocation {
  return asLocation(raw) ?? migrateShowSidebarEntry(legacy) ?? DEFAULT_ENTRY_LOCATION
}

/** Whether the sidebar row should be registered at this location. */
export function resolveSidebarVisible(location: unknown): boolean {
  return normalizeEntryLocation(location) !== 'settings'
}

/** Whether the settings section should be registered at this location. */
export function resolveSettingsVisible(location: unknown): boolean {
  return normalizeEntryLocation(location) !== 'sidebar'
}

/** The selector the host renders its settings navigation slot under. */
export const SETTINGS_SLOT_SELECTOR = '[data-slot="sidebar.settings"]'

interface ElementLike {
  click?: () => void
}

interface DocumentLike {
  querySelector?: (selector: string) => ElementLike | null
}

/**
 * Open the host's settings section when the host exposes it.
 *
 * @returns `true` when a click was dispatched, `false` when the slot is absent
 *   (old host line) or the probe fails — never throws.
 */
export function openSettingsSection(doc?: DocumentLike | null): boolean {
  try {
    const target = doc ?? (globalThis as { document?: DocumentLike }).document
    if (target === undefined || target === null || typeof target.querySelector !== 'function') return false
    const node = target.querySelector(SETTINGS_SLOT_SELECTOR)
    if (node === undefined || node === null) return false
    if (typeof node.click !== 'function') return false
    node.click()
    return true
  } catch {
    return false
  }
}
