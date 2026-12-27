export type PendingUnlock = { key: string; at: number }

export type PendingTickResult = {
  nextPending: PendingUnlock[]
  nextUnlocked: string[]
  changed: boolean
  hasDelayedDue: boolean
}

/** Чистая логика: переносит просроченные ключи в список разблокировок. */
export function tickPendingUnlocksState(
  pending: PendingUnlock[],
  unlocked: string[],
  now: number,
): PendingTickResult {
  const due = pending.filter((p) => p.at <= now)
  if (!due.length) {
    return { nextPending: pending, nextUnlocked: unlocked, changed: false, hasDelayedDue: false }
  }
  const rest = pending.filter((p) => p.at > now)
  const nextUnlocked = [...unlocked]
  for (const d of due) {
    if (!nextUnlocked.includes(d.key)) nextUnlocked.push(d.key)
  }
  const hasDelayedDue = due.some((d) => d.key.startsWith('delayed_'))
  return {
    nextPending: rest,
    nextUnlocked,
    changed: true,
    hasDelayedDue,
  }
}
