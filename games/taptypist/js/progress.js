/** Рекорды игрока в localStorage. */

const KEY = "taptypist_progress_v1";

/**
 * Рекорды по нынешним правилам лежат в bestScoreV2 и bestEndlessWaveV2.
 * Прежние bestScore и bestEndlessWave набраны при другом времени и других очках,
 * сравнивать с ними нельзя: они остаются в хранилище нетронутыми.
 */
function readRaw() {
  let p = {};
  try {
    p = JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    /* хранилище недоступно или запись повреждена */
  }
  return {
    ...p,
    bestScoreV2: Math.max(0, Number(p.bestScoreV2) || 0),
    campaignComplete: p.campaignComplete === true,
    bestCampaignLevel: Math.max(0, Math.min(18, Math.floor(Number(p.bestCampaignLevel) || 0))),
    bestEndlessWaveV2: Math.max(0, Math.floor(Number(p.bestEndlessWaveV2) || 0)),
  };
}

function writeRaw(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

/** Удалить устаревшее поле run из старых сохранений. */
export function clearRun() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return;
    const p = JSON.parse(raw);
    if (p.run != null) {
      delete p.run;
      localStorage.setItem(KEY, JSON.stringify(p));
    }
  } catch {
    /* ignore */
  }
}

/**
 * @param {number} score
 */
export function recordBestScore(score) {
  const p = readRaw();
  p.bestScoreV2 = Math.max(p.bestScoreV2, Math.floor(score));
  writeRaw(p);
}

export function getBestScore() {
  return readRaw().bestScoreV2;
}

/** Один полный проход всех уровней кампании — открывает бесконечный режим в меню. */
export function hasUnlockedEndless() {
  return readRaw().campaignComplete === true;
}

export function recordCampaignComplete() {
  const p = readRaw();
  p.campaignComplete = true;
  p.bestCampaignLevel = Math.max(p.bestCampaignLevel || 0, 18);
  writeRaw(p);
}

/** Если кампания уже была пройдена до появления рекордов по уровням — выставить 18. */
export function ensureCampaignPeakAfterUnlock() {
  const p = readRaw();
  if (p.campaignComplete !== true) return;
  if ((p.bestCampaignLevel || 0) >= 18) return;
  p.bestCampaignLevel = 18;
  writeRaw(p);
}

/** Лучший достигнутый уровень кампании (1–18), 0 если ещё не играли. */
export function getBestCampaignLevel() {
  return readRaw().bestCampaignLevel;
}

/** Лучшая достигнутая волна бесконечного режима (уровень минус 18), 0 если нет. */
export function getBestEndlessWave() {
  return readRaw().bestEndlessWaveV2;
}

/**
 * Обновить локальные рекорды «до какого уровня дошли» по текущему номеру уровня в забеге.
 * @param {number} level — номер уровня в HUD (кампания 1–18, бесконечный 19+)
 */
export function recordPeaksFromCurrentGame(level) {
  const L = Math.floor(Number(level)) || 0;
  if (L <= 0) return;
  const p = readRaw();
  let changed = false;
  if (L <= 18) {
    const prev = p.bestCampaignLevel || 0;
    if (L > prev) {
      p.bestCampaignLevel = L;
      changed = true;
    }
  }
  if (L > 18) {
    const w = L - 18;
    const prevE = p.bestEndlessWaveV2 || 0;
    if (w > prevE) {
      p.bestEndlessWaveV2 = w;
      changed = true;
    }
  }
  if (changed) writeRaw(p);
}
