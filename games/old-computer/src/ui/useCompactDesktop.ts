import { useSyncExternalStore } from 'react'
import { isCompactDesktop } from '../game/desktopLayout'

function subscribe(cb: () => void): () => void {
  window.addEventListener('resize', cb)
  return () => window.removeEventListener('resize', cb)
}

/** `true` на телефоне и в узком окне */
export function useCompactDesktop(): boolean {
  return useSyncExternalStore(subscribe, () => isCompactDesktop(window.innerWidth))
}
