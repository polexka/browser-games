import { memo, useCallback } from 'react'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

export const NotepadPanel = memo(function NotepadPanel() {
  const { dict } = useI18n()
  const np = dict.notepad
  const text = useGameStore((s) => s.notepadContent)
  const setText = useGameStore((s) => s.setNotepadContent)

  const onChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setText(e.target.value)
    },
    [setText],
  )

  return (
    <div className="flex h-full flex-col gap-2 p-2">
      <textarea
        value={text}
        onChange={onChange}
        spellCheck={false}
        className="min-h-0 w-full flex-1 resize-none rounded border border-slate-300 bg-white p-2 font-[Consolas,'Courier New',monospace] text-[12px] leading-relaxed text-slate-900 shadow-inner outline-none focus-visible:ring-2 focus-visible:ring-[#0a246a]/40"
        placeholder={np.placeholder}
      />
      <div className="text-[10px] text-slate-500">{np.footer}</div>
    </div>
  )
})
