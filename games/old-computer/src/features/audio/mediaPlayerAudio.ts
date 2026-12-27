import { ensureContext, resumeAudio } from './audioEngine'

/** Длительность «трека» для прогресс-бара (мс), совпадает с UI. */
export const MEDIA_TRACK_DURATION_MS = 12_000

let cleanup: (() => void) | null = null

function stopInternal(): void {
  if (cleanup) {
    cleanup()
    cleanup = null
  }
}

export function stopMediaPlayerTrack(): void {
  stopInternal()
}

function makeNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const frames = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < frames; i++) {
    data[i] = Math.random() * 2 - 1
  }
  return buffer
}

/**
 * Запускает процедурный «трек» для медиаплеера. Повторный вызов останавливает предыдущий.
 * @returns false если звук выключен или AudioContext недоступен
 */
export async function startMediaPlayerTrack(trackId: string, soundEnabled: boolean): Promise<boolean> {
  stopInternal()
  if (!soundEnabled) return false
  await resumeAudio()
  const ctx = ensureContext()
  if (!ctx || ctx.state !== 'running') return false

  const dest = ctx.destination
  const disposers: Array<() => void> = []
  const intervals: number[] = []
  const timeouts: number[] = []

  const addInterval = (fn: () => void, ms: number) => {
    const id = window.setInterval(fn, ms)
    intervals.push(id)
  }
  const addTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timeouts.push(id)
  }

  const playTone = (freq: number, dur: number, type: OscillatorType, gainVal: number) => {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.value = freq
    const t = ctx.currentTime
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gainVal, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g)
    g.connect(dest)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  switch (trackId) {
    case 'a': {
      const buf = makeNoiseBuffer(ctx, 2)
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.loop = true
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 620
      const g = ctx.createGain()
      g.gain.value = 0.055
      src.connect(lp)
      lp.connect(g)
      g.connect(dest)
      src.start()
      disposers.push(() => {
        try {
          src.stop()
          src.disconnect()
          lp.disconnect()
          g.disconnect()
        } catch {
          /* ignore */
        }
      })
      const hum = ctx.createOscillator()
      const hg = ctx.createGain()
      hum.type = 'sine'
      hum.frequency.value = 118
      hg.gain.value = 0.018
      hum.connect(hg)
      hg.connect(dest)
      hum.start()
      disposers.push(() => {
        try {
          hum.stop()
          hum.disconnect()
          hg.disconnect()
        } catch {
          /* ignore */
        }
      })
      break
    }
    case 'b': {
      const roots = [146.83, 164.81, 155.56, 146.83]
      let step = 0
      addInterval(() => {
        const f = roots[step % roots.length]
        step++
        playTone(f, 0.35, 'triangle', 0.06)
      }, 480)
      break
    }
    case 'c': {
      addInterval(() => {
        if (Math.random() > 0.45) return
        playTone(180 + Math.random() * 400, 0.06 + Math.random() * 0.05, 'square', 0.035)
      }, 220)
      break
    }
    case 'd': {
      const seq = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63]
      let i = 0
      addInterval(() => {
        playTone(seq[i % seq.length], 0.11, 'sawtooth', 0.045)
        i++
      }, 140)
      break
    }
    case 'e': {
      const melody = [196.0, 220.0, 246.94, 220.0, 174.61, 196.0]
      let i = 0
      addInterval(() => {
        playTone(melody[i % melody.length], 0.55, 'sine', 0.055)
        i++
      }, 520)
      break
    }
    default:
      return false
  }

  cleanup = () => {
    intervals.forEach((id) => window.clearInterval(id))
    timeouts.forEach((id) => window.clearTimeout(id))
    disposers.forEach((d) => d())
  }

  addTimeout(() => stopInternal(), MEDIA_TRACK_DURATION_MS)
  return true
}
