import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { DrawCount, PlayingPileRef } from "../core/klondike";
import { canAutoFinish, checkPlayingWin, initKlondike } from "../core/klondike";
import { FOUNDATION_SUITS } from "../entities/PlayingCard";
import { normalizeLang } from "../data/words";
import type { PlayingHintMove } from "../features/playingHints";
import { findFirstPlayingHint } from "../features/playingHints";
import { hasProgress } from "../features/playingSession";
import { formatDuration, loadDrawCount, saveDrawCount } from "../features/playingStats";
import { Controls } from "./Controls";
import { Modal } from "./Modal";
import { PlayingGameBoard } from "./PlayingGameBoard";
import { RulesModal } from "./RulesModal";
import { StatsModal } from "./StatsModal";
import type { PlayerAction } from "./usePlayingSession";
import { usePlayingSession } from "./usePlayingSession";
import { WinCelebration } from "./WinCelebration";

const HINT_MS = 5000;

type Dialog = "rules" | "stats" | "restart";

export const KlondikeGame = () => {
  const { t, i18n } = useTranslation();
  const lang = normalizeLang(i18n.resolvedLanguage);
  const [session, dispatch] = usePlayingSession();
  const { state, meta, stats } = session;

  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [drawCount, setDrawCount] = useState<DrawCount>(loadDrawCount);
  const [autoFinishing, setAutoFinishing] = useState(false);
  /** move = null: подсказку просили, но полезных ходов нет. */
  const [hint, setHint] = useState<{ move: PlayingHintMove | null } | null>(null);

  const won = checkPlayingWin(state);
  const finishable = canAutoFinish(state);
  const busy = autoFinishing && finishable;

  const act = useCallback(
    (action: PlayerAction) => {
      setHint(null);
      dispatch(action);
    },
    [dispatch]
  );

  const onDraw = useCallback(() => act({ type: "draw" }), [act]);
  const onApplyMove = useCallback(
    (from: PlayingPileRef, fromStart: number | undefined, to: PlayingPileRef) =>
      act({ type: "move", from, fromStart, to }),
    [act]
  );

  const closeDialog = useCallback(() => setDialog(null), []);

  const newGame = () => {
    setDialog(null);
    setAutoFinishing(false);
    act({ type: "deal", state: initKlondike(drawCount) });
  };

  const onAutoFinish = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) act({ type: "finish" });
    else {
      setHint(null);
      setAutoFinishing(true);
    }
  };

  /** Кнопка есть только в режиме разработки. */
  const onDevAutoWin = () => {
    const foundations = FOUNDATION_SUITS.map(suit =>
      Array.from({ length: 13 }, (_, i) => ({
        id: `dev-win-${suit}-${i + 1}`,
        suit,
        rank: i + 1,
        isOpen: true,
      }))
    );
    const tableau = Array.from({ length: 7 }, () => []);
    act({ type: "deal", state: { tableau, deck: [], waste: [], foundations } });
  };

  const onDrawCountChange = (count: DrawCount) => {
    setDrawCount(count);
    saveDrawCount(count);
  };

  useEffect(() => {
    if (!hint) return;
    const id = window.setTimeout(() => setHint(null), HINT_MS);
    return () => window.clearTimeout(id);
  }, [hint]);

  const screenTitle = t("game_title_word_klondike");
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = screenTitle;
  }, [lang, screenTitle]);

  const winDetails = [
    meta.moves !== null && t("win.moves", { value: meta.moves }),
    meta.elapsedMs !== null && t("win.time", { value: formatDuration(meta.elapsedMs) }),
  ].filter(text => text !== false);

  return (
    <div className="app">
      <Controls
        screenTitle={screenTitle}
        hubHref="../"
        onRestart={() => (hasProgress(session) ? setDialog("restart") : newGame())}
        onUndo={() => act({ type: "undo" })}
        onHint={() => setHint({ move: findFirstPlayingHint(state) })}
        onOpenRules={() => setDialog("rules")}
        onOpenStats={() => setDialog("stats")}
        onDevAutoWin={onDevAutoWin}
        undoDisabled={won || session.undo.length === 0}
        busy={busy}
        won={won}
      />
      <PlayingGameBoard
        state={state}
        onDraw={onDraw}
        onApplyMove={onApplyMove}
        hint={hint?.move ?? null}
        message={hint && !hint.move ? t("board.klondike.no_hint") : null}
        locked={won || busy}
        autoFinishing={busy}
        onAutoFinish={finishable && !busy ? onAutoFinish : undefined}
      />
      <WinCelebration
        open={won}
        kind="playing"
        message={t("win.klondike")}
        details={winDetails.join(" · ")}
        onNewGame={newGame}
      />
      <RulesModal open={dialog === "rules"} variant="klondike" onClose={closeDialog} />
      {dialog === "stats" ? (
        <StatsModal
          stats={stats}
          drawCount={drawCount}
          dealDrawCount={state.drawCount ?? 1}
          onDrawCountChange={onDrawCountChange}
          onClose={closeDialog}
        />
      ) : null}
      {dialog === "restart" ? (
        <Modal title={t("confirm.title")} onClose={closeDialog}>
          <p className="dialog-text">{t("confirm.text")}</p>
          <div className="dialog-actions">
            <button type="button" className="btn btn--outline" onClick={closeDialog}>
              {t("confirm.no")}
            </button>
            <button type="button" className="btn btn--primary" onClick={newGame}>
              {t("confirm.yes")}
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
};
