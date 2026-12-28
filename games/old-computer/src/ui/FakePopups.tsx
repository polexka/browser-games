import { memo, useEffect } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { FakePopup } from '../features/glitch-system/glitchTypes'
import { useI18n } from '../i18n/useI18n'
import { useCompactDesktop } from './useCompactDesktop'
import { useGameStore } from '../store/useGameStore'

const TOAST_MS = 6000

function Toast({ popup }: { popup: FakePopup }) {
  const { dict } = useI18n()
  const reduceMotion = useReducedMotion()
  const dismiss = useGameStore((s) => s.dismissPopup)
  const cursedUi = useGameStore((s) => s.cursedUi)

  useEffect(() => {
    const id = window.setTimeout(() => dismiss(popup.id), TOAST_MS)
    return () => window.clearTimeout(id)
  }, [dismiss, popup.id])

  return (
    <motion.div
      layout={!reduceMotion}
      data-testid="toast"
      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
      className="flex w-full items-start gap-2 rounded border border-[#7a6a2a] bg-[#ffffe1] py-1.5 pl-2.5 pr-1 text-[11px] leading-snug text-slate-900 shadow-[2px_3px_8px_rgba(0,0,0,0.35)]"
    >
      <div className="min-w-0 flex-1">
        <div className="font-bold">{popup.title}</div>
        <div className="line-clamp-3 break-words">{popup.message}</div>
      </div>
      <button
        type="button"
        aria-label={dict.fakePopups.closeAria}
        className="pointer-events-auto grid h-6 min-w-6 shrink-0 place-items-center rounded px-1 text-slate-600 hover:bg-black/10"
        onClick={() => dismiss(popup.id)}
      >
        {cursedUi ? <span className="text-[8px]">{dict.fakePopups.dismissCursed}</span> : '×'}
      </button>
    </motion.div>
  )
}

/**
 * Уведомления о настоящих событиях: всплывают над треем, в углу журнала,
 * куда ярлыки не ставятся, а на телефоне над верхней панелью.
 * Клики проходят сквозь них, ловит только крестик. Случайные глитч-попапы сюда не попадают, они сразу в трее.
 */
export const FakePopups = memo(function FakePopups() {
  const popups = useGameStore((s) => s.popups)
  const compact = useCompactDesktop()
  // На телефоне внизу окна и строка терминала: показываем одно, поверх верхних кнопок
  const shown = compact ? popups.slice(-1) : popups
  const trayOpen = useGameStore((s) => s.notificationCenterOpen)

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none absolute z-[490000] flex flex-col justify-end gap-1.5 ${
        compact ? 'inset-x-1.5 top-1' : 'bottom-12 right-2 w-[300px]'
      }`}
    >
      <AnimatePresence initial={false}>
        {trayOpen ? null : shown.map((p) => <Toast key={p.id} popup={p} />)}
      </AnimatePresence>
    </div>
  )
})
