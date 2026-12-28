/** «Огоньки»: поле 4×4, клик переворачивает клетку и соседей по сторонам. */
export const LIGHTS_N = 4

function idx(r: number, c: number): number {
  return r * LIGHTS_N + c
}

export function toggleAt(cells: boolean[], r: number, c: number): void {
  const flip = (rr: number, cc: number) => {
    if (rr < 0 || cc < 0 || rr >= LIGHTS_N || cc >= LIGHTS_N) return
    const i = idx(rr, cc)
    cells[i] = !cells[i]
  }
  flip(r, c)
  flip(r - 1, c)
  flip(r + 1, c)
  flip(r, c - 1)
  flip(r, c + 1)
}

export function allOff(cells: readonly boolean[]): boolean {
  return cells.every((v) => !v)
}

function randomBoard(seed: string, salt: number): boolean[] {
  const cells = Array.from({ length: LIGHTS_N * LIGHTS_N }, () => false)
  let s = salt
  for (let i = 0; i < seed.length; i++) s = (s + seed.charCodeAt(i) * (i + 17)) % 1_000_000
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
  const presses = 5 + Math.floor(rnd() * 5)
  for (let p = 0; p < presses; p++) {
    const r = Math.floor(rnd() * LIGHTS_N)
    const c = Math.floor(rnd() * LIGHTS_N)
    toggleAt(cells, r, c)
  }
  return cells
}

export function makePlayableBoard(seed: string): boolean[] {
  for (let salt = 0; salt < 80; salt++) {
    const b = randomBoard(seed, salt)
    if (!allOff(b)) return b
  }
  const fallback = Array.from({ length: LIGHTS_N * LIGHTS_N }, () => false)
  toggleAt(fallback, 0, 0)
  return fallback
}

/**
 * Кратчайший набор нажатий, гасящий поле, или `null`. Перебираем первую строку,
 * остальные строки вынуждены: клетку сверху гасит только нажатие прямо под ней.
 */
export function solveLights(board: readonly boolean[]): number[] | null {
  let best: number[] | null = null
  for (let mask = 0; mask < 1 << LIGHTS_N; mask++) {
    const cells = [...board]
    const presses: number[] = []
    for (let r = 0; r < LIGHTS_N; r++) {
      for (let c = 0; c < LIGHTS_N; c++) {
        const press = r === 0 ? Boolean(mask & (1 << c)) : cells[idx(r - 1, c)]
        if (!press) continue
        presses.push(idx(r, c))
      }
      for (const i of presses.filter((i) => Math.floor(i / LIGHTS_N) === r)) toggleAt(cells, r, i % LIGHTS_N)
    }
    if (allOff(cells) && (!best || presses.length < best.length)) best = presses
  }
  return best
}
