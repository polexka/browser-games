import { memo, useCallback, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { motion } from 'framer-motion'
import { playWireConnect, playWireMismatch, playWireSelect } from '../features/audio/audioEngine'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

type WireId = 'r' | 'g' | 'b'

const WIRES: { id: WireId; label: string; color: string; glow: string }[] = [
  { id: 'r', label: 'PWR', color: '#e11d48', glow: 'rgba(225,29,72,0.65)' },
  { id: 'g', label: 'GND', color: '#22c55e', glow: 'rgba(34,197,94,0.65)' },
  { id: 'b', label: 'DATA', color: '#3b82f6', glow: 'rgba(59,130,246,0.65)' },
]

function bezierBetween(
  left: DOMRect,
  right: DOMRect,
  container: DOMRect,
): string {
  const x1 = left.right - container.left
  const y1 = left.top + left.height / 2 - container.top
  const x2 = right.left - container.left
  const y2 = right.top + right.height / 2 - container.top
  const cx1 = x1 + Math.max(48, (x2 - x1) * 0.35)
  const cx2 = x2 - Math.max(48, (x2 - x1) * 0.35)
  return `M ${x1} ${y1} C ${cx1} ${y1} ${cx2} ${y2} ${x2} ${y2}`
}

function Screw() {
  return (
    <span
      className="pointer-events-none inline-block h-2.5 w-2.5 rounded-full border border-white/10 bg-gradient-to-br from-zinc-500 to-zinc-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]"
      aria-hidden
    />
  )
}

function ChannelToggle({ active }: { active: boolean }) {
  return (
    <div className="flex items-center gap-2" aria-hidden>
      <span className="w-7 text-[8px] font-mono uppercase tracking-tight text-zinc-500">{active ? 'ON' : 'OFF'}</span>
      <div
        className={`relative h-5 w-10 rounded-full border border-black/40 shadow-[inset_0_2px_6px_rgba(0,0,0,0.55)] transition-colors duration-300 ${
          active ? 'bg-emerald-600/90' : 'bg-zinc-700/90'
        }`}
      >
        <motion.span
          className="absolute top-0.5 h-4 w-4 rounded-full bg-gradient-to-b from-zinc-100 to-zinc-400 shadow-md ring-1 ring-black/30"
          initial={false}
          animate={{ left: active ? 22 : 4 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        />
        {active ? (
          <span className="absolute -right-0.5 -top-1 h-1.5 w-1.5 rounded-full bg-lime-300 shadow-[0_0_8px_#bef264]" />
        ) : null}
      </div>
    </div>
  )
}

export const WirePuzzlePanel = memo(function WirePuzzlePanel() {
  const { t } = useI18n()
  const complete = useGameStore((s) => s.completeInternetRepair)
  const done = useGameStore((s) => Boolean(s.flags.internet_restored))
  const soundEnabled = useGameStore((s) => s.soundEnabled)
  const [selectedLeft, setSelectedLeft] = useState<WireId | null>(null)
  const [matched, setMatched] = useState<Partial<Record<WireId, boolean>>>({})
  const [pullPos, setPullPos] = useState<{ x: number; y: number } | null>(null)
  const [paths, setPaths] = useState<{ id: WireId; d: string; color: string; glow: string }[]>([])
  const [pullPath, setPullPath] = useState<{ d: string; color: string; glow: string } | null>(null)
  const [layoutTick, setLayoutTick] = useState(0)

  const rackRef = useRef<HTMLDivElement>(null)
  const leftRefs = useRef<Partial<Record<WireId, HTMLButtonElement | null>>>({})
  const rightRefs = useRef<Partial<Record<WireId, HTMLButtonElement | null>>>({})

  const [rightOrder] = useState(() => {
    const ids: WireId[] = ['r', 'g', 'b']
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[ids[i], ids[j]] = [ids[j], ids[i]]
    }
    return ids
  })

  const progress = WIRES.filter((w) => matched[w.id]).length

  const reset = useCallback(() => {
    setSelectedLeft(null)
    setMatched({})
    setPullPos(null)
  }, [])

  const onLeft = useCallback(
    (id: WireId) => {
      if (done) return
      playWireSelect(soundEnabled)
      setSelectedLeft(id)
      const rack = rackRef.current
      if (rack) {
        const r = rack.getBoundingClientRect()
        setPullPos({ x: r.width * 0.78, y: r.height * 0.5 })
      }
    },
    [done, soundEnabled],
  )

  const onRight = useCallback(
    (id: WireId) => {
      if (done || !selectedLeft) return
      if (selectedLeft === id) {
        playWireConnect(soundEnabled)
        setMatched((m) => ({ ...m, [id]: true }))
        setSelectedLeft(null)
        setPullPos(null)
        const next = { ...matched, [id]: true }
        if (WIRES.every((w) => next[w.id])) {
          complete()
        }
      } else {
        playWireMismatch(soundEnabled)
        setSelectedLeft(null)
        setPullPos(null)
      }
    },
    [complete, done, matched, selectedLeft, soundEnabled],
  )

  useLayoutEffect(() => {
    const rack = rackRef.current
    if (!rack) return
    const c = rack.getBoundingClientRect()
    const next: { id: WireId; d: string; color: string; glow: string }[] = []
    for (const w of WIRES) {
      if (!matched[w.id]) continue
      const L = leftRefs.current[w.id]
      const R = rightRefs.current[w.id]
      if (!L || !R) continue
      next.push({ id: w.id, d: bezierBetween(L.getBoundingClientRect(), R.getBoundingClientRect(), c), color: w.color, glow: w.glow })
    }
    // Пути проводов известны только после измерения кнопок в DOM
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPaths(next)

    if (selectedLeft && pullPos) {
      const L = leftRefs.current[selectedLeft]
      const meta = WIRES.find((x) => x.id === selectedLeft)
      if (L && meta) {
        const a = L.getBoundingClientRect()
        const x1 = a.right - c.left
        const y1 = a.top + a.height / 2 - c.top
        const x2 = pullPos.x
        const y2 = pullPos.y
        const cx1 = x1 + Math.max(40, (x2 - x1) * 0.4)
        const cx2 = x2 - Math.max(40, (x2 - x1) * 0.4)
        setPullPath({
          d: `M ${x1} ${y1} C ${cx1} ${y1} ${cx2} ${y2} ${x2} ${y2}`,
          color: meta.color,
          glow: meta.glow,
        })
      } else {
        setPullPath(null)
      }
    } else {
      setPullPath(null)
    }
  }, [matched, selectedLeft, pullPos, layoutTick])

  useLayoutEffect(() => {
    const rack = rackRef.current
    if (!rack) return
    const ro = new ResizeObserver(() => setLayoutTick((n) => n + 1))
    ro.observe(rack)
    return () => ro.disconnect()
  }, [])

  const onRackPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!selectedLeft || !rackRef.current) return
      const r = rackRef.current.getBoundingClientRect()
      setPullPos({ x: e.clientX - r.left, y: e.clientY - r.top })
    },
    [selectedLeft],
  )

  const onRackPointerLeave = useCallback(() => {
    if (selectedLeft) setPullPos(null)
  }, [selectedLeft])

  if (done) {
    return (
      <div className="relative flex h-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-emerald-950/90 via-[#0f172a] to-[#020617] p-4 text-center">
        <div className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(255,255,255,0.03) 2px, rgba(255,255,255,0.03) 4px)' }} />
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className="relative mb-3 flex h-16 w-16 items-center justify-center rounded-full border-2 border-emerald-400/80 bg-emerald-500/20 shadow-[0_0_32px_rgba(52,211,153,0.45)]"
        >
          <span className="text-3xl text-emerald-200">✓</span>
        </motion.div>
        <p className="relative max-w-[240px] text-[12px] font-semibold leading-snug text-emerald-100">{t('wire.done')}</p>
        <div className="relative mt-4 flex gap-2">
          {WIRES.map((w) => (
            <span key={w.id} className="h-2 w-6 rounded-sm shadow-[0_0_10px_currentColor]" style={{ backgroundColor: w.color, color: w.glow }} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 p-2 text-[12px] text-zinc-200">
      <div className="flex shrink-0 items-start justify-between gap-2 px-1">
        <p className="max-w-[min(100%,280px)] leading-snug text-zinc-400">{t('wire.intro')}</p>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="font-mono text-[10px] text-zinc-500">
            {progress}/{WIRES.length}
          </span>
          <button
            type="button"
            className="rounded border border-amber-600/50 bg-gradient-to-b from-amber-700/80 to-amber-900/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
            onClick={reset}
          >
            {t('wire.reset')}
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-zinc-600/70 bg-gradient-to-b from-[#2e3038] via-[#1f2128] to-[#14151a] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
        <div className="flex shrink-0 items-center justify-between border-b border-zinc-700/60 bg-black/15 px-2.5 py-2">
          <div className="flex items-center gap-2">
            <Screw />
            <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-400">{t('wire.rackModel')}</span>
            <Screw />
          </div>
          <div className="flex items-center gap-1.5" aria-hidden>
            {WIRES.map((w) => (
              <span
                key={w.id}
                className="h-2 w-2 rounded-full border border-black/50 shadow-inner transition-all duration-500"
                style={{
                  backgroundColor: matched[w.id] ? w.color : '#27272a',
                  boxShadow: matched[w.id] ? `0 0 10px ${w.glow}` : 'none',
                }}
              />
            ))}
          </div>
        </div>

        <div
          ref={rackRef}
          className="relative grid min-h-[220px] flex-1 grid-cols-[1fr_12px_1fr] gap-2 bg-[linear-gradient(180deg,#18181d_0%,#101014_100%)] p-2"
          onPointerMove={onRackPointerMove}
          onPointerLeave={onRackPointerLeave}
        >
          <svg className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible" aria-hidden>
            <defs>
              <filter id="wire-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="1.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {paths.map((p) => (
              <g key={p.id}>
                <path d={p.d} fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth={9} strokeLinecap="round" />
                <path
                  d={p.d}
                  fill="none"
                  stroke={p.color}
                  strokeWidth={5}
                  strokeLinecap="round"
                  filter="url(#wire-glow)"
                  opacity={0.95}
                />
                <path d={p.d} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={1.2} strokeLinecap="round" opacity={0.7} transform="translate(0,-1.5)" />
              </g>
            ))}
            {pullPath ? (
              <g>
                <path d={pullPath.d} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={7} strokeLinecap="round" strokeDasharray="6 5" />
                <path
                  d={pullPath.d}
                  fill="none"
                  stroke={pullPath.color}
                  strokeWidth={4}
                  strokeLinecap="round"
                  strokeDasharray="6 5"
                  opacity={0.85}
                />
              </g>
            ) : null}
          </svg>

          <div className="relative z-10 flex min-w-0 flex-col justify-center gap-3 py-1 pl-1">
            <div className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">{t('wire.patchOut')}</div>
            {WIRES.map((w) => (
              <div key={w.id} className="flex flex-col gap-1.5">
                <div className="relative flex min-w-0 flex-1 items-center">
                  <div
                    className="pointer-events-none absolute -left-1 top-1/2 h-3 w-8 -translate-y-1/2 rounded-sm border border-black/40 bg-gradient-to-r from-zinc-700 to-zinc-800 shadow-inner"
                    style={{ boxShadow: `inset -2px 0 0 ${w.color}44` }}
                  />
                  <button
                    ref={(el) => {
                      leftRefs.current[w.id] = el
                    }}
                    type="button"
                    disabled={Boolean(matched[w.id])}
                    onClick={() => onLeft(w.id)}
                    className={`relative z-[1] flex min-h-[42px] w-full min-w-0 items-center gap-2 rounded-md border px-2 py-2 text-left font-mono text-[11px] font-bold transition-all ${
                      matched[w.id]
                        ? 'border-emerald-500/80 bg-emerald-950/50 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                        : selectedLeft === w.id
                          ? 'border-amber-400 bg-amber-950/40 text-amber-100 ring-2 ring-amber-400/50 shadow-[0_0_14px_rgba(251,191,36,0.25)]'
                          : 'border-zinc-600 bg-gradient-to-b from-zinc-800/90 to-zinc-900/90 text-zinc-200 hover:border-zinc-500'
                    }`}
                  >
                    <span
                      className="relative h-4 w-4 shrink-0 rounded-full border-2 border-black/50 shadow-inner"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, ${w.color}, #0a0a0a)`,
                        boxShadow: `inset 0 -2px 4px rgba(0,0,0,0.5), 0 0 8px ${w.glow}`,
                      }}
                    />
                    <span className="truncate">{w.label}</span>
                  </button>
                </div>
                <div className="flex h-5 items-center justify-end pr-1" aria-hidden>
                  <div className="h-px w-8 bg-zinc-700/80" />
                </div>
              </div>
            ))}
          </div>

          <div
            className="relative z-10 flex flex-col items-center py-6"
            aria-hidden
          >
            <div className="h-full min-h-[160px] w-px bg-gradient-to-b from-transparent via-zinc-500/40 to-transparent" />
            <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rotate-90 font-mono text-[7px] tracking-tighter text-zinc-600">
              {t('wire.link')}
            </span>
          </div>

          <div className="relative z-10 flex min-w-0 flex-col justify-center gap-3 py-1 pr-1">
            <div className="text-right text-[9px] font-bold uppercase tracking-widest text-zinc-500">{t('wire.patchIn')}</div>
            {rightOrder.map((id) => {
              const w = WIRES.find((x) => x.id === id)!
              const closed = Boolean(matched[id])
              return (
                <div key={`${id}-jack`} className="flex flex-col items-end gap-1.5">
                  <button
                    ref={(el) => {
                      rightRefs.current[id] = el
                    }}
                    type="button"
                    disabled={closed}
                    onClick={() => onRight(id)}
                    className={`flex w-full min-h-[42px] max-w-[200px] items-center justify-end gap-2 rounded-md border px-2 py-2 font-mono text-[11px] font-bold transition-all ${
                      closed
                        ? 'border-emerald-500/70 bg-emerald-950/35 text-emerald-200'
                        : 'border-zinc-600 bg-gradient-to-b from-zinc-800/90 to-zinc-900/90 text-zinc-200 hover:border-zinc-500'
                    }`}
                  >
                    <span className="text-[10px] text-zinc-500">J-{id.toUpperCase()}</span>
                    <span
                      className="relative h-5 w-5 shrink-0 rounded border-2 border-zinc-900 bg-black/80 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)]"
                      style={{
                        boxShadow: closed ? `inset 0 0 0 1px ${w.color}, inset 0 2px 6px rgba(0,0,0,0.9), 0 0 10px ${w.glow}` : undefined,
                      }}
                    >
                      <span
                        className="absolute inset-1 rounded-sm opacity-90"
                        style={{
                          background: `radial-gradient(circle at 50% 40%, ${w.color}88, #020617)`,
                        }}
                      />
                    </span>
                  </button>
                  <ChannelToggle active={closed} />
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
})
