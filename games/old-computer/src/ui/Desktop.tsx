import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react'
import {
  clampDesktopIconPosition,
  COMPACT_ICON_BOX,
  DESKTOP_ICON_BOX,
  isCompactDesktop,
  layoutDesktopIcons,
  type IconPositions,
} from '../game/desktopLayout'
import { placeStickers, stickerRects } from '../game/stickerPlacement'
import { isCalm, useGameStore, isFileVisibleOnDesktop } from '../store/useGameStore'
import { DesktopIcon } from './Icon'
import { DesktopContextMenu } from './DesktopContextMenu'
import { playUiClick } from '../features/audio/audioEngine'

export const Desktop = memo(function Desktop({
  captureRootRef,
}: {
  captureRootRef: RefObject<HTMLDivElement | null>
}) {
  const files = useGameStore((s) => s.files)
  const unlocked = useGameStore((s) => s.systemState.unlockedFiles)
  const driftPhase = useGameStore((s) => s.iconDriftPhase)
  const openFile = useGameStore((s) => s.openFile)
  const setStartMenuOpen = useGameStore((s) => s.setStartMenuOpen)
  const soundEnabled = useGameStore((s) => s.soundEnabled)
  const protocolRead = useGameStore((s) => Boolean(s.flags.protocol_read))
  const readmeOpened = useGameStore((s) => Boolean(s.flags.readme_opened))
  const [selected, setSelected] = useState<string | null>(null)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const calm = useGameStore(isCalm)

  const viewportRef = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<{ key: string; size: string; mode: string; positions: IconPositions }>({
    key: '',
    size: '',
    mode: '',
    positions: {},
  })
  /** Ярлык, который игрок только что отпустил */
  const [movedId, setMovedId] = useState<string | null>(null)
  const [vpSize, setVpSize] = useState({ w: 800, h: 600, measured: false })
  const dragRef = useRef<{
    id: string
    pointerId: number
    startX: number
    startY: number
    startLeft: number
    startTop: number
    moved: boolean
  } | null>(null)

  const visible = useMemo(
    () => files.filter((f) => isFileVisibleOnDesktop(f, unlocked)),
    [files, unlocked],
  )

  useLayoutEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const measure = () => {
      // clientWidth/clientHeight — padding-box стола; absolute-иконки позиционируются в этой системе координат
      setVpSize({ w: Math.max(1, el.clientWidth), h: Math.max(1, el.clientHeight), measured: true })
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    measure()
    return () => ro.disconnect()
  }, [])

  const compact = isCompactDesktop(vpSize.w)
  const iconBox = compact ? COMPACT_ICON_BOX : DESKTOP_ICON_BOX

  // Раскладка меняется, только когда меняется состав ярлыков, размер стола или режим.
  // Во время перетаскивания стоящие ярлыки не трогаем: иначе они «убегают» от курсора.
  const size = `${vpSize.w}x${vpSize.h}`
  const mode = `${compact ? 'compact' : 'wide'}-${calm ? 'calm' : 'live'}`
  const layoutKey = `${size}|${mode}|${movedId ?? ''}|${visible.map((f) => f.id).join()}`
  if (vpSize.measured && !draggingId && layout.key !== layoutKey) {
    setLayout({
      key: layoutKey,
      size,
      mode,
      positions: layoutDesktopIcons({
        ids: visible.map((f) => f.id),
        prev: layout.mode === mode ? layout.positions : {},
        vw: vpSize.w,
        vh: vpSize.h,
        grid: compact || calm,
        stickers: stickerRects(useGameStore.getState().stickers, vpSize.w, vpSize.h),
        recheckStickers: layout.size !== size,
        movedId,
      }),
    })
  }
  const positions = layout.positions

  // Один раз за загрузку: новые стикеры раскладываются по свободным местам, когда известны размер стола и иконки
  const stickersPlaced = useRef(false)
  useLayoutEffect(() => {
    if (!layout.key || stickersPlaced.current) return
    stickersPlaced.current = true
    const { stickers, setStickers } = useGameStore.getState()
    if (!stickers.some((s) => s.unplaced)) return
    const icons = visible.map((f) => ({ id: f.id, ...positions[f.id] }))
    setStickers(placeStickers(stickers, icons, vpSize.w, vpSize.h))
  }, [layout.key, positions, visible, vpSize])

  const onIconPointerDown = useCallback(
    (id: string, e: ReactPointerEvent<HTMLButtonElement>) => {
      if (e.pointerType !== 'touch' && e.button !== 0) return
      const start = positions[id]
      if (!start) return
      setSelected(id)
      setStartMenuOpen(false)
      setContextMenu(null)
      setDraggingId(id)
      setMovedId(null)
      dragRef.current = {
        id,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startLeft: start.left,
        startTop: start.top,
        moved: false,
      }
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.setPointerCapture(e.pointerId)
      }
    },
    [positions, setStartMenuOpen],
  )

  const onIconPointerMove = useCallback(
    (id: string, e: ReactPointerEvent<HTMLButtonElement>) => {
      const drag = dragRef.current
      if (!drag || drag.id !== id || drag.pointerId !== e.pointerId) return
      const dx = e.clientX - drag.startX
      const dy = e.clientY - drag.startY
      if (!drag.moved && Math.hypot(dx, dy) < 4) return
      drag.moved = true
      const next = clampDesktopIconPosition(
        drag.startLeft + dx,
        drag.startTop + dy,
        vpSize.w,
        vpSize.h,
        iconBox,
      )
      setLayout((l) => ({ ...l, positions: { ...l.positions, [id]: next } }))
    },
    [iconBox, vpSize.h, vpSize.w],
  )

  const finishDragByPointerId = useCallback((pointerId: number) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== pointerId) return false
    dragRef.current = null
    setDraggingId(null)
    if (drag.moved) setMovedId(drag.id)
    return true
  }, [])

  const finishDrag = useCallback((id: string, e: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!drag || drag.id !== id || drag.pointerId !== e.pointerId) return
    if (drag.moved) {
      e.preventDefault()
      e.stopPropagation()
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    finishDragByPointerId(e.pointerId)
  }, [finishDragByPointerId])

  useEffect(() => {
    const onWindowPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current
      if (!drag || drag.pointerId !== e.pointerId) return
      const dx = e.clientX - drag.startX
      const dy = e.clientY - drag.startY
      if (!drag.moved && Math.hypot(dx, dy) < 4) return
      drag.moved = true
      const next = clampDesktopIconPosition(
        drag.startLeft + dx,
        drag.startTop + dy,
        vpSize.w,
        vpSize.h,
        iconBox,
      )
      setLayout((l) => ({ ...l, positions: { ...l.positions, [drag.id]: next } }))
    }

    const onWindowPointerEnd = (e: PointerEvent) => {
      finishDragByPointerId(e.pointerId)
    }

    window.addEventListener('pointermove', onWindowPointerMove)
    window.addEventListener('pointerup', onWindowPointerEnd)
    window.addEventListener('pointercancel', onWindowPointerEnd)
    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove)
      window.removeEventListener('pointerup', onWindowPointerEnd)
      window.removeEventListener('pointercancel', onWindowPointerEnd)
    }
  }, [finishDragByPointerId, iconBox, vpSize.h, vpSize.w])

  const onOpen = useCallback(
    (id: string) => {
      playUiClick(soundEnabled)
      openFile(id)
    },
    [openFile, soundEnabled],
  )

  const iconPulseHint = useCallback(
    (id: string) =>
      (id === 'protocol' && !protocolRead) ||
      (id === 'readme' && !protocolRead && !readmeOpened),
    [protocolRead, readmeOpened],
  )

  return (
    <div
      ref={viewportRef}
      className="relative h-full w-full overflow-hidden px-1 pb-1 pt-2 sm:px-2 sm:pt-3"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          setSelected(null)
          setStartMenuOpen(false)
        }
      }}
      onContextMenu={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        e.stopPropagation()
        setContextMenu({ x: e.clientX, y: e.clientY })
      }}
    >
      {visible.map((file, index) => {
        const pos = positions[file.id]
        if (!pos) return null
        // После синхронизации ярлыки больше не дрожат; на телефоне между ними мало места
        const wobble = calm ? 0 : compact ? 0.2 : 1
        const wobbleX = wobble * Math.sin(driftPhase + index * 0.7) * (2 + index * 0.15)
        const wobbleY = wobble * Math.cos(driftPhase * 0.9 + index) * (1.6 + index * 0.12)
        // Ниже на столе — выше в стеке: в перекрытиях проще попасть по «нижней» иконке
        const stackZ = Math.min(40_000, Math.round(pos.top) * 4 + Math.round(pos.left / 64))
        const isSel = selected === file.id
        return (
          <div
            key={file.id}
            data-icon-id={file.id}
            className={`pointer-events-auto absolute ${
              calm && !draggingId
                ? 'transition-[left,top] duration-[1800ms] ease-in-out motion-reduce:transition-none'
                : ''
            }`}
            style={{
              left: pos.left,
              top: pos.top,
              zIndex: isSel ? 100_000 + stackZ : stackZ,
            }}
          >
            <DesktopIcon
              file={file}
              compact={compact}
              selected={selected === file.id}
              drift={{ x: wobbleX, y: wobbleY }}
              pulseHint={iconPulseHint(file.id)}
              onPointerDownIcon={onIconPointerDown}
              onPointerMoveIcon={onIconPointerMove}
              onPointerUpIcon={finishDrag}
              onPointerCancelIcon={finishDrag}
              onSelect={setSelected}
              onOpen={onOpen}
            />
          </div>
        )
      })}
      <DesktopContextMenu
        captureRootRef={captureRootRef}
        position={contextMenu}
        onClose={() => setContextMenu(null)}
      />
    </div>
  )
})
