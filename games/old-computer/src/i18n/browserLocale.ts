import type { LocaleId } from '../store/useGameStore'

const RUSSIAN_UI_LANGUAGES = new Set(['ru', 'be', 'kk', 'uk', 'uz'])

/** Язык интерфейса по языку браузера — пока игрок не выбрал его сам в «Параметрах». */
export function localeFromLanguageTag(tag: string): LocaleId {
  return RUSSIAN_UI_LANGUAGES.has(tag.toLowerCase().split('-')[0]) ? 'ru' : 'en'
}
