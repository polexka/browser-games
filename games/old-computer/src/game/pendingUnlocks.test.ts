import { describe, expect, it } from 'vitest'
import { tickPendingUnlocksState } from './pendingUnlocks'

describe('tickPendingUnlocksState', () => {
  it('ничего не меняет, если срок не наступил', () => {
    const now = 1_000_000
    const pending = [{ key: 'a', at: now + 10_000 }]
    const r = tickPendingUnlocksState(pending, ['x'], now)
    expect(r.changed).toBe(false)
    expect(r.nextPending).toEqual(pending)
    expect(r.nextUnlocked).toEqual(['x'])
  })

  it('переносит просроченные ключи и убирает их из очереди', () => {
    const now = 2_000_000
    const pending = [
      { key: 'delayed_90s', at: now - 1 },
      { key: 'later', at: now + 50_000 },
    ]
    const r = tickPendingUnlocksState(pending, [], now)
    expect(r.changed).toBe(true)
    expect(r.nextPending).toEqual([{ key: 'later', at: now + 50_000 }])
    expect(r.nextUnlocked).toEqual(['delayed_90s'])
    expect(r.hasDelayedDue).toBe(true)
  })

  it('не дублирует ключи в unlocked', () => {
    const now = 5
    const pending = [{ key: 'k', at: 0 }]
    const r = tickPendingUnlocksState(pending, ['k', 'z'], now)
    expect(r.nextUnlocked).toEqual(['k', 'z'])
  })
})
