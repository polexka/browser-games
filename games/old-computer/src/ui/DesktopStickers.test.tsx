import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { I18nProvider } from '../i18n/I18nProvider'
import { useGameStore } from '../store/useGameStore'
import { DesktopStickers } from './DesktopStickers'

describe('DesktopStickers', () => {
  beforeEach(() => {
    useGameStore.getState().hardResetGameSession()
  })

  it('рендерит по одному data-testid на каждый стикер из стора', () => {
    const ids = useGameStore.getState().stickers.map((s) => s.id)
    expect(ids.length).toBeGreaterThanOrEqual(4)

    const boundsRef = createRef<HTMLDivElement>()
    render(
      <I18nProvider>
        <div ref={boundsRef} style={{ width: 1000, height: 800, position: 'relative' }}>
          <DesktopStickers boundsRef={boundsRef} />
        </div>
      </I18nProvider>,
    )

    for (const id of ids) {
      expect(screen.getByTestId(`desktop-sticker-${id}`)).toBeTruthy()
    }
    expect(document.querySelectorAll('[data-testid^="desktop-sticker-"]').length).toBe(ids.length)
  })
})
