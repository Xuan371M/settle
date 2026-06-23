import { describe, expect, it } from 'vitest'
import {
  ALL_SETTLED,
  balanceSign,
  formatBalance,
  formatExpenseCount,
  formatMemberCount,
  formatTransfer,
  type NameLookup,
} from './format'

const names: Record<string, string> = { a: 'Ana', b: 'Ben', c: 'Cai' }
const nameOf: NameLookup = (id) => names[id] ?? id

function asciiOnly(text: string): boolean {
  for (let index = 0; index < text.length; index += 1) {
    if (text.charCodeAt(index) > 127) {
      return false
    }
  }
  return true
}

describe('formatTransfer', () => {
  it('reads as a payer paying a payee an amount', () => {
    const line = formatTransfer({ fromId: 'a', toId: 'b', amountCents: 2450 }, nameOf)
    expect(line).toBe('Ana pays Ben $24.50')
  })

  it('uses a custom currency symbol', () => {
    const line = formatTransfer({ fromId: 'a', toId: 'c', amountCents: 1000 }, nameOf, 'EUR ')
    expect(line).toBe('Ana pays Cai EUR 10.00')
  })

  it('emits ascii only', () => {
    const line = formatTransfer({ fromId: 'a', toId: 'b', amountCents: 999999 }, nameOf)
    expect(asciiOnly(line)).toBe(true)
  })
})

describe('formatBalance', () => {
  it('describes a positive balance as owed', () => {
    expect(formatBalance(2450)).toBe('is owed $24.50')
  })

  it('describes a negative balance as owing', () => {
    expect(formatBalance(-2450)).toBe('owes $24.50')
  })

  it('describes a zero balance as settled up', () => {
    expect(formatBalance(0)).toBe('settled up')
  })

  it('emits ascii only', () => {
    expect(asciiOnly(formatBalance(-123456))).toBe(true)
  })
})

describe('balanceSign', () => {
  it('classifies positive negative and zero', () => {
    expect(balanceSign(10)).toBe('positive')
    expect(balanceSign(-10)).toBe('negative')
    expect(balanceSign(0)).toBe('zero')
  })
})

describe('formatMemberCount', () => {
  it('uses a singular for one person', () => {
    expect(formatMemberCount(1)).toBe('1 person')
  })

  it('uses a plural otherwise', () => {
    expect(formatMemberCount(0)).toBe('0 people')
    expect(formatMemberCount(4)).toBe('4 people')
  })
})

describe('formatExpenseCount', () => {
  it('uses a singular for one expense', () => {
    expect(formatExpenseCount(1)).toBe('1 expense')
  })

  it('uses a plural otherwise', () => {
    expect(formatExpenseCount(3)).toBe('3 expenses')
  })
})

describe('ALL_SETTLED', () => {
  it('is an ascii label', () => {
    expect(ALL_SETTLED).toBe('All settled')
    expect(asciiOnly(ALL_SETTLED)).toBe(true)
  })
})
