import { memo, useMemo } from 'react'
import { QUEST_LOG_RESERVE } from '../game/desktopLayout'
import { getQuestStep, hintLevel } from '../game/questNextStep'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

const LETTER_KEYS = ['delayed_90s', 'delayed_4m', 'delayed_8m', 'delayed_12m']

export const QuestLog = memo(function QuestLog() {
  const { dict } = useI18n()
  const q = dict.questLog
  const flags = useGameStore((s) => s.flags)
  const unlocked = useGameStore((s) => s.systemState.unlockedFiles)
  const cursedUi = useGameStore((s) => s.cursedUi)
  const expanded = useGameStore((s) => s.questLogExpanded)
  const hintStep = useGameStore((s) => s.hintStep)
  const hintMs = useGameStore((s) => s.hintMs)

  const step = useMemo(() => getQuestStep(flags, unlocked), [flags, unlocked])
  const level = step === hintStep ? hintLevel(hintMs) : 0

  if (!expanded) return null

  const letters = LETTER_KEYS.filter((k) => unlocked.includes(k)).length
  const sigils = [flags.quest_hint_hex, flags.quest_hint_digit, flags.quest_hint_koi].filter(Boolean).length
  const yesNo = (v: boolean | undefined) => (v ? q.yes : q.no)
  const rows: [string, string][] = [
    [q.sigils, `${sigils}/3`],
    [q.bin, yesNo(unlocked.includes('lost_memo'))],
    [q.lights, yesNo(flags.lights_solved)],
    [q.net, yesNo(flags.internet_restored)],
    [q.delayed, `${letters}/${LETTER_KEYS.length}`],
    [q.rename, yesNo(flags.rename_quest_done)],
  ]

  return (
    <div
      data-testid="quest-log"
      className={`pointer-events-none absolute bottom-12 right-2 z-[180000] w-[300px] max-w-[92vw] overflow-hidden rounded border border-white/25 bg-slate-900/75 px-2 py-2 text-[11px] leading-snug text-white/90 shadow-md backdrop-blur-sm ${
        cursedUi ? '-translate-x-1 rotate-1 text-right' : ''
      }`}
      style={{ maxHeight: QUEST_LOG_RESERVE.h - 12 }}
    >
      <div className="mb-1.5 rounded border border-amber-400/35 bg-amber-500/15 px-1.5 py-1.5 text-amber-50">
        <div className="font-bold text-amber-100/95">{q.nextStepLabel}</div>
        <div className="mt-0.5 text-white/95" data-testid="quest-hint" data-hint-level={level}>
          {q.steps[step][level]}
        </div>
      </div>
      <div className={`mb-1 font-bold text-white/95 ${cursedUi ? 'text-[9px] tracking-widest' : ''}`}>
        {cursedUi ? q.titleCursed : q.title}
      </div>
      <div className="grid grid-cols-2 gap-x-3">
        {rows.map(([label, value]) => (
          <div key={label}>
            {label}: {value}
          </div>
        ))}
      </div>
    </div>
  )
})
