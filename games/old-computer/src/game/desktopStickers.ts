export type StickerVariant = 'yellow' | 'blue'

export type DesktopSticker = {
  id: string
  text: string
  /** 0–100 от ширины области стола */
  xPct: number
  /** 0–100 от высоты области стола */
  yPct: number
  variant?: StickerVariant
  /** Голубой стикер с полем заметки (текст в сторе `blueStickerContent`) */
  editable?: boolean
  /** Ещё не разложен: место подбирается при первом показе стола (`placeStickers`) */
  unplaced?: boolean
}

function rnd(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

export function cloneDefaultStickers(): DesktopSticker[] {
  const stickers: DesktopSticker[] = [0, 1, 2].map((i) => ({
    id: `st-${i + 1}`,
    /** Текст на экране берётся из i18n (`stickers.yellowLines`), поле для совместимости с сохранениями */
    text: '',
    xPct: rnd(6, 74),
    yPct: rnd(10, 68),
    variant: 'yellow' as const,
    unplaced: true,
  }))
  stickers.push({
    id: 'st-blue',
    text: '',
    xPct: rnd(18, 62),
    yPct: rnd(14, 58),
    variant: 'blue',
    editable: true,
    unplaced: true,
  })
  return stickers
}
