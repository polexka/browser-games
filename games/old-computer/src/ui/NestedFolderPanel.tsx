import { memo, useCallback, useMemo, useState } from 'react'
import type { FileEntity, NestedFolderNode } from '../entities/FileEntity'
import { displayFileName, localizedNestedNode } from '../i18n/desktopLocale'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

type Props = {
  file: FileEntity
}

export const NestedFolderPanel = memo(function NestedFolderPanel({ file }: Props) {
  const { dict } = useI18n()
  const nf = dict.nestedFolder
  const locale = useGameStore((s) => s.locale)
  const tree = file.folderTree ?? []
  const [path, setPath] = useState<NestedFolderNode[]>([])
  const [preview, setPreview] = useState<NestedFolderNode | null>(null)

  const currentList: NestedFolderNode[] =
    path.length === 0 ? tree : (path[path.length - 1].children ?? [])

  const goUp = useCallback(() => {
    setPath((p) => p.slice(0, -1))
    setPreview(null)
  }, [])

  const openNode = useCallback((node: NestedFolderNode) => {
    if (node.type === 'dir') {
      setPath((p) => [...p, node])
      setPreview(null)
      return
    }
    setPreview(node)
    if (node.id === 'deep-prize') useGameStore.getState().setFlag('deep_prize_seen', true)
  }, [])

  const breadcrumb = useMemo(() => {
    if (path.length === 0) return displayFileName(file, locale)
    return path.map((p) => localizedNestedNode(p, locale).label).join(' / ')
  }, [file, locale, path])

  const previewLoc = preview ? localizedNestedNode(preview, locale) : null

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 p-2 text-[12px] text-slate-800">
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden rounded border border-slate-300/80 bg-white/75 p-2 shadow-inner">
        <div className="flex shrink-0 items-center gap-2 border-b border-slate-200/90 pb-2">
          {path.length > 0 ? (
            <button
              type="button"
              className="rounded border border-[#0a246a]/35 bg-gradient-to-b from-white to-slate-100 px-2 py-0.5 text-[11px]"
              onClick={goUp}
            >
              {nf.back}
            </button>
          ) : null}
          <span className="truncate text-[11px] font-bold text-slate-600">{breadcrumb}</span>
        </div>
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1">
          {currentList.map((node) => {
            const { label } = localizedNestedNode(node, locale)
            return (
              <li key={node.id}>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded px-2 py-1 text-left hover:bg-[#316ac5]/15"
                  onClick={() => openNode(node)}
                >
                  <span className="w-5 text-center">
                    {node.type === 'dir' ? '📁' : node.type === 'photo' ? '🖼' : '📄'}
                  </span>
                  <span className="truncate">{label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {preview && previewLoc ? (
        <div className="shrink-0 rounded border border-amber-200/80 bg-amber-50/90 p-2 text-[11px] shadow-inner">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="truncate font-bold text-amber-950">{previewLoc.label}</span>
            <button
              type="button"
              className="rounded border border-amber-300 bg-white px-2 py-0.5 text-[10px]"
              onClick={() => setPreview(null)}
            >
              {nf.close}
            </button>
          </div>
          {preview.type === 'photo' ? (
            <div className="relative mb-2 h-36 w-full overflow-hidden rounded border border-black/10 bg-gradient-to-br from-sky-100 via-indigo-100 to-slate-200">
              {preview.imageSrc ? (
                <img
                  src={preview.imageSrc}
                  alt=""
                  className="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div
                  className="absolute inset-0 opacity-50"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(45deg, transparent, transparent 6px, rgba(0,0,0,0.04) 6px, rgba(0,0,0,0.04) 12px)',
                  }}
                />
              )}
              <div className="absolute bottom-1 left-1 rounded bg-black/40 px-1.5 py-0.5 text-[9px] text-white/90">
                {preview.imageSrc ? nf.jpegMood : nf.noCamera}
              </div>
            </div>
          ) : null}
          <pre className="max-h-24 overflow-auto whitespace-pre-wrap leading-snug text-slate-800">
            {previewLoc.content ?? nf.emptyFile}
          </pre>
        </div>
      ) : null}
    </div>
  )
})
