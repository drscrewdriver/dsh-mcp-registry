import { afterEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { resolveOpsDshHome, registryRootDir } from '../src/config.ts'
import { defaultCachePath } from '../src/market/catalog-remote.ts'

const PREV = process.env.DSH_HOME

afterEach(() => {
  if (PREV === undefined) delete process.env.DSH_HOME
  else process.env.DSH_HOME = PREV
})

describe('DSH_HOME resolution for plugin data', () => {
  it('derives the registry root and catalog cache from DSH_HOME', () => {
    const dir = mkdtempSync(join(tmpdir(), 'mcp-reg-dsh-'))
    try {
      process.env.DSH_HOME = dir
      expect(registryRootDir()).toBe(join(dir, 'mcp-registry'))
      expect(defaultCachePath()).toBe(join(dir, 'mcp-registry', 'catalog-cache.json'))
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('falls back to ~/.dsh when DSH_HOME is blank or missing', () => {
    const expected = join(homedir(), '.dsh')
    process.env.DSH_HOME = '   '
    expect(resolveOpsDshHome()).toBe(expected)
    expect(registryRootDir()).toBe(join(expected, 'mcp-registry'))
    process.env.DSH_HOME = ''
    expect(resolveOpsDshHome()).toBe(expected)
    delete process.env.DSH_HOME
    expect(resolveOpsDshHome()).toBe(expected)
  })
})
