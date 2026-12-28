import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

type Btn = { id: 'ok' | 'cancel'; x: number; y: number }

const FLEE = 120
const PAD = 12

type Props = {
  windowId: string
}

export const SlipperyPanel = memo(function SlipperyPanel({ windowId }: Props) {
  const { dict } = useI18n()
  const slip = dict.slippery
  const closeWindow = useGameStore((s) => s.closeWindow)
  const boxRef = useRef<HTMLDivElement>(null)
  const [btns, setBtns] = useState<Btn[]>([
    { id: 'ok', x: 22, y: 58 },
    { id: 'cancel', x: 62, y: 58 },
  ])

  const nudge = useCallback((clientX: number, clientY: number) => {
    const el = boxRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const mx = clientX - r.left
    const my = clientY - r.top
    setBtns((prev) =>
      prev.map((b) => {
        const cx = (b.x / 100) * r.width
        const cy = (b.y / 100) * r.height
        const dx = cx - mx
        const dy = cy - my
        const dist = Math.hypot(dx, dy)
        if (dist > FLEE || dist < 1) return b
        const push = ((FLEE - dist) / FLEE) * 18
        const ux = dx / dist
        const uy = dy / dist
        let nx = b.x + ux * push
        let ny = b.y + uy * push
        nx = Math.min(100 - PAD, Math.max(PAD, nx))
        ny = Math.min(100 - PAD, Math.max(PAD, ny))
        return { ...b, x: nx, y: ny }
      }),
    )
  }, [])

  useEffect(() => {
    const onMove = (e: PointerEvent) => nudge(e.clientX, e.clientY)
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [nudge])

  const giveUp = useCallback(() => {
    closeWindow(windowId)
  }, [closeWindow, windowId])

  return (
    <div ref={boxRef} className="relative flex h-full min-h-[220px] flex-col gap-2 p-3 text-[12px] text-slate-800">
      <p className="leading-snug text-slate-700">{slip.intro}</p>
      <div className="relative min-h-[140px] flex-1 rounded border border-dashed border-slate-400/80 bg-gradient-to-b from-white to-slate-100/90">
        {btns.map((b) => (
          <button
            key={b.id}
            type="button"
            style={{ left: `${b.x}%`, top: `${b.y}%`, transform: 'translate(-50%, -50%)' }}
            className="absolute min-w-[72px] rounded border border-[#0a246a]/40 bg-gradient-to-b from-white to-slate-200 px-3 py-1 text-[11px] font-semibold shadow-sm"
            onClick={() => {
              useGameStore.getState().setFlag('button_caught', true)
              useGameStore.getState().pushPopup({
                id: `slip-${Date.now().toString(36)}`,
                title: dict.storePopups.terminalUnlockedTitle,
                message: b.id === 'ok' ? slip.caughtOk : slip.caughtCancel,
              })
            }}
          >
            {b.id === 'ok' ? slip.ok : slip.cancel}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="self-end rounded border border-slate-400 bg-white px-2 py-1 text-[11px] text-slate-600"
        onClick={giveUp}
      >
        {slip.honestExit}
      </button>
    </div>
  )
})
