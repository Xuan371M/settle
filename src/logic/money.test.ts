import { describe, expect, it } from 'vitest'
import {
  addCents,
  formatAbsMoney,
  formatMoney,
  multiplyCents,
  parseAmountToCents,
  sanitizeCents,
  splitCents,
  sumCents,
  toIntCents,
} from './money'

describe('sanitizeCents', () => {
  it('rounds a fractional value to the nearest cent', () => {
    expect(sanitizeCents(12.4)).toBe(12)
    expect(sanitizeCents(12.6)).toBe(13)
  })

  it('clamps a negative value to zero', () => {
    expect(sanitizeCents(-50)).toBe(0)
  })

  it('treats a non-finite value as zero', () => {
    expect(sanitizeCents(Number.NaN)).toBe(0)
    expect(sanitizeCents(Number.POSITIVE_INFINITY)).toBe(0)
    expect(sanitizeCents('x' as unknown)).toBe(0)
  })
})

describe('toIntCents', () => {
  it('keeps a negative integer', () => {
    expect(toIntCents(-1234)).toBe(-1234)
  })

  it('rounds a negative fraction', () => {
    expect(toIntCents(-12.6)).toBe(-13)
  })

  it('treats a non-finite value as zero', () => {
    expect(toIntCents(Number.NaN)).toBe(0)
  })
})

describe('addCents', () => {
  it('adds two sanitized amounts', () => {
    expect(addCents(120, 305)).toBe(425)
  })

  it('ignores a negative operand', () => {
    expect(addCents(120, -305)).toBe(120)
  })
})

describe('sumCents', () => {
  it('sums a list including negatives', () => {
    expect(sumCents([100, -40, 5])).toBe(65)
  })

  it('returns zero for a non array', () => {
    expect(sumCents(null as unknown as number[])).toBe(0)
  })
})

describe('multiplyCents', () => {
  it('multiplies cents by a factor and rounds', () => {
    expect(multiplyCents(359, 10)).toBe(3590)
    expect(multiplyCents(359, 2.5)).toBe(898)
  })

  it('returns zero for a non-positive factor', () => {
    expect(multiplyCents(359, 0)).toBe(0)
    expect(multiplyCents(359, -2)).toBe(0)
  })
})

describe('splitCents reconciliation', () => {
  it('splits evenly when divisible', () => {
    const shares = splitCents(900, 3)
    expect(shares).toEqual([300, 300, 300])
    expect(shares.reduce((a, b) => a + b, 0)).toBe(900)
  })

  it('distributes an indivisible remainder to the first parts', () => {
    const shares = splitCents(1000, 3)
    expect(shares).toEqual([334, 333, 333])
    expect(shares.reduce((a, b) => a + b, 0)).toBe(1000)
  })

  it('returns the whole total for a single part', () => {
    expect(splitCents(3590, 1)).toEqual([3590])
  })
})

describe('parseAmountToCents', () => {
  it('parses a plain dollar amount', () => {
    expect(parseAmountToCents('3.59')).toBe(359)
  })

  it('parses an integer amount', () => {
    expect(parseAmountToCents('40')).toBe(4000)
  })

  it('strips symbols and commas', () => {
    expect(parseAmountToCents('$1,234.56')).toBe(123456)
  })

  it('treats empty and lone dot as zero', () => {
    expect(parseAmountToCents('')).toBe(0)
    expect(parseAmountToCents('.')).toBe(0)
  })

  it('keeps only the first decimal point', () => {
    expect(parseAmountToCents('12.3.4')).toBe(1234)
  })
})

describe('formatMoney', () => {
  it('formats whole and fractional cents', () => {
    expect(formatMoney(1234)).toBe('$12.34')
  })

  it('formats zero', () => {
    expect(formatMoney(0)).toBe('$0.00')
  })

  it('pads a single cent', () => {
    expect(formatMoney(5)).toBe('$0.05')
  })

  it('guards a negative value to zero', () => {
    expect(formatMoney(-500)).toBe('$0.00')
  })

  it('uses a custom ascii symbol', () => {
    expect(formatMoney(1500, 'USD ')).toBe('USD 15.00')
  })

  it('emits ascii only', () => {
    const out = formatMoney(123456)
    let ascii = true
    for (let index = 0; index < out.length; index += 1) {
      if (out.charCodeAt(index) > 127) {
        ascii = false
      }
    }
    expect(ascii).toBe(true)
  })
})

describe('formatAbsMoney', () => {
  it('formats the magnitude of a negative balance', () => {
    expect(formatAbsMoney(-2450)).toBe('$24.50')
  })

  it('formats a positive balance unchanged', () => {
    expect(formatAbsMoney(2450)).toBe('$24.50')
  })
})
