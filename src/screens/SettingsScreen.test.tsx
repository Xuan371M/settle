import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import SettingsScreen from './SettingsScreen'
import { CURRENCY_KEY, useCurrency, type CurrencyState } from '../state/useCurrency'
import { UNLOCK_KEY, useUnlock, type UnlockState } from '../state/useUnlock'
import { setBillingFacade } from '../purchase/purchase'
import type { Store } from '../state/store'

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
let unlock: UnlockState | null

function Harness() {
  const currency = useCurrency({ store })
  const unlockState = useUnlock({ store })
  useEffect(() => {
    latest = currency
    unlock = unlockState
  })
  return <SettingsScreen currency={currency} unlock={unlockState} />
}

beforeEach(() => {
  setBillingFacade(null)
  store = makeStore()
  latest = null
  unlock = null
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

function render() {
  act(() => {
    root.render(<Harness />)
  })
}

function click(node: Element | null) {
  if (node === null) {
    throw new Error('node missing')
  }
  act(() => {
    node.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

async function clickAsync(node: Element | null) {
  if (node === null) {
    throw new Error('node missing')
  }
  await act(async () => {
    node.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

describe('SettingsScreen', () => {
  it('renders the about copy with the offline promise', () => {
    render()
    expect(container.querySelector('.about-offline')?.textContent).toBe(
      'Settle is an offline group expense splitter. No accounts, no bank linking, nothing leaves your device.',
    )
  })

  it('renders currency options and marks the dollar default', () => {
    render()
    const buttons = container.querySelectorAll('.currency-row .seg-button')
    expect(buttons.length).toBeGreaterThan(1)
    expect(container.querySelector('.currency-row .currency-on')).not.toBeNull()
  })

  it('persists a chosen currency symbol', () => {
    render()
    const euro = Array.from(container.querySelectorAll('.currency-row .seg-button')).find(
      (node) => node.getAttribute('aria-label') === 'Euro',
    )
    click(euro ?? null)
    expect(latest?.symbol).toBe('EUR ')
    expect(store.getItem(CURRENCY_KEY)).toBe('EUR ')
  })

  it('activates Settle Plus when the remove ads button is clicked', async () => {
    render()
    await clickAsync(container.querySelector('.plus-button'))
    expect(container.querySelector('.plus-active')).not.toBeNull()
    expect(container.querySelector('.plus-button')).toBeNull()
    expect(unlock?.unlocked).toBe(true)
    expect(store.getItem(UNLOCK_KEY)).toBe('true')
  })

  it('activates Settle Plus when restore succeeds', async () => {
    render()
    await clickAsync(container.querySelector('.restore-button'))
    expect(container.querySelector('.plus-active')).not.toBeNull()
    expect(unlock?.unlocked).toBe(true)
  })

  it('shows a restore button', () => {
    render()
    expect(container.querySelector('.restore-button')).not.toBeNull()
  })

  it('shows an unavailable note when the store rejects the purchase', async () => {
    setBillingFacade({
      initialize: async () => true,
      order: async () => false,
      owned: () => false,
      restore: async () => undefined,
    })
    render()
    await clickAsync(container.querySelector('.plus-button'))
    expect(container.querySelector('.plus-note')?.textContent).toBe(
      'The store is not available right now. Try again in a moment.',
    )
    expect(container.querySelector('.plus-active')).toBeNull()
  })
})
