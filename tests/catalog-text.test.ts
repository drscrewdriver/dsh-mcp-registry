import { describe, expect, it } from 'vitest'
import { BUNDLED_CATALOG, mergeCatalog, validateCatalog, type CatalogEntry } from '../src/market/catalog.ts'
import { catalogText } from '../src/market/catalog-text.ts'

function entry(overrides: Partial<CatalogEntry> = {}): CatalogEntry {
  const base: CatalogEntry = {
    id: 'sample', name: 'Sample', vendor: 'Vendor', summary: 'English summary', description: 'English description',
    category: '工具', tags: ['docs'], featured: false, published: '', homepage: '', transport: 'stdio',
    command: 'npx', args: [], headers: {}, auth: 'none', env: {}, url: '',
  }
  return { ...base, ...overrides }
}

describe('catalogText', () => {
  it('uses the whole requested locale when every field is translated', () => {
    const ja = { name: 'サンプル', summary: '日本語の要約', description: '日本語の説明', tags: ['文書', '公式'] }
    const got = catalogText(entry({ i18n: { ja } }), 'ja')
    expect(got).toEqual({ ...ja, localized: true })
  })

  it('falls back per field when the locale only translates some fields', () => {
    const e = entry({ i18n: { zh: { name: '示例', description: '中文描述' } } })
    expect(catalogText(e, 'zh')).toEqual({
      name: '示例', summary: 'English summary', description: '中文描述', tags: ['docs'], localized: true,
    })
  })

  it('falls back to the top-level copy for every field when the locale is absent', () => {
    const e = entry({ i18n: { ja: { name: 'サンプル' } } })
    const got = catalogText(e, 'zh')
    expect(got).toEqual({
      name: 'Sample', summary: 'English summary', description: 'English description', tags: ['docs'], localized: false,
    })
    expect(catalogText(entry(), 'zh')).toEqual({ ...got })
    expect(catalogText(entry(), 'zh').tags).not.toBe(entry().tags)
  })

  it('falls back to top-level tags when only tags are untranslated, and localizes when only tags are translated', () => {
    const partial = entry({
      i18n: { zh: { name: '示例', summary: '中文摘要', description: '中文描述' } },
    })
    expect(catalogText(partial, 'zh').tags).toEqual(['docs'])
    expect(catalogText(partial, 'zh').localized).toBe(true)

    const tagsOnly = entry({ i18n: { zh: { tags: ['文件', '本地'] } } })
    expect(catalogText(tagsOnly, 'zh')).toEqual({
      name: 'Sample', summary: 'English summary', description: 'English description', tags: ['文件', '本地'], localized: true,
    })
  })

  it('matches exact tags first, then the base language, without crossing regional languages', () => {
    const both = entry({ i18n: { zh: { name: '基础' }, 'zh-CN': { name: '地区' } } })
    expect(catalogText(both, 'zh').name).toBe('基础')
    expect(catalogText(both, 'zh-CN').name).toBe('地区')
    expect(catalogText(both, 'ZH-cn').name).toBe('地区')
    expect(catalogText(both, 'zh-TW').name).toBe('基础')

    const baseOnly = entry({ i18n: { zh: { name: '基础' } } })
    expect(catalogText(baseOnly, 'zh-SG').name).toBe('基础')

    const regionOnly = entry({ i18n: { 'zh-CN': { name: '地区' } } })
    expect(catalogText(regionOnly, 'zh').name).toBe('地区')

    expect(catalogText(both, '').localized).toBe(false)
    expect(catalogText(both, '  ').localized).toBe(false)
  })

  it('honours an explicit English bucket and falls back when it does not match', () => {
    const e = entry({ i18n: { en: { summary: 'British flavour summary' }, de: { summary: 'Deutsche Zusammenfassung' } } })
    expect(catalogText(e, 'en-GB')).toEqual({
      name: 'Sample', summary: 'British flavour summary', description: 'English description', tags: ['docs'], localized: true,
    })
    expect(catalogText(e, 'fr').localized).toBe(false)
    expect(catalogText(e, 'fr').summary).toBe('English summary')
  })

  it('returns copies of tags so callers cannot mutate the catalog entry', () => {
    const e = entry()
    const first = catalogText(e, 'zh')
    first.tags.push('mutated')
    expect(e.tags).toEqual(['docs'])
    expect(catalogText(e, 'zh').tags).toEqual(['docs'])
  })
})

function rawEntry(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'remote', name: 'Remote', vendor: 'Vendor', summary: 'Remote summary', description: 'Remote description',
    category: '工具', tags: ['docs'], transport: 'stdio', command: 'npx', args: [], auth: 'none', ...extra,
  }
}

describe('validateCatalog i18n', () => {
  it('keeps every well-formed locale bucket and translated field', () => {
    const got = validateCatalog([rawEntry({
      i18n: {
        zh: { name: '远程', summary: '远程摘要', description: '远程描述', tags: ['文档', '本地'] },
        'pt-BR': { summary: 'Resumo remoto' },
        ja: { name: 'リモート' },
      },
    })])
    expect(got.dropped).toBe(0)
    expect(got.entries).toHaveLength(1)
    expect(got.entries[0]!.i18n).toEqual({
      zh: { name: '远程', summary: '远程摘要', description: '远程描述', tags: ['文档', '本地'] },
      'pt-BR': { summary: 'Resumo remoto' },
      ja: { name: 'リモート' },
    })
  })

  it('drops invalid locale keys and buckets without rejecting the entry', () => {
    const got = validateCatalog([rawEntry({
      i18n: {
        'zh-cn': { name: '小写地区' }, zh_CN: { name: '下划线' }, ZH: { name: '大写' },
        'zh-CN-extra': { name: '过长标签' }, 'english': { name: '不是标签' }, 'ja': { name: 'サンプル' }, 'en': 'not an object',
      },
    })])
    expect(got.dropped).toBe(0)
    expect(got.entries).toHaveLength(1)
    expect(got.entries[0]!.name).toBe('Remote')
    expect(got.entries[0]!.i18n).toEqual({ ja: { name: 'サンプル' } })
  })

  it('ignores an i18n value that is not an object and keeps the entry', () => {
    for (const i18n of ['zh', ['zh'], 42, true]) {
      const got = validateCatalog([rawEntry({ i18n })])
      expect(got.entries).toHaveLength(1)
      expect(got.entries[0]!.name).toBe('Remote')
      expect(got.entries[0]).not.toHaveProperty('i18n')
    }
  })

  it('drops over-limit fields individually while keeping the entry and its valid translations', () => {
    const got = validateCatalog([rawEntry({
      i18n: {
        zh: {
          name: '名'.repeat(81), summary: '摘'.repeat(320), description: '述'.repeat(4001),
          tags: ['标'.repeat(65), '合法'],
        },
      },
    })])
    expect(got.dropped).toBe(0)
    expect(got.entries).toHaveLength(1)
    expect(got.entries[0]!.name).toBe('Remote')
    expect(got.entries[0]!.summary).toBe('Remote summary')
    expect(got.entries[0]!.i18n).toEqual({ zh: { summary: '摘'.repeat(320) } })
  })

  it('keeps boundary-length translations and drops a bucket whose only field is invalid', () => {
    const okTags = Array.from({ length: 64 }, (_, i) => ('t' + i).padEnd(64, 'x'))
    const ok = validateCatalog([rawEntry({
      i18n: { zh: { name: '名'.repeat(80), summary: '摘'.repeat(320), description: '述'.repeat(4000), tags: okTags } },
    })])
    expect(ok.entries[0]!.i18n?.zh?.name).toBe('名'.repeat(80))
    expect(ok.entries[0]!.i18n?.zh?.description).toBe('述'.repeat(4000))
    expect(ok.entries[0]!.i18n?.zh?.tags).toHaveLength(64)

    const tooMany = validateCatalog([rawEntry({
      i18n: { zh: { summary: 'ok', tags: Array.from({ length: 65 }, () => 'x') } },
    })])
    expect(tooMany.entries[0]!.i18n).toEqual({ zh: { summary: 'ok' } })

    const onlyBad = validateCatalog([rawEntry({ i18n: { zh: { name: '名'.repeat(81) } } })])
    expect(onlyBad.entries).toHaveLength(1)
    expect(onlyBad.entries[0]).not.toHaveProperty('i18n')
    expect(catalogText(onlyBad.entries[0]!, 'zh').name).toBe('Remote')
  })

  it('keeps legacy catalogs without i18n readable and unchanged', () => {
    const got = validateCatalog([rawEntry()])
    expect(got.entries).toHaveLength(1)
    expect(got.entries[0]).not.toHaveProperty('i18n')
    expect(catalogText(got.entries[0]!, 'zh')).toEqual({
      name: 'Remote', summary: 'Remote summary', description: 'Remote description', tags: ['docs'], localized: false,
    })
  })

  it('preserves a remote i18n override through mergeCatalog', () => {
    const remote = validateCatalog([rawEntry({
      id: BUNDLED_CATALOG[0]!.id, name: 'Filesystem Remote',
      i18n: { zh: { name: '远程文件系统', summary: '远程摘要' } },
    })]).entries
    const merged = mergeCatalog(BUNDLED_CATALOG, remote)
    expect(merged).toHaveLength(BUNDLED_CATALOG.length)
    const hit = merged.find((item) => item.id === 'filesystem')!
    expect(catalogText(hit, 'zh')).toMatchObject({
      name: '远程文件系统', summary: '远程摘要', localized: true,
    })
    expect(catalogText(hit, 'zh').description).toBe('Remote description')
    expect(catalogText(merged.find((item) => item.id === 'memory')!, 'zh').name).toBe('记忆')
  })
})

describe('BUNDLED_CATALOG zh coverage', () => {
  it('ships name, summary, description and tags for every bundled entry', () => {
    expect(BUNDLED_CATALOG).toHaveLength(7)
    for (const item of BUNDLED_CATALOG) {
      const zh = item.i18n?.zh
      expect(zh, item.id).toBeDefined()
      expect(zh!.name, item.id).toMatch(/[\u4e00-\u9fff]/)
      expect(zh!.summary, item.id).toMatch(/[\u4e00-\u9fff]/)
      expect(zh!.description, item.id).toMatch(/[\u4e00-\u9fff]/)
      expect(zh!.tags!.length, item.id).toBeGreaterThan(0)
      const copy = catalogText(item, 'zh')
      expect(copy).toEqual({
        name: zh!.name, summary: zh!.summary, description: zh!.description, tags: zh!.tags, localized: true,
      })
      const en = catalogText(item, 'en')
      expect(en.name).toBe(item.name)
      expect(en.summary).toBe(item.summary)
      expect(en.description).toBe(item.description)
      expect(en.tags).toEqual(item.tags)
      expect(en.localized).toBe(false)
    }
  })
})