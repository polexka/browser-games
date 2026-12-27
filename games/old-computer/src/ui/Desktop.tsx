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
  DESKTOP_ICON_BOX,
  desktopHudReserveRects,
  desktopTopHudReserveForViewport,
  isDesktopIconPlacementValid,
  placeNextDesktopIcon,
} from '../game/desktopLayout'
import { placeStickers } from '../game/stickerPlacement'
import { useGameStore, isFileVisibleOnDesktop } from '../store/useGameStore'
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
  const [dragTick, setDragTick] = useState(0)

  const viewportRef = useRef<HTMLDivElement>(null)
  const stableIconPositions = useRef(new Map<string, { left: number; top: number }>())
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

  const positions = useMemo(() => {
    const seen = new Set(visible.map((f) => f.id))
    const saved = stableIconPositions.current
    for (const id of [...saved.keys()]) {
      if (!seen.has(id)) saved.delete(id)
    }

    const { w: bw, h: bh } = DESKTOP_ICON_BOX
    const iconRect = (p: { left: number; top: number }) =>
      ({ l: p.left, t: p.top, w: bw, h: bh }) as const

    const occupied = [
      ...desktopHudReserveRects(vpSize.w, vpSize.h, desktopTopHudReserveForViewport(vpSize.w, vpSize.h)),
    ]

    // Во время перетаскивания не перераскладываем сохранённые позиции.
    // Иначе соседние ярлыки будут «убегать» при каждом движении курсора.
    if (draggingId) {
      for (const f of visible) {
        const existing = saved.get(f.id)
        if (existing) {
          occupied.push(iconRect(existing))
          continue
        }
        const p = placeNextDesktopIcon(f.id, occupied, vpSize.w, vpSize.h)
        saved.set(f.id, p)
        occupied.push(iconRect(p))
      }
      return visible.map((f) => saved.get(f.id)!)
    }

    // Стабильный порядок и проверка пересечений со всеми остальными ярлыками: иначе сохранённая
    // позиция раннего в списке файла может пересекаться с «ещё не учтённым» следующим.
    const sorted = [...visible].sort((a, b) => a.id.localeCompare(b.id))
    for (let i = 0; i < sorted.length; i++) {
      const f = sorted[i]
      let p = saved.get(f.id)
      const laterSaved = []
      for (let j = i + 1; j < sorted.length; j++) {
        const pj = saved.get(sorted[j].id)
        if (pj) laterSaved.push(iconRect(pj))
      }
      const blocking = [...occupied, ...laterSaved]
      if (!p || !isDesktopIconPlacementValid(p.left, p.top, blocking, vpSize.w, vpSize.h)) {
        p = placeNextDesktopIcon(f.id, blocking, vpSize.w, vpSize.h)
        saved.set(f.id, p)
      }
      occupied.push(iconRect(p))
    }

    return visible.map((f) => saved.get(f.id)!)
  }, [visible, vpSize.w, vpSize.h, draggingId, dragTick])

  const posById = useMemo(() => {
    const m = new Map<string, { left: number; top: number }>()
    visible.forEach((f, i) => {
      const p = positions[i]
      if (p) m.set(f.id, p)
    })
    return m
  }, [visible, positions])

  // Один раз за загрузку: новые стикеры раскладываются по свободным местам, когда известны размер стола и иконки
  const stickersPlaced = useRef(false)
  useLayoutEffect(() => {
    if (!vpSize.measured || stickersPlaced.current) return
    stickersPlaced.current = true
    const { stickers, setStickers } = useGameStore.getState()
    if (!stickers.some((s) => s.unplaced)) return
    const icons = visible.map((f, i) => ({ id: f.id, ...positions[i] }))
    setStickers(placeStickers(stickers, icons, vpSize.w, vpSize.h))
  }, [positions, visible, vpSize])

  const onIconPointerDown = useCallback(
    (id: string, e: ReactPointerEvent<HTMLButtonElement>) => {
      if (e.pointerType !== 'touch' && e.button !== 0) return
      const start = posById.get(id) ?? stableIconPositions.current.get(id)
      if (!start) return
      setSelected(id)
      setStartMenuOpen(false)
      setContextMenu(null)
      setDraggingId(id)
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
    [posById, setStartMenuOpen],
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
        DESKTOP_ICON_BOX,
      )
      stableIconPositions.current.set(id, next)
      setDragTick((v) => v + 1)
    },
    [vpSize.h, vpSize.w],
  )

  const finishDragByPointerId = useCallback((pointerId: number) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== pointerId) return false
    dragRef.current = null
    setDraggingId(null)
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
        DESKTOP_ICON_BOX,
      )
      stableIconPositions.current.set(drag.id, next)
      setDragTick((v) => v + 1)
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
  }, [finishDragByPointerId, vpSize.h, vpSize.w])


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
        const pos = posById.get(file.id) ?? { left: 12, top: 12 + index * 88 }
        const wobbleX = Math.sin(driftPhase + index * 0.7) * (2 + index * 0.15)
        const wobbleY = Math.cos(driftPhase * 0.9 + index) * (1.6 + index * 0.12)
        // Ниже на столе — выше в стеке: в перекрытиях проще попасть по «нижней» иконке
        const stackZ = Math.min(40_000, Math.round(pos.top) * 4 + Math.round(pos.left / 64))
        const isSel = selected === file.id
        return (
          <div
            key={file.id}
            className="pointer-events-auto absolute"
            style={{
              left: pos.left,
              top: pos.top,
              zIndex: isSel ? 100_000 + stackZ : stackZ,
            }}
          >
            <DesktopIcon
              file={file}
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
