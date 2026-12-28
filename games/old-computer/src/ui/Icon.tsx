import { createElement, memo, useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { FileEntity } from '../entities/FileEntity'
import { displayFileName } from '../i18n/desktopLocale'
import { useGameStore } from '../store/useGameStore'
import { getFileAeroIcon } from './fileIconMap'

type Props = {
  file: FileEntity
  selected: boolean
  drift: { x: number; y: number }
  /** Телефон: узкая ячейка, подпись в две строки */
  compact?: boolean
  /** Подсветка «начни отсюда» для онбординга без README */
  pulseHint?: boolean
  onPointerDownIcon?: (id: string, e: React.PointerEvent<HTMLButtonElement>) => void
  onPointerMoveIcon?: (id: string, e: React.PointerEvent<HTMLButtonElement>) => void
  onPointerUpIcon?: (id: string, e: React.PointerEvent<HTMLButtonElement>) => void
  onPointerCancelIcon?: (id: string, e: React.PointerEvent<HTMLButtonElement>) => void
  onSelect: (id: string) => void
  onOpen: (id: string) => void
}

/** Имя файла переносится после «_» и перед расширением, а не посреди слова */
function softBreaks(name: string): string {
  return name.replace(/_/g, '_\u200b').replace(/\.(?=[^.]+$)/, '\u200b.')
}

export const DesktopIcon = memo(function DesktopIcon({
  file,
  selected,
  drift,
  compact,
  pulseHint,
  onPointerDownIcon,
  onPointerMoveIcon,
  onPointerUpIcon,
  onPointerCancelIcon,
  onSelect,
  onOpen,
}: Props) {
  const locale = useGameStore((s) => s.locale)
  const label = displayFileName(file, locale)
  const [hovered, setHovered] = useState(false)
  const hoverTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (hoverTimer.current) window.clearTimeout(hoverTimer.current)
    }
  }, [])

  const onEnter = useCallback(() => {
    hoverTimer.current = window.setTimeout(() => setHovered(true), 140)
  }, [])

  const onLeave = useCallback(() => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current)
    hoverTimer.current = null
    setHovered(false)
  }, [])

  const lastTouchTap = useRef(0)
  const onPointerUp = useCallback(
    (e: React.PointerEvent) => {
      onPointerUpIcon?.(file.id, e as React.PointerEvent<HTMLButtonElement>)
      if (e.defaultPrevented) return
      if (e.pointerType !== 'touch') return
      const now = Date.now()
      if (now - lastTouchTap.current < 320) {
        onOpen(file.id)
        lastTouchTap.current = 0
      } else {
        lastTouchTap.current = now
      }
    },
    [file.id, onOpen, onPointerUpIcon],
  )


  return (
    <motion.button
      type="button"
      layout={false}
      onPointerDown={(e) => {
        onSelect(file.id)
        onPointerDownIcon?.(file.id, e)
      }}
      onPointerMove={(e) => onPointerMoveIcon?.(file.id, e)}
      onPointerCancel={(e) => onPointerCancelIcon?.(file.id, e)}
      onDoubleClick={() => onOpen(file.id)}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onPointerUp={onPointerUp}
      className={`desktop-no-select flex flex-col items-center gap-0.5 rounded-md border border-transparent p-0.5 text-center outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
        compact ? 'w-[66px]' : 'w-[92px] sm:gap-1 sm:p-1'
      }`}
      style={{
        transform: `translate(${drift.x}px, ${drift.y}px)`,
        touchAction: 'none',
      }}
      animate={{
        scale: hovered ? 1.03 : 1,
        filter: hovered ? 'brightness(1.06)' : 'brightness(1)',
      }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
    >
      <motion.span
        className="flex h-12 w-12 items-center justify-center rounded-md border border-white/25 bg-gradient-to-b from-white/35 to-white/10 shadow-[0_1px_0_rgba(0,0,0,0.35)]"
        style={{
          backgroundColor: selected ? 'rgba(0,80,200,0.25)' : undefined,
        }}
        animate={
          pulseHint
            ? {
                boxShadow: [
                  '0 0 0 0 rgba(251,191,36,0.75)',
                  '0 0 0 10px rgba(251,191,36,0.08)',
                  '0 0 0 0 rgba(251,191,36,0.75)',
                ],
              }
            : {
                boxShadow: selected ? '0 0 0 2px rgba(255,255,255,0.55)' : '0 1px 0 rgba(0,0,0,0.35)',
              }
        }
        transition={
          pulseHint
            ? { duration: 2, repeat: Infinity, ease: 'easeInOut' }
            : { type: 'spring', stiffness: 420, damping: 28 }
        }
      >
        {createElement(getFileAeroIcon(file), { size: 30, className: 'drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]' })}
      </motion.span>
      <span
        className={`max-w-full px-0.5 text-center text-[10px] leading-tight text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)] ${
          compact ? 'line-clamp-2 tracking-tight [overflow-wrap:anywhere]' : 'truncate sm:text-[11px]'
        }`}
        style={{
          backgroundColor: selected ? 'var(--xp-selection)' : hovered ? 'rgba(0,0,0,0.25)' : 'transparent',
        }}
        title={label}
      >
        {compact ? softBreaks(label) : label}
      </span>
    </motion.button>
  )
})
