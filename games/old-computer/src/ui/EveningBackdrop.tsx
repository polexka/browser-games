import { memo } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { isCalm, useGameStore } from '../store/useGameStore'

/** Обои после синхронизации: рабочий день закончился, за окном вечер. */
export const EveningBackdrop = memo(function EveningBackdrop() {
  const calm = useGameStore(isCalm)
  const justEnded = useGameStore((s) => Boolean(s.flags.closing_pending))
  const nightLight = useGameStore((s) => Boolean(s.flags.ending_stayed))
  const reduceMotion = useReducedMotion()

  if (!calm) return null

  return (
    <motion.div
      data-testid="evening-backdrop"
      aria-hidden
      className="pointer-events-none absolute inset-0"
      initial={{ opacity: justEnded && !reduceMotion ? 0 : 1 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 3.5, ease: 'easeInOut' }}
    >
      <svg className="h-full w-full" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="evening-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#27305c" />
            <stop offset="0.45" stopColor="#6a5583" />
            <stop offset="0.75" stopColor="#c97f74" />
            <stop offset="1" stopColor="#efb27a" />
          </linearGradient>
          <radialGradient id="evening-glow">
            <stop offset="0" stopColor="#ffe3b0" stopOpacity="0.85" />
            <stop offset="1" stopColor="#ffe3b0" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="evening-lamp">
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.8" />
            <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1280" height="720" fill="url(#evening-sky)" />
        <circle cx="640" cy="560" r="300" fill="url(#evening-glow)" />
        <circle cx="640" cy="560" r="44" fill="#ffe9c4" />
        <path d="M0 560 C 220 480 420 540 640 570 S 1060 500 1280 550 V720 H0 Z" fill="#54496d" />
        <path d="M0 640 C 260 560 520 640 760 610 S 1120 590 1280 640 V720 H0 Z" fill="#2f3050" />
        <g transform="translate(795 526)">
          <path d="M0 22 L26 0 L52 22 V52 H0 Z" fill="#1d1f38" />
          <rect x="20" y="26" width="12" height="12" fill={nightLight ? '#ffd98a' : '#33365a'} />
          {nightLight ? <circle cx="26" cy="32" r="46" fill="url(#evening-lamp)" /> : null}
        </g>
      </svg>
    </motion.div>
  )
})
