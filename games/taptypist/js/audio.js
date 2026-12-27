/** Простая «озвучка» через Web Audio API — без внешних файлов, работает офлайн. */

import { getEndlessLcdEffect } from "./sentences.js";

let ctx = null;
let visBound = false;
/** Вкладка скрыта — звук нельзя поднимать обратно из SFX/паузы. */
function isPageHidden() {
  return typeof document !== "undefined" && document.hidden;
}

function bindVisibilitySuspend() {
  if (visBound || typeof document === "undefined") return;
  visBound = true;
  document.addEventListener("visibilitychange", () => {
    try {
      if (isPageHidden()) {
        stopPauseStaticNoise();
        void ctx.suspend();
      } else {
        void ctx.resume();
      }
    } catch {
      /* ignore */
    }
  });
}

function audioContextCtor() {
  const Ctor = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  return typeof Ctor === "function" ? Ctor : null;
}

function getCtx() {
  if (!ctx) {
    const Ctor = audioContextCtor();
    if (!Ctor) {
      throw new Error("AudioContext unavailable");
    }
    ctx = new Ctor();
    bindVisibilitySuspend();
    if (isPageHidden()) void ctx.suspend();
  }
  return ctx;
}

/** Resume только если вкладка видима. */
function ensureRunning() {
  const c = getCtx();
  if (c.state === "suspended" && !isPageHidden()) void c.resume();
  return c;
}

/** Целевая громкость мастера фона после fade-in (было 0.13 — поднято для лучшей слышимости). */
const AMBIENT_MASTER_TARGET = 0.24;

function noiseBurst(duration = 0.08, gain = 0.065) {
  try {
    if (isPageHidden()) return;
    const c = ensureRunning();
    const bufferSize = Math.max(256, Math.floor(c.sampleRate * duration));
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const fade = 1 - i / bufferSize;
      data[i] = (Math.random() * 2 - 1) * fade;
    }
    const src = c.createBufferSource();
    const g = c.createGain();
    g.gain.value = gain;
    src.buffer = buffer;
    src.connect(g);
    g.connect(c.destination);
    const t = c.currentTime;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.start(t);
    src.stop(t + duration + 0.03);
  } catch {
    /* ignore */
  }
}

function beep(freq, duration, type = "sine", gain = 0.08) {
  try {
    if (isPageHidden()) return;
    const c = ensureRunning();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.value = gain;
    o.connect(g);
    g.connect(c.destination);
    const t = c.currentTime;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    o.start(t);
    o.stop(t + duration + 0.02);
  } catch {
    /* ignore */
  }
}

export const sounds = {
  key() {
    beep(920, 0.028, "square", 0.045);
  },
  commitOk() {
    beep(660, 0.05, "triangle", 0.07);
    setTimeout(() => beep(880, 0.06, "triangle", 0.06), 40);
  },
  error() {
    beep(180, 0.12, "sawtooth", 0.09);
  },
  levelWin() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => beep(f, 0.1, "sine", 0.07), i * 90);
    });
  },
  gameOver() {
    beep(392, 0.15, "triangle", 0.08);
    setTimeout(() => beep(330, 0.2, "triangle", 0.07), 140);
  },
  /** Короткий «шум + глухой щелчок» при нажатии клавиш во время паузы */
  pauseBlocked() {
    noiseBurst(0.09, 0.06);
    setTimeout(() => beep(95, 0.055, "square", 0.042), 28);
  },
  /** Вход в паузу: «ленточный» стоп + щелчок */
  pauseTapeEngage() {
    noiseBurst(0.1, 0.07);
    setTimeout(() => beep(72, 0.07, "square", 0.055), 22);
  },
  /** Выход из паузы: короткий чистый сигнал */
  pauseTapeRelease() {
    beep(330, 0.045, "sine", 0.048);
    setTimeout(() => beep(440, 0.035, "triangle", 0.04), 38);
  },
};

export function unlockAudio() {
  try {
    ensureRunning();
  } catch {
    /* ignore */
  }
}

/** Тихий «пэд» E minor: низ, фильтр, медленный LFO — без аудиофайлов. */
let ambient = null;

/** Зацикленные помехи на паузе + флаг последнего состояния */
let pauseStaticChain = null;
let ambientPauseActive = false;

function stopPauseStaticNoise() {
  if (!pauseStaticChain) return;
  try {
    pauseStaticChain.src.stop();
    pauseStaticChain.src.disconnect();
    pauseStaticChain.bp.disconnect();
    pauseStaticChain.g.disconnect();
  } catch {
    /* ignore */
  }
  pauseStaticChain = null;
}

/** Непрерывный «шипящий» фон (короткий буфер в loop). */
function startPauseStaticNoise(gain = 0.052) {
  stopPauseStaticNoise();
  if (isPageHidden()) return;
  try {
    const c = ensureRunning();
    const n = Math.max(2000, Math.floor(c.sampleRate * 0.1));
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) {
      d[i] = (Math.random() * 2 - 1) * (0.55 + 0.45 * Math.sin((i / n) * Math.PI));
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2400;
    bp.Q.value = 0.65;
    const g = c.createGain();
    g.gain.value = 0;
    src.connect(bp);
    bp.connect(g);
    g.connect(c.destination);
    const t = c.currentTime;
    src.start(t);
    g.gain.linearRampToValueAtTime(gain, t + 0.12);
    pauseStaticChain = { src, bp, g };
  } catch {
    pauseStaticChain = null;
  }
}

function disposeAmbientChain(chain) {
  if (!chain) return;
  stopPauseStaticNoise();
  ambientPauseActive = false;
  try {
    if (chain.fadeTimer) clearTimeout(chain.fadeTimer);
  } catch {
    /* ignore */
  }
  try {
    chain.lfo.stop();
    chain.lfo.disconnect();
    chain.lfoDepth.disconnect();
  } catch {
    /* ignore */
  }
  for (const { o, og } of chain.oscs) {
    try {
      o.stop();
      o.disconnect();
      og.disconnect();
    } catch {
      /* ignore */
    }
  }
  try {
    chain.filter.disconnect();
    chain.master.disconnect();
  } catch {
    /* ignore */
  }
}

/**
 * Включает или выключает фоновый амбиент (отдельно от UI-звуков).
 * @param {boolean} on
 */
export function setAmbientEnabled(on) {
  if (on) {
    if (!audioContextCtor()) return;
    if (ambient && !ambient.fading) return;
    if (ambient?.fading) {
      disposeAmbientChain(ambient);
      ambient = null;
    }
    try {
      const c = ensureRunning();
      const t0 = c.currentTime;
      const master = c.createGain();
      master.gain.value = 0;
      const filter = c.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 520;
      filter.Q.value = 0.55;
      const lfo = c.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.055;
      const lfoDepth = c.createGain();
      lfoDepth.gain.value = 110;
      lfo.connect(lfoDepth);
      lfoDepth.connect(filter.frequency);
      lfo.start(t0);
      /** E2, G2, B2 — спокойный минор, лёгкий детюн для «живого» дрейфа */
      const freqs = [82.41, 98.0, 123.47];
      const gains = [0.12, 0.098, 0.085];
      const oscs = freqs.map((f, i) => {
        const o = c.createOscillator();
        o.type = "sine";
        o.frequency.value = f + (i === 0 ? 0.15 : i === 2 ? -0.12 : 0);
        const og = c.createGain();
        og.gain.value = gains[i];
        o.connect(og);
        og.connect(filter);
        o.start(t0);
        return { o, og };
      });
      filter.connect(master);
      master.connect(c.destination);
      const target = AMBIENT_MASTER_TARGET;
      master.gain.linearRampToValueAtTime(target, t0 + 2.6);
      ambient = { master, filter, lfo, lfoDepth, oscs, fading: false, fadeTimer: null };
    } catch {
      ambient = null;
    }
    return;
  }
  if (!ambient || ambient.fading) return;
  const chain = ambient;
  chain.fading = true;
  const c = chain.master.context;
  const t = c.currentTime;
  try {
    chain.master.gain.cancelScheduledValues(t);
    chain.master.gain.setValueAtTime(Math.max(1e-4, chain.master.gain.value), t);
    chain.master.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
  } catch {
    /* ignore */
  }
  chain.fadeTimer = setTimeout(() => {
    disposeAmbientChain(chain);
    if (ambient === chain) ambient = null;
  }, 750);
}

/**
 * Режим паузы в партии: приглушить пэд (если есть), включить фон помех.
 * @param {boolean} active
 * @param {{ uiSfx?: boolean; withPauseNoise?: boolean }} [opts] — uiSfx: щелчки паузы; withPauseNoise: шипение на паузе (выкл при отключённых звуках)
 */
export function setAmbientPauseMode(active, opts = {}) {
  const uiSfx = opts.uiSfx === true && !isPageHidden();
  const withPauseNoise = opts.withPauseNoise !== false && !isPageHidden();
  if (!audioContextCtor()) {
    stopPauseStaticNoise();
    ambientPauseActive = false;
    return;
  }

  if (!active) {
    if (!ambientPauseActive && !pauseStaticChain) {
      return;
    }
    stopPauseStaticNoise();
    if (ambient && !isPageHidden()) {
      try {
        const c = ensureRunning();
        const t = c.currentTime;
        ambient.master.gain.cancelScheduledValues(t);
        ambient.master.gain.setValueAtTime(Math.max(1e-4, ambient.master.gain.value), t);
        ambient.master.gain.linearRampToValueAtTime(AMBIENT_MASTER_TARGET, t + 0.45);
        ambient.filter.frequency.cancelScheduledValues(t);
        ambient.filter.frequency.setValueAtTime(ambient.filter.frequency.value, t);
        ambient.filter.frequency.linearRampToValueAtTime(520, t + 0.5);
      } catch {
        /* ignore */
      }
    }
    if (uiSfx && ambientPauseActive) {
      try {
        sounds.pauseTapeRelease();
      } catch {
        /* ignore */
      }
    }
    ambientPauseActive = false;
    return;
  }

  if (!withPauseNoise) {
    stopPauseStaticNoise();
  }

  if (withPauseNoise && pauseStaticChain) {
    ambientPauseActive = true;
    return;
  }

  if (uiSfx) {
    try {
      sounds.pauseTapeEngage();
    } catch {
      /* ignore */
    }
  }

  if (withPauseNoise) {
    const staticGain = ambient ? 0.05 : 0.032;
    startPauseStaticNoise(staticGain);
  }

  if (ambient && !isPageHidden()) {
    try {
      const c = ensureRunning();
      const t = c.currentTime;
      const duck = AMBIENT_MASTER_TARGET * 0.38;
      ambient.master.gain.cancelScheduledValues(t);
      ambient.master.gain.setValueAtTime(Math.min(Math.max(1e-4, ambient.master.gain.value), AMBIENT_MASTER_TARGET), t);
      ambient.master.gain.linearRampToValueAtTime(duck, t + 0.32);
      ambient.filter.frequency.cancelScheduledValues(t);
      ambient.filter.frequency.setValueAtTime(ambient.filter.frequency.value, t);
      ambient.filter.frequency.linearRampToValueAtTime(340, t + 0.4);
    } catch {
      /* ignore */
    }
  }

  ambientPauseActive = true;
}

/**
 * Однократные звуки атмосферы для фраз бесконечного режима (по карте LCD-эффектов).
 * @param {string} phrase
 */
export function playEndlessLevelStinger(phrase) {
  const fx = getEndlessLcdEffect(phrase);
  if (!fx || !audioContextCtor() || isPageHidden()) return;
  try {
    const c = ensureRunning();
    switch (fx) {
      case "signal":
        beep(380, 0.04, "square", 0.055);
        setTimeout(() => beep(520, 0.04, "square", 0.052), 70);
        setTimeout(() => beep(680, 0.055, "square", 0.05), 145);
        break;
      case "static":
        noiseBurst(0.22, 0.095);
        setTimeout(() => noiseBurst(0.08, 0.06), 60);
        break;
      case "cracked":
        beep(2800, 0.025, "sine", 0.045);
        setTimeout(() => beep(1200, 0.04, "triangle", 0.06), 18);
        setTimeout(() => noiseBurst(0.05, 0.04), 35);
        break;
      case "flicker":
        beep(440, 0.03, "sine", 0.06);
        setTimeout(() => beep(180, 0.08, "square", 0.05), 25);
        setTimeout(() => beep(520, 0.03, "sine", 0.055), 95);
        break;
      case "rain":
        noiseBurst(0.14, 0.045);
        setTimeout(() => noiseBurst(0.1, 0.038), 45);
        setTimeout(() => beep(2400, 0.02, "sine", 0.028), 20);
        setTimeout(() => beep(2600, 0.018, "sine", 0.024), 55);
        break;
      case "moon":
        beep(293.66, 0.12, "sine", 0.055);
        setTimeout(() => beep(392, 0.14, "sine", 0.05), 100);
        break;
      case "cat": {
        const t0 = c.currentTime;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(720, t0);
        o.frequency.exponentialRampToValueAtTime(380, t0 + 0.09);
        g.gain.value = 0.07;
        o.connect(g);
        g.connect(c.destination);
        g.gain.setValueAtTime(0.07, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.1);
        o.start(t0);
        o.stop(t0 + 0.12);
        setTimeout(() => beep(520, 0.03, "sine", 0.04), 95);
        break;
      }
      case "blue":
        beep(196, 0.14, "sine", 0.065);
        setTimeout(() => beep(147, 0.16, "sine", 0.055), 110);
        setTimeout(() => beep(262, 0.08, "triangle", 0.045), 220);
        break;
      default:
        break;
    }
  } catch {
    /* ignore */
  }
}

/** Фон уровня бесконечного режима (петли); общий bus для приглушения на паузе */
let lvlAmb = null;

export function stopEndlessLevelAmbience() {
  if (!lvlAmb) return;
  lvlAmb.active = false;
  try {
    if (lvlAmb.recurring != null) {
      clearTimeout(lvlAmb.recurring);
      lvlAmb.recurring = null;
    }
    for (const id of lvlAmb.timers) clearTimeout(id);
    lvlAmb.timers.length = 0;
    for (const fn of lvlAmb.disposers) {
      try {
        fn();
      } catch {
        /* ignore */
      }
    }
    lvlAmb.disposers.length = 0;
    lvlAmb.bus?.disconnect();
  } catch {
    /* ignore */
  }
  lvlAmb = null;
}

export function setEndlessLevelAmbiencePaused(paused) {
  if (!lvlAmb?.bus) return;
  try {
    const c = lvlAmb.bus.context;
    const t = c.currentTime;
    lvlAmb.bus.gain.cancelScheduledValues(t);
    lvlAmb.bus.gain.setValueAtTime(lvlAmb.bus.gain.value, t);
    lvlAmb.bus.gain.linearRampToValueAtTime(paused ? 0.16 : 1, t + 0.22);
  } catch {
    /* ignore */
  }
}

/**
 * Запустить фоновый звук на весь уровень (только бесконечный режим).
 * @param {ReturnType<typeof getEndlessLevelAmbience>} kind
 */
export function startEndlessLevelAmbience(kind) {
  stopEndlessLevelAmbience();
  if (!kind || !audioContextCtor() || isPageHidden()) return;
  try {
    const c = ensureRunning();
    const bus = c.createGain();
    bus.gain.value = 0.92;
    bus.connect(c.destination);
    const state = {
      active: true,
      bus,
      recurring: null,
      timers: [],
      disposers: [],
    };
    lvlAmb = state;

    const scheduleNext = (fn, ms) => {
      if (!state.active) return;
      if (state.recurring != null) {
        clearTimeout(state.recurring);
        state.recurring = null;
      }
      state.recurring = window.setTimeout(() => {
        state.recurring = null;
        if (state.active) fn();
      }, ms);
    };

    const pushTimer = (id) => {
      state.timers.push(id);
    };

    const clickOnce = (t0, freq, peak, dur) => {
      if (!state.active) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "square";
      o.frequency.value = freq;
      o.connect(g);
      g.connect(bus);
      g.gain.setValueAtTime(peak, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    };

    const noiseLoop = (bandHz, q, gain, hp = 0) => {
      const n = Math.floor(c.sampleRate * 0.12);
      const buf = c.createBuffer(1, n, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filt = c.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.value = bandHz;
      filt.Q.value = q;
      const g = c.createGain();
      g.gain.value = gain;
      src.connect(filt);
      if (hp > 0) {
        const hip = c.createBiquadFilter();
        hip.type = "highpass";
        hip.frequency.value = hp;
        filt.connect(hip);
        hip.connect(g);
        g.connect(bus);
        src.start();
        state.disposers.push(() => {
          try {
            src.stop();
            src.disconnect();
            filt.disconnect();
            hip.disconnect();
            g.disconnect();
          } catch {
            /* ignore */
          }
        });
      } else {
        filt.connect(g);
        g.connect(bus);
        src.start();
        state.disposers.push(() => {
          try {
            src.stop();
            src.disconnect();
            filt.disconnect();
            g.disconnect();
          } catch {
            /* ignore */
          }
        });
      }
    };

    switch (kind) {
      case "electric_click": {
        const tick = () => {
          if (!state.active) return;
          const t0 = c.currentTime;
          const f = 200 + Math.random() * 480;
          clickOnce(t0, f, 0.07 + Math.random() * 0.05, 0.011 + Math.random() * 0.02);
          if (Math.random() > 0.5) {
            pushTimer(
              window.setTimeout(() => {
                if (!state.active) return;
                clickOnce(c.currentTime, f * 0.55 + 80, 0.038, 0.008);
              }, 32 + Math.random() * 45),
            );
          }
          scheduleNext(tick, 130 + Math.random() * 480);
        };
        tick();
        break;
      }
      case "keys_jingle": {
        const burst = () => {
          if (!state.active) return;
          const t0 = c.currentTime;
          let off = 0;
          const n = 5 + Math.floor(Math.random() * 3);
          for (let k = 0; k < n; k++) {
            const f = 1400 + Math.random() * 1600;
            const o = c.createOscillator();
            const g = c.createGain();
            o.type = "sine";
            o.frequency.value = f;
            o.connect(g);
            g.connect(bus);
            const peak = (0.05 - k * 0.006) * (0.7 + Math.random() * 0.35);
            g.gain.setValueAtTime(0.001, t0 + off);
            g.gain.linearRampToValueAtTime(Math.max(0.012, peak), t0 + off + 0.006);
            g.gain.exponentialRampToValueAtTime(0.0008, t0 + off + 0.038);
            o.start(t0 + off);
            o.stop(t0 + off + 0.05);
            off += 0.045 + Math.random() * 0.04;
          }
          scheduleNext(burst, 2.2 + Math.random() * 2.2);
        };
        burst();
        break;
      }
      case "water_drip": {
        const drip = () => {
          if (!state.active) return;
          const t0 = c.currentTime;
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = "sine";
          o.frequency.setValueAtTime(380, t0);
          o.frequency.exponentialRampToValueAtTime(90, t0 + 0.14);
          o.connect(g);
          g.connect(bus);
          g.gain.setValueAtTime(0.085, t0);
          g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.2);
          o.start(t0);
          o.stop(t0 + 0.22);
          noiseBurstAtBus(c, bus, t0 + 0.002, 0.022, 0.035);
          scheduleNext(drip, 0.48 + Math.random() * 0.62);
        };
        drip();
        break;
      }
      case "music_fade": {
        const chord = () => {
          if (!state.active) return;
          const t0 = c.currentTime;
          const freqs = [246.94, 311.13, 369.99];
          const master = c.createGain();
          master.gain.setValueAtTime(0.001, t0);
          master.gain.linearRampToValueAtTime(0.055, t0 + 0.08);
          master.gain.exponentialRampToValueAtTime(0.0012, t0 + 3.15);
          master.connect(bus);
          for (const f of freqs) {
            const o = c.createOscillator();
            o.type = "triangle";
            o.frequency.value = f;
            const og = c.createGain();
            og.gain.value = 0.33;
            o.connect(og);
            og.connect(master);
            o.start(t0);
            o.stop(t0 + 3.35);
          }
          scheduleNext(chord, 3.55 + Math.random() * 0.35);
        };
        chord();
        break;
      }
      case "crowd_murmur":
        noiseLoop(650, 0.4, 0.055, 180);
        noiseLoop(1400, 0.35, 0.022, 400);
        break;
      case "soft_hiss":
        noiseLoop(3100, 0.55, 0.042, 900);
        break;
      case "wire_hum": {
        const freqs = [60, 120];
        for (const f of freqs) {
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = "sine";
          o.frequency.value = f;
          g.gain.value = f === 60 ? 0.028 : 0.014;
          o.connect(g);
          g.connect(bus);
          o.start();
          const lfo = c.createOscillator();
          const ld = c.createGain();
          lfo.frequency.value = 0.31 + Math.random() * 0.08;
          lfo.type = "sine";
          ld.gain.value = f === 60 ? 1.8 : 0.9;
          lfo.connect(ld);
          ld.connect(o.frequency);
          lfo.start();
          state.disposers.push(() => {
            try {
              lfo.stop();
              o.stop();
              lfo.disconnect();
              ld.disconnect();
              o.disconnect();
              g.disconnect();
            } catch {
              /* ignore */
            }
          });
        }
        break;
      }
      case "paper_churn": {
        const churn = () => {
          if (!state.active) return;
          const t0 = c.currentTime;
          noiseBurstAtBus(c, bus, t0, 0.09, 0.07);
          noiseBurstAtBus(c, bus, t0 + 0.04, 0.06, 0.045);
          scheduleNext(churn, 0.85 + Math.random() * 0.95);
        };
        churn();
        break;
      }
      case "busy_gaps": {
        const busy = () => {
          if (!state.active) return;
          const t0 = c.currentTime;
          const beepOne = (off) => {
            const o = c.createOscillator();
            const g = c.createGain();
            o.type = "sine";
            o.frequency.value = 480 + Math.random() * 40;
            o.connect(g);
            g.connect(bus);
            g.gain.setValueAtTime(0.001, t0 + off);
            g.gain.linearRampToValueAtTime(0.07, t0 + off + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0008, t0 + off + 0.16);
            o.start(t0 + off);
            o.stop(t0 + off + 0.18);
          };
          beepOne(0);
          beepOne(0.38);
          scheduleNext(busy, 1.35 + Math.random() * 1.1);
        };
        busy();
        break;
      }
      case "high_ping": {
        const ping = () => {
          if (!state.active) return;
          const t0 = c.currentTime;
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = "sine";
          o.frequency.value = 1750 + Math.random() * 900;
          o.connect(g);
          g.connect(bus);
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(0.065, t0 + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.09);
          o.start(t0);
          o.stop(t0 + 0.11);
          scheduleNext(ping, 0.55 + Math.random() * 0.95);
        };
        ping();
        break;
      }
      default:
        stopEndlessLevelAmbience();
        return;
    }
  } catch {
    stopEndlessLevelAmbience();
  }
}

function noiseBurstAtBus(c, bus, t0, duration, peak) {
  const n = Math.max(128, Math.floor(c.sampleRate * duration));
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) {
    const fade = 1 - i / n;
    d[i] = (Math.random() * 2 - 1) * fade * 0.9;
  }
  const src = c.createBufferSource();
  const g = c.createGain();
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 900 + Math.random() * 700;
  bp.Q.value = 0.7;
  src.buffer = buf;
  src.connect(bp);
  bp.connect(g);
  g.connect(bus);
  g.gain.setValueAtTime(peak, t0);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);
  src.start(t0);
  src.stop(t0 + duration + 0.02);
}
