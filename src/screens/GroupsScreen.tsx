import { useState } from 'react'
import { useGroups, type GroupsState } from '../state/useGroups'
import { useCurrency, type CurrencyState } from '../state/useCurrency'
import { colorKeyForIndex, initials, memberColor } from '../logic/group'
import { netBalances } from '../logic/balances'
import { formatAbsMoney } from '../logic/money'
import { balanceSign } from '../logic/format'
import GroupDetail from '../components/GroupDetail'
import AdSlot from '../components/AdSlot'
import {
  BALANCE_OWED,
  BALANCE_OWES,
  BALANCE_SETTLED,
  GROUPS_CANCEL_BUTTON,
  GROUPS_CREATE_BUTTON,
  GROUPS_EMPTY,
  GROUPS_MEMBER_ADD,
  GROUPS_MEMBER_PLACEHOLDER,
  GROUPS_MEMBERS_LABEL,
  GROUPS_NAME_LABEL,
  GROUPS_NAME_PLACEHOLDER,
  GROUPS_NEW_BUTTON,
  GROUPS_REMOVE_NAME,
  GROUPS_TITLE,
  GROUP_YOUR_BALANCE,
} from '../copy'

export type GroupsScreenProps = {
  groups?: GroupsState
  currency?: CurrencyState
  unlocked?: boolean
  onRemoveAds?: () => void
}

function YourBalance({ amount, symbol }: { amount: number; symbol: string }) {
  const sign = balanceSign(amount)
  const word = sign === 'positive' ? BALANCE_OWED : sign === 'negative' ? BALANCE_OWES : BALANCE_SETTLED
  return (
    <span className={'card-balance balance-' + sign}>
      <span className="card-balance-word">{word}</span>
      {sign === 'zero' ? null : <span className="card-balance-amount mono">{formatAbsMoney(amount, symbol)}</span>}
    </span>
  )
}

export default function GroupsScreen({ groups, currency, unlocked = false, onRemoveAds }: GroupsScreenProps) {
  const internalGroups = useGroups()
  const internalCurrency = useCurrency()
  const state = groups ?? internalGroups
  const currencyState = currency ?? internalCurrency

  const [openId, setOpenId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [memberName, setMemberName] = useState('')
  const [memberNames, setMemberNames] = useState<string[]>([])

  if (openId !== null) {
    return (
      <GroupDetail
        groupId={openId}
        state={state}
        symbol={currencyState.symbol}
        onBack={() => setOpenId(null)}
        onDeleted={() => setOpenId(null)}
      />
    )
  }

  const resetAdd = () => {
    setAdding(false)
    setName('')
    setMemberName('')
    setMemberNames([])
  }

  const stageMember = () => {
    const trimmed = memberName.trim()
    if (trimmed === '') {
      return
    }
    setMemberNames((current) => [...current, trimmed])
    setMemberName('')
  }

  const createGroup = () => {
    if (name.trim() === '') {
      return
    }
    const group = state.addGroup({
      name,
      currencySymbol: currencyState.symbol,
      memberNames,
    })
    resetAdd()
    setOpenId(group.id)
  }

  return (
    <section className="screen screen-groups">
      <div className="screen-head">
        <h2 className="screen-title">{GROUPS_TITLE}</h2>
        {adding ? null : (
          <button type="button" className="primary-button new-group" onClick={() => setAdding(true)}>
            {GROUPS_NEW_BUTTON}
          </button>
        )}
      </div>

      {adding ? (
        <form
          className="add-group"
          onSubmit={(event) => {
            event.preventDefault()
            createGroup()
          }}
        >
          <label className="field">
            <span className="field-label">{GROUPS_NAME_LABEL}</span>
            <input
              className="group-name-input"
              type="text"
              value={name}
              placeholder={GROUPS_NAME_PLACEHOLDER}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <div className="field">
            <span className="field-label">{GROUPS_MEMBERS_LABEL}</span>
            <div className="member-add">
              <input
                className="member-input"
                type="text"
                value={memberName}
                placeholder={GROUPS_MEMBER_PLACEHOLDER}
                aria-label={GROUPS_MEMBERS_LABEL}
                onChange={(event) => setMemberName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    stageMember()
                  }
                }}
              />
              <button type="button" className="member-add-button" onClick={stageMember}>
                {GROUPS_MEMBER_ADD}
              </button>
            </div>
          </div>
          {memberNames.length > 0 ? (
            <ul className="staged-members">
              {memberNames.map((entry, index) => (
                <li className="staged-member" key={index}>
                  <span
                    className="member-chip"
                    style={{ backgroundColor: memberColor(colorKeyForIndex(index)).value }}
                    aria-hidden="true"
                  >
                    {initials(entry)}
                  </span>
                  <span className="staged-name">{entry}</span>
                  <button
                    type="button"
                    className="staged-remove"
                    aria-label={GROUPS_REMOVE_NAME + ' ' + entry}
                    onClick={() => setMemberNames((current) => current.filter((_, i) => i !== index))}
                  >
                    {GROUPS_REMOVE_NAME}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="form-actions">
            <button type="submit" className="primary-button create-group">
              {GROUPS_CREATE_BUTTON}
            </button>
            <button type="button" className="ghost-button" onClick={resetAdd}>
              {GROUPS_CANCEL_BUTTON}
            </button>
          </div>
        </form>
      ) : null}

      {state.groups.length === 0 && !adding ? (
        <p className="placeholder">{GROUPS_EMPTY}</p>
      ) : (
        <ul className="group-list">
          {state.groups.map((group) => {
            const groupMembers = state.groupMembers(group.id)
            const expenses = state.groupExpenses(group.id)
            const balances = netBalances(group.memberIds, expenses)
            const yourId = group.memberIds.length > 0 ? group.memberIds[0] : ''
            const yourNet = yourId !== '' ? balances[yourId] ?? 0 : 0
            return (
              <li key={group.id}>
                <button type="button" className="group-card" onClick={() => setOpenId(group.id)}>
                  <span className="group-card-head">
                    <span className="group-card-name">{group.name}</span>
                    <span className="group-dots" aria-hidden="true">
                      {groupMembers.map((member) => (
                        <span
                          className="group-dot"
                          key={member.id}
                          style={{ backgroundColor: memberColor(member.colorKey).value }}
                        />
                      ))}
                    </span>
                  </span>
                  <span className="group-card-foot">
                    <span className="group-card-label">{GROUP_YOUR_BALANCE}</span>
                    {groupMembers.length > 0 ? (
                      <YourBalance amount={yourNet} symbol={group.currencySymbol} />
                    ) : (
                      <span className="card-balance balance-zero">
                        <span className="card-balance-word">{BALANCE_SETTLED}</span>
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <AdSlot unlocked={unlocked} onRemoveAds={onRemoveAds} />
    </section>
  )
}
