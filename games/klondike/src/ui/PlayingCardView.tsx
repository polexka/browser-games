import React from "react";
import type { PlayingCard as PC } from "../entities/PlayingCard";
import { playingColor } from "../entities/PlayingCard";

const RANK_LABELS = [
  "",
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
];

const SUIT_SYM: Record<PC["suit"], string> = {
  spades: "♠",
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
};

type Props = {
  card: PC;
  stackOffset?: number;
  layout?: "full" | "peek";
  className?: string;
  onPointerDown?: (e: React.PointerEvent) => void;
};

export const PlayingCardView: React.FC<Props> = ({
  card,
  stackOffset = 0,
  layout = "full",
  className = "",
  onPointerDown,
}) => {
  const baseStyle: React.CSSProperties = { top: stackOffset };
  const col = playingColor(card.suit) === "red" ? "playing-red" : "playing-black";
  const sym = SUIT_SYM[card.suit];
  const rank = RANK_LABELS[card.rank] ?? "?";

  if (!card.isOpen) {
    return (
      <div
        className={`card card-back playing-card-back ${className}`}
        style={baseStyle}
        data-card={card.id}
        onPointerDown={onPointerDown}
      />
    );
  }

  if (layout === "peek") {
    return (
      <div
        role="button"
        tabIndex={0}
        className={`card playing-card playing-card--peek ${col} ${className}`}
        style={baseStyle}
        data-card={card.id}
        onPointerDown={onPointerDown}
      >
        <div className="playing-card__peek-row">
          <span className="playing-card__peek-rank">{rank}</span>
          <span className="playing-card__peek-suit">{sym}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      className={`card playing-card playing-card--full ${col} ${className}`}
      style={baseStyle}
      data-card={card.id}
      onPointerDown={onPointerDown}
    >
      <div className="playing-card__corner playing-card__corner--tl">
        <span>{rank}</span>
        <span>{sym}</span>
      </div>
      <div className="playing-card__center">{sym}</div>
      <div className="playing-card__corner playing-card__corner--br">
        <span>{rank}</span>
        <span>{sym}</span>
      </div>
    </div>
  );
};
