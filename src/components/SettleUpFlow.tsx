import { useEffect, useRef, useState } from 'react'
import type { Member } from '../logic/group'
import { initials, memberColor } from '../logic/group'
import type { Expense } from '../logic/group'
import { netBalances } from '../logic/balances'
import { minimalTransfers } from '../logic/settle'
import { formatAbsMoney } from '../logic/money'
import { balanceSign } from '../logic/format'
import {
  BALANCE_OWED,
  BALANCE_OWES,
  BALANCE_SETTLED,
  GROUP_SETTLE_TITLE,
  SETTLE_ALL_SETTLED,
  SETTLE_ALL_SETTLED_BODY,
  SETTLE_PAYS,
} from '../copy'

const COUNT_MS = 520

const STAGGER_MS = 90

export type SettleUpFlowProps = {
  members: Member[]
  expenses: Expense[]
  symbol?: string
  reduced?: boolean
}

function detectReduced(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function nameOfMember(members: Member[], id: string): string {
  const found = members.find((member) => member.id === id)
  return found ? found.name : 'Member'
}

function memberKey(members: Member[], id: string): string {
  const found = members.find((member) => member.id === id)
  return found ? found.colorKey : 'm-coral'
}

function useSystemReduced(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => detectReduced())

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = () => setReduced(query.matches)
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', handler)
      return () => query.removeEventListener('change', handler)
    }
    return undefined
  }, [])

  return reduced
}

function useReduced(override?: boolean): boolean {
  const system = useSystemReduced()
  return override !== undefined ? override : system
}

function useCountUp(target: number, reduced: boolean, signature: string): number {
  const animatable =
    !reduced && typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
  const [value, setValue] = useState<number>(animatable ? 0 : target)
  const [seenKey, setSeenKey] = useState<string>(signature)
  const frame = useRef<number | null>(null)

  if (signature !== seenKey) {
    setSeenKey(signature)
    setValue(animatable ? 0 : target)
  }

  useEffect(() => {
    if (!animatable) {
      return
    }
    const start = typeof performance !== 'undefined' ? performance.now() : 0
    const run = (timestamp: number) => {
      const elapsed = timestamp - start
      const ratio = elapsed >= COUNT_MS ? 1 : elapsed / COUNT_MS
      const eased = 1 - (1 - ratio) * (1 - ratio)
      setValue(Math.round(target * eased))
      if (ratio < 1) {
        frame.current = window.requestAnimationFrame(run)
      }
    }
    frame.current = window.requestAnimationFrame(run)
    return () => {
      if (frame.current !== null) {
        window.cancelAnimationFrame(frame.current)
        frame.current = null
      }
    }
  }, [target, animatable, signature])

  return animatable ? value : target
}

type BalanceRowProps = {
  member: Member
  amount: number
  symbol: string
  reduced: boolean
  signature: string
}

function BalanceRow({ member, amount, symbol, reduced, signature }: BalanceRowProps) {
  const shown = useCountUp(amount, reduced, signature + ':' + member.id)
  const sign = balanceSign(amount)
  const color = memberColor(member.colorKey).value
  const label = sign === 'positive' ? BALANCE_OWED : sign === 'negative' ? BALANCE_OWES : BALANCE_SETTLED
  return (
    <li className={'balance-row balance-' + sign}>
      <span className="member-chip" style={{ backgroundColor: color }} aria-hidden="true">
        {initials(member.name)}
      </span>
      <span className="balance-name">{member.name}</span>
      <span className="balance-detail">
        <span className="balance-word">{label}</span>
        {sign === 'zero' ? null : (
          <span className="balance-amount mono">{formatAbsMoney(shown, symbol)}</span>
        )}
      </span>
    </li>
  )
}

type SettleRowProps = {
  members: Member[]
  fromId: string
  toId: string
  amountCents: number
  symbol: string
  reduced: boolean
  index: number
  signature: string
}

function SettleRow({
  members,
  fromId,
  toId,
  amountCents,
  symbol,
  reduced,
  index,
  signature,
}: SettleRowProps) {
  const rowKey = signature + ':' + fromId + '>' + toId
  const shown = useCountUp(amountCents, reduced, rowKey)
  const animatable = !reduced && typeof window !== 'undefined'
  const [entered, setEntered] = useState<boolean>(!animatable)
  const [seenKey, setSeenKey] = useState<string>(rowKey)
  const fromColor = memberColor(memberKey(members, fromId)).value
  const toColor = memberColor(memberKey(members, toId)).value
  const fromName = nameOfMember(members, fromId)
  const toName = nameOfMember(members, toId)

  if (rowKey !== seenKey) {
    setSeenKey(rowKey)
    setEntered(!animatable)
  }

  useEffect(() => {
    if (!animatable) {
      return
    }
    const id = window.setTimeout(() => setEntered(true), index * STAGGER_MS + 20)
    return () => window.clearTimeout(id)
  }, [animatable, index, rowKey])

  const gradient = 'linear-gradient(90deg, ' + fromColor + ', ' + toColor + ')'

  return (
    <li className={entered ? 'settle-row settle-row-in' : 'settle-row'}>
      <span className="settle-from member-chip" style={{ backgroundColor: fromColor }} aria-hidden="true">
        {initials(fromName)}
      </span>
      <span className="settle-flow" aria-hidden="true">
        <span className="settle-arrow" style={{ background: gradient }} />
        <span className="settle-arrow-head" style={{ borderLeftColor: toColor }} />
      </span>
      <span className="settle-to member-chip" style={{ backgroundColor: toColor }} aria-hidden="true">
        {initials(toName)}
      </span>
      <span className="settle-text">
        <span className="settle-names">
          {fromName} {SETTLE_PAYS} {toName}
        </span>
        <span className="settle-amount mono">{formatAbsMoney(shown, symbol)}</span>
      </span>
    </li>
  )
}

export default function SettleUpFlow({ members, expenses, symbol = '$', reduced }: SettleUpFlowProps) {
  const isReduced = useReduced(reduced)
  const memberIds = members.map((member) => member.id)
  const balances = netBalances(memberIds, expenses)
  const transfers = minimalTransfers(balances)
  const signature =
    memberIds.join(',') +
    '|' +
    transfers.map((transfer) => transfer.fromId + '>' + transfer.toId + ':' + transfer.amountCents).join(',')

  return (
    <section className="settle-up" aria-label={GROUP_SETTLE_TITLE}>
      <ul className="balance-list">
        {members.map((member) => (
          <BalanceRow
            key={member.id}
            member={member}
            amount={balances[member.id] ?? 0}
            symbol={symbol}
            reduced={isReduced}
            signature={signature}
          />
        ))}
      </ul>
      {transfers.length === 0 ? (
        <div className="settle-done">
          <span className="settle-done-title">{SETTLE_ALL_SETTLED}</span>
          <span className="settle-done-body">{SETTLE_ALL_SETTLED_BODY}</span>
        </div>
      ) : (
        <ul className="settle-list">
          {transfers.map((transfer, index) => (
            <SettleRow
              key={transfer.fromId + '>' + transfer.toId}
              members={members}
              fromId={transfer.fromId}
              toId={transfer.toId}
              amountCents={transfer.amountCents}
              symbol={symbol}
              reduced={isReduced}
              index={index}
              signature={signature}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
