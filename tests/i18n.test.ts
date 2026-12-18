import { beforeEach, describe, expect, it } from 'vitest'
import { DICT, NS, bindLocale, detectLang, getLang, normalizeLang, setLang, t, wt } from '../src/client/i18n.ts'

beforeEach(() => {
  setLang('en')
})

describe('dictionary', () => {
  it('covers the same key set in zh and en', () => {
    expect(NS).toBe('dsh-mcp-registry')
    const keys = Object.keys(DICT)
    expect(keys.length).toBeGreaterThanOrEqual(74)
    for (const key of keys) {
      expect(DICT[key]?.zh, key).toBeTypeOf('string')
      expect(DICT[key]?.en, key).toBeTypeOf('string')
      expect(DICT[key]?.zh.length, key).toBeGreaterThan(0)
      expect(DICT[key]?.en.length, key).toBeGreaterThan(0)
    }
  })

  it('keeps the legacy inline keys the settings card used', () => {
    for (const key of ['famTitle', 'addBtn', 'alive', 'down', 'unprobed', 'plainHttp', 'working']) {
      expect(DICT[key], key).toBeDefined()
    }
  })
})

describe('t()', () => {
  it('switches language and interpolates placeholders', () => {
    setLang('zh-CN')
    expect(getLang()).toBe('zh')
    expect(t('retry')).toBe('重试')
    setLang('en-US')
    expect(getLang()).toBe('en')
    expect(t('retry')).toBe('Retry')
    expect(t('stateError', { message: 'HTTP 502' })).toBe('Failed to load: HTTP 502')
  })

  it('falls back to the key and keeps unknown placeholders intact', () => {
    expect(t('no-such-key')).toBe('no-such-key')
    expect(t('stateError', {})).toBe('Failed to load: {message}')
  })

  it('keeps the legacy wt alias in sync', () => {
    expect(wt('retry')).toBe(t('retry'))
  })
})

describe('content locales beyond the dictionary', () => {
  it('keeps well-formed unknown tags for content i18n while dictionary lookups fall back to English', () => {
    expect(setLang('ja-JP')).toBe('ja-JP')
    expect(getLang()).toBe('ja-JP')
    expect(t('retry')).toBe('Retry')
    expect(wt('retry')).toBe('Retry')
    expect(normalizeLang('ja-JP')).toBe('en')
    expect(setLang('pt_BR')).toBe('pt-BR')
    expect(t('retry')).toBe('Retry')
    expect(setLang('not a locale')).toBe('en')
    setLang('en')
  })
})

describe('locale wiring', () => {
  it('normalises and detects tags', () => {
    expect(normalizeLang('zh-Hant-TW')).toBe('zh')
    expect(normalizeLang('en-GB')).toBe('en')
    expect(normalizeLang(undefined)).toBe('en')
    expect(detectLang({ language: 'zh-CN' })).toBe('zh')
    expect(detectLang({})).toBe('en')
  })

  it('binds a host locale service softly and follows its updates', () => {
    let listener: ((value: unknown) => void) | undefined
    let detached = 0
    const service = {
      get: () => 'zh-CN',
      subscribe: (cb: (value: unknown) => void) => {
        listener = cb
        return () => { detached += 1 }
      },
    }
    const dispose = bindLocale({ get: (name: string) => (name === 'locale' ? service : undefined) })
    expect(t('retry')).toBe('重试')
    listener?.('en')
    expect(t('retry')).toBe('Retry')
    dispose()
    dispose()
    expect(detached).toBe(1)
  })

  it('never throws when the locale service is missing or broken', () => {
    expect(() => bindLocale(undefined)()).not.toThrow()
    expect(() => bindLocale({})()).not.toThrow()
    const broken = { get: () => { throw new Error('no service') } }
    expect(() => bindLocale(broken)()).not.toThrow()
    const service = { lang: 'zh', subscribe: () => undefined }
    const dispose = bindLocale({ get: () => service })
    expect(t('retry')).toBe('重试')
    dispose()
  })
})
