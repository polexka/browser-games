import type { FakePopup, GlitchType } from './glitchTypes'

const POPUP_MESSAGES_RU = [
  { title: 'Система', message: 'Память проверена. Результат: тихо.' },
  { title: 'Обновление', message: 'Ничего не обновлено. Время всё ещё мягкое.' },
  { title: 'Сеть', message: 'Соединение с нулём установлено стабильно.' },
] as const

const POPUP_MESSAGES_EN = [
  { title: 'System', message: 'Memory check complete. Result: quiet.' },
  { title: 'Update', message: 'Nothing was updated. Time is still soft.' },
  { title: 'Network', message: 'Connection to zero is stable.' },
] as const

export function glitchDurationMs(type: GlitchType): number {
  switch (type) {
    case 'cursor_lag':
      return 4200
    case 'icon_drift':
      return 12000
    case 'text_corruption':
      return 3500
    case 'flicker':
      return 600
    case 'ghost_cursor':
      return 2600
    case 'fake_popup':
      return 0
    default:
      return 2000
  }
}

export function randomPopup(locale: 'ru' | 'en'): FakePopup {
  const source = locale === 'en' ? POPUP_MESSAGES_EN : POPUP_MESSAGES_RU
  const pick = source[Math.floor(Math.random() * source.length)]
  return {
    id: `pop-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: pick.title,
    message: pick.message,
  }
}
