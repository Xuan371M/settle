import { useEffect } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dateKeyFromMs, useToday } from './useToday'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root
let latest: string | null

function localMs(year: number, month: number, day: number, hour: number): number {
  return new Date(year, month - 1, day, hour, 0, 0, 0).getTime()
}

function Probe({ now, intervalMs }: { now: () => number; intervalMs?: number }) {
  const today = useToday({ now, intervalMs })
  useEffect(() => {
    latest = today
  })
  return null
}

beforeEach(() => {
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
  vi.useRealTimers()
})

function mount(now: () => number, intervalMs?: number) {
  act(() => {
    root.render(<Probe now={now} intervalMs={intervalMs} />)
  })
}

describe('dateKeyFromMs', () => {
  it('derives a padded local date key', () => {
    expect(dateKeyFromMs(localMs(2026, 3, 9, 10))).toBe('2026-03-09')
  })

  it('uses the local day late at night', () => {
    expect(dateKeyFromMs(localMs(2026, 6, 23, 23))).toBe('2026-06-23')
  })

  it('guards a non finite input to the epoch local day', () => {
    expect(dateKeyFromMs(Number.NaN)).toBe(dateKeyFromMs(0))
  })
})

describe('useToday', () => {
  it('reads the injected clock on mount', () => {
    mount(() => localMs(2026, 6, 23, 9))
    expect(latest).toBe('2026-06-23')
  })

  it('is deterministic for a fixed clock', () => {
    mount(() => localMs(2024, 12, 31, 12))
    expect(latest).toBe('2024-12-31')
  })

  it('advances when the injected clock rolls to a new day', () => {
    vi.useFakeTimers()
    let ms = localMs(2026, 6, 23, 23)
    mount(() => ms, 1000)
    expect(latest).toBe('2026-06-23')
    ms = localMs(2026, 6, 24, 0)
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(latest).toBe('2026-06-24')
  })

  it('does not change state within the same day', () => {
    vi.useFakeTimers()
    let ms = localMs(2026, 6, 23, 8)
    mount(() => ms, 1000)
    ms = localMs(2026, 6, 23, 9)
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(latest).toBe('2026-06-23')
  })

  it('clears the interval on unmount', () => {
    vi.useFakeTimers()
    const clearSpy = vi.spyOn(globalThis, 'clearInterval')
    mount(() => localMs(2026, 6, 23, 8))
    act(() => {
      root.unmount()
    })
    expect(clearSpy).toHaveBeenCalled()
    clearSpy.mockRestore()
  })
})
