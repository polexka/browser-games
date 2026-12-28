import { memo, useCallback, useMemo, useState } from 'react'
import { ReloadIcon, PowerIcon } from './localOldIcons'
import { useI18n } from '../i18n/useI18n'
import { displayFileName } from '../i18n/desktopLocale'
import { useGameStore, isFileAccessible } from '../store/useGameStore'
import { playUiClick } from '../features/audio/audioEngine'
import type { FileEntity } from '../entities/FileEntity'
import { getFileAeroIcon } from './fileIconMap'

/** Порядок в меню «Пуск»; подписи берутся из `files` (имена на столе). */
const START_MENU_FILE_IDS = [
  'readme',
  'journal',
  'protocol',
  'terminal_app',
  'games_hub',
  'media_player',
  'net_doctor',
  'paint',
  'notepad_app',
  'system_settings',
  'app_browser',
  'app_mail',
  'app_pager',
  'rename_wizard',
  'office_suite',
  'stranger_chat',
  'mg_click_rush',
  'mg_reaction',
  'mg_memo',
  'lights',
  'recycle_bin',
] as const

export const StartMenu = memo(function StartMenu() {
  const { dict } = useI18n()
  const open = useGameStore((s) => s.startMenuOpen)
  const setOpen = useGameStore((s) => s.setStartMenuOpen)
  const setResetProgressConfirmOpen = useGameStore((s) => s.setResetProgressConfirmOpen)
  const openFile = useGameStore((s) => s.openFile)
  const files = useGameStore((s) => s.files)
  const unlocked = useGameStore((s) => s.systemState.unlockedFiles)
  const soundEnabled = useGameStore((s) => s.soundEnabled)
  const pushPopup = useGameStore((s) => s.pushPopup)
  const locale = useGameStore((s) => s.locale)

  const [query, setQuery] = useState('')

  const [wasOpen, setWasOpen] = useState(open)
  if (wasOpen !== open) {
    setWasOpen(open)
    setQuery('')
  }

  const pick = useCallback(
    (fileId: string) => {
      const f = files.find((x) => x.id === fileId)
      if (!f) return
      if (!isFileAccessible(f, unlocked)) {
        pushPopup({
          id: `sm-block-${Date.now().toString(36)}`,
          title: dict.taskbar.start,
          message: dict.start.blocked,
        })
        return
      }
      playUiClick(soundEnabled)
      openFile(fileId)
      setOpen(false)
    },
    [dict.start.blocked, dict.taskbar.start, files, openFile, pushPopup, setOpen, soundEnabled, unlocked],
  )

  const onReload = useCallback(() => {
    playUiClick(soundEnabled)
    setOpen(false)
    setResetProgressConfirmOpen(true)
  }, [setOpen, setResetProgressConfirmOpen, soundEnabled])

  const onShutdown = useCallback(() => {
    playUiClick(soundEnabled)
    pushPopup({
      id: `sm-off-${Date.now().toString(36)}`,
      title: dict.start.shutdown,
      message: dict.start.shutdownMsg,
    })
    setOpen(false)
  }, [dict.start.shutdown, dict.start.shutdownMsg, pushPopup, setOpen, soundEnabled])

  const search = useMemo(() => {
    const q = query.trim()
    if (!q) return null
    const qn = q.toLowerCase()
    const m = (s: string) => s.toLowerCase().includes(qn)

    const menuRows = START_MENU_FILE_IDS.filter((fileId) => {
      const file = files.find((x) => x.id === fileId)
      if (!file) return false
      const dn = displayFileName(file, locale)
      return m(dn) || m(file.name) || m(file.id)
    })
    const menuFileIds = new Set<string>(menuRows)
    const extraFiles = files
      .filter((f) => {
        if (menuFileIds.has(f.id)) return false
        const dn = displayFileName(f, locale)
        return m(dn) || m(f.name) || m(f.id)
      })
      .sort((a, b) =>
        displayFileName(a, locale).localeCompare(displayFileName(b, locale), undefined, {
          sensitivity: 'base',
        }),
      )

    return { menuRows, extraFiles }
  }, [files, locale, query])

  const renderMenuFileRow = (fileId: string) => {
    const f = files.find((x) => x.id === fileId)
    const IconComp = f ? getFileAeroIcon(f) : null
    const visible = f ? isFileAccessible(f, unlocked) : false
    return (
      <button
        key={fileId}
        type="button"
        role="menuitem"
        disabled={!visible}
        className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#316ac5] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-900"
        onClick={() => pick(fileId)}
      >
        <span className="grid w-5 place-items-center text-center">
          {IconComp ? <IconComp size={16} /> : ' '}
        </span>
        {f ? displayFileName(f, locale) : fileId}
      </button>
    )
  }

  const renderFileRow = (f: FileEntity) => {
    const IconComp = getFileAeroIcon(f)
    const visible = isFileAccessible(f, unlocked)
    return (
      <button
        key={`search-${f.id}`}
        type="button"
        role="menuitem"
        disabled={!visible}
        className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#316ac5] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-900"
        onClick={() => pick(f.id)}
      >
        <span className="grid w-5 place-items-center text-center">
          <IconComp size={16} />
        </span>
        {displayFileName(f, locale)}
      </button>
    )
  }

  if (!open) return null

  const showSearch = !!search
  const hasResults = showSearch && (search.menuRows.length > 0 || search.extraFiles.length > 0)

  return (
    <>
      <button
        type="button"
        className="pointer-events-auto fixed inset-0 bottom-11 z-[500000] cursor-default bg-black/25"
        aria-label={dict.start.closeStartMenu}
        onClick={() => setOpen(false)}
      />
      <div
        className="pointer-events-auto fixed bottom-12 left-2 z-[500010] flex w-[min(88vw,280px)] flex-col overflow-hidden rounded-t-md border border-[#0a246a] bg-[var(--xp-surface)] text-[12px] text-slate-900 shadow-[4px_4px_0_rgba(0,0,0,0.35)]"
        role="menu"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#0a246a] to-[#3f7bdb] px-3 py-2 text-[11px] font-bold text-white">
          {dict.start.title}
        </div>
        <div className="border-b border-slate-300/80 bg-[#ece9d8] px-2 py-1.5">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={dict.start.searchPlaceholder}
            aria-label={dict.start.searchAria}
            className="w-full rounded border border-[#7a9ed1] bg-white px-2 py-1 text-[11px] text-slate-900 shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)] outline-none ring-[#316ac5] focus:ring-1"
          />
        </div>
        <div className="max-h-[min(52vh,320px)] overflow-y-auto py-1">
          {!showSearch ? (
            <>{START_MENU_FILE_IDS.map((fileId) => renderMenuFileRow(fileId))}</>
          ) : !hasResults ? (
            <div className="px-3 py-4 text-center text-[11px] text-slate-500">{dict.start.searchEmpty}</div>
          ) : (
            <>
              {search.menuRows.map((fileId) => renderMenuFileRow(fileId))}
              {search.extraFiles.map((f) => renderFileRow(f))}
            </>
          )}
        </div>
        <div className="border-t border-slate-300/80 bg-[#d3e5fa] px-2 py-1.5">
          <button
            type="button"
            role="menuitem"
            title={dict.topHud.newGame}
            className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[11px] text-slate-900 hover:bg-[#316ac5] hover:text-white"
            onClick={onReload}
          >
            <span className="grid w-5 shrink-0 place-items-center text-center">
              <ReloadIcon size={16} />
            </span>
            <span className="min-w-0">{dict.start.reload}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[11px] text-slate-900 hover:bg-[#316ac5] hover:text-white"
            onClick={onShutdown}
          >
            <span className="grid w-5 shrink-0 place-items-center text-center">
              <PowerIcon size={16} />
            </span>
            <span className="min-w-0">{dict.start.shutdown}</span>
          </button>
        </div>
        <a
          href="../"
          role="menuitem"
          className="border-t border-slate-300/80 bg-[#ece9d8] px-4 py-1.5 text-[11px] text-[#0a246a] hover:bg-[#316ac5] hover:text-white"
        >
          ← {dict.start.otherGames}
        </a>
        <div className="border-t border-slate-300/80 bg-[#ece9d8] px-2 py-1 text-[10px] text-slate-600">
          {dict.start.footer}
        </div>
      </div>
    </>
  )
})
