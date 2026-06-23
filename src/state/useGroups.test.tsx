import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  EXPENSES_KEY,
  GROUPS_KEY,
  MEMBERS_KEY,
  useGroups,
  type GroupsState,
} from './useGroups'
import type { Store } from './store'
import { netBalances, balancesSum } from '../logic/balances'
import { applyTransfers, minimalTransfers } from '../logic/settle'

function makeStore(): Store {
  const map = new Map<string, string>()
  return {
    getItem: (key) => (map.has(key) ? (map.get(key) as string) : null),
    setItem: (key, value) => {
      map.set(key, value)
    },
    removeItem: (key) => {
      map.delete(key)
    },
  }
}

function dayMs(year: number, month: number, day: number): number {
  return new Date(year, month - 1, day, 12, 0, 0, 0).getTime()
}

let container: HTMLDivElement
let root: Root
let latest: GroupsState | null
let store: Store
let now: () => number

function Probe() {
  const state = useGroups({ store, now })
  useEffect(() => {
    latest = state
  })
  return null
}

beforeEach(() => {
  store = makeStore()
  now = () => dayMs(2026, 6, 23)
  latest = null
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
})

function mount() {
  act(() => {
    root.render(<Probe />)
  })
}

function state(): GroupsState {
  if (latest === null) {
    throw new Error('state not ready')
  }
  return latest
}

describe('useGroups groups', () => {
  it('starts empty and ready', () => {
    mount()
    expect(state().ready).toBe(true)
    expect(state().groups.length).toBe(0)
  })

  it('adds a group stamped with the injected clock', () => {
    mount()
    act(() => {
      state().addGroup({ name: 'Lisbon trip', currencySymbol: '$' })
    })
    expect(state().groups.length).toBe(1)
    expect(state().groups[0].name).toBe('Lisbon trip')
    expect(state().groups[0].createdAtMs).toBe(dayMs(2026, 6, 23))
  })

  it('seeds initial members from member names', () => {
    mount()
    act(() => {
      state().addGroup({ name: 'Dinner', memberNames: ['Ana', 'Ben', 'Cai'] })
    })
    expect(state().groups[0].memberIds.length).toBe(3)
    expect(state().members.length).toBe(3)
    const colors = state().groupMembers(state().groups[0].id).map((member) => member.colorKey)
    expect(colors[0]).toBe('m-coral')
    expect(colors[1]).toBe('m-marigold')
    expect(colors[2]).toBe('m-teal')
  })

  it('defaults a blank name and a blank symbol', () => {
    mount()
    act(() => {
      state().addGroup({ name: '   ', currencySymbol: '' })
    })
    expect(state().groups[0].name).toBe('Group')
    expect(state().groups[0].currencySymbol).toBe('$')
  })

  it('edits a group name and symbol', () => {
    mount()
    let id = ''
    act(() => {
      id = state().addGroup({ name: 'Trip' }).id
    })
    act(() => {
      state().editGroup(id, { name: 'Road trip', currencySymbol: 'GBP ' })
    })
    expect(state().groups[0].name).toBe('Road trip')
    expect(state().groups[0].currencySymbol).toBe('GBP ')
  })

  it('removes a group and its expenses', () => {
    mount()
    let id = ''
    act(() => {
      id = state().addGroup({ name: 'Trip', memberNames: ['Ana', 'Ben'] }).id
    })
    act(() => {
      const members = state().groupMembers(id)
      state().addExpense({
        groupId: id,
        description: 'cab',
        amountCents: 1000,
        payerId: members[0].id,
        split: { type: 'equal', among: members.map((m) => m.id) },
      })
    })
    act(() => {
      state().removeGroup(id)
    })
    expect(state().groups.length).toBe(0)
    expect(state().expenses.length).toBe(0)
  })
})

describe('useGroups members', () => {
  it('adds a member with an auto cycled color', () => {
    mount()
    let id = ''
    act(() => {
      id = state().addGroup({ name: 'Trip', memberNames: ['Ana'] }).id
    })
    act(() => {
      state().addMember(id, 'Ben')
    })
    const members = state().groupMembers(id)
    expect(members.length).toBe(2)
    expect(members[1].name).toBe('Ben')
    expect(members[1].colorKey).toBe('m-marigold')
  })

  it('ignores adding a member to an unknown group', () => {
    mount()
    let result = null
    act(() => {
      result = state().addMember('missing', 'Ghost')
    })
    expect(result).toBeNull()
    expect(state().members.length).toBe(0)
  })

  it('removes a member, drops their expenses, and prunes them from splits', () => {
    mount()
    let id = ''
    let ana = ''
    let ben = ''
    let all: string[] = []
    act(() => {
      const group = state().addGroup({ name: 'Trip', memberNames: ['Ana', 'Ben', 'Cai'] })
      id = group.id
      all = group.memberIds
      ana = group.memberIds[0]
      ben = group.memberIds[1]
    })
    act(() => {
      state().addExpense({
        groupId: id,
        description: 'paid by ben',
        amountCents: 900,
        payerId: ben,
        split: { type: 'equal', among: all },
      })
      state().addExpense({
        groupId: id,
        description: 'paid by ana',
        amountCents: 600,
        payerId: ana,
        split: { type: 'equal', among: all },
      })
    })
    act(() => {
      state().removeMember(id, ben)
    })
    expect(state().groupMembers(id).length).toBe(2)
    expect(state().groupExpenses(id).length).toBe(1)
    const remaining = state().groupExpenses(id)[0]
    expect(remaining.split.among.includes(ben)).toBe(false)
  })
})

describe('useGroups expenses', () => {
  it('adds an expense stamped with the injected date key', () => {
    mount()
    let id = ''
    let all: string[] = []
    act(() => {
      const group = state().addGroup({ name: 'Trip', memberNames: ['Ana', 'Ben'] })
      id = group.id
      all = group.memberIds
    })
    act(() => {
      state().addExpense({
        groupId: id,
        description: 'lunch',
        amountCents: 2500,
        payerId: all[0],
        split: { type: 'equal', among: all },
      })
    })
    expect(state().expenses.length).toBe(1)
    expect(state().expenses[0].dateKey).toBe('2026-06-23')
    expect(state().expenses[0].description).toBe('lunch')
  })

  it('rejects an expense whose payer is not a group member', () => {
    mount()
    let id = ''
    let all: string[] = []
    act(() => {
      const group = state().addGroup({ name: 'Trip', memberNames: ['Ana', 'Ben'] })
      id = group.id
      all = group.memberIds
    })
    let result = null
    act(() => {
      result = state().addExpense({
        groupId: id,
        description: 'bad',
        amountCents: 1000,
        payerId: 'stranger',
        split: { type: 'equal', among: all },
      })
    })
    expect(result).toBeNull()
    expect(state().expenses.length).toBe(0)
  })

  it('drops split ids that are not group members', () => {
    mount()
    let id = ''
    let all: string[] = []
    act(() => {
      const group = state().addGroup({ name: 'Trip', memberNames: ['Ana', 'Ben'] })
      id = group.id
      all = group.memberIds
    })
    act(() => {
      state().addExpense({
        groupId: id,
        description: 'lunch',
        amountCents: 1000,
        payerId: all[0],
        split: { type: 'equal', among: [...all, 'ghost'] },
      })
    })
    const among = state().expenses[0].split.among
    expect(among.includes('ghost')).toBe(false)
    expect(among.length).toBe(2)
  })

  it('edits an expense amount and description', () => {
    mount()
    let id = ''
    let all: string[] = []
    let expenseId = ''
    act(() => {
      const group = state().addGroup({ name: 'Trip', memberNames: ['Ana', 'Ben'] })
      id = group.id
      all = group.memberIds
    })
    act(() => {
      expenseId =
        state().addExpense({
          groupId: id,
          description: 'lunch',
          amountCents: 1000,
          payerId: all[0],
          split: { type: 'equal', among: all },
        })?.id ?? ''
    })
    act(() => {
      state().editExpense(expenseId, { amountCents: 3000, description: 'dinner' })
    })
    expect(state().expenses[0].amountCents).toBe(3000)
    expect(state().expenses[0].description).toBe('dinner')
  })

  it('removes an expense by id', () => {
    mount()
    let id = ''
    let all: string[] = []
    let expenseId = ''
    act(() => {
      const group = state().addGroup({ name: 'Trip', memberNames: ['Ana', 'Ben'] })
      id = group.id
      all = group.memberIds
    })
    act(() => {
      expenseId =
        state().addExpense({
          groupId: id,
          description: 'lunch',
          amountCents: 1000,
          payerId: all[0],
          split: { type: 'equal', among: all },
        })?.id ?? ''
    })
    act(() => {
      state().removeExpense(expenseId)
    })
    expect(state().expenses.length).toBe(0)
  })
})

describe('useGroups persistence', () => {
  it('persists groups, members, and expenses to the store', () => {
    mount()
    let id = ''
    let all: string[] = []
    act(() => {
      const group = state().addGroup({ name: 'Trip', memberNames: ['Ana', 'Ben'] })
      id = group.id
      all = group.memberIds
    })
    act(() => {
      state().addExpense({
        groupId: id,
        description: 'lunch',
        amountCents: 1000,
        payerId: all[0],
        split: { type: 'equal', among: all },
      })
    })
    expect(JSON.parse(store.getItem(GROUPS_KEY) as string).length).toBe(1)
    expect(JSON.parse(store.getItem(MEMBERS_KEY) as string).length).toBe(2)
    expect(JSON.parse(store.getItem(EXPENSES_KEY) as string).length).toBe(1)
  })

  it('round-trips an edit through the store', () => {
    mount()
    let id = ''
    act(() => {
      id = state().addGroup({ name: 'Trip' }).id
    })
    act(() => {
      state().editGroup(id, { name: 'Renamed' })
    })
    const parsed = JSON.parse(store.getItem(GROUPS_KEY) as string)
    expect(parsed[0].name).toBe('Renamed')
  })

  it('rehydrates groups, members, and expenses from the store on mount', () => {
    store.setItem(
      GROUPS_KEY,
      JSON.stringify([
        { id: 'g1', name: 'Trip', currencySymbol: '$', memberIds: ['a', 'b'], createdAtMs: 1 },
      ]),
    )
    store.setItem(
      MEMBERS_KEY,
      JSON.stringify([
        { id: 'a', name: 'Ana', colorKey: 'm-coral' },
        { id: 'b', name: 'Ben', colorKey: 'm-teal' },
      ]),
    )
    store.setItem(
      EXPENSES_KEY,
      JSON.stringify([
        {
          id: 'e1',
          groupId: 'g1',
          description: 'lunch',
          amountCents: 1000,
          payerId: 'a',
          split: { type: 'equal', among: ['a', 'b'] },
          dateKey: '2026-06-20',
        },
      ]),
    )
    mount()
    expect(state().groups.length).toBe(1)
    expect(state().members.length).toBe(2)
    expect(state().expenses.length).toBe(1)
    expect(state().groupMembers('g1').map((m) => m.name)).toEqual(['Ana', 'Ben'])
  })

  it('drops malformed stored entries', () => {
    store.setItem(
      MEMBERS_KEY,
      JSON.stringify([{ nope: true }, 42, null, { id: 'ok', name: 'Valid', colorKey: 'm-sky' }]),
    )
    mount()
    expect(state().members.length).toBe(1)
    expect(state().members[0].id).toBe('ok')
  })

  it('clears everything', () => {
    mount()
    act(() => {
      state().addGroup({ name: 'Trip', memberNames: ['Ana'] })
    })
    act(() => {
      state().clearAll()
    })
    expect(state().groups.length).toBe(0)
    expect(state().members.length).toBe(0)
    expect(state().expenses.length).toBe(0)
  })
})

describe('useGroups end to end settle', () => {
  it('computes balances that sum to zero and settle to zero', () => {
    mount()
    let id = ''
    let all: string[] = []
    act(() => {
      const group = state().addGroup({ name: 'Lisbon', memberNames: ['Ana', 'Ben', 'Cai'] })
      id = group.id
      all = group.memberIds
    })
    act(() => {
      state().addExpense({
        groupId: id,
        description: 'hotel',
        amountCents: 9000,
        payerId: all[0],
        split: { type: 'equal', among: all },
      })
      state().addExpense({
        groupId: id,
        description: 'dinner',
        amountCents: 3000,
        payerId: all[1],
        split: { type: 'equal', among: all },
      })
    })
    const group = state().groups[0]
    const expenses = state().groupExpenses(id)
    const balances = netBalances(group.memberIds, expenses)
    expect(balancesSum(balances)).toBe(0)
    const transfers = minimalTransfers(balances)
    const after = applyTransfers(balances, transfers)
    expect(Object.keys(after).every((key) => after[key] === 0)).toBe(true)
    expect(all.length).toBe(3)
  })
})
