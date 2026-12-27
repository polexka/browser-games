import { createContext } from 'react'
import type { LocaleId } from '../store/useGameStore'
import type { MessageDict } from './locales/ru'

export type I18nContextValue = {
  locale: LocaleId
  setLocale: (l: LocaleId) => void
  dict: MessageDict
  t: {
    (path: 'virus.lines', index: number): string
    (path: string): string
  }
}

export const I18nContext = createContext<I18nContextValue | null>(null)
