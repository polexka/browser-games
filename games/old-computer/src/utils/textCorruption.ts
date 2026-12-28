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

/** Файлы, без которых код не вывести: портить в них можно только строки-комментарии `//` */
export const CLUE_FILE_IDS: ReadonlySet<string> = new Set([
  'readme',
  'protocol',
  'waveform',
  'neighbors',
  'fragment',
  'lost_memo',
  'lights_reward',
  'vault',
  'finale',
])

export function corruptFileText(fileId: string, input: string, intensity: number, seed: number): string {
  if (!CLUE_FILE_IDS.has(fileId)) return corruptText(input, intensity, seed)
  return input
    .split('\n')
    .map((line, i) => (line.startsWith('//') ? `//${corruptText(line.slice(2), intensity, seed + i * 31)}` : line))
    .join('\n')
}
