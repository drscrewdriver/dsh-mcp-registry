import { describe, expect, it } from 'vitest'

import {
  DEFAULT_ENTRY_LOCATION,
  ENTRY_LOCATIONS,
  SETTINGS_SLOT_SELECTOR,
  migrateShowSidebarEntry,
  normalizeEntryLocation,
  openSettingsSection,
  resolveEntryLocation,
  resolveSettingsVisible,
  resolveSidebarVisible,
} from '../src/client/entry-location.js'

describe('entry location — normalization', () => {
  it('accepts every declared location, case and whitespace tolerant', () => {
    for (const location of ENTRY_LOCATIONS) {
      expect(normalizeEntryLocation(location)).toBe(location)
      expect(normalizeEntryLocation(` ${location.toUpperCase()} `)).toBe(location)
    }
  })

  it('never guesses "both" for a malformed value', () => {
    for (const junk of [undefined, null, '', '  ', 'everywhere', 0, 1, true, {}, [], ['sidebar']]) {
      expect(normalizeEntryLocation(junk)).toBe(DEFAULT_ENTRY_LOCATION)
    }
    expect(DEFAULT_ENTRY_LOCATION).toBe('sidebar')
  })
})

describe('entry location — legacy migration', () => {
  it('maps the legacy boolean once, and reports absence for anything else', () => {
    expect(migrateShowSidebarEntry(true)).toBe('sidebar')
    expect(migrateShowSidebarEntry(false)).toBe('settings')
    for (const junk of [undefined, null, 'true', 1, 0, {}]) {
      expect(migrateShowSidebarEntry(junk)).toBeUndefined()
    }
  })

  it('prefers the explicit value, then the legacy key, then the default', () => {
    expect(resolveEntryLocation('both', false)).toBe('both')
    expect(resolveEntryLocation('nonsense', false)).toBe('settings')
    expect(resolveEntryLocation(undefined, true)).toBe('sidebar')
    expect(resolveEntryLocation(undefined, undefined)).toBe(DEFAULT_ENTRY_LOCATION)
  })
})

describe('entry location — surface visibility', () => {
  it('"settings" hides the sidebar row but keeps the settings section', () => {
    expect(resolveSidebarVisible('settings')).toBe(false)
    expect(resolveSettingsVisible('settings')).toBe(true)
  })

  it('"sidebar" hides the settings section but keeps the row', () => {
    expect(resolveSidebarVisible('sidebar')).toBe(true)
    expect(resolveSettingsVisible('sidebar')).toBe(false)
  })

  it('"both" keeps both, and a malformed value behaves like the default', () => {
    expect(resolveSidebarVisible('both')).toBe(true)
    expect(resolveSettingsVisible('both')).toBe(true)
    expect(resolveSidebarVisible('garbage')).toBe(true)
    expect(resolveSettingsVisible('garbage')).toBe(false)
  })
})

describe('entry location — settings slot probe', () => {
  it('clicks the host slot when it exists', () => {
    const seen: string[] = []
    const doc = {
      querySelector(selector: string) {
        seen.push(selector)
        return { click: () => { seen.push('clicked') } }
      },
    }
    expect(openSettingsSection(doc)).toBe(true)
    expect(seen).toEqual([SETTINGS_SLOT_SELECTOR, 'clicked'])
  })

  it('degrades silently when the host has no slot or no document', () => {
    expect(openSettingsSection({ querySelector: () => null })).toBe(false)
    expect(openSettingsSection({ querySelector: () => ({}) })).toBe(false)
    expect(openSettingsSection({ querySelector: () => { throw new Error('boom') } })).toBe(false)
    expect(openSettingsSection(undefined)).toBe(false)
  })
})
