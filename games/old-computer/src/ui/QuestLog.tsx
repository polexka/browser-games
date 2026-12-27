import { memo, useMemo } from 'react'
import { getQuestNextStepKey, type QuestNextStepKey } from '../game/questNextStep'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

export const QuestLog = memo(function QuestLog() {
  const { dict } = useI18n()
  const flags = useGameStore((s) => s.flags)
  const unlocked = useGameStore((s) => s.systemState.unlockedFiles)
  const cursedUi = useGameStore((s) => s.cursedUi)
  const expanded = useGameStore((s) => s.questLogExpanded)

  const delayed = useMemo(() => {
    const keys = ['delayed_90s', 'delayed_4m', 'delayed_8m', 'delayed_12m'] as const
    const done = keys.filter((k) => unlocked.includes(k)).length
    return `${done}/${keys.length}`
  }, [unlocked])

  const sigils = useMemo(() => {
    const a = Boolean(flags.quest_hint_hex)
    const b = Boolean(flags.quest_hint_digit)
    const c = Boolean(flags.quest_hint_koi)
    return `${[a, b, c].filter(Boolean).length}/3`
  }, [flags.quest_hint_digit, flags.quest_hint_hex, flags.quest_hint_koi])

  const nextKey = useMemo(() => getQuestNextStepKey(flags, unlocked), [flags, unlocked])
  const nextStepBody = (dict.questLog as Record<QuestNextStepKey, string>)[nextKey]

  if (!expanded) return null

  return (
    <div
      className={`pointer-events-none absolute bottom-12 right-2 z-[180000] max-w-[min(92vw,300px)] rounded border border-white/25 bg-black/40 px-2 py-2 text-[10px] leading-snug text-white/90 shadow-md backdrop-blur-sm ${
        cursedUi ? '-translate-x-1 rotate-1 text-right' : ''
      }`}
    >
      <div className={`mb-1.5 rounded border border-amber-400/35 bg-amber-500/15 px-1.5 py-1.5 text-[10px] leading-snug text-amber-50`}>
        <div className="font-bold text-amber-100/95">{dict.questLog.nextStepLabel}</div>
        <div className="mt-0.5 text-white/95">{nextStepBody}</div>
      </div>
      <div className={`mb-1 font-bold text-white/95 ${cursedUi ? 'text-[9px] tracking-widest' : ''}`}>
        {cursedUi ? dict.questLog.titleCursed : dict.questLog.title}
      </div>
      <div>
        {dict.questLog.bin}: {unlocked.includes('lost_memo') ? dict.questLog.yes : dict.questLog.no}
      </div>
      <div>
        {dict.questLog.lights}: {flags.lights_solved ? dict.questLog.yes : dict.questLog.no}
      </div>
      <div>
        {dict.questLog.delayed}: {delayed}
      </div>
      <div>
        {dict.questLog.sync}: {flags.vault_synced ? dict.questLog.ok : dict.questLog.dash}
      </div>
      <div>
        {dict.questLog.terminal}: {unlocked.includes('terminal') ? dict.questLog.yes : dict.questLog.no}
      </div>
      <div>
        {dict.questLog.sigils}: {sigils}
      </div>
      <div>
        {dict.questLog.protocol}: {flags.protocol_read ? dict.questLog.yes : dict.questLog.no}
      </div>
      <div>
        {dict.questLog.rename}: {flags.rename_quest_done ? dict.questLog.yes : dict.questLog.no}
      </div>
    </div>
  )
})
