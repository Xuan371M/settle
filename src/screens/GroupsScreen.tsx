import { useState } from 'react'
import { GROUPS_EMPTY, GROUPS_TITLE, GROUP_DETAIL_BACK } from '../copy'

export default function GroupsScreen() {
  const [openId, setOpenId] = useState<string | null>(null)

  if (openId !== null) {
    return (
      <section className="screen screen-group-detail">
        <button type="button" className="link-back" onClick={() => setOpenId(null)}>
          {GROUP_DETAIL_BACK}
        </button>
        <p className="placeholder">Group detail</p>
      </section>
    )
  }

  return (
    <section className="screen screen-groups">
      <h2 className="screen-title">{GROUPS_TITLE}</h2>
      <p className="placeholder">{GROUPS_EMPTY}</p>
    </section>
  )
}
