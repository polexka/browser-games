export type InputSound = 'tap' | 'correct' | 'wrong' | 'erase' | 'note';

let audioContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const AC = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try {
      audioContext = new AC();
    } catch {
      return null;
    }
  }
  return audioContext;
}

/** Нужен вызов после жеста пользователя (политика браузера). */
export function resumeAudioContext(): void {
  const ctx = getContext();
  if (ctx?.state === 'suspended') {
    void ctx.resume();
  }
}

/** Остановка аудио при сворачивании вкладки. */
export function suspendAudioContext(): void {
  const ctx = getContext();
  if (ctx?.state === 'running') {
    void ctx.suspend();
  }
}

function playOscillator(
  ctx: AudioContext,
  frequency: number,
  durationSec: number,
  type: OscillatorType,
  peakGain: number,
  when = 0,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime + when);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + when);
  gain.gain.exponentialRampToValueAtTime(peakGain, ctx.currentTime + when + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + when);
  osc.stop(ctx.currentTime + when + durationSec + 0.02);
}

export function playInputSound(kind: InputSound, muted: boolean): void {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }

  switch (kind) {
    case 'tap':
      playOscillator(ctx, 520, 0.04, 'sine', 0.07, 0);
      break;
    case 'note':
      playOscillator(ctx, 380, 0.035, 'triangle', 0.055, 0);
      break;
    case 'correct':
      playOscillator(ctx, 523.25, 0.07, 'sine', 0.09, 0);
      playOscillator(ctx, 659.25, 0.09, 'sine', 0.075, 0.05);
      break;
    case 'wrong':
      playOscillator(ctx, 180, 0.12, 'sawtooth', 0.045, 0);
      playOscillator(ctx, 140, 0.1, 'sawtooth', 0.03, 0.06);
      break;
    case 'erase':
      playOscillator(ctx, 320, 0.05, 'sine', 0.06, 0);
      break;
    default:
      break;
  }
}
