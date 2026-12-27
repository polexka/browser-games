export const SYNC_CODE_NORMALIZED = '7F5KOI'

export function normalizeSyncCode(raw: string): string {
  return raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
}

export function isCorrectSyncCode(normalized: string): boolean {
  return normalized === SYNC_CODE_NORMALIZED
}
