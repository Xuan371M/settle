import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { UNLOCK_KEY, useUnlock, type UnlockState } from './useUnlock'
import { setBillingFacade, type BillingFacade } from '../purchase/purchase'
import type { Store } from './store'

function makeStore(seed: Record<string, string> = {}): Store {
  const map = new Map<string, string>(Object.entries(seed))
  return {
    getItem: (key) => (map.has(key) ? (map.get(key) as string) : null),
    setItem: (key, value) => {
      map.set(key, value)
    },
    removeItem: (key) => {
      map.delete(key)
    },
  }
}

let container: HTMLDivElement
let root: Root
let store: Store
let latest: UnlockState | null

function Harness() {
  const state = useUnlock({ store })
  useEffect(() => {
    latest = state
  })
  return null
}

function render() {
  act(() => {
    root.render(<Harness />)
  })
}

beforeEach(() => {
  setBillingFacade(null)
  store = makeStore()
  latest = null
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
  setBillingFacade(null)
})

describe('useUnlock', () => {
  it('starts locked when nothing is stored', () => {
    render()
    expect(latest?.unlocked).toBe(false)
  })

  it('reads a persisted unlock flag on load', () => {
    store = makeStore({ [UNLOCK_KEY]: 'true' })
    render()
    expect(latest?.unlocked).toBe(true)
  })

  it('persists the unlock flag when set directly', () => {
    render()
    act(() => {
      latest?.setUnlocked(true)
    })
    expect(latest?.unlocked).toBe(true)
    expect(store.getItem(UNLOCK_KEY)).toBe('true')
  })

  it('grants and persists when the stub purchase succeeds', async () => {
    render()
    let result = ''
    await act(async () => {
      result = (await latest?.unlockPlus()) ?? ''
    })
    expect(result).toBe('granted')
    expect(latest?.unlocked).toBe(true)
    expect(store.getItem(UNLOCK_KEY)).toBe('true')
  })

  it('grants and persists when the stub restore succeeds', async () => {
    render()
    let result = ''
    await act(async () => {
      result = (await latest?.restorePurchase()) ?? ''
    })
    expect(result).toBe('granted')
    expect(latest?.unlocked).toBe(true)
    expect(store.getItem(UNLOCK_KEY)).toBe('true')
  })

  it('stays locked when a billing facade reports the order failed', async () => {
    const facade: BillingFacade = {
      initialize: async () => true,
      order: async () => false,
      owned: () => false,
      restore: async () => undefined,
    }
    setBillingFacade(facade)
    render()
    let result = ''
    await act(async () => {
      result = (await latest?.unlockPlus()) ?? ''
    })
    expect(result).toBe('failed')
    expect(latest?.unlocked).toBe(false)
    expect(store.getItem(UNLOCK_KEY)).toBeNull()
  })

  it('reports unavailable when a billing facade cannot initialize', async () => {
    const facade: BillingFacade = {
      initialize: async () => false,
      order: async () => true,
      owned: () => true,
      restore: async () => undefined,
    }
    setBillingFacade(facade)
    render()
    let result = ''
    await act(async () => {
      result = (await latest?.restorePurchase()) ?? ''
    })
    expect(result).toBe('unavailable')
    expect(latest?.unlocked).toBe(false)
  })
})
