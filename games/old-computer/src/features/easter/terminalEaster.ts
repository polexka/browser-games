import type { MessageDict } from '../../i18n/locales/ru'
import type { UiLocale } from '../../i18n/desktopLocale'

function tpl(s: string, time: string): string {
  return s.replace('{{time}}', time)
}

/** Ответ пасхалки в терминале или null, если команда не распознана. */
export function tryTerminalEaster(
  cmd: string,
  arg: string,
  eggs: MessageDict['terminalEggs'],
  locale: UiLocale,
): string | null {
  const c = cmd.toLowerCase()
  const a = arg.trim().toLowerCase()

  switch (c) {
    case 'whoami':
      return eggs.whoami
    case 'ver':
    case 'version':
      return eggs.ver
    case 'sudo':
      return eggs.sudo
    case 'coffee':
      return eggs.coffee
    case 'make':
      if (a === 'coffee') return eggs.makeCoffee
      if (!a) return eggs.makeUsage
      return null
    case '42':
      return eggs.fortyTwo
    case 'xyzzy':
      return eggs.xyzzy
    case 'clippy':
      return eggs.clippy
    case 'matrix':
      return eggs.matrix
    case 'pwd':
      return eggs.pwd
    case 'date': {
      const loc = locale === 'en' ? 'en-US' : 'ru-RU'
      return tpl(eggs.date, new Date().toLocaleString(loc))
    }
    case 'love':
    case 'hug':
      return eggs.love
    default:
      return null
  }
}
