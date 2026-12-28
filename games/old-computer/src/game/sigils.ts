type Flags = Record<string, boolean | undefined>

/**
 * След засчитан, когда игрок увидел оба его источника:
 * A — битый сегмент + записка из корзины, B — плёнка при погашенных огоньках,
 * C — список соседей + домовая книга из сети.
 */
export function deriveSigils(flags: Flags): { hex: boolean; digit: boolean; koi: boolean } {
  return {
    hex: Boolean(flags.fragment_read && flags.memo_read),
    digit: Boolean(flags.waveform_read && flags.lights_solved),
    koi: Boolean(flags.neighbors_read && flags.directory_read),
  }
}

/** Записывает следы в прежние флаги `quest_hint_*`: на них смотрят терминал и журнал. */
export function withSigilFlags<T extends Flags>(flags: T): T {
  const s = deriveSigils(flags)
  return { ...flags, quest_hint_hex: s.hex, quest_hint_digit: s.digit, quest_hint_koi: s.koi }
}

/**
 * Сохранения до переделки квеста: один файл = одна подсказка. Прочитанное засчитываем,
 * новые источники (корзина, огоньки, сеть) остаются доступны, терминал не отбираем.
 */
export function migrateQuestFlags(flags: Record<string, boolean>): Record<string, boolean> {
  if (flags.vault_synced) return { ...flags }
  const next = { ...flags }
  if (flags.quest_hint_hex) next.fragment_read = true
  if (flags.quest_hint_koi) next.neighbors_read = true
  if (flags.quest_hint_digit && flags.lights_solved) next.waveform_read = true
  return withSigilFlags(next)
}
