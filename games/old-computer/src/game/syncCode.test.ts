import { describe, expect, it } from 'vitest'
import { isCorrectSyncCode, normalizeSyncCode, SYNC_CODE_NORMALIZED } from './syncCode'

describe('syncCode', () => {
  it('нормализует код: регистр, дефисы, пробелы', () => {
    expect(normalizeSyncCode('7f-5-koi')).toBe(SYNC_CODE_NORMALIZED)
    expect(normalizeSyncCode(' 7F 5 KOI ')).toBe(SYNC_CODE_NORMALIZED)
    expect(normalizeSyncCode('7F5KOI!!!')).toBe(SYNC_CODE_NORMALIZED)
  })

  it('прощает приставку 0x и русскую раскладку', () => {
    expect(normalizeSyncCode('0x7F-5-KOI')).toBe(SYNC_CODE_NORMALIZED)
    expect(normalizeSyncCode('7f5кои')).toBe(SYNC_CODE_NORMALIZED)
  })

  it('отклоняет неверный код', () => {
    expect(isCorrectSyncCode(normalizeSyncCode('7F5KOJ'))).toBe(false)
    expect(isCorrectSyncCode('')).toBe(false)
  })

  it('принимает эталон', () => {
    expect(isCorrectSyncCode(SYNC_CODE_NORMALIZED)).toBe(true)
  })
})
