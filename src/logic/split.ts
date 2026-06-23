import { sanitizeCents, toIntCents } from './money'
import type { Split } from './group'

export type OwedMap = Record<string, number>

function uniqueAmong(among: string[]): string[] {
  if (!Array.isArray(among)) {
    return []
  }
  const seen = new Set<string>()
  const result: string[] = []
  for (const id of among) {
    if (typeof id === 'string' && id !== '' && !seen.has(id)) {
      seen.add(id)
      result.push(id)
    }
  }
  return result
}

function zeroMap(among: string[]): OwedMap {
  const result: OwedMap = {}
  for (const id of among) {
    result[id] = 0
  }
  return result
}

function splitEqual(amountCents: number, among: string[]): OwedMap {
  const result: OwedMap = {}
  const count = among.length
  const base = Math.floor(amountCents / count)
  const remainder = amountCents - base * count
  for (let index = 0; index < count; index += 1) {
    const extra = index < remainder ? 1 : 0
    result[among[index]] = base + extra
  }
  return result
}

function safeWeight(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return 0
  }
  return value
}

function splitShares(
  amountCents: number,
  among: string[],
  shares: Record<string, number> | undefined,
): OwedMap {
  const weights = among.map((id) => safeWeight(shares ? shares[id] : 0))
  let totalWeight = 0
  for (const weight of weights) {
    totalWeight += weight
  }
  if (totalWeight <= 0) {
    return splitEqual(amountCents, among)
  }
  const result: OwedMap = {}
  const remainders: { id: string; index: number; frac: number }[] = []
  let assigned = 0
  for (let index = 0; index < among.length; index += 1) {
    const exact = (amountCents * weights[index]) / totalWeight
    const floored = Math.floor(exact)
    result[among[index]] = floored
    assigned += floored
    remainders.push({ id: among[index], index, frac: exact - floored })
  }
  let leftover = amountCents - assigned
  remainders.sort((a, b) => {
    if (b.frac !== a.frac) {
      return b.frac - a.frac
    }
    return a.index - b.index
  })
  let cursor = 0
  while (leftover > 0 && remainders.length > 0) {
    const target = remainders[cursor % remainders.length]
    result[target.id] += 1
    leftover -= 1
    cursor += 1
  }
  return result
}

function splitExact(
  amountCents: number,
  among: string[],
  exact: Record<string, number> | undefined,
): OwedMap {
  const result: OwedMap = {}
  let assigned = 0
  for (const id of among) {
    const value = exact ? sanitizeCents(exact[id]) : 0
    result[id] = value
    assigned += value
  }
  let diff = amountCents - assigned
  if (diff > 0) {
    const lastId = among[among.length - 1]
    result[lastId] += diff
    return result
  }
  let cursor = among.length - 1
  while (diff < 0 && cursor >= 0) {
    const id = among[cursor]
    const reducible = result[id]
    const take = Math.min(reducible, -diff)
    result[id] = reducible - take
    diff += take
    cursor -= 1
  }
  return result
}

export function splitExpense(amountCents: number, split: Split): OwedMap {
  const amount = sanitizeCents(amountCents)
  const among = uniqueAmong(split ? split.among : [])
  if (among.length === 0) {
    return {}
  }
  if (amount === 0) {
    return zeroMap(among)
  }
  const type = split.type
  if (type === 'shares') {
    return splitShares(amount, among, split.shares)
  }
  if (type === 'exact') {
    return splitExact(amount, among, split.exact)
  }
  return splitEqual(amount, among)
}

export function owedTotal(owed: OwedMap): number {
  let total = 0
  for (const id of Object.keys(owed)) {
    total += toIntCents(owed[id])
  }
  return total
}
