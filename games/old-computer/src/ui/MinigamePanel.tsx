import { memo, useCallback, useEffect, useRef, useState } from 'react'
import type { FileEntity } from '../entities/FileEntity'
import {
  playArcadeFoul,
  playArcadeGo,
  playArcadePop,
  playMemoFlip,
  playSoftSuccess,
  playWireMismatch,
} from '../features/audio/audioEngine'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

type Props = {
  file: FileEntity
}

/** Клик-спринт: за 10 с поймайте как можно больше мишеней. */
const ClickRush = memo(function ClickRush({ onDone }: { onDone: (score: number) => void }) {
  const { t } = useI18n()
  const soundEnabled = useGameStore((s) => s.soundEnabled)
  const [phase, setPhase] = useState<'idle' | 'play' | 'over'>('idle')
  const [secondsLeft, setSecondsLeft] = useState(10)
  const [score, setScore] = useState(0)
  const [pos, setPos] = useState({ l: 40, tp: 40 })
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const moveRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const endReported = useRef(false)

  const clearTimers = useCallback(() => {
    if (tickRef.current) clearInterval(tickRef.current)
    if (moveRef.current) clearInterval(moveRef.current)
    tickRef.current = null
    moveRef.current = null
  }, [])

  useEffect(() => () => clearTimers(), [clearTimers])

  const randomPos = useCallback(() => {
    setPos({ l: 8 + Math.random() * 72, tp: 10 + Math.random() * 65 })
  }, [])

  const start = useCallback(() => {
    clearTimers()
    endReported.current = false
    setScore(0)
    setSecondsLeft(10)
    setPhase('play')
    randomPos()
    tickRef.current = setInterval(() => {
      setSecondsLeft((x) => {
        if (x <= 1) {
          clearTimers()
          setPhase('over')
          return 0
        }
        return x - 1
      })
    }, 1000)
    moveRef.current = setInterval(randomPos, 650)
  }, [clearTimers, randomPos])

  useEffect(() => {
    if (phase !== 'over' || endReported.current) return
    endReported.current = true
    onDone(score)
  }, [phase, score, onDone])

  return (
    <div className="aero-minigame-wrap m-2 flex h-full flex-col gap-3 p-3 text-[12px] text-[#0f2d44]">
      <p className="text-[11px] leading-relaxed text-[#3d5a73]">{t('games.mgClickRushHelp')}</p>
      {phase === 'idle' ? (
        <button type="button" className="aero-btn px-4 py-2.5 text-[12px]" onClick={start}>
          {t('games.mgClickRushStart')}
        </button>
      ) : null}
      {phase === 'play' ? (
        <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#0a4a6e]">
          <span className="aero-hud-pill">
            {t('games.mgClickRushScoreLabel')}: {score}
          </span>
          <span className="aero-hud-pill">
            {t('games.mgClickRushTimeLabel')}: {secondsLeft} {t('games.mgClickRushSec')}
          </span>
        </div>
      ) : null}
      {phase === 'play' || phase === 'over' ? (
        <div className="aero-playfield relative min-h-[200px] flex-1 overflow-hidden">
          {phase === 'play' ? (
            <button
              type="button"
              className="aero-target absolute h-12 w-12"
              style={{ left: `${pos.l}%`, top: `${pos.tp}%`, transform: 'translate(-50%, -50%)' }}
              onClick={() => {
                playArcadePop(soundEnabled)
                setScore((s) => s + 1)
              }}
            >
              <span className="sr-only">{t('games.mgClickRushTargetAria')}</span>
            </button>
          ) : (
            <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 px-3 text-center text-[13px] font-semibold text-[#1e4a63]">
              <span>
                {t('games.mgClickRushOverTotal')}: {score}. {t('games.mgClickRushOverHint')}
              </span>
              <button
                type="button"
                className="aero-btn px-4 py-2 text-[12px]"
                onClick={() => {
                  endReported.current = false
                  setPhase('idle')
                }}
              >
                {t('games.mgClickRushPlayAgain')}
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
})

/** Реакция: дождитесь зелёного и кликните как можно быстрее. */
const ReactionGame = memo(function ReactionGame({ onDone }: { onDone: (score: number) => void }) {
  const { t } = useI18n()
  const soundEnabled = useGameStore((s) => s.soundEnabled)
  const [phase, setPhase] = useState<'idle' | 'wait' | 'go' | 'foul' | 'done'>('idle')
  const startAt = useRef(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearT = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
  }, [])

  useEffect(() => () => clearT(), [clearT])

  const start = useCallback(() => {
    clearT()
    setPhase('wait')
    const delay = 2000 + Math.random() * 3200
    timerRef.current = setTimeout(() => {
      startAt.current = performance.now()
      playArcadeGo(soundEnabled)
      setPhase('go')
    }, delay)
  }, [clearT, soundEnabled])

  const onAreaClick = useCallback(() => {
    if (phase === 'wait') {
      clearT()
      playArcadeFoul(soundEnabled)
      setPhase('foul')
      onDone(0)
      return
    }
    if (phase === 'go') {
      playArcadePop(soundEnabled)
      const ms = Math.round(performance.now() - startAt.current)
      const score = Math.max(0, 10000 - ms)
      setPhase('done')
      onDone(score)
    }
  }, [phase, clearT, onDone, soundEnabled])

  return (
    <div className="aero-minigame-wrap m-2 flex h-full flex-col gap-3 p-3 text-[12px] text-[#0f2d44]">
      <p className="text-[11px] leading-relaxed text-[#3d5a73]">{t('games.mgReactionHelp')}</p>
      {phase === 'idle' || phase === 'done' || phase === 'foul' ? (
        <button type="button" className="aero-btn w-fit px-4 py-2.5 text-[12px]" onClick={start}>
          {phase === 'idle' ? t('games.mgReactionStart') : t('games.mgReactionAgain')}
        </button>
      ) : null}
      {phase === 'wait' || phase === 'go' ? (
        <button
          type="button"
          className={`min-h-[200px] flex-1 text-[16px] font-bold tracking-wide ${
            phase === 'go' ? 'aero-reaction-go' : 'aero-reaction-wait'
          }`}
          onClick={onAreaClick}
        >
          {phase === 'wait' ? t('games.mgReactionWait') : t('games.mgReactionGo')}
        </button>
      ) : null}
      {phase === 'foul' ? (
        <div className="aero-glass-inset rounded-lg px-3 py-2 text-center text-[13px] font-semibold text-[#b91c1c]">
          {t('games.mgReactionFoul')}
        </div>
      ) : null}
    </div>
  )
})

type Card = { id: number; value: number; open: boolean; done: boolean }

type MemoGameState = { cards: Card[]; flips: number }

/** Память: 4 пары, меньше переворотов — выше счёт. */
function shuffleMemoCards(): Card[] {
  const values = [0, 0, 1, 1, 2, 2, 3, 3]
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[values[i], values[j]] = [values[j], values[i]]
  }
  return values.map((value, id) => ({ id, value, open: false, done: false }))
}

const MemoPairs = memo(function MemoPairs({ onDone }: { onDone: (score: number) => void }) {
  const { t } = useI18n()
  const soundEnabled = useGameStore((s) => s.soundEnabled)
  const [g, setG] = useState<MemoGameState>(() => ({ cards: shuffleMemoCards(), flips: 0 }))
  const lock = useRef(false)
  const sent = useRef(false)

  useEffect(() => {
    if (!g.cards.every((x) => x.done) || sent.current) return
    sent.current = true
    onDone(Math.max(50, 2400 - g.flips * 35))
  }, [g.cards, g.flips, onDone])

  const onCardClick = useCallback(
    (idx: number) => {
      if (lock.current) return
      setG(({ cards, flips }) => {
        const c = cards[idx]
        if (!c || c.done || c.open) return { cards, flips }
        const openIdx = cards.findIndex((x) => x.open && !x.done)
        const nextCards = cards.map((x, i) => (i === idx ? { ...x, open: true } : x))
        const nextFlips = flips + 1

        if (openIdx < 0) {
          playMemoFlip(soundEnabled)
          return { cards: nextCards, flips: nextFlips }
        }

        const a = cards[openIdx]
        const b = cards[idx]
        if (a.value === b.value) {
          playSoftSuccess(soundEnabled)
          return {
            cards: nextCards.map((x, i) => (i === idx || i === openIdx ? { ...x, done: true, open: true } : x)),
            flips: nextFlips,
          }
        }

        playMemoFlip(soundEnabled)
        playWireMismatch(soundEnabled)
        lock.current = true
        window.setTimeout(() => {
          setG((cur) => ({
            ...cur,
            cards: cur.cards.map((x, i) => (i === idx || i === openIdx ? { ...x, open: false } : x)),
          }))
          lock.current = false
        }, 550)
        return { cards: nextCards, flips: nextFlips }
      })
    },
    [soundEnabled],
  )

  return (
    <div className="aero-minigame-wrap m-2 flex h-full flex-col gap-3 p-3 text-[12px] text-[#0f2d44]">
      <p className="text-[11px] leading-relaxed text-[#3d5a73]">{t('games.mgMemoHelp')}</p>
      <div className="aero-hud-pill w-fit text-[11px] font-semibold text-[#0a4a6e]">
        {t('games.mgMemoFlipsLabel')}: {g.flips}
      </div>
      <div className="aero-glass-inset grid grid-cols-4 gap-2 p-2">
        {g.cards.map((c) => (
          <button
            key={c.id}
            type="button"
            disabled={c.done}
            onClick={() => onCardClick(c.id)}
            className={`flex aspect-square items-center justify-center text-[16px] font-bold ${
              c.done ? 'aero-memo-done' : c.open ? 'aero-memo-open' : 'aero-memo-back'
            }`}
          >
            {c.open || c.done ? c.value + 1 : '?'}
          </button>
        ))}
      </div>
      {g.cards.every((x) => x.done) ? (
        <div className="aero-hud-pill w-fit text-[12px] font-semibold text-[#14532d]">{t('games.mgMemoDone')}</div>
      ) : null}
    </div>
  )
})

export const MinigamePanel = memo(function MinigamePanel({ file }: Props) {
  const { dict, t } = useI18n()
  const key = file.minigameKey ?? 'click_rush'
  const [lastScore, setLastScore] = useState<number | null>(null)

  const onGameScore = useCallback((score: number) => {
    setLastScore(score)
  }, [])

  return (
    <div className="flex h-full min-h-0 flex-col bg-[linear-gradient(180deg,rgba(240,252,255,0.5)_0%,rgba(200,230,250,0.35)_100%)]">
      <div className="min-h-0 flex-1 overflow-auto">
        {key === 'click_rush' ? <ClickRush onDone={onGameScore} /> : null}
        {key === 'reaction' ? <ReactionGame onDone={onGameScore} /> : null}
        {key === 'memo_pairs' ? <MemoPairs onDone={onGameScore} /> : null}
      </div>
      <div className="aero-score-bar shrink-0 px-3 py-2.5 text-[11px] text-[#1e4a63]">
        <span className="aero-hud-pill inline-block text-[11px] font-semibold">
          {t('games.mgLastScoreLabel')}: {lastScore ?? dict.questLog.dash}
        </span>
      </div>
    </div>
  )
})
