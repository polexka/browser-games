import type { FileEntity } from '../../entities/FileEntity'
import { emitEvent } from '../../engine/eventBus'
import type { GameStore } from '../../store/useGameStore'

export type OpenContext = Pick<
  GameStore,
  | 'unlockFile'
  | 'advancePhase'
  | 'triggerGlitch'
  | 'setFlag'
  | 'getFlag'
  | 'markClue'
  | 'systemState'
  | 'scheduleDelayedUnlock'
>

export function handleFileOpen(file: FileEntity, ctx: OpenContext): void {
  switch (file.id) {
    case 'readme':
      if (!ctx.getFlag('readme_opened')) {
        ctx.setFlag('readme_opened', true)
        ctx.triggerGlitch('flicker')
      }
      if (!ctx.getFlag('readme_timers_scheduled')) {
        ctx.setFlag('readme_timers_scheduled', true)
        ctx.scheduleDelayedUnlock('delayed_90s', 90_000)
        ctx.scheduleDelayedUnlock('delayed_4m', 4 * 60_000)
        ctx.scheduleDelayedUnlock('delayed_8m', 8 * 60_000)
        ctx.scheduleDelayedUnlock('delayed_12m', 12 * 60_000)
      }
      break
    case 'protocol':
      if (!ctx.getFlag('protocol_read')) {
        ctx.setFlag('protocol_read', true)
        ctx.unlockFile('protocol_open')
        ctx.triggerGlitch('fake_popup')
      }
      break
    case 'journal':
      if (!ctx.getFlag('journal_opened')) {
        ctx.setFlag('journal_opened', true)
        ctx.unlockFile('fragment')
        ctx.triggerGlitch('fake_popup')
        ctx.advancePhase()
      }
      break
    case 'system_cfg':
      ctx.triggerGlitch('fake_popup')
      if (ctx.systemState.phase < 2) {
        ctx.triggerGlitch('text_corruption')
      }
      break
    case 'waveform':
      if (!ctx.getFlag('waveform_seen')) {
        ctx.setFlag('waveform_seen', true)
        ctx.triggerGlitch('flicker')
      }
      // Пока горят огоньки, плёнка засвечена и считать нечего
      if (ctx.getFlag('lights_solved')) ctx.markClue('waveform_read')
      break
    case 'neighbors':
      if (!ctx.getFlag('neighbors_read')) ctx.triggerGlitch('flicker')
      ctx.markClue('neighbors_read')
      break
    case 'fragment':
      ctx.markClue('fragment_read')
      ctx.unlockFile('memory_log')
      ctx.triggerGlitch('cursor_lag')
      ctx.triggerGlitch('text_corruption')
      if (ctx.systemState.phase < 2) {
        ctx.advancePhase()
      }
      emitEvent('narrative:fragment', undefined)
      break
    case 'memory_log':
      ctx.setFlag('memory_read', true)
      ctx.triggerGlitch('icon_drift')
      ctx.unlockFile('ending')
      if (ctx.systemState.phase < 3) {
        ctx.advancePhase()
      }
      break
    case 'paint':
      ctx.triggerGlitch('flicker')
      break
    case 'mg_click_rush':
    case 'mg_reaction':
    case 'mg_memo':
      ctx.triggerGlitch('flicker')
      break
    case 'system_settings':
    case 'notepad_app':
    case 'office_suite':
    case 'app_browser':
    case 'app_mail':
    case 'app_pager':
    case 'rename_wizard':
      ctx.triggerGlitch('fake_popup')
      break
    case 'stranger_chat':
      ctx.triggerGlitch('fake_popup')
      ctx.triggerGlitch('text_corruption')
      break
    case 'desk_office':
    case 'desk_fun':
    case 'desk_net':
      ctx.triggerGlitch('flicker')
      break
    case 'slippery_quest':
      ctx.triggerGlitch('cursor_lag')
      break
    case 'rename_me':
    case 'rename_cookie':
      ctx.triggerGlitch('flicker')
      break
    case 'my_photos':
    case 'nested_fun':
      ctx.triggerGlitch('flicker')
      break
    case 'end_note':
      ctx.setFlag('saw_ending', true)
      ctx.triggerGlitch('flicker')
      break
    case 'recycle_bin':
      ctx.triggerGlitch('flicker')
      break
    case 'terminal_app':
      if (!ctx.getFlag('terminal_opened_once')) {
        ctx.setFlag('terminal_opened_once', true)
        ctx.triggerGlitch('text_corruption')
      }
      break
    case 'vault':
      ctx.setFlag('vault_opened', true)
      ctx.triggerGlitch('cursor_lag')
      break
    case 'finale':
      ctx.setFlag('saw_finale', true)
      // Сохранения, где код введён до появления сцены финала: показываем её здесь
      if (!ctx.getFlag('closing_seen')) ctx.setFlag('closing_pending', true)
      break
    case 'delayed_mail':
    case 'deep_scan':
    case 'visitor':
    case 'drift_letter':
      ctx.triggerGlitch('flicker')
      break
    case 'lost_memo':
      ctx.markClue('memo_read')
      ctx.triggerGlitch('fake_popup')
      break
    case 'lights_reward':
      ctx.triggerGlitch('flicker')
      break
    case 'games_hub':
    case 'media_player':
    case 'net_doctor':
      ctx.triggerGlitch('flicker')
      break
    default:
      break
  }
}
