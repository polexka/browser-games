export type Suit = "spades" | "hearts" | "diamonds" | "clubs";

/** 1 = туз … 13 = король */
export type PlayingCard = {
  id: string;
  suit: Suit;
  rank: number;
  isOpen: boolean;
};

export const FOUNDATION_SUITS: Suit[] = ["spades", "hearts", "diamonds", "clubs"];

export function playingColor(suit: Suit): "red" | "black" {
  return suit === "hearts" || suit === "diamonds" ? "red" : "black";
}
