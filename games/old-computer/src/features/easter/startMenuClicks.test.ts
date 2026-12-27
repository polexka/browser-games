import { describe, expect, it } from 'vitest'
import { registerStartMenuClick } from './startMenuClicks'

describe('registerStartMenuClick', () => {
  it('сбрасывает серию после паузы', () => {
    const t0 = 1_000_000
    const r1 = registerStartMenuClick({ count: 3, lastAt: t0 }, t0 + 800)
    expect(r1.fired).toBe(false)
    expect(r1.next.count).toBe(1)
  })

  it('срабатывает на 5-м быстром нажатии', () => {
    let s = { count: 0, lastAt: 0 }
    const t = 2_000_000
    for (let i = 0; i < 4; i++) {
      const r = registerStartMenuClick(s, t + i * 100)
      expect(r.fired).toBe(false)
      s = r.next
    }
    const fin = registerStartMenuClick(s, t + 400)
    expect(fin.fired).toBe(true)
    expect(fin.next.count).toBe(5)
  })
})
