import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { TerminalIcon, NotepadIcon, MailIcon, WebFolderIcon } from './localOldIcons'
import { playNotificationBell, playTaskbarFocus, playUiClick } from '../features/audio/audioEngine'
import { hintLevel } from '../game/questNextStep'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

export const Taskbar = memo(function Taskbar() {
  const { dict, locale } = useI18n()
  const openWindows = useGameStore((s) => s.openWindows)
  const focusWindow = useGameStore((s) => s.focusWindow)
  const restoreWindow = useGameStore((s) => s.restoreWindow)
  const pushPopup = useGameStore((s) => s.pushPopup)
  const triggerGlitch = useGameStore((s) => s.triggerGlitch)
  const openFile = useGameStore((s) => s.openFile)
  const startMenuOpen = useGameStore((s) => s.startMenuOpen)
  const setStartMenuOpen = useGameStore((s) => s.setStartMenuOpen)
  const phase = useGameStore((s) => s.systemState.phase)
  const flicker = useGameStore((s) => s.activeGlitches.flicker)
  const internetOn = useGameStore((s) => Boolean(s.flags.internet_restored))
  const questLogExpanded = useGameStore((s) => s.questLogExpanded)
  /** Журнал свёрнут, а подсказка стала откровеннее: кнопка напоминает о себе */
  const hintWaiting = useGameStore((s) => !s.questLogExpanded && hintLevel(s.hintMs) > 0)
  const setQuestLogExpanded = useGameStore((s) => s.setQuestLogExpanded)
  const notificationCenterOpen = useGameStore((s) => s.notificationCenterOpen)
  const notificationHistory = useGameStore((s) => s.notificationHistory)
  const notificationUnread = useGameStore((s) => s.notificationUnread)
  const toggleNotificationCenter = useGameStore((s) => s.toggleNotificationCenter)
  const clearNotificationHistory = useGameStore((s) => s.clearNotificationHistory)
  const soundEnabled = useGameStore((s) => s.soundEnabled)
  const [now, setNow] = useState(() => Date.now())
  const prevUnreadRef = useRef(notificationUnread)

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (notificationUnread > prevUnreadRef.current) {
      playNotificationBell(soundEnabled)
    }
    prevUnreadRef.current = notificationUnread
  }, [notificationUnread, soundEnabled])

  const time = useMemo(() => {
    const skew = flicker ? (phase % 2 === 0 ? 0 : 1) : 0
    const d = new Date(now + skew * 60_000)
    return d.toLocaleTimeString(locale === 'en' ? 'en-US' : 'ru-RU', { hour: '2-digit', minute: '2-digit' })
  }, [flicker, locale, now, phase])

  const onStartClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.shiftKey) {
        pushPopup({
          id: `start-secret-${Date.now().toString(36)}`,
          title: dict.taskbar.secretTitle,
          message: dict.taskbar.secretMsg,
        })
        triggerGlitch('flicker')
        return
      }
      playUiClick(soundEnabled)
      setStartMenuOpen(!startMenuOpen)
    },
    [dict.taskbar.secretMsg, dict.taskbar.secretTitle, pushPopup, setStartMenuOpen, soundEnabled, startMenuOpen, triggerGlitch],
  )

  const onClockDoubleClick = useCallback(() => {
    pushPopup({
      id: `clock-egg-${Date.now().toString(36)}`,
      title: dict.taskbar.secretTitle,
      message: dict.taskbar.clockMsg,
    })
    triggerGlitch('ghost_cursor')
  }, [dict.taskbar.clockMsg, dict.taskbar.secretTitle, pushPopup, triggerGlitch])

  const onNetClick = useCallback(() => {
    if (internetOn) {
      pushPopup({
        id: `net-ok-${Date.now().toString(36)}`,
        title: dict.taskbar.trayNet,
        message: dict.taskbar.netOnline,
      })
      return
    }
    pushPopup({
      id: `net-off-${Date.now().toString(36)}`,
      title: dict.taskbar.trayNet,
      message: `${dict.taskbar.netOffline}. ${dict.taskbar.netHint}`,
    })
    openFile('net_doctor')
  }, [dict.taskbar.netHint, dict.taskbar.netOffline, dict.taskbar.netOnline, dict.taskbar.trayNet, internetOn, openFile, pushPopup])

  const onQuestToggle = useCallback(() => {
    playUiClick(soundEnabled)
    setQuestLogExpanded(!questLogExpanded)
  }, [questLogExpanded, setQuestLogExpanded, soundEnabled])

  const onNotificationCenterToggle = useCallback(() => {
    playUiClick(soundEnabled)
    toggleNotificationCenter()
  }, [soundEnabled, toggleNotificationCenter])

  const onClearNotifications = useCallback(() => {
    playUiClick(soundEnabled)
    clearNotificationHistory()
  }, [clearNotificationHistory, soundEnabled])

  return (
    <div className="pointer-events-auto absolute bottom-0 left-0 right-0 z-[220000] flex h-11 items-center gap-2 border-t border-white/25 bg-[var(--xp-taskbar)] px-2 text-[11px] text-white shadow-[0_-2px_6px_rgba(0,0,0,0.35)]">
      <button
        type="button"
        onClick={onStartClick}
        className={`rounded border border-white/35 px-3 py-1 font-bold shadow-sm ${
          startMenuOpen
            ? 'bg-gradient-to-b from-emerald-600 to-emerald-800 ring-2 ring-white/50'
            : 'bg-gradient-to-b from-emerald-500/90 to-emerald-700/95'
        }`}
        title={dict.taskbar.startTitle}
        aria-expanded={startMenuOpen}
      >
        {dict.taskbar.start}
      </button>
      <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
        {openWindows.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => {
              if (w.minimized) {
                restoreWindow(w.id)
              } else {
                playTaskbarFocus(soundEnabled)
              }
              focusWindow(w.id)
            }}
            className="max-w-[160px] truncate rounded border border-white/25 bg-white/10 px-2 py-1 text-left hover:bg-white/20"
            title={w.title}
          >
            {w.minimized ? `⏷ ${w.title}` : w.title}
          </button>
        ))}
      </div>
      <div className="relative flex shrink-0 items-center gap-1 border-l border-white/20 pl-2">
        {notificationCenterOpen ? (
          <div className="absolute bottom-11 right-0 z-[230000] max-h-[55vh] w-[min(92vw,360px)] overflow-hidden rounded-md border border-white/25 bg-[var(--xp-surface)] text-[var(--xp-text)] shadow-[0_12px_26px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between gap-2 border-b border-slate-400/35 bg-gradient-to-r from-[#0a246a] to-[#3f8cf3] px-3 py-2 text-[11px] font-bold text-white">
              <span>{dict.taskbar.notificationsTitle}</span>
              <button
                type="button"
                onClick={onClearNotifications}
                className="rounded border border-white/35 bg-black/20 px-2 py-0.5 text-[10px] font-semibold hover:bg-black/35 disabled:cursor-not-allowed disabled:opacity-45"
                disabled={!notificationHistory.length}
                aria-label={dict.taskbar.notificationsClear}
                title={dict.taskbar.notificationsClear}
              >
                {dict.taskbar.notificationsClear}
              </button>
            </div>
            <div className="max-h-[48vh] space-y-2 overflow-y-auto px-2 py-2">
              {notificationHistory.length ? (
                [...notificationHistory].reverse().map((n) => (
                  <div key={n.id} className="rounded border border-slate-400/40 bg-white/50 px-2 py-2 text-[11px]">
                    <div className="truncate font-bold">{n.title}</div>
                    <div className="mt-1 text-[var(--xp-text)]/85">{n.message}</div>
                  </div>
                ))
              ) : (
                <div className="px-1 py-2 text-[11px] text-[var(--xp-text)]/70">{dict.taskbar.notificationsEmpty}</div>
              )}
            </div>
          </div>
        ) : null}
        <button
          type="button"
          onClick={onQuestToggle}
          className={`grid h-8 w-8 place-items-center rounded border border-white/30 text-[13px] shadow-inner ${
            questLogExpanded
              ? 'bg-amber-600/95 ring-1 ring-amber-200/60'
              : hintWaiting
                ? 'animate-pulse bg-amber-700/95 motion-reduce:animate-none'
                : 'bg-slate-700/90'
          }`}
          title={dict.taskbar.questLogToggle}
          aria-pressed={questLogExpanded}
          aria-label={dict.taskbar.questLogToggle}
        >
          <NotepadIcon size={18} />
        </button>
        <button
          type="button"
          onClick={onNetClick}
          className={`grid h-8 w-8 place-items-center rounded border border-white/30 text-[14px] shadow-inner ${
            internetOn ? 'bg-emerald-700/90' : 'bg-slate-700/90'
          }`}
          title={internetOn ? dict.taskbar.netOnline : dict.taskbar.netHint}
          aria-label={internetOn ? dict.taskbar.netOnline : dict.taskbar.netOffline}
        >
          {internetOn ? <WebFolderIcon size={18} /> : <TerminalIcon size={18} />}
        </button>
        <button
          type="button"
          onClick={onNotificationCenterToggle}
          className={`relative grid h-8 w-8 place-items-center rounded border border-white/30 text-[13px] shadow-inner ${
            notificationCenterOpen
              ? 'bg-sky-700/90 ring-1 ring-sky-200/60'
              : notificationUnread > 0
                ? 'animate-pulse bg-amber-700/95'
                : 'bg-slate-700/90'
          }`}
          title={dict.taskbar.notificationsTitle}
          aria-pressed={notificationCenterOpen}
          aria-label={dict.taskbar.notificationsTitle}
        >
          <MailIcon size={18} />
          {notificationUnread > 0 ? (
            <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-red-600 px-1 text-center text-[9px] font-bold leading-4 text-white">
              {notificationUnread > 9 ? '9+' : notificationUnread}
            </span>
          ) : null}
        </button>
        <button
          type="button"
          onDoubleClick={onClockDoubleClick}
          className="rounded border border-white/25 bg-[#0c59b9]/80 px-2 py-1 tabular-nums shadow-inner"
          title={dict.taskbar.clockTitle}
        >
          {time}
        </button>
      </div>
    </div>
  )
})
