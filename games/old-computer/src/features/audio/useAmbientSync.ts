import { useEffect } from 'react'
import { setAmbientEnabled } from './audioEngine'
import { useGameStore } from '../../store/useGameStore'

export function useAmbientSync(): void {
  const soundEnabled = useGameStore((s) => s.soundEnabled)
  const runtimePaused = useGameStore((s) => s.runtimePaused)
  useEffect(() => {
    setAmbientEnabled(soundEnabled && !runtimePaused)
  }, [soundEnabled, runtimePaused])
}
