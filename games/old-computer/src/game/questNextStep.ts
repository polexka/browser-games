/** Шаг основной линии. Тексты лежат в `dict.questLog.steps`, у каждого три уровня откровенности. */
export type QuestStepKey =
  | 'openProtocol'
  | 'hexFragment'
  | 'hexMemo'
  | 'digitLights'
  | 'digitWave'
  | 'koiNeighbors'
  | 'koiNet'
  | 'koiDirectory'
  | 'openTerminal'
  | 'enterSync'
  | 'afterVault'
  | 'done'

/** Сколько активной игры на одном шаге нужно, чтобы подсказка стала откровеннее (мс) */
export const HINT_LEVEL_MS = [2 * 60_000, 5 * 60_000] as const

export type HintLevel = 0 | 1 | 2

export function hintLevel(stuckMs: number): HintLevel {
  if (stuckMs >= HINT_LEVEL_MS[1]) return 2
  return stuckMs >= HINT_LEVEL_MS[0] ? 1 : 0
}

/** Начатый след важнее нетронутого: подсказываем то, чем игрок уже занят. */
export function getQuestStep(flags: Record<string, boolean | undefined>, unlocked: readonly string[]): QuestStepKey {
  if (flags.vault_synced) return flags.saw_finale ? 'done' : 'afterVault'
  if (!flags.protocol_read) return 'openProtocol'

  const threads: { started: boolean; step: QuestStepKey }[] = []
  if (!flags.quest_hint_hex) {
    threads.push({
      started: Boolean(flags.fragment_read || flags.memo_read),
      step: flags.fragment_read ? 'hexMemo' : 'hexFragment',
    })
  }
  if (!flags.quest_hint_digit) {
    threads.push({
      started: Boolean(flags.waveform_seen || flags.lights_solved),
      step: flags.lights_solved ? 'digitWave' : 'digitLights',
    })
  }
  if (!flags.quest_hint_koi) {
    const step = !flags.neighbors_read ? 'koiNeighbors' : flags.internet_restored ? 'koiDirectory' : 'koiNet'
    threads.push({ started: Boolean(flags.neighbors_read || flags.directory_read), step })
  }
  const next = threads.find((t) => t.started) ?? threads[0]
  if (next) return next.step

  if (!unlocked.includes('terminal') || !flags.terminal_opened_once) return 'openTerminal'
  return 'enterSync'
}
