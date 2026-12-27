import { memo, useCallback, useEffect, useRef } from 'react'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

export const VirusMessengerPanel = memo(function VirusMessengerPanel() {
  const { dict } = useI18n()
  const log = useGameStore((s) => s.virusChatLog)
  const nodeId = useGameStore((s) => s.virusDialogNodeId)
  const awaitingNpc = useGameStore((s) => s.virusAwaitingNpc ?? false)
  const init = useGameStore((s) => s.virusInitIfEmpty)
  const beginTurn = useGameStore((s) => s.virusDialogBeginTurn)
  const completeTurn = useGameStore((s) => s.virusDialogCompleteTurn)
  const triggerGlitch = useGameStore((s) => s.triggerGlitch)

  const nodes = dict.virus.dialogNodes
  const npcTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dialogBusyRef = useRef(false)

  useEffect(() => {
    return () => {
      if (npcTimerRef.current) clearTimeout(npcTimerRef.current)
      dialogBusyRef.current = false
    }
  }, [])

  useEffect(() => {
    init(dict.virus.dialogNodes.start.text)
  }, [dict.virus.dialogNodes.start.text, init])

  const node = nodes[nodeId as keyof typeof nodes] ?? nodes.start
  const choices = awaitingNpc ? [] : (node.choices ?? [])

  const onPick = useCallback(
    (c: { label: string; next: string; corrupt?: boolean; reply?: string }) => {
      if (awaitingNpc || dialogBusyRef.current) return
      dialogBusyRef.current = true
      const nextBlock = nodes[c.next as keyof typeof nodes]
      const replyLine = c.reply ?? nextBlock?.text ?? ''
      beginTurn(c.label)
      if (c.corrupt) triggerGlitch('flicker')
      if (npcTimerRef.current) clearTimeout(npcTimerRef.current)
      const delayMs = 520 + Math.random() * 780
      npcTimerRef.current = window.setTimeout(() => {
        npcTimerRef.current = null
        try {
          completeTurn({
            replyLine,
            nextNodeId: c.next,
            corrupt: c.corrupt,
          })
        } finally {
          dialogBusyRef.current = false
        }
      }, delayMs)
    },
    [awaitingNpc, beginTurn, completeTurn, nodes, triggerGlitch],
  )

  return (
    <div className="flex h-full min-h-0 flex-col bg-gradient-to-b from-[#1a0a2e] via-[#16213e] to-[#0f0f12] text-[12px] text-violet-50">
      <div className="flex items-center justify-between border-b border-white/10 px-2 py-1">
        <div>
          <div className="text-[11px] font-bold tracking-wide">{dict.virus.chatTitle}</div>
          <div className="text-[9px] text-violet-300/80">{dict.virus.chatSubtitle}</div>
        </div>
        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-emerald-200/90">
          {dict.virus.chatBadge}
        </span>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-auto p-2">
        {log.map((ln, i) => (
          <div
            key={`${i}-${ln.text.slice(0, 24)}`}
            className={`max-w-[94%] rounded-md px-2.5 py-1.5 leading-snug shadow-sm ${
              ln.role === 'them'
                ? 'mr-auto border border-violet-500/35 bg-violet-950/80 text-violet-50'
                : 'ml-auto border border-sky-500/30 bg-sky-950/75 text-sky-100'
            }`}
          >
            {ln.text}
          </div>
        ))}
        {awaitingNpc ? (
          <div className="mr-auto max-w-[94%] rounded-md border border-dashed border-violet-400/40 bg-violet-950/40 px-2.5 py-1.5 italic text-violet-300/90">
            {dict.virus.typingLabel}
          </div>
        ) : null}
      </div>
      <div className="border-t border-white/10 p-2">
        {awaitingNpc ? null : choices.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            <div className="text-[10px] uppercase tracking-wide text-violet-300/70">{dict.virus.replyLabel}</div>
            {choices.map((c) => (
              <button
                key={`${c.next}-${c.label}`}
                type="button"
                className="rounded-md border border-violet-400/40 bg-violet-600/25 px-2 py-1.5 text-left text-[11px] font-medium text-white hover:bg-violet-500/35"
                onClick={() => onPick(c)}
              >
                {c.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-center text-[11px] text-violet-200/75">{dict.virus.chatEnded}</p>
        )}
      </div>
    </div>
  )
})
