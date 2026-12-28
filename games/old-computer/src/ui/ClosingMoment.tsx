import { memo, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { getClosingNotes } from '../game/closingNotes'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

/** Сначала пусть стемнеет и ярлыки разойдутся по местам, потом слова */
const DELAY_MS = 3200
const LINE_STAGGER_S = 0.9

function ClosingDialog() {
  const { dict } = useI18n()
  const c = dict.closing
  const reduceMotion = useReducedMotion()
  const finish = useGameStore((s) => s.finishClosing)
  const [notes] = useState(() => {
    const s = useGameStore.getState()
    return getClosingNotes({
      flags: s.flags,
      unlocked: s.systemState.unlockedFiles,
      virusChatLength: s.virusChatLog.length,
      blueNote: s.blueStickerContent,
    })
  })
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    dialogRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish('stay')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [finish])

  const line = (i: number) => ({
    initial: { opacity: reduceMotion ? 1 : 0 },
    animate: { opacity: 1 },
    transition: reduceMotion ? { duration: 0 } : { duration: 1, delay: 0.4 + i * LINE_STAGGER_S },
  })

  return (
    <motion.div
      className="pointer-events-auto fixed inset-0 z-[555000] flex items-center justify-center overflow-y-auto bg-[#14142b]/60 p-4 backdrop-blur-[5px]"
      initial={{ opacity: reduceMotion ? 1 : 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduceMotion ? 0 : 1.2 }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="closing-title"
        data-testid="closing-moment"
        className="m-auto w-full max-w-[440px] text-[13px] leading-relaxed text-[#fdf1df] outline-none [text-shadow:0_1px_3px_rgba(0,0,0,0.6)]"
      >
        <h2 id="closing-title" className="mb-3 text-[20px] font-bold">
          {c.title}
        </h2>
        {c.lines.map((text, i) => (
          <motion.p key={text} className="mb-2" {...line(i)}>
            {text}
          </motion.p>
        ))}
        <motion.div className="mt-4" {...line(c.lines.length)}>
          {notes.length ? (
            <>
              <p className="mb-1 font-bold">{c.notesLabel}</p>
              <ul className="space-y-1" data-testid="closing-notes">
                {notes.map((k) => (
                  <li key={k}>{c.notes[k]}</li>
                ))}
              </ul>
            </>
          ) : (
            <p>{c.notesEmpty}</p>
          )}
        </motion.div>
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            className="min-h-10 rounded border border-[#fdf1df]/50 bg-black/35 px-4 py-2 text-[12px] hover:bg-black/55"
            onClick={() => finish('leave')}
          >
            {c.leave}
          </button>
          <button
            type="button"
            className="min-h-10 rounded border border-[#ffd98a]/70 bg-[#ffd98a]/20 px-4 py-2 text-[12px] hover:bg-[#ffd98a]/35"
            onClick={() => finish('stay')}
          >
            {c.stay}
          </button>
        </div>
      </div>
    </motion.div>
  )
}

/** Сцена конца рабочего дня. Флаг `closing_pending` переживает перезагрузку, пока игрок не ответил. */
export const ClosingMoment = memo(function ClosingMoment() {
  const pending = useGameStore((s) => Boolean(s.flags.closing_pending))
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!pending) return
    const id = window.setTimeout(() => setReady(true), DELAY_MS)
    return () => {
      window.clearTimeout(id)
      setReady(false)
    }
  }, [pending])

  return pending && ready ? <ClosingDialog /> : null
})
