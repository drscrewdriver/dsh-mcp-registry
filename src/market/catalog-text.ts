/**
 * Locale-aware catalog copy lookup (pure; safe on host and client).
 *
 * catalogText() picks the requested locale's translated fields and falls back
 * to the entry's top-level copy per field. It never translates at runtime:
 * catalogs carry the text authors supplied in `i18n`.
 */
import type { CatalogEntry, CatalogText } from './catalog.ts'

export interface CatalogCopy {
  name: string
  summary: string
  description: string
  tags: string[]
  /** True when at least one field came from the requested locale's bucket. */
  localized: boolean
}

function normalizeTag(value: string): string {
  return typeof value === 'string' ? value.trim().replace(/_/g, '-').toLowerCase() : ''
}

/** Exact tag first, then its base language, then any regional variant of that base. */
function localeBucket(i18n: Record<string, CatalogText> | undefined, lang: string): CatalogText | undefined {
  if (!i18n) return undefined
  const tag = normalizeTag(lang)
  if (tag === '') return undefined
  const keys = Object.keys(i18n)
  const base = tag.split('-')[0] ?? tag
  const wanted = tag === base ? [base] : [tag, base]
  for (const candidate of wanted) {
    const hit = keys.find((key) => key.toLowerCase() === candidate)
    if (hit !== undefined) return i18n[hit]
  }
  if (tag === base) {
    const hit = keys.find((key) => key.toLowerCase().split('-')[0] === base)
    if (hit !== undefined) return i18n[hit]
  }
  return undefined
}

function filled(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

/** Resolve one entry's displayed copy for a UI language; missing fields fall back independently. */
export function catalogText(entry: CatalogEntry, lang: string): CatalogCopy {
  const bucket = localeBucket(entry.i18n, lang)
  const name = bucket && filled(bucket.name) ? bucket.name : entry.name
  const summary = bucket && filled(bucket.summary) ? bucket.summary : entry.summary
  const description = bucket && filled(bucket.description) ? bucket.description : entry.description
  const tags = bucket && Array.isArray(bucket.tags) && bucket.tags.length > 0 ? [...bucket.tags] : [...entry.tags]
  const localized = bucket !== undefined && (
    filled(bucket.name) || filled(bucket.summary) || filled(bucket.description)
    || (Array.isArray(bucket.tags) && bucket.tags.length > 0)
  )
  return { name, summary, description, tags, localized }
}
