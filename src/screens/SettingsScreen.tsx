import { useState } from 'react'
import { useCurrency, type CurrencyState } from '../state/useCurrency'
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
  SETTINGS_RESTORE_BUTTON,
  SETTINGS_TITLE,
} from '../copy'

export type SettingsScreenProps = {
  currency?: CurrencyState
}

export default function SettingsScreen({ currency }: SettingsScreenProps) {
  const internal = useCurrency()
  const currencyState = currency ?? internal
  const [plusActive, setPlusActive] = useState(false)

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
        {plusActive ? (
          <span className="plus-active">{SETTINGS_PLUS_ACTIVE}</span>
        ) : (
          <button type="button" className="primary-button plus-button" onClick={() => setPlusActive(true)}>
            {SETTINGS_PLUS_BUTTON}
          </button>
        )}
        <button type="button" className="ghost-button restore-button" onClick={() => setPlusActive(true)}>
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
