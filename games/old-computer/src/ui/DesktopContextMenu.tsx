import { memo, useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { useI18n } from '../i18n/useI18n'
import { saveDesktopPngSnapshot } from '../features/desktop/saveDesktopPng'
import { playUiClick } from '../features/audio/audioEngine'
import { isCalm, useGameStore } from '../store/useGameStore'

export const DesktopContextMenu = memo(function DesktopContextMenu({
  captureRootRef,
  position,
  onClose,
}: {
  captureRootRef: RefObject<HTMLElement | null>
  position: { x: number; y: number } | null
  onClose: () => void
}) {
  const { dict } = useI18n()
  const menuRef = useRef<HTMLDivElement>(null)
  const screenshotLock = useRef(false)
  const [screenshotBusy, setScreenshotBusy] = useState(false)

  const soundEnabled = useGameStore((s) => s.soundEnabled)
  const setSoundEnabled = useGameStore((s) => s.setSoundEnabled)
  const questLogExpanded = useGameStore((s) => s.questLogExpanded)
  const setQuestLogExpanded = useGameStore((s) => s.setQuestLogExpanded)
  const setStartMenuOpen = useGameStore((s) => s.setStartMenuOpen)
  const pushPopup = useGameStore((s) => s.pushPopup)
  const openWindows = useGameStore((s) => s.openWindows)
  const minimizeWindow = useGameStore((s) => s.minimizeWindow)

  useEffect(() => {
    if (!position) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const onPointer = (e: PointerEvent) => {
      const t = e.target
      if (t instanceof Node && menuRef.current?.contains(t)) return
      onClose()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer, true)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer, true)
    }
  }, [position, onClose])

  const click = useCallback(() => {
    playUiClick(soundEnabled)
  }, [soundEnabled])

  const onStart = useCallback(() => {
    click()
    setStartMenuOpen(true)
    onClose()
  }, [click, setStartMenuOpen, onClose])

  const onScreenshot = useCallback(async () => {
    const node = captureRootRef.current
    if (!node || screenshotLock.current) return
    click()
    setScreenshotBusy(true)
    try {
      await saveDesktopPngSnapshot(node, screenshotLock, () => {
        pushPopup({
          id: `shot-err-${Date.now().toString(36)}`,
          title: dict.topHud.screenshotError,
          message: dict.topHud.screenshotError,
        })
      })
    } finally {
      setScreenshotBusy(false)
    }
    onClose()
  }, [captureRootRef, click, dict.topHud.screenshotError, onClose, pushPopup])

  const onQuestLog = useCallback(() => {
    click()
    setQuestLogExpanded(!questLogExpanded)
    onClose()
  }, [click, questLogExpanded, setQuestLogExpanded, onClose])

  const onSound = useCallback(() => {
    click()
    setSoundEnabled(!soundEnabled)
    onClose()
  }, [click, setSoundEnabled, soundEnabled, onClose])

  const onMinimizeAll = useCallback(() => {
    click()
    for (const w of openWindows) {
      if (!w.minimized) minimizeWindow(w.id)
    }
    onClose()
  }, [click, minimizeWindow, openWindows, onClose])

  const onArrange = useCallback(() => {
    click()
    pushPopup({
      id: `desk-arrange-${Date.now().toString(36)}`,
      title: dict.desktopMenu.arrangeTitle,
      message: isCalm(useGameStore.getState()) ? dict.desktopMenu.arrangeMsgCalm : dict.desktopMenu.arrangeMsg,
    })
    onClose()
  }, [click, dict.desktopMenu.arrangeMsg, dict.desktopMenu.arrangeMsgCalm, dict.desktopMenu.arrangeTitle, onClose, pushPopup])

  if (!position) return null

  const itemClass =
    'block w-full cursor-default select-none px-3 py-1.5 text-left text-[12px] text-[#0a246a] hover:bg-[#316ac5] hover:text-white disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-[#0a246a]'

  const mw = 220
  const mh = 230
  const left = Math.max(4, Math.min(position.x, window.innerWidth - mw - 8))
  const top = Math.max(4, Math.min(position.y, window.innerHeight - mh - 8))

  const hasOpen = openWindows.some((w) => !w.minimized)

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={dict.desktopMenu.ariaLabel}
      className="pointer-events-auto fixed z-[550000] min-w-[200px] rounded-sm border border-[#0a246a] bg-[#ece9d8] py-1 text-[12px] shadow-[2px_2px_6px_rgba(0,0,0,0.35)]"
      style={{ left, top }}
    >
      <button type="button" role="menuitem" className={itemClass} onClick={onStart}>
        {dict.desktopMenu.start}
      </button>
      <div className="my-1 h-px bg-[#aca899]" role="separator" />
      <button
        type="button"
        role="menuitem"
        className={itemClass}
        disabled={screenshotBusy}
        onClick={() => void onScreenshot()}
      >
        {screenshotBusy ? dict.topHud.screenshotBusy : dict.desktopMenu.screenshot}
      </button>
      <button type="button" role="menuitem" className={itemClass} onClick={onQuestLog}>
        {questLogExpanded ? dict.desktopMenu.questLogHide : dict.desktopMenu.questLogShow}
      </button>
      <button type="button" role="menuitem" className={itemClass} onClick={onSound}>
        {soundEnabled ? dict.desktopMenu.soundMute : dict.desktopMenu.soundUnmute}
      </button>
      <button type="button" role="menuitem" className={itemClass} disabled={!hasOpen} onClick={onMinimizeAll}>
        {dict.desktopMenu.minimizeAll}
      </button>
      <div className="my-1 h-px bg-[#aca899]" role="separator" />
      <button type="button" role="menuitem" className={itemClass} onClick={onArrange}>
        {dict.desktopMenu.arrange}
      </button>
    </div>
  )
})
