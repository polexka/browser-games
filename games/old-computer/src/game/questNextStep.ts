/** Ключ строки в `dict.questLog` для подсказки «следующий шаг» основной линии. */
export type QuestNextStepKey =
  | 'nextOpenProtocol'
  | 'nextCollectSigils'
  | 'nextWaitTerminal'
  | 'nextOpenTerminal'
  | 'nextEnterSync'
  | 'nextAfterVault'
  | 'nextDone'

export function getQuestNextStepKey(
  flags: Record<string, boolean | undefined>,
  unlocked: string[],
): QuestNextStepKey {
  if (!flags.protocol_read) return 'nextOpenProtocol'
  const sigils =
    Boolean(flags.quest_hint_hex) &&
    Boolean(flags.quest_hint_digit) &&
    Boolean(flags.quest_hint_koi)
  if (!sigils) return 'nextCollectSigils'
  if (!unlocked.includes('terminal')) return 'nextWaitTerminal'
  if (!flags.vault_synced) {
    if (!flags.terminal_opened_once) return 'nextOpenTerminal'
    return 'nextEnterSync'
  }
  if (!flags.saw_finale) return 'nextAfterVault'
  return 'nextDone'
}
