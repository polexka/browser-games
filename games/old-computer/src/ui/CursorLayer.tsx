import { memo, useEffect, useRef } from 'react'
import { subscribeGameLoop } from '../engine/gameLoop'
import { useGameStore } from '../store/useGameStore'

/** Выше окон (`WINDOW_Z_BASE` = 200_000) и меню «Пуск» (~500_000) */
const CURSOR_Z = 600_000

const pointer = { x: 0, y: 0 }
const render = { x: 0, y: 0 }

/** Пока над стикером / полем ввода — показываем системный курсор (grab/text), стрелку скрываем. */
function syncNativeCursor(clientX: number, clientY: number, stickerDragging: boolean) {
  if (stickerDragging) {
    document.body.classList.remove('cursor-none')
    document.body.style.cursor = 'grabbing'
    return 'native'
  }
  const el = document.elementFromPoint(clientX, clientY)
  if (!el) {
    document.body.classList.add('cursor-none')
    document.body.style.removeProperty('cursor')
    return 'arrow'
  }
  if (el.closest('[data-cursor="text"]')) {
    document.body.classList.remove('cursor-none')
    document.body.style.cursor = 'text'
    return 'native'
  }
  if (el.closest('[data-sticker-close]')) {
    document.body.classList.remove('cursor-none')
    document.body.style.cursor = 'pointer'
    return 'native'
  }
  if (el.closest('[data-cursor="grab"]')) {
    document.body.classList.remove('cursor-none')
    document.body.style.cursor = 'grab'
    return 'native'
  }
  document.body.classList.add('cursor-none')
  document.body.style.removeProperty('cursor')
  return 'arrow'
}

export const CursorLayer = memo(function CursorLayer() {
  const layerRef = useRef<HTMLDivElement>(null)
  const ghostRef = useRef<HTMLDivElement>(null)
  const ghost = useGameStore((s) => s.cursorState.ghost)
  const stickerDragRef = useRef(false)
  const arrowHiddenRef = useRef(false)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX
      pointer.y = e.clientY
      const mode = syncNativeCursor(e.clientX, e.clientY, stickerDragRef.current)
      arrowHiddenRef.current = mode === 'native'
      const main = layerRef.current
      if (main) main.style.opacity = arrowHiddenRef.current ? '0' : '1'
      const gh = ghostRef.current
      if (gh) gh.style.opacity = arrowHiddenRef.current ? '0' : ghost ? '0.35' : '0'
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('textarea') || t.closest('[data-sticker-close]')) return
      if (t.closest('[data-cursor="grab"]')) {
        stickerDragRef.current = true
        syncNativeCursor(e.clientX, e.clientY, true)
        arrowHiddenRef.current = true
        const main = layerRef.current
        if (main) main.style.opacity = '0'
        const gh = ghostRef.current
        if (gh) gh.style.opacity = '0'
      }
    }
    const onUp = () => {
      stickerDragRef.current = false
      const mode = syncNativeCursor(pointer.x, pointer.y, false)
      arrowHiddenRef.current = mode === 'native'
      const main = layerRef.current
      if (main) main.style.opacity = arrowHiddenRef.current ? '0' : '1'
      const gh = ghostRef.current
      if (gh) gh.style.opacity = arrowHiddenRef.current ? '0' : ghost ? '0.35' : '0'
    }

    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('pointerup', onUp, true)
    window.addEventListener('pointercancel', onUp, true)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('pointerup', onUp, true)
      window.removeEventListener('pointercancel', onUp, true)
    }
  }, [ghost])

  useEffect(() => {
    return subscribeGameLoop((dt) => {
      const { cursorState } = useGameStore.getState()
      const lag = cursorState.lag
      const off = cursorState.offset
      const lerp = lag > 0 ? Math.max(0.05, 1 - lag * 0.9) : 0.55
      const ms = Math.min(32, dt)
      const factor = 1 - Math.pow(1 - lerp, ms / 16)
      render.x += (pointer.x - render.x) * factor
      render.y += (pointer.y - render.y) * factor
      const main = layerRef.current
      if (main) {
        main.style.transform = `translate3d(${render.x + off.x}px, ${render.y + off.y}px,0)`
        main.style.opacity = arrowHiddenRef.current ? '0' : '1'
      }
      const gh = ghostRef.current
      if (gh) {
        gh.style.transform = `translate3d(${render.x + off.x + 16}px, ${render.y + off.y + 12}px,0)`
        gh.style.opacity = arrowHiddenRef.current ? '0' : ghost ? '0.35' : '0'
      }
    })
  }, [ghost])

  const arrow = (
    <div className="-translate-x-1 -translate-y-1">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M2 2L9 20L12 13L19 16L2 2Z" fill="white" stroke="black" strokeWidth="1.2" />
      </svg>
    </div>
  )

  return (
    <>
      <div
        ref={layerRef}
        className="pointer-events-none fixed left-0 top-0 h-0 w-0 will-change-transform"
        style={{ zIndex: CURSOR_Z }}
        aria-hidden
      >
        {arrow}
      </div>
      {ghost ? (
        <div
          ref={ghostRef}
          className="pointer-events-none fixed left-0 top-0 h-0 w-0 will-change-transform opacity-35"
          style={{ zIndex: CURSOR_Z - 10 }}
          aria-hidden
        >
          {arrow}
        </div>
      ) : null}
    </>
  )
})
