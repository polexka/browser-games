import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PlayingGameState, PlayingPileRef } from "../core/klondike";
import {
  findAutoFinishMove,
  findFoundationFor,
  isValidPlayingTableauRun,
} from "../core/klondike";
import type { PlayingHintMove } from "../features/playingHints";
import type { PlayingCard } from "../entities/PlayingCard";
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
  /** Подсвеченный ход: карты, место для них или колода. */
  hint: PlayingHintMove | null;
  message: string | null;
  /** Партия выиграна или собирается сама: карты не берутся. */
  locked: boolean;
  autoFinishing: boolean;
  /** Есть, когда партию можно собрать автоматически. */
  onAutoFinish?: () => void;
};

/** Меньше этого сдвига касание считается нажатием, а не перетаскиванием. */
const TAP_SLOP = 8;
const DOUBLE_TAP_MS = 400;
const AUTO_STEP_MS = 110;
const FLIGHT_MS = 220;
/** Сколько верхних карт сброса видно при сдаче по три. */
const WASTE_FAN = 3;

/** Зона у края колонок, где перетаскивание прокручивает их, если они не поместились. */
const SCROLL_EDGE = 28;
const SCROLL_STEP = 5;

type DragUi = { session: DragSession; x: number; y: number };

const isSamePile = (a: PlayingPileRef, b: PlayingPileRef) =>
  a.kind === b.kind &&
  (a.kind !== "tableau" || a.column === (b as typeof a).column) &&
  (a.kind !== "foundation" || a.index === (b as typeof a).index);

export const PlayingGameBoard: React.FC<Props> = ({
  state,
  onDraw,
  onApplyMove,
  hint,
  message,
  locked,
  autoFinishing,
  onAutoFinish,
}) => {
  const { t } = useTranslation();
  const [drag, setDrag] = useState<DragUi | null>(null);
  const detachGlobalListeners = useRef<(() => void) | null>(null);

  const tableauRef = useRef<HTMLElement>(null);
  const stackRoom = useStackRoom(tableauRef);

  const boardRef = useRef<HTMLDivElement>(null);
  const lastTap = useRef<{ cardId: string; time: number } | null>(null);
  const flight = useRef<{ cardId: string; rect: DOMRect } | null>(null);

  const findCardEl = (cardId: string) =>
    boardRef.current?.querySelector(`[data-card="${CSS.escape(cardId)}"]`);

  /** Отправляет верхнюю карту в дом; откуда она вылетит, запоминаем до хода. */
  const sendToFoundation = useCallback(
    (from: PlayingPileRef, to: PlayingPileRef, cardId: string) => {
      const rect = findCardEl(cardId)?.getBoundingClientRect();
      flight.current = rect ? { cardId, rect } : null;
      onApplyMove(from, undefined, to);
    },
    [onApplyMove]
  );

  useLayoutEffect(() => {
    const start = flight.current;
    flight.current = null;
    if (!start || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = findCardEl(start.cardId);
    if (!el) return;
    const end = el.getBoundingClientRect();
    el.animate(
      [
        {
          transform: `translate(${start.rect.left - end.left}px, ${start.rect.top - end.top}px)`,
        },
        { transform: "none" },
      ],
      { duration: FLIGHT_MS, easing: "ease-out" }
    );
  }, [state]);

  useEffect(() => {
    if (!autoFinishing) return;
    const id = window.setTimeout(() => {
      const move = findAutoFinishMove(state);
      if (move) sendToFoundation(move.from, move.to, move.card.id);
    }, AUTO_STEP_MS);
    return () => window.clearTimeout(id);
  }, [autoFinishing, state, sendToFoundation]);

  const cleanupDrag = useCallback(() => {
    detachGlobalListeners.current?.();
    detachGlobalListeners.current = null;
    setDrag(null);
  }, []);

  /** Второе быстрое нажатие на ту же верхнюю карту отправляет её в дом. */
  const onTap = useCallback(
    ({ from, cards }: DragSession) => {
      const time = performance.now();
      const cardId = cards[0].id;
      const previous = lastTap.current;
      lastTap.current = { cardId, time };
      if (cards.length !== 1 || previous?.cardId !== cardId) return;
      if (time - previous.time > DOUBLE_TAP_MS) return;
      lastTap.current = null;
      const to = findFoundationFor(state, from);
      if (to) sendToFoundation(from, to, cardId);
    },
    [state, sendToFoundation]
  );

  const attachGlobalListeners = useCallback(
    (session: DragSession, startX: number, startY: number) => {
      const pid = session.pointerId;
      let pointerY = startY;
      let moved = false;
      const scrollTimer = window.setInterval(() => {
        const el = tableauRef.current;
        if (!el || Math.abs(pointerY - startY) < TAP_SLOP) return;
        const { top, bottom } = el.getBoundingClientRect();
        if (pointerY > bottom - SCROLL_EDGE) el.scrollTop += SCROLL_STEP;
        else if (pointerY < top + SCROLL_EDGE) el.scrollTop -= SCROLL_STEP;
      }, 16);
      const onMove = (e: PointerEvent) => {
        if (e.pointerId !== pid) return;
        e.preventDefault();
        pointerY = e.clientY;
        moved ||= Math.hypot(e.clientX - startX, e.clientY - startY) >= TAP_SLOP;
        setDrag(prev =>
          prev && prev.session.pointerId === pid
            ? { ...prev, x: e.clientX, y: e.clientY }
            : prev
        );
      };
      const onUp = (e: PointerEvent) => {
        if (e.pointerId !== pid) return;
        cleanupDrag();
        if (e.type === "pointercancel") return;
        if (!moved) {
          onTap(session);
          return;
        }
        lastTap.current = null;
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const target = parsePlayingPileTarget(el);
        if (!target || target.kind === "waste") return;
        if (isSamePile(session.from, target)) return;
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
    [cleanupDrag, onApplyMove, onTap]
  );

  const beginDrag = useCallback(
    (session: DragSession, clientX: number, clientY: number) => {
      setDrag({ session, x: clientX, y: clientY });
      attachGlobalListeners(session, clientX, clientY);
    },
    [attachGlobalListeners]
  );

  /** Пока одна карта в руке, второй палец ничего не берёт. */
  const canGrab = useCallback(
    (e: React.PointerEvent) => e.button === 0 && !locked && !detachGlobalListeners.current,
    [locked]
  );

  const onTableauPointerDown = useCallback(
    (col: number, cardIndex: number, e: React.PointerEvent) => {
      if (!canGrab(e)) return;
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
    [state.tableau, canGrab, beginDrag]
  );

  /** Верхняя карта сброса или дома. */
  const onPileTopPointerDown = useCallback(
    (from: PlayingPileRef, card: PlayingCard, e: React.PointerEvent) => {
      if (!canGrab(e)) return;
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      beginDrag(
        {
          from,
          cards: [{ id: card.id }],
          pointerId: e.pointerId,
          grabX: e.clientX - rect.left,
          grabY: e.clientY - rect.top,
        },
        e.clientX,
        e.clientY
      );
    },
    [canGrab, beginDrag]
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
        const { from } = drag.session;
        const pile =
          from.kind === "tableau"
            ? state.tableau[from.column]
            : from.kind === "foundation"
              ? state.foundations[from.index]
              : state.waste;
        const full = pile.find(c => c.id === ref.id);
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

  const drawThree = state.drawCount === 3;
  const wasteCards = state.waste.slice(drawThree ? -WASTE_FAN : -1);
  const hintMove = hint?.type === "move" ? hint : null;
  const isHintTarget = (pile: PlayingPileRef) => !!hintMove && isSamePile(hintMove.to, pile);

  return (
    <div
      ref={boardRef}
      className={`game-board game-board--playing${autoFinishing ? " game-board--finishing" : ""}`}
    >
      {ghost}
      <section className="top-row" aria-label={t("board.top_row")}>
        <div className="stock-group">
          <button
            type="button"
            className="pile pile-deck"
            data-pile="deck"
            onClick={onDraw}
            disabled={locked}
            aria-label={t("board.deck")}
          >
            <div className="pile__label">{t("board.deck")}</div>
            <div className="card-slot">
              {state.deck.length > 0 ? (
                <div
                  className={`card card-back playing-card-back card--mini${hint?.type === "draw" ? " hint-source" : ""}`}
                />
              ) : (
                <div className={`card-slot__empty${hint?.type === "draw" ? " hint-source" : ""}`}>↻</div>
              )}
            </div>
            <span className="pile__count">{state.deck.length}</span>
          </button>
          <div
            className={`pile pile-waste${drawThree ? " pile-waste--fan" : ""}`}
            data-pile="waste"
            role="group"
            aria-label={t("board.waste")}
          >
            <div className="pile__label">{t("board.waste")}</div>
            <div className="card-slot">
              {wasteCards.map((card, i) => {
                const isTop = i === wasteCards.length - 1;
                const classes = [
                  isTop && drag?.session.from.kind === "waste" && "card--drag-source",
                  isTop && hintMove?.from.kind === "waste" && "hint-source",
                  !isTop && "card--covered",
                ];
                return (
                  <div
                    key={card.id}
                    className="waste-card"
                    style={{ "--fan-index": i } as React.CSSProperties}
                  >
                    <PlayingCardView
                      card={card}
                      className={classes.filter(Boolean).join(" ")}
                      onPointerDown={
                        isTop ? e => onPileTopPointerDown({ kind: "waste" }, card, e) : undefined
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
          {onAutoFinish ? (
            <button
              type="button"
              className="btn auto-finish"
              onClick={onAutoFinish}
              aria-label={t("board.klondike.auto_finish_label")}
            >
              {t("board.klondike.auto_finish")}
            </button>
          ) : null}
        </div>
        <div className="foundations" aria-label={t("board.klondike.foundation_by_suit")}>
          {state.foundations.map((pile, i) => {
            const from: PlayingPileRef = { kind: "foundation", index: i };
            const isDragged =
              drag?.session.from.kind === "foundation" && drag.session.from.index === i;
            // Предыдущая карта видна, пока верхнюю уносят или она ещё летит в дом.
            const cards = pile.slice(-2);
            const suit = FOUNDATION_SUITS[i];
            return (
              <div
                key={i}
                className="pile pile-foundation"
                data-pile={`foundation:${i}`}
              >
                <div
                  className={`card-slot card-slot--foundation card-slot--stack${pile.length === 0 && isHintTarget(from) ? " hint-target" : ""}`}
                  style={{ minHeight: "var(--card-h)" }}
                >
                  {pile.length < 2 ? (
                    <div
                      className={`foundation-placeholder foundation-placeholder--suit playing-suit-label playing-suit-label--${playingColor(suit)}`}
                    >
                      {suitSymbols[suit]}
                    </div>
                  ) : null}
                  {cards.map((card, j) => {
                    const isTop = j === cards.length - 1;
                    const classes = [
                      !isTop && "card--covered",
                      isTop && isDragged && "card--drag-source",
                      isTop && isHintTarget(from) && "hint-target",
                    ];
                    return (
                      <PlayingCardView
                        key={card.id}
                        card={card}
                        className={classes.filter(Boolean).join(" ")}
                        onPointerDown={
                          isTop ? e => onPileTopPointerDown(from, card, e) : undefined
                        }
                      />
                    );
                  })}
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
              className={`tableau-column${column.length === 0 && isHintTarget({ kind: "tableau", column: colIndex }) ? " hint-target" : ""}`}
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
                  const isHintSource =
                    hintMove?.from.kind === "tableau" &&
                    hintMove.from.column === colIndex &&
                    idx >= (hintMove.fromTableauStart ?? column.length - 1);
                  const classes = [
                    isDragSource && "card--drag-source",
                    isHintSource && "hint-source",
                    isTop &&
                      isHintTarget({ kind: "tableau", column: colIndex }) &&
                      "hint-target",
                  ];
                  return (
                    <PlayingCardView
                      key={card.id}
                      card={card}
                      stackOffset={offset}
                      layout={card.isOpen ? layout : "full"}
                      className={classes.filter(Boolean).join(" ")}
                      onPointerDown={e => onTableauPointerDown(colIndex, idx, e)}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>
      <div className="board-message" role="status">
        {message}
      </div>
    </div>
  );
};
