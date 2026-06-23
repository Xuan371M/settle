import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CURRENCY_KEY, DEFAULT_CURRENCY, useCurrency, type CurrencyState } from './useCurrency'
import type { Store } from './store'

function makeStore(): Store {
  const map = new Map<string, string>()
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
let latest: CurrencyState | null

function Probe() {
  const currency = useCurrency({ store })
  useEffect(() => {
    latest = currency
  })
  return null
}

beforeEach(() => {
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
})

function mount() {
  act(() => {
    root.render(<Probe />)
  })
}

function state(): CurrencyState {
  if (latest === null) {
    throw new Error('state not ready')
  }
  return latest
}

describe('useCurrency', () => {
  it('defaults to the dollar symbol', () => {
    mount()
    expect(state().symbol).toBe(DEFAULT_CURRENCY)
  })

  it('reads a stored symbol on mount', () => {
    store.setItem(CURRENCY_KEY, 'GBP ')
    mount()
    expect(state().symbol).toBe('GBP ')
  })

  it('persists a new symbol', () => {
    mount()
    act(() => {
      state().setSymbol('JPY ')
    })
    expect(state().symbol).toBe('JPY ')
    expect(store.getItem(CURRENCY_KEY)).toBe('JPY ')
  })

  it('falls back to the default for a blank symbol', () => {
    mount()
    act(() => {
      state().setSymbol('   ')
    })
    expect(state().symbol).toBe(DEFAULT_CURRENCY)
  })
})
