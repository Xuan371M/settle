import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import GroupsScreen from './GroupsScreen'
import { useGroups, type GroupsState } from '../state/useGroups'
import { useCurrency } from '../state/useCurrency'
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
let groupsState: GroupsState | null

function Harness() {
  const groups = useGroups({ store, now: () => dayMs(2026, 6, 23) })
  const currency = useCurrency({ store })
  useEffect(() => {
    groupsState = groups
  })
  return <GroupsScreen groups={groups} currency={currency} />
}

beforeEach(() => {
  store = makeStore()
  groupsState = null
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

function render() {
  act(() => {
    root.render(<Harness />)
  })
}

function groups(): GroupsState {
  if (groupsState === null) {
    throw new Error('state not ready')
  }
  return groupsState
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

describe('GroupsScreen', () => {
  it('shows the empty copy with no groups', () => {
    render()
    expect(container.querySelector('.placeholder')).not.toBeNull()
    expect(container.querySelectorAll('.group-card').length).toBe(0)
  })

  it('renders a group-card with the name and member dots', () => {
    render()
    act(() => {
      groups().addGroup({ name: 'Lisbon trip', memberNames: ['Ana', 'Ben', 'Cai'] })
    })
    render()
    const card = container.querySelector('.group-card')
    expect(card).not.toBeNull()
    expect(card?.querySelector('.group-card-name')?.textContent).toBe('Lisbon trip')
    expect(card?.querySelectorAll('.group-dot').length).toBe(3)
  })

  it('shows your net balance in positive color when you are owed', () => {
    render()
    let all: string[] = []
    let id = ''
    act(() => {
      const group = groups().addGroup({ name: 'Trip', memberNames: ['Ana', 'Ben'] })
      id = group.id
      all = group.memberIds
    })
    act(() => {
      groups().addExpense({
        groupId: id,
        description: 'cab',
        amountCents: 1000,
        payerId: all[0],
        split: { type: 'equal', among: all },
      })
    })
    render()
    const card = container.querySelector('.group-card')
    expect(card?.querySelector('.card-balance.balance-positive')).not.toBeNull()
    expect(card?.querySelector('.card-balance-amount')?.textContent).toBe('$5.00')
  })

  it('opens the add-group form and creates a group', () => {
    render()
    click(container.querySelector('.new-group'))
    expect(container.querySelector('.add-group')).not.toBeNull()
    setInput(container.querySelector('.group-name-input'), 'Road trip')
    setInput(container.querySelector('.member-input'), 'Ana')
    click(container.querySelector('.member-add-button'))
    expect(container.querySelectorAll('.staged-member').length).toBe(1)
    click(container.querySelector('.create-group'))
    expect(groups().groups.length).toBe(1)
    expect(groups().groups[0].name).toBe('Road trip')
  })

  it('opens the group detail when a card is clicked', () => {
    render()
    act(() => {
      groups().addGroup({ name: 'Trip', memberNames: ['Ana', 'Ben'] })
    })
    render()
    click(container.querySelector('.group-card'))
    expect(container.querySelector('.screen-group-detail')).not.toBeNull()
  })
})
