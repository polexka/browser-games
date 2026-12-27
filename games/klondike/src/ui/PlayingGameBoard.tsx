import React, { useCallback, useRef, useState } from "react";
import type { PlayingGameState, PlayingPileRef } from "../core/klondike";
import { isValidPlayingTableauRun } from "../core/klondike";
import { FOUNDATION_SUITS, playingColor } from "../entities/PlayingCard";
import { computeStackOffsets, fitStackSteps } from "./stackLayout";
import { useStackRoom } from "./useStackRoom";
import { PlayingCardView } from "./PlayingCardView";
import { useTranslation } from "react-i18next";

type DragSession = {
  from: PlayingPileRef;
  fromTableauStart?: number;
  cards: { id: string }[];
  pointerId: number;
  grabX: number;
  grabY: number;
};

function parsePlayingPileTarget(el: Element | null): PlayingPileRef | null {
  let node: HTMLElement | null = el as HTMLElement | null;
  while (node) {
    const tag = node.dataset?.pile;
    if (tag?.startsWith("tableau:")) {
      const n = Number(tag.split(":")[1]);
      if (!Number.isNaN(n)) return { kind: "tableau", column: n };
    }
    if (tag?.startsWith("foundation:")) {
      const n = Number(tag.split(":")[1]);
      if (!Number.isNaN(n)) return { kind: "foundation", index: n };
    }
    node = node.parentElement;
  }
  return null;
}

type Props = {
  state: PlayingGameState;
  onDraw: () => void;
  onApplyMove: (
    from: PlayingPileRef,
    fromStart: number | undefined,
    to: PlayingPileRef
  ) => void;
};

/** Зона у края колонок, где перетаскивание прокручивает их, если они не поместились. */
const SCROLL_EDGE = 28;
const SCROLL_STEP = 5;

type DragUi = { session: DragSession; x: number; y: number };

export const PlayingGameBoard: React.FC<Props> = ({ state, onDraw, onApplyMove }) => {
  const { t } = useTranslation();
  const [drag, setDrag] = useState<DragUi | null>(null);
  const detachGlobalListeners = useRef<(() => void) | null>(null);

  const tableauRef = useRef<HTMLElement>(null);
  const stackRoom = useStackRoom(tableauRef);

  const cleanupDrag = useCallback(() => {
    detachGlobalListeners.current?.();
    detachGlobalListeners.current = null;
    setDrag(null);
  }, []);

  const attachGlobalListeners = useCallback(
    (session: DragSession, startY: number) => {
      const pid = session.pointerId;
      let pointerY = startY;
      const scrollTimer = window.setInterval(() => {
        const el = tableauRef.current;
        if (!el || Math.abs(pointerY - startY) < 8) return;
        const { top, bottom } = el.getBoundingClientRect();
        if (pointerY > bottom - SCROLL_EDGE) el.scrollTop += SCROLL_STEP;
        else if (pointerY < top + SCROLL_EDGE) el.scrollTop -= SCROLL_STEP;
      }, 16);
      const onMove = (e: PointerEvent) => {
        if (e.pointerId !== pid) return;
        e.preventDefault();
        pointerY = e.clientY;
        setDrag(prev =>
          prev && prev.session.pointerId === pid
            ? { ...prev, x: e.clientX, y: e.clientY }
            : prev
        );
      };
      const onUp = (e: PointerEvent) => {
        if (e.pointerId !== pid) return;
        cleanupDrag();
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const target = parsePlayingPileTarget(el);
        if (!target || target.kind === "waste") return;
        if (
          session.from.kind === "tableau" &&
          target.kind === "tableau" &&
          target.column === session.from.column
        ) {
          return;
        }
        onApplyMove(session.from, session.fromTableauStart, target);
      };
      window.addEventListener("pointermove", onMove, { passive: false });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
      detachGlobalListeners.current = () => {
        window.clearInterval(scrollTimer);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
      };
    },
    [cleanupDrag, onApplyMove]
  );

  const beginDrag = useCallback(
    (session: DragSession, clientX: number, clientY: number) => {
      setDrag({ session, x: clientX, y: clientY });
      attachGlobalListeners(session, clientY);
    },
    [attachGlobalListeners]
  );

  const onTableauPointerDown = useCallback(
    (col: number, cardIndex: number, e: React.PointerEvent) => {
      if (e.button !== 0) return;
      const colCards = state.tableau[col];
      const card = colCards[cardIndex];
      if (!card?.isOpen) return;
      if (!isValidPlayingTableauRun(colCards, cardIndex)) return;
      const slice = colCards.slice(cardIndex);
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      beginDrag(
        {
          from: { kind: "tableau", column: col },
          fromTableauStart: cardIndex,
          cards: slice.map(c => ({ id: c.id })),
          pointerId: e.pointerId,
          grabX: e.clientX - rect.left,
          grabY: e.clientY - rect.top,
        },
        e.clientX,
        e.clientY
      );
    },
    [state.tableau, beginDrag]
  );

  const onWastePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      if (state.waste.length === 0) return;
      const card = state.waste[state.waste.length - 1];
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      beginDrag(
        {
          from: { kind: "waste" },
          cards: [{ id: card.id }],
          pointerId: e.pointerId,
          grabX: e.clientX - rect.left,
          grabY: e.clientY - rect.top,
        },
        e.clientX,
        e.clientY
      );
    },
    [state.waste, beginDrag]
  );

  const ghost = drag ? (
    <div
      className="drag-ghost"
      style={{
        left: drag.x - drag.session.grabX,
        top: drag.y - drag.session.grabY,
      }}
      aria-hidden
    >
      {drag.session.cards.map((ref, i) => {
        const full =
          drag.session.from.kind === "tableau"
            ? state.tableau[drag.session.from.column].find(c => c.id === ref.id)
            : state.waste.find(c => c.id === ref.id);
        if (!full) return null;
        const topGhost = i === drag.session.cards.length - 1;
        return (
          <div key={ref.id} className="drag-ghost__layer" style={{ top: i * 16 }}>
            <PlayingCardView
              card={full}
              stackOffset={0}
              layout={topGhost ? "full" : "peek"}
              className="card--ghost"
            />
          </div>
        );
      })}
    </div>
  ) : null;

  const suitSymbols: Record<string, string> = {
    spades: "♠",
    hearts: "♥",
    diamonds: "♦",
    clubs: "♣",
  };

  return (
    <div className="game-board game-board--playing">
      {ghost}
      <section className="top-row" aria-label={t("board.top_row")}>
        <div className="stock-group">
          <button
            type="button"
            className="pile pile-deck"
            data-pile="deck"
            onClick={onDraw}
            aria-label={t("board.deck")}
          >
            <div className="pile__label">{t("board.deck")}</div>
            <div className="card-slot">
              {state.deck.length > 0 ? (
                <div className="card card-back playing-card-back card--mini" />
              ) : (
                <div className="card-slot__empty">↻</div>
              )}
            </div>
            <span className="pile__count">{state.deck.length}</span>
          </button>
          <div className="pile pile-waste" data-pile="waste" aria-label={t("board.waste")}>
            <div className="pile__label">{t("board.waste")}</div>
            <div className="card-slot">
              {state.waste.length > 0 ? (
                <PlayingCardView
                  card={state.waste[state.waste.length - 1]}
                  className={
                    drag?.session.from.kind === "waste" ? "card--drag-source" : ""
                  }
                  onPointerDown={onWastePointerDown}
                />
              ) : (
                <div className="card-slot__empty" />
              )}
            </div>
          </div>
        </div>
        <div className="foundations" aria-label={t("board.klondike.foundation_by_suit")}>
          {state.foundations.map((pile, i) => {
            const topCard = pile[pile.length - 1];
            const suit = FOUNDATION_SUITS[i];
            return (
              <div
                key={i}
                className="pile pile-foundation"
                data-pile={`foundation:${i}`}
              >
                <div
                  className="card-slot card-slot--foundation card-slot--stack"
                  style={{ minHeight: "var(--card-h)" }}
                >
                  {!topCard ? (
                    <div
                      className={`foundation-placeholder foundation-placeholder--suit playing-suit-label playing-suit-label--${playingColor(suit)}`}
                    >
                      {suitSymbols[suit]}
                    </div>
                  ) : (
                    <PlayingCardView key={topCard.id} card={topCard} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <section ref={tableauRef} className="tableau" aria-label={t("board.columns")}>
        {state.tableau.map((column, colIndex) => {
          const steps = fitStackSteps(column, stackRoom);
          const offsets = computeStackOffsets(column, steps.open, steps.closed);
          const colH =
            offsets.length === 0
              ? "var(--card-h)"
              : `calc(${offsets[offsets.length - 1]}px + var(--card-h))`;
          return (
            <div
              key={colIndex}
              className="tableau-column"
              data-pile={`tableau:${colIndex}`}
            >
              <div
                className="tableau-column__inner"
                style={{ minHeight: colH, "--open-step": `${steps.open}px` } as React.CSSProperties}
              >
                {column.map((card, idx) => {
                  const offset = offsets[idx];
                  const isTop = idx === column.length - 1;
                  const layout =
                    card.isOpen && !isTop ? ("peek" as const) : ("full" as const);
                  const st = drag?.session;
                  const isDragSource =
                    st?.from.kind === "tableau" &&
                    st.from.column === colIndex &&
                    st.fromTableauStart !== undefined &&
                    idx >= st.fromTableauStart;
                  return (
                    <PlayingCardView
                      key={card.id}
                      card={card}
                      stackOffset={offset}
                      layout={card.isOpen ? layout : "full"}
                      className={isDragSource ? "card--drag-source" : ""}
                      onPointerDown={e => onTableauPointerDown(colIndex, idx, e)}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
