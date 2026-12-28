import { afterEach, describe, expect, it, vi } from "vitest";
import type { PlayingGameState } from "../core/klondike";
import { checkPlayingWin, initKlondike } from "../core/klondike";
import { FOUNDATION_SUITS } from "../entities/PlayingCard";
import { hasProgress, playingReducer, restoreSession, startSession } from "./playingSession";
import type { PlayingStats } from "./playingStats";
import { EMPTY_STATS, formatDuration } from "./playingStats";
import { loadProgress } from "./progress";

const draw = (dt = 0) => ({ type: "draw" as const, dt });
const undo = { type: "undo" as const, dt: 0 };
const deal = () => ({ type: "deal" as const, dt: 0, state: initKlondike() });

/** Остались два короля в колонках. */
function almostWon(): PlayingGameState {
  const foundations = FOUNDATION_SUITS.map(suit =>
    Array.from({ length: 13 }, (_, i) => ({
      id: `${suit}-${i + 1}`,
      suit,
      rank: i + 1,
      isOpen: true,
    }))
  );
  const kings = [foundations[0].pop()!, foundations[1].pop()!];
  return { tableau: [[kings[0]], [kings[1]], [], [], [], [], []], deck: [], waste: [], foundations };
}

describe("ходы, время и отмена", () => {
  it("партия учитывается с первого хода, до него время не идёт", () => {
    let s = startSession(initKlondike(), EMPTY_STATS);
    s = playingReducer(s, { type: "tick", dt: 5000 });
    expect(s.meta).toEqual({ started: false, moves: 0, elapsedMs: 0 });
    expect(hasProgress(s)).toBe(false);
    s = playingReducer(s, draw(5000));
    expect(s.meta).toEqual({ started: true, moves: 1, elapsedMs: 0 });
    s = playingReducer(s, draw(700));
    expect(s.meta).toEqual({ started: true, moves: 2, elapsedMs: 700 });
    expect(s.stats.games).toBe(1);
  });

  it("отмена возвращает поле и счётчик, но не статистику", () => {
    const start = startSession(initKlondike(3), EMPTY_STATS);
    let s = playingReducer(playingReducer(start, draw()), draw());
    s = playingReducer(playingReducer(s, undo), undo);
    expect(s.state).toEqual(start.state);
    expect(s.meta.moves).toBe(0);
    expect(playingReducer(s, undo)).toBe(s);
    s = playingReducer(s, draw());
    expect(s.stats.games).toBe(1);
  });

  it("отменяет возврат карты из дома", () => {
    const state = almostWon();
    state.tableau[1] = [];
    state.foundations[1].push({ id: "hearts-13", suit: "hearts", rank: 13, isOpen: true });
    const before = startSession(state, EMPTY_STATS);
    const back = playingReducer(before, {
      type: "move",
      dt: 0,
      from: { kind: "foundation", index: 1 },
      fromStart: undefined,
      to: { kind: "tableau", column: 3 },
    });
    expect(back.state.tableau[3]).toHaveLength(1);
    expect(playingReducer(back, undo).state).toEqual(before.state);
  });
});

describe("статистика", () => {
  const stats: PlayingStats = { games: 4, wins: 3, streak: 2, bestMs: 9000 };

  it("брошенная партия прерывает серию, нетронутая нет", () => {
    const fresh = startSession(initKlondike(), stats);
    expect(playingReducer(fresh, deal()).stats).toEqual(stats);
    const lost = playingReducer(playingReducer(fresh, draw()), deal());
    expect(lost.stats).toEqual({ games: 5, wins: 3, streak: 0, bestMs: 9000 });
    expect(lost.undo).toEqual([]);
  });

  it("автосбор выигрывает, победа засчитывается один раз", () => {
    const s = restoreSession(almostWon(), { started: true, moves: 98, elapsedMs: 5000 }, stats);
    const won = playingReducer(s, { type: "finish", dt: 1000 });
    expect(checkPlayingWin(won.state)).toBe(true);
    expect(won.meta).toEqual({ started: true, moves: 100, elapsedMs: 6000 });
    expect(won.stats).toEqual({ games: 4, wins: 4, streak: 3, bestMs: 6000 });
    expect(playingReducer(won, { ...undo, dt: 500 })).toBe(won);
    expect(hasProgress(won)).toBe(false);
    expect(playingReducer(won, deal()).stats).toEqual(won.stats);
  });
});

describe("старое сохранение", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("загружается без meta и режима сдачи и не портит рекорд", () => {
    const old = { kind: "playing", state: almostWon() };
    vi.stubGlobal("window", { localStorage: { getItem: () => JSON.stringify(old) } });
    const saved = loadProgress();
    expect(saved?.kind).toBe("playing");
    if (saved?.kind !== "playing") return;

    const s = restoreSession(saved.state, saved.meta, EMPTY_STATS);
    expect(s.state).toEqual({ ...old.state, drawCount: 1 });
    expect(hasProgress(s)).toBe(true);
    const won = playingReducer(s, { type: "finish", dt: 1000 });
    expect(won.meta.moves).toBeNull();
    expect(won.stats).toEqual({ games: 1, wins: 1, streak: 1, bestMs: null });
    expect(playingReducer(s, deal()).stats).toEqual({ ...EMPTY_STATS, games: 1 });
  });

  it("битая meta не мешает загрузке", () => {
    const s = restoreSession(initKlondike(), { started: "да" }, EMPTY_STATS);
    expect(s.meta).toEqual({ started: false, moves: 0, elapsedMs: 0 });
  });
});

it("время: минуты и часы", () => {
  expect(formatDuration(67_900)).toBe("1:07");
  expect(formatDuration(3_723_000)).toBe("1:02:03");
});
