import type { DrawCount } from "../core/klondike";

const STATS_KEY = "solitaire:stats:klondike";
const DRAW_KEY = "solitaire:draw:klondike";

export type PlayingStats = {
  /** Партии, в которых сделан хотя бы один ход. */
  games: number;
  wins: number;
  /** Победы подряд. */
  streak: number;
  bestMs: number | null;
};

export const EMPTY_STATS: PlayingStats = { games: 0, wins: 0, streak: 0, bestMs: null };

export const recordStart = (s: PlayingStats): PlayingStats => ({ ...s, games: s.games + 1 });

export const recordLoss = (s: PlayingStats): PlayingStats => ({ ...s, streak: 0 });

/** elapsedMs = null: время партии неизвестно, на рекорд она не претендует. */
export const recordWin = (s: PlayingStats, elapsedMs: number | null): PlayingStats => ({
  ...s,
  wins: s.wins + 1,
  streak: s.streak + 1,
  bestMs: elapsedMs === null ? s.bestMs : Math.min(elapsedMs, s.bestMs ?? Infinity),
});

export const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

export function loadStats(): PlayingStats {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STATS_KEY) ?? "null");
    if (!saved || ![saved.games, saved.wins, saved.streak].every(isCount)) return EMPTY_STATS;
    return {
      games: saved.games,
      wins: saved.wins,
      streak: saved.streak,
      bestMs: isCount(saved.bestMs) ? saved.bestMs : null,
    };
  } catch {
    return EMPTY_STATS;
  }
}

export function saveStats(stats: PlayingStats): void {
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Хранилище недоступно: статистика живёт до перезагрузки.
  }
}

export function loadDrawCount(): DrawCount {
  try {
    return window.localStorage.getItem(DRAW_KEY) === "3" ? 3 : 1;
  } catch {
    return 1;
  }
}

export function saveDrawCount(count: DrawCount): void {
  try {
    window.localStorage.setItem(DRAW_KEY, String(count));
  } catch {
    // Хранилище недоступно: выбор действует до перезагрузки.
  }
}

/** 5:07 или 1:02:03. */
export function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
    : `${minutes}:${seconds}`;
}
