import { memo, useMemo, useState } from 'react'
import { useI18n } from '../i18n/useI18n'
import { WordPane } from './office/WordPane'
import { SpreadsheetPane } from './office/SpreadsheetPane'

type Tab = 'word' | 'sheet'

export const OfficeSuitePanel = memo(function OfficeSuitePanel() {
  const { t } = useI18n()
  const [tab, setTab] = useState<Tab>('word')

  const tabBtn = useMemo(
    () =>
      (id: Tab, label: string) => (
        <button
          key={id}
          type="button"
          onClick={() => setTab(id)}
          className={`rounded-t border border-b-0 px-2 py-1 text-[11px] font-semibold ${
            tab === id
              ? 'border-slate-400 bg-white text-[#0a246a]'
              : 'border-transparent bg-slate-200/80 text-slate-600'
          }`}
        >
          {label}
        </button>
      ),
    [tab],
  )

  return (
    <div className="flex h-full min-h-0 flex-col gap-1 p-2 text-[12px] text-slate-800">
      <div className="flex flex-wrap gap-0.5 border-b border-slate-300/80 pb-0.5">
        {tabBtn('word', t('office.tabWord'))}
        {tabBtn('sheet', t('office.tabSheet'))}
      </div>
      <div className="min-h-0 flex-1 overflow-hidden rounded border border-slate-300/90 bg-white shadow-inner">
        {tab === 'word' ? <WordPane /> : <SpreadsheetPane />}
      </div>
    </div>
  )
})
