import React from "react";
import { Modal } from "./Modal";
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
  const { t } = useTranslation();
  const base = variant === "klondike" ? "rules.klondike" : "rules.words";

  if (!open) return null;

  return (
    <Modal title={t("controls.how_to_play")} onClose={onClose}>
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
          {variant === "klondike" ? <li>{t("rules.klondike.controls.double_tap")}</li> : null}
          <li>{t(`${base}.controls.undo`)}</li>
          <li>{t(`${base}.controls.hint`)}</li>
          {variant === "klondike" ? <li>{t("rules.klondike.controls.auto_finish")}</li> : null}
          <li>{t(`${base}.controls.restart`)}</li>
        </ul>
      </section>
    </Modal>
  );
};
