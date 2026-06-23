import { useEffect, useState } from 'react'

export type NowFn = () => number

export type UseTodayOptions = {
  now?: NowFn
  intervalMs?: number
}

function defaultNow(): number {
  return Date.now()
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function pad2(value: number): string {
  const guarded = isFiniteNumber(value) && value >= 0 ? Math.floor(value) : 0
  return guarded < 10 ? '0' + String(guarded) : String(guarded)
}

export function dateKeyFromMs(ms: number): string {
  const value = isFiniteNumber(ms) ? ms : 0
  const date = new Date(value)
  return (
    String(date.getFullYear()) +
    '-' +
    pad2(date.getMonth() + 1) +
    '-' +
    pad2(date.getDate())
  )
}

export function useToday(options: UseTodayOptions = {}): string {
  const now = options.now ?? defaultNow
  const intervalMs = options.intervalMs ?? 60000
  const [today, setToday] = useState<string>(() => dateKeyFromMs(now()))

  useEffect(() => {
    const id = setInterval(() => {
      setToday((current) => {
        const next = dateKeyFromMs(now())
        return next === current ? current : next
      })
    }, intervalMs)
    return () => {
      clearInterval(id)
    }
  }, [now, intervalMs])

  return today
}
