export const MINES_ROWS = 8
export const MINES_COLS = 8
export const MINES_COUNT = 10

export type MineCell = { mine: boolean; rev: boolean; fl: boolean }
export type MineField = MineCell[][]

export function emptyField(): MineField {
  return Array.from({ length: MINES_ROWS }, () =>
    Array.from({ length: MINES_COLS }, () => ({ mine: false, rev: false, fl: false })),
  )
}

function neighbors(r: number, c: number): [number, number][] {
  const out: [number, number][] = []
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr
      const cc = c + dc
      if ((dr || dc) && rr >= 0 && rr < MINES_ROWS && cc >= 0 && cc < MINES_COLS) out.push([rr, cc])
    }
  }
  return out
}

export function countMinesAround(g: MineField, r: number, c: number): number {
  return neighbors(r, c).filter(([rr, cc]) => g[rr][cc].mine).length
}

const clone = (g: MineField): MineField => g.map((row) => row.map((x) => ({ ...x })))

const hasMines = (g: MineField) => g.some((row) => row.some((c) => c.mine))

/** Мины раскладываются после первого клика: он и соседние клетки всегда чистые. Флажки сохраняются. */
export function plantMines(g: MineField, safeR: number, safeC: number, rnd: () => number): MineField {
  const copy = clone(g)
  const cells: [number, number][] = []
  for (let r = 0; r < MINES_ROWS; r++) {
    for (let c = 0; c < MINES_COLS; c++) {
      if (Math.abs(r - safeR) > 1 || Math.abs(c - safeC) > 1) cells.push([r, c])
    }
  }
  for (let k = 0; k < MINES_COUNT; k++) {
    const [[r, c]] = cells.splice(Math.floor(rnd() * cells.length), 1)
    copy[r][c].mine = true
  }
  return copy
}

export function revealCell(g: MineField, r: number, c: number, rnd: () => number = Math.random): MineField {
  if (g[r][c].rev || g[r][c].fl) return g
  const copy = hasMines(g) ? clone(g) : plantMines(g, r, c, rnd)
  if (copy[r][c].mine) {
    for (const row of copy) for (const x of row) if (x.mine) x.rev = true
    return copy
  }
  const stack: [number, number][] = [[r, c]]
  while (stack.length) {
    const [cr, cc] = stack.pop()!
    const cell = copy[cr][cc]
    if (cell.rev || cell.mine || cell.fl) continue
    cell.rev = true
    if (countMinesAround(copy, cr, cc) === 0) stack.push(...neighbors(cr, cc))
  }
  return copy
}

export function toggleFlag(g: MineField, r: number, c: number): MineField {
  if (g[r][c].rev) return g
  const copy = clone(g)
  copy[r][c].fl = !copy[r][c].fl
  return copy
}

export function minesLeft(g: MineField): number {
  return MINES_COUNT - g.flat().filter((c) => c.fl).length
}

export function fieldStatus(g: MineField): 'play' | 'won' | 'dead' {
  const cells = g.flat()
  if (cells.some((c) => c.mine && c.rev)) return 'dead'
  return hasMines(g) && cells.every((c) => c.mine || c.rev) ? 'won' : 'play'
}
