import { useCallback, useMemo, useState } from 'react'
import { sanitizeCents } from '../logic/money'
import {
  colorKeyForIndex,
  isMemberColorKey,
  type Expense,
  type Group,
  type Member,
  type MemberColorKey,
  type Split,
  type SplitType,
} from '../logic/group'
import { activeStore, readJson, writeJson, type Store } from './store'
import { dateKeyFromMs, type NowFn } from './useToday'

export const GROUPS_KEY = 'settle.groups'

export const MEMBERS_KEY = 'settle.members'

export const EXPENSES_KEY = 'settle.expenses'

export type NewGroupInput = {
  name: string
  currencySymbol?: string
  memberNames?: string[]
}

export type GroupPatch = {
  name?: string
  currencySymbol?: string
}

export type NewExpenseInput = {
  groupId: string
  description: string
  amountCents: number
  payerId: string
  split: Split
}

export type ExpensePatch = {
  description?: string
  amountCents?: number
  payerId?: string
  split?: Split
}

let counter = 0

function defaultNow(): number {
  return Date.now()
}

function makeId(prefix: string, at: number): string {
  counter += 1
  return prefix + '-' + String(at) + '-' + String(counter)
}

function safeString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() !== '' ? value : fallback
}

function safeSymbol(value: unknown): string {
  return typeof value === 'string' && value.trim() !== '' ? value : '$'
}

function safeColorKey(value: unknown, fallback: MemberColorKey): MemberColorKey {
  return isMemberColorKey(value) ? value : fallback
}

function safeIdList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }
  const seen = new Set<string>()
  const result: string[] = []
  for (const id of value) {
    if (typeof id === 'string' && id !== '' && !seen.has(id)) {
      seen.add(id)
      result.push(id)
    }
  }
  return result
}

function isSplitType(value: unknown): value is SplitType {
  return value === 'equal' || value === 'shares' || value === 'exact'
}

function sanitizeNumberMap(value: unknown): Record<string, number> | undefined {
  if (value === null || typeof value !== 'object') {
    return undefined
  }
  const result: Record<string, number> = {}
  const source = value as Record<string, unknown>
  for (const key of Object.keys(source)) {
    const raw = source[key]
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      result[key] = raw
    }
  }
  return result
}

function sanitizeSplit(value: unknown): Split {
  if (value === null || typeof value !== 'object') {
    return { type: 'equal', among: [] }
  }
  const source = value as Partial<Split>
  const type: SplitType = isSplitType(source.type) ? source.type : 'equal'
  const split: Split = { type, among: safeIdList(source.among) }
  const shares = sanitizeNumberMap(source.shares)
  if (shares !== undefined) {
    split.shares = shares
  }
  const exact = sanitizeNumberMap(source.exact)
  if (exact !== undefined) {
    split.exact = exact
  }
  return split
}

function sanitizeGroup(value: unknown): Group | null {
  if (value === null || typeof value !== 'object') {
    return null
  }
  const source = value as Partial<Group>
  if (typeof source.id !== 'string' || source.id === '') {
    return null
  }
  const createdAtMs =
    typeof source.createdAtMs === 'number' && Number.isFinite(source.createdAtMs)
      ? source.createdAtMs
      : 0
  return {
    id: source.id,
    name: safeString(source.name, 'Group'),
    currencySymbol: safeSymbol(source.currencySymbol),
    memberIds: safeIdList(source.memberIds),
    createdAtMs,
  }
}

function sanitizeMember(value: unknown): Member | null {
  if (value === null || typeof value !== 'object') {
    return null
  }
  const source = value as Partial<Member>
  if (typeof source.id !== 'string' || source.id === '') {
    return null
  }
  return {
    id: source.id,
    name: safeString(source.name, 'Member'),
    colorKey: safeColorKey(source.colorKey, 'm-coral'),
  }
}

function sanitizeExpense(value: unknown): Expense | null {
  if (value === null || typeof value !== 'object') {
    return null
  }
  const source = value as Partial<Expense>
  if (typeof source.id !== 'string' || source.id === '') {
    return null
  }
  if (typeof source.groupId !== 'string' || source.groupId === '') {
    return null
  }
  if (typeof source.payerId !== 'string' || source.payerId === '') {
    return null
  }
  return {
    id: source.id,
    groupId: source.groupId,
    description: safeString(source.description, 'Expense'),
    amountCents: sanitizeCents(source.amountCents),
    payerId: source.payerId,
    split: sanitizeSplit(source.split),
    dateKey: safeString(source.dateKey, '1970-01-01'),
  }
}

function sanitizeList<T>(value: unknown, fn: (entry: unknown) => T | null): T[] {
  if (!Array.isArray(value)) {
    return []
  }
  const result: T[] = []
  for (const entry of value) {
    const item = fn(entry)
    if (item !== null) {
      result.push(item)
    }
  }
  return result
}

export type GroupsState = {
  ready: boolean
  groups: Group[]
  members: Member[]
  expenses: Expense[]
  now: NowFn
  memberById: (id: string) => Member | undefined
  groupMembers: (groupId: string) => Member[]
  groupExpenses: (groupId: string) => Expense[]
  addGroup: (input: NewGroupInput) => Group
  editGroup: (id: string, patch: GroupPatch) => void
  removeGroup: (id: string) => void
  addMember: (groupId: string, name: string, colorKey?: MemberColorKey) => Member | null
  removeMember: (groupId: string, memberId: string) => void
  addExpense: (input: NewExpenseInput) => Expense | null
  editExpense: (id: string, patch: ExpensePatch) => void
  removeExpense: (id: string) => void
  clearAll: () => void
}

export type UseGroupsOptions = {
  store?: Store
  now?: NowFn
}

export function useGroups(options: UseGroupsOptions = {}): GroupsState {
  const store = useMemo(() => activeStore(options.store), [options.store])
  const now = options.now ?? defaultNow

  const [groups, setGroups] = useState<Group[]>(() =>
    sanitizeList(store ? readJson<unknown>(store, GROUPS_KEY) : null, sanitizeGroup),
  )
  const [members, setMembers] = useState<Member[]>(() =>
    sanitizeList(store ? readJson<unknown>(store, MEMBERS_KEY) : null, sanitizeMember),
  )
  const [expenses, setExpenses] = useState<Expense[]>(() =>
    sanitizeList(store ? readJson<unknown>(store, EXPENSES_KEY) : null, sanitizeExpense),
  )

  const persistGroups = useCallback(
    (update: (current: Group[]) => Group[]) => {
      setGroups((current) => {
        const next = update(current)
        if (store) {
          writeJson(store, GROUPS_KEY, next)
        }
        return next
      })
    },
    [store],
  )

  const persistMembers = useCallback(
    (update: (current: Member[]) => Member[]) => {
      setMembers((current) => {
        const next = update(current)
        if (store) {
          writeJson(store, MEMBERS_KEY, next)
        }
        return next
      })
    },
    [store],
  )

  const persistExpenses = useCallback(
    (update: (current: Expense[]) => Expense[]) => {
      setExpenses((current) => {
        const next = update(current)
        if (store) {
          writeJson(store, EXPENSES_KEY, next)
        }
        return next
      })
    },
    [store],
  )

  const memberById = useCallback(
    (id: string): Member | undefined => members.find((member) => member.id === id),
    [members],
  )

  const groupMembers = useCallback(
    (groupId: string): Member[] => {
      const group = groups.find((entry) => entry.id === groupId)
      if (group === undefined) {
        return []
      }
      const result: Member[] = []
      for (const id of group.memberIds) {
        const member = members.find((entry) => entry.id === id)
        if (member !== undefined) {
          result.push(member)
        }
      }
      return result
    },
    [groups, members],
  )

  const groupExpenses = useCallback(
    (groupId: string): Expense[] => expenses.filter((expense) => expense.groupId === groupId),
    [expenses],
  )

  const addMember = useCallback(
    (groupId: string, name: string, colorKey?: MemberColorKey): Member | null => {
      const at = now()
      const group = groups.find((entry) => entry.id === groupId)
      if (group === undefined) {
        return null
      }
      const color = colorKey ?? colorKeyForIndex(group.memberIds.length)
      const member: Member = {
        id: makeId('mem', at),
        name: safeString(name, 'Member'),
        colorKey: safeColorKey(color, 'm-coral'),
      }
      persistMembers((currentMembers) => [...currentMembers, member])
      persistGroups((currentGroups) =>
        currentGroups.map((entry) =>
          entry.id === groupId
            ? { ...entry, memberIds: [...entry.memberIds, member.id] }
            : entry,
        ),
      )
      return member
    },
    [groups, now, persistGroups, persistMembers],
  )

  const addGroup = useCallback(
    (input: NewGroupInput): Group => {
      const at = now()
      const group: Group = {
        id: makeId('grp', at),
        name: safeString(input.name, 'Group'),
        currencySymbol: safeSymbol(input.currencySymbol),
        memberIds: [],
        createdAtMs: at,
      }
      const names = Array.isArray(input.memberNames) ? input.memberNames : []
      const initialMembers: Member[] = []
      for (let index = 0; index < names.length; index += 1) {
        const member: Member = {
          id: makeId('mem', at),
          name: safeString(names[index], 'Member'),
          colorKey: colorKeyForIndex(index),
        }
        initialMembers.push(member)
      }
      group.memberIds = initialMembers.map((member) => member.id)
      if (initialMembers.length > 0) {
        persistMembers((current) => [...current, ...initialMembers])
      }
      persistGroups((current) => [...current, group])
      return group
    },
    [now, persistGroups, persistMembers],
  )

  const editGroup = useCallback(
    (id: string, patch: GroupPatch) => {
      persistGroups((current) =>
        current.map((group) => {
          if (group.id !== id) {
            return group
          }
          const next: Group = { ...group }
          if (patch.name !== undefined) {
            next.name = safeString(patch.name, group.name)
          }
          if (patch.currencySymbol !== undefined) {
            next.currencySymbol = safeSymbol(patch.currencySymbol)
          }
          return next
        }),
      )
    },
    [persistGroups],
  )

  const removeGroup = useCallback(
    (id: string) => {
      persistExpenses((current) => current.filter((expense) => expense.groupId !== id))
      persistGroups((current) => current.filter((group) => group.id !== id))
    },
    [persistExpenses, persistGroups],
  )

  const removeMember = useCallback(
    (groupId: string, memberId: string) => {
      persistGroups((current) =>
        current.map((group) =>
          group.id === groupId
            ? { ...group, memberIds: group.memberIds.filter((id) => id !== memberId) }
            : group,
        ),
      )
      persistMembers((current) => current.filter((member) => member.id !== memberId))
      persistExpenses((current) =>
        current
          .filter((expense) => !(expense.groupId === groupId && expense.payerId === memberId))
          .map((expense) => {
            if (expense.groupId !== groupId) {
              return expense
            }
            if (!expense.split.among.includes(memberId)) {
              return expense
            }
            const split: Split = {
              type: expense.split.type,
              among: expense.split.among.filter((id) => id !== memberId),
            }
            if (expense.split.shares !== undefined) {
              const shares: Record<string, number> = {}
              for (const id of Object.keys(expense.split.shares)) {
                if (id !== memberId) {
                  shares[id] = expense.split.shares[id]
                }
              }
              split.shares = shares
            }
            if (expense.split.exact !== undefined) {
              const exact: Record<string, number> = {}
              for (const id of Object.keys(expense.split.exact)) {
                if (id !== memberId) {
                  exact[id] = expense.split.exact[id]
                }
              }
              split.exact = exact
            }
            return { ...expense, split }
          }),
      )
    },
    [persistExpenses, persistGroups, persistMembers],
  )

  const addExpense = useCallback(
    (input: NewExpenseInput): Expense | null => {
      const at = now()
      const group = groups.find((entry) => entry.id === input.groupId)
      if (group === undefined) {
        return null
      }
      const memberIds = new Set(group.memberIds)
      if (!memberIds.has(input.payerId)) {
        return null
      }
      const rawSplit = sanitizeSplit(input.split)
      const among = rawSplit.among.filter((id) => memberIds.has(id))
      const split: Split = { type: rawSplit.type, among }
      if (rawSplit.shares !== undefined) {
        const shares: Record<string, number> = {}
        for (const id of among) {
          if (rawSplit.shares[id] !== undefined) {
            shares[id] = rawSplit.shares[id]
          }
        }
        split.shares = shares
      }
      if (rawSplit.exact !== undefined) {
        const exact: Record<string, number> = {}
        for (const id of among) {
          if (rawSplit.exact[id] !== undefined) {
            exact[id] = rawSplit.exact[id]
          }
        }
        split.exact = exact
      }
      if (among.length === 0) {
        return null
      }
      const expense: Expense = {
        id: makeId('exp', at),
        groupId: input.groupId,
        description: safeString(input.description, 'Expense'),
        amountCents: sanitizeCents(input.amountCents),
        payerId: input.payerId,
        split,
        dateKey: dateKeyFromMs(at),
      }
      persistExpenses((current) => [...current, expense])
      return expense
    },
    [groups, now, persistExpenses],
  )

  const editExpense = useCallback(
    (id: string, patch: ExpensePatch) => {
      persistExpenses((current) =>
        current.map((expense) => {
          if (expense.id !== id) {
            return expense
          }
          const next: Expense = { ...expense }
          if (patch.description !== undefined) {
            next.description = safeString(patch.description, expense.description)
          }
          if (patch.amountCents !== undefined) {
            next.amountCents = sanitizeCents(patch.amountCents)
          }
          if (patch.payerId !== undefined && patch.payerId !== '') {
            next.payerId = patch.payerId
          }
          if (patch.split !== undefined) {
            next.split = sanitizeSplit(patch.split)
          }
          return next
        }),
      )
    },
    [persistExpenses],
  )

  const removeExpense = useCallback(
    (id: string) => {
      persistExpenses((current) => current.filter((expense) => expense.id !== id))
    },
    [persistExpenses],
  )

  const clearAll = useCallback(() => {
    persistGroups(() => [])
    persistMembers(() => [])
    persistExpenses(() => [])
  }, [persistExpenses, persistGroups, persistMembers])

  return {
    ready: true,
    groups,
    members,
    expenses,
    now,
    memberById,
    groupMembers,
    groupExpenses,
    addGroup,
    editGroup,
    removeGroup,
    addMember,
    removeMember,
    addExpense,
    editExpense,
    removeExpense,
    clearAll,
  }
}
