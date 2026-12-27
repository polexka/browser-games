import React from "react";
import type { Card } from "../entities/Card";
import { useTranslation } from "react-i18next";

type Props = {
  card: Card;
  stackOffset?: number;
  /** Полная карта или компактная полоска (карта под другой в колонке / фундаменте). */
  layout?: "full" | "peek";
  highlighted?: boolean;
  /** Режимы «только категория»: не показывать теги на лице карты. */
  hideTags?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onPointerDown?: (e: React.PointerEvent) => void;
};

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

/**
 * Карточка слова: рубашка; лицо с иконкой категории, словом, тегами; режим peek — видимая полоска снизу под стопкой.
 */
export const CardView: React.FC<Props> = ({
  card,
  stackOffset = 0,
  layout = "full",
  highlighted,
  hideTags = false,
  className = "",
  style,
  onPointerDown,
}) => {
  const { t } = useTranslation();
  const baseStyle: React.CSSProperties = {
    ...style,
    top: stackOffset,
  };

  if (!card.isOpen) {
    return (
      <div
        className={`card card-back ${highlighted ? "card--hint" : ""} ${className}`}
        style={baseStyle}
        onPointerDown={onPointerDown}
      />
    );
  }

  const isAce = card.word.wordKind === "category_ace";
  const tags = card.word.tags;

  if (layout === "peek") {
    return (
      <div
        role="button"
        tabIndex={0}
        className={`card card-open card-open--peek ${isAce ? "card--category-ace" : ""} ${highlighted ? "card--hint" : ""} ${className}`}
        style={baseStyle}
        onPointerDown={onPointerDown}
      >
        <div className="card__peek-inner">
          <div className="card__peek-text">
            <span className="card__peek-word">{truncate(card.word.text, 9)}</span>
            {!hideTags ? (
              <div className="card__peek-tags">
                {tags.slice(0, 2).map(t => (
                  <span key={t} className="card__peek-tag">
                    {truncate(t, 6)}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      className={`card card-open ${isAce ? "card--category-ace" : ""} ${highlighted ? "card--hint" : ""} ${className}`}
      style={baseStyle}
      onPointerDown={onPointerDown}
    >
      {isAce ? (
        <div className="card__head">
          <span className="card__cat">{t("card.category_ace")}</span>
        </div>
      ) : null}
      <span className="card__word">{card.word.text}</span>
      {!hideTags ? (
        <div className="card__tags" aria-label={t("card.tags")}>
          {tags.map(t => (
            <span key={t} className="card__tag">
              {t}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
};
