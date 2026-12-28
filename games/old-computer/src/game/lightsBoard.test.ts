import { describe, expect, it } from 'vitest'
import { allOff, LIGHTS_N, makePlayableBoard, solveLights, toggleAt } from './lightsBoard'

describe('огоньки', () => {
  it.each(['lights', 'a', 'b', 'c', 'другое'])('поле «%s» решается подсказками по одной клетке', (seed) => {
    const board = makePlayableBoard(seed)
    expect(allOff(board)).toBe(false)
    for (let i = 0; i < 16 && !allOff(board); i++) {
      const cell = solveLights(board)![0]
      toggleAt(board, Math.floor(cell / LIGHTS_N), cell % LIGHTS_N)
    }
    expect(allOff(board)).toBe(true)
  })
})
