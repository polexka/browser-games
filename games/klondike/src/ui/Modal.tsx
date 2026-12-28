import React, { useEffect, useRef } from "react";
import { IconClose } from "./icons";
import { useTranslation } from "react-i18next";

type Props = {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
};

/** Окно поверх игры: закрывается крестиком, нажатием мимо и клавишей Escape. */
export const Modal: React.FC<Props> = ({ title, onClose, children }) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const { t } = useTranslation();

  // Фокус переводится один раз: перерисовка игры под окном не должна его сбивать.
  useEffect(() => closeRef.current?.focus(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="rules-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rules-panel">
        <div className="rules-panel__head">
          <h2 id="modal-title" className="rules-panel__title">
            {title}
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
        <div className="rules-panel__body">{children}</div>
      </div>
    </div>
  );
};
