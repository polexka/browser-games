import { describe, expect, it } from 'vitest'
import { INITIAL_FILES } from '../features/filesystem/initialFiles'
import { isFileAccessible, isFileVisibleOnDesktop } from './desktopVisibility'

describe('desktop visibility', () => {
  it('isFileAccessible: файлы без gate доступны', () => {
    const readme = INITIAL_FILES.find((f) => f.id === 'readme')
    expect(readme).toBeTruthy()
    expect(isFileAccessible(readme!, [])).toBe(true)
  })

  it('isFileAccessible: gate требует unlocked', () => {
    const frag = INITIAL_FILES.find((f) => f.id === 'fragment')
    expect(frag?.gate).toBe('fragment')
    expect(isFileAccessible(frag!, [])).toBe(false)
    expect(isFileAccessible(frag!, ['fragment'])).toBe(true)
  })

  it('isFileVisibleOnDesktop: скрывает при desktopIcon: false', () => {
    const browser = INITIAL_FILES.find((f) => f.id === 'app_browser')
    expect(browser?.desktopIcon).toBe(false)
    expect(isFileVisibleOnDesktop(browser!, [])).toBe(false)
  })

  it('isFileVisibleOnDesktop: папки на столе без gate', () => {
    const desk = INITIAL_FILES.find((f) => f.id === 'desk_office')
    expect(desk?.type).toBe('folder')
    expect(isFileVisibleOnDesktop(desk!, [])).toBe(true)
  })
})
