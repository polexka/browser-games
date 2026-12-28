import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import type { GameState, PileRef } from "../core/game";
import {
  buildWordsMapFromState,
  checkWin,
  drawFromDeck,
  initGame,
  moveStack,
} from "../core/game";
import { getWordsForLang, localizeWord, normalizeLang } from "../data/words";
import { findFirstHint } from "../features/hints";
import type { WordsSession } from "../core/rootSession";
import { loadProgress, saveProgress } from "../features/progress";
import {
  clearUndoStack,
  popUndo,
  pushUndoSnapshot,
  undoStackSize,
} from "../features/undo";
import { Controls } from "./Controls";
import { GameBoard } from "./GameBoard";
import { RulesModal } from "./RulesModal";
import { useTranslation } from "react-i18next";
import type { Card } from "../entities/Card";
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

/** Второй вариант игры: пасьянс слов. */
export const WordsGame = () => {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeLang(i18n.resolvedLanguage);

  const [session, setSession] = useState<WordsSession>(() => {
    const saved = loadProgress();
    if (saved?.kind === "words") return saved;
    return { kind: "words", state: initGame(getWordsForLang(activeLang), "category_aces") };
  });
  const [rulesOpen, setRulesOpen] = useState(false);
  const [, bumpUndoUi] = useReducer((x: number) => x + 1, 0);

  useEffect(() => saveProgress(session), [session]);

  const won = useMemo(() => checkWin(session.state), [session]);

  const canUndo = undoStackSize() > 0;

  const applyDrawWords = useCallback(() => {
    setSession(s => {
      const n = drawFromDeck(s.state);
      if (!n) return s;
      pushUndoSnapshot(s);
      return { kind: "words", state: n };
    });
    bumpUndoUi();
  }, []);

  const applyMoveWords = useCallback(
    (from: PileRef, fromStart: number | undefined, to: PileRef) => {
      setSession(s => {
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

  const onRestart = useCallback(() => {
    clearUndoStack();
    bumpUndoUi();
    setSession(s => {
      return {
        kind: "words",
        state: initGame(getWordsForLang(activeLang), s.state.mode),
      };
    });
  }, [activeLang]);

  const onUndo = useCallback(() => {
    const prev = popUndo();
    if (prev?.kind === "words") {
      setSession(prev);
      bumpUndoUi();
    }
  }, []);

  const onHint = useCallback(() => {
    setSession(s => {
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
    });
    bumpUndoUi();
  }, []);

  const onDevAutoWin = useCallback(() => {
    setSession(s => ({
      kind: "words",
      state: {
        ...s.state,
        deck: [],
        waste: [],
        tableau: [[], [], [], [], [], [], []],
        foundations: [[], [], [], []],
        wasteAnchorCategory: null,
      },
    }));
    clearUndoStack();
    bumpUndoUi();
  }, []);

  const screenTitle = t("game_title_word_solitaire");
  const winMessage =
    session.state.mode === "category_aces"
      ? t("win.words_category_aces")
      : t("win.words_default");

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
      <GameBoard
        state={localizeWordsState(session.state, activeLang)}
        onDraw={applyDrawWords}
        onApplyMove={applyMoveWords}
      />
      <WinCelebration open={won} kind="words" message={winMessage} />
      <RulesModal
        open={rulesOpen}
        variant="words"
        onClose={() => setRulesOpen(false)}
      />
    </div>
  );
};
