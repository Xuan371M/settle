import { useCallback, useMemo, useState } from 'react'
import { activeStore, type Store } from './store'

export const CURRENCY_KEY = 'settle.currency'

export const DEFAULT_CURRENCY = '$'

export type UseCurrencyOptions = {
  store?: Store
}

export type CurrencyState = {
  symbol: string
  setSymbol: (next: string) => void
}

function safeSymbol(value: unknown): string {
  return typeof value === 'string' && value.trim() !== '' ? value : DEFAULT_CURRENCY
}

function readSymbol(store: Store | null): string {
  if (store === null) {
    return DEFAULT_CURRENCY
  }
  const raw = store.getItem(CURRENCY_KEY)
  return safeSymbol(raw)
}

export function useCurrency(options: UseCurrencyOptions = {}): CurrencyState {
  const store = useMemo(() => activeStore(options.store), [options.store])
  const [symbol, setSymbolState] = useState<string>(() => readSymbol(store))

  const setSymbol = useCallback(
    (next: string) => {
      const safe = safeSymbol(next)
      setSymbolState(safe)
      if (store) {
        store.setItem(CURRENCY_KEY, safe)
      }
    },
    [store],
  )

  return { symbol, setSymbol }
}
