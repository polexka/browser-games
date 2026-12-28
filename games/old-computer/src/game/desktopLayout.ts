/** Хаотичное размещение ярлыков без сетки: псевдослучай с проверкой пересечений */

export type Rect = { l: number; t: number; w: number; h: number }

/** Отступ от краёв padding-box при размещении ярлыков (совпадает с `placeNextDesktopIcon`) */
export const DESKTOP_ICON_PLACE_PAD = 8 as const

function overlaps(a: Rect, b: Rect, gap: number): boolean {
  return !(
    a.l + a.w + gap < b.l ||
    b.l + b.w + gap < a.l ||
    a.t + a.h + gap < b.t ||
    b.t + b.h + gap < a.t
  )
}

export function hashString(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * Размер зоны ярлыка для проверки пересечений.
 * Выше визуального «квадрата» иконки: строка имени, padding/gap на sm, и вертикальный drift
 * (он задаётся через transform и не расширяет absolute-обёртку — без запаса подпись уезжает к тулбару).
 */
export const DESKTOP_ICON_BOX = { w: 96, h: 100 } as const

/** Дополнительный отступ от нижнего края вьюпорта стола при размещении ярлыков */
export const DESKTOP_LAYOUT_BOTTOM_PAD = 10 as const

/** Зарезервировано под TopHud (скриншот / звук / новая игра), чтобы ярлыки туда не попадали */
export const DESKTOP_TOP_HUD_SAFE = { right: 340, top: 56 } as const

/**
 * Ниже этой ширины TopHud вёрсткой складывается в колонку справа (см. `TopHud.tsx`),
 * поэтому резерв по ширине/высоте другой, чем у горизонтальной полосы.
 */
export const DESKTOP_TOP_HUD_NARROW_VW = 720 as const

/** Стол уже этого значения — телефон: компактная сетка, меньше стикеров, свёрнутый журнал */
export function isCompactDesktop(vw: number): boolean {
  return vw < DESKTOP_TOP_HUD_NARROW_VW
}

/** Ячейка ярлыка на телефоне: подпись в две строки */
export const COMPACT_ICON_BOX = { w: 66, h: 78 } as const

/** Полоса под TopHud на телефоне: кнопки стоят в один ряд */
const COMPACT_HUD_STRIP = 40

/** Журнал сессии в правом нижнем углу; над ним же всплывают уведомления */
export const QUEST_LOG_RESERVE = { w: 316, h: 244 } as const

/** Минимальная полоса слева под колонку иконок (коробка + отступы) */
export const DESKTOP_ICON_STRIP_MIN = DESKTOP_ICON_BOX.w + 20

/**
 * Эффективный резерв под верхнюю панель: на узких окнах не отъедаем весь стол фиксированными 340px.
 */
export function desktopTopHudReserveForViewport(
  vw: number,
  vh: number,
  base: { right: number; top: number } = DESKTOP_TOP_HUD_SAFE,
): { right: number; top: number } {
  if (isCompactDesktop(vw)) return { right: vw, top: Math.min(COMPACT_HUD_STRIP, vh) }
  return {
    right: Math.min(base.right, Math.max(72, vw - DESKTOP_ICON_STRIP_MIN)),
    top: base.top,
  }
}

/** Прямоугольник под фиксированный TopHud — добавить в `occupied` перед размещением иконок */
export function desktopHudReserveRects(
  vw: number,
  vh: number,
  reserve?: { right: number; top: number },
): Rect[] {
  if (!reserve || reserve.right <= 0 || reserve.top <= 0) return []
  const rw = Math.min(reserve.right, vw)
  const rh = Math.min(reserve.top, vh)
  return [{ l: Math.max(0, vw - rw), t: 0, w: rw, h: rh }]
}

function iconToRect(left: number, top: number, box: { w: number; h: number }): Rect {
  return { l: left, t: top, w: box.w, h: box.h }
}

/** Жёстко удерживает левый верх ярлыка в пределах padding-box стола (на случай экстремально узкого окна). */
export function clampDesktopIconPosition(
  left: number,
  top: number,
  vw: number,
  vh: number,
  box: { w: number; h: number } = DESKTOP_ICON_BOX,
): { left: number; top: number } {
  const pad = DESKTOP_ICON_PLACE_PAD
  const maxL = vw - pad - box.w
  const maxT = vh - pad - box.h - DESKTOP_LAYOUT_BOTTOM_PAD
  let leftOut: number
  let topOut: number
  if (maxL < pad) {
    leftOut = Math.max(0, (vw - box.w) / 2)
  } else {
    leftOut = Math.max(pad, Math.min(left, maxL))
  }
  if (maxT < pad) {
    topOut = Math.max(0, (vh - box.h) / 2)
  } else {
    topOut = Math.max(pad, Math.min(top, maxT))
  }
  return { left: leftOut, top: topOut }
}

/**
 * Позиция внутри вьюпорта и не пересекается с `occupied` (HUD и уже принятые ярлыки).
 * Используется, чтобы при смене размера окна переразместить устаревшие координаты.
 */
export function isDesktopIconPlacementValid(
  left: number,
  top: number,
  occupied: readonly Rect[],
  vw: number,
  vh: number,
  box: { w: number; h: number } = DESKTOP_ICON_BOX,
  gap = 6,
): boolean {
  const pad = DESKTOP_ICON_PLACE_PAD
  if (left < pad || top < pad) return false
  if (left + box.w + pad > vw) return false
  if (top + box.h + pad + DESKTOP_LAYOUT_BOTTOM_PAD > vh) return false
  const r = iconToRect(left, top, box)
  return !occupied.some((p) => overlaps(r, p, gap))
}

/** Шаг плотного перебора, когда случайные броски не нашли места */
const SCAN_STEP = 8

type Point = { left: number; top: number }
type Box = { w: number; h: number }

/** Все точки перебора внутри стола */
function scanPoints(vw: number, vh: number, box: Box): Point[] {
  const pad = DESKTOP_ICON_PLACE_PAD
  const out: Point[] = []
  for (let top = pad; top + box.h + pad + DESKTOP_LAYOUT_BOTTOM_PAD <= vh; top += SCAN_STEP) {
    for (let left = pad; left + box.w + pad <= vw; left += SCAN_STEP) out.push({ left, top })
  }
  return out
}

/** Ближайшее к `from` свободное место или `null` */
function nearestFree(from: Point, occupied: readonly Rect[], vw: number, vh: number, box: Box, gap: number): Point | null {
  let best: Point | null = null
  let bestDist = Infinity
  for (const p of scanPoints(vw, vh, box)) {
    const dist = Math.hypot(p.left - from.left, p.top - from.top)
    if (dist < bestDist && isDesktopIconPlacementValid(p.left, p.top, occupied, vw, vh, box, gap)) {
      best = p
      bestDist = dist
    }
  }
  return best
}

/** Чистого места нет: из `points` берём то, где перекрытие с `occupied` наименьшее */
function leastOverlap(points: readonly Point[], occupied: readonly Rect[], box: Box): Point | null {
  let best: Point | null = null
  let bestCost = Infinity
  for (const p of points) {
    let cost = 0
    for (const o of occupied) {
      const w = Math.min(p.left + box.w, o.l + o.w) - Math.max(p.left, o.l)
      const h = Math.min(p.top + box.h, o.t + o.h) - Math.max(p.top, o.t)
      if (w > 0 && h > 0) cost += w * h
    }
    if (cost < bestCost) {
      best = p
      bestCost = cost
    }
  }
  return best
}

function scatterFree(id: string, occupied: readonly Rect[], vw: number, vh: number, box: Box, gap: number): Point | null {
  const pad = DESKTOP_ICON_PLACE_PAD
  const innerW = Math.max(1, vw - pad * 2 - box.w)
  const innerH = Math.max(1, vh - pad * 2 - box.h - DESKTOP_LAYOUT_BOTTOM_PAD)
  let seed = hashString(id)
  let first: Point | null = null
  for (let attempt = 0; attempt < 160; attempt++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const p = { left: pad + (seed % innerW), top: pad + ((seed >>> 15) % innerH) }
    first ??= p
    if (isDesktopIconPlacementValid(p.left, p.top, occupied, vw, vh, box, gap)) return p
  }
  return nearestFree(first ?? { left: pad, top: pad }, occupied, vw, vh, box, gap)
}

/** Первые ярлыки ложатся чистым хаосом; следующие экономят место */
const SCATTER_LOOSE = 4

/** Прижимает ярлык к соседям в одну из сторон: россыпь остаётся россыпью, но дыры не множатся */
function snug(id: string, from: Point, occupied: readonly Rect[], vw: number, vh: number, box: Box, gap: number): Point {
  const h = hashString(id)
  const dx = h & 1 ? 1 : -1
  const dy = h & 2 ? 1 : -1
  let p = from
  for (let moved = true; moved; ) {
    moved = false
    for (const [sx, sy] of [[0, dy], [dx, 0]]) {
      for (;;) {
        const next = { left: p.left + sx, top: p.top + sy }
        if (!isDesktopIconPlacementValid(next.left, next.top, occupied, vw, vh, box, gap)) break
        p = next
        moved = true
      }
    }
  }
  return p
}

/**
 * Одна иконка: псевдослучайная позиция, не пересекающаяся с `occupied` (hud + уже стоящие ярлыки).
 * Не мутирует `occupied`.
 */
export function placeNextDesktopIcon(
  id: string,
  occupied: readonly Rect[],
  vw: number,
  vh: number,
  box: { w: number; h: number } = DESKTOP_ICON_BOX,
): { left: number; top: number } {
  const p = scatterFree(id, occupied, vw, vh, box, 6) ??
    leastOverlap(scanPoints(vw, vh, box), occupied, box) ?? { left: 0, top: 0 }
  return clampDesktopIconPosition(p.left, p.top, vw, vh, box)
}

/** Ячейки ровной сетки: на телефоне по строкам, на широком столе по столбцам, как в старых Windows */
function gridSlots(vw: number, vh: number, compact: boolean): Point[] {
  const box = compact ? COMPACT_ICON_BOX : DESKTOP_ICON_BOX
  const pad = DESKTOP_ICON_PLACE_PAD
  const topPad = compact ? COMPACT_HUD_STRIP + 2 : pad
  const gap = compact ? 4 : 8
  const usableW = vw - pad * 2
  const cols = Math.max(1, Math.floor((usableW + gap) / (box.w + gap)))
  const rows = Math.max(1, Math.floor((vh - topPad - (compact ? 4 : pad) + gap) / (box.h + gap)))
  const pitchX = compact && cols > 1 ? (usableW - box.w) / (cols - 1) : box.w + gap
  const at = (c: number, r: number) => ({ left: pad + c * pitchX, top: topPad + r * (box.h + gap) })
  const out: Point[] = []
  if (compact) {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push(at(c, r))
  } else {
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) out.push(at(c, r))
  }
  return out
}

export type IconPositions = Record<string, { left: number; top: number }>

export type IconLayoutInput = {
  ids: readonly string[]
  /** Уже стоящие ярлыки: без причины не двигаем */
  prev: IconPositions
  vw: number
  vh: number
  /** Ровная сетка вместо россыпи (телефон или стол после синхронизации) */
  grid: boolean
  stickers: readonly Rect[]
  /** Размер стола изменился: стикеры сдвинулись вместе с ним, проверяем и стоящие ярлыки */
  recheckStickers?: boolean
  /** Ярлык, который только что бросил игрок: при споре за место уступает он */
  movedId?: string | null
}

/**
 * Раскладка всех ярлыков. Новые обходят верхнюю панель, журнал, стикеры и друг друга;
 * если игрок сам положил ярлык на стикер, это его дело.
 */
export function layoutDesktopIcons(input: IconLayoutInput): IconPositions {
  const { ids, prev, vw, vh, grid, stickers, recheckStickers, movedId } = input
  const compact = isCompactDesktop(vw)
  const box: Box = compact ? COMPACT_ICON_BOX : DESKTOP_ICON_BOX
  const gap = compact ? 2 : 6
  const panels = desktopHudReserveRects(vw, vh, desktopTopHudReserveForViewport(vw, vh))
  if (!compact) {
    panels.push({ l: vw - QUEST_LOG_RESERVE.w, t: vh - QUEST_LOG_RESERVE.h, ...QUEST_LOG_RESERVE })
  }
  const out: IconPositions = {}
  const taken: Rect[] = [...panels]
  const put = (id: string, p: Point) => {
    out[id] = p
    taken.push({ l: p.left, t: p.top, w: box.w, h: box.h })
  }
  const fits = (p: Point, occupied: readonly Rect[]) =>
    isDesktopIconPlacementValid(p.left, p.top, occupied, vw, vh, box, compact ? 0 : 2)

  const standing = ids.filter((id) => prev[id] && id !== movedId)
  for (const id of standing) {
    if (fits(prev[id], recheckStickers ? [...taken, ...stickers] : taken)) put(id, prev[id])
  }
  if (movedId && prev[movedId] && ids.includes(movedId)) {
    const p = prev[movedId]
    put(movedId, fits(p, taken) ? p : (nearestFree(p, taken, vw, vh, box, compact ? 0 : 2) ?? p))
  }

  const slots = grid ? gridSlots(vw, vh, compact) : []
  const free = (id: string, occupied: readonly Rect[]): Point | null => {
    if (!grid) {
      const p = scatterFree(id, occupied, vw, vh, box, gap)
      return p && Object.keys(out).length >= SCATTER_LOOSE ? snug(id, p, occupied, vw, vh, box, gap) : p
    }
    const slot = slots.find((p) => {
      const r = iconToRect(p.left, p.top, box)
      return !occupied.some((o) => overlaps(r, o, 1))
    })
    return slot ?? nearestFree({ left: 0, top: 0 }, occupied, vw, vh, box, 0)
  }
  for (const id of ids) {
    if (out[id]) continue
    const clean = free(id, [...taken, ...stickers])
    if (clean) {
      put(id, clean)
      continue
    }
    // Тесно: лезем под край стикера раньше, чем на другой ярлык
    const all = [...slots, ...scanPoints(vw, vh, box)]
    const apart = all.filter((p) => fits(p, taken))
    put(id, leastOverlap(apart, stickers, box) ?? leastOverlap(all, [...taken, ...stickers], box) ?? { left: 0, top: 0 })
  }
  return out
}
