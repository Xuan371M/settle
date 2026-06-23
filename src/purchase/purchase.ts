import { Capacitor } from '@capacitor/core'
import { PLUS_PRODUCT_ID } from './entitlements'

export type UnlockResult = 'granted' | 'unavailable' | 'failed'

export type BillingFacade = {
  initialize: () => Promise<boolean>
  order: () => Promise<boolean>
  owned: () => boolean
  restore: () => Promise<void>
}

let facadeOverride: BillingFacade | null = null

export function setBillingFacade(facade: BillingFacade | null): void {
  facadeOverride = facade
}

type PurchaseModule = typeof import('capacitor-plugin-cdv-purchase')
type StorePlatform = (typeof import('capacitor-plugin-cdv-purchase').Platform)[keyof typeof import('capacitor-plugin-cdv-purchase').Platform]

function storePlatform(plugin: PurchaseModule): StorePlatform {
  if (Capacitor.getPlatform() === 'ios') {
    return plugin.Platform.APPLE_APPSTORE
  }
  return plugin.Platform.GOOGLE_PLAY
}

async function createNativeFacade(): Promise<BillingFacade> {
  const plugin = await import('capacitor-plugin-cdv-purchase')
  const store = plugin.store
  const platform = storePlatform(plugin)
  let initialized = false
  let initializing: Promise<boolean> | null = null

  const ensureInitialized = (): Promise<boolean> => {
    if (initialized) {
      return Promise.resolve(true)
    }
    if (initializing !== null) {
      return initializing
    }
    initializing = (async () => {
      try {
        store.register([
          {
            id: PLUS_PRODUCT_ID,
            type: plugin.ProductType.NON_CONSUMABLE,
            platform,
          },
        ])
        store
          .when()
          .approved((transaction) => {
            void transaction.finish()
          })
        const errors = await store.initialize([platform])
        if (errors.length > 0) {
          initializing = null
          return false
        }
        initialized = true
        return true
      } catch {
        initializing = null
        return false
      }
    })()
    return initializing
  }

  return {
    initialize: ensureInitialized,
    order: async () => {
      const product = store.get(PLUS_PRODUCT_ID, platform)
      const offer = product?.getOffer()
      if (offer === undefined) {
        return false
      }
      const error = await offer.order()
      return error === undefined
    },
    owned: () => store.owned(PLUS_PRODUCT_ID),
    restore: async () => {
      await store.restorePurchases()
    },
  }
}

function nativeStoreAvailable(): boolean {
  if (!Capacitor.isNativePlatform()) {
    return false
  }
  if (typeof Capacitor.isPluginAvailable !== 'function') {
    return false
  }
  return Capacitor.isPluginAvailable('PurchasePlugin')
}

async function resolveFacade(): Promise<BillingFacade | null> {
  if (facadeOverride !== null) {
    return facadeOverride
  }
  if (!nativeStoreAvailable()) {
    return null
  }
  return createNativeFacade()
}

export async function requestPlus(): Promise<UnlockResult> {
  const facade = await resolveFacade()
  if (facade === null) {
    return 'granted'
  }
  const ready = await facade.initialize()
  if (!ready) {
    return 'unavailable'
  }
  const ordered = await facade.order()
  if (!ordered) {
    return 'failed'
  }
  return facade.owned() ? 'granted' : 'failed'
}

export async function restorePlus(): Promise<UnlockResult> {
  const facade = await resolveFacade()
  if (facade === null) {
    return 'granted'
  }
  const ready = await facade.initialize()
  if (!ready) {
    return 'unavailable'
  }
  await facade.restore()
  return facade.owned() ? 'granted' : 'failed'
}

export const PLUS_PRODUCT = PLUS_PRODUCT_ID
