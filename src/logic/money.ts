export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function sanitizeCents(value: unknown): number {
  if (!isFiniteNumber(value)) {
    return 0
  }
  const rounded = Math.round(value)
  return rounded < 0 ? 0 : rounded
}

export function toIntCents(value: unknown): number {
  if (!isFiniteNumber(value)) {
    return 0
  }
  return Math.round(value)
}

export function addCents(a: number, b: number): number {
  return sanitizeCents(a) + sanitizeCents(b)
}

export function sumCents(values: number[]): number {
  if (!Array.isArray(values)) {
    return 0
  }
  let total = 0
  for (const value of values) {
    total += toIntCents(value)
  }
  return total
}

export function multiplyCents(cents: number, factor: number): number {
  const base = sanitizeCents(cents)
  if (!isFiniteNumber(factor) || factor <= 0) {
    return 0
  }
  return Math.round(base * factor)
}

export function splitCents(totalCents: number, parts: number): number[] {
  const total = sanitizeCents(totalCents)
  const count = isFiniteNumber(parts) ? Math.trunc(parts) : 0
  if (count < 1) {
    return [total]
  }
  const base = Math.floor(total / count)
  const remainder = total - base * count
  const shares: number[] = []
  for (let index = 0; index < count; index += 1) {
    const extra = index < remainder ? 1 : 0
    shares.push(base + extra)
  }
  return shares
}

export function parseAmountToCents(text: string): number {
  if (typeof text !== 'string') {
    return 0
  }
  const cleaned = text.replace(/[^0-9.]/g, '')
  if (cleaned === '' || cleaned === '.') {
    return 0
  }
  const firstDot = cleaned.indexOf('.')
  let normalized = cleaned
  if (firstDot !== -1) {
    const head = cleaned.slice(0, firstDot + 1)
    const tail = cleaned.slice(firstDot + 1).replace(/\./g, '')
    normalized = head + tail
  }
  const value = Number(normalized)
  if (!Number.isFinite(value) || value < 0) {
    return 0
  }
  return Math.round(value * 100)
}

export function formatMoney(cents: number, symbol: string = '$'): string {
  const safeSymbol = typeof symbol === 'string' && symbol !== '' ? symbol : '$'
  const safeCents = isFiniteNumber(cents) ? Math.round(cents) : 0
  const guarded = safeCents < 0 ? 0 : safeCents
  const dollars = Math.floor(guarded / 100)
  const remainder = guarded % 100
  const fraction = remainder < 10 ? '0' + String(remainder) : String(remainder)
  return safeSymbol + String(dollars) + '.' + fraction
}

export function formatAbsMoney(cents: number, symbol: string = '$'): string {
  const safeCents = isFiniteNumber(cents) ? Math.round(cents) : 0
  return formatMoney(Math.abs(safeCents), symbol)
}
