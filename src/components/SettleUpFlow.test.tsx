import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import SettleUpFlow from './SettleUpFlow'
import { useGroups, type GroupsState } from '../state/useGroups'
import type { Store } from '../state/store'
import { netBalances } from '../logic/balances'
import { minimalTransfers } from '../logic/settle'
import { formatMoney } from '../logic/money'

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

function state(): GroupsState {
  if (latest === null) {
    throw new Error('state not ready')
  }
  return latest
}

function seedLisbon(): { id: string; all: string[] } {
  let id = ''
  let all: string[] = []
  act(() => {
    root.render(<Probe />)
  })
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
  return { id, all }
}

function renderFlow(groupId: string, reduced: boolean) {
  const members = state().groupMembers(groupId)
  const expenses = state().groupExpenses(groupId)
  act(() => {
    root.render(<SettleUpFlow members={members} expenses={expenses} symbol="$" reduced={reduced} />)
  })
}

describe('SettleUpFlow', () => {
  it('renders one balance-row per member with correct signs', () => {
    const { id } = seedLisbon()
    renderFlow(id, true)
    const rows = Array.from(container.querySelectorAll('.balance-row'))
    expect(rows.length).toBe(3)
    const positives = container.querySelectorAll('.balance-row.balance-positive')
    const negatives = container.querySelectorAll('.balance-row.balance-negative')
    expect(positives.length).toBe(1)
    expect(negatives.length).toBe(2)
  })

  it('renders the exact minimal settle-row set from settle.ts', () => {
    const { id, all } = seedLisbon()
    const balances = netBalances(all, state().groupExpenses(id))
    const transfers = minimalTransfers(balances)
    const members = state().groupMembers(id)
    const nameOf = (memberId: string) => members.find((m) => m.id === memberId)?.name ?? '?'
    const expected = transfers.map(
      (transfer) =>
        nameOf(transfer.fromId) + ' pays ' + nameOf(transfer.toId) + ' ' + formatMoney(transfer.amountCents, '$'),
    )

    renderFlow(id, true)
    const settleRows = Array.from(container.querySelectorAll('.settle-row'))
    expect(settleRows.length).toBe(transfers.length)
    const rendered = settleRows.map((row) => {
      const names = row.querySelector('.settle-names')?.textContent?.trim() ?? ''
      const amount = row.querySelector('.settle-amount')?.textContent?.trim() ?? ''
      return names + ' ' + amount
    })
    expect(rendered).toEqual(expected)
  })

  it('matches the worked example Cai pays Ana 40 and Ben pays Ana 10', () => {
    const { id } = seedLisbon()
    renderFlow(id, true)
    const rendered = Array.from(container.querySelectorAll('.settle-row')).map((row) => {
      const names = row.querySelector('.settle-names')?.textContent?.trim() ?? ''
      const amount = row.querySelector('.settle-amount')?.textContent?.trim() ?? ''
      return names + ' ' + amount
    })
    expect(rendered).toEqual(['Cai pays Ana $40.00', 'Ben pays Ana $10.00'])
  })

  it('shows the all-settled state when balances are zero', () => {
    let id = ''
    let all: string[] = []
    act(() => {
      root.render(<Probe />)
    })
    act(() => {
      const group = state().addGroup({ name: 'Even', memberNames: ['Ana', 'Ben'] })
      id = group.id
      all = group.memberIds
    })
    act(() => {
      state().addExpense({
        groupId: id,
        description: 'each pays own',
        amountCents: 1000,
        payerId: all[0],
        split: { type: 'exact', among: all, exact: { [all[0]]: 1000, [all[1]]: 0 } },
      })
      state().addExpense({
        groupId: id,
        description: 'ben own',
        amountCents: 1000,
        payerId: all[1],
        split: { type: 'exact', among: all, exact: { [all[0]]: 0, [all[1]]: 1000 } },
      })
    })
    renderFlow(id, true)
    expect(container.querySelector('.settle-done')).not.toBeNull()
    expect(container.querySelectorAll('.settle-row').length).toBe(0)
    expect(container.querySelector('.settle-done-title')?.textContent).toBe('All settled')
  })

  it('renders empty all-settled for a group with no expenses', () => {
    let id = ''
    act(() => {
      root.render(<Probe />)
    })
    act(() => {
      id = state().addGroup({ name: 'New', memberNames: ['Ana', 'Ben'] }).id
    })
    renderFlow(id, true)
    expect(container.querySelector('.settle-done')).not.toBeNull()
  })

  it('renders statically on the reduced-motion path with final amounts', () => {
    const { id } = seedLisbon()
    renderFlow(id, true)
    const amounts = Array.from(container.querySelectorAll('.settle-amount')).map((node) => node.textContent)
    expect(amounts).toContain('$40.00')
    expect(amounts).toContain('$10.00')
    const balanceAmounts = Array.from(container.querySelectorAll('.balance-amount')).map((n) => n.textContent)
    expect(balanceAmounts).toContain('$50.00')
  })

  it('exposes a colored member-chip on each side of a settle-row', () => {
    const { id } = seedLisbon()
    renderFlow(id, true)
    const first = container.querySelector('.settle-row')
    expect(first?.querySelector('.settle-from')).not.toBeNull()
    expect(first?.querySelector('.settle-to')).not.toBeNull()
    expect(first?.querySelector('.settle-arrow')).not.toBeNull()
  })
})
