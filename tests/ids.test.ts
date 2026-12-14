import { describe, expect, it } from 'vitest'
import { hasUnsafeKeyDeep, isUnsafeKey, safeAssign, sanitizeId } from '../src/core/ids.ts'

/** Parse JSON so a `__proto__` entry stays an own property instead of becoming the prototype. */
function fromJson(text: string): unknown {
  return JSON.parse(text) as unknown
}

/** Wrap `leaf` in `count` single-key objects, so the leaf sits at depth `count`. */
function nested(count: number, leaf: string): unknown {
  let value: unknown = fromJson(leaf)
  for (let i = 0; i < count; i += 1) value = { child: value }
  return value
}

describe('sanitizeId', () => {
  it('accepts the documented id alphabet and preserves case', () => {
    expect(sanitizeId('github')).toBe('github')
    expect(sanitizeId('server_A-1')).toBe('server_A-1')
    expect(sanitizeId('MiXeD')).toBe('MiXeD')
    expect(sanitizeId('a'.repeat(64))).toBe('a'.repeat(64))
  })

  it('trims surrounding whitespace before validating', () => {
    expect(sanitizeId('  gh  ')).toBe('gh')
    expect(sanitizeId('\t gh \n')).toBe('gh')
    expect(sanitizeId(' '.repeat(8))).toBeNull()
  })

  it('rejects non-string and empty input', () => {
    expect(sanitizeId(undefined)).toBeNull()
    expect(sanitizeId(null)).toBeNull()
    expect(sanitizeId(42)).toBeNull()
    expect(sanitizeId({})).toBeNull()
    expect(sanitizeId('')).toBeNull()
  })

  it('rejects ids outside the alphabet or over the length cap', () => {
    expect(sanitizeId('has space')).toBeNull()
    expect(sanitizeId('a/b')).toBeNull()
    expect(sanitizeId('a.b')).toBeNull()
    expect(sanitizeId('na\u00efve')).toBeNull()
    expect(sanitizeId('a'.repeat(65))).toBeNull()
  })

  it('rejects proto-polluting keys case-insensitively', () => {
    expect(sanitizeId('__proto__')).toBeNull()
    expect(sanitizeId('constructor')).toBeNull()
    expect(sanitizeId('Constructor')).toBeNull()
    expect(sanitizeId('PROTOTYPE')).toBeNull()
    expect(sanitizeId('  __PROTO__  ')).toBeNull()
    expect(sanitizeId('proto')).toBe('proto')
    expect(sanitizeId('constructors')).toBe('constructors')
  })
})

describe('isUnsafeKey', () => {
  it('flags exactly the three proto keys', () => {
    expect(isUnsafeKey('__proto__')).toBe(true)
    expect(isUnsafeKey('constructor')).toBe(true)
    expect(isUnsafeKey('prototype')).toBe(true)
  })

  it('treats ordinary and case-variant property names as safe', () => {
    // JS property names are case-sensitive: an upper-case CONSTRUCTOR is an
    // ordinary own key, not prototype machinery.
    expect(isUnsafeKey('CONSTRUCTOR')).toBe(false)
    expect(isUnsafeKey('name')).toBe(false)
    expect(isUnsafeKey('toString')).toBe(false)
    expect(isUnsafeKey('')).toBe(false)
  })
})

describe('safeAssign', () => {
  it('writes a normal key as an own enumerable writable property', () => {
    const target: Record<string, unknown> = {}
    expect(safeAssign(target, 'env', 'A=1')).toBe(true)
    expect(Object.keys(target)).toEqual(['env'])
    expect(target['env']).toBe('A=1')
    expect(Object.getOwnPropertyDescriptor(target, 'env')).toMatchObject({
      enumerable: true,
      writable: true,
      configurable: true,
    })
  })

  it('refuses proto keys and leaves the shared prototype untouched', () => {
    const target: Record<string, unknown> = {}
    const payload = fromJson('{"polluted":true}')
    expect(safeAssign(target, '__proto__', payload)).toBe(false)
    expect(safeAssign(target, 'constructor', payload)).toBe(false)
    expect(Object.getPrototypeOf(target)).toBe(Object.prototype)
    expect(Object.keys(target)).toEqual([])
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined()
  })

  it('overwrites an existing own key in place', () => {
    const target: Record<string, unknown> = { headers: 'old' }
    expect(safeAssign(target, 'headers', 'new')).toBe(true)
    expect(target['headers']).toBe('new')
    expect(Object.keys(target)).toEqual(['headers'])
  })
})

describe('hasUnsafeKeyDeep', () => {
  it('finds a proto key nested in parsed JSON', () => {
    expect(hasUnsafeKeyDeep(fromJson('{"a":{"b":{"__proto__":{"x":1}}}}'))).toBe(true)
    expect(hasUnsafeKeyDeep(fromJson('{"constructor":{"prototype":{}}}'))).toBe(true)
  })

  it('walks array elements', () => {
    expect(hasUnsafeKeyDeep(fromJson('[{"ok":1},{"prototype":{}}]'))).toBe(true)
    expect(hasUnsafeKeyDeep(fromJson('[{"ok":1},{"fine":2}]'))).toBe(false)
  })

  it('returns false for primitives, null and safe trees', () => {
    expect(hasUnsafeKeyDeep(null)).toBe(false)
    expect(hasUnsafeKeyDeep('__proto__')).toBe(false)
    expect(hasUnsafeKeyDeep(7)).toBe(false)
    expect(hasUnsafeKeyDeep({ command: 'npx', args: ['-y'], env: { A: '1' } })).toBe(false)
  })

  it('stops descending past the documented depth cap', () => {
    // Nine wrappers push the hazardous key to depth 9, past the cap of 8.
    expect(hasUnsafeKeyDeep(nested(9, '{"__proto__":{"x":1}}'))).toBe(false)
    // Eight wrappers keep it reachable.
    expect(hasUnsafeKeyDeep(nested(8, '{"__proto__":{"x":1}}'))).toBe(true)
  })
})
