import { describe, expect, it } from 'vitest'
import { owedTotal, splitExpense } from './split'
import type { Split } from './group'

function total(map: Record<string, number>): number {
  return Object.keys(map).reduce((sum, id) => sum + map[id], 0)
}

describe('splitExpense equal', () => {
  it('splits an even amount equally', () => {
    const split: Split = { type: 'equal', among: ['a', 'b', 'c'] }
    const owed = splitExpense(900, split)
    expect(owed).toEqual({ a: 300, b: 300, c: 300 })
    expect(total(owed)).toBe(900)
  })

  it('distributes an indivisible remainder to the leading members', () => {
    const split: Split = { type: 'equal', among: ['a', 'b', 'c'] }
    const owed = splitExpense(1000, split)
    expect(owed).toEqual({ a: 334, b: 333, c: 333 })
    expect(total(owed)).toBe(1000)
  })

  it('reconciles a two-cent remainder across four members', () => {
    const split: Split = { type: 'equal', among: ['a', 'b', 'c', 'd'] }
    const owed = splitExpense(1002, split)
    expect(owed).toEqual({ a: 251, b: 251, c: 250, d: 250 })
    expect(total(owed)).toBe(1002)
  })

  it('gives the whole amount to a single member', () => {
    const split: Split = { type: 'equal', among: ['a'] }
    const owed = splitExpense(599, split)
    expect(owed).toEqual({ a: 599 })
    expect(total(owed)).toBe(599)
  })

  it('reconciles a one-cent amount across three members', () => {
    const split: Split = { type: 'equal', among: ['a', 'b', 'c'] }
    const owed = splitExpense(1, split)
    expect(owed).toEqual({ a: 1, b: 0, c: 0 })
    expect(total(owed)).toBe(1)
  })

  it('works for a subset of the members, not everyone', () => {
    const split: Split = { type: 'equal', among: ['b', 'd'] }
    const owed = splitExpense(2501, split)
    expect(Object.keys(owed).sort()).toEqual(['b', 'd'])
    expect(owed).toEqual({ b: 1251, d: 1250 })
    expect(total(owed)).toBe(2501)
  })

  it('honors among order for the remainder, not id order', () => {
    const split: Split = { type: 'equal', among: ['c', 'a', 'b'] }
    const owed = splitExpense(1000, split)
    expect(owed.c).toBe(334)
    expect(owed.a).toBe(333)
    expect(owed.b).toBe(333)
    expect(total(owed)).toBe(1000)
  })

  it('dedupes a repeated member in among', () => {
    const split: Split = { type: 'equal', among: ['a', 'a', 'b'] }
    const owed = splitExpense(900, split)
    expect(Object.keys(owed).sort()).toEqual(['a', 'b'])
    expect(total(owed)).toBe(900)
  })

  it('returns an empty map when no one shares', () => {
    const split: Split = { type: 'equal', among: [] }
    expect(splitExpense(1000, split)).toEqual({})
  })

  it('returns zeros for a zero amount', () => {
    const split: Split = { type: 'equal', among: ['a', 'b'] }
    const owed = splitExpense(0, split)
    expect(owed).toEqual({ a: 0, b: 0 })
    expect(total(owed)).toBe(0)
  })
})

describe('splitExpense shares', () => {
  it('prorates by whole share weights', () => {
    const split: Split = { type: 'shares', among: ['a', 'b', 'c'], shares: { a: 2, b: 1, c: 1 } }
    const owed = splitExpense(1000, split)
    expect(owed).toEqual({ a: 500, b: 250, c: 250 })
    expect(total(owed)).toBe(1000)
  })

  it('distributes a remainder by largest fractional part', () => {
    const split: Split = { type: 'shares', among: ['a', 'b', 'c'], shares: { a: 1, b: 1, c: 1 } }
    const owed = splitExpense(1000, split)
    expect(total(owed)).toBe(1000)
    expect(owed.a).toBe(334)
    expect(owed.b).toBe(333)
    expect(owed.c).toBe(333)
  })

  it('reconciles uneven weights exactly', () => {
    const split: Split = { type: 'shares', among: ['a', 'b', 'c'], shares: { a: 1, b: 1, c: 1 } }
    const owed = splitExpense(1001, split)
    expect(total(owed)).toBe(1001)
  })

  it('breaks an equal fractional tie by among order', () => {
    const split: Split = { type: 'shares', among: ['x', 'y'], shares: { x: 1, y: 1 } }
    const owed = splitExpense(101, split)
    expect(owed).toEqual({ x: 51, y: 50 })
    expect(total(owed)).toBe(101)
  })

  it('weights a larger share with more cents', () => {
    const split: Split = { type: 'shares', among: ['a', 'b'], shares: { a: 3, b: 1 } }
    const owed = splitExpense(1000, split)
    expect(owed).toEqual({ a: 750, b: 250 })
    expect(total(owed)).toBe(1000)
  })

  it('reconciles a hard prorate to the exact total', () => {
    const split: Split = { type: 'shares', among: ['a', 'b', 'c'], shares: { a: 2, b: 3, c: 5 } }
    const owed = splitExpense(997, split)
    expect(total(owed)).toBe(997)
  })

  it('falls back to an equal split when weights are all zero', () => {
    const split: Split = { type: 'shares', among: ['a', 'b', 'c'], shares: { a: 0, b: 0, c: 0 } }
    const owed = splitExpense(1000, split)
    expect(owed).toEqual({ a: 334, b: 333, c: 333 })
    expect(total(owed)).toBe(1000)
  })

  it('ignores a negative weight as zero', () => {
    const split: Split = { type: 'shares', among: ['a', 'b'], shares: { a: -5, b: 1 } }
    const owed = splitExpense(1000, split)
    expect(owed).toEqual({ a: 0, b: 1000 })
    expect(total(owed)).toBe(1000)
  })
})

describe('splitExpense exact', () => {
  it('uses exact amounts that already sum to the total', () => {
    const split: Split = { type: 'exact', among: ['a', 'b', 'c'], exact: { a: 500, b: 300, c: 200 } }
    const owed = splitExpense(1000, split)
    expect(owed).toEqual({ a: 500, b: 300, c: 200 })
    expect(total(owed)).toBe(1000)
  })

  it('reconciles a shortfall by adding the gap to the last member', () => {
    const split: Split = { type: 'exact', among: ['a', 'b', 'c'], exact: { a: 500, b: 300, c: 150 } }
    const owed = splitExpense(1000, split)
    expect(owed.a).toBe(500)
    expect(owed.b).toBe(300)
    expect(owed.c).toBe(200)
    expect(total(owed)).toBe(1000)
  })

  it('reconciles an overflow by reducing the last member', () => {
    const split: Split = { type: 'exact', among: ['a', 'b', 'c'], exact: { a: 500, b: 300, c: 400 } }
    const owed = splitExpense(1000, split)
    expect(owed.a).toBe(500)
    expect(owed.b).toBe(300)
    expect(owed.c).toBe(200)
    expect(total(owed)).toBe(1000)
  })

  it('cascades an overflow backward and still reconciles to the total', () => {
    const split: Split = { type: 'exact', among: ['a', 'b'], exact: { a: 1500, b: 200 } }
    const owed = splitExpense(1000, split)
    expect(owed.b).toBe(0)
    expect(owed.a).toBe(1000)
    expect(total(owed)).toBe(1000)
  })

  it('treats a missing exact entry as zero before reconciling', () => {
    const split: Split = { type: 'exact', among: ['a', 'b'], exact: { a: 600 } }
    const owed = splitExpense(1000, split)
    expect(owed.a).toBe(600)
    expect(owed.b).toBe(400)
    expect(total(owed)).toBe(1000)
  })
})

describe('owedTotal', () => {
  it('sums an owed map', () => {
    expect(owedTotal({ a: 334, b: 333, c: 333 })).toBe(1000)
  })
})
