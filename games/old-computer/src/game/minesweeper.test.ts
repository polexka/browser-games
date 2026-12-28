import { describe, expect, it } from 'vitest'
import {
  emptyField,
  fieldStatus,
  MINES_COLS,
  MINES_COUNT,
  MINES_ROWS,
  minesLeft,
  revealCell,
  toggleFlag,
  type MineField,
} from './minesweeper'

const each = (fn: (r: number, c: number) => void) => {
  for (let r = 0; r < MINES_ROWS; r++) for (let c = 0; c < MINES_COLS; c++) fn(r, c)
}

describe('сапёр', () => {
  it('первый клик безопасен из любой клетки и открывает больше одной', () => {
    each((r, c) => {
      for (let k = 0; k < 20; k++) {
        const g = revealCell(emptyField(), r, c)
        expect(g.flat().filter((x) => x.mine)).toHaveLength(MINES_COUNT)
        expect(fieldStatus(g)).not.toBe('dead')
        expect(g.flat().filter((x) => x.rev).length).toBeGreaterThan(1)
      }
    })
  })

  it('флажок уменьшает счётчик и защищает клетку от клика', () => {
    const g = toggleFlag(emptyField(), 0, 0)
    expect(minesLeft(g)).toBe(MINES_COUNT - 1)
    expect(revealCell(g, 0, 0)).toBe(g)
    expect(minesLeft(toggleFlag(g, 0, 0))).toBe(MINES_COUNT)
  })

  it('мина заканчивает партию, все чистые клетки — победа', () => {
    const start = revealCell(emptyField(), 0, 0)
    let win: MineField = start
    let boom: MineField | null = null
    each((r, c) => {
      if (!start[r][c].mine) win = revealCell(win, r, c)
      else boom ??= revealCell(start, r, c)
    })
    expect(fieldStatus(win)).toBe('won')
    expect(fieldStatus(boom!)).toBe('dead')
  })
})
