import { Capacitor } from '@capacitor/core'

export const TEST_BANNER_AD_ID_IOS = 'ca-app-pub-3940256099942544/2934735716'

export const TEST_BANNER_AD_ID_ANDROID = 'ca-app-pub-3940256099942544/6300978111'

export function testBannerAdId(): string {
  return Capacitor.getPlatform() === 'ios' ? TEST_BANNER_AD_ID_IOS : TEST_BANNER_AD_ID_ANDROID
}
