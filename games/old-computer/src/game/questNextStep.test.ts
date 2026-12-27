import { describe, expect, it } from 'vitest'
import { getQuestNextStepKey } from './questNextStep'

describe('getQuestNextStepKey', () => {
  it('starts with protocol', () => {
    expect(getQuestNextStepKey({}, [])).toBe('nextOpenProtocol')
  })

  it('after protocol asks for sigils', () => {
    expect(
      getQuestNextStepKey({ protocol_read: true, quest_hint_hex: false }, ['protocol_open']),
    ).toBe('nextCollectSigils')
  })

  it('after vault points to finale', () => {
    expect(
      getQuestNextStepKey(
        {
          protocol_read: true,
          quest_hint_hex: true,
          quest_hint_digit: true,
          quest_hint_koi: true,
          vault_synced: true,
          saw_finale: false,
          terminal_opened_once: true,
        },
        ['terminal', 'vault', 'epilogue'],
      ),
    ).toBe('nextAfterVault')
  })
})
