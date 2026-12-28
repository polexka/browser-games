import React from "react";
import { IconBook, IconHint, IconRestart, IconStats, IconUndo } from "./icons";
import { useTranslation } from "react-i18next";
import { setPreferredLang } from "../i18n";

type Props = {
  screenTitle?: string;
  onRestart: () => void;
  onUndo: () => void;
  onHint: () => void;
  onOpenRules: () => void;
  /** Есть только у Клондайка: статистика и режим сдачи. */
  onOpenStats?: () => void;
  /** Ссылка на список игр. */
  hubHref?: string;
  onDevAutoWin?: () => void;
  /** Идёт автосбор: действия с партией недоступны. */
  busy?: boolean;
  undoDisabled?: boolean;
  won?: boolean;
};

export const Controls: React.FC<Props> = ({
  screenTitle = "Word Solitaire",
  onRestart,
  onUndo,
  onHint,
  onOpenRules,
  onOpenStats,
  hubHref,
  onDevAutoWin,
  busy = false,
  undoDisabled,
  won,
}) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage === "ru" ? "ru" : "en";
  const switchLang = (next: "ru" | "en") => {
    setPreferredLang(next);
    void i18n.changeLanguage(next);
  };

  return (
    <header className="toolbar">
      <div className="toolbar__top">
        <div className="toolbar__heading">
          {hubHref ? (
            <a className="toolbar__hub" href={hubHref}>
              ← {t("controls.all_games")}
            </a>
          ) : null}
          <h1 className="toolbar__title">{screenTitle}</h1>
        </div>
        <div className="toolbar__top-actions">
          <div className="lang-switch" role="group" aria-label={t("controls.language_switch")}>
            <button
              type="button"
              className={`lang-flag ${lang === "ru" ? "lang-flag--active" : ""}`}
              onClick={() => switchLang("ru")}
              aria-label={t("controls.language_ru")}
              title={t("controls.language_ru")}
            >
              🇷🇺
            </button>
            <button
              type="button"
              className={`lang-flag ${lang === "en" ? "lang-flag--active" : ""}`}
              onClick={() => switchLang("en")}
              aria-label={t("controls.language_en")}
              title={t("controls.language_en")}
            >
              🇬🇧
            </button>
          </div>
          <button
            type="button"
            className="btn btn--rules"
            onClick={onOpenRules}
            aria-label={t("controls.how_to_play")}
            title={t("controls.how_to_play")}
          >
            <IconBook className="btn__glyph" />
            <span className="btn__text">{t("controls.rules")}</span>
          </button>
          {onOpenStats ? (
            <button
              type="button"
              className="btn btn--icon"
              onClick={onOpenStats}
              aria-label={t("controls.stats")}
              title={t("controls.stats")}
            >
              <IconStats className="btn__glyph" />
            </button>
          ) : null}
        </div>
      </div>
      <div className="toolbar__actions">
        <button
          type="button"
          className="btn btn--with-icon"
          onClick={onRestart}
          disabled={busy}
          aria-label={t("controls.new_game")}
        >
          <IconRestart className="btn__glyph" />
          <span className="btn__text">{t("controls.restart")}</span>
        </button>
        <button
          type="button"
          className="btn btn--with-icon"
          onClick={onUndo}
          disabled={undoDisabled || busy}
          aria-label={t("controls.undo")}
        >
          <IconUndo className="btn__glyph" />
          <span className="btn__text">{t("controls.undo")}</span>
        </button>
        <button
          type="button"
          className="btn btn--with-icon"
          onClick={onHint}
          disabled={won || busy}
          aria-label={t("controls.hint")}
        >
          <IconHint className="btn__glyph" />
          <span className="btn__text">{t("controls.hint")}</span>
        </button>
        {import.meta.env.DEV && onDevAutoWin ? (
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onDevAutoWin}
            aria-label={t("controls.dev_auto_win")}
            title={t("controls.dev_auto_win")}
          >
            🏆
          </button>
        ) : null}
      </div>
    </header>
  );
};
