import { describe, expect, it } from 'vitest'
import { balancesSum, netBalances } from './balances'
import type { Expense } from './group'

function expense(partial: Partial<Expense> & Pick<Expense, 'id' | 'payerId' | 'amountCents'>): Expense {
  return {
    groupId: 'g1',
    description: 'item',
    split: { type: 'equal', among: ['a', 'b', 'c'] },
    dateKey: '2026-06-23',
    ...partial,
  }
}

describe('netBalances', () => {
  it('starts every member at zero with no expenses', () => {
    const balances = netBalances(['a', 'b', 'c'], [])
    expect(balances).toEqual({ a: 0, b: 0, c: 0 })
    expect(balancesSum(balances)).toBe(0)
  })

  it('credits the payer and debits the sharers on a single equal expense', () => {
    const balances = netBalances(
      ['a', 'b', 'c'],
      [expense({ id: 'e1', payerId: 'a', amountCents: 900, split: { type: 'equal', among: ['a', 'b', 'c'] } })],
    )
    expect(balances).toEqual({ a: 600, b: -300, c: -300 })
    expect(balancesSum(balances)).toBe(0)
  })

  it('sums to zero with an indivisible split', () => {
    const balances = netBalances(
      ['a', 'b', 'c'],
      [expense({ id: 'e1', payerId: 'a', amountCents: 1000, split: { type: 'equal', among: ['a', 'b', 'c'] } })],
    )
    expect(balances.a).toBe(666)
    expect(balances.b).toBe(-333)
    expect(balances.c).toBe(-333)
    expect(balancesSum(balances)).toBe(0)
  })

  it('nets multiple expenses with different payers to zero', () => {
    const expenses: Expense[] = [
      expense({ id: 'e1', payerId: 'a', amountCents: 3000, split: { type: 'equal', among: ['a', 'b', 'c'] } }),
      expense({ id: 'e2', payerId: 'b', amountCents: 1500, split: { type: 'equal', among: ['a', 'b', 'c'] } }),
      expense({ id: 'e3', payerId: 'c', amountCents: 600, split: { type: 'equal', among: ['a', 'b', 'c'] } }),
    ]
    const balances = netBalances(['a', 'b', 'c'], expenses)
    expect(balancesSum(balances)).toBe(0)
    expect(balances.a).toBe(3000 - 1700)
  })

  it('handles a payer who is not among the sharers', () => {
    const balances = netBalances(
      ['a', 'b', 'c'],
      [expense({ id: 'e1', payerId: 'a', amountCents: 600, split: { type: 'equal', among: ['b', 'c'] } })],
    )
    expect(balances).toEqual({ a: 600, b: -300, c: -300 })
    expect(balancesSum(balances)).toBe(0)
  })

  it('nets a shares split to zero', () => {
    const balances = netBalances(
      ['a', 'b', 'c'],
      [
        expense({
          id: 'e1',
          payerId: 'a',
          amountCents: 1000,
          split: { type: 'shares', among: ['a', 'b', 'c'], shares: { a: 2, b: 1, c: 1 } },
        }),
      ],
    )
    expect(balances).toEqual({ a: 500, b: -250, c: -250 })
    expect(balancesSum(balances)).toBe(0)
  })

  it('skips an expense whose payer is not a member', () => {
    const balances = netBalances(
      ['a', 'b'],
      [expense({ id: 'e1', payerId: 'z', amountCents: 1000, split: { type: 'equal', among: ['a', 'b'] } })],
    )
    expect(balances).toEqual({ a: 0, b: 0 })
    expect(balancesSum(balances)).toBe(0)
  })

  it('ignores owed shares for ids outside the member set and still sums to zero', () => {
    const balances = netBalances(
      ['a', 'b'],
      [expense({ id: 'e1', payerId: 'a', amountCents: 900, split: { type: 'equal', among: ['a', 'b', 'z'] } })],
    )
    expect(balancesSum(balances)).toBe(0)
    expect(balances.a).toBe(300)
    expect(balances.b).toBe(-300)
  })

  it('ignores a malformed expense entry', () => {
    const balances = netBalances(['a', 'b'], [null as unknown as Expense])
    expect(balances).toEqual({ a: 0, b: 0 })
  })

  it('sums a four person trip to zero', () => {
    const expenses: Expense[] = [
      { id: 'e1', groupId: 'g', description: 'hotel', amountCents: 40000, payerId: 'a', split: { type: 'equal', among: ['a', 'b', 'c', 'd'] }, dateKey: '2026-06-23' },
      { id: 'e2', groupId: 'g', description: 'dinner', amountCents: 8800, payerId: 'b', split: { type: 'equal', among: ['a', 'b', 'c', 'd'] }, dateKey: '2026-06-23' },
      { id: 'e3', groupId: 'g', description: 'cab', amountCents: 2500, payerId: 'c', split: { type: 'equal', among: ['a', 'c', 'd'] }, dateKey: '2026-06-23' },
    ]
    const balances = netBalances(['a', 'b', 'c', 'd'], expenses)
    expect(balancesSum(balances)).toBe(0)
  })
})
