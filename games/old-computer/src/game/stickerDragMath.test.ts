import { describe, expect, it } from 'vitest'
import {
  clampStickerPct,
  stickerPctFromClientRects,
  stickerPctFromPointerDelta,
  STICKER_X_BOUNDS,
  STICKER_Y_BOUNDS,
} from './stickerDragMath'

function rect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    x: left,
    y: top,
    toJSON() {
      return this
    },
  }
}

describe('stickerPctFromClientRects', () => {
  it('переводит левый верх стикера в проценты области', () => {
    const bounds = rect(100, 200, 800, 600)
    const sticker = rect(300, 350, 120, 100)
    const { xPct, yPct } = stickerPctFromClientRects(bounds, sticker)
    expect(xPct).toBeCloseTo(((300 - 100) / 800) * 100, 5)
    expect(yPct).toBeCloseTo(((350 - 200) / 600) * 100, 5)
  })

  it('клампит X и Y по границам стола', () => {
    const bounds = rect(0, 0, 100, 100)
    expect(stickerPctFromClientRects(bounds, rect(-50, -10, 1, 1)).xPct).toBe(STICKER_X_BOUNDS.min)
    expect(stickerPctFromClientRects(bounds, rect(-50, -10, 1, 1)).yPct).toBe(STICKER_Y_BOUNDS.min)
    expect(stickerPctFromClientRects(bounds, rect(200, 200, 1, 1)).xPct).toBe(STICKER_X_BOUNDS.max)
    expect(stickerPctFromClientRects(bounds, rect(200, 200, 1, 1)).yPct).toBe(STICKER_Y_BOUNDS.max)
  })

  it('устойчиво при нулевой ширине/высоте bounds (деление на 1)', () => {
    const bounds = rect(10, 20, 0, 0)
    const { xPct, yPct } = stickerPctFromClientRects(bounds, rect(10, 20, 5, 5))
    expect(xPct).toBe(STICKER_X_BOUNDS.min)
    expect(yPct).toBe(STICKER_Y_BOUNDS.min)
  })
})

describe('clampStickerPct / stickerPctFromPointerDelta', () => {
  it('clampStickerPct обрезает по границам', () => {
    expect(clampStickerPct(0, 0)).toEqual({ xPct: STICKER_X_BOUNDS.min, yPct: STICKER_Y_BOUNDS.min })
  })

  it('stickerPctFromPointerDelta: сдвиг 50% ширины области добавляет 50 к xPct', () => {
    const r = stickerPctFromPointerDelta(200, 100, 100, 0, 10, 20)
    expect(r.xPct).toBeCloseTo(60, 5)
    expect(r.yPct).toBe(20)
  })
})
