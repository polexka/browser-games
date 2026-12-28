import { memo, useCallback, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { resumeAudio, startAmbient } from '../features/audio/audioEngine'
import { isCalm, useGameStore } from '../store/useGameStore'
import { NoiseOverlay } from '../ui/NoiseOverlay'
import { Desktop } from '../ui/Desktop'
import { DesktopStickers } from '../ui/DesktopStickers'
import { OsWindow } from '../ui/Window'
import { Taskbar } from '../ui/Taskbar'
import { StartMenu } from '../ui/StartMenu'
import { CursorLayer } from '../ui/CursorLayer'
import { FakePopups } from '../ui/FakePopups'
import { TopHud } from '../ui/TopHud'
import { QuestLog } from '../ui/QuestLog'
import { WelcomeOnboarding } from '../ui/WelcomeOnboarding'
import { EveningBackdrop } from '../ui/EveningBackdrop'
import { ClosingMoment } from '../ui/ClosingMoment'
import { VirusFxOverlay } from '../ui/VirusFxOverlay'

export const DesktopScene = memo(function DesktopScene() {
  const flicker = useGameStore((s) => s.activeGlitches.flicker)
  const openWindows = useGameStore((s) => s.openWindows)
  const files = useGameStore((s) => s.files)
  const calm = useGameStore(isCalm)
  const reduceMotion = useReducedMotion()
  const booted = useRef(false)
  const desktopAreaRef = useRef<HTMLDivElement>(null)
  const screenshotRootRef = useRef<HTMLDivElement>(null)

  const onFirstGesture = useCallback(() => {
    if (booted.current) return
    booted.current = true
    void resumeAudio().then(() => startAmbient(useGameStore.getState().soundEnabled))
  }, [])

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      onPointerDownCapture={onFirstGesture}
    >
      <div ref={screenshotRootRef} className="relative h-full w-full overflow-hidden">
        <motion.div
          className="relative h-full w-full bg-gradient-to-br from-[var(--xp-blue-start)] via-[var(--xp-blue-end)] to-[var(--xp-desk-deep)]"
          animate={{ opacity: flicker && !reduceMotion ? 0.9 : 1 }}
          transition={{ duration: 0.06 }}
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(255,255,255,0.35),transparent_55%)] opacity-70" />
          <EveningBackdrop />
          {calm ? null : <NoiseOverlay />}
          <div className="absolute inset-0 bottom-11 blur-[0.2px]" />
          <VirusFxOverlay />
          <div
            ref={desktopAreaRef}
            data-testid="desktop-work-area"
            className="relative h-[calc(100%-44px)] w-full min-h-0 overflow-hidden"
          >
            <DesktopStickers boundsRef={desktopAreaRef} />
            <Desktop captureRootRef={screenshotRootRef} />
          </div>
          <div className="pointer-events-none absolute inset-0 bottom-11">
            {openWindows.map((w) => {
              const file = files.find((f) => f.id === w.fileId)
              if (!file) return null
              return (
                <div key={w.id} className="pointer-events-auto">
                  <OsWindow win={w} file={file} />
                </div>
              )
            })}
          </div>
          <StartMenu />
          <Taskbar />
          <QuestLog />
        </motion.div>
      </div>
      <WelcomeOnboarding />
      <ClosingMoment />
      <CursorLayer />
      <TopHud captureRootRef={screenshotRootRef} />
      <FakePopups />
    </div>
  )
})
