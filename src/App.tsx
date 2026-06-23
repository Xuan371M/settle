import { useState } from 'react'
import './fonts.css'
import './App.css'
import { APP_NAME, APP_TAGLINE, NAV_GROUPS, NAV_SETTINGS } from './copy'
import GroupsScreen from './screens/GroupsScreen'
import SettingsScreen from './screens/SettingsScreen'
import { useUnlock } from './state/useUnlock'

type Tab = 'groups' | 'settings'

const TABS: { id: Tab; label: string }[] = [
  { id: 'groups', label: NAV_GROUPS },
  { id: 'settings', label: NAV_SETTINGS },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('groups')
  const unlock = useUnlock()

  return (
    <div className="app">
      <header className="app-bar">
        <span className="app-name">{APP_NAME}</span>
        <span className="app-tagline">{APP_TAGLINE}</span>
      </header>

      <main className="app-main">
        {tab === 'groups' ? (
          <GroupsScreen unlocked={unlock.unlocked} onRemoveAds={() => setTab('settings')} />
        ) : null}
        {tab === 'settings' ? <SettingsScreen unlock={unlock} /> : null}
      </main>

      <nav className="tab-bar">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'tab tab-active' : 'tab'}
            aria-pressed={tab === item.id}
            onClick={() => setTab(item.id)}
          >
            <span className="tab-label">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
