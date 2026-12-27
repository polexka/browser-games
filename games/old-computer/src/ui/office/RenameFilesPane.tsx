import { memo, useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { useGameStore } from '../../store/useGameStore'

export const RenameFilesPane = memo(function RenameFilesPane() {
  const { t } = useI18n()
  const [renameInput, setRenameInput] = useState('')
  const renameDone = useGameStore((s) => Boolean(s.flags.rename_quest_done))
  const submitRenameQuest = useGameStore((s) => s.submitRenameQuest)

  return (
    <div className="space-y-2 p-2">
      <p className="text-[11px] leading-snug text-slate-700">{t('office.renameQuest')}</p>
      {renameDone ? (
        <div className="rounded border border-emerald-300/80 bg-emerald-50/90 p-2 text-[11px] text-emerald-900">
          {t('office.renameDone')}
        </div>
      ) : (
        <>
          <input
            value={renameInput}
            onChange={(e) => setRenameInput(e.target.value)}
            placeholder={t('office.renamePlaceholder')}
            className="w-full rounded border border-slate-300 px-2 py-1 text-[12px]"
          />
          <button
            type="button"
            className="rounded border border-[#0a246a]/40 bg-gradient-to-b from-white to-slate-100 px-3 py-1 text-[11px] font-semibold"
            onClick={() => submitRenameQuest(renameInput)}
          >
            {t('office.renameSubmit')}
          </button>
        </>
      )}
    </div>
  )
})
