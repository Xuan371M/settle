import { formatAbsMoney, formatMoney, toIntCents } from './money'
import type { Transfer } from './settle'

export type NameLookup = (id: string) => string

export const ALL_SETTLED = 'All settled'

export function formatTransfer(transfer: Transfer, nameOf: NameLookup, symbol: string = '$'): string {
  const from = nameOf(transfer.fromId)
  const to = nameOf(transfer.toId)
  const amount = formatMoney(transfer.amountCents, symbol)
  return from + ' pays ' + to + ' ' + amount
}

export function formatBalance(balanceCents: number, symbol: string = '$'): string {
  const amount = toIntCents(balanceCents)
  const absText = formatAbsMoney(amount, symbol)
  if (amount > 0) {
    return 'is owed ' + absText
  }
  if (amount < 0) {
    return 'owes ' + absText
  }
  return 'settled up'
}

export function balanceSign(balanceCents: number): 'positive' | 'negative' | 'zero' {
  const amount = toIntCents(balanceCents)
  if (amount > 0) {
    return 'positive'
  }
  if (amount < 0) {
    return 'negative'
  }
  return 'zero'
}

export function formatMemberCount(count: number): string {
  const value = typeof count === 'number' && Number.isFinite(count) ? Math.trunc(count) : 0
  const safe = value < 0 ? 0 : value
  if (safe === 1) {
    return '1 person'
  }
  return String(safe) + ' people'
}

export function formatExpenseCount(count: number): string {
  const value = typeof count === 'number' && Number.isFinite(count) ? Math.trunc(count) : 0
  const safe = value < 0 ? 0 : value
  if (safe === 1) {
    return '1 expense'
  }
  return String(safe) + ' expenses'
}
