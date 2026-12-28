import type { PlayingGameState, PlayingPileRef } from "../core/klondike";
import { drawFromPlayingDeck, movePlayingStack } from "../core/klondike";

export type PlayingHintMove =
  | { type: "draw" }
  | {
      type: "move";
      from: PlayingPileRef;
      fromTableauStart?: number;
      to: PlayingPileRef;
    };

const COLUMNS: PlayingPileRef[] = Array.from({ length: 7 }, (_, column) => ({
  kind: "tableau" as const,
  column,
}));
const FOUNDATIONS: PlayingPileRef[] = [0, 1, 2, 3].map(index => ({
  kind: "foundation" as const,
  index,
}));

type Source = { from: PlayingPileRef; fromTableauStart?: number };

/**
 * Перенос, который продвигает партию. Перекладывание без пользы и возврат карты из дома
 * не предлагаются, поэтому подсказка не ходит по кругу.
 */
function findUsefulMove(state: PlayingGameState): PlayingHintMove | null {
  const { tableau, waste } = state;

  const findMove = (sources: Source[], targets: PlayingPileRef[]): PlayingHintMove | null => {
    for (const { from, fromTableauStart } of sources) {
      const to = targets.find(
        target =>
          !(from.kind === "tableau" && target.kind === "tableau" && from.column === target.column) &&
          movePlayingStack(state, from, fromTableauStart, target)
      );
      if (to) return { type: "move", from, fromTableauStart, to };
    }
    return null;
  };

  const wasteTop: Source[] = waste.length > 0 ? [{ from: { kind: "waste" } }] : [];
  const columnTops: Source[] = [];
  const revealing: Source[] = [];
  const freeing: Source[] = [];
  const uncovering: Source[] = [];

  // Свободная колонка нужна, только если есть король, который можно на неё положить.
  const kingWaits =
    waste.at(-1)?.rank === 13 ||
    tableau.some(col => col.some((card, i) => i > 0 && card.isOpen && card.rank === 13));

  tableau.forEach((col, column) => {
    if (col.length === 0) return;
    const from: PlayingPileRef = { kind: "tableau", column };
    columnTops.push({ from, fromTableauStart: col.length - 1 });

    const firstOpen = col.findIndex(card => card.isOpen);
    if (firstOpen > 0) revealing.push({ from, fromTableauStart: firstOpen });
    else if (kingWaits && col[0].rank !== 13) freeing.push({ from, fromTableauStart: 0 });

    // Перенос хвоста, после которого открывшаяся карта сразу уходит в дом.
    for (let start = Math.max(firstOpen, 0) + 1; start < col.length; start++) {
      const card = col[start - 1];
      if (state.foundations.some(pile => pile.at(-1)?.suit === card.suit && pile.length === card.rank - 1)) {
        uncovering.push({ from, fromTableauStart: start });
      }
    }
  });

  return (
    findMove([...columnTops, ...wasteTop], FOUNDATIONS) ??
    findMove(revealing, COLUMNS) ??
    findMove(wasteTop, COLUMNS) ??
    findMove(freeing, COLUMNS) ??
    findMove(uncovering, COLUMNS)
  );
}

/** Даст ли полезный ход хоть одна карта, до которой можно долистать колоду. */
function drawingHelps(state: PlayingGameState): boolean {
  let current = state;
  // Второй переворот означает, что полный круг пройден: при сдаче по три первый круг начат с середины.
  for (let recycles = 0; recycles < 2; ) {
    if (current.deck.length === 0) recycles++;
    const next = drawFromPlayingDeck(current);
    if (!next) return false;
    if (findUsefulMove(next)) return true;
    current = next;
  }
  return false;
}

/** Полезный перенос, иначе колода, если она к нему ведёт, иначе null: полезных ходов нет. */
export function findFirstPlayingHint(state: PlayingGameState): PlayingHintMove | null {
  return findUsefulMove(state) ?? (drawingHelps(state) ? { type: "draw" } : null);
}
