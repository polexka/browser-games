import { describe, expect, it } from 'vitest'
import { ru } from '../../i18n/locales/ru'
import { tryTerminalEaster } from './terminalEaster'

const eggs = ru.terminalEggs

describe('tryTerminalEaster', () => {
  it('отвечает на whoami', () => {
    expect(tryTerminalEaster('whoami', '', eggs, 'ru')).toContain('guest@')
  })

  it('не перехватывает неизвестные команды', () => {
    expect(tryTerminalEaster('foobar', '', eggs, 'ru')).toBeNull()
  })
})
