export type MemberColorKey =
  | 'm-coral'
  | 'm-marigold'
  | 'm-teal'
  | 'm-indigo'
  | 'm-magenta'
  | 'm-lime'
  | 'm-sky'
  | 'm-plum'

export type MemberColor = {
  key: MemberColorKey
  label: string
  value: string
}

export const MEMBER_COLORS: MemberColor[] = [
  { key: 'm-coral', label: 'Coral', value: '#e8654f' },
  { key: 'm-marigold', label: 'Marigold', value: '#e3a52e' },
  { key: 'm-teal', label: 'Teal', value: '#2fa39b' },
  { key: 'm-indigo', label: 'Indigo', value: '#4b5bd6' },
  { key: 'm-magenta', label: 'Magenta', value: '#c8478f' },
  { key: 'm-lime', label: 'Lime', value: '#7aa63a' },
  { key: 'm-sky', label: 'Sky', value: '#3f9bd6' },
  { key: 'm-plum', label: 'Plum', value: '#8b5cc4' },
]

const COLOR_BY_KEY = new Map<string, MemberColor>(MEMBER_COLORS.map((color) => [color.key, color]))

export function isMemberColorKey(value: unknown): value is MemberColorKey {
  return typeof value === 'string' && COLOR_BY_KEY.has(value)
}

export function memberColor(key: string): MemberColor {
  const found = COLOR_BY_KEY.get(key)
  if (found !== undefined) {
    return found
  }
  return MEMBER_COLORS[0]
}

export function colorKeyForIndex(index: number): MemberColorKey {
  const count = MEMBER_COLORS.length
  const safe = typeof index === 'number' && Number.isFinite(index) ? Math.trunc(index) : 0
  const wrapped = ((safe % count) + count) % count
  return MEMBER_COLORS[wrapped].key
}

export type Member = {
  id: string
  name: string
  colorKey: MemberColorKey
}

export type Group = {
  id: string
  name: string
  currencySymbol: string
  memberIds: string[]
  createdAtMs: number
}

export type SplitType = 'equal' | 'shares' | 'exact'

export type Split = {
  type: SplitType
  among: string[]
  shares?: Record<string, number>
  exact?: Record<string, number>
}

export type Expense = {
  id: string
  groupId: string
  description: string
  amountCents: number
  payerId: string
  split: Split
  dateKey: string
}

export function initials(name: string): string {
  if (typeof name !== 'string') {
    return '?'
  }
  const parts = name.trim().split(/\s+/).filter((part) => part.length > 0)
  if (parts.length === 0) {
    return '?'
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
