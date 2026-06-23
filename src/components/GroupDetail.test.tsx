import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import GroupDetail from './GroupDetail'
import { useGroups, type GroupsState } from '../state/useGroups'
import type { Store } from '../state/store'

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
let store: Store
let latest: GroupsState | null
let backCount: number
let deletedCount: number

function Harness({ groupId }: { groupId: string }) {
  const state = useGroups({ store, now: () => dayMs(2026, 6, 23) })
  useEffect(() => {
    latest = state
  })
  return (
    <GroupDetail
      groupId={groupId}
      state={state}
      symbol="$"
      onBack={() => {
        backCount += 1
      }}
      onDeleted={() => {
        deletedCount += 1
      }}
    />
  )
}

beforeEach(() => {
  store = makeStore()
  latest = null
  backCount = 0
  deletedCount = 0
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

function click(node: Element | null) {
  if (node === null) {
    throw new Error('node missing')
  }
  act(() => {
    node.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

function setInput(node: Element | null, value: string) {
  if (node === null) {
    throw new Error('input missing')
  }
  const input = node as HTMLInputElement
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
  setter?.call(input, value)
  act(() => {
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

function seed(): string {
  let probeState: GroupsState | null = null
  function Probe() {
    const s = useGroups({ store, now: () => dayMs(2026, 6, 23) })
    useEffect(() => {
      probeState = s
    })
    return null
  }
  const probe = document.createElement('div')
  document.body.appendChild(probe)
  const probeRoot = createRoot(probe)
  act(() => {
    probeRoot.render(<Probe />)
  })
  let id = ''
  act(() => {
    if (probeState !== null) {
      id = (probeState as GroupsState).addGroup({ name: 'Lisbon', memberNames: ['Ana', 'Ben', 'Cai'] }).id
    }
  })
  act(() => {
    probeRoot.unmount()
  })
  probe.remove()
  return id
}

function mount(groupId: string) {
  act(() => {
    root.render(<Harness groupId={groupId} />)
  })
}

function settleNames(): string[] {
  return Array.from(container.querySelectorAll('.settle-row')).map(
    (row) => row.querySelector('.settle-names')?.textContent?.trim() ?? '',
  )
}

describe('GroupDetail structure', () => {
  it('renders member chips for each member', () => {
    const id = seed()
    mount(id)
    expect(container.querySelectorAll('.member-list .member-chip').length).toBe(3)
  })

  it('shows the add-expense form with an amount-input', () => {
    const id = seed()
    mount(id)
    expect(container.querySelector('.add-expense')).not.toBeNull()
    expect(container.querySelector('.amount-input')).not.toBeNull()
  })

  it('shows the empty expenses copy before any expense', () => {
    const id = seed()
    mount(id)
    expect(container.querySelector('.expenses-empty')).not.toBeNull()
    expect(container.querySelector('.settle-done')).not.toBeNull()
  })

  it('calls onBack when the back link is clicked', () => {
    const id = seed()
    mount(id)
    click(container.querySelector('.link-back'))
    expect(backCount).toBe(1)
  })
})

describe('GroupDetail add expense', () => {
  it('adds an expense via the form and lists it as an expense-row', () => {
    const id = seed()
    mount(id)
    setInput(container.querySelector('.desc-input'), 'Hotel')
    setInput(container.querySelector('.amount-input'), '90.00')
    click(container.querySelector('.save-expense'))
    mount(id)
    const rows = container.querySelectorAll('.expense-row')
    expect(rows.length).toBe(1)
    expect(rows[0].querySelector('.expense-desc')?.textContent).toBe('Hotel')
    expect(rows[0].querySelector('.expense-amount')?.textContent).toBe('$90.00')
    expect(state().groupExpenses(id).length).toBe(1)
  })

  it('recomputes the settle-up after adding an expense', () => {
    const id = seed()
    mount(id)
    expect(container.querySelector('.settle-done')).not.toBeNull()
    expect(container.querySelectorAll('.settle-row').length).toBe(0)

    setInput(container.querySelector('.desc-input'), 'Hotel')
    setInput(container.querySelector('.amount-input'), '90.00')
    click(container.querySelector('.save-expense'))
    mount(id)

    expect(container.querySelector('.settle-done')).toBeNull()
    const names = settleNames()
    expect(names.length).toBe(2)
    expect(names).toContain('Ben pays Ana')
    expect(names).toContain('Cai pays Ana')

    const positives = container.querySelectorAll('.balance-row.balance-positive')
    expect(positives.length).toBe(1)
    const negatives = container.querySelectorAll('.balance-row.balance-negative')
    expect(negatives.length).toBe(2)
  })

  it('does not add an expense with a zero amount', () => {
    const id = seed()
    mount(id)
    setInput(container.querySelector('.desc-input'), 'Nothing')
    setInput(container.querySelector('.amount-input'), '0')
    click(container.querySelector('.save-expense'))
    expect(state().groupExpenses(id).length).toBe(0)
  })

  it('removes an expense and returns to all settled', () => {
    const id = seed()
    mount(id)
    setInput(container.querySelector('.amount-input'), '30.00')
    setInput(container.querySelector('.desc-input'), 'Cab')
    click(container.querySelector('.save-expense'))
    mount(id)
    expect(container.querySelectorAll('.expense-row').length).toBe(1)
    click(container.querySelector('.expense-remove'))
    mount(id)
    expect(container.querySelectorAll('.expense-row').length).toBe(0)
    expect(container.querySelector('.settle-done')).not.toBeNull()
  })

  it('switches the split type to exact and reveals exact inputs', () => {
    const id = seed()
    mount(id)
    const exactButton = Array.from(container.querySelectorAll('.split-type .seg-button')).find(
      (node) => node.textContent === 'Exact',
    )
    click(exactButton ?? null)
    expect(container.querySelectorAll('.exact-input').length).toBe(3)
  })
})

describe('GroupDetail members', () => {
  it('adds a member through the detail form', () => {
    const id = seed()
    mount(id)
    setInput(container.querySelector('.member-add .member-input'), 'Dee')
    click(container.querySelector('.member-add .member-add-button'))
    mount(id)
    expect(state().groupMembers(id).length).toBe(4)
  })

  it('deletes the group and calls onDeleted', () => {
    const id = seed()
    mount(id)
    click(container.querySelector('.delete-group'))
    expect(deletedCount).toBe(1)
    expect(state().groups.length).toBe(0)
  })
})
