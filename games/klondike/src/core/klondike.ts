/**
 * Классический Клондайк: 52 карты, масти, чередование цветов, фундамент по масти от туза.
 */

import type { PlayingCard } from "../entities/PlayingCard";
import { FOUNDATION_SUITS, playingColor } from "../entities/PlayingCard";

export type PlayingGameState = {
  tableau: PlayingCard[][];
  deck: PlayingCard[];
  waste: PlayingCard[];
  foundations: PlayingCard[][];
};

export type PlayingPileRef =
  | { kind: "tableau"; column: number }
  | { kind: "waste" }
  | { kind: "foundation"; index: number };

export function shuffleDeck<T>(array: T[]): T[] {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck(): PlayingCard[] {
  const cards: PlayingCard[] = [];
  for (const suit of FOUNDATION_SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      cards.push({
        id: `${suit}-${rank}-${Math.random().toString(36).slice(2, 7)}`,
        suit,
        rank,
        isOpen: false,
      });
    }
  }
  return cards;
}

function dealPlaying(deckShuffled: PlayingCard[]): {
  tableau: PlayingCard[][];
  restDeck: PlayingCard[];
} {
  const tableau: PlayingCard[][] = Array.from({ length: 7 }, () => []);
  let index = 0;
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const card = deckShuffled[index++];
      card.isOpen = row === col;
      tableau[col].push(card);
    }
  }
  return { tableau, restDeck: deckShuffled.slice(index) };
}

function clonePc(c: PlayingCard): PlayingCard {
  return { ...c };
}

export function clonePlayingState(s: PlayingGameState): PlayingGameState {
  return {
    tableau: s.tableau.map(col => col.map(clonePc)),
    deck: s.deck.map(clonePc),
    waste: s.waste.map(clonePc),
    foundations: s.foundations.map(f => f.map(clonePc)),
  };
}

export function initKlondike(): PlayingGameState {
  const deck = shuffleDeck(buildDeck());
  const { tableau, restDeck } = dealPlaying(deck);
  return {
    tableau,
    deck: restDeck.map(c => {
      const x = clonePc(c);
      x.isOpen = false;
      return x;
    }),
    waste: [],
    foundations: [[], [], [], []],
  };
}

export function isValidPlayingTableauRun(column: PlayingCard[], start: number): boolean {
  if (start < 0 || start >= column.length) return false;
  for (let i = start + 1; i < column.length; i++) {
    if (!column[i].isOpen) return false;
    const upper = column[i];
    const lower = column[i - 1];
    if (playingColor(upper.suit) === playingColor(lower.suit)) return false;
    if (upper.rank !== lower.rank - 1) return false;
  }
  return true;
}

function canPlaceTableau(bottom: PlayingCard, targetTop: PlayingCard): boolean {
  if (playingColor(bottom.suit) === playingColor(targetTop.suit)) return false;
  return bottom.rank === targetTop.rank - 1;
}

function canPlaceFoundation(pileIndex: number, pile: PlayingCard[], card: PlayingCard): boolean {
  const expectedSuit = FOUNDATION_SUITS[pileIndex];
  if (!card.isOpen) return false;
  if (pile.length === 0) {
    return card.suit === expectedSuit && card.rank === 1;
  }
  const top = pile[pile.length - 1];
  return card.suit === expectedSuit && card.suit === top.suit && card.rank === top.rank + 1;
}

function revealTableauTop(state: PlayingGameState, from: PlayingPileRef) {
  if (from.kind !== "tableau") return;
  const col = state.tableau[from.column];
  const last = col[col.length - 1];
  if (last) last.isOpen = true;
}

export function drawFromPlayingDeck(state: PlayingGameState): PlayingGameState | null {
  const next = clonePlayingState(state);
  if (next.deck.length === 0) {
    if (next.waste.length === 0) return null;
    next.deck = next.waste.reverse().map(c => {
      const x = clonePc(c);
      x.isOpen = false;
      return x;
    });
    next.waste = [];
    return next;
  }
  const c = next.deck.pop()!;
  c.isOpen = true;
  next.waste.push(c);
  return next;
}

export function movePlayingStack(
  state: PlayingGameState,
  from: PlayingPileRef,
  fromStart: number | undefined,
  to: PlayingPileRef
): PlayingGameState | null {
  const next = clonePlayingState(state);
  let moving: PlayingCard[] = [];

  if (from.kind === "waste") {
    if (next.waste.length === 0) return null;
    moving = [next.waste.pop()!];
  } else if (from.kind === "foundation") {
    return null;
  } else {
    const col = next.tableau[from.column];
    const start = fromStart ?? col.length - 1;
    if (start < 0 || start >= col.length) return null;
    if (!col[start].isOpen) return null;
    if (!isValidPlayingTableauRun(col, start)) return null;
    moving = col.splice(start);
    revealTableauTop(next, from);
  }

  const bottom = moving[0];

  if (to.kind === "foundation") {
    if (moving.length !== 1) return null;
    const pile = next.foundations[to.index];
    if (!canPlaceFoundation(to.index, pile, bottom)) return null;
    pile.push(bottom);
    return next;
  }

  if (to.kind === "waste") return null;

  const targetCol = next.tableau[to.column];
  if (targetCol.length === 0) {
    if (bottom.rank !== 13) return null;
  } else {
    const targetTop = targetCol[targetCol.length - 1];
    if (!canPlaceTableau(bottom, targetTop)) return null;
  }
  targetCol.push(...moving);
  return next;
}

export function checkPlayingWin(state: PlayingGameState): boolean {
  return (
    state.deck.length === 0 &&
    state.waste.length === 0 &&
    state.tableau.every(c => c.length === 0) &&
    state.foundations.every(f => f.length === 13)
  );
}
