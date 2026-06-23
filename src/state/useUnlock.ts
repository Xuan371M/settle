import { useCallback, useMemo, useState } from 'react'
import { activeStore, type Store } from './store'
import { requestPlus, restorePlus, type UnlockResult } from '../purchase/purchase'

export const UNLOCK_KEY = 'settle.plus'

function readUnlocked(store: Store | null): boolean {
  if (store === null) {
    return false
  }
  return store.getItem(UNLOCK_KEY) === 'true'
}

export type UnlockState = {
  unlocked: boolean
  setUnlocked: (next: boolean) => void
  unlockPlus: () => Promise<UnlockResult>
  restorePurchase: () => Promise<UnlockResult>
}

export type UseUnlockOptions = {
  store?: Store
}

export function useUnlock(options: UseUnlockOptions = {}): UnlockState {
  const store = useMemo(() => activeStore(options.store), [options.store])
  const [unlocked, setUnlockedState] = useState<boolean>(() => readUnlocked(store))

  const setUnlocked = useCallback(
    (next: boolean) => {
      setUnlockedState(next)
      if (store) {
        store.setItem(UNLOCK_KEY, next ? 'true' : 'false')
      }
    },
    [store],
  )

  const unlockPlus = useCallback(async (): Promise<UnlockResult> => {
    const result = await requestPlus()
    if (result === 'granted') {
      setUnlocked(true)
    }
    return result
  }, [setUnlocked])

  const restorePurchase = useCallback(async (): Promise<UnlockResult> => {
    const result = await restorePlus()
    if (result === 'granted') {
      setUnlocked(true)
    }
    return result
  }, [setUnlocked])

  return { unlocked, setUnlocked, unlockPlus, restorePurchase }
}
