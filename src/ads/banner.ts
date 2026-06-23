import { Capacitor } from '@capacitor/core'
import { testBannerAdId } from './ids'

type AdMobModule = typeof import('@capacitor-community/admob')

let initialized = false
let visible = false
let pending: Promise<void> = Promise.resolve()
let cachedModule: AdMobModule | null = null

function nativeAdsAvailable(): boolean {
  if (!Capacitor.isNativePlatform()) {
    return false
  }
  if (typeof Capacitor.isPluginAvailable !== 'function') {
    return false
  }
  return Capacitor.isPluginAvailable('AdMob')
}

async function loadModule(): Promise<AdMobModule> {
  if (cachedModule === null) {
    cachedModule = await import('@capacitor-community/admob')
  }
  return cachedModule
}

function tabBarOffset(): number {
  if (typeof document === 'undefined') {
    return 0
  }
  const bar = document.querySelector('.tab-bar')
  if (bar === null) {
    return 0
  }
  const height = Math.round(bar.getBoundingClientRect().height)
  return Number.isFinite(height) && height > 0 ? height : 0
}

async function runShow(): Promise<void> {
  const mod = await loadModule()
  if (!initialized) {
    await mod.AdMob.initialize({ initializeForTesting: true })
    initialized = true
  }
  await mod.AdMob.showBanner({
    adId: testBannerAdId(),
    adSize: mod.BannerAdSize.BANNER,
    position: mod.BannerAdPosition.BOTTOM_CENTER,
    margin: tabBarOffset(),
    isTesting: true,
  })
  visible = true
}

async function runRemove(): Promise<void> {
  if (!visible || cachedModule === null) {
    return
  }
  await cachedModule.AdMob.removeBanner()
  visible = false
}

export function showBannerAd(): void {
  if (!nativeAdsAvailable()) {
    return
  }
  pending = pending.then(() => runShow()).catch(() => undefined)
}

export function removeBannerAd(): void {
  if (!nativeAdsAvailable()) {
    return
  }
  pending = pending.then(() => runRemove()).catch(() => undefined)
}
