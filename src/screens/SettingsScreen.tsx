import { SETTINGS_ABOUT_OFFLINE, SETTINGS_ABOUT_TITLE, SETTINGS_TITLE } from '../copy'

export default function SettingsScreen() {
  return (
    <section className="screen screen-settings">
      <h2 className="screen-title">{SETTINGS_TITLE}</h2>
      <div className="panel">
        <span className="panel-heading">{SETTINGS_ABOUT_TITLE}</span>
        <p className="placeholder">{SETTINGS_ABOUT_OFFLINE}</p>
      </div>
    </section>
  )
}
