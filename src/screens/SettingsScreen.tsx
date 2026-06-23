import { useState } from 'react'
import { useCurrency, type CurrencyState } from '../state/useCurrency'
import { useUnlock, type UnlockState } from '../state/useUnlock'
import { formatMoney } from '../logic/money'
import {
  APP_VERSION,
  CURRENCY_OPTIONS,
  SETTINGS_ABOUT_OFFLINE,
  SETTINGS_ABOUT_TITLE,
  SETTINGS_ABOUT_VERSION,
  SETTINGS_CURRENCY_BODY,
  SETTINGS_CURRENCY_TITLE,
  SETTINGS_PLUS_ACTIVE,
  SETTINGS_PLUS_BODY,
  SETTINGS_PLUS_BUTTON,
  SETTINGS_PLUS_TITLE,
  SETTINGS_PLUS_UNAVAILABLE,
  SETTINGS_RESTORE_BUTTON,
  SETTINGS_TITLE,
} from '../copy'

export type SettingsScreenProps = {
  currency?: CurrencyState
  unlock?: UnlockState
}

export default function SettingsScreen({ currency, unlock }: SettingsScreenProps) {
  const internalCurrency = useCurrency()
  const internalUnlock = useUnlock()
  const currencyState = currency ?? internalCurrency
  const unlockState = unlock ?? internalUnlock
  const [plusMessage, setPlusMessage] = useState('')

  function handleUnlock() {
    setPlusMessage('')
    void unlockState.unlockPlus().then((result) => {
      if (result !== 'granted') {
        setPlusMessage(SETTINGS_PLUS_UNAVAILABLE)
      }
    })
  }

  function handleRestore() {
    setPlusMessage('')
    void unlockState.restorePurchase().then((result) => {
      if (result !== 'granted') {
        setPlusMessage(SETTINGS_PLUS_UNAVAILABLE)
      }
    })
  }

  return (
    <section className="screen screen-settings">
      <h2 className="screen-title">{SETTINGS_TITLE}</h2>

      <div className="panel settings-panel">
        <span className="panel-heading">{SETTINGS_CURRENCY_TITLE}</span>
        <p className="settings-body">{SETTINGS_CURRENCY_BODY}</p>
        <div className="seg currency-row">
          {CURRENCY_OPTIONS.map((option) => (
            <button
              type="button"
              key={option.symbol}
              className={
                currencyState.symbol === option.symbol ? 'seg-button currency-on seg-on' : 'seg-button currency-button'
              }
              aria-pressed={currencyState.symbol === option.symbol}
              aria-label={option.label}
              onClick={() => currencyState.setSymbol(option.symbol)}
            >
              <span className="currency-symbol mono">{option.symbol.trim()}</span>
              <span className="currency-sample mono">{formatMoney(1250, option.symbol)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="panel settings-panel plus-panel">
        <span className="panel-heading">{SETTINGS_PLUS_TITLE}</span>
        <p className="settings-body">{SETTINGS_PLUS_BODY}</p>
        {plusMessage.length > 0 ? <p className="settings-body plus-note">{plusMessage}</p> : null}
        {unlockState.unlocked ? (
          <span className="plus-active">{SETTINGS_PLUS_ACTIVE}</span>
        ) : (
          <button type="button" className="primary-button plus-button" onClick={handleUnlock}>
            {SETTINGS_PLUS_BUTTON}
          </button>
        )}
        <button type="button" className="ghost-button restore-button" onClick={handleRestore}>
          {SETTINGS_RESTORE_BUTTON}
        </button>
      </div>

      <div className="panel settings-panel about-panel">
        <span className="panel-heading">{SETTINGS_ABOUT_TITLE}</span>
        <p className="settings-body about-offline">{SETTINGS_ABOUT_OFFLINE}</p>
        <span className="about-version">
          {SETTINGS_ABOUT_VERSION} {APP_VERSION}
        </span>
      </div>
    </section>
  )
}
