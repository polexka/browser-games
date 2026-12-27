import { memo, useCallback } from 'react'
import type { FileEntity } from '../entities/FileEntity'
import { displayFileName, localizedFileContent } from '../i18n/desktopLocale'
import { playUiClick } from '../features/audio/audioEngine'
import { useI18n } from '../i18n/useI18n'
import { isFileAccessible } from '../game/desktopVisibility'
import { useGameStore } from '../store/useGameStore'
import { NestedFolderPanel } from './NestedFolderPanel'

type Props = {
  file: FileEntity
}

export const FolderPanel = memo(function FolderPanel({ file }: Props) {
  const { dict } = useI18n()
  const fp = dict.folderPanel
  const locale = useGameStore((s) => s.locale)
  const restoreFromBin = useGameStore((s) => s.restoreFromBin)
  const unlocked = useGameStore((s) => s.systemState.unlockedFiles)
  const files = useGameStore((s) => s.files)
  const openFile = useGameStore((s) => s.openFile)
  const soundEnabled = useGameStore((s) => s.soundEnabled)

  const onRestore = useCallback(
    (key: string) => {
      if (unlocked.includes(key)) {
        useGameStore.getState().pushPopup({
          id: `bin-dup-${Date.now().toString(36)}`,
          title: fp.dupTitle,
          message: fp.dupMsg,
        })
        return
      }
      restoreFromBin(key)
    },
    [fp.dupMsg, fp.dupTitle, restoreFromBin, unlocked],
  )

  const items = file.folderItems ?? []
  const shortcuts = file.folderShortcuts ?? []
  const intro = localizedFileContent(file, locale)

  if (file.folderTree && file.folderTree.length > 0) {
    return <NestedFolderPanel file={file} />
  }

  if (shortcuts.length > 0) {
    return (
      <div className="flex h-full flex-col gap-2 p-3 text-[12px] text-slate-800">
        <p className="leading-snug text-slate-700">{intro}</p>
        <div className="rounded border border-slate-300/80 bg-white/70 p-2 shadow-inner">
          <div className="mb-2 text-[11px] font-bold text-slate-600">{fp.shortcuts}</div>
          <ul className="space-y-1">
            {shortcuts.map((s) => {
              const target = files.find((x) => x.id === s.fileId)
              if (!target) return null
              const ok = isFileAccessible(target, unlocked)
              const label = displayFileName(target, locale)
              return (
                <li key={s.fileId}>
                  <button
                    type="button"
                    disabled={!ok}
                    onClick={() => {
                      playUiClick(soundEnabled)
                      openFile(s.fileId)
                    }}
                    className="w-full truncate rounded border border-transparent px-2 py-1 text-left text-[11px] hover:bg-[#316ac5]/15 disabled:cursor-not-allowed disabled:opacity-40"
                    title={!ok ? fp.lockedHint : label}
                  >
                    {label}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col gap-2 p-3 text-[12px] text-slate-800">
      <p className="leading-snug text-slate-700">{intro}</p>
      <div className="rounded border border-slate-300/80 bg-white/70 p-2 shadow-inner">
        <div className="mb-2 text-[11px] font-bold text-slate-600">{fp.items}</div>
        <ul className="space-y-1">
          {items.map((it) => {
            const restored = unlocked.includes(it.unlockKey)
            const target = files.find((x) => x.id === it.unlockKey)
            const label = target ? displayFileName(target, locale) : it.label
            return (
              <li key={it.unlockKey} className="flex items-center justify-between gap-2 rounded px-2 py-1 hover:bg-black/5">
                <span className="truncate">{label}</span>
                <button
                  type="button"
                  disabled={restored}
                  onClick={() => onRestore(it.unlockKey)}
                  className="shrink-0 rounded border border-[#0a246a]/30 bg-gradient-to-b from-white to-slate-100 px-2 py-0.5 text-[11px] text-slate-800 disabled:opacity-40"
                >
                  {restored ? fp.onDesktop : fp.restore}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
})
