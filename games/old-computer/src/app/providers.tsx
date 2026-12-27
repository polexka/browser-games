import { useEffect } from 'react'
import { startGameLoop, stopGameLoop, setGameLoopPaused } from '../engine/gameLoop'
import { resumeAudio, setAudioOutputSuspended } from '../features/audio/audioEngine'
import { useGlitchController } from '../features/glitch-system/useGlitchController'
import { runPreload } from '../features/preload/preload'
import { useAmbientSync } from '../features/audio/useAmbientSync'
import { useGameStore } from '../store/useGameStore'

type PersistApi = {
  onFinishHydration: (cb: () => void) => () => void
  hasHydrated: () => boolean
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  useGlitchController()
  useAmbientSync()

  useEffect(() => {
    let alive = true
    let bootStarted = false

    const startBoot = () => {
      if (!alive || bootStarted) return
      bootStarted = true
      void runPreload().then(() => {
        if (alive) startGameLoop()
      })
    }

    const persistApi = (useGameStore as unknown as { persist?: PersistApi }).persist
    const unsub = persistApi?.onFinishHydration(() => {
      startBoot()
    })
    if (persistApi?.hasHydrated()) {
      startBoot()
    } else if (!persistApi) {
      startBoot()
    }

    return () => {
      alive = false
      unsub?.()
      stopGameLoop()
    }
  }, [])

  useEffect(() => {
    const sync = () => {
      const hidden = document.visibilityState !== 'visible'
      setGameLoopPaused(hidden)
      useGameStore.getState().setRuntimePaused(hidden)
      setAudioOutputSuspended(hidden)
      if (!hidden) void resumeAudio()
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  return children
}
