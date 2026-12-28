import { describe, expect, it } from 'vitest'
import { deriveSigils, migrateQuestFlags } from './sigils'

describe('deriveSigils', () => {
  it('каждому следу нужны оба источника', () => {
    expect(deriveSigils({ fragment_read: true, waveform_read: true, neighbors_read: true })).toEqual({
      hex: false,
      digit: false,
      koi: false,
    })
    expect(
      deriveSigils({
        fragment_read: true,
        memo_read: true,
        waveform_read: true,
        lights_solved: true,
        neighbors_read: true,
        directory_read: true,
      }),
    ).toEqual({ hex: true, digit: true, koi: true })
  })
})

describe('migrateQuestFlags', () => {
  const old = { protocol_read: true, quest_hint_hex: true, quest_hint_digit: true, quest_hint_koi: true }

  it('старое «всё найдено» засчитывает файлы, но просит новые источники', () => {
    const f = migrateQuestFlags(old)
    expect(f).toMatchObject({ fragment_read: true, neighbors_read: true, quest_hint_hex: false, quest_hint_koi: false })
    expect(f.waveform_read).toBeUndefined()
  })

  it('пройденную игру не трогает', () => {
    expect(migrateQuestFlags({ ...old, vault_synced: true })).toEqual({ ...old, vault_synced: true })
  })

  it('повторная миграция ничего не меняет', () => {
    const once = migrateQuestFlags({ ...old, lights_solved: true, memo_read: true, directory_read: true })
    expect(once).toMatchObject({ quest_hint_hex: true, quest_hint_digit: true, quest_hint_koi: true })
    expect(migrateQuestFlags(once)).toEqual(once)
  })
})
