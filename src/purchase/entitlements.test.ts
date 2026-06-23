import { describe, expect, it } from 'vitest'
import { PLUS_PRODUCT_ID, adsEnabled, adsRemoved } from './entitlements'

describe('entitlements', () => {
  it('names the one-time product', () => {
    expect(PLUS_PRODUCT_ID).toBe('settle_plus')
  })

  it('shows ads to free users and hides them once unlocked', () => {
    expect(adsEnabled(false)).toBe(true)
    expect(adsEnabled(true)).toBe(false)
  })

  it('reports ads removed only when unlocked', () => {
    expect(adsRemoved(true)).toBe(true)
    expect(adsRemoved(false)).toBe(false)
  })

  it('treats locked and unlocked as exact inverses', () => {
    expect(adsEnabled(true)).toBe(adsRemoved(false))
    expect(adsEnabled(false)).toBe(adsRemoved(true))
  })
})
