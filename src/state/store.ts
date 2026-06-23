export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function activeStore(store?: Store): Store | null {
  if (store !== undefined) {
    return store
  }
  if (typeof localStorage === 'undefined') {
    return null
  }
  return localStorage
}

export function readJson<T>(store: Store, key: string): T | null {
  const raw = store.getItem(key)
  if (raw === null) {
    return null
  }
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function writeJson(store: Store, key: string, value: unknown): void {
  store.setItem(key, JSON.stringify(value))
}
