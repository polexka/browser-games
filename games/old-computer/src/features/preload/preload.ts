/**
 * Локальный прелоад без сетевых запросов: резервирует кадр и помечает готовность.
 */
export function runPreload(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve())
    })
  })
}
