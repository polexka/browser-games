import { memo, useCallback, useMemo, useState } from 'react'
import { playLightToggle } from '../features/audio/audioEngine'
import { allOff, LIGHTS_N as N, makePlayableBoard, solveLights, toggleAt } from '../game/lightsBoard'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

/** После стольких нажатий предлагаем помощь: через огоньки идёт основная линия */
const HELP_AFTER = 20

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

  const [presses, setPresses] = useState(0)
  const [hintCell, setHintCell] = useState<number | null>(null)

  const won = useMemo(() => allOff(board), [board])

  const onToggle = useCallback(
    (r: number, c: number) => {
      if (solved || won) return
      playLightToggle(soundEnabled)
      setPresses((n) => n + 1)
      setHintCell(null)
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
    <div className="flex h-full flex-col gap-2.5 overflow-auto p-3">
      <p className="text-[12px] leading-snug text-slate-700">{won || solved ? L.done : L.goal}</p>
      <div
        className="mx-auto grid w-[min(70vw,232px)] shrink-0 gap-1"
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
                hintCell === i ? 'outline-3 outline-offset-[-3px] outline-sky-500' : '',
              ].join(' ')}
              aria-label={L.cell.replace('{{r}}', String(r + 1)).replace('{{c}}', String(c + 1))}
            />
          )
        })}
      </div>
      <div className="text-[11px] text-slate-600">{L.hint}</div>
      {won || solved ? null : (
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
          <button
            type="button"
            className="rounded border border-slate-400 bg-white px-2 py-1"
            onClick={() => {
              setBoard(makePlayableBoard(seed))
              setHintCell(null)
            }}
          >
            {L.reset}
          </button>
          {presses >= HELP_AFTER ? (
            <button
              type="button"
              className="rounded border border-sky-500 bg-sky-50 px-2 py-1 text-sky-900"
              onClick={() => setHintCell(solveLights(board)?.[0] ?? null)}
            >
              {L.help}
            </button>
          ) : (
            <span>{L.helpLater.replace('{{n}}', String(HELP_AFTER))}</span>
          )}
        </div>
      )}
    </div>
  )
})
