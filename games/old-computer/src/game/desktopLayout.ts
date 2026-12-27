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
  if (vw < DESKTOP_TOP_HUD_NARROW_VW) {
    const right = Math.min(176, Math.max(72, vw - DESKTOP_ICON_STRIP_MIN))
    const top = Math.min(150, Math.max(52, Math.round(vh * 0.2)))
    return { right, top }
  }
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
  const pad = DESKTOP_ICON_PLACE_PAD
  const bw = box.w
  const bh = box.h
  const innerW = Math.max(1, vw - pad * 2 - bw)
  const innerH = Math.max(1, vh - pad * 2 - bh - DESKTOP_LAYOUT_BOTTOM_PAD)
  const gap = 6

  const pack = (l: number, t: number) => clampDesktopIconPosition(l, t, vw, vh, box)

  let seed = hashString(id)
  for (let attempt = 0; attempt < 160; attempt++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const l = pad + (seed % innerW)
    const t = pad + ((seed >>> 15) % innerH)
    const rect: Rect = { l, t, w: bw, h: bh }
    if (!occupied.some((p) => overlaps(rect, p, gap))) {
      return pack(l, t)
    }
  }

  const cols = Math.max(1, Math.floor((vw - pad * 2) / (bw + gap + 4)))
  const maxRows = 120
  const h0 = hashString(`${id}:gridfc`)
  const maxTries = cols * maxRows + 120
  for (let k = 0; k < maxTries; k++) {
    const slot = (h0 + Math.imul(k, 2654435761)) >>> 0
    const col = slot % cols
    const row = Math.floor(slot / cols) % maxRows
    const l = pad + col * (bw + gap)
    const t = pad + row * (bh + gap)
    if (t + bh + pad + DESKTOP_LAYOUT_BOTTOM_PAD > vh) continue
    const rect: Rect = { l, t, w: bw, h: bh }
    if (!occupied.some((p) => overlaps(rect, p, gap))) {
      return pack(l, t)
    }
  }

  const bump = (hashString(`${id}:last`) % Math.max(1, innerH)) + occupied.length * 3
  return pack(pad, pad + (bump % Math.max(1, innerH)))
}
