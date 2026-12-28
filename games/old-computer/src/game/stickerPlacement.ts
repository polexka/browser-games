import {
  DESKTOP_ICON_BOX,
  desktopHudReserveRects,
  desktopTopHudReserveForViewport,
  isCompactDesktop,
  QUEST_LOG_RESERVE,
  type Rect,
} from './desktopLayout'
import type { DesktopSticker } from './desktopStickers'
import { STICKER_X_BOUNDS, STICKER_Y_BOUNDS } from './stickerDragMath'

type IconPosition = { id: string; left: number; top: number }

/** Запас на поворот стикера и покачивание иконок */
const GAP = 10
const RANDOM_ATTEMPTS = 300
const GRID_STEP = 12

/** Иконки, с которых начинается сюжет: если места не хватает, их закрываем в последнюю очередь */
const STORY_ICON_IDS = new Set(['readme', 'protocol'])
const STORY_ICON_WEIGHT = 1000

/** На телефоне остаются один жёлтый и один голубой: четыре бумажки там закрывают полстола */
const COMPACT_STICKER_IDS = new Set(['st-1', 'st-blue'])
const COMPACT_DOCK_PAD = 8

export function visibleStickers(stickers: readonly DesktopSticker[], vw: number): DesktopSticker[] {
  return stickers.filter((s) => !isCompactDesktop(vw) || COMPACT_STICKER_IDS.has(s.id))
}

export function stickerBox(sticker: DesktopSticker, vw: number): { w: number; h: number } {
  const blue = sticker.variant === 'blue'
  if (isCompactDesktop(vw)) return { w: Math.min(vw * 0.44, 168), h: blue ? 84 : 62 }
  return blue ? { w: Math.min(vw * 0.44, 220), h: 136 } : { w: Math.min(vw * 0.44, 200), h: 84 }
}

/** Прямоугольники уже разложенных и видимых стикеров: их обходят новые ярлыки */
export function stickerRects(stickers: readonly DesktopSticker[], vw: number, vh: number): Rect[] {
  return visibleStickers(stickers, vw)
    .filter((s) => !s.unplaced)
    .map((s) => ({ l: (s.xPct / 100) * vw, t: (s.yPct / 100) * vh, ...stickerBox(s, vw) }))
}

function overlapArea(a: Rect, b: Rect): number {
  const w = Math.min(a.l + a.w, b.l + b.w + GAP) - Math.max(a.l, b.l - GAP)
  const h = Math.min(a.t + a.h, b.t + b.h + GAP) - Math.max(a.t, b.t - GAP)
  return w > 0 && h > 0 ? w * h : 0
}

/** Телефон: видимые стикеры встают в ряд у нижнего края, под сеткой ярлыков */
function dockStickers(stickers: readonly DesktopSticker[], vw: number, vh: number): DesktopSticker[] {
  const row = visibleStickers(stickers, vw)
  return stickers.map((s) => {
    const i = row.indexOf(s)
    if (i < 0 || !s.unplaced) return s
    const box = stickerBox(s, vw)
    const l = COMPACT_DOCK_PAD + i * (box.w + COMPACT_DOCK_PAD)
    const t = vh - box.h - COMPACT_DOCK_PAD / 2
    return { ...s, xPct: (l / vw) * 100, yPct: (t / vh) * 100, unplaced: false }
  })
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
  if (isCompactDesktop(vw)) return dockStickers(stickers, vw, vh)
  const obstacles = [
    ...icons.map((p) => ({
      rect: { l: p.left, t: p.top, ...DESKTOP_ICON_BOX },
      weight: STORY_ICON_IDS.has(p.id) ? STORY_ICON_WEIGHT : 1,
    })),
    ...desktopHudReserveRects(vw, vh, desktopTopHudReserveForViewport(vw, vh)).map((rect) => ({ rect, weight: 1 })),
    { rect: { l: vw - QUEST_LOG_RESERVE.w, t: vh - QUEST_LOG_RESERVE.h, ...QUEST_LOG_RESERVE }, weight: 1 },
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
