import { memo } from 'react'
import { isCompactDesktop } from '../game/desktopLayout'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

/** Первый запуск: короткая инструкция без чтения README. */
export const WelcomeOnboarding = memo(function WelcomeOnboarding() {
  const { dict } = useI18n()
  const seen = useGameStore((s) => s.getFlag('welcome_modal_seen'))
  const setFlag = useGameStore((s) => s.setFlag)
  const setQuestLogExpanded = useGameStore((s) => s.setQuestLogExpanded)

  if (seen) return null

  const onOk = () => {
    setFlag('welcome_modal_seen', true)
    setQuestLogExpanded(!isCompactDesktop(window.innerWidth))
  }

  return (
    // z-[550000]: выше стикеров (150000) и окон; ниже курсора (600000)
    <div
      className="pointer-events-auto fixed inset-0 z-[550000] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
    >
      <div
        className="w-full max-w-[400px] rounded-md border border-[#0a246a] bg-[var(--xp-surface)] p-4 text-[12px] text-slate-900 shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="welcome-title" className="mb-2 text-[14px] font-bold text-[#0a246a]">
          {dict.onboarding.title}
        </h2>
        <p className="mb-3 leading-relaxed text-slate-800">{dict.onboarding.lead}</p>
        <ul className="mb-3 list-disc space-y-1.5 pl-4 leading-relaxed text-slate-800">
          <li>{dict.onboarding.bullet1}</li>
          <li>{dict.onboarding.bullet2}</li>
          <li>{dict.onboarding.bullet3}</li>
        </ul>
        <p className="mb-4 text-[11px] leading-relaxed text-slate-600">{dict.onboarding.foot}</p>
        <div className="flex justify-end">
          <button
            type="button"
            className="rounded border border-[#0a246a]/50 bg-[#316ac5] px-4 py-2 text-[11px] font-semibold text-white shadow-sm hover:bg-[#2858a8]"
            onClick={onOk}
          >
            {dict.onboarding.ok}
          </button>
        </div>
      </div>
    </div>
  )
})
