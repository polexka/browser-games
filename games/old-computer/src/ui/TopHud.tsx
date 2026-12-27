import { memo, useCallback, useRef, useState, type RefObject } from 'react'
import { useI18n } from '../i18n/useI18n'
import { clearSave } from '../engine/saveSystem'
import { saveDesktopPngSnapshot } from '../features/desktop/saveDesktopPng'
import { useGameStore } from '../store/useGameStore'

/** Выше стикеров рабочего стола (~150000), ниже окон (`WINDOW_Z_BASE` = 200_000). */
const TOP_HUD_Z = 195_000

/** Подтверждение сброса: выше окон и меню «Пуск», ниже курсора (600_000). */
const RESET_DIALOG_Z = 560_000

function clearPersistedStore(): void {
  clearSave()
  const persistApi = (
    useGameStore as unknown as {
      persist?: { clearStorage?: () => void }
    }
  ).persist
  persistApi?.clearStorage?.()
}

export const TopHud = memo(function TopHud({
  captureRootRef,
}: {
  captureRootRef: RefObject<HTMLDivElement | null>
}) {
  const { dict } = useI18n()
  const soundEnabled = useGameStore((s) => s.soundEnabled)
  const setSound = useGameStore((s) => s.setSoundEnabled)
  const paused = useGameStore((s) => s.runtimePaused)
  const confirmOpen = useGameStore((s) => s.resetProgressConfirmOpen)
  const setConfirmOpen = useGameStore((s) => s.setResetProgressConfirmOpen)
  const [screenshotBusy, setScreenshotBusy] = useState(false)
  const screenshotInFlight = useRef(false)

  const toggleSound = useCallback(() => {
    setSound(!soundEnabled)
  }, [setSound, soundEnabled])

  const confirmReset = useCallback(() => {
    const { hardResetGameSession, localeUserOverride, locale, setLocale } = useGameStore.getState()
    hardResetGameSession()
    clearPersistedStore()
    // Язык — настройка игрока, а не прогресс: выбранный вручную переживает новую игру
    if (localeUserOverride) setLocale(locale)
    window.location.reload()
  }, [])

  const saveScreenshot = useCallback(async () => {
    const node = captureRootRef.current
    if (!node || screenshotInFlight.current) return
    setScreenshotBusy(true)
    try {
      await saveDesktopPngSnapshot(node, screenshotInFlight, () => {
        useGameStore.getState().pushPopup({
          id: `shot-err-${Date.now().toString(36)}`,
          title: dict.topHud.screenshotError,
          message: dict.topHud.screenshotError,
        })
      })
    } finally {
      setScreenshotBusy(false)
    }
  }, [captureRootRef, dict.topHud.screenshotError])

  return (
    <>
      <div
        className="pointer-events-auto absolute right-2 top-2 flex flex-row flex-wrap justify-end gap-2 text-[11px] max-[720px]:max-w-[min(176px,calc(100vw-12px))] max-[720px]:flex-col max-[720px]:flex-nowrap max-[720px]:items-end max-[720px]:gap-1 max-[720px]:text-[10px]"
        style={{ zIndex: TOP_HUD_Z }}
      >
        {paused ? (
          <span className="rounded border border-white/30 bg-black/35 px-2 py-1 text-white/90">{dict.topHud.pause}</span>
        ) : null}
        <button
          type="button"
          onClick={saveScreenshot}
          disabled={screenshotBusy}
          className="rounded border border-emerald-400/40 bg-black/40 px-2 py-1 text-emerald-50 shadow-sm backdrop-blur-sm disabled:opacity-60"
          title={dict.topHud.screenshotTitle}
        >
          {screenshotBusy ? dict.topHud.screenshotBusy : dict.topHud.screenshot}
        </button>
        <button
          type="button"
          onClick={toggleSound}
          className="rounded border border-white/35 bg-black/35 px-2 py-1 text-white/90 shadow-sm backdrop-blur-sm"
        >
          {soundEnabled ? dict.topHud.soundOn : dict.topHud.soundOff}
        </button>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="rounded border border-amber-400/45 bg-black/45 px-2 py-1 text-amber-50 shadow-sm backdrop-blur-sm"
          title={dict.topHud.newGame}
        >
          {dict.topHud.newGame}
        </button>
      </div>

      {confirmOpen ? (
        <div
          className="pointer-events-auto fixed inset-0 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          style={{ zIndex: RESET_DIALOG_Z }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmOpen(false)
          }}
        >
          <div
            className="w-full max-w-[380px] rounded-md border border-[#0a246a] bg-[var(--xp-surface)] p-4 text-[12px] text-slate-900 shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="reset-title" className="mb-2 text-[13px] font-bold text-[#0a246a]">
              {dict.topHud.resetTitle}
            </h2>
            <p className="mb-3 leading-relaxed text-slate-800">{dict.topHud.resetBody}</p>
            <p className="mb-4 text-[11px] leading-relaxed text-slate-600">{dict.topHud.resetNote}</p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="rounded border border-slate-400/70 bg-white px-3 py-1.5 text-[11px] text-slate-800 shadow-sm"
                onClick={() => setConfirmOpen(false)}
              >
                {dict.topHud.cancel}
              </button>
              <button
                type="button"
                className="rounded border border-[#8b0000]/40 bg-[#c42b1c] px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm"
                onClick={confirmReset}
              >
                {dict.topHud.confirm}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
})
