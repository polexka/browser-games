import { describe, expect, it } from 'vitest'
import { DESKTOP_ICON_BOX, placeNextDesktopIcon, type Rect } from './desktopLayout'
import { cloneDefaultStickers } from './desktopStickers'
import { placeStickers, stickerBox } from './stickerPlacement'

const hit = (a: Rect, b: Rect) => a.l < b.l + b.w && b.l < a.l + a.w && a.t < b.t + b.h && b.t < a.t + a.h

function layout(ids: string[], vw: number, vh: number) {
  const rects: Rect[] = []
  return ids.map((id) => {
    const p = placeNextDesktopIcon(id, rects, vw, vh)
    rects.push({ l: p.left, t: p.top, ...DESKTOP_ICON_BOX })
    return { id, ...p }
  })
}

describe('placeStickers', () => {
  const ids = ['readme', 'protocol', ...Array.from({ length: 12 }, (_, i) => `file-${i}`)]

  it('на 1280x676 стикеры не закрывают иконки и друг друга', () => {
    const icons = layout(ids, 1280, 676)
    for (let run = 0; run < 100; run++) {
      const rects = placeStickers(cloneDefaultStickers(), icons, 1280, 676).map((s) => ({
        l: (s.xPct / 100) * 1280,
        t: (s.yPct / 100) * 676,
        ...stickerBox(s, 1280),
      }))
      rects.forEach((r, i) => {
        expect(icons.some((p) => hit(r, { l: p.left, t: p.top, ...DESKTOP_ICON_BOX }))).toBe(false)
        expect(rects.slice(i + 1).some((o) => hit(r, o))).toBe(false)
      })
    }
  })

  it('не двигает уже разложенные стикеры', () => {
    const moved = cloneDefaultStickers().map((s) => ({ ...s, unplaced: false }))
    expect(placeStickers(moved, layout(ids, 1280, 676), 1280, 676)).toEqual(moved)
  })
})
