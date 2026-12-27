export type StartMenuState = { count: number; lastAt: number }

const WINDOW_MS = 750

/** Пасхалка «Пуск»: 5 быстрых нажатий подряд. */
export function registerStartMenuClick(prev: StartMenuState, now: number): { next: StartMenuState; fired: boolean } {
  if (prev.count === 0 && prev.lastAt === 0) {
    return { next: { count: 1, lastAt: now }, fired: false }
  }
  if (now - prev.lastAt > WINDOW_MS) {
    return { next: { count: 1, lastAt: now }, fired: false }
  }
  const count = prev.count + 1
  return {
    next: { count, lastAt: now },
    fired: count >= 5,
  }
}
