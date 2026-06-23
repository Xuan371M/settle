import { splitExpense } from './split'
import { toIntCents } from './money'
import type { Expense } from './group'

export type BalanceMap = Record<string, number>

function memberSet(memberIds: string[]): Set<string> {
  const set = new Set<string>()
  if (Array.isArray(memberIds)) {
    for (const id of memberIds) {
      if (typeof id === 'string' && id !== '') {
        set.add(id)
      }
    }
  }
  return set
}

export function netBalances(memberIds: string[], expenses: Expense[]): BalanceMap {
  const members = memberSet(memberIds)
  const result: BalanceMap = {}
  for (const id of members) {
    result[id] = 0
  }
  if (!Array.isArray(expenses)) {
    return result
  }
  for (const expense of expenses) {
    if (expense === null || typeof expense !== 'object') {
      continue
    }
    if (!members.has(expense.payerId)) {
      continue
    }
    const owed = splitExpense(expense.amountCents, expense.split)
    let debited = 0
    for (const id of Object.keys(owed)) {
      if (members.has(id)) {
        const share = toIntCents(owed[id])
        result[id] -= share
        debited += share
      }
    }
    result[expense.payerId] += debited
  }
  return result
}

export function balancesSum(balances: BalanceMap): number {
  let total = 0
  for (const id of Object.keys(balances)) {
    total += toIntCents(balances[id])
  }
  return total
}
