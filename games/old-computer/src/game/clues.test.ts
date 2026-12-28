import { describe, expect, it } from 'vitest'
import { INITIAL_FILES } from '../features/filesystem/initialFiles'
import { localizedFileContent, type UiLocale } from '../i18n/desktopLocale'
import { STATIC_PAGES_EN, STATIC_PAGES_RU } from '../ui/office/officeData'
import { corruptFileText } from '../utils/textCorruption'
import { SYNC_CODE_NORMALIZED } from './syncCode'

const text = (id: string, locale: UiLocale, flags = {}) =>
  localizedFileContent(INITIAL_FILES.find((f) => f.id === id)!, locale, flags)

describe.each(['ru', 'en'] as const)('улики (%s)', (locale) => {
  const pages = locale === 'en' ? STATIC_PAGES_EN : STATIC_PAGES_RU

  it('номер сегмента стоит между 0x7E и 0x80, но не назван', () => {
    const memo = text('lost_memo', locale)
    expect(memo).toMatch(/0x7E .*\n0x▒▒ .*\n0x80 /)
    // Перенос после F показан на том же листе
    expect(memo).toMatch(/0x6F .*\n0x70 /)
    expect(memo + text('fragment', locale)).not.toContain('7F')
  })

  it('на проявленной плёнке ровно пять вспышек, и число нигде не написано', () => {
    const film = text('waveform', locale, { lights_solved: true })
    const tops = film.split('\n').find((l) => l.includes('/\\'))!
    expect(tops.match(/\/\\/g)).toHaveLength(5)
    expect(film).not.toMatch(/пять|five|\d/i)
  })

  it('пока горят огоньки, считать на плёнке нечего', () => {
    expect(text('waveform', locale)).not.toContain('/\\')
  })

  it('тихий сосед находится по квартире, сокращение есть только в сети', () => {
    const quiet = text('neighbors', locale).split('\n').find((l) => l.startsWith('02'))!
    const flat = quiet.split('\t')[1]
    const book = pages.find((p) => p.kind === 'directory')!.body
    const row = book.split('\n').find((l) => new RegExp(`^\\S+ ${flat} `).test(l))!
    expect(row).toContain(SYNC_CODE_NORMALIZED.slice(3))
    expect(INITIAL_FILES.some((f) => text(f.id, locale, { lights_solved: true }).includes('KOI'))).toBe(false)
  })

  it('порча текста не касается улик', () => {
    for (const id of ['protocol', 'waveform', 'neighbors', 'fragment', 'lost_memo']) {
      const raw = text(id, locale, { lights_solved: true })
      const spoiled = corruptFileText(id, raw, 0.9, 42).split('\n')
      raw.split('\n').forEach((line, i) => {
        if (!line.startsWith('//')) expect(spoiled[i]).toBe(line)
      })
    }
  })
})
