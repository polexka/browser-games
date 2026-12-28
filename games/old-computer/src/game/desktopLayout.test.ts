import { describe, expect, it } from 'vitest'
import {
  clampDesktopIconPosition,
  DESKTOP_ICON_BOX,
  DESKTOP_ICON_PLACE_PAD,
  desktopHudReserveRects,
  desktopTopHudReserveForViewport,
  COMPACT_ICON_BOX,
  isDesktopIconPlacementValid,
  layoutDesktopIcons,
  QUEST_LOG_RESERVE,
  placeNextDesktopIcon,
  type IconPositions,
  type Rect,
} from './desktopLayout'
import { INITIAL_FILES } from '../features/filesystem/initialFiles'
import { isFileVisibleOnDesktop } from './desktopVisibility'
import { cloneDefaultStickers } from './desktopStickers'
import { placeStickers, stickerRects } from './stickerPlacement'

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

const hit = (a: Rect, b: Rect) => a.l < b.l + b.w && b.l < a.l + a.w && a.t < b.t + b.h && b.t < a.t + a.h

describe('layoutDesktopIcons', () => {
  const early = INITIAL_FILES.filter((f) => isFileVisibleOnDesktop(f, [])).map((f) => f.id)
  const late = INITIAL_FILES.filter((f) => f.desktopIcon !== false && !early.includes(f.id)).map((f) => f.id)

  /** Сессия целиком: стол, стикеры, потом файлы сюжета по одному */
  function session(vw: number, vh: number, grid: boolean) {
    const box = grid && vw < 720 ? COMPACT_ICON_BOX : DESKTOP_ICON_BOX
    const base = { vw, vh, grid }
    let pos: IconPositions = layoutDesktopIcons({ ...base, ids: early, prev: {}, stickers: [] })
    const placed = placeStickers(cloneDefaultStickers(), early.map((id) => ({ id, ...pos[id] })), vw, vh)
    const stickers = stickerRects(placed, vw, vh)
    for (let i = 1; i <= late.length; i++) {
      const before = pos
      pos = layoutDesktopIcons({ ...base, ids: [...early, ...late.slice(0, i)], prev: before, stickers })
      for (const id of Object.keys(before)) expect(pos[id]).toEqual(before[id])
    }
    const icons = Object.values(pos).map((p) => ({ l: p.left, t: p.top, ...box }))
    return { icons, stickers }
  }

  it.each([
    [1280, 676, false],
    [1536, 820, false],
    [1280, 676, true],
    [390, 620, true],
  ])('%i×%i, сетка %s: все ярлыки игры не касаются стикеров, журнала и друг друга', (vw, vh, grid) => {
    for (let run = 0; run < 15; run++) {
      const { icons, stickers } = session(vw, vh, grid)
      const log = { l: vw - QUEST_LOG_RESERVE.w, t: vh - QUEST_LOG_RESERVE.h, ...QUEST_LOG_RESERVE }
      icons.forEach((r, i) => {
        expect(stickers.some((s) => hit(r, s))).toBe(false)
        if (vw >= 720) expect(hit(r, log)).toBe(false)
        expect(icons.slice(i + 1).some((o) => hit(r, o))).toBe(false)
      })
    }
  })

  it('брошенный на соседа ярлык сдвигается сам, сосед стоит', () => {
    const base = { ids: ['a', 'b'], vw: 1280, vh: 676, grid: false, stickers: [] }
    const pos = layoutDesktopIcons({
      ...base,
      prev: { a: { left: 200, top: 200 }, b: { left: 210, top: 210 } },
      movedId: 'a',
    })
    expect(pos.b).toEqual({ left: 210, top: 210 })
    expect(hit({ l: pos.a.left, t: pos.a.top, ...DESKTOP_ICON_BOX }, { l: 210, t: 210, ...DESKTOP_ICON_BOX })).toBe(false)
  })
})
