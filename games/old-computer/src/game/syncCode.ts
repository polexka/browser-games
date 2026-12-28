export const SYNC_CODE_NORMALIZED = '7F5KOI'

/** Кириллические двойники: русская раскладка не должна ломать верный ответ */
const LOOKALIKES: Record<string, string> = { К: 'K', О: 'O', І: 'I', И: 'I', Ф: 'F', Х: 'X' }

/** Регистр, дефисы, пробелы и приставка `0x` не важны */
export function normalizeSyncCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[КОІИФХ]/g, (ch) => LOOKALIKES[ch])
    .replace(/[^A-Z0-9]/g, '')
    .replace(/^0X/, '')
}

export function isCorrectSyncCode(normalized: string): boolean {
  return normalized === SYNC_CODE_NORMALIZED
}
