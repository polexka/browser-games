let ctx: AudioContext | null = null
let ambientOsc: OscillatorNode | null = null
let ambientGain: GainNode | null = null
let started = false

export function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  return ctx
}

export async function resumeAudio(): Promise<void> {
  const c = ensureContext()
  if (!c) return
  if (c.state === 'suspended') await c.resume()
}

/** При сворачивании вкладки звук должен останавливаться. */
export function setAudioOutputSuspended(suspended: boolean): void {
  const c = ensureContext()
  if (!c) return
  if (suspended) {
    void c.suspend()
  } else {
    void c.resume()
  }
}

function withRunning(soundEnabled: boolean, fn: (c: AudioContext, t: number) => void): void {
  if (!soundEnabled) return
  const c = ensureContext()
  if (!c || c.state !== 'running') return
  fn(c, c.currentTime)
}

export function startAmbient(soundEnabled: boolean): void {
  if (!soundEnabled || started) return
  const c = ensureContext()
  if (!c) return
  started = true
  ambientOsc = c.createOscillator()
  ambientGain = c.createGain()
  ambientOsc.type = 'sine'
  ambientOsc.frequency.value = 58
  ambientGain.gain.value = 0.012
  ambientOsc.connect(ambientGain)
  ambientGain.connect(c.destination)
  ambientOsc.start()
}

export function setAmbientEnabled(on: boolean): void {
  if (!ambientGain && on) {
    startAmbient(true)
  }
  if (!ambientGain) return
  const c = ensureContext()
  if (!c) return
  ambientGain.gain.setTargetAtTime(on ? 0.012 : 0.0001, c.currentTime, 0.08)
}

/** Короткий клик по элементам интерфейса (иконки, меню) */
export function playUiClick(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(920, t)
    o.frequency.exponentialRampToValueAtTime(740, t + 0.042)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.045, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.07)
  })
}

export function playGlitchBlip(soundEnabled: boolean): void {
  if (!soundEnabled) return
  const c = ensureContext()
  if (!c || c.state !== 'running') return
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = 'square'
  o.frequency.value = 220 + Math.random() * 180
  g.gain.value = 0.03
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.08)
  o.connect(g)
  g.connect(c.destination)
  o.start()
  o.stop(c.currentTime + 0.09)
}

/** Новое окно на столе */
export function playWindowOpen(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const body = c.createOscillator()
    const shine = c.createOscillator()
    const gb = c.createGain()
    const gs = c.createGain()
    body.type = 'sine'
    body.frequency.setValueAtTime(360, t)
    body.frequency.exponentialRampToValueAtTime(980, t + 0.072)
    shine.type = 'triangle'
    shine.frequency.setValueAtTime(1800, t)
    shine.frequency.exponentialRampToValueAtTime(2400, t + 0.04)
    gb.gain.setValueAtTime(0.0001, t)
    gb.gain.exponentialRampToValueAtTime(0.05, t + 0.012)
    gb.gain.exponentialRampToValueAtTime(0.0001, t + 0.09)
    gs.gain.setValueAtTime(0.0001, t)
    gs.gain.exponentialRampToValueAtTime(0.014, t + 0.004)
    gs.gain.exponentialRampToValueAtTime(0.0001, t + 0.045)
    body.connect(gb)
    shine.connect(gs)
    gb.connect(c.destination)
    gs.connect(c.destination)
    body.start(t)
    shine.start(t)
    body.stop(t + 0.1)
    shine.stop(t + 0.06)
  })
}

/** Закрытие окна */
export function playWindowClose(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(620, t)
    o.frequency.exponentialRampToValueAtTime(180, t + 0.088)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.048, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.095)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.11)
  })
}

/** Свернуть в панель задач */
export function playWindowMinimize(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(380, t)
    o.frequency.exponentialRampToValueAtTime(95, t + 0.07)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.04, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.078)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.09)
  })
}

/** Развернуть из панели задач */
export function playWindowRestore(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(110, t)
    o.frequency.exponentialRampToValueAtTime(520, t + 0.074)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.038, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.082)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.095)
  })
}

/** Крупное достижение: сейф, финал головоломки */
export function playSuccessChime(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const notes = [523.25, 659.25, 783.99]
    notes.forEach((freq, i) => {
      const o = c.createOscillator()
      const g = c.createGain()
      o.type = 'sine'
      o.frequency.value = freq
      const t0 = t + i * 0.055
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(0.055, t0 + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16)
      o.connect(g)
      g.connect(c.destination)
      o.start(t0)
      o.stop(t0 + 0.18)
    })
  })
}

/** Меньший «успех»: сеть, квест, корзина */
export function playSoftSuccess(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    for (const freq of [392.0, 587.33]) {
      const o = c.createOscillator()
      const g = c.createGain()
      o.type = 'triangle'
      o.frequency.value = freq
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.038, t + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14)
      o.connect(g)
      g.connect(c.destination)
      o.start(t)
      o.stop(t + 0.16)
    }
  })
}

/** Отказ / ошибка ввода */
export function playDeny(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'square'
    o.frequency.setValueAtTime(168, t)
    o.frequency.linearRampToValueAtTime(118, t + 0.09)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.036, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.12)
  })
}

/** Переключение клетки в «Lights» */
export function playLightToggle(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'square'
    o.frequency.value = 1180 + Math.random() * 80
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.032, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.028)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.04)
  })
}

/** Взять конец провода с левой стороны */
export function playWireSelect(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'triangle'
    o.frequency.value = 340
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.024, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.038)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.048)
  })
}

/** Правильное соединение провода */
export function playWireConnect(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const a = c.createOscillator()
    const b = c.createOscillator()
    const ga = c.createGain()
    const gb = c.createGain()
    a.type = 'sine'
    b.type = 'sine'
    a.frequency.value = 440
    b.frequency.value = 554.37
    ga.gain.setValueAtTime(0.0001, t)
    ga.gain.exponentialRampToValueAtTime(0.028, t + 0.006)
    ga.gain.exponentialRampToValueAtTime(0.0001, t + 0.1)
    gb.gain.setValueAtTime(0.0001, t)
    gb.gain.exponentialRampToValueAtTime(0.022, t + 0.008)
    gb.gain.exponentialRampToValueAtTime(0.0001, t + 0.1)
    a.connect(ga)
    b.connect(gb)
    ga.connect(c.destination)
    gb.connect(c.destination)
    a.start(t)
    b.start(t + 0.012)
    a.stop(t + 0.12)
    b.stop(t + 0.12)
  })
}

/** Неверная пара проводов */
export function playWireMismatch(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(195, t)
    o.frequency.exponentialRampToValueAtTime(88, t + 0.065)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.028, t + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.09)
  })
}

/** Закрытие всплывающего окна */
export function playPopupHide(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(540, t)
    o.frequency.exponentialRampToValueAtTime(260, t + 0.058)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.026, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.08)
  })
}

/** Фокус уже открытого окна с панели задач */
export function playTaskbarFocus(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'triangle'
    o.frequency.value = 720
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.022, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.032)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.045)
  })
}

/** Звук нового уведомления в центре уведомлений */
export function playNotificationBell(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const a = c.createOscillator()
    const b = c.createOscillator()
    const ga = c.createGain()
    const gb = c.createGain()
    a.type = 'sine'
    b.type = 'triangle'
    a.frequency.setValueAtTime(988, t)
    a.frequency.exponentialRampToValueAtTime(740, t + 0.15)
    b.frequency.setValueAtTime(1318, t + 0.025)
    b.frequency.exponentialRampToValueAtTime(932, t + 0.16)
    ga.gain.setValueAtTime(0.0001, t)
    ga.gain.exponentialRampToValueAtTime(0.03, t + 0.01)
    ga.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
    gb.gain.setValueAtTime(0.0001, t + 0.02)
    gb.gain.exponentialRampToValueAtTime(0.022, t + 0.035)
    gb.gain.exponentialRampToValueAtTime(0.0001, t + 0.19)
    a.connect(ga)
    b.connect(gb)
    ga.connect(c.destination)
    gb.connect(c.destination)
    a.start(t)
    b.start(t + 0.02)
    a.stop(t + 0.2)
    b.stop(t + 0.2)
  })
}

/** Enter в терминале */
export function playTerminalReturn(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'square'
    o.frequency.setValueAtTime(420, t)
    o.frequency.exponentialRampToValueAtTime(180, t + 0.038)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.03, t + 0.003)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.048)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.06)
  })
}

/** Попадание по цели в клик-спринте */
export function playArcadePop(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(880, t)
    o.frequency.exponentialRampToValueAtTime(1320, t + 0.035)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.034, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.05)
  })
}

/** Старт окна реакции (зелёный) */
export function playArcadeGo(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(320, t)
    o.frequency.exponentialRampToValueAtTime(880, t + 0.08)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.042, t + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.14)
  })
}

/** Ранний клик в игре на реакцию */
export function playArcadeFoul(soundEnabled: boolean): void {
  playDeny(soundEnabled)
}

/** Переворот карты в «памяти» */
export function playMemoFlip(soundEnabled: boolean): void {
  withRunning(soundEnabled, (c, t) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(660, t)
    o.frequency.exponentialRampToValueAtTime(980, t + 0.03)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.026, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045)
    o.connect(g)
    g.connect(c.destination)
    o.start(t)
    o.stop(t + 0.055)
  })
}
