import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { FileEntity } from '../entities/FileEntity'
import type { WindowEntity } from '../entities/WindowEntity'
import { createWindowId } from '../entities/WindowEntity'
import { INITIAL_FILES } from '../features/filesystem/initialFiles'
import { handleFileOpen } from '../features/narrative/fileHandlers'
import type { FakePopup, GlitchType } from '../features/glitch-system/glitchTypes'
import { glitchDurationMs, randomPopup } from '../features/glitch-system/glitchHelpers'
import {
  playDeny,
  playGlitchBlip,
  playSoftSuccess,
  playSuccessChime,
  playWindowClose,
  playWindowMinimize,
  playWindowOpen,
  playWindowRestore,
} from '../features/audio/audioEngine'
import { tickPendingUnlocksState, type PendingUnlock } from '../game/pendingUnlocks'
import { isCorrectSyncCode, normalizeSyncCode } from '../game/syncCode'
import { migrateQuestFlags, withSigilFlags } from '../game/sigils'
import { getQuestStep, type QuestStepKey } from '../game/questNextStep'
import { isCompactDesktop } from '../game/desktopLayout'
import {
  isFileAccessible as isFileAccessiblePure,
  isFileVisibleOnDesktop as isFileVisibleOnDesktopPure,
} from '../game/desktopVisibility'
import { randomWindowPosition } from '../game/windowPlacement'
import { cloneDefaultStickers, type DesktopSticker } from '../game/desktopStickers'
import { localeFromLanguageTag } from '../i18n/browserLocale'
import { displayFileName } from '../i18n/desktopLocale'
import { en } from '../i18n/locales/en'
import { ru } from '../i18n/locales/ru'

/** Ниже этого слоя — иконки стола и стикеры (см. `Desktop.tsx`, `DesktopStickers.tsx`). */
const WINDOW_Z_BASE = 200_000

export type { PendingUnlock } from '../game/pendingUnlocks'
export type { DesktopSticker } from '../game/desktopStickers'

export type ThemeId = 'xp' | 'olive' | 'night' | 'paper'

export type LocaleId = 'ru' | 'en'

/** Сколько уведомлений видно одновременно; остальные ждут в трее */
const MAX_TOASTS = 2

const CURSOR_AT_REST = { glitch: false, lag: 0, ghost: false, offset: { x: 0, y: 0 } }

/** На телефоне журнал закрывает полстола, поэтому по умолчанию свёрнут */
function questLogOpenByDefault(): boolean {
  return !isCompactDesktop(window.innerWidth)
}

/** День закончен: код принят, стол спокоен */
export const isCalm = (s: { flags: Record<string, boolean> }) => Boolean(s.flags.vault_synced)

const BROWSER_LOCALE = localeFromLanguageTag(navigator.language)

export type VirusChatLine = { role: 'them' | 'you'; text: string }

export interface GameStore {
  files: FileEntity[]
  openWindows: WindowEntity[]
  cursorState: { glitch: boolean; lag: number; ghost: boolean; offset: { x: number; y: number } }
  systemState: { phase: number; unlockedFiles: string[] }
  flags: Record<string, boolean>
  pendingUnlocks: PendingUnlock[]
  activeGlitches: Partial<Record<GlitchType, boolean>>
  iconDriftPhase: number
  soundEnabled: boolean
  nextZ: number
  popups: FakePopup[]
  notificationCenterOpen: boolean
  notificationHistory: FakePopup[]
  notificationUnread: number
  runtimePaused: boolean
  setRuntimePaused: (v: boolean) => void
  scheduleDelayedUnlock: (key: string, delayMs: number) => void
  tickPendingUnlocks: () => void
  tryAdvanceQuest: () => void
  completeSyncCode: (raw: string) => boolean
  /** Игрок увидел источник следа (флаг `*_read`); пересчитывает следы и терминал */
  markClue: (flag: string) => void
  /** Уведомление о ярлыках, появившихся на столе после `before` */
  announceNewFiles: (before: readonly string[]) => void
  /** Сцена финала закрыта: уйти или оставить окно открытым */
  finishClosing: (choice: 'leave' | 'stay') => void
  /** Сколько игрок стоит на текущем шаге: от этого зависит откровенность подсказки */
  hintStep: QuestStepKey
  hintMs: number
  tickHint: (dtMs: number) => void
  restoreFromBin: (unlockKey: string) => void
  completeLightsPuzzle: () => void
  openFile: (id: string) => void
  closeWindow: (id: string) => void
  minimizeWindow: (id: string) => void
  restoreWindow: (id: string) => void
  focusWindow: (id: string) => void
  moveWindow: (id: string, x: number, y: number) => void
  unlockFile: (key: string) => void
  triggerGlitch: (type: GlitchType) => void
  advancePhase: () => void
  setFlag: (key: string, value: boolean) => void
  getFlag: (key: string) => boolean
  setIconDriftPhase: (v: number) => void
  setSoundEnabled: (v: boolean) => void
  dismissPopup: (id: string) => void
  pushPopup: (p: FakePopup) => void
  setNotificationCenterOpen: (v: boolean) => void
  toggleNotificationCenter: () => void
  clearNotificationHistory: () => void
  setCursorVisual: (partial: Partial<GameStore['cursorState']>) => void
  /** Полный сброс сессии (огни, корзина, квест, таймеры) — вызывать перед очисткой persist и перезагрузкой */
  hardResetGameSession: () => void
  stickers: DesktopSticker[]
  moveSticker: (id: string, xPct: number, yPct: number) => void
  removeSticker: (id: string) => void
  setStickers: (stickers: DesktopSticker[]) => void
  startMenuOpen: boolean
  setStartMenuOpen: (v: boolean) => void
  /** Диалог «новая игра / сброс» — из TopHud или меню «Пуск» */
  resetProgressConfirmOpen: boolean
  setResetProgressConfirmOpen: (v: boolean) => void
  themeId: ThemeId
  setThemeId: (t: ThemeId) => void
  cursedUi: boolean
  setCursedUi: (v: boolean) => void
  notepadContent: string
  setNotepadContent: (s: string) => void
  blueStickerContent: string
  setBlueStickerContent: (s: string) => void
  /** Сессия Paint: на холсте были штрихи (не в persist — только для подтверждения закрытия). */
  paintHasStrokes: boolean
  setPaintHasStrokes: (v: boolean) => void
  /** Квест переименования через офисный пакет */
  submitRenameQuest: (newName: string) => void
  /** Имя, которое игрок дал файлу `rename_me`; пустое — ещё не переименован */
  renamedTo: string
  locale: LocaleId
  /** true — язык выбран в настройках; иначе берётся язык браузера */
  localeUserOverride: boolean
  setLocale: (l: LocaleId) => void
  /** После мини-игры с проводами — браузер снова «в сети» */
  completeInternetRepair: () => void
  officeWordContent: string
  setOfficeWordContent: (s: string) => void
  /** Ячейки таблицы по индексу (подряд строка за строкой) */
  officeSpreadsheetCells: string[]
  setOfficeSpreadsheetCell: (index: number, value: string) => void
  questLogExpanded: boolean
  setQuestLogExpanded: (v: boolean) => void
  virusFxOn: boolean
  virusDialogNodeId: string
  virusChatLog: VirusChatLine[]
  /** Собеседник «печатает» — варианты ответа скрыты до следующей реплики */
  virusAwaitingNpc: boolean
  virusInitIfEmpty: (openingLine: string) => void
  virusDialogChoose: (opts: {
    userLine: string
    replyLine: string
    nextNodeId: string
    corrupt?: boolean
  }) => void
  virusDialogBeginTurn: (userLine: string) => void
  virusDialogCompleteTurn: (opts: {
    replyLine: string
    nextNodeId: string
    corrupt?: boolean
  }) => void
}

function withRenamedFile(files: FileEntity[], name: string): FileEntity[] {
  return files.map((f) => (f.id === 'rename_me' ? { ...f, name } : f))
}

const glitchTimers = new Map<GlitchType, ReturnType<typeof setTimeout>>()

function clearGlitchTimer(type: GlitchType): void {
  const t = glitchTimers.get(type)
  if (t) clearTimeout(t)
  glitchTimers.delete(type)
}

function clearAllGlitchTimers(): void {
  for (const t of glitchTimers.values()) {
    clearTimeout(t)
  }
  glitchTimers.clear()
}

function scheduleGlitchOff(type: GlitchType, ms: number): void {
  clearGlitchTimer(type)
  glitchTimers.set(
    type,
    setTimeout(() => {
      useGameStore.setState((s) => ({
        activeGlitches: { ...s.activeGlitches, [type]: false },
      }))
      if (type === 'cursor_lag') {
        useGameStore.setState({
          cursorState: {
            ...useGameStore.getState().cursorState,
            lag: 0,
            glitch: false,
          },
        })
      }
      if (type === 'ghost_cursor') {
        useGameStore.setState({
          cursorState: {
            ...useGameStore.getState().cursorState,
            ghost: false,
          },
        })
      }
      glitchTimers.delete(type)
    }, ms),
  )
}

function spawnWindowForFile(file: FileEntity, nextZ: number): WindowEntity {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 800
  const vh = typeof window !== 'undefined' ? window.innerHeight : 600
  let wWidth: number
  let wHeight: number
  switch (file.type) {
    case 'terminal':
      wWidth = Math.min(520, vw * 0.92)
      wHeight = Math.min(420, vh * 0.68)
      break
    case 'puzzle':
      wWidth = Math.min(460, vw * 0.9)
      wHeight = Math.min(400, vh * 0.62)
      break
    case 'folder':
      wWidth = Math.min(480, vw * 0.9)
      wHeight = Math.min(380, vh * 0.55)
      break
    case 'suite':
      wWidth = Math.min(600, vw * 0.94)
      wHeight = Math.min(500, vh * 0.72)
      break
    case 'web_client':
    case 'mail_client':
      wWidth = Math.min(560, vw * 0.92)
      wHeight = Math.min(480, vh * 0.7)
      break
    case 'word_processor':
      wWidth = Math.min(520, vw * 0.9)
      wHeight = Math.min(440, vh * 0.65)
      break
    case 'pager':
      wWidth = Math.min(380, vw * 0.88)
      wHeight = Math.min(420, vh * 0.58)
      break
    case 'file_rename':
      wWidth = Math.min(400, vw * 0.85)
      wHeight = Math.min(340, vh * 0.48)
      break
    case 'virus_chat':
      wWidth = Math.min(440, vw * 0.9)
      wHeight = Math.min(460, vh * 0.64)
      break
    case 'paint':
      wWidth = Math.min(540, vw * 0.92)
      wHeight = Math.min(480, vh * 0.68)
      break
    case 'notepad':
      wWidth = Math.min(480, vw * 0.9)
      wHeight = Math.min(400, vh * 0.58)
      break
    case 'settings':
      wWidth = Math.min(400, vw * 0.88)
      wHeight = Math.min(360, vh * 0.52)
      break
    case 'slippery':
      wWidth = Math.min(420, vw * 0.88)
      wHeight = Math.min(340, vh * 0.5)
      break
    case 'minigame':
      wWidth = Math.min(460, vw * 0.9)
      wHeight = Math.min(440, vh * 0.65)
      break
    case 'games_hub':
      wWidth = Math.min(520, vw * 0.92)
      wHeight = Math.min(560, Math.max(420, vh * 0.82))
      break
    case 'music_player':
      wWidth = Math.min(400, vw * 0.88)
      wHeight = Math.min(340, vh * 0.52)
      break
    case 'retro_wire':
      wWidth = Math.min(440, vw * 0.9)
      wHeight = Math.min(400, vh * 0.62)
      break
    default:
      wWidth = Math.min(420, vw * 0.88)
      wHeight = Math.min(320, vh * 0.55)
  }
  const margin = 10
  const maxW = Math.max(1, vw - margin * 2)
  const maxH = Math.max(1, vh - margin * 2 - 48)
  wWidth = Math.min(wWidth, maxW)
  wHeight = Math.min(wHeight, maxH)
  const { x, y } = randomWindowPosition(vw, vh, wWidth, wHeight, 48, margin)
  const locale = useGameStore.getState().locale
  return {
    id: createWindowId(file.id),
    fileId: file.id,
    title: displayFileName(file, locale),
    x,
    y,
    width: wWidth,
    height: wHeight,
    minimized: false,
    zIndex: nextZ,
  }
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      files: INITIAL_FILES,
      renamedTo: '',
      openWindows: [],
      cursorState: {
        glitch: false,
        lag: 0,
        ghost: false,
        offset: { x: 0, y: 0 },
      },
      systemState: { phase: 0, unlockedFiles: [] },
      flags: {},
      pendingUnlocks: [],
      activeGlitches: {},
      iconDriftPhase: 0,
      soundEnabled: true,
      nextZ: WINDOW_Z_BASE,
      popups: [],
      notificationCenterOpen: false,
      notificationHistory: [],
      notificationUnread: 0,
      runtimePaused: false,
      stickers: cloneDefaultStickers(),
      startMenuOpen: false,
      resetProgressConfirmOpen: false,
      themeId: 'xp',
      cursedUi: false,
      notepadContent: '',
      blueStickerContent: '',
      paintHasStrokes: false,
      locale: BROWSER_LOCALE,
      localeUserOverride: false,
      officeWordContent: BROWSER_LOCALE === 'en' ? 'New text document\n\n' : 'Новый текстовый документ\n\n',
      officeSpreadsheetCells: [],
      questLogExpanded: questLogOpenByDefault(),
      hintStep: 'openProtocol',
      hintMs: 0,
      virusFxOn: false,
      virusDialogNodeId: 'start',
      virusChatLog: [],
      virusAwaitingNpc: false,

      setLocale: (locale) => set({ locale, localeUserOverride: true }),

      completeInternetRepair: () => {
        if (get().getFlag('internet_restored')) return
        get().setFlag('internet_restored', true)
        playSoftSuccess(get().soundEnabled)
        const sp = get().locale === 'en' ? en.storePopups : ru.storePopups
        get().pushPopup({
          id: `net-ok-${Date.now().toString(36)}`,
          title: sp.internetRestoredTitle,
          message: sp.internetRestoredBody,
        })
        get().triggerGlitch('flicker')
      },

      setThemeId: (themeId) => set({ themeId }),
      setCursedUi: (cursedUi) => set({ cursedUi }),
      setNotepadContent: (notepadContent) => set({ notepadContent }),
      setBlueStickerContent: (blueStickerContent) => set({ blueStickerContent }),
      setPaintHasStrokes: (paintHasStrokes) => set({ paintHasStrokes }),
      setOfficeWordContent: (officeWordContent) => set({ officeWordContent }),
      setOfficeSpreadsheetCell: (index, value) =>
        set((s) => {
          const next = [...s.officeSpreadsheetCells]
          while (next.length <= index) next.push('')
          next[index] = value
          return { officeSpreadsheetCells: next }
        }),
      setQuestLogExpanded: (questLogExpanded) => set({ questLogExpanded }),

      virusInitIfEmpty: (openingLine) => {
        const s = get()
        if (s.virusChatLog.length > 0) return
        set({
          virusChatLog: [{ role: 'them', text: openingLine }],
          virusDialogNodeId: 'start',
          virusAwaitingNpc: false,
        })
      },

      virusDialogChoose: ({ userLine, replyLine, nextNodeId, corrupt }) =>
        set((s) => ({
          virusChatLog: [
            ...s.virusChatLog,
            { role: 'you', text: userLine },
            ...(replyLine ? ([{ role: 'them' as const, text: replyLine }] as VirusChatLine[]) : []),
          ],
          virusDialogNodeId: nextNodeId,
          virusFxOn: corrupt ? true : s.virusFxOn,
          virusAwaitingNpc: false,
        })),

      virusDialogBeginTurn: (userLine) =>
        set((s) => ({
          virusChatLog: [...s.virusChatLog, { role: 'you', text: userLine }],
          virusAwaitingNpc: true,
        })),

      virusDialogCompleteTurn: ({ replyLine, nextNodeId, corrupt }) =>
        set((s) => ({
          virusChatLog: replyLine
            ? ([...s.virusChatLog, { role: 'them' as const, text: replyLine }] as VirusChatLine[])
            : s.virusChatLog,
          virusDialogNodeId: nextNodeId,
          virusFxOn: corrupt ? true : s.virusFxOn,
          virusAwaitingNpc: false,
        })),

      submitRenameQuest: (newName) => {
        const trimmed = newName.trim()
        const sp = get().locale === 'en' ? en.storePopups : ru.storePopups
        if (!trimmed) {
          playDeny(get().soundEnabled)
          get().pushPopup({
            id: `rn-empty-${Date.now().toString(36)}`,
            title: sp.renameWizardTitle,
            message: sp.renameEmptyBody,
          })
          return
        }
        if (get().getFlag('rename_quest_done')) {
          get().pushPopup({
            id: `rn-dup-${Date.now().toString(36)}`,
            title: sp.renameWizardTitle,
            message: sp.renameAlreadyDoneBody,
          })
          return
        }
        get().setFlag('rename_quest_done', true)
        playSoftSuccess(get().soundEnabled)
        set((s) => ({
          files: withRenamedFile(s.files, trimmed),
          renamedTo: trimmed,
        }))
        get().unlockFile('rename_quest_prize')
        get().pushPopup({
          id: `rn-ok-${Date.now().toString(36)}`,
          title: sp.renameDoneTitle,
          message: sp.renameDoneBody.replace('{{name}}', trimmed),
        })
        get().triggerGlitch('flicker')
      },

      setRuntimePaused: (v) => set({ runtimePaused: v }),

      moveSticker: (id, xPct, yPct) =>
        set((s) => ({
          stickers: s.stickers.map((st) => (st.id === id ? { ...st, xPct, yPct } : st)),
        })),

      setStickers: (stickers) => set({ stickers }),

      removeSticker: (id) =>
        set((s) => {
          const removed = s.stickers.find((st) => st.id === id)
          const blueRemoved = Boolean(removed?.editable || removed?.variant === 'blue')
          return {
            stickers: s.stickers.filter((st) => st.id !== id),
            ...(blueRemoved ? { blueStickerContent: '' } : {}),
          }
        }),

      setStartMenuOpen: (v) => set({ startMenuOpen: v }),
      setResetProgressConfirmOpen: (v) => set({ resetProgressConfirmOpen: v }),

      hardResetGameSession: () => {
        const savedLocale = get().locale
        clearAllGlitchTimers()
        set({
          files: INITIAL_FILES.map((f) => ({ ...f })),
          renamedTo: '',
          openWindows: [],
          cursorState: {
            glitch: false,
            lag: 0,
            ghost: false,
            offset: { x: 0, y: 0 },
          },
          systemState: { phase: 0, unlockedFiles: [] },
          flags: {},
          pendingUnlocks: [],
          activeGlitches: {},
          iconDriftPhase: 0,
          soundEnabled: true,
          nextZ: WINDOW_Z_BASE,
          popups: [],
          notificationCenterOpen: false,
          notificationHistory: [],
          notificationUnread: 0,
          runtimePaused: false,
          stickers: cloneDefaultStickers(),
          startMenuOpen: false,
          resetProgressConfirmOpen: false,
          themeId: 'xp',
          cursedUi: false,
          notepadContent: '',
          blueStickerContent: '',
          paintHasStrokes: false,
          locale: savedLocale,
          officeWordContent: savedLocale === 'en' ? 'New text document\n\n' : 'Новый текстовый документ\n\n',
          officeSpreadsheetCells: [],
          questLogExpanded: questLogOpenByDefault(),
          hintStep: 'openProtocol',
          hintMs: 0,
          virusFxOn: false,
          virusDialogNodeId: 'start',
          virusChatLog: [],
          virusAwaitingNpc: false,
        })
      },

      scheduleDelayedUnlock: (key, delayMs) =>
        set((s) => {
          if (s.systemState.unlockedFiles.includes(key)) return s
          if (s.pendingUnlocks.some((p) => p.key === key)) return s
          const ms = Math.max(0, Math.floor(delayMs))
          return {
            pendingUnlocks: [...s.pendingUnlocks, { key, at: Date.now() + ms }],
          }
        }),

      tickPendingUnlocks: () => {
        const s = get()
        if (!s.pendingUnlocks.length) return
        const { nextPending, nextUnlocked, changed, hasDelayedDue } = tickPendingUnlocksState(
          s.pendingUnlocks,
          s.systemState.unlockedFiles,
          Date.now(),
        )
        if (!changed) return
        set((state) => ({
          pendingUnlocks: nextPending,
          systemState: { ...state.systemState, unlockedFiles: nextUnlocked },
        }))
        get().announceNewFiles(s.systemState.unlockedFiles)
        if (hasDelayedDue) get().triggerGlitch('flicker')
      },

      announceNewFiles: (before) => {
        const { files, locale, systemState } = get()
        const names = files
          .filter(
            (f) =>
              f.gate &&
              // О терминале объявляет `tryAdvanceQuest`
              f.id !== 'terminal_app' &&
              isFileVisibleOnDesktopPure(f, systemState.unlockedFiles) &&
              !isFileVisibleOnDesktopPure(f, [...before]),
          )
          .map((f) => displayFileName(f, locale))
        if (!names.length) return
        const sp = locale === 'en' ? en.storePopups : ru.storePopups
        get().pushPopup({
          id: `files-${Date.now().toString(36)}`,
          title: sp.newFilesTitle,
          message: sp.newFilesBody.replace('{{names}}', names.join(', ')),
        })
      },

      markClue: (flag) => {
        const before = get().flags
        if (!before[flag]) get().setFlag(flag, true)
        if (get().getFlag('vault_synced')) return
        const next = withSigilFlags(get().flags)
        const sp = get().locale === 'en' ? en.storePopups : ru.storePopups
        const found = (['quest_hint_hex', 'quest_hint_digit', 'quest_hint_koi'] as const).filter(
          (k) => next[k] !== Boolean(before[k]),
        )
        if (found.length) set({ flags: next })
        for (const k of found) {
          if (!next[k]) continue
          const n = k === 'quest_hint_hex' ? 1 : k === 'quest_hint_digit' ? 2 : 3
          get().pushPopup({
            id: `${k}-${Date.now().toString(36)}`,
            title: sp.sigilTitle,
            message: sp.sigilBody.replace('{{n}}', String(n)),
          })
        }
        get().tryAdvanceQuest()
      },

      finishClosing: (choice) => {
        set((s) => ({
          flags: {
            ...s.flags,
            closing_pending: false,
            closing_seen: true,
            ending_left: choice === 'leave',
            ending_stayed: choice === 'stay',
          },
          openWindows: choice === 'leave' ? [] : s.openWindows,
        }))
        const c = get().locale === 'en' ? en.closing : ru.closing
        get().pushPopup({
          id: `closing-${Date.now().toString(36)}`,
          title: c.title,
          message: choice === 'leave' ? c.left : c.stayed,
        })
      },

      tickHint: (dtMs) =>
        set((s) => {
          const step = getQuestStep(s.flags, s.systemState.unlockedFiles)
          return step === s.hintStep ? { hintMs: s.hintMs + dtMs } : { hintStep: step, hintMs: 0 }
        }),

      tryAdvanceQuest: () => {
        const s = get()
        if (s.systemState.unlockedFiles.includes('terminal')) return
        const ok =
          Boolean(s.flags.protocol_read) &&
          Boolean(s.flags.quest_hint_hex) &&
          Boolean(s.flags.quest_hint_digit) &&
          Boolean(s.flags.quest_hint_koi)
        if (!ok) return
        get().unlockFile('terminal')
        playSoftSuccess(get().soundEnabled)
        const sp = get().locale === 'en' ? en.storePopups : ru.storePopups
        get().pushPopup({
          id: `quest-terminal-${Date.now().toString(36)}`,
          title: sp.terminalUnlockedTitle,
          message: sp.terminalUnlockedBody,
        })
      },

      completeSyncCode: (raw) => {
        const normalized = normalizeSyncCode(raw)
        if (!isCorrectSyncCode(normalized)) return false
        if (get().getFlag('vault_synced')) return true
        playSuccessChime(get().soundEnabled)
        get().unlockFile('vault')
        get().unlockFile('epilogue')
        // Дальше глитчей нет: гасим текущие, новые не запустит `triggerGlitch`
        clearAllGlitchTimers()
        set((s) => ({
          flags: { ...s.flags, vault_synced: true, closing_pending: true },
          activeGlitches: {},
          cursorState: CURSOR_AT_REST,
          virusFxOn: false,
        }))
        if (get().systemState.phase < 5) {
          get().advancePhase()
        }
        const sp2 = get().locale === 'en' ? en.storePopups : ru.storePopups
        get().pushPopup({
          id: `vault-${Date.now().toString(36)}`,
          title: sp2.vaultSyncTitle,
          message: sp2.vaultSyncBody,
        })
        return true
      },

      restoreFromBin: (unlockKey) => {
        playSoftSuccess(get().soundEnabled)
        get().unlockFile(unlockKey)
        const sp = get().locale === 'en' ? en.storePopups : ru.storePopups
        get().pushPopup({
          id: `bin-${Date.now().toString(36)}`,
          title: sp.recycleRestoredTitle,
          message: sp.recycleRestoredBody,
        })
        get().triggerGlitch('flicker')
      },

      completeLightsPuzzle: () => {
        if (get().getFlag('lights_solved')) return
        get().setFlag('lights_solved', true)
        playSuccessChime(get().soundEnabled)
        get().unlockFile('lights_reward')
        const sp = get().locale === 'en' ? en.storePopups : ru.storePopups
        get().pushPopup({
          id: `lights-${Date.now().toString(36)}`,
          title: sp.lightsDoneTitle,
          message: sp.lightsDoneBody,
        })
        get().triggerGlitch('ghost_cursor')
        // Плёнка в открытом окне проявляется на глазах — это тоже прочтение
        const watching = get().openWindows.some((w) => w.fileId === 'waveform' && !w.minimized)
        get().markClue(watching ? 'waveform_read' : 'lights_solved')
      },

      openFile: (id) => {
        const file = get().files.find((f) => f.id === id)
        if (!file) return
        get().setStartMenuOpen(false)
        const unlockedBefore = get().systemState.unlockedFiles
        handleFileOpen(file, {
          unlockFile: get().unlockFile,
          advancePhase: get().advancePhase,
          triggerGlitch: get().triggerGlitch,
          setFlag: get().setFlag,
          getFlag: get().getFlag,
          markClue: get().markClue,
          systemState: get().systemState,
          scheduleDelayedUnlock: get().scheduleDelayedUnlock,
        })
        get().announceNewFiles(unlockedBefore)
        get().tryAdvanceQuest()
        const minimized = get().openWindows.find((w) => w.fileId === id && w.minimized)
        if (minimized) {
          get().restoreWindow(minimized.id)
          get().focusWindow(minimized.id)
          return
        }
        const existing = get().openWindows.find((w) => w.fileId === id && !w.minimized)
        if (existing) {
          get().focusWindow(existing.id)
          return
        }
        const win = spawnWindowForFile(file, get().nextZ)
        set((s) => ({
          openWindows: [...s.openWindows, win],
          nextZ: s.nextZ + 1,
        }))
        playWindowOpen(get().soundEnabled)
      },

      closeWindow: (windowId) => {
        playWindowClose(get().soundEnabled)
        set((s) => ({
          openWindows: s.openWindows.filter((w) => w.id !== windowId),
        }))
      },

      minimizeWindow: (windowId) => {
        playWindowMinimize(get().soundEnabled)
        set((s) => ({
          openWindows: s.openWindows.map((w) =>
            w.id === windowId ? { ...w, minimized: true } : w,
          ),
        }))
      },

      restoreWindow: (windowId) => {
        playWindowRestore(get().soundEnabled)
        set((s) => ({
          openWindows: s.openWindows.map((w) =>
            w.id === windowId ? { ...w, minimized: false } : w,
          ),
        }))
      },

      focusWindow: (windowId) =>
        set((s) => ({
          openWindows: s.openWindows.map((w) =>
            w.id === windowId ? { ...w, zIndex: s.nextZ } : w,
          ),
          nextZ: s.nextZ + 1,
        })),

      moveWindow: (windowId, x, y) =>
        set((s) => {
          const vw = typeof window !== 'undefined' ? window.innerWidth : 800
          const vh = typeof window !== 'undefined' ? window.innerHeight : 600
          return {
            openWindows: s.openWindows.map((w) => {
              if (w.id !== windowId) return w
              const maxX = Math.max(8, vw - w.width - 8)
              const maxY = Math.max(40, vh - w.height - 56)
              return {
                ...w,
                x: Math.min(Math.max(8, x), maxX),
                y: Math.min(Math.max(32, y), maxY),
              }
            }),
          }
        }),

      unlockFile: (key) =>
        set((s) => {
          if (s.systemState.unlockedFiles.includes(key)) return s
          return {
            systemState: {
              ...s.systemState,
              unlockedFiles: [...s.systemState.unlockedFiles, key],
            },
          }
        }),

      triggerGlitch: (type) => {
        if (isCalm(get())) return
        if (type === 'fake_popup') {
          const pop = randomPopup(get().locale)
          set((s) => ({
            notificationHistory: [...s.notificationHistory, pop].slice(-30),
            notificationUnread: s.notificationUnread + 1,
          }))
        }
        set((s) => ({
          activeGlitches: { ...s.activeGlitches, [type]: true },
        }))
        queueMicrotask(() => {
          if (type === 'flicker' || type === 'text_corruption' || type === 'cursor_lag') {
            playGlitchBlip(get().soundEnabled)
          }
        })
        if (type === 'cursor_lag') {
          set({
            cursorState: {
              ...get().cursorState,
              glitch: true,
              lag: 0.82,
              offset: { x: (Math.random() - 0.5) * 10, y: (Math.random() - 0.5) * 10 },
            },
          })
        }
        if (type === 'ghost_cursor') {
          set({
            cursorState: {
              ...get().cursorState,
              ghost: true,
            },
          })
        }
        const ms = glitchDurationMs(type)
        if (type !== 'fake_popup' && ms > 0) {
          scheduleGlitchOff(type, ms)
        } else if (type === 'fake_popup') {
          scheduleGlitchOff('fake_popup', 120)
        }
      },

      advancePhase: () =>
        set((s) => ({
          systemState: {
            ...s.systemState,
            phase: Math.min(5, s.systemState.phase + 1),
          },
        })),

      setFlag: (key, value) =>
        set((s) => ({
          flags: { ...s.flags, [key]: value },
        })),

      getFlag: (key) => Boolean(get().flags[key]),

      setIconDriftPhase: (v) => set({ iconDriftPhase: v }),

      setSoundEnabled: (v) => set({ soundEnabled: v }),

      dismissPopup: (id) =>
        set((s) => ({
          popups: s.popups.filter((p) => p.id !== id),
        })),

      pushPopup: (p) =>
        set((s) => ({
          popups: [...s.popups.filter((x) => x.id !== p.id && x.message !== p.message), p].slice(-MAX_TOASTS),
          notificationHistory: [...s.notificationHistory, p].slice(-30),
          notificationUnread: s.notificationUnread + 1,
        })),

      setNotificationCenterOpen: (v) =>
        set((s) => ({
          notificationCenterOpen: v,
          notificationUnread: v ? 0 : s.notificationUnread,
        })),
      toggleNotificationCenter: () =>
        set((s) => ({
          notificationCenterOpen: !s.notificationCenterOpen,
          notificationUnread: s.notificationCenterOpen ? s.notificationUnread : 0,
        })),
      clearNotificationHistory: () =>
        set(() => ({
          notificationHistory: [],
          notificationUnread: 0,
        })),

      setCursorVisual: (partial) =>
        set((s) => ({
          cursorState: { ...s.cursorState, ...partial },
        })),
    }),
    {
      name: 'broken-desktop-save-v1',
      merge: (persistedState, currentState) => {
        const p =
          persistedState && typeof persistedState === 'object'
            ? { ...(persistedState as Record<string, unknown>) }
            : {}
        delete p.paintDataUrl
        // Без ручного выбора язык задаётся браузером, а не прошлым сохранением.
        if (p.localeUserOverride !== true) {
          delete p.locale
        }
        const merged = { ...currentState, ...p } as GameStore
        const flags = migrateQuestFlags(merged.flags)
        // До компактного стола стикеры на телефоне лежали поверх ярлыков: раскладываем их заново один раз
        const oldPhoneSave = p.stickers && !p.hintStep && isCompactDesktop(window.innerWidth)
        if (flags.protocol_read || flags.vault_synced) {
          flags.welcome_modal_seen = true
        }
        return {
          ...merged,
          flags,
          files: merged.renamedTo ? withRenamedFile(merged.files, merged.renamedTo) : merged.files,
          stickers: oldPhoneSave ? merged.stickers.map((s) => ({ ...s, unplaced: true })) : merged.stickers,
          virusFxOn: merged.virusFxOn && !flags.vault_synced,
          questLogExpanded: merged.questLogExpanded && questLogOpenByDefault(),
        } as GameStore
      },
      partialize: (s) => ({
        systemState: s.systemState,
        flags: s.flags,
        soundEnabled: s.soundEnabled,
        pendingUnlocks: s.pendingUnlocks,
        stickers: s.stickers,
        themeId: s.themeId,
        cursedUi: s.cursedUi,
        notepadContent: s.notepadContent,
        blueStickerContent: s.blueStickerContent,
        localeUserOverride: s.localeUserOverride,
        ...(s.localeUserOverride ? { locale: s.locale } : {}),
        officeWordContent: s.officeWordContent,
        officeSpreadsheetCells: s.officeSpreadsheetCells,
        questLogExpanded: s.questLogExpanded,
        hintStep: s.hintStep,
        hintMs: s.hintMs,
        renamedTo: s.renamedTo,
        virusFxOn: s.virusFxOn,
        virusDialogNodeId: s.virusDialogNodeId,
        virusChatLog: s.virusChatLog,
        virusAwaitingNpc: s.virusAwaitingNpc,
      }),
    },
  ),
)

export const isFileAccessible = isFileAccessiblePure
export const isFileVisibleOnDesktop = isFileVisibleOnDesktopPure
