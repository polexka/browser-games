import React from "react";
import { useTranslation } from "react-i18next";
import type { DrawCount } from "../core/klondike";
import type { PlayingStats } from "../features/playingStats";
import { formatDuration } from "../features/playingStats";
import { Modal } from "./Modal";

type Props = {
  stats: PlayingStats;
  /** Режим для следующей раздачи. */
  drawCount: DrawCount;
  /** Режим текущей партии. */
  dealDrawCount: DrawCount;
  onDrawCountChange: (count: DrawCount) => void;
  onClose: () => void;
};

export const StatsModal: React.FC<Props> = ({
  stats,
  drawCount,
  dealDrawCount,
  onDrawCountChange,
  onClose,
}) => {
  const { t } = useTranslation();
  const rows = [
    [t("stats.games"), stats.games],
    [t("stats.wins"), stats.wins],
    [t("stats.streak"), stats.streak],
    [
      t("stats.best_time"),
      stats.bestMs === null ? t("stats.none") : formatDuration(stats.bestMs),
    ],
  ];

  return (
    <Modal title={t("stats.title")} onClose={onClose}>
      <dl className="stats">
        {rows.map(([label, value]) => (
          <div key={label} className="stats__item">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <fieldset className="draw-mode">
        <legend>{t("settings.draw")}</legend>
        {([1, 3] as const).map(count => (
          <label key={count} className="draw-mode__option">
            <input
              type="radio"
              name="draw-count"
              checked={drawCount === count}
              onChange={() => onDrawCountChange(count)}
            />
            {t(`settings.draw_${count}`)}
          </label>
        ))}
        <p className="draw-mode__note">
          {t(drawCount === dealDrawCount ? "settings.draw_note" : "settings.draw_pending")}
        </p>
      </fieldset>
    </Modal>
  );
};
