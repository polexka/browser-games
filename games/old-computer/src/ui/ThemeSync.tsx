import { useEffect } from 'react'
import { useGameStore } from '../store/useGameStore'

/** Синхронизирует тему и режим «особого» UI с атрибутами на &lt;html&gt;. */
export function ThemeSync() {
  const themeId = useGameStore((s) => s.themeId)
  const cursedUi = useGameStore((s) => s.cursedUi)

  useEffect(() => {
    document.documentElement.dataset.theme = themeId
    document.documentElement.dataset.cursedUi = cursedUi ? '1' : '0'
  }, [themeId, cursedUi])

  return null
}
