export type GameLoopTick = (dt: number, now: number) => void

let raf = 0
let last = 0
let paused = true
const subs = new Set<GameLoopTick>()

export function setGameLoopPaused(next: boolean): void {
  paused = next
  if (!paused) {
    last = performance.now()
    raf = requestAnimationFrame(step)
  } else if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
  }
}

export function isGameLoopPaused(): boolean {
  return paused
}

export function subscribeGameLoop(fn: GameLoopTick): () => void {
  subs.add(fn)
  return () => subs.delete(fn)
}

function step(now: number): void {
  const dt = Math.min(48, now - last)
  last = now
  subs.forEach((fn) => fn(dt, now))
  if (!paused) {
    raf = requestAnimationFrame(step)
  }
}

export function startGameLoop(): void {
  setGameLoopPaused(false)
}

export function stopGameLoop(): void {
  setGameLoopPaused(true)
}
