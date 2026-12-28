/**
 * Партия Клондайка целиком: поле, история для отмены, ходы, время и статистика.
 * Редьюсер чистый: время и новая раздача приходят в действиях.
 */

import type { PlayingGameState, PlayingPileRef } from "../core/klondike";
import {
  canAutoFinish,
  checkPlayingWin,
  clonePlayingState,
  drawFromPlayingDeck,
  findAutoFinishMove,
  isFreshDeal,
  movePlayingStack,
} from "../core/klondike";
import type { PlayingStats } from "./playingStats";
import { isCount, recordLoss, recordStart, recordWin } from "./playingStats";

export type PlayingMeta = {
  /** Первый ход сделан, партия уже учтена в статистике. */
  started: boolean;
  /** null у партий из старых сохранений: начало не записано, показывать нечего. */
  moves: number | null;
  elapsedMs: number | null;
};

export type PlayingSession = {
  state: PlayingGameState;
  meta: PlayingMeta;
  undo: { state: PlayingGameState; moves: number | null }[];
  stats: PlayingStats;
};

/** dt: сколько миллисекунд игрок провёл в открытой вкладке с прошлого действия. */
export type PlayingAction = { dt: number } & (
  | { type: "tick" }
  | { type: "draw" }
  | {
      type: "move";
      from: PlayingPileRef;
      fromStart: number | undefined;
      to: PlayingPileRef;
    }
  | { type: "finish" }
  | { type: "undo" }
  | { type: "deal"; state: PlayingGameState }
);

const NEW_META: PlayingMeta = { started: false, moves: 0, elapsedMs: 0 };

export function startSession(state: PlayingGameState, stats: PlayingStats): PlayingSession {
  return { state, meta: NEW_META, undo: [], stats };
}

/** Партия из хранилища. meta не доверяем: её нет в старых сохранениях. */
export function restoreSession(
  saved: PlayingGameState,
  meta: unknown,
  stats: PlayingStats
): PlayingSession {
  const state = clonePlayingState(saved);
  state.drawCount = saved.drawCount === 3 ? 3 : 1;
  if (typeof meta === "object" && meta !== null) {
    const { started, moves, elapsedMs } = meta as Record<string, unknown>;
    if (typeof started === "boolean") {
      return {
        state,
        meta: {
          started,
          moves: isCount(moves) ? moves : null,
          elapsedMs: isCount(elapsedMs) ? elapsedMs : null,
        },
        undo: [],
        stats,
      };
    }
  }
  const unknown: PlayingMeta = { started: false, moves: null, elapsedMs: null };
  return { state, meta: isFreshDeal(state) ? NEW_META : unknown, undo: [], stats };
}

/** Есть что терять: партия начата и не выиграна. */
export function hasProgress(session: PlayingSession): boolean {
  return (
    !checkPlayingWin(session.state) && (session.meta.started || !isFreshDeal(session.state))
  );
}

function addTime(session: PlayingSession, dt: number): PlayingSession {
  const { meta } = session;
  if (!dt || !meta.started || meta.elapsedMs === null || checkPlayingWin(session.state)) {
    return session;
  }
  return { ...session, meta: { ...meta, elapsedMs: meta.elapsedMs + dt } };
}

function commit(session: PlayingSession, state: PlayingGameState | null): PlayingSession {
  if (!state) return session;
  const { meta } = session;
  let stats = meta.started ? session.stats : recordStart(session.stats);
  if (checkPlayingWin(state)) stats = recordWin(stats, meta.elapsedMs);
  return {
    state,
    meta: { ...meta, started: true, moves: meta.moves === null ? null : meta.moves + 1 },
    undo: [...session.undo, { state: session.state, moves: meta.moves }],
    stats,
  };
}

export function playingReducer(prev: PlayingSession, action: PlayingAction): PlayingSession {
  const session = addTime(prev, action.dt);

  if (action.type === "deal") {
    let { stats } = session;
    if (hasProgress(session)) {
      stats = recordLoss(session.meta.started ? stats : recordStart(stats));
    }
    return startSession(action.state, stats);
  }

  // Выигранная партия закончена: победа не должна засчитаться дважды.
  if (checkPlayingWin(session.state)) return session;

  switch (action.type) {
    case "tick":
      return session;
    case "draw":
      return commit(session, drawFromPlayingDeck(session.state));
    case "move":
      return commit(
        session,
        movePlayingStack(session.state, action.from, action.fromStart, action.to)
      );
    case "finish": {
      let next = session;
      while (canAutoFinish(next.state)) {
        const move = findAutoFinishMove(next.state);
        if (!move) break;
        next = commit(next, movePlayingStack(next.state, move.from, undefined, move.to));
      }
      return next;
    }
    case "undo": {
      const last = session.undo.at(-1);
      if (!last) return session;
      return {
        ...session,
        state: last.state,
        meta: { ...session.meta, moves: last.moves },
        undo: session.undo.slice(0, -1),
      };
    }
  }
}
