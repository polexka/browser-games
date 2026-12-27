import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/useI18n'
import { useGameStore } from '../store/useGameStore'

type BuddyId = 'boss' | 'void' | 'stranger'

type PagerChoice = { label: string; next: string }

type BuddyChat = { lines: string[]; node: string }

const emptyBuddyChat = (): BuddyChat => ({ lines: [], node: 'start' })

export const PagerPanel = memo(function PagerPanel() {
  const { dict } = useI18n()
  const protocolRead = useGameStore((s) => Boolean(s.flags.protocol_read))
  const [active, setActive] = useState<BuddyId>('boss')
  const [chats, setChats] = useState<Record<BuddyId, BuddyChat>>({
    boss: emptyBuddyChat(),
    void: emptyBuddyChat(),
    stranger: emptyBuddyChat(),
  })
  const [typingBuddy, setTypingBuddy] = useState<BuddyId | null>(null)
  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const choiceBusyRef = useRef(false)

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current)
      choiceBusyRef.current = false
    }
  }, [])

  const buddies: { id: BuddyId; nick: string; status: string; locked?: boolean }[] = [
    { id: 'boss', nick: dict.pager.buddyBoss, status: dict.pager.statusAway },
    { id: 'void', nick: dict.pager.buddyVoid, status: dict.pager.statusOnline },
    {
      id: 'stranger',
      nick: dict.pager.buddyStranger,
      status: protocolRead ? dict.pager.statusWeird : dict.pager.statusOffline,
      locked: !protocolRead,
    },
  ]

  const cur = buddies.find((b) => b.id === active)!

  useLayoutEffect(() => {
    if (cur.locked) return
    setChats((prev) => {
      const ch = prev[active]
      if (ch.lines.length > 0) return prev
      const opener = dict.pager.dialogByBuddy[active].nodes.start.text
      return { ...prev, [active]: { lines: [`them:${opener}`], node: 'start' } }
    })
  }, [active, cur.locked, dict.pager.dialogByBuddy])

  const graph = dict.pager.dialogByBuddy[active].nodes
  const nodeId = chats[active].node
  const lines = chats[active].lines
  const currentNode = graph[nodeId as keyof typeof graph] ?? graph.start
  const choices: PagerChoice[] =
    lines.length === 0 || typingBuddy === active ? [] : (currentNode.choices ?? [])
  const showTyping = typingBuddy === active && lines.length > 0

  const restartBuddy = useCallback(
    (buddy: BuddyId) => {
      if (replyTimerRef.current) {
        clearTimeout(replyTimerRef.current)
        replyTimerRef.current = null
      }
      setTypingBuddy(null)
      choiceBusyRef.current = false
      const opener = dict.pager.dialogByBuddy[buddy].nodes.start.text
      setChats((prev) => ({
        ...prev,
        [buddy]: { lines: [`them:${opener}`], node: 'start' },
      }))
    },
    [dict.pager.dialogByBuddy],
  )

  const onChoose = useCallback(
    (buddy: BuddyId, choice: PagerChoice) => {
      if (typingBuddy !== null || choiceBusyRef.current || lines.length === 0) return
      const nodes = dict.pager.dialogByBuddy[buddy].nodes
      const nextBlock = nodes[choice.next as keyof typeof nodes]
      if (!nextBlock) return

      choiceBusyRef.current = true
      setChats((prev) => ({
        ...prev,
        [buddy]: {
          ...prev[buddy],
          lines: [...prev[buddy].lines, `you:${choice.label}`],
        },
      }))
      setTypingBuddy(buddy)
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current)
      const delayMs = 480 + Math.random() * 720
      replyTimerRef.current = window.setTimeout(() => {
        replyTimerRef.current = null
        const reply = nextBlock.text
        setChats((prev) => {
          const nextLines =
            reply.trim().length > 0
              ? [...prev[buddy].lines, `them:${reply}`]
              : prev[buddy].lines
          return {
            ...prev,
            [buddy]: {
              lines: nextLines,
              node: choice.next,
            },
          }
        })
        setTypingBuddy(null)
        choiceBusyRef.current = false
      }, delayMs)
    },
    [dict.pager.dialogByBuddy, typingBuddy, lines.length],
  )

  const conversationEnded = !showTyping && lines.length > 0 && choices.length === 0

  return (
    <div className="flex h-full min-h-0 bg-gradient-to-b from-[#d4e4fc] to-[#b8cff7] text-[11px] text-slate-900">
      <div className="w-[38%] shrink-0 border-r border-[#6b9bd2] bg-[#c3d9f7]">
        <div className="border-b border-[#6b9bd2] bg-[#a8c4f0] px-2 py-1 font-bold text-[#0a246a]">{dict.pager.title}</div>
        <ul className="max-h-full overflow-auto">
          {buddies.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                disabled={b.locked}
                onClick={() => setActive(b.id)}
                className={`flex w-full flex-col items-start gap-0.5 border-b border-white/20 px-2 py-1.5 text-left hover:bg-white/30 disabled:cursor-not-allowed disabled:opacity-45 ${
                  active === b.id ? 'bg-white/50' : ''
                }`}
              >
                <span className="font-semibold text-[#0a246a]">{b.nick}</span>
                <span className="text-[9px] text-slate-600">{b.status}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex min-w-0 flex-1 flex-col bg-white/90">
        <div className="border-b border-slate-200 px-2 py-1 font-bold text-[#0a246a]">
          {dict.pager.chatWith} {cur.nick}
        </div>
        <div className="min-h-0 flex-1 space-y-1 overflow-auto p-2">
          {lines.length === 0 && !showTyping ? (
            <p className="text-slate-500">{dict.pager.emptyChat}</p>
          ) : (
            <>
              {lines.map((ln, i) => {
                const [role, ...rest] = ln.split(':')
                const text = rest.join(':')
                const mine = role === 'you'
                return (
                  <div
                    key={`${i}-${ln.slice(0, 24)}`}
                    className={`max-w-[92%] rounded px-2 py-1 leading-snug ${
                      mine ? 'ml-auto bg-sky-200/90 text-sky-950' : 'mr-auto bg-slate-200/90 text-slate-900'
                    }`}
                  >
                    {text}
                  </div>
                )
              })}
              {showTyping ? (
                <div className="mr-auto max-w-[92%] rounded border border-dashed border-slate-300 bg-slate-100/90 px-2 py-1 italic text-slate-500">
                  {dict.pager.typing}
                </div>
              ) : null}
            </>
          )}
        </div>
        {cur.locked ? (
          <div className="border-t border-slate-200 p-2 text-center text-slate-500">{dict.pager.strangerLocked}</div>
        ) : (
          <div className="flex flex-col gap-1.5 border-t border-slate-200 p-2">
            {choices.length > 0 ? (
              <>
                <div className="text-[9px] font-semibold uppercase tracking-wide text-slate-500">{dict.pager.replyLabel}</div>
                <div className="flex flex-col gap-1">
                  {choices.map((c) => (
                    <button
                      key={`${c.next}-${c.label}`}
                      type="button"
                      className="rounded border border-slate-300 bg-slate-50 px-2 py-1.5 text-left text-[11px] leading-snug hover:bg-white"
                      onClick={() => onChoose(active, c)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
            {conversationEnded ? (
              <button
                type="button"
                className="mt-1 rounded border border-[#6b9bd2] bg-[#d4e4fc] px-2 py-1 text-[11px] font-medium text-[#0a246a] hover:bg-[#c3d9f7]"
                onClick={() => restartBuddy(active)}
              >
                {dict.pager.restartLabel}
              </button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
})
