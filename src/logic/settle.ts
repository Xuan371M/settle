import { toIntCents } from './money'
import type { BalanceMap } from './balances'

export type Transfer = {
  fromId: string
  toId: string
  amountCents: number
}

type Entry = {
  id: string
  amount: number
}

function byAmountDescThenId(a: Entry, b: Entry): number {
  if (b.amount !== a.amount) {
    return b.amount - a.amount
  }
  if (a.id < b.id) {
    return -1
  }
  if (a.id > b.id) {
    return 1
  }
  return 0
}

export function minimalTransfers(balances: BalanceMap): Transfer[] {
  if (balances === null || typeof balances !== 'object') {
    return []
  }
  const creditors: Entry[] = []
  const debtors: Entry[] = []
  for (const id of Object.keys(balances)) {
    const amount = toIntCents(balances[id])
    if (amount > 0) {
      creditors.push({ id, amount })
    } else if (amount < 0) {
      debtors.push({ id, amount: -amount })
    }
  }
  creditors.sort(byAmountDescThenId)
  debtors.sort(byAmountDescThenId)

  const transfers: Transfer[] = []
  let creditIndex = 0
  let debtIndex = 0
  while (creditIndex < creditors.length && debtIndex < debtors.length) {
    const creditor = creditors[creditIndex]
    const debtor = debtors[debtIndex]
    const amount = Math.min(creditor.amount, debtor.amount)
    if (amount > 0) {
      transfers.push({ fromId: debtor.id, toId: creditor.id, amountCents: amount })
      creditor.amount -= amount
      debtor.amount -= amount
    }
    if (creditor.amount === 0) {
      creditIndex += 1
    }
    if (debtor.amount === 0) {
      debtIndex += 1
    }
  }
  return transfers
}

export function applyTransfers(balances: BalanceMap, transfers: Transfer[]): BalanceMap {
  const result: BalanceMap = {}
  for (const id of Object.keys(balances)) {
    result[id] = toIntCents(balances[id])
  }
  if (!Array.isArray(transfers)) {
    return result
  }
  for (const transfer of transfers) {
    const amount = toIntCents(transfer.amountCents)
    if (result[transfer.fromId] === undefined) {
      result[transfer.fromId] = 0
    }
    if (result[transfer.toId] === undefined) {
      result[transfer.toId] = 0
    }
    result[transfer.fromId] += amount
    result[transfer.toId] -= amount
  }
  return result
}
