import { memo } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { useGameStore } from '../../store/useGameStore'

export const WordPane = memo(function WordPane() {
  const { t } = useI18n()
  const doc = useGameStore((s) => s.officeWordContent)
  const setDoc = useGameStore((s) => s.setOfficeWordContent)

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-100 p-1 text-[10px]">
        <span className="rounded border border-slate-300 bg-white px-2 py-0.5">B</span>
        <span className="rounded border border-slate-300 bg-white px-2 py-0.5">I</span>
        <span className="rounded border border-slate-300 bg-white px-2 py-0.5">U</span>
        <span className="ml-auto text-slate-500">{t('office.wordToolbar')}</span>
      </div>
      <textarea
        value={doc}
        onChange={(e) => setDoc(e.target.value)}
        spellCheck={false}
        className="min-h-0 w-full flex-1 resize-none p-2 font-[Times_New_Roman,Georgia,serif] text-[13px] leading-relaxed outline-none"
      />
    </div>
  )
})
