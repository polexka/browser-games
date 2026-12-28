import { memo, useCallback, useRef, useState } from 'react'
import { displayFileName, type UiLocale } from '../i18n/desktopLocale'
import { playDeny, playTerminalReturn } from '../features/audio/audioEngine'
import { useI18n } from '../i18n/useI18n'
import { isCalm, useGameStore, isFileAccessible } from '../store/useGameStore'
import { tryTerminalEaster } from '../features/easter/terminalEaster'

function tpl(s: string, vars: Record<string, string>): string {
  let out = s
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll(`{{${k}}}`, v)
  }
  return out
}

export const TerminalPanel = memo(function TerminalPanel() {
  const { dict } = useI18n()
  const t = dict.terminal
  const eggs = dict.terminalEggs
  const [lines, setLines] = useState<string[]>(() => [t.boot1, t.boot2, ''])
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  const append = useCallback((text: string) => {
    setLines((prev) => [...prev, ...text.split('\n')])
    queueMicrotask(() => {
      const el = scrollRef.current
      if (el) el.scrollTop = el.scrollHeight
    })
  }, [])

  const run = useCallback(
    (raw: string) => {
      const line = raw.trim()
      if (!line) return
      const st = useGameStore.getState()
      playTerminalReturn(st.soundEnabled)
      append(`> ${line}`)
      const [cmd, ...rest] = line.split(/\s+/)
      const arg = rest.join(' ').trim()
      const lower = cmd.toLowerCase()
      const locale = st.locale as UiLocale
      const row = (label: string, ok: boolean) =>
        `${ok ? t.rowDone : t.rowTodo} ${label}`

      if (lower === 'help') {
        append(t.help)
        return
      }
      if (lower === 'clear' || lower === 'cls') {
        setLines([])
        return
      }
      if (lower === 'ls') {
        const unlocked = st.systemState.unlockedFiles
        const labels = st.files
          .filter((f) => isFileAccessible(f, unlocked))
          .map((f) => displayFileName(f, locale))
          .sort((a, b) => a.localeCompare(b, locale === 'en' ? 'en' : 'ru'))
        append(labels.length ? labels.join(', ') : t.lsEmpty)
        return
      }
      if (lower === 'open') {
        if (!arg) {
          append(t.openUsage)
          return
        }
        const id = arg.toLowerCase()
        const byId = st.files.find((f) => f.id === id)
        const hit =
          byId ??
          st.files.find((f) => displayFileName(f, locale).toLowerCase() === arg.toLowerCase())
        if (!hit) {
          append(tpl(t.fileNotFound, { id: arg }))
          return
        }
        if (!isFileAccessible(hit, st.systemState.unlockedFiles)) {
          append(t.fileLocked)
          return
        }
        st.openFile(hit.id)
        append(tpl(t.opened, { id: displayFileName(hit, locale) }))
        return
      }
      if (lower === 'status') {
        const f = st.flags
        append(
          [
            row(t.statusProtocol, Boolean(f.protocol_read)),
            row(t.statusHex, Boolean(f.quest_hint_hex)),
            row(t.statusDigit, Boolean(f.quest_hint_digit)),
            row(t.statusKoi, Boolean(f.quest_hint_koi)),
            row(t.statusVault, Boolean(f.vault_synced)),
            '',
            t.statusFooter,
          ].join('\n'),
        )
        return
      }
      if (lower === 'sync') {
        if (!arg) {
          append(t.syncUsage)
          return
        }
        const already = isCalm(st)
        const ok = st.completeSyncCode(arg)
        if (!ok) playDeny(st.soundEnabled)
        append(!ok ? t.syncFail : already ? t.syncAlready : t.syncOk)
        return
      }

      const egg = tryTerminalEaster(lower, arg, eggs, locale)
      if (egg) {
        append(egg)
        if (lower === 'matrix') st.triggerGlitch('text_corruption')
        if (lower === 'clippy' || lower === 'xyzzy') st.triggerGlitch('flicker')
        if (
          lower === 'love' ||
          lower === 'hug' ||
          lower === 'coffee' ||
          (lower === 'make' && arg.toLowerCase() === 'coffee')
        ) {
          st.triggerGlitch('flicker')
        }
        return
      }

      append(tpl(t.unknownCmd, { cmd }))
    },
    [append, eggs, t],
  )

  const onSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      const v = input
      setInput('')
      run(v)
    },
    [input, run],
  )

  return (
    <div className="flex h-full flex-col bg-[#0b1020] font-mono text-[12px] text-emerald-200/95">
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap p-3 leading-relaxed"
      >
        {lines.join('\n')}
      </div>
      <form onSubmit={onSubmit} className="flex gap-2 border-t border-white/10 p-2">
        <span className="pt-1 text-emerald-400/80">&gt;</span>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-w-0 flex-1 rounded border border-white/10 bg-black/35 px-2 py-1 text-emerald-100 outline-none focus-visible:ring-1 focus-visible:ring-emerald-400/60"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={t.inputPh}
        />
        <button
          type="submit"
          className="rounded border border-emerald-500/40 bg-emerald-600/25 px-3 py-1 text-[11px] text-emerald-50"
        >
          {t.submit}
        </button>
      </form>
    </div>
  )
})
