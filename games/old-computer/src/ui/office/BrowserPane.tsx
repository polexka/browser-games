import { memo, useCallback, useEffect, useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { useGameStore } from '../../store/useGameStore'
import { STATIC_PAGES_EN, STATIC_PAGES_RU, type FakePage } from './officeData'

function fillOfficeTpl(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{\{(\w+)\}\}/g, (_m, key) => String(vars[key] ?? ''))
}

type BreadKind = 0 | 1 | 2 | 3

function IqQuiz() {
  const { dict } = useI18n()
  const o = dict.office
  const qs = o.browserIqQuestions
  const [step, setStep] = useState(0)
  const [score, setScore] = useState(0)

  const cur = qs[step]
  if (step >= qs.length) {
    const label = fillOfficeTpl(o.browserIqDone, { score, total: qs.length })
    return <p className="leading-relaxed text-slate-700">{label}</p>
  }
  return (
    <div className="space-y-2">
      <p className="font-semibold text-[#0a246a]">{cur.q}</p>
      <div className="flex flex-col gap-1">
        {cur.opts.map((opt, i) => (
          <button
            key={opt}
            type="button"
            className="rounded border border-slate-300 bg-white px-2 py-1 text-left text-[11px] hover:bg-slate-50"
            onClick={() => {
              if (i === cur.ok) setScore((s) => s + 1)
              setStep((s) => s + 1)
            }}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  )
}

function BreadQuiz() {
  const { dict } = useI18n()
  const o = dict.office
  const qs = o.browserBreadQuestions
  const outcomes = o.browserBreadOutcomes
  const [step, setStep] = useState(0)
  const [scores, setScores] = useState(() => [0, 0, 0, 0])

  if (step >= qs.length) {
    const max = Math.max(...scores)
    const winner = scores.indexOf(max) as BreadKind
    const out = outcomes[winner]
    const lead = fillOfficeTpl(o.browserBreadLead, { title: out.title })
    return (
      <div className="space-y-2">
        <p className="font-semibold text-amber-950">{lead}</p>
        <p className="leading-relaxed text-slate-800">{out.line}</p>
      </div>
    )
  }

  const cur = qs[step]
  const progress = fillOfficeTpl(o.browserBreadProgress, { n: step + 1, total: qs.length })
  return (
    <div className="space-y-2">
      <p className="text-[11px] text-slate-600">{progress}</p>
      <p className="font-semibold text-[#0a246a]">{cur.q}</p>
      <div className="flex flex-col gap-1">
        {cur.choices.map((c) => (
          <button
            key={c.label}
            type="button"
            className="rounded border border-amber-300/80 bg-amber-50/90 px-2 py-1 text-left text-[11px] hover:bg-amber-100"
            onClick={() => {
              setScores((s) => {
                const n = [...s]
                n[c.bread as BreadKind]++
                return n
              })
              setStep((s) => s + 1)
            }}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function renderPageBody(page: FakePage) {
  // `key` со страницей: смена языка начинает тест заново
  if (page.kind === 'iq') return <IqQuiz key={page.title} />
  if (page.kind === 'bread') return <BreadQuiz key={page.title} />
  if (page.kind === 'directory') {
    return <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-slate-800">{page.body}</pre>
  }
  return <p className="leading-relaxed text-slate-700">{page.body}</p>
}

export const BrowserPane = memo(function BrowserPane() {
  const { t, locale } = useI18n()
  const internetOn = useGameStore((s) => Boolean(s.flags.internet_restored))
  const pages = locale === 'en' ? STATIC_PAGES_EN : STATIC_PAGES_RU
  const [addr, setAddr] = useState(pages[0].url)
  const [pageIdx, setPageIdx] = useState(0)
  const page = pages[pageIdx]

  const readingDirectory = internetOn && page.kind === 'directory'
  useEffect(() => {
    if (readingDirectory) useGameStore.getState().markClue('directory_read')
  }, [readingDirectory])

  const go = useCallback(() => {
    const i = pages.findIndex((p) => p.url === addr.trim())
    if (i >= 0) {
      setPageIdx(i)
      return
    }
    const guess = Math.abs(addr.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % pages.length
    setPageIdx(guess)
  }, [addr, pages])

  if (!internetOn) {
    return (
      <div className="flex h-full min-h-0 flex-col items-center justify-center gap-2 p-4 text-center">
        <div className="text-[36px] opacity-80">📡</div>
        <div className="text-[13px] font-bold text-rose-800">{t('office.offlineTitle')}</div>
        <p className="max-w-[280px] text-[11px] leading-relaxed text-slate-700">{t('office.offlineBody')}</p>
        <p className="text-[10px] text-slate-500">{t('office.offlineHint')}</p>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 gap-1">
        <div className="w-[34%] max-w-[140px] shrink-0 overflow-auto border-r border-slate-200 bg-slate-50/90 p-1 text-[10px]">
          <div className="mb-1 font-bold text-slate-600">{t('office.catalog')}</div>
          <ul className="space-y-0.5">
            {pages.map((p, i) => (
              <li key={p.url}>
                <button
                  type="button"
                  className={`w-full truncate rounded px-1 py-0.5 text-left hover:bg-white ${
                    pageIdx === i ? 'bg-white font-semibold text-[#0a246a]' : 'text-slate-700'
                  }`}
                  title={p.url}
                  onClick={() => {
                    setPageIdx(i)
                    setAddr(p.url)
                  }}
                >
                  {p.title}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex gap-1 border-b border-slate-200 p-1">
            <input
              value={addr}
              onChange={(e) => setAddr(e.target.value)}
              className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1 text-[11px]"
            />
            <button
              type="button"
              className="rounded border border-[#0a246a]/35 bg-gradient-to-b from-white to-slate-100 px-2 py-1 text-[11px]"
              onClick={go}
            >
              {t('office.go')}
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-2">
            <div className="mb-1 text-[10px] text-slate-500">{page.url}</div>
            <div className="mb-2 text-[13px] font-bold text-[#0a246a]">{page.title}</div>
            {renderPageBody(page)}
          </div>
        </div>
      </div>
    </div>
  )
})
