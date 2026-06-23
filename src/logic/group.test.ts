import { describe, expect, it } from 'vitest'
import {
  colorKeyForIndex,
  initials,
  isMemberColorKey,
  MEMBER_COLORS,
  memberColor,
} from './group'

describe('MEMBER_COLORS', () => {
  it('offers eight distinct vivid keys', () => {
    expect(MEMBER_COLORS.length).toBe(8)
    const keys = new Set(MEMBER_COLORS.map((color) => color.key))
    expect(keys.size).toBe(8)
  })

  it('uses ascii hex values', () => {
    for (const color of MEMBER_COLORS) {
      expect(color.value.startsWith('#')).toBe(true)
    }
  })
})

describe('isMemberColorKey', () => {
  it('accepts a known key', () => {
    expect(isMemberColorKey('m-coral')).toBe(true)
  })

  it('rejects an unknown value', () => {
    expect(isMemberColorKey('m-none')).toBe(false)
    expect(isMemberColorKey(7)).toBe(false)
  })
})

describe('memberColor', () => {
  it('returns the matching color', () => {
    expect(memberColor('m-teal').label).toBe('Teal')
  })

  it('falls back to the first color for an unknown key', () => {
    expect(memberColor('nope')).toEqual(MEMBER_COLORS[0])
  })
})

describe('colorKeyForIndex', () => {
  it('cycles through the palette by index', () => {
    expect(colorKeyForIndex(0)).toBe('m-coral')
    expect(colorKeyForIndex(1)).toBe('m-marigold')
  })

  it('wraps past the end of the palette', () => {
    expect(colorKeyForIndex(8)).toBe('m-coral')
    expect(colorKeyForIndex(9)).toBe('m-marigold')
  })

  it('guards a negative or non finite index', () => {
    expect(colorKeyForIndex(-1)).toBe(MEMBER_COLORS[MEMBER_COLORS.length - 1].key)
    expect(colorKeyForIndex(Number.NaN)).toBe('m-coral')
  })
})

describe('initials', () => {
  it('takes one letter from each of two names', () => {
    expect(initials('Ana Diaz')).toBe('AD')
  })

  it('takes two letters from a single name', () => {
    expect(initials('Ben')).toBe('BE')
  })

  it('uses the first and last of three names', () => {
    expect(initials('Mary Jane Watson')).toBe('MW')
  })

  it('returns a placeholder for an empty name', () => {
    expect(initials('   ')).toBe('?')
    expect(initials('')).toBe('?')
  })
})
