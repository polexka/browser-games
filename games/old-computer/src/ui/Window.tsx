import { memo, useCallback, useMemo, useState } from 'react'
import { motion, useDragControls } from 'framer-motion'
import type { FileEntity } from '../entities/FileEntity'
import type { WindowEntity } from '../entities/WindowEntity'
import { useI18n } from '../i18n/useI18n'
import { isCalm, useGameStore } from '../store/useGameStore'
import { displayFileName, localizedFileContent } from '../i18n/desktopLocale'
import { corruptFileText } from '../utils/textCorruption'
import { TerminalPanel } from './TerminalPanel'
import { FolderPanel } from './FolderPanel'
import { LightsPuzzle } from './LightsPuzzle'
import { SettingsPanel } from './SettingsPanel'
import { NotepadPanel } from './NotepadPanel'
import { PaintPanel } from './PaintPanel'
import { SlipperyPanel } from './SlipperyPanel'
import { OfficeSuitePanel } from './OfficeSuitePanel'
import { BrowserPane } from './office/BrowserPane'
import { MailPane } from './office/MailPane'
import { WordPane } from './office/WordPane'
import { RenameFilesPane } from './office/RenameFilesPane'
import { PagerPanel } from './PagerPanel'
import { VirusMessengerPanel } from './VirusMessengerPanel'
import { MinigamePanel } from './MinigamePanel'
import { GamesHubPanel } from './GamesHubPanel'
import { MusicPanel } from './MusicPanel'
import { WirePuzzlePanel } from './WirePuzzlePanel'

/** Таблицы и рисунок плёнки: в пропорциональном шрифте они разъезжаются */
const MONO_FILE_IDS = new Set(['waveform', 'neighbors', 'fragment', 'lost_memo'])

function FinaleReplay() {
  const { dict } = useI18n()
  const setFlag = useGameStore((s) => s.setFlag)
  const seen = useGameStore((s) => Boolean(s.flags.closing_seen))
  if (!seen) return null
  return (
    <button
      type="button"
      className="mt-4 rounded border border-[#0a246a]/35 bg-gradient-to-b from-white to-slate-100 px-3 py-1.5 text-[11px]"
      onClick={() => setFlag('closing_pending', true)}
    >
      {dict.closing.replay}
    </button>
  )
}

function FileBody({
  file,
  glitchCorrupt,
  phase,
  lightsSolved,
  calm,
  windowId,
  locale,
  imageStubLabel,
}: {
  file: FileEntity
  glitchCorrupt: boolean
  phase: number
  lightsSolved: boolean
  calm: boolean
  windowId: string
  locale: 'ru' | 'en'
  imageStubLabel: string
}) {
  const flags = useGameStore((s) => s.flags)
  // День закончен — тексты читаются как есть
  const shouldCorrupt =
    !calm &&
    (file.type === 'corrupted' || Boolean(file.corruptText) || Boolean(glitchCorrupt))

  const baseIntensity = shouldCorrupt
    ? file.type === 'corrupted' || file.corruptText
      ? 0.055 + phase * 0.018
      : 0.08 + phase * 0.035
    : 0

  const raw = localizedFileContent(file, locale, flags)
  const text = baseIntensity > 0 ? corruptFileText(file.id, raw, baseIntensity, file.id.length * 997) : raw

  if (file.type === 'image') {
    return (
      <div className="flex h-full flex-col gap-2 p-2">
        <div className="relative h-40 w-full overflow-hidden rounded border border-black/10 bg-gradient-to-br from-sky-200/80 via-indigo-200/70 to-slate-300/80 shadow-inner">
          <div className="absolute inset-0 opacity-40 mix-blend-overlay" style={{ backgroundImage: 'radial-gradient(circle at 30% 20%, #fff, transparent 55%)' }} />
          <div className="absolute bottom-2 left-2 rounded bg-black/45 px-2 py-0.5 text-[10px] text-white/90">
            {imageStubLabel}
          </div>
        </div>
        <pre className="whitespace-pre-wrap font-[Tahoma] text-[12px] leading-snug text-slate-800">{text}</pre>
      </div>
    )
  }

  if (file.type === 'app') {
    return (
      <div className="flex h-full flex-col gap-3 p-3">
        <div className="rounded border border-dashed border-slate-400/70 bg-white/60 p-3 text-[12px] text-slate-700 shadow-inner">
          {text}
        </div>
        <div className="grid grid-cols-4 gap-1">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-6 rounded-sm bg-gradient-to-b from-white to-slate-200 shadow-sm" />
          ))}
        </div>
      </div>
    )
  }

  if (file.type === 'terminal') {
    return <TerminalPanel />
  }

  if (file.type === 'folder') {
    return <FolderPanel file={file} />
  }

  if (file.type === 'puzzle') {
    return <LightsPuzzle key={lightsSolved ? 'done' : 'play'} seed={file.id} />
  }

  if (file.type === 'settings') {
    return <SettingsPanel />
  }

  if (file.type === 'notepad') {
    return <NotepadPanel />
  }

  if (file.type === 'paint') {
    return <PaintPanel />
  }

  if (file.type === 'suite') {
    return <OfficeSuitePanel />
  }

  if (file.type === 'web_client') {
    return <BrowserPane />
  }

  if (file.type === 'mail_client') {
    return <MailPane />
  }

  if (file.type === 'word_processor') {
    return <WordPane />
  }

  if (file.type === 'file_rename') {
    return <RenameFilesPane />
  }

  if (file.type === 'pager') {
    return <PagerPanel />
  }

  if (file.type === 'virus_chat') {
    return <VirusMessengerPanel />
  }

  if (file.type === 'slippery') {
    return <SlipperyPanel windowId={windowId} />
  }

  if (file.type === 'minigame') {
    return <MinigamePanel file={file} />
  }

  if (file.type === 'games_hub') {
    return <GamesHubPanel />
  }

  if (file.type === 'music_player') {
    return <MusicPanel />
  }

  if (file.type === 'retro_wire') {
    return <WirePuzzlePanel />
  }

  return (
    <div className="h-full overflow-auto p-3 text-[12px] leading-relaxed text-slate-900">
      <pre
        className={`whitespace-pre-wrap [tab-size:8] ${MONO_FILE_IDS.has(file.id) ? 'font-mono leading-snug' : 'font-[Tahoma]'}`}
      >
        {text}
      </pre>
      {file.id === 'finale' ? <FinaleReplay /> : null}
    </div>
  )
}

type Props = {
  win: WindowEntity
  file: FileEntity
}

export const OsWindow = memo(function OsWindow({ win, file }: Props) {
  const dragControls = useDragControls()
  const focusWindow = useGameStore((s) => s.focusWindow)
  const moveWindow = useGameStore((s) => s.moveWindow)
  const closeWindow = useGameStore((s) => s.closeWindow)
  const minimizeWindow = useGameStore((s) => s.minimizeWindow)
  const locale = useGameStore((s) => s.locale)
  const { dict } = useI18n()
  const paintHasStrokes = useGameStore((s) => (file.type === 'paint' ? s.paintHasStrokes : false))
  const setPaintHasStrokes = useGameStore((s) => s.setPaintHasStrokes)
  const activeGlitches = useGameStore((s) => s.activeGlitches)
  const phase = useGameStore((s) => s.systemState.phase)
  const lightsSolved = useGameStore((s) => Boolean(s.flags.lights_solved))
  const calm = useGameStore(isCalm)
  const cursedUi = useGameStore((s) => s.cursedUi)

  const windowTitle = useMemo(() => displayFileName(file, locale), [file, locale])

  const onDragEnd = useCallback(
    (_: unknown, info: { offset: { x: number; y: number } }) => {
      moveWindow(win.id, win.x + info.offset.x, win.y + info.offset.y)
    },
    [moveWindow, win.id, win.x, win.y],
  )

  const glitchCorrupt = Boolean(activeGlitches.text_corruption)

  const paintCloseMessage = dict.windowChrome.paintCloseConfirm

  const [paintCloseAsk, setPaintCloseAsk] = useState(false)

  const closeNow = useCallback(() => {
    if (file.type === 'paint') setPaintHasStrokes(false)
    closeWindow(win.id)
  }, [closeWindow, file.type, setPaintHasStrokes, win.id])

  const requestClose = useCallback(() => {
    if (file.type === 'paint' && paintHasStrokes) {
      setPaintCloseAsk(true)
      return
    }
    closeNow()
  }, [closeNow, file.type, paintHasStrokes])

  if (win.minimized) return null

  return (
    <motion.div
      role="dialog"
      aria-label={windowTitle}
      className="absolute overflow-hidden rounded-t-md border border-[#0a246a] bg-[var(--xp-surface)] shadow-[2px_2px_0_rgba(0,0,0,0.35)]"
      style={{
        width: win.width,
        height: win.height,
        zIndex: win.zIndex,
        x: win.x,
        y: win.y,
      }}
      drag
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      onPointerDown={() => focusWindow(win.id)}
      onDragEnd={onDragEnd}
    >
      <div
        className={`flex select-none items-center justify-between bg-gradient-to-r from-[#0a246a] to-[#a6caf0] px-2 py-1 text-[11px] font-bold text-white ${
          cursedUi ? 'flex-row-reverse' : ''
        }`}
      >
        <div
          data-cursor="grab"
          className={`flex min-w-0 flex-1 cursor-grab items-center py-0.5 active:cursor-grabbing ${cursedUi ? 'justify-end' : ''}`}
          onPointerDown={(e) => {
            focusWindow(win.id)
            dragControls.start(e)
          }}
        >
          <span className={`min-w-0 truncate ${cursedUi ? 'text-right' : ''}`}>{windowTitle}</span>
        </div>
        <span
          className={`flex shrink-0 gap-1 ${cursedUi ? 'flex-row-reverse' : ''}`}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className={`grid place-items-center border border-white/40 bg-[#3c81f3] text-white shadow-sm ${
              cursedUi ? 'h-6 w-6 text-[12px]' : 'h-5 w-5 text-[10px]'
            }`}
            onClick={(e) => {
              e.stopPropagation()
              minimizeWindow(win.id)
            }}
            aria-label={dict.windowPreview.minimize}
          >
            _
          </button>
          <button
            type="button"
            className={`grid place-items-center border border-white/40 bg-[#d9534f] font-bold text-white shadow-sm ${
              cursedUi ? 'h-3 w-8 text-[7px]' : 'h-5 w-5 text-[10px]'
            }`}
            onClick={(e) => {
              e.stopPropagation()
              requestClose()
            }}
            aria-label={dict.windowPreview.close}
          >
            ×
          </button>
        </span>
      </div>
      <div className="relative h-[calc(100%-28px)] min-h-0 bg-[#f7f5ee]">
        {paintCloseAsk ? (
          <div className="absolute inset-0 z-10 grid place-items-center bg-black/30 p-3">
            <div className="max-w-[260px] border border-[#0a246a] bg-[var(--xp-surface)] p-3 text-[12px] text-slate-900 shadow-md">
              <p className="mb-3">{paintCloseMessage}</p>
              <div className="flex justify-end gap-2">
                <button type="button" className="border border-slate-500 px-3 py-1" onClick={closeNow}>
                  {dict.windowChrome.paintCloseOk}
                </button>
                <button type="button" className="border border-slate-500 px-3 py-1" onClick={() => setPaintCloseAsk(false)}>
                  {dict.windowChrome.paintCloseCancel}
                </button>
              </div>
            </div>
          </div>
        ) : null}
        <FileBody
          file={file}
          glitchCorrupt={glitchCorrupt}
          phase={phase}
          lightsSolved={lightsSolved}
          calm={calm}
          windowId={win.id}
          locale={locale}
          imageStubLabel={dict.windowPreview.imageStub}
        />
      </div>
    </motion.div>
  )
})
