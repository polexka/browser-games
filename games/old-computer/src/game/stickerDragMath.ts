/** Доля рабочей области стола для позиции стикера (проценты). */
export const STICKER_X_BOUNDS = { min: 4, max: 88 } as const
export const STICKER_Y_BOUNDS = { min: 4, max: 90 } as const

export function clampStickerPct(xPct: number, yPct: number): { xPct: number; yPct: number } {
  return {
    xPct: Math.min(STICKER_X_BOUNDS.max, Math.max(STICKER_X_BOUNDS.min, xPct)),
    yPct: Math.min(STICKER_Y_BOUNDS.max, Math.max(STICKER_Y_BOUNDS.min, yPct)),
  }
}

export function stickerPctFromClientRects(
  bounds: Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>,
  sticker: Pick<DOMRectReadOnly, 'left' | 'top'>,
): { xPct: number; yPct: number } {
  const nx = sticker.left - bounds.left
  const ny = sticker.top - bounds.top
  const w = Math.max(1, bounds.width)
  const h = Math.max(1, bounds.height)
  const rawX = (nx / w) * 100
  const rawY = (ny / h) * 100
  return clampStickerPct(rawX, rawY)
}

/** Смещение указателя в пикселях → дельта к стартовым процентам внутри bounds. */
export function stickerPctFromPointerDelta(
  boundsWidth: number,
  boundsHeight: number,
  dxPx: number,
  dyPx: number,
  startXPct: number,
  startYPct: number,
): { xPct: number; yPct: number } {
  const w = Math.max(1, boundsWidth)
  const h = Math.max(1, boundsHeight)
  return clampStickerPct(startXPct + (dxPx / w) * 100, startYPct + (dyPx / h) * 100)
}
