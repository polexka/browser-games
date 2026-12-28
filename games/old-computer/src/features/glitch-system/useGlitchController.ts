import { useCallback, useEffect, useRef } from 'react'
import { subscribeGameLoop } from '../../engine/gameLoop'
import { isCalm, useGameStore } from '../../store/useGameStore'

export function useGlitchController(): void {
  const driftPhase = useRef(0)
  const flickerAcc = useRef(0)
  const ghostAcc = useRef(0)
  const pendingAcc = useRef(0)
  const hintAcc = useRef(0)

  const tick = useCallback((dt: number) => {
    const s = useGameStore.getState()
    const phase = s.systemState.phase
    const active = s.activeGlitches
    const calm = isCalm(s)
    if (!calm && (active.icon_drift || phase >= 3)) {
      driftPhase.current += dt * (0.00035 + phase * 0.00012)
      s.setIconDriftPhase(driftPhase.current)
    }
    if (!calm && phase >= 1) {
      flickerAcc.current += dt
      if (flickerAcc.current > 9000 && Math.random() < 0.02) {
        flickerAcc.current = 0
        s.triggerGlitch('flicker')
      }
    }
    if (!calm && phase >= 2) {
      ghostAcc.current += dt
      if (ghostAcc.current > 12000 && Math.random() < 0.004) {
        ghostAcc.current = 0
        s.triggerGlitch('ghost_cursor')
      }
    }

    hintAcc.current += dt
    if (hintAcc.current > 5000) {
      s.tickHint(hintAcc.current)
      hintAcc.current = 0
    }

    if (s.pendingUnlocks.length) {
      pendingAcc.current += dt
      if (pendingAcc.current > 650) {
        pendingAcc.current = 0
        s.tickPendingUnlocks()
        s.tryAdvanceQuest()
      }
    } else {
      pendingAcc.current = 0
    }
  }, [])

  useEffect(() => subscribeGameLoop(tick), [tick])
}
