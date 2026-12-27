import { memo, useMemo } from 'react'
import { useGameStore } from '../store/useGameStore'

/** Псевдо«битые пиксели» и лёгкая сетка помех, пока активен вирусный FX */
export const VirusFxOverlay = memo(function VirusFxOverlay() {
  const on = useGameStore((s) => s.virusFxOn)

  const pixels = useMemo(() => {
    const out: { l: number; t: number; w: number; h: number; o: number; c: string }[] = []
    const rnd = (s: number) => {
      let x = s
      return () => {
        x = (x * 16807) % 2147483647
        return (x - 1) / 2147483646
      }
    }
    const r = rnd(90210)
    for (let i = 0; i < 48; i++) {
      out.push({
        l: r() * 100,
        t: r() * 100,
        w: 1 + r() * 3,
        h: 1 + r() * 3,
        o: 0.35 + r() * 0.45,
        c: r() > 0.5 ? '#0f0' : r() > 0.5 ? '#f0f' : '#ff0',
      })
    }
    return out
  }, [on])

  if (!on) return null

  return (
    <div
      className="pointer-events-none absolute inset-0 bottom-11 z-[455] overflow-hidden"
      aria-hidden
    >
      <div
        className="absolute inset-0 opacity-[0.12] mix-blend-overlay"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.45) 2px, rgba(0,0,0,0.45) 3px)',
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage: 'linear-gradient(90deg, transparent 40%, rgba(255,255,255,0.25) 50%, transparent 60%)',
          backgroundSize: '200% 100%',
          animation: 'virus-scan 2.8s linear infinite',
        }}
      />
      {pixels.map((p, i) => (
        <div
          key={i}
          className="absolute rounded-[1px]"
          style={{
            left: `${p.l}%`,
            top: `${p.t}%`,
            width: `${p.w}px`,
            height: `${p.h}px`,
            opacity: p.o,
            backgroundColor: p.c,
            boxShadow: `0 0 ${p.w}px ${p.c}`,
          }}
        />
      ))}
      <style>{`
        @keyframes virus-scan {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </div>
  )
})
