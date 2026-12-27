import { memo, useCallback, useMemo, useState } from 'react'
import { playLightToggle } from '../features/audio/audioEngine'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

const N = 4

function idx(r: number, c: number): number {
  return r * N + c
}

function randomBoard(seed: string, salt: number): boolean[] {
  const cells = Array.from({ length: N * N }, () => false)
  let s = salt
  for (let i = 0; i < seed.length; i++) s = (s + seed.charCodeAt(i) * (i + 17)) % 1_000_000
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
  const presses = 5 + Math.floor(rnd() * 5)
  for (let p = 0; p < presses; p++) {
    const r = Math.floor(rnd() * N)
    const c = Math.floor(rnd() * N)
    toggleAt(cells, r, c)
  }
  return cells
}

function toggleAt(cells: boolean[], r: number, c: number): void {
  const flip = (rr: number, cc: number) => {
    if (rr < 0 || cc < 0 || rr >= N || cc >= N) return
    const i = idx(rr, cc)
    cells[i] = !cells[i]
  }
  flip(r, c)
  flip(r - 1, c)
  flip(r + 1, c)
  flip(r, c - 1)
  flip(r, c + 1)
}

function allOff(cells: boolean[]): boolean {
  return cells.every((v) => !v)
}

function makePlayableBoard(seed: string): boolean[] {
  for (let salt = 0; salt < 80; salt++) {
    const b = randomBoard(seed, salt)
    if (!allOff(b)) return b
  }
  const fallback = Array.from({ length: N * N }, () => false)
  toggleAt(fallback, 0, 0)
  return fallback
}

type Props = {
  seed: string
}

export const LightsPuzzle = memo(function LightsPuzzle({ seed }: Props) {
  const { dict } = useI18n()
  const L = dict.lightsExe
  const solved = useGameStore((s) => Boolean(s.flags.lights_solved))
  const soundEnabled = useGameStore((s) => s.soundEnabled)
  const complete = useGameStore((s) => s.completeLightsPuzzle)
  const [board, setBoard] = useState(() =>
    solved ? Array(N * N).fill(false) : makePlayableBoard(seed),
  )

  const won = useMemo(() => allOff(board), [board])

  const onToggle = useCallback(
    (r: number, c: number) => {
      if (solved || won) return
      playLightToggle(soundEnabled)
      setBoard((prev) => {
        const next = [...prev]
        toggleAt(next, r, c)
        if (allOff(next)) {
          queueMicrotask(() => complete())
        }
        return next
      })
    },
    [complete, solved, soundEnabled, won],
  )

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <p className="text-[12px] leading-snug text-slate-700">{won || solved ? L.done : L.goal}</p>
      <div
        className="mx-auto grid w-[min(92vw,320px)] gap-1"
        style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))` }}
      >
        {board.map((on, i) => {
          const r = Math.floor(i / N)
          const c = i % N
          return (
            <button
              key={i}
              type="button"
              disabled={solved || won}
              onClick={() => onToggle(r, c)}
              className={[
                'aspect-square rounded-sm border border-slate-400/70 shadow-inner transition-colors',
                on ? 'bg-amber-300/95' : 'bg-slate-900/80',
              ].join(' ')}
              aria-label={L.cell.replace('{{r}}', String(r + 1)).replace('{{c}}', String(c + 1))}
            />
          )
        })}
      </div>
      <div className="text-[11px] text-slate-600">{L.hint}</div>
    </div>
  )
})
