import type { Word } from "../data/words";

export type Card = {
  id: string;
  word: Word;
  isOpen: boolean;
};