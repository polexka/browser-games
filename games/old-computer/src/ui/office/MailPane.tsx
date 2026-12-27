import { memo, useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { MAILS_EN, MAILS_RU } from './officeData'

export const MailPane = memo(function MailPane() {
  const { t, locale } = useI18n()
  const mails = locale === 'en' ? MAILS_EN : MAILS_RU
  const [selected, setSelected] = useState<number | null>(null)
  const active = selected !== null ? mails[selected] : null

  return (
    <div className="flex h-full min-h-0">
      <ul className="w-[38%] shrink-0 divide-y divide-slate-200 border-r border-slate-200 bg-slate-50/80 text-[11px]">
        {mails.map((m, i) => (
          <li key={m.subj} className="min-w-0">
            <button
              type="button"
              onClick={() => setSelected(i)}
              className={
                'w-full p-2 text-left transition-colors hover:bg-slate-100/90 ' +
                (selected === i
                  ? 'border-l-2 border-sky-500 bg-sky-50/90 pl-[6px]'
                  : 'border-l-2 border-transparent pl-2')
              }
            >
              <div className="font-bold text-slate-800">{m.subj}</div>
              <div className="truncate text-slate-500">{m.from}</div>
              <p className="mt-1 line-clamp-2 leading-snug text-slate-600">{m.body}</p>
            </button>
          </li>
        ))}
      </ul>
      <div className="min-w-0 flex-1 overflow-auto p-3 text-[11px] leading-relaxed">
        {active ? (
          <div className="text-slate-800">
            <h2 className="text-[13px] font-bold text-slate-900">{active.subj}</h2>
            <div className="mt-1 text-slate-500">{active.from}</div>
            <p className="mt-3 whitespace-pre-wrap text-slate-800">{active.body}</p>
          </div>
        ) : (
          <p className="text-slate-600">{t('office.pickMail')}</p>
        )}
      </div>
    </div>
  )
})
