import { useCallback, useEffect, useReducer, useRef } from "react";
import { flushSync } from "react-dom";
import { initKlondike } from "../core/klondike";
import type { PlayingAction, PlayingSession } from "../features/playingSession";
import { playingReducer, restoreSession, startSession } from "../features/playingSession";
import { loadDrawCount, loadStats, saveStats } from "../features/playingStats";
import { loadProgress, saveProgress } from "../features/progress";

type WithoutTime<A> = A extends unknown ? Omit<A, "dt"> : never;
export type PlayerAction = WithoutTime<PlayingAction>;

function initSession(): PlayingSession {
  const saved = loadProgress();
  const stats = loadStats();
  return saved?.kind === "playing"
    ? restoreSession(saved.state, saved.meta, stats)
    : startSession(initKlondike(loadDrawCount()), stats);
}

/** Партия с автосохранением. Часы идут, только пока вкладка видна. */
export function usePlayingSession(): [PlayingSession, (action: PlayerAction) => void] {
  const [session, dispatch] = useReducer(playingReducer, null, initSession);
  const { state, meta, stats } = session;
  const lastSeen = useRef<number | null>(null);

  const act = useCallback((action: PlayerAction) => {
    const now = performance.now();
    const dt = lastSeen.current === null ? 0 : now - lastSeen.current;
    lastSeen.current = document.hidden ? null : now;
    dispatch({ ...action, dt } as PlayingAction);
  }, []);

  useEffect(() => saveProgress({ kind: "playing", state, meta }), [state, meta]);
  useEffect(() => saveStats(stats), [stats]);

  useEffect(() => {
    lastSeen.current = document.hidden ? null : performance.now();
    // flushSync: при закрытии страницы время нужно успеть сохранить.
    const tick = () => flushSync(() => act({ type: "tick" }));
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pagehide", tick);
    return () => {
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("pagehide", tick);
    };
  }, [act]);

  return [session, act];
}
