import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import App from './App'

let container: HTMLDivElement
let root: Root

beforeEach(() => {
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
    root.render(<App />)
  })
}

function clickTab(label: string) {
  const buttons = Array.from(container.querySelectorAll('button.tab'))
  const target = buttons.find((button) => button.textContent === label)
  if (target === undefined) {
    throw new Error('tab not found: ' + label)
  }
  act(() => {
    target.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

describe('App shell', () => {
  it('renders the wordmark and two tabs', () => {
    render()
    expect(container.querySelector('.app-name')?.textContent).toBe('Settle')
    const tabs = Array.from(container.querySelectorAll('button.tab')).map((node) => node.textContent)
    expect(tabs).toEqual(['Groups', 'Settings'])
  })

  it('shows the Groups screen first', () => {
    render()
    expect(container.querySelector('.screen-groups')).not.toBeNull()
    expect(container.querySelector('.screen-settings')).toBeNull()
  })

  it('switches to the Settings screen', () => {
    render()
    clickTab('Settings')
    expect(container.querySelector('.screen-settings')).not.toBeNull()
    expect(container.querySelector('.screen-groups')).toBeNull()
  })

  it('marks the active tab with aria-pressed', () => {
    render()
    clickTab('Settings')
    const buttons = Array.from(container.querySelectorAll('button.tab'))
    const settings = buttons.find((button) => button.textContent === 'Settings')
    expect(settings?.getAttribute('aria-pressed')).toBe('true')
  })
})
