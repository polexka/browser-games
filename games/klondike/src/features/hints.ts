import type { GameState, PileRef } from "../core/game";
import {
  buildWordsMapFromState,
  drawFromDeck,
  moveStack,
} from "../core/game";

/** Описание хода для подсказки. */
export type HintMove =
  | { type: "draw" }
  | {
      type: "move";
      from: PileRef;
      fromTableauStart?: number;
      to: PileRef;
    };

function moveKey(m: HintMove): string {
  if (m.type === "draw") return "draw";
  const fromKey =
    m.from.kind === "tableau"
      ? `t${m.from.column}`
      : m.from.kind === "foundation"
        ? `f${m.from.index}`
        : "w";
  const toKey =
    m.to.kind === "tableau"
      ? `t${m.to.column}`
      : m.to.kind === "foundation"
        ? `f${m.to.index}`
        : "w";
  return `move:${fromKey}-${m.fromTableauStart ?? "x"}->${toKey}`;
}

/**
 * Все допустимые ходы: сначала переносы карт, в конце — переворот колоды (если возможен).
 * Так подсказка предпочитает реальный перенос, а не только колоду.
 */
export function findAvailableMoves(state: GameState): HintMove[] {
  const wordsMap = buildWordsMapFromState(state);
  const moves: HintMove[] = [];
  const seen = new Set<string>();

  const tryAddMove = (m: HintMove) => {
    if (m.type !== "move") return;
    const k = moveKey(m);
    if (seen.has(k)) return;
    if (moveStack(state, m.from, m.fromTableauStart, m.to, wordsMap)) {
      seen.add(k);
      moves.push(m);
    }
  };

  const tableauTargets: PileRef[] = Array.from({ length: 7 }, (_, column) => ({
    kind: "tableau" as const,
    column,
  }));
  const foundationTargets: PileRef[] = [0, 1, 2, 3].map(index => ({
    kind: "foundation" as const,
    index,
  }));

  if (state.waste.length > 0) {
    const from: PileRef = { kind: "waste" };
    for (const to of [...tableauTargets, ...foundationTargets]) {
      tryAddMove({ type: "move", from, to });
    }
  }

  for (let col = 0; col < 7; col++) {
    const column = state.tableau[col];
    for (let start = 0; start < column.length; start++) {
      if (!column[start].isOpen) continue;
      const from: PileRef = { kind: "tableau", column: col };
      for (const to of [...tableauTargets, ...foundationTargets]) {
        if (to.kind === "tableau" && to.column === col) continue;
        tryAddMove({ type: "move", from, fromTableauStart: start, to });
      }
    }
  }

  if (drawFromDeck(state)) {
    moves.push({ type: "draw" });
  }

  return moves;
}

/** Первый ход: перенос, если есть, иначе переворот колоды. */
export function findFirstHint(state: GameState): HintMove | null {
  const all = findAvailableMoves(state);
  const firstMove = all.find(m => m.type === "move");
  if (firstMove) return firstMove;
  return all.find(m => m.type === "draw") ?? null;
}
