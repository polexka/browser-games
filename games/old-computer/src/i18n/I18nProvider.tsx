import { useCallback, useEffect, useMemo, type ReactNode } from 'react'
import { useGameStore } from '../store/useGameStore'
import { I18nContext, type I18nContextValue } from './context'
import { en } from './locales/en'
import { ru } from './locales/ru'

function getByPath(obj: unknown, path: string): string | undefined {
  const parts = path.split('.')
  let cur: unknown = obj
  for (const p of parts) {
    if (cur && typeof cur === 'object' && p in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[p]
    } else {
      return undefined
    }
  }
  return typeof cur === 'string' ? cur : undefined
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useGameStore((s) => s.locale)
  const setLocale = useGameStore((s) => s.setLocale)
  const dict = locale === 'en' ? en : ru

  const t = useCallback(
    (path: string, index?: number) => {
      if (path === 'virus.lines' && typeof index === 'number') {
        const lines = dict.virus.lines
        return lines[index % lines.length] ?? ''
      }
      return getByPath(dict, path) ?? path
    },
    [dict],
  ) as I18nContextValue['t']

  const value = useMemo(() => ({ locale, setLocale, dict, t }), [locale, setLocale, dict, t])

  useEffect(() => {
    document.title = dict.start.title
    document.documentElement.lang = locale === 'en' ? 'en' : 'ru'
  }, [dict.start.title, locale])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
