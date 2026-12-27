/** Сохранение корневого узла (игровой «экран») в PNG — общая логика для HUD и контекстного меню. */
export async function saveDesktopPngSnapshot(
  root: HTMLElement,
  inFlightRef: { current: boolean },
  onError: (message: string) => void,
): Promise<void> {
  if (inFlightRef.current) return
  inFlightRef.current = true
  try {
    const { toPng } = await import('html-to-image')
    const dataUrl = await toPng(root, {
      cacheBust: true,
      pixelRatio: Math.min(2, window.devicePixelRatio || 1),
    })
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = `broken-desktop-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.png`
    link.rel = 'noopener'
    link.click()
  } catch {
    onError('')
  } finally {
    inFlightRef.current = false
  }
}
