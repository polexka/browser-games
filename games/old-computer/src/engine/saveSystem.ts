/** Должен совпадать с `name` в `persist` у `useGameStore` */
export const SAVE_STORAGE_KEY = 'broken-desktop-save-v1'

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

export function readRawSave(): string | null {
  try {
    return localStorage.getItem(SAVE_STORAGE_KEY)
  } catch {
    return null
  }
}
