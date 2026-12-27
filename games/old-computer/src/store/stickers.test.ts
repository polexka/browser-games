import { beforeEach, describe, expect, it } from 'vitest'
import { useGameStore } from './useGameStore'

describe('stickers в store', () => {
  beforeEach(() => {
    useGameStore.getState().hardResetGameSession()
  })

  it('moveSticker меняет координаты только у указанного id', () => {
    const before = useGameStore.getState().stickers
    expect(before.length).toBeGreaterThanOrEqual(2)
    const id0 = before[0]!.id
    const id1 = before[1]!.id
    const x0 = before[0]!.xPct
    useGameStore.getState().moveSticker(id1, 42, 43)
    const after = useGameStore.getState().stickers
    expect(after.find((s) => s.id === id0)!.xPct).toBe(x0)
    expect(after.find((s) => s.id === id1)!.xPct).toBe(42)
    expect(after.find((s) => s.id === id1)!.yPct).toBe(43)
  })

  it('последовательные moveSticker для разных id не затирают друг друга', () => {
    const ids = useGameStore.getState().stickers.map((s) => s.id)
    expect(ids.length).toBeGreaterThanOrEqual(3)
    useGameStore.getState().moveSticker(ids[0]!, 11, 12)
    useGameStore.getState().moveSticker(ids[1]!, 21, 22)
    useGameStore.getState().moveSticker(ids[2]!, 31, 32)
    const st = useGameStore.getState().stickers
    expect(st.find((s) => s.id === ids[0])!.xPct).toBe(11)
    expect(st.find((s) => s.id === ids[1])!.yPct).toBe(22)
    expect(st.find((s) => s.id === ids[2])!.xPct).toBe(31)
  })

  it('removeSticker убирает стикер из списка', () => {
    const id = useGameStore.getState().stickers[0]!.id
    const n = useGameStore.getState().stickers.length
    useGameStore.getState().removeSticker(id)
    const after = useGameStore.getState().stickers
    expect(after.length).toBe(n - 1)
    expect(after.some((s) => s.id === id)).toBe(false)
  })

  it('removeSticker голубого стикера очищает blueStickerContent', () => {
    useGameStore.getState().setBlueStickerContent('секрет')
    useGameStore.getState().removeSticker('st-blue')
    expect(useGameStore.getState().stickers.some((s) => s.id === 'st-blue')).toBe(false)
    expect(useGameStore.getState().blueStickerContent).toBe('')
  })
})
