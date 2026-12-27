const GLYPHS = '░▒▓█·∴∵012абвгдежзийклмнопрстуфхцчшщъыьэюя'

export function corruptText(input: string, intensity: number, seed: number): string {
  if (intensity <= 0) return input
  const chars = [...input]
  let s = seed % 100000
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
  return chars
    .map((ch) => {
      if (ch === '\n' || ch === '\r') return ch
      if (rnd() < intensity) {
        return GLYPHS[Math.floor(rnd() * GLYPHS.length)] ?? ch
      }
      return ch
    })
    .join('')
}
