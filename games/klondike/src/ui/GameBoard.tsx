import React, { useCallback, useMemo, useRef, useState } from "react";
import type { GameState, PileRef } from "../core/game";
import { buildWordsMapFromState, isValidTableauRun } from "../core/game";
import { CardView } from "./CardView";
import { computeStackOffsets } from "./stackLayout";
import { useTranslation } from "react-i18next";

type DragSession = {
  from: PileRef;
  fromTableauStart?: number;
  cards: { id: string }[];
  pointerId: number;
  grabX: number;
  grabY: number;
};

function parsePileTarget(el: Element | null): PileRef | null {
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
  state: GameState;
  onDraw: () => void;
  /** Попытка хода; движок и undo — в родителе. */
  onApplyMove: (from: PileRef, fromTableauStart: number | undefined, to: PileRef) => void;
};

function hideTagsForMode(mode: GameState["mode"]): boolean {
  return mode === "category_aces";
}

/**
 * Поле: колода, сброс, фундаменты, 7 колонок; перетаскивание через pointer events + window.
 */
type DragUi = {
  session: DragSession;
  x: number;
  y: number;
};

export const GameBoard: React.FC<Props> = ({ state, onDraw, onApplyMove }) => {
  const { t } = useTranslation();
  const wordsMap = useMemo(() => buildWordsMapFromState(state), [state]);
  const [drag, setDrag] = useState<DragUi | null>(null);

  const detachGlobalListeners = useRef<(() => void) | null>(null);

  const cleanupDrag = useCallback(() => {
    detachGlobalListeners.current?.();
    detachGlobalListeners.current = null;
    setDrag(null);
  }, []);

  const attachGlobalListeners = useCallback(
    (session: DragSession) => {
      const pid = session.pointerId;

      const onMove = (e: PointerEvent) => {
        if (e.pointerId !== pid) return;
        e.preventDefault();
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
        const target = parsePileTarget(el);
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
      attachGlobalListeners(session);
    },
    [attachGlobalListeners]
  );

  const onTableauPointerDown = useCallback(
    (col: number, cardIndex: number, e: React.PointerEvent) => {
      if (e.button !== 0) return;
      const colCards = state.tableau[col];
      const card = colCards[cardIndex];
      if (!card?.isOpen) return;
      let dragStart = cardIndex;

      if (state.mode === "category_aces" && card.word.wordKind === "category_ace") {
        let i = cardIndex - 1;
        while (i >= 0) {
          const c = colCards[i];
          if (!c.isOpen) break;
          if (c.word.wordKind === "category_ace") break;
          if (c.word.category !== card.word.category) break;
          i--;
        }
        dragStart = i + 1;
      }

      if (!isValidTableauRun(colCards, dragStart, wordsMap, state.mode)) return;

      const slice = colCards.slice(dragStart);
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      beginDrag(
        {
          from: { kind: "tableau", column: col },
          fromTableauStart: dragStart,
          cards: slice.map(c => ({ id: c.id })),
          pointerId: e.pointerId,
          grabX: e.clientX - rect.left,
          grabY: e.clientY - rect.top,
        },
        e.clientX,
        e.clientY
      );
    },
    [state.tableau, state.mode, wordsMap, beginDrag]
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
            <CardView
              card={full}
              stackOffset={0}
              layout={topGhost ? "full" : "peek"}
              hideTags={hideTagsForMode(state.mode)}
              className="card--ghost"
            />
          </div>
        );
      })}
    </div>
  ) : null;

  return (
    <div className="game-board">
      {ghost}

      <section className="top-row" aria-label={t("board.top_row")}>
        <div className="stock-group">
          <button
            type="button"
            className="pile pile-deck"
            data-pile="deck"
            onClick={onDraw}
            aria-label={t("board.words.deck_draw")}
          >
            <div className="pile__label">{t("board.deck")}</div>
            <div className="card-slot">
              {state.deck.length > 0 ? (
                <div className="card card-back card--mini" />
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
                <CardView
                  card={state.waste[state.waste.length - 1]}
                  hideTags={hideTagsForMode(state.mode)}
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

        <div className="foundations" aria-label={t("board.foundation")}>
          {state.foundations.map((pile, i) => {
            const topCard = pile[pile.length - 1];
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
                    <div className="foundation-placeholder">{i + 1}</div>
                  ) : (
                    <CardView
                      key={topCard.id}
                      card={topCard}
                      hideTags={hideTagsForMode(state.mode)}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="tableau" aria-label={t("board.columns")}>
        {state.tableau.map((column, colIndex) => {
          const offsets = computeStackOffsets(column);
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
                style={{ minHeight: colH }}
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
                    <CardView
                      key={card.id}
                      card={card}
                      stackOffset={offset}
                      layout={card.isOpen ? layout : "full"}
                      hideTags={hideTagsForMode(state.mode)}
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
