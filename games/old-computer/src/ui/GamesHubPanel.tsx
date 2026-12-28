import { memo, useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  countMinesAround,
  emptyField,
  fieldStatus,
  MINES_COLS,
  minesLeft,
  revealCell,
  toggleFlag,
} from '../game/minesweeper'
import { displayFileName } from '../i18n/desktopLocale'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

const LONG_PRESS_MS = 400
const LONG_PRESS_SLOP = 10

const Minesweeper = memo(function Minesweeper() {
  const { t } = useI18n()
  const [grid, setGrid] = useState(emptyField)
  const status = fieldStatus(grid)
  const playing = status === 'play'
  /** Долгое нажатие ставит флажок; следующий за ним click и contextmenu пропускаем */
  const press = useRef<{ timer: number; x: number; y: number; touch: boolean; fired: boolean } | null>(null)

  useEffect(() => {
    if (status === 'won') useGameStore.getState().setFlag('mines_won', true)
  }, [status])

  const cancelPress = useCallback(() => {
    if (press.current) window.clearTimeout(press.current.timer)
  }, [])
  useEffect(() => cancelPress, [cancelPress])

  const flag = (r: number, c: number) => {
    if (playing) setGrid((g) => toggleFlag(g, r, c))
  }

  const onPointerDown = (r: number, c: number, e: ReactPointerEvent) => {
    cancelPress()
    const touch = e.pointerType !== 'mouse'
    const p = { timer: 0, x: e.clientX, y: e.clientY, touch, fired: false }
    if (touch) {
      p.timer = window.setTimeout(() => {
        p.fired = true
        flag(r, c)
      }, LONG_PRESS_MS)
    }
    press.current = p
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[11px] leading-relaxed text-[#3d5a73]">{t('games.minesHelp')}</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="aero-btn px-3 py-1.5 text-[11px]" onClick={() => setGrid(emptyField())}>
          {t('games.reset')}
        </button>
        <span className="aero-hud-pill text-[11px] tabular-nums" data-testid="mines-left">
          {t('games.minesLeft')}: {minesLeft(grid)}
        </span>
        {status === 'won' ? <span className="aero-hud-pill text-[11px] font-bold text-[#14532d]">{t('games.minesWin')}</span> : null}
        {status === 'dead' ? <span className="aero-hud-pill text-[11px] font-bold text-[#b91c1c]">{t('games.minesLose')}</span> : null}
      </div>
      <div
        className="aero-glass-inset mx-auto grid touch-manipulation gap-0.5 p-1.5"
        style={{ gridTemplateColumns: `repeat(${MINES_COLS}, 1.75rem)` }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {grid.map((row, ri) =>
          row.map((cell, ci) => {
            const adj = countMinesAround(grid, ri, ci)
            const label = t('games.minesCell').replace('{{r}}', String(ri + 1)).replace('{{c}}', String(ci + 1))
            return (
              <button
                key={`${ri}-${ci}`}
                type="button"
                disabled={!playing}
                aria-label={cell.fl ? `${label}, ${t('games.minesFlag')}` : cell.rev && adj ? `${label}: ${adj}` : label}
                onPointerDown={(e) => onPointerDown(ri, ci, e)}
                onPointerMove={(e) => {
                  const p = press.current
                  if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > LONG_PRESS_SLOP) cancelPress()
                }}
                onPointerUp={cancelPress}
                onPointerCancel={cancelPress}
                onContextMenu={() => {
                  if (!press.current?.touch) flag(ri, ci)
                }}
                onClick={() => {
                  if (press.current?.fired) {
                    press.current = null
                    return
                  }
                  setGrid((g) => revealCell(g, ri, ci))
                }}
                className={`flex h-7 w-7 min-w-0 items-center justify-center text-[11px] font-bold ${
                  cell.rev ? (cell.mine ? 'aero-mine-boom' : 'aero-mine-safe') : 'aero-mine-hidden'
                }`}
              >
                {cell.rev ? (cell.mine ? '✶' : adj > 0 ? adj : '') : cell.fl ? <span className="text-[#b91c1c]">⚑</span> : ''}
              </button>
            )
          }),
        )}
      </div>
    </div>
  )
})

const GW = 14
const GH = 10

function spawnFood(body: { x: number; y: number }[]): { x: number; y: number } {
  for (let k = 0; k < 80; k++) {
    const x = Math.floor(Math.random() * GW)
    const y = Math.floor(Math.random() * GH)
    if (!body.some((s) => s.x === x && s.y === y)) return { x, y }
  }
  return { x: 0, y: 0 }
}

const SnakeGame = memo(function SnakeGame() {
  const { t } = useI18n()
  const [snake, setSnake] = useState(() => [
    { x: 4, y: 4 },
    { x: 3, y: 4 },
  ])
  const [food, setFood] = useState(() =>
    spawnFood([
      { x: 4, y: 4 },
      { x: 3, y: 4 },
    ]),
  )
  const [dir, setDir] = useState<{ x: number; y: number }>({ x: 1, y: 0 })
  const [over, setOver] = useState(false)
  const foodRef = useRef(food)
  const dirRef = useRef(dir)
  const overRef = useRef(over)

  useEffect(() => {
    foodRef.current = food
    dirRef.current = dir
    overRef.current = over
  }, [food, dir, over])

  const reset = useCallback(() => {
    const s = [
      { x: 4, y: 4 },
      { x: 3, y: 4 },
    ]
    const f = spawnFood(s)
    setSnake(s)
    setFood(f)
    setDir({ x: 1, y: 0 })
    setOver(false)
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      if (overRef.current) return
      setSnake((prev) => {
        const d = dirRef.current
        const fd = foodRef.current
        const head = prev[0]
        const nx = head.x + d.x
        const ny = head.y + d.y
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) {
          setOver(true)
          return prev
        }
        if (prev.some((s) => s.x === nx && s.y === ny)) {
          setOver(true)
          return prev
        }
        const ate = nx === fd.x && ny === fd.y
        const nextHead = { x: nx, y: ny }
        const body = [nextHead, ...prev]
        if (!ate) body.pop()
        else {
          const nf = spawnFood(body)
          setFood(nf)
        }
        return body
      })
    }, 140)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      // Латинские буквы через e.key ломаются на не-EN раскладке; code — физические клавиши WASD.
      const c = e.code
      if (k === 'arrowup' || k === 'w' || c === 'KeyW') {
        setDir((d) => {
          const n = d.y === 1 ? d : { x: 0, y: -1 }
          dirRef.current = n
          return n
        })
        e.preventDefault()
      } else if (k === 'arrowdown' || k === 's' || c === 'KeyS') {
        setDir((d) => {
          const n = d.y === -1 ? d : { x: 0, y: 1 }
          dirRef.current = n
          return n
        })
        e.preventDefault()
      } else if (k === 'arrowleft' || k === 'a' || c === 'KeyA') {
        setDir((d) => {
          const n = d.x === 1 ? d : { x: -1, y: 0 }
          dirRef.current = n
          return n
        })
        e.preventDefault()
      } else if (k === 'arrowright' || k === 'd' || c === 'KeyD') {
        setDir((d) => {
          const n = d.x === -1 ? d : { x: 1, y: 0 }
          dirRef.current = n
          return n
        })
        e.preventDefault()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="flex h-full flex-col gap-2">
      <p className="text-[11px] leading-relaxed text-[#3d5a73]">{t('games.snakeHelp')}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="aero-btn px-3 py-1.5 text-[11px]" onClick={reset}>
          {t('games.reset')}
        </button>
        {over ? (
          <span className="aero-hud-pill text-[11px] font-bold text-[#b91c1c]">{t('games.snakeGameOver')}</span>
        ) : null}
      </div>
      <div
        className="aero-snake-board mx-auto grid gap-px"
        style={{
          gridTemplateColumns: `repeat(${GW}, 14px)`,
          gridTemplateRows: `repeat(${GH}, 14px)`,
        }}
      >
        {Array.from({ length: GH * GW }).map((_, i) => {
          const x = i % GW
          const y = Math.floor(i / GW)
          const isHead = snake[0]?.x === x && snake[0]?.y === y
          const isBody = snake.slice(1).some((s) => s.x === x && s.y === y)
          const isFood = food.x === x && food.y === y
          let cellClass = 'aero-snake-cell'
          if (isFood) cellClass = 'aero-snake-food'
          if (isBody) cellClass = 'aero-snake-body'
          if (isHead) cellClass = 'aero-snake-head'
          return <div key={i} className={`h-[14px] w-[14px] ${cellClass}`} />
        })}
      </div>
    </div>
  )
})

type Tab = 'mines' | 'snake' | 'more'

export const GamesHubPanel = memo(function GamesHubPanel() {
  const { t, locale } = useI18n()
  const openFile = useGameStore((s) => s.openFile)
  const files = useGameStore((s) => s.files)
  const [tab, setTab] = useState<Tab>('mines')

  const exeLabel = useCallback(
    (id: string) => {
      const f = files.find((x) => x.id === id)
      return f ? displayFileName(f, locale) : id
    },
    [files, locale],
  )

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 p-2 text-[12px] text-[#0f2d44]">
      <div className="flex items-center gap-2 px-0.5">
        <span className="text-lg leading-none" aria-hidden>
          ◆
        </span>
        <div className="text-[12px] font-bold tracking-wide text-[#0a4a6e] drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
          {t('games.title')}
        </div>
      </div>
      <div className="flex flex-wrap gap-1 border-b border-[rgba(120,190,230,0.45)] pb-1.5">
        {(
          [
            ['mines', 'games.tabMines'],
            ['snake', 'games.tabSnake'],
            ['more', 'games.tabMore'],
          ] as const
        ).map(([id, lk]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`aero-hub-tab px-3 py-1.5 text-[11px] font-semibold ${
              tab === id ? 'aero-hub-tab-active' : 'aero-hub-tab-idle'
            }`}
          >
            {t(lk)}
          </button>
        ))}
      </div>
      <div className="aero-hub-shell min-h-0 flex-1 overflow-auto p-3">
        {tab === 'mines' ? <Minesweeper /> : null}
        {tab === 'snake' ? <SnakeGame /> : null}
        {tab === 'more' ? (
          <div className="space-y-3 text-[11px] leading-relaxed text-[#2d4a5c]">
            <p className="aero-glass-inset rounded-lg p-2.5">{t('games.moreBlurb')}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="aero-btn px-3 py-1.5 text-[11px]" onClick={() => openFile('mg_click_rush')}>
                {exeLabel('mg_click_rush')}
              </button>
              <button type="button" className="aero-btn px-3 py-1.5 text-[11px]" onClick={() => openFile('mg_reaction')}>
                {exeLabel('mg_reaction')}
              </button>
              <button type="button" className="aero-btn px-3 py-1.5 text-[11px]" onClick={() => openFile('mg_memo')}>
                {exeLabel('mg_memo')}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
})
