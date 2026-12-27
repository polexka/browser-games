import { POINTS_PER_REMAINING_SEC } from "./config.js";

/** Длина кампании (≈10+ минут геймплея). */
export const TOTAL_LEVELS = 18;

export function timeForLevel(levelIndex, phrase) {
  const base = 16;
  const perChar = Math.max(4.2, 8.8 - levelIndex * 0.32);
  return Math.ceil(base + phrase.length * perChar);
}

export function pointsForLevelComplete(timeLeft) {
  return 100 + Math.floor(timeLeft) * POINTS_PER_REMAINING_SEC;
}
