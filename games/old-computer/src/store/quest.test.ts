import { beforeEach, describe, expect, it } from 'vitest'
import { SAVE_STORAGE_KEY } from '../engine/saveSystem'
import { getClosingNotes } from '../game/closingNotes'
import { useGameStore } from './useGameStore'

const S = () => useGameStore.getState()
const titles = () => S().popups.map((p) => p.message)

async function load(state: Record<string, unknown>) {
  localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify({ state, version: 0 }))
  await useGameStore.persist.rehydrate()
}

function finishClues() {
  S().openFile('fragment')
  S().restoreFromBin('lost_memo')
  S().openFile('lost_memo')
  S().completeLightsPuzzle()
  S().openFile('waveform')
  S().openFile('neighbors')
  S().completeInternetRepair()
  S().markClue('directory_read')
}

beforeEach(() => {
  localStorage.clear()
  S().hardResetGameSession()
})

describe('основная линия', () => {
  it('терминал открывается только после всех источников', () => {
    S().openFile('protocol')
    S().openFile('journal')
    S().openFile('fragment')
    S().openFile('waveform')
    S().openFile('neighbors')
    expect(S().systemState.unlockedFiles).not.toContain('terminal')
    expect(S().flags.quest_hint_digit).toBeFalsy()
    finishClues()
    expect(S().systemState.unlockedFiles).toContain('terminal')
  })

  it('источники можно находить до протокола', () => {
    finishClues()
    expect(S().systemState.unlockedFiles).not.toContain('terminal')
    S().openFile('protocol')
    expect(S().systemState.unlockedFiles).toContain('terminal')
  })

  it('код гасит глитчи навсегда и открывает финал', () => {
    S().triggerGlitch('cursor_lag')
    expect(S().completeSyncCode('0x7f-5-koi')).toBe(true)
    expect(S().flags).toMatchObject({ vault_synced: true, closing_pending: true })
    S().triggerGlitch('flicker')
    S().triggerGlitch('fake_popup')
    expect(S().activeGlitches).toEqual({})
    expect(S().cursorState.lag).toBe(0)
    S().finishClosing('leave')
    expect(S().openWindows).toEqual([])
    expect(S().flags).toMatchObject({ closing_pending: false, closing_seen: true, ending_left: true })
  })
})

describe('уведомления', () => {
  it('настоящие события всплывают, глитч-попап остаётся в трее', () => {
    S().triggerGlitch('fake_popup')
    expect(S().popups).toEqual([])
    expect(S().notificationHistory).toHaveLength(1)
    S().restoreFromBin('lost_memo')
    expect(S().popups).toHaveLength(1)
    S().dismissPopup(S().popups[0].id)
    expect(S().popups).toEqual([])
  })

  it('видно не больше двух, повторы не копятся', () => {
    for (let i = 0; i < 5; i++) S().pushPopup({ id: `x${i}`, title: 't', message: `m${i}` })
    S().pushPopup({ id: 'again', title: 't', message: 'm4' })
    expect(titles()).toEqual(['m3', 'm4'])
  })
})

describe('старые сохранения', () => {
  const allHints = { protocol_read: true, quest_hint_hex: true, quest_hint_digit: true, quest_hint_koi: true }

  it('стадия «терминал уже открыт»: терминал остаётся, игру можно закончить', async () => {
    await load({
      systemState: { phase: 2, unlockedFiles: ['protocol_open', 'fragment', 'terminal'] },
      flags: { ...allHints, terminal_opened_once: true },
    })
    expect(S().systemState.unlockedFiles).toContain('terminal')
    expect(S().flags.quest_hint_hex).toBe(false)
    finishClues()
    expect(S().flags).toMatchObject({ quest_hint_hex: true, quest_hint_digit: true, quest_hint_koi: true })
    expect(S().completeSyncCode('7F5KOI')).toBe(true)
  })

  it('пройденная игра: стол спокоен, сцена финала ждёт открытия финала', async () => {
    await load({
      systemState: { phase: 5, unlockedFiles: ['vault', 'epilogue', 'terminal'] },
      flags: { ...allHints, vault_synced: true, saw_finale: true },
      virusFxOn: true,
    })
    expect(S().virusFxOn).toBe(false)
    expect(S().flags.closing_pending).toBeFalsy()
    S().openFile('finale')
    expect(S().flags.closing_pending).toBe(true)
  })
})

describe('getClosingNotes', () => {
  it('называет только сделанное', () => {
    const none = { flags: {}, unlocked: [], virusChatLength: 1, blueNote: ' ' }
    expect(getClosingNotes(none)).toEqual([])
    expect(
      getClosingNotes({ flags: { rename_quest_done: true, mines_won: true }, unlocked: ['delayed_4m'], virusChatLength: 3, blueNote: 'я' }),
    ).toEqual(['rename', 'letters', 'stranger', 'mines', 'blueNote'])
  })
})

describe('переименование', () => {
  it('новое имя переживает перезагрузку', async () => {
    S().submitRenameQuest('тишина.txt')
    const saved = localStorage.getItem(SAVE_STORAGE_KEY)!
    S().hardResetGameSession()
    localStorage.setItem(SAVE_STORAGE_KEY, saved)
    await useGameStore.persist.rehydrate()
    expect(S().files.find((f) => f.id === 'rename_me')!.name).toBe('тишина.txt')
  })
})
