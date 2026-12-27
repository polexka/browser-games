/**
 * Игровой движок Word Solitaire: раздача, ходы, победа.
 */

import type { Word } from "../data/words";
import { buildCategoryAcesCardWords } from "../data/words";
import type { Card } from "../entities/Card";
import type { GameModeId } from "./gameModes";
import { canStackWords } from "./associations";

export type GameState = {
  tableau: Card[][];
  deck: Card[];
  waste: Card[];
  foundations: Card[][];
  mode: GameModeId;
  wasteAnchorCategory: string | null;
  /**
   * Режим category_aces: сколько обычных слов каждой категории в партии
   * (для полного сбора стопки на фундаменте).
   */
  categoryWordCounts: Record<string, number> | null;
};

export function shuffleDeck<T>(array: T[]): T[] {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function isValidTableauRun(
  column: Card[],
  start: number,
  wordsMap: Map<number, Word>,
  mode: GameModeId
): boolean {
  if (start < 0 || start >= column.length) return false;
  for (let i = start + 1; i < column.length; i++) {
    if (!column[i].isOpen) return false;
    if (mode === "category_aces" && column[i - 1].word.wordKind === "category_ace") {
      return false;
    }
    if (!canStackWords(column[i].word, column[i - 1].word, wordsMap, mode)) {
      return false;
    }
  }
  return true;
}

export const PLAYSET_SIZE = 52;

export type PileRef =
  | { kind: "tableau"; column: number }
  | { kind: "waste" }
  | { kind: "foundation"; index: number };

export function dealCards(deckShuffled: Card[]): {
  tableau: Card[][];
  restDeck: Card[];
} {
  const tableau: Card[][] = Array.from({ length: 7 }, () => []);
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

function makeWordCard(w: Word): Card {
  return {
    id: crypto.randomUUID(),
    word: { ...w, associations: [...w.associations], tags: [...w.tags] },
    isOpen: false,
  };
}

export function initGame(fullLexicon: Word[], mode: GameModeId = "category_aces"): GameState {
  if (mode === "category_aces") {
    const { wordsForCards, aceWords, categoryWordCounts } = buildCategoryAcesCardWords(fullLexicon);
    const wordCards = wordsForCards.map(makeWordCard);
    const aceCards = aceWords.map(w => makeWordCard(w));
    const cards = shuffleDeck([...wordCards, ...aceCards]);
    const { tableau, restDeck } = dealCards(cards);
    return {
      tableau,
      deck: restDeck.map(c => {
        c.isOpen = false;
        return c;
      }),
      waste: [],
      foundations: [[], [], [], []],
      mode,
      wasteAnchorCategory: null,
      categoryWordCounts,
    };
  }

  const subset = shuffleDeck(fullLexicon.filter(w => w.wordKind !== "category_ace")).slice(
    0,
    PLAYSET_SIZE
  );
  const cards: Card[] = subset.map(makeWordCard);
  const deck = shuffleDeck(cards);
  const { tableau, restDeck } = dealCards(deck);

  return {
    tableau,
    deck: restDeck.map(c => {
      c.isOpen = false;
      return c;
    }),
    waste: [],
    foundations: [[], [], [], []],
    mode,
    wasteAnchorCategory: null,
    categoryWordCounts: null,
  };
}

function cloneCard(c: Card): Card {
  return {
    ...c,
    word: {
      ...c.word,
      associations: [...c.word.associations],
      tags: [...c.word.tags],
      wordKind: c.word.wordKind,
    },
  };
}

export function cloneGameState(state: GameState): GameState {
  return {
    tableau: state.tableau.map(col => col.map(cloneCard)),
    deck: state.deck.map(cloneCard),
    waste: state.waste.map(cloneCard),
    foundations: state.foundations.map(f => f.map(cloneCard)),
    mode: state.mode,
    wasteAnchorCategory: state.wasteAnchorCategory,
    categoryWordCounts: state.categoryWordCounts
      ? { ...state.categoryWordCounts }
      : null,
  };
}

export function peekDeckTop(state: GameState): Card | undefined {
  return state.deck[state.deck.length - 1];
}

export function drawFromDeck(state: GameState): GameState | null {
  const next = cloneGameState(state);

  if (next.deck.length === 0) {
    if (next.waste.length === 0) return null;
    const cards = next.waste.reverse().map(c => {
      const x = cloneCard(c);
      x.isOpen = false;
      return x;
    });
    next.deck = cards;
    next.waste = [];
    next.wasteAnchorCategory = null;
    return next;
  }

  if (next.mode !== "category_aces") {
    const card = next.deck.pop()!;
    card.isOpen = true;
    next.waste.push(card);
    return next;
  }

  if (next.waste.length === 0) {
    const card = next.deck.pop()!;
    card.isOpen = true;
    next.waste.push(card);
    next.wasteAnchorCategory = card.word.category;
    return next;
  }

  const anchor =
    next.wasteAnchorCategory ?? next.waste[0]?.word.category ?? null;
  if (anchor) next.wasteAnchorCategory = anchor;

  const maxRot = Math.max(next.deck.length, 1);
  let rotated = 0;
  while (rotated < maxRot && next.deck.length > 0) {
    const top = next.deck[next.deck.length - 1];
    if (top.word.category === anchor) {
      next.deck.pop();
      top.isOpen = true;
      next.waste.push(top);
      return next;
    }
    const c = next.deck.pop()!;
    c.isOpen = false;
    next.deck.unshift(c);
    rotated++;
  }

  const fallback = next.deck.pop()!;
  fallback.isOpen = true;
  next.waste.push(fallback);
  return next;
}

export function canPlaceOn(
  moving: Card,
  targetTop: Card,
  wordsMap: Map<number, Word>,
  mode: GameModeId
): boolean {
  if (
    mode === "category_aces" &&
    targetTop.word.wordKind === "category_ace" &&
    moving.word.wordKind !== "category_ace"
  ) {
    return false;
  }
  return canStackWords(moving.word, targetTop.word, wordsMap, mode);
}

function canMoveClosedCategoryStackToFoundation(
  state: GameState,
  toFoundationIndex: number,
  moving: Card[]
): boolean {
  if (state.mode !== "category_aces") return false;
  if (state.foundations[toFoundationIndex].length !== 0) return false;
  if (moving.length < 2) return false;

  const top = moving[moving.length - 1];
  if (top.word.wordKind !== "category_ace") return false;
  const cat = top.word.category;

  if (moving.some(c => !c.isOpen)) return false;
  if (moving.slice(0, -1).some(c => c.word.wordKind === "category_ace")) return false;
  if (!moving.every(c => c.word.category === cat)) return false;
  return true;
}

function tryClearCategoryAcesFoundations(s: GameState): void {
  if (s.mode !== "category_aces" || !s.categoryWordCounts) return;
  for (let i = 0; i < s.foundations.length; i++) {
    const f = s.foundations[i];
    if (f.length === 0) continue;
    const bottom = f[0].word;
    if (bottom.wordKind !== "category_ace") continue;
    const cat = bottom.category;
    const need = 1 + (s.categoryWordCounts[cat] ?? 0);
    if (f.length !== need) continue;
    if (!f.every(c => c.word.category === cat)) continue;
    s.foundations[i] = [];
  }
}

export function canPlaceOnFoundation(
  state: GameState,
  foundationIndex: number,
  card: Card,
  wordsMap: Map<number, Word>
): boolean {
  const pile = state.foundations[foundationIndex];
  const mode = state.mode;

  if (mode === "category_aces") {
    if (!card.isOpen) return false;
    if (pile.length === 0) {
      return card.word.wordKind === "category_ace";
    }
    const ace = pile[0].word;
    if (ace.wordKind !== "category_ace") return false;
    if (card.word.wordKind === "category_ace") return false;
    return card.word.category === ace.category;
  }

  if (pile.length === 0) return card.isOpen;
  const top = pile[pile.length - 1];
  return card.isOpen && canPlaceOn(card, top, wordsMap, mode);
}

function revealTableauTop(state: GameState, from: PileRef) {
  if (from.kind !== "tableau") return;
  const col = state.tableau[from.column];
  const last = col[col.length - 1];
  if (last) last.isOpen = true;
}

function sliceFromColumn(column: Card[], start: number): Card[] {
  return column.splice(start);
}

export function moveStack(
  state: GameState,
  from: PileRef,
  fromTableauStart: number | undefined,
  to: PileRef,
  wordsMap: Map<number, Word>
): GameState | null {
  const mode = state.mode;
  const next = cloneGameState(state);

  let moving: Card[] = [];

  if (from.kind === "waste") {
    if (next.waste.length === 0) return null;
    moving = [next.waste.pop()!];
    if (next.waste.length === 0) {
      next.wasteAnchorCategory = null;
    }
  } else if (from.kind === "foundation") {
    return null;
  } else {
    const col = next.tableau[from.column];
    const start = fromTableauStart ?? col.length - 1;
    if (start < 0 || start >= col.length) return null;
    if (!col[start].isOpen) return null;
    if (!isValidTableauRun(col, start, wordsMap, mode)) return null;
    moving = sliceFromColumn(col, start);
    revealTableauTop(next, from);
  }

  const bottom = moving[0];

  if (to.kind === "foundation") {
    if (moving.length === 1) {
      if (!canPlaceOnFoundation(next, to.index, bottom, wordsMap)) return null;
      next.foundations[to.index].push(moving[0]);
    } else {
      if (!canMoveClosedCategoryStackToFoundation(next, to.index, moving)) return null;
      const ace = moving[moving.length - 1];
      const wordsOnly = moving.slice(0, -1);
      next.foundations[to.index].push(ace, ...wordsOnly);
    }
    tryClearCategoryAcesFoundations(next);
    return next;
  }

  if (to.kind === "waste") return null;

  const targetCol = next.tableau[to.column];
  if (targetCol.length > 0) {
    const targetTop = targetCol[targetCol.length - 1];
    if (!canPlaceOn(bottom, targetTop, wordsMap, mode)) return null;
  }
  targetCol.push(...moving);
  return next;
}

export const moveCard = moveStack;

export function checkWin(state: GameState): boolean {
  if (state.mode === "category_aces") {
    return (
      state.deck.length === 0 &&
      state.waste.length === 0 &&
      state.tableau.every(col => col.length === 0) &&
      state.foundations.every(f => f.length === 0)
    );
  }
  if (state.deck.length > 0 || state.waste.length > 0) return false;
  if (!state.tableau.every(col => col.length === 0)) return false;
  const onFoundations = state.foundations.reduce((n, f) => n + f.length, 0);
  return onFoundations > 0;
}

export function buildWordsMapFromState(state: GameState): Map<number, Word> {
  const map = new Map<number, Word>();
  const visit = (c: Card) => map.set(c.word.id, c.word);
  state.tableau.forEach(col => col.forEach(visit));
  state.deck.forEach(visit);
  state.waste.forEach(visit);
  state.foundations.forEach(f => f.forEach(visit));
  return map;
}
