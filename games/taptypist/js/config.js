/** Пауза мульти-tap, мс (как на старых телефонах) */
export const MULTITAP_TIMEOUT_MS = 850;

/** Средний игрок: секунд, чтобы найти нужную клавишу */
export const KEY_FIND_SEC = 0.8;

/** Средний игрок: секунд на каждое следующее нажатие той же клавиши */
export const EXTRA_TAP_SEC = 0.22;

/** Секунд на то, чтобы прочитать фразу: одинаково на любом уровне */
export const READING_BASE_SEC = 4;

/** Запас времени относительно среднего игрока: первый и последний уровень кампании */
export const TIME_FACTOR_FIRST = 2.4;
export const TIME_FACTOR_LAST = 1.2;

/** Бесконечный режим: на сколько тает запас за волну и ниже чего не опускается */
export const TIME_FACTOR_WAVE_STEP = 0.025;
export const TIME_FACTOR_FLOOR = 0.2;

/** Очки за пройденный уровень без учёта скорости */
export const POINTS_PER_LEVEL = 100;

/** Очки за скорость при темпе среднего игрока; растут пропорционально темпу */
export const SPEED_POINTS_AT_PAR = 100;

/** Во сколько раз темп выше среднего ещё приносит очки */
export const SPEED_RATIO_MAX = 2;

/** Серия фраз без неверных букв: прибавка к множителю за фразу и его предел */
export const STREAK_STEP = 0.2;
export const STREAK_MULTIPLIER_MAX = 2;

/** Секунд в бонусе времени, который можно взять, когда время вышло */
export const BONUS_TIME_SEC = 15;

/** Сколько раз за один забег можно взять бонус времени */
export const BONUS_TIME_MAX_PER_RUN = 3;
