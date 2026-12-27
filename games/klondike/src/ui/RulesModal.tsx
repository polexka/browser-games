import React, { useEffect, useRef } from "react";
import { IconClose } from "./icons";
import { useTranslation } from "react-i18next";
import type { GameBuildVariant } from "../config/gameVariant";

type Props = {
  open: boolean;
  variant: GameBuildVariant;
  onClose: () => void;
};

/**
 * Экран «Как играть»: цель, зоны поля, правила сочетания слов, управление.
 */
export const RulesModal: React.FC<Props> = ({ open, variant, onClose }) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const { t } = useTranslation();
  const base = variant === "klondike" ? "rules.klondike" : "rules.words";

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="rules-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-title"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rules-panel">
        <div className="rules-panel__head">
          <h2 id="rules-title" className="rules-panel__title">
            {t("controls.how_to_play")}
          </h2>
          <button
            ref={closeRef}
            type="button"
            className="rules-panel__close"
            onClick={onClose}
            aria-label={t("common.close")}
          >
            <IconClose title={t("common.close")} />
          </button>
        </div>

        <div className="rules-panel__body">
          <section className="rules-section">
            <h3>{t(`${base}.goal.title`)}</h3>
            <p>{t(`${base}.goal.text`)}</p>
          </section>

          <section className="rules-section">
            <h3>{t(`${base}.field.title`)}</h3>
            <ul>
              <li>{t(`${base}.field.stock`)}</li>
              <li>{t(`${base}.field.waste`)}</li>
              <li>{t(`${base}.field.tableau`)}</li>
              <li>{t(`${base}.field.foundation`)}</li>
            </ul>
          </section>

          {variant === "words" ? (
            <section className="rules-section">
              <h3>{t("rules.words.matching.title")}</h3>
              <p>{t("rules.words.matching.text")}</p>
              <p className="rules-note">{t("rules.words.matching.note")}</p>
            </section>
          ) : null}

          <section className="rules-section">
            <h3>{t(`${base}.empty_column.title`)}</h3>
            <p>{t(`${base}.empty_column.text`)}</p>
          </section>

          <section className="rules-section">
            <h3>{t(`${base}.controls.title`)}</h3>
            <ul>
              <li>{t(`${base}.controls.drag`)}</li>
              <li>{t(`${base}.controls.undo`)}</li>
              <li>{t(`${base}.controls.hint`)}</li>
              <li>{t(`${base}.controls.restart`)}</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
