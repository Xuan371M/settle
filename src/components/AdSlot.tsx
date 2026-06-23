import { useEffect } from 'react'
import { AD_SLOT_BODY, AD_SLOT_LABEL, AD_SLOT_REMOVE } from '../copy'
import { adsEnabled } from '../purchase/entitlements'
import { removeBannerAd, showBannerAd } from '../ads/banner'

type AdSlotProps = {
  unlocked: boolean
  onRemoveAds?: () => void
}

export default function AdSlot({ unlocked, onRemoveAds }: AdSlotProps) {
  const show = adsEnabled(unlocked)

  useEffect(() => {
    if (!show) {
      removeBannerAd()
      return
    }
    showBannerAd()
    return () => {
      removeBannerAd()
    }
  }, [show])

  if (!show) {
    return null
  }

  return (
    <aside className="ad-slot" aria-label={AD_SLOT_LABEL}>
      <div className="ad-slot-frame">
        <span className="ad-slot-tag">{AD_SLOT_LABEL}</span>
        <span className="ad-slot-body">{AD_SLOT_BODY}</span>
      </div>
      {onRemoveAds !== undefined ? (
        <button type="button" className="ad-slot-remove" onClick={onRemoveAds}>
          {AD_SLOT_REMOVE}
        </button>
      ) : null}
    </aside>
  )
}
