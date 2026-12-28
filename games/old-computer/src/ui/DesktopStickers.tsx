import { memo, useCallback, useRef, useState, type RefObject } from 'react'
import { stickerPctFromPointerDelta } from '../game/stickerDragMath'
import { useI18n } from '../i18n/useI18n'
import { isCalm, useGameStore } from '../store/useGameStore'
import { visibleStickers } from '../game/stickerPlacement'
import { useCompactDesktop } from './useCompactDesktop'
import type { DesktopSticker } from '../game/desktopStickers'

function yellowStickerLine(s: DesktopSticker, yellowLines: readonly string[]): string {
  const m = /^st-(\d+)$/.exec(s.id)
  if (!m) return s.text
  const idx = Number(m[1]) - 1
  return yellowLines[idx] ?? s.text
}

type Props = {
  /** Область рабочего стола (без панели задач) */
  boundsRef: RefObject<HTMLElement | null>
}

function StickerCard({
  s,
  zIndex,
  onRaise,
  boundsRef,
  moveSticker,
  removeSticker,
  blueStickerContent,
  setBlueStickerContent,
}: {
  s: DesktopSticker
  zIndex: number
  onRaise: () => void
  boundsRef: RefObject<HTMLElement | null>
  moveSticker: (id: string, xPct: number, yPct: number) => void
  removeSticker: (id: string) => void
  blueStickerContent: string
  setBlueStickerContent: (v: string) => void
}) {
  const { dict } = useI18n()
  const calm = useGameStore(isCalm)
  const compact = useCompactDesktop()
  const st = dict.stickers
  const [dragging, setDragging] = useState(false)
  /** Плавное смещение во время drag без записи в стор на каждый move */
  const [livePct, setLivePct] = useState<{ xPct: number; yPct: number } | null>(null)
  const dragRef = useRef(false)
  const startRef = useRef({ cx: 0, cy: 0, xPct: 0, yPct: 0 })
  /** Последние экранные координаты указателя во время drag (важно для очень коротких жестов без pointermove). */
  const lastClientRef = useRef({ cx: 0, cy: 0 })
  const activePointerIdRef = useRef(0)
  const rawRafRef = useRef<number | null>(null)
  const removeRawListenerRef = useRef<(() => void) | null>(null)
  const isBlue = s.variant === 'blue' || s.editable

  const xPct = livePct?.xPct ?? s.xPct
  const yPct = livePct?.yPct ?? s.yPct

  const stopRawTracking = useCallback(() => {
    removeRawListenerRef.current?.()
    removeRawListenerRef.current = null
    if (rawRafRef.current != null) {
      cancelAnimationFrame(rawRafRef.current)
      rawRafRef.current = null
    }
  }, [])

  const applyClientToDrag = useCallback((cx: number, cy: number, syncVisual: boolean) => {
    lastClientRef.current = { cx, cy }
    const bounds = boundsRef.current?.getBoundingClientRect()
    if (!bounds) return
    const dx = cx - startRef.current.cx
    const dy = cy - startRef.current.cy
    const { xPct: nx, yPct: ny } = stickerPctFromPointerDelta(
      bounds.width,
      bounds.height,
      dx,
      dy,
      startRef.current.xPct,
      startRef.current.yPct,
    )
    if (syncVisual) setLivePct({ xPct: nx, yPct: ny })
  }, [boundsRef])

  const scheduleRawVisual = useCallback(() => {
    if (rawRafRef.current != null) return
    rawRafRef.current = requestAnimationFrame(() => {
      rawRafRef.current = null
      if (!dragRef.current) return
      const { cx, cy } = lastClientRef.current
      applyClientToDrag(cx, cy, true)
    })
  }, [applyClientToDrag])

  const finalizeDragToStore = useCallback(() => {
    const bounds = boundsRef.current?.getBoundingClientRect()
    if (!bounds) {
      setLivePct(null)
      return
    }
    const { cx, cy } = lastClientRef.current
    const dx = cx - startRef.current.cx
    const dy = cy - startRef.current.cy
    const { xPct: nx, yPct: ny } = stickerPctFromPointerDelta(
      bounds.width,
      bounds.height,
      dx,
      dy,
      startRef.current.xPct,
      startRef.current.yPct,
    )
    setLivePct(null)
    moveSticker(s.id, nx, ny)
  }, [boundsRef, moveSticker, s.id])

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return
      const t = e.target as HTMLElement
      if (t.closest('textarea') || t.closest('[data-sticker-close]')) return
      e.preventDefault()
      onRaise()
      const bounds = boundsRef.current?.getBoundingClientRect()
      if (!bounds) return
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      dragRef.current = true
      setDragging(true)
      activePointerIdRef.current = e.pointerId
      startRef.current = {
        cx: e.clientX,
        cy: e.clientY,
        xPct: s.xPct,
        yPct: s.yPct,
      }
      lastClientRef.current = { cx: e.clientX, cy: e.clientY }
      setLivePct({ xPct: s.xPct, yPct: s.yPct })

      stopRawTracking()
      const onRaw: EventListener = (ev) => {
        if (!(ev instanceof PointerEvent)) return
        if (!dragRef.current || ev.pointerId !== activePointerIdRef.current) return
        lastClientRef.current = { cx: ev.clientX, cy: ev.clientY }
        scheduleRawVisual()
      }
      if (typeof window !== 'undefined' && 'onpointerrawupdate' in window) {
        window.addEventListener('pointerrawupdate', onRaw, { passive: true })
        removeRawListenerRef.current = () => window.removeEventListener('pointerrawupdate', onRaw)
      }
    },
    [boundsRef, onRaise, s.xPct, s.yPct, scheduleRawVisual, stopRawTracking],
  )

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragRef.current) return
      const ne = e.nativeEvent
      const coalesced =
        typeof ne.getCoalescedEvents === 'function' ? ne.getCoalescedEvents() : []
      const samples = coalesced.length > 0 ? coalesced : [ne]
      for (const ev of samples) {
        applyClientToDrag(ev.clientX, ev.clientY, true)
      }
    },
    [applyClientToDrag],
  )

  const endDrag = useCallback(
    (e: React.PointerEvent) => {
      if (!dragRef.current) return
      dragRef.current = false
      setDragging(false)
      stopRawTracking()
      lastClientRef.current = { cx: e.clientX, cy: e.clientY }
      try {
        ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
      finalizeDragToStore()
    },
    [finalizeDragToStore, stopRawTracking],
  )

  // Размеры повторяет `stickerBox` в `game/stickerPlacement.ts`
  const sizeClass = compact
    ? 'w-[min(44vw,168px)] p-1.5 text-[10px]'
    : `${isBlue ? 'w-[min(44vw,220px)]' : 'w-[min(44vw,200px)]'} p-2.5 text-[11px]`
  const baseChrome = isBlue
    ? 'pointer-events-auto absolute touch-none rounded-sm border border-sky-300/80 bg-gradient-to-br from-sky-100/95 to-cyan-200/90 leading-snug text-sky-950 shadow-[2px_3px_0_rgba(0,0,0,0.18)] select-none'
    : 'pointer-events-auto absolute touch-none rounded-sm border border-amber-200/70 bg-gradient-to-br from-yellow-100/95 to-amber-200/90 leading-snug text-amber-950 shadow-[2px_3px_0_rgba(0,0,0,0.2)] select-none'

  return (
    <div
      data-testid={`desktop-sticker-${s.id}`}
      data-cursor="grab"
      className={`${baseChrome} ${sizeClass}`}
      style={{
        left: `${xPct}%`,
        top: `${yPct}%`,
        zIndex: dragging ? 200 : zIndex,
        transform: dragging
          ? 'scale(1.03) rotate(0deg)'
          : // Вечером бумажки висят ровно
            `rotate(${calm ? 0 : isBlue ? 0.8 : -1.2}deg)`,
        transition: dragging ? undefined : 'transform 0.12s ease-out',
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={() => {
        if (!dragRef.current) return
        dragRef.current = false
        setDragging(false)
        stopRawTracking()
        finalizeDragToStore()
      }}
    >
      <div className="mb-1 flex items-start justify-between gap-1">
        <div className={`min-w-0 font-bold ${isBlue ? 'text-sky-900/90' : 'text-amber-800/90'}`}>
          {isBlue ? st.labelBlue : st.labelDefault}
        </div>
        <button
          type="button"
          data-sticker-close
          data-testid={`sticker-close-${s.id}`}
          aria-label={st.closeAria}
          className={
            isBlue
              ? '-mr-0.5 -mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-sky-400/60 bg-white/70 text-[14px] leading-none text-sky-900/80 shadow-sm hover:bg-white/95'
              : '-mr-0.5 -mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-amber-300/70 bg-white/70 text-[14px] leading-none text-amber-900/80 shadow-sm hover:bg-white/95'
          }
          onPointerDown={(e) => {
            e.stopPropagation()
            e.preventDefault()
          }}
          onClick={(e) => {
            e.stopPropagation()
            removeSticker(s.id)
          }}
        >
          ×
        </button>
      </div>
      {isBlue ? (
        <textarea
          data-cursor="text"
          value={blueStickerContent}
          onChange={(e) => setBlueStickerContent(e.target.value)}
          onPointerDown={(e) => e.stopPropagation()}
          rows={compact ? 2 : 4}
          spellCheck={false}
          className="w-full cursor-text resize-none rounded border border-sky-400/50 bg-white/85 p-1.5 font-[Tahoma] text-[11px] text-sky-950 shadow-inner outline-none"
          placeholder={st.bluePlaceholder}
        />
      ) : (
        <p>{yellowStickerLine(s, calm ? st.yellowLinesCalm : st.yellowLines)}</p>
      )}
    </div>
  )
}

export const DesktopStickers = memo(function DesktopStickers({ boundsRef }: Props) {
  const stickers = useGameStore((s) => s.stickers)
  const moveSticker = useGameStore((s) => s.moveSticker)
  const removeSticker = useGameStore((s) => s.removeSticker)
  const blueStickerContent = useGameStore((s) => s.blueStickerContent)
  const setBlueStickerContent = useGameStore((s) => s.setBlueStickerContent)

  const compact = useCompactDesktop()
  const shown = compact ? visibleStickers(stickers, 0) : stickers
  const zSeq = useRef(40)
  const [zById, setZById] = useState<Record<string, number>>({})

  const raiseSticker = useCallback((id: string) => {
    const z = ++zSeq.current
    setZById((m) => ({ ...m, [id]: z }))
  }, [])

  // Выше слоя иконок рабочего стола (см. stackZ / выделение в `Desktop.tsx`)
  return (
    <div className="pointer-events-none absolute inset-0 z-[150000]">
      {shown.map((s, index) => (
        <StickerCard
          key={s.id}
          s={s}
          zIndex={zById[s.id] ?? 10 + index}
          onRaise={() => raiseSticker(s.id)}
          boundsRef={boundsRef}
          moveSticker={moveSticker}
          removeSticker={removeSticker}
          blueStickerContent={blueStickerContent}
          setBlueStickerContent={setBlueStickerContent}
        />
      ))}
    </div>
  )
})
