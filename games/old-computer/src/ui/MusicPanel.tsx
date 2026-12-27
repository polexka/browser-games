import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { MEDIA_TRACK_DURATION_MS, startMediaPlayerTrack, stopMediaPlayerTrack } from '../features/audio/mediaPlayerAudio'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

const TRACK_IDS = ['a', 'b', 'c', 'd', 'e'] as const

export const MusicPanel = memo(function MusicPanel() {
  const { dict, t } = useI18n()
  const tracks = dict.music.tracks
  const soundEnabled = useGameStore((s) => s.soundEnabled)
  const [active, setActive] = useState<string | null>(null)
  const [pct, setPct] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startAtRef = useRef(0)

  const stop = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = null
    stopMediaPlayerTrack()
    setActive(null)
    setPct(0)
  }, [])

  const play = useCallback(
    (id: string) => {
      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = null
      stopMediaPlayerTrack()
      setActive(id)
      startAtRef.current = Date.now()
      setPct(0)
      void startMediaPlayerTrack(id, soundEnabled)
      timerRef.current = setInterval(() => {
        const elapsed = Date.now() - startAtRef.current
        const p = Math.min(100, (elapsed / MEDIA_TRACK_DURATION_MS) * 100)
        setPct(p)
        if (p >= 100 && timerRef.current) {
          clearInterval(timerRef.current)
          timerRef.current = null
          stopMediaPlayerTrack()
        }
      }, 120)
    },
    [soundEnabled],
  )

  useEffect(() => () => stop(), [stop])

  return (
    <div className="flex h-full flex-col gap-2 p-3 text-[12px] text-slate-800">
      <p className="text-[11px] leading-snug text-slate-600">{t('music.hint')}</p>
      <div className="min-h-0 flex-1 overflow-auto rounded border border-slate-300 bg-white shadow-inner">
        <ul className="divide-y divide-slate-200">
          {TRACK_IDS.map((id, i) => {
            const tr = tracks[i]
            if (!tr) return null
            const on = active === id
            return (
              <li key={id} className={`flex flex-col gap-1 p-2 ${on ? 'bg-sky-50' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[#0a246a]">{tr.title}</div>
                    <div className="truncate text-[10px] text-slate-500">{tr.artist}</div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {on ? (
                      <button
                        type="button"
                        className="rounded border border-slate-400 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold"
                        onClick={stop}
                      >
                        {t('music.stop')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="rounded border border-[#0a246a]/40 bg-gradient-to-b from-white to-slate-100 px-2 py-0.5 text-[10px] font-semibold"
                        onClick={() => play(id)}
                      >
                        {t('music.play')}
                      </button>
                    )}
                  </div>
                </div>
                {on ? (
                  <div className="h-1.5 overflow-hidden rounded bg-slate-200">
                    <div className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-[width] duration-75" style={{ width: `${pct}%` }} />
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
})
