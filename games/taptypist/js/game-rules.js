import {
  EXTRA_TAP_SEC,
  KEY_FIND_SEC,
  MULTITAP_TIMEOUT_MS,
  POINTS_PER_LEVEL,
  READING_BASE_SEC,
  SPEED_POINTS_AT_PAR,
  SPEED_RATIO_MAX,
  STREAK_MULTIPLIER_MAX,
  STREAK_STEP,
  TIME_FACTOR_FIRST,
  TIME_FACTOR_FLOOR,
  TIME_FACTOR_LAST,
  TIME_FACTOR_WAVE_STEP,
} from "./config.js";
import { keyForChar } from "./keypad-layout.js";

/** Длина кампании (≈10+ минут геймплея). */
export const TOTAL_LEVELS = 18;

/**
 * За сколько секунд средний игрок наберёт фразу на этой раскладке.
 * Если следующая буква на той же клавише, приходится ждать фиксации предыдущей.
 */
export function estimateTypingSec(phrase, lang) {
  if (!phrase) return 0;
  const commitSec = MULTITAP_TIMEOUT_MS / 1000;
  let sec = 0;
  let prevDigit = null;
  for (const ch of phrase) {
    const { digit, taps } = keyForChar(ch, lang);
    sec += digit === prevDigit ? Math.max(KEY_FIND_SEC, commitSec) : KEY_FIND_SEC;
    sec += (taps - 1) * EXTRA_TAP_SEC;
    prevDigit = digit;
  }
  return sec + commitSec;
}

/** Запас времени на уровне (нумерация с 1, бесконечный режим — с TOTAL_LEVELS + 1). */
export function timeFactor(level) {
  if (level <= TOTAL_LEVELS) {
    const progress = (Math.max(1, level) - 1) / (TOTAL_LEVELS - 1);
    return TIME_FACTOR_FIRST + (TIME_FACTOR_LAST - TIME_FACTOR_FIRST) * progress;
  }
  const wave = level - TOTAL_LEVELS;
  return Math.max(TIME_FACTOR_FLOOR, TIME_FACTOR_LAST - TIME_FACTOR_WAVE_STEP * wave);
}

/** Секунд на уровень, с точностью до десятых, как на таймере. */
export function timeForLevel(level, phrase, lang) {
  const sec = READING_BASE_SEC + estimateTypingSec(phrase, lang) * timeFactor(level);
  return Math.round(sec * 10) / 10;
}

/** Множитель после `streak` фраз подряд без неверных букв. */
export function streakMultiplier(streak) {
  const m = Math.min(STREAK_MULTIPLIER_MAX, 1 + STREAK_STEP * Math.max(0, streak));
  return Math.round(m * 10) / 10;
}

/**
 * Очки за уровень. Скорость считается относительно среднего игрока на этой же фразе,
 * поэтому длина фразы на очки не влияет.
 * @param {{ phrase: string, lang: string, elapsedSec: number, streak: number }} result
 */
export function scoreForLevel({ phrase, lang, elapsedSec, streak }) {
  const parSec = READING_BASE_SEC + estimateTypingSec(phrase, lang);
  const ratio = Math.min(SPEED_RATIO_MAX, parSec / Math.max(0.1, elapsedSec));
  const speed = Math.round(SPEED_POINTS_AT_PAR * ratio);
  const multiplier = streakMultiplier(streak);
  return {
    base: POINTS_PER_LEVEL,
    speed,
    multiplier,
    total: Math.round((POINTS_PER_LEVEL + speed) * multiplier),
  };
}
