import { describe, expect, it } from 'vitest'
import {
  clampDesktopIconPosition,
  DESKTOP_ICON_BOX,
  DESKTOP_ICON_PLACE_PAD,
  desktopHudReserveRects,
  desktopTopHudReserveForViewport,
  isDesktopIconPlacementValid,
  placeNextDesktopIcon,
} from './desktopLayout'

describe('desktopLayout', () => {
  it('placeNextDesktopIcon keeps icon inside viewport', () => {
    const vw = 320
    const vh = 500
    const reserve = desktopTopHudReserveForViewport(vw, vh)
    const occupied = desktopHudReserveRects(vw, vh, reserve)
    const p = placeNextDesktopIcon('test-file', occupied, vw, vh)
    const { w: bw, h: bh } = DESKTOP_ICON_BOX
    const pad = DESKTOP_ICON_PLACE_PAD
    expect(p.left).toBeGreaterThanOrEqual(0)
    expect(p.top).toBeGreaterThanOrEqual(0)
    expect(p.left + bw + pad).toBeLessThanOrEqual(vw)
    expect(p.top + bh + pad + 10).toBeLessThanOrEqual(vh)
  })

  it('invalidates position when window becomes narrower', () => {
    const wide = 900
    const narrow = 280
    const vh = 600
    const reserveWide = desktopTopHudReserveForViewport(wide, vh)
    const occWide = desktopHudReserveRects(wide, vh, reserveWide)
    // Ниже полосы HUD справа, но за пределами узкого окна по горизонтали
    const p = { left: 700, top: 120 }
    expect(isDesktopIconPlacementValid(p.left, p.top, occWide, wide, vh)).toBe(true)

    const reserveNarrow = desktopTopHudReserveForViewport(narrow, vh)
    const occNarrow = desktopHudReserveRects(narrow, vh, reserveNarrow)
    expect(isDesktopIconPlacementValid(p.left, p.top, occNarrow, narrow, vh)).toBe(false)
  })

  it('clampDesktopIconPosition never exceeds right edge', () => {
    const vw = 200
    const vh = 400
    const c = clampDesktopIconPosition(500, 10, vw, vh)
    expect(c.left + DESKTOP_ICON_BOX.w).toBeLessThanOrEqual(vw + 0.001)
    expect(c.left).toBeGreaterThanOrEqual(0)
  })
})
