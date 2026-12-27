import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

const PAINT_W = 480
const PAINT_H = 320

const PALETTE_HEX = [
  { hex: '#0a246a', labelKey: 'colorBlue' as const },
  { hex: '#000000', labelKey: 'colorBlack' as const },
  { hex: '#b91c1c', labelKey: 'colorRed' as const },
  { hex: '#15803d', labelKey: 'colorGreen' as const },
  { hex: '#a16207', labelKey: 'colorBrown' as const },
  { hex: '#7c3aed', labelKey: 'colorPurple' as const },
  { hex: '#ea580c', labelKey: 'colorOrange' as const },
  { hex: '#ffffff', labelKey: 'colorWhite' as const },
]

export const PaintPanel = memo(function PaintPanel() {
  const { dict } = useI18n()
  const paintUi = dict.paint
  const palette = useMemo(
    () => PALETTE_HEX.map((row) => ({ hex: row.hex, label: paintUi[row.labelKey] })),
    [paintUi],
  )
  const pushPopup = useGameStore((s) => s.pushPopup)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const last = useRef<{ x: number; y: number } | null>(null)

  const [color, setColor] = useState(PALETTE_HEX[0].hex)
  const [brush, setBrush] = useState(3)

  const markDrawn = useCallback(() => {
    useGameStore.getState().setPaintHasStrokes(true)
  }, [])

  useEffect(() => {
    useGameStore.getState().setPaintHasStrokes(false)
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1
    c.width = Math.floor(PAINT_W * dpr)
    c.height = Math.floor(PAINT_H * dpr)
    c.style.width = `${PAINT_W}px`
    c.style.height = `${PAINT_H}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, PAINT_W, PAINT_H)
  }, [])

  const pos = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current
    if (!c) return null
    const r = c.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    return { x, y }
  }, [])

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const c = canvasRef.current
      const ctx = c?.getContext('2d')
      const pt = pos(e)
      if (!ctx || !pt) return
      e.currentTarget.setPointerCapture(e.pointerId)
      drawing.current = true
      last.current = pt
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, brush / 2, 0, Math.PI * 2)
      ctx.fill()
      markDrawn()
    },
    [brush, color, pos, markDrawn],
  )

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!drawing.current) return
      const c = canvasRef.current
      const ctx = c?.getContext('2d')
      const pt = pos(e)
      if (!ctx || !pt || !last.current) return
      ctx.strokeStyle = color
      ctx.lineWidth = brush
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(last.current.x, last.current.y)
      ctx.lineTo(pt.x, pt.y)
      ctx.stroke()
      last.current = pt
      markDrawn()
    },
    [brush, color, pos, markDrawn],
  )

  const onPointerUp = useCallback(() => {
    drawing.current = false
    last.current = null
  }, [])

  const clear = useCallback(() => {
    const c = canvasRef.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const dpr = c.width / PAINT_W
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, PAINT_W, PAINT_H)
    useGameStore.getState().setPaintHasStrokes(false)
  }, [])

  const saveToComputer = useCallback(() => {
    const c = canvasRef.current
    if (!c) return
    c.toBlob(
      (blob) => {
        if (!blob) {
          pushPopup({
            id: `paint-dl-err-${Date.now().toString(36)}`,
            title: paintUi.popupTitle,
            message: paintUi.downloadErr,
          })
          return
        }
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
        a.href = url
        a.download = `paint-${stamp}.png`
        a.rel = 'noopener'
        document.body.appendChild(a)
        a.click()
        a.remove()
        URL.revokeObjectURL(url)
        pushPopup({
          id: `paint-dl-${Date.now().toString(36)}`,
          title: paintUi.popupTitle,
          message: paintUi.downloadOk,
        })
      },
      'image/png',
      1,
    )
  }, [paintUi.downloadErr, paintUi.downloadOk, paintUi.popupTitle, pushPopup])

  return (
    <div className="flex h-full flex-col gap-2 overflow-auto p-2 text-[12px]">
      <div className="flex flex-wrap items-center gap-2 rounded border border-slate-300/80 bg-white/90 p-2 shadow-inner">
        <span className="text-[11px] font-semibold text-slate-600">{paintUi.colorLabel}</span>
        <div className="flex flex-wrap gap-1">
          {palette.map((sw) => (
            <button
              key={sw.hex}
              type="button"
              title={sw.label}
              className={`h-7 w-7 rounded border-2 shadow-sm ${color === sw.hex ? 'border-amber-500 ring-1 ring-amber-400' : 'border-slate-400'} ${sw.hex === '#ffffff' ? 'ring-1 ring-slate-400' : ''}`}
              style={{ backgroundColor: sw.hex }}
              onClick={() => setColor(sw.hex)}
            >
              <span className="sr-only">{sw.label}</span>
            </button>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-1 text-[11px]">
          {paintUi.brush}
          <input
            type="range"
            min={1}
            max={18}
            value={brush}
            onChange={(e) => setBrush(Number(e.target.value))}
          />
        </label>
        <button
          type="button"
          className="rounded border border-sky-700/40 bg-sky-100 px-2 py-1 text-[11px] font-semibold text-sky-950"
          onClick={saveToComputer}
        >
          {paintUi.save}
        </button>
        <button
          type="button"
          className="rounded border border-slate-400 bg-slate-100 px-2 py-1 text-[11px]"
          onClick={clear}
        >
          {paintUi.clear}
        </button>
      </div>
      <canvas
        ref={canvasRef}
        className="touch-none cursor-crosshair rounded border border-black/20 bg-white shadow-inner"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />
      <p className="text-[10px] text-slate-500">{paintUi.footnote}</p>
    </div>
  )
})
