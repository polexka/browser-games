import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import type { GameState, PileRef } from "../core/game";
import {
  buildWordsMapFromState,
  checkWin,
  drawFromDeck,
  initGame,
  moveStack,
} from "../core/game";
import {
  checkPlayingWin,
  drawFromPlayingDeck,
  initKlondike,
  movePlayingStack,
} from "../core/klondike";
import type { RootSession } from "../core/rootSession";
import type { PlayingPileRef } from "../core/klondike";
import { getWordsForLang, localizeWord, normalizeLang } from "../data/words";
import { findFirstHint } from "../features/hints";
import { findFirstPlayingHint } from "../features/playingHints";
import { loadProgress, saveProgress } from "../features/progress";
import {
  clearUndoStack,
  popUndo,
  pushUndoSnapshot,
  undoStackSize,
} from "../features/undo";
import { Controls } from "./Controls";
import { GameBoard } from "./GameBoard";
import { PlayingGameBoard } from "./PlayingGameBoard";
import { RulesModal } from "./RulesModal";
import { useTranslation } from "react-i18next";
import { GAME_BUILD_VARIANT } from "../config/gameVariant";
import type { Card } from "../entities/Card";
import { FOUNDATION_SUITS } from "../entities/PlayingCard";
import { WinCelebration } from "./WinCelebration";

/** Слова партии на текущем языке: сама партия хранит их на языке раздачи. */
function localizeWordsState(state: GameState, lang: string): GameState {
  const localize = (card: Card): Card => ({ ...card, word: localizeWord(card.word, lang) });
  return {
    ...state,
    tableau: state.tableau.map(col => col.map(localize)),
    deck: state.deck.map(localize),
    waste: state.waste.map(localize),
    foundations: state.foundations.map(pile => pile.map(localize)),
  };
}

export const App = () => {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeLang(i18n.resolvedLanguage);

  const [session, setSession] = useState<RootSession>(() => {
    const saved = loadProgress();
    if (saved) return saved;
    if (GAME_BUILD_VARIANT === "klondike") {
      return { kind: "playing", state: initKlondike() };
    }
    return { kind: "words", state: initGame(getWordsForLang(activeLang), "category_aces") };
  });
  const [rulesOpen, setRulesOpen] = useState(false);
  const [, bumpUndoUi] = useReducer((x: number) => x + 1, 0);

  useEffect(() => saveProgress(session), [session]);

  const won = useMemo(() => {
    if (session.kind === "words") return checkWin(session.state);
    return checkPlayingWin(session.state);
  }, [session]);

  const canUndo = undoStackSize() > 0;

  const applyDrawWords = useCallback(() => {
    setSession(s => {
      if (s.kind !== "words") return s;
      const n = drawFromDeck(s.state);
      if (!n) return s;
      pushUndoSnapshot(s);
      return { kind: "words", state: n };
    });
    bumpUndoUi();
  }, []);

  const applyDrawPlaying = useCallback(() => {
    setSession(s => {
      if (s.kind !== "playing") return s;
      const n = drawFromPlayingDeck(s.state);
      if (!n) return s;
      pushUndoSnapshot(s);
      return { kind: "playing", state: n };
    });
    bumpUndoUi();
  }, []);

  const applyMoveWords = useCallback(
    (from: PileRef, fromStart: number | undefined, to: PileRef) => {
      setSession(s => {
        if (s.kind !== "words") return s;
        const m = buildWordsMapFromState(s.state);
        const n = moveStack(s.state, from, fromStart, to, m);
        if (!n) return s;
        pushUndoSnapshot(s);
        return { kind: "words", state: n };
      });
      bumpUndoUi();
    },
    []
  );

  const applyMovePlaying = useCallback(
    (from: PlayingPileRef, fromStart: number | undefined, to: PlayingPileRef) => {
      setSession(s => {
        if (s.kind !== "playing") return s;
        const n = movePlayingStack(s.state, from, fromStart, to);
        if (!n) return s;
        pushUndoSnapshot(s);
        return { kind: "playing", state: n };
      });
      bumpUndoUi();
    },
    []
  );

  const onRestart = useCallback(() => {
    clearUndoStack();
    bumpUndoUi();
    setSession(s => {
      if (s.kind === "words") {
        return {
          kind: "words",
          state: initGame(getWordsForLang(activeLang), s.state.mode),
        };
      }
      return { kind: "playing", state: initKlondike() };
    });
  }, [activeLang]);

  const onUndo = useCallback(() => {
    const prev = popUndo();
    if (prev) {
      setSession(prev);
      bumpUndoUi();
    }
  }, []);

  const onHint = useCallback(() => {
    setSession(s => {
      if (s.kind === "words") {
        const h = findFirstHint(s.state);
        if (!h) return s;
        pushUndoSnapshot(s);
        if (h.type === "draw") {
          return { kind: "words", state: drawFromDeck(s.state) ?? s.state };
        }
        const m = buildWordsMapFromState(s.state);
        return {
          kind: "words",
          state: moveStack(s.state, h.from, h.fromTableauStart, h.to, m) ?? s.state,
        };
      }
      const h = findFirstPlayingHint(s.state);
      if (!h) return s;
      pushUndoSnapshot(s);
      if (h.type === "draw") {
        return { kind: "playing", state: drawFromPlayingDeck(s.state) ?? s.state };
      }
      return {
        kind: "playing",
        state:
          movePlayingStack(s.state, h.from, h.fromTableauStart, h.to) ?? s.state,
      };
    });
    bumpUndoUi();
  }, []);

  const onDevAutoWin = useCallback(() => {
    setSession(s => {
      if (s.kind === "words") {
        return {
          kind: "words",
          state: {
            ...s.state,
            deck: [],
            waste: [],
            tableau: [[], [], [], [], [], [], []],
            foundations: [[], [], [], []],
            wasteAnchorCategory: null,
          },
        };
      }

      return {
        kind: "playing",
        state: {
          tableau: [[], [], [], [], [], [], []],
          deck: [],
          waste: [],
          foundations: FOUNDATION_SUITS.map(suit =>
            Array.from({ length: 13 }, (_, i) => ({
              id: `dev-win-${suit}-${i + 1}`,
              suit,
              rank: i + 1,
              isOpen: true,
            }))
          ),
        },
      };
    });
    clearUndoStack();
    bumpUndoUi();
  }, []);

  const screenTitle =
    session.kind === "words"
      ? t("game_title_word_solitaire")
      : t("game_title_word_klondike");
  const winMessage =
    session.kind === "words"
      ? session.state.mode === "category_aces"
        ? t("win.words_category_aces")
        : t("win.words_default")
      : t("win.klondike");

  useEffect(() => {
    document.documentElement.lang = activeLang;
    document.title = screenTitle;
  }, [activeLang, screenTitle]);

  return (
    <div className="app">
      <Controls
        screenTitle={screenTitle}
        onRestart={onRestart}
        onUndo={onUndo}
        onHint={onHint}
        onOpenRules={() => setRulesOpen(true)}
        onDevAutoWin={onDevAutoWin}
        undoDisabled={!canUndo}
        won={won}
      />
      {session.kind === "words" ? (
        <GameBoard
          state={localizeWordsState(session.state, activeLang)}
          onDraw={applyDrawWords}
          onApplyMove={applyMoveWords}
        />
      ) : (
        <PlayingGameBoard
          state={session.state}
          onDraw={applyDrawPlaying}
          onApplyMove={applyMovePlaying}
        />
      )}
      <WinCelebration open={won} kind={session.kind} message={winMessage} />
      <RulesModal
        open={rulesOpen}
        variant={GAME_BUILD_VARIANT}
        onClose={() => setRulesOpen(false)}
      />
    </div>
  );
};
