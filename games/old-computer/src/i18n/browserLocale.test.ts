import { describe, expect, it } from 'vitest'
import { localeFromLanguageTag } from './browserLocale'

describe('localeFromLanguageTag', () => {
  it.each(['ru', 'ru-RU', 'be', 'kk-KZ', 'UK-ua', 'uz'])('%s → русский', (tag) => {
    expect(localeFromLanguageTag(tag)).toBe('ru')
  })

  it.each(['en-US', 'de', 'tr-TR', ''])('«%s» → английский', (tag) => {
    expect(localeFromLanguageTag(tag)).toBe('en')
  })
})
