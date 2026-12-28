import { describe, expect, it } from 'vitest'
import { en } from '../i18n/locales/en'
import { ru } from '../i18n/locales/ru'
import { getQuestStep, HINT_LEVEL_MS, hintLevel } from './questNextStep'
import { SYNC_CODE_NORMALIZED } from './syncCode'

describe('getQuestStep', () => {
  it('начинает с протокола, потом ведёт по первому следу', () => {
    expect(getQuestStep({}, [])).toBe('openProtocol')
    expect(getQuestStep({ protocol_read: true }, ['protocol_open'])).toBe('hexFragment')
    expect(getQuestStep({ protocol_read: true, fragment_read: true }, [])).toBe('hexMemo')
  })

  it('подсказывает начатый след раньше нетронутого', () => {
    expect(getQuestStep({ protocol_read: true, neighbors_read: true }, [])).toBe('koiNet')
    expect(getQuestStep({ protocol_read: true, neighbors_read: true, internet_restored: true }, [])).toBe('koiDirectory')
    expect(getQuestStep({ protocol_read: true, lights_solved: true }, [])).toBe('digitWave')
  })

  it('после трёх следов ведёт в терминал, после кода — к финалу', () => {
    const all = { protocol_read: true, quest_hint_hex: true, quest_hint_digit: true, quest_hint_koi: true }
    expect(getQuestStep(all, ['terminal'])).toBe('openTerminal')
    expect(getQuestStep({ ...all, terminal_opened_once: true }, ['terminal'])).toBe('enterSync')
    expect(getQuestStep({ ...all, vault_synced: true }, [])).toBe('afterVault')
    expect(getQuestStep({ ...all, vault_synced: true, saw_finale: true }, [])).toBe('done')
  })
})

describe('подсказки', () => {
  it('становятся откровеннее со временем', () => {
    expect(hintLevel(0)).toBe(0)
    expect(hintLevel(HINT_LEVEL_MS[0])).toBe(1)
    expect(hintLevel(HINT_LEVEL_MS[1])).toBe(2)
  })

  it.each([
    ['ru', ru],
    ['en', en],
  ] as const)('%s: три уровня на каждом шаге, первый не называет файлов, готового кода нет нигде', (_, dict) => {
    for (const [step, texts] of Object.entries(dict.questLog.steps)) {
      expect(texts, step).toHaveLength(3)
      for (const text of texts) {
        expect(text).not.toMatch(/7F|KOI/)
        expect(text).not.toContain(SYNC_CODE_NORMALIZED)
      }
      if (/^(hex|digit|koi)/.test(step)) expect(texts[0]).not.toMatch(/\.(log|dat|txt|tsv|exe)/)
    }
  })
})
