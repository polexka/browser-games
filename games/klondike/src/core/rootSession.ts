import type { GameState } from "./game";
import { cloneGameState } from "./game";
import type { PlayingGameState } from "./klondike";
import { clonePlayingState } from "./klondike";
import type { PlayingCard } from "../entities/PlayingCard";
import { FOUNDATION_SUITS } from "../entities/PlayingCard";

/**
 * Сессия в приложении: слова или классические карты.
 * meta (ходы и время) разбирает features/playingSession: в старых сохранениях её нет.
 */
export type RootSession =
  | { kind: "words"; state: GameState }
  | { kind: "playing"; state: PlayingGameState; meta?: unknown };

export type WordsSession = Extract<RootSession, { kind: "words" }>;

export function cloneRootSession(s: RootSession): RootSession {
  if (s.kind === "words") {
    return { kind: "words", state: cloneGameState(s.state) };
  }
  return { ...s, state: clonePlayingState(s.state) };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function isWordCard(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.word)) return false;
  const { id, text, category, associations, tags } = value.word;
  return (
    typeof value.id === "string" &&
    typeof value.isOpen === "boolean" &&
    typeof id === "number" &&
    typeof text === "string" &&
    typeof category === "string" &&
    Array.isArray(associations) &&
    Array.isArray(tags) &&
    tags.every(tag => typeof tag === "string")
  );
}

function isPlayingCard(value: unknown): value is PlayingCard {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.isOpen === "boolean" &&
    FOUNDATION_SUITS.some(suit => suit === value.suit) &&
    Number.isInteger(value.rank) &&
    Number(value.rank) >= 1 &&
    Number(value.rank) <= 13
  );
}

/** Все карты партии одним списком или null, если стопки устроены неправильно. */
function collectCards(state: Record<string, unknown>): unknown[] | null {
  const { tableau, deck, waste, foundations } = state;
  if (!Array.isArray(tableau) || tableau.length !== 7) return null;
  if (!Array.isArray(foundations) || foundations.length !== 4) return null;
  const piles: unknown[] = [...tableau, ...foundations, deck, waste];
  return piles.every(pile => Array.isArray(pile)) ? piles.flat() : null;
}

/** Проверяет данные из хранилища целиком: по битой партии игра не сможет отрисоваться. */
export function isRootSession(value: unknown): value is RootSession {
  if (!isRecord(value) || !isRecord(value.state)) return false;
  const cards = collectCards(value.state);
  if (!cards) return false;

  if (value.kind === "words") {
    const { mode, wasteAnchorCategory, categoryWordCounts } = value.state;
    return (
      mode === "category_aces" &&
      (wasteAnchorCategory === null || typeof wasteAnchorCategory === "string") &&
      (categoryWordCounts === null || isRecord(categoryWordCounts)) &&
      cards.every(isWordCard)
    );
  }
  if (value.kind === "playing") {
    return (
      cards.length === 52 &&
      cards.every(isPlayingCard) &&
      new Set(cards.map(card => `${card.suit}-${card.rank}`)).size === 52 &&
      new Set(cards.map(card => card.id)).size === 52
    );
  }
  return false;
}
