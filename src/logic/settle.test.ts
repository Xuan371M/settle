import { describe, expect, it } from 'vitest'
import { applyTransfers, minimalTransfers, type Transfer } from './settle'
import { balancesSum, type BalanceMap } from './balances'

function allZero(balances: BalanceMap): boolean {
  return Object.keys(balances).every((id) => balances[id] === 0)
}

describe('minimalTransfers', () => {
  it('returns no transfers when everyone is settled', () => {
    expect(minimalTransfers({ a: 0, b: 0, c: 0 })).toEqual([])
  })

  it('returns no transfers for an empty map', () => {
    expect(minimalTransfers({})).toEqual([])
  })

  it('settles the canonical three person example with two transfers', () => {
    const balances: BalanceMap = { a: 3000, b: -1000, c: -2000 }
    const transfers = minimalTransfers(balances)
    expect(transfers).toEqual([
      { fromId: 'c', toId: 'a', amountCents: 2000 },
      { fromId: 'b', toId: 'a', amountCents: 1000 },
    ])
    const after = applyTransfers(balances, transfers)
    expect(allZero(after)).toBe(true)
  })

  it('zeroes every balance after applying the transfers', () => {
    const balances: BalanceMap = { a: 3000, b: -1000, c: -2000 }
    const after = applyTransfers(balances, minimalTransfers(balances))
    expect(after).toEqual({ a: 0, b: 0, c: 0 })
  })

  it('handles a single debtor paying a single creditor', () => {
    const balances: BalanceMap = { a: 1500, b: -1500 }
    const transfers = minimalTransfers(balances)
    expect(transfers).toEqual([{ fromId: 'b', toId: 'a', amountCents: 1500 }])
    expect(allZero(applyTransfers(balances, transfers))).toBe(true)
  })

  it('splits one debtor across two creditors', () => {
    const balances: BalanceMap = { a: 1000, b: 500, c: -1500 }
    const transfers = minimalTransfers(balances)
    expect(transfers).toEqual([
      { fromId: 'c', toId: 'a', amountCents: 1000 },
      { fromId: 'c', toId: 'b', amountCents: 500 },
    ])
    expect(allZero(applyTransfers(balances, transfers))).toBe(true)
  })

  it('settles a four person mixed example and zeroes everyone', () => {
    const balances: BalanceMap = { a: 2500, b: 1500, c: -1800, d: -2200 }
    const transfers = minimalTransfers(balances)
    const after = applyTransfers(balances, transfers)
    expect(allZero(after)).toBe(true)
    expect(balancesSum(after)).toBe(0)
    expect(transfers.length).toBeLessThanOrEqual(3)
  })

  it('matches the largest debtor to the largest creditor first', () => {
    const balances: BalanceMap = { a: 2500, b: 1500, c: -1800, d: -2200 }
    const transfers = minimalTransfers(balances)
    expect(transfers[0].fromId).toBe('d')
    expect(transfers[0].toId).toBe('a')
    expect(transfers[0].amountCents).toBe(2200)
  })

  it('breaks an equal creditor tie by id ascending', () => {
    const balances: BalanceMap = { x: 1000, y: 1000, z: -2000 }
    const transfers = minimalTransfers(balances)
    expect(transfers[0].toId).toBe('x')
    expect(transfers[1].toId).toBe('y')
    expect(allZero(applyTransfers(balances, transfers))).toBe(true)
  })

  it('breaks an equal debtor tie by id ascending', () => {
    const balances: BalanceMap = { a: 2000, m: -1000, n: -1000 }
    const transfers = minimalTransfers(balances)
    expect(transfers[0].fromId).toBe('m')
    expect(transfers[1].fromId).toBe('n')
    expect(allZero(applyTransfers(balances, transfers))).toBe(true)
  })

  it('is deterministic across repeated runs', () => {
    const balances: BalanceMap = { a: 2500, b: 1500, c: -1800, d: -2200 }
    const first = minimalTransfers(balances)
    const second = minimalTransfers({ d: -2200, c: -1800, b: 1500, a: 2500 })
    expect(second).toEqual(first)
  })

  it('does not mutate the input balances', () => {
    const balances: BalanceMap = { a: 3000, b: -1000, c: -2000 }
    minimalTransfers(balances)
    expect(balances).toEqual({ a: 3000, b: -1000, c: -2000 })
  })

  it('produces only positive transfer amounts', () => {
    const balances: BalanceMap = { a: 2500, b: 1500, c: -1800, d: -2200 }
    const transfers = minimalTransfers(balances)
    for (const transfer of transfers) {
      expect(transfer.amountCents).toBeGreaterThan(0)
    }
  })

  it('settles an indivisible-remainder balance set to zero', () => {
    const balances: BalanceMap = { a: 666, b: -333, c: -333 }
    const transfers = minimalTransfers(balances)
    expect(allZero(applyTransfers(balances, transfers))).toBe(true)
    expect(transfers).toEqual([
      { fromId: 'b', toId: 'a', amountCents: 333 },
      { fromId: 'c', toId: 'a', amountCents: 333 },
    ])
  })
})

describe('applyTransfers', () => {
  it('returns a copy when there are no transfers', () => {
    const balances: BalanceMap = { a: 100, b: -100 }
    const after = applyTransfers(balances, [])
    expect(after).toEqual(balances)
    expect(after).not.toBe(balances)
  })

  it('handles a transfer naming an unknown id', () => {
    const transfers: Transfer[] = [{ fromId: 'q', toId: 'r', amountCents: 500 }]
    const after = applyTransfers({ a: 0 }, transfers)
    expect(after.q).toBe(500)
    expect(after.r).toBe(-500)
  })
})
