import {
  DESKTOP_ICON_BOX,
  desktopHudReserveRects,
  desktopTopHudReserveForViewport,
  type Rect,
} from './desktopLayout'
import type { DesktopSticker } from './desktopStickers'
import { STICKER_X_BOUNDS, STICKER_Y_BOUNDS } from './stickerDragMath'

type IconPosition = { id: string; left: number; top: number }

/** Запас на поворот стикера и покачивание иконок */
const GAP = 10
const RANDOM_ATTEMPTS = 300
const GRID_STEP = 12

/** Журнал сессии в правом нижнем углу стола */
const QUEST_LOG_BOX = { w: 316, h: 220 } as const

/** Иконки, с которых начинается сюжет: если места не хватает, их закрываем в последнюю очередь */
const STORY_ICON_IDS = new Set(['readme', 'protocol'])
const STORY_ICON_WEIGHT = 1000

export function stickerBox(sticker: DesktopSticker, vw: number): { w: number; h: number } {
  return sticker.variant === 'blue'
    ? { w: Math.min(vw * 0.44, 220), h: 128 }
    : { w: Math.min(vw * 0.44, 200), h: 84 }
}

function overlapArea(a: Rect, b: Rect): number {
  const w = Math.min(a.l + a.w, b.l + b.w + GAP) - Math.max(a.l, b.l - GAP)
  const h = Math.min(a.t + a.h, b.t + b.h + GAP) - Math.max(a.t, b.t - GAP)
  return w > 0 && h > 0 ? w * h : 0
}

/**
 * Раскладывает ещё не разложенные стикеры случайно, но не поверх иконок, панелей и друг друга.
 * Если свободного места нет (узкий экран), берёт точку с наименьшим перекрытием.
 */
export function placeStickers(
  stickers: readonly DesktopSticker[],
  icons: readonly IconPosition[],
  vw: number,
  vh: number,
): DesktopSticker[] {
  const obstacles = [
    ...icons.map((p) => ({
      rect: { l: p.left, t: p.top, ...DESKTOP_ICON_BOX },
      weight: STORY_ICON_IDS.has(p.id) ? STORY_ICON_WEIGHT : 1,
    })),
    ...desktopHudReserveRects(vw, vh, desktopTopHudReserveForViewport(vw, vh)).map((rect) => ({ rect, weight: 1 })),
    { rect: { l: vw - QUEST_LOG_BOX.w, t: vh - QUEST_LOG_BOX.h, ...QUEST_LOG_BOX }, weight: 1 },
  ]
  const occupy = (s: DesktopSticker, l: number, t: number) =>
    obstacles.push({ rect: { l, t, ...stickerBox(s, vw) }, weight: 1 })

  for (const s of stickers) {
    if (!s.unplaced) occupy(s, (s.xPct / 100) * vw, (s.yPct / 100) * vh)
  }

  const placed = new Map<string, DesktopSticker>()
  // Крупный голубой — первым, пока есть большие свободные места
  const queue = stickers.filter((s) => s.unplaced)
  queue.sort((a, b) => stickerBox(b, vw).h - stickerBox(a, vw).h)
  for (const s of queue) {
    const box = stickerBox(s, vw)
    const minL = (STICKER_X_BOUNDS.min / 100) * vw
    const minT = (STICKER_Y_BOUNDS.min / 100) * vh
    const maxL = Math.max(minL, vw - box.w - GAP)
    const maxT = Math.max(minT, Math.min(vh - box.h - GAP, (STICKER_Y_BOUNDS.max / 100) * vh))

    let best = { l: minL, t: minT, cost: Infinity }
    const tryAt = (l: number, t: number): boolean => {
      let cost = 0
      for (const o of obstacles) cost += overlapArea({ l, t, ...box }, o.rect) * o.weight
      if (cost < best.cost) best = { l, t, cost }
      return cost === 0
    }
    let free = false
    for (let i = 0; i < RANDOM_ATTEMPTS && !free; i++) {
      free = tryAt(minL + Math.random() * (maxL - minL), minT + Math.random() * (maxT - minT))
    }
    for (let t = minT; t <= maxT && !free; t += GRID_STEP) {
      for (let l = minL; l <= maxL && !free; l += GRID_STEP) free = tryAt(l, t)
    }

    occupy(s, best.l, best.t)
    placed.set(s.id, { ...s, xPct: (best.l / vw) * 100, yPct: (best.t / vh) * 100, unplaced: false })
  }
  return stickers.map((s) => placed.get(s.id) ?? s)
}
