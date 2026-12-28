/** Необязательное, что финал замечает и называет вслух (`dict.closing.notes`). */
export type ClosingNoteKey =
  | 'rename'
  | 'letters'
  | 'stranger'
  | 'mines'
  | 'buttons'
  | 'depth'
  | 'blueNote'

export type ClosingState = {
  flags: Record<string, boolean | undefined>
  unlocked: readonly string[]
  virusChatLength: number
  blueNote: string
}

export function getClosingNotes(s: ClosingState): ClosingNoteKey[] {
  const out: ClosingNoteKey[] = []
  if (s.flags.rename_quest_done) out.push('rename')
  if (s.unlocked.some((k) => k.startsWith('delayed_'))) out.push('letters')
  // Первая реплика — его приветствие; разговор начинается с ответа игрока
  if (s.virusChatLength > 1) out.push('stranger')
  if (s.flags.mines_won) out.push('mines')
  if (s.flags.button_caught) out.push('buttons')
  if (s.flags.deep_prize_seen) out.push('depth')
  if (s.blueNote.trim()) out.push('blueNote')
  return out
}
