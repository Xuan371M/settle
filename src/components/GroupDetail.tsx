import { useMemo, useState } from 'react'
import type { GroupsState } from '../state/useGroups'
import type { Expense, Member, Split, SplitType } from '../logic/group'
import { initials, memberColor } from '../logic/group'
import { parseAmountToCents, formatMoney } from '../logic/money'
import { splitExpense } from '../logic/split'
import SettleUpFlow from './SettleUpFlow'
import {
  ADD_EXPENSE_AMOUNT_LABEL,
  ADD_EXPENSE_AMOUNT_PLACEHOLDER,
  ADD_EXPENSE_CANCEL,
  ADD_EXPENSE_DESC_LABEL,
  ADD_EXPENSE_DESC_PLACEHOLDER,
  ADD_EXPENSE_EXACT_LABEL,
  ADD_EXPENSE_PAYER_LABEL,
  ADD_EXPENSE_SAVE,
  ADD_EXPENSE_SHARES_LABEL,
  ADD_EXPENSE_SPLIT_LABEL,
  ADD_EXPENSE_TITLE,
  ADD_EXPENSE_TYPE_EQUAL,
  ADD_EXPENSE_TYPE_EXACT,
  ADD_EXPENSE_TYPE_LABEL,
  ADD_EXPENSE_TYPE_SHARES,
  ADD_EXPENSE_UPDATE,
  EXPENSE_EDIT,
  EXPENSE_PAID_BY,
  EXPENSE_REMOVE,
  EXPENSE_SPLIT_AMONG,
  GROUP_DELETE_BUTTON,
  GROUP_DETAIL_BACK,
  GROUP_EXPENSES_EMPTY,
  GROUP_EXPENSES_TITLE,
  GROUP_MEMBERS_TITLE,
  GROUP_MEMBER_ADD,
  GROUP_MEMBER_REMOVE,
  GROUP_NO_MEMBERS,
  GROUPS_MEMBER_PLACEHOLDER,
} from '../copy'

const SPLIT_TYPES: { type: SplitType; label: string }[] = [
  { type: 'equal', label: ADD_EXPENSE_TYPE_EQUAL },
  { type: 'shares', label: ADD_EXPENSE_TYPE_SHARES },
  { type: 'exact', label: ADD_EXPENSE_TYPE_EXACT },
]

export type GroupDetailProps = {
  groupId: string
  state: GroupsState
  symbol?: string
  onBack: () => void
  onDeleted: () => void
}

function buildSplit(
  type: SplitType,
  among: string[],
  shareText: Record<string, string>,
  exactText: Record<string, string>,
): Split {
  const split: Split = { type, among }
  if (type === 'shares') {
    const shares: Record<string, number> = {}
    for (const id of among) {
      const raw = Number((shareText[id] ?? '').replace(/[^0-9.]/g, ''))
      shares[id] = Number.isFinite(raw) && raw > 0 ? raw : 1
    }
    split.shares = shares
  }
  if (type === 'exact') {
    const exact: Record<string, number> = {}
    for (const id of among) {
      exact[id] = parseAmountToCents(exactText[id] ?? '')
    }
    split.exact = exact
  }
  return split
}

function whoLabel(members: Member[], among: string[]): string {
  const names: string[] = []
  for (const id of among) {
    const found = members.find((member) => member.id === id)
    if (found) {
      names.push(found.name)
    }
  }
  if (names.length === 0) {
    return ''
  }
  return names.join(', ')
}

export default function GroupDetail({ groupId, state, symbol = '$', onBack, onDeleted }: GroupDetailProps) {
  const group = state.groups.find((entry) => entry.id === groupId)
  const members = state.groupMembers(groupId)
  const expenses = useMemo(
    () => [...state.groupExpenses(groupId)].reverse(),
    [state, groupId],
  )
  const activeSymbol = group ? group.currencySymbol : symbol

  const [memberName, setMemberName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [payerId, setPayerId] = useState('')
  const [among, setAmong] = useState<string[]>([])
  const [splitType, setSplitType] = useState<SplitType>('equal')
  const [shareText, setShareText] = useState<Record<string, string>>({})
  const [exactText, setExactText] = useState<Record<string, string>>({})

  if (group === undefined) {
    return (
      <section className="screen screen-group-detail">
        <button type="button" className="link-back" onClick={onBack}>
          {GROUP_DETAIL_BACK}
        </button>
      </section>
    )
  }

  const resetForm = () => {
    setEditingId(null)
    setDesc('')
    setAmount('')
    setPayerId(members.length > 0 ? members[0].id : '')
    setAmong(members.map((member) => member.id))
    setSplitType('equal')
    setShareText({})
    setExactText({})
  }

  const effectivePayer = payerId !== '' ? payerId : members.length > 0 ? members[0].id : ''
  const effectiveAmong = among.length > 0 ? among : members.map((member) => member.id)

  const toggleAmong = (id: string) => {
    setAmong((current) => {
      const base = current.length > 0 ? current : members.map((member) => member.id)
      if (base.includes(id)) {
        return base.filter((entry) => entry !== id)
      }
      return [...base, id]
    })
  }

  const startEdit = (expense: Expense) => {
    setEditingId(expense.id)
    setDesc(expense.description)
    setAmount(formatMoney(expense.amountCents, '').trim())
    setPayerId(expense.payerId)
    setAmong(expense.split.among)
    setSplitType(expense.split.type)
    const shares: Record<string, string> = {}
    if (expense.split.shares) {
      for (const id of Object.keys(expense.split.shares)) {
        shares[id] = String(expense.split.shares[id])
      }
    }
    setShareText(shares)
    const exact: Record<string, string> = {}
    if (expense.split.exact) {
      for (const id of Object.keys(expense.split.exact)) {
        exact[id] = formatMoney(expense.split.exact[id], '').trim()
      }
    }
    setExactText(exact)
  }

  const submit = () => {
    const amountCents = parseAmountToCents(amount)
    if (amountCents <= 0 || members.length === 0) {
      return
    }
    const orderedAmong = members.map((member) => member.id).filter((id) => effectiveAmong.includes(id))
    if (orderedAmong.length === 0) {
      return
    }
    const split = buildSplit(splitType, orderedAmong, shareText, exactText)
    if (editingId !== null) {
      state.editExpense(editingId, {
        description: desc,
        amountCents,
        payerId: effectivePayer,
        split,
      })
    } else {
      state.addExpense({
        groupId,
        description: desc,
        amountCents,
        payerId: effectivePayer,
        split,
      })
    }
    resetForm()
  }

  const addMember = () => {
    if (memberName.trim() === '') {
      return
    }
    state.addMember(groupId, memberName)
    setMemberName('')
  }

  return (
    <section className="screen screen-group-detail">
      <button type="button" className="link-back" onClick={onBack}>
        {GROUP_DETAIL_BACK}
      </button>

      <header className="detail-head">
        <h2 className="detail-title">{group.name}</h2>
      </header>

      <div className="panel panel-members">
        <span className="panel-heading">{GROUP_MEMBERS_TITLE}</span>
        <ul className="member-list">
          {members.map((member) => (
            <li className="member-entry" key={member.id}>
              <span
                className="member-chip"
                style={{ backgroundColor: memberColor(member.colorKey).value }}
                aria-hidden="true"
              >
                {initials(member.name)}
              </span>
              <span className="member-name">{member.name}</span>
              <button
                type="button"
                className="member-remove"
                aria-label={GROUP_MEMBER_REMOVE + ' ' + member.name}
                onClick={() => state.removeMember(groupId, member.id)}
              >
                {EXPENSE_REMOVE}
              </button>
            </li>
          ))}
        </ul>
        <div className="member-add">
          <input
            className="member-input"
            type="text"
            value={memberName}
            placeholder={GROUPS_MEMBER_PLACEHOLDER}
            aria-label={GROUP_MEMBER_ADD}
            onChange={(event) => setMemberName(event.target.value)}
          />
          <button type="button" className="member-add-button" onClick={addMember}>
            {GROUP_MEMBER_ADD}
          </button>
        </div>
      </div>

      {members.length === 0 ? (
        <p className="detail-empty">{GROUP_NO_MEMBERS}</p>
      ) : (
        <form
          className="add-expense"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <span className="panel-heading">{ADD_EXPENSE_TITLE}</span>
          <label className="field">
            <span className="field-label">{ADD_EXPENSE_DESC_LABEL}</span>
            <input
              className="desc-input"
              type="text"
              value={desc}
              placeholder={ADD_EXPENSE_DESC_PLACEHOLDER}
              onChange={(event) => setDesc(event.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">{ADD_EXPENSE_AMOUNT_LABEL}</span>
            <span className="field-input">
              <span className="field-affix">{activeSymbol}</span>
              <input
                className="amount-input"
                inputMode="decimal"
                type="text"
                value={amount}
                placeholder={ADD_EXPENSE_AMOUNT_PLACEHOLDER}
                onChange={(event) => setAmount(event.target.value)}
              />
            </span>
          </label>

          <div className="field">
            <span className="field-label">{ADD_EXPENSE_PAYER_LABEL}</span>
            <div className="chip-row payer-row">
              {members.map((member) => (
                <button
                  type="button"
                  key={member.id}
                  className={
                    effectivePayer === member.id ? 'member-chip chip-pick chip-on' : 'member-chip chip-pick'
                  }
                  style={{ backgroundColor: memberColor(member.colorKey).value }}
                  aria-pressed={effectivePayer === member.id}
                  aria-label={EXPENSE_PAID_BY + ' ' + member.name}
                  onClick={() => setPayerId(member.id)}
                >
                  {initials(member.name)}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">{ADD_EXPENSE_SPLIT_LABEL}</span>
            <div className="chip-row split-row">
              {members.map((member) => {
                const on = effectiveAmong.includes(member.id)
                return (
                  <button
                    type="button"
                    key={member.id}
                    className={on ? 'member-chip chip-pick chip-on' : 'member-chip chip-pick chip-off'}
                    style={{ backgroundColor: memberColor(member.colorKey).value }}
                    aria-pressed={on}
                    aria-label={EXPENSE_SPLIT_AMONG + ' ' + member.name}
                    onClick={() => toggleAmong(member.id)}
                  >
                    {initials(member.name)}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="field">
            <span className="field-label">{ADD_EXPENSE_TYPE_LABEL}</span>
            <div className="seg split-type">
              {SPLIT_TYPES.map((option) => (
                <button
                  type="button"
                  key={option.type}
                  className={splitType === option.type ? 'seg-button seg-on' : 'seg-button'}
                  aria-pressed={splitType === option.type}
                  onClick={() => setSplitType(option.type)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {splitType === 'shares' ? (
            <div className="field weight-grid">
              <span className="field-label">{ADD_EXPENSE_SHARES_LABEL}</span>
              {members
                .filter((member) => effectiveAmong.includes(member.id))
                .map((member) => (
                  <label className="weight-row" key={member.id}>
                    <span className="weight-name">{member.name}</span>
                    <input
                      className="shares-input"
                      inputMode="numeric"
                      type="text"
                      value={shareText[member.id] ?? ''}
                      placeholder="1"
                      aria-label={ADD_EXPENSE_SHARES_LABEL + ' ' + member.name}
                      onChange={(event) =>
                        setShareText((current) => ({ ...current, [member.id]: event.target.value }))
                      }
                    />
                  </label>
                ))}
            </div>
          ) : null}

          {splitType === 'exact' ? (
            <div className="field weight-grid">
              <span className="field-label">{ADD_EXPENSE_EXACT_LABEL}</span>
              {members
                .filter((member) => effectiveAmong.includes(member.id))
                .map((member) => (
                  <label className="weight-row" key={member.id}>
                    <span className="weight-name">{member.name}</span>
                    <input
                      className="exact-input"
                      inputMode="decimal"
                      type="text"
                      value={exactText[member.id] ?? ''}
                      placeholder="0.00"
                      aria-label={ADD_EXPENSE_EXACT_LABEL + ' ' + member.name}
                      onChange={(event) =>
                        setExactText((current) => ({ ...current, [member.id]: event.target.value }))
                      }
                    />
                  </label>
                ))}
            </div>
          ) : null}

          <div className="form-actions">
            <button type="submit" className="primary-button save-expense">
              {editingId !== null ? ADD_EXPENSE_UPDATE : ADD_EXPENSE_SAVE}
            </button>
            {editingId !== null ? (
              <button type="button" className="ghost-button" onClick={resetForm}>
                {ADD_EXPENSE_CANCEL}
              </button>
            ) : null}
          </div>
        </form>
      )}

      <div className="panel panel-expenses">
        <span className="panel-heading">{GROUP_EXPENSES_TITLE}</span>
        {expenses.length === 0 ? (
          <p className="expenses-empty">{GROUP_EXPENSES_EMPTY}</p>
        ) : (
          <ul className="expense-list">
            {expenses.map((expense) => {
              const payer = members.find((member) => member.id === expense.payerId)
              const payerColor = payer ? memberColor(payer.colorKey).value : memberColor('m-coral').value
              const owed = splitExpense(expense.amountCents, expense.split)
              const sharedIds = Object.keys(owed)
              return (
                <li className="expense-row" key={expense.id}>
                  <span className="expense-tag" style={{ backgroundColor: payerColor }} aria-hidden="true" />
                  <div className="expense-main">
                    <span className="expense-desc">{expense.description}</span>
                    <span className="expense-meta">
                      {EXPENSE_PAID_BY} {payer ? payer.name : 'Member'} {String.fromCharCode(183)}{' '}
                      {whoLabel(members, sharedIds)}
                    </span>
                  </div>
                  <span className="expense-amount mono">{formatMoney(expense.amountCents, activeSymbol)}</span>
                  <div className="expense-actions">
                    <button
                      type="button"
                      className="expense-edit"
                      aria-label={EXPENSE_EDIT + ' ' + expense.description}
                      onClick={() => startEdit(expense)}
                    >
                      {EXPENSE_EDIT}
                    </button>
                    <button
                      type="button"
                      className="expense-remove"
                      aria-label={EXPENSE_REMOVE + ' ' + expense.description}
                      onClick={() => state.removeExpense(expense.id)}
                    >
                      {EXPENSE_REMOVE}
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <SettleUpFlow members={members} expenses={state.groupExpenses(groupId)} symbol={activeSymbol} />

      <button
        type="button"
        className="danger-button delete-group"
        onClick={() => {
          state.removeGroup(groupId)
          onDeleted()
        }}
      >
        {GROUP_DELETE_BUTTON}
      </button>
    </section>
  )
}
