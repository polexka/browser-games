/** Раскладки мульти-tap: порядок — от одного нажатия к нескольким. */

export const LAYOUT_EN = {
  "1": ".,?!'1",
  "2": "abc2",
  "3": "def3",
  "4": "ghi4",
  "5": "jkl5",
  "6": "mno6",
  "7": "pqrs7",
  "8": "tuv8",
  "9": "wxyz9",
  "0": " 0",
};

/** Классическая кириллическая группировка для SMS */
export const LAYOUT_RU = {
  "1": ".,?!'1",
  "2": "абвг2",
  "3": "деёжз3",
  "4": "ийкл4",
  "5": "мноп5",
  "6": "рсту6",
  "7": "фхцч7",
  "8": "шщъы8",
  "9": "ьэюя9",
  "0": " 0",
};

export function layoutForLang(lang) {
  return lang === "ru" ? LAYOUT_RU : LAYOUT_EN;
}

/** Нижний регистр; е и ё не смешиваем — как в целевой фразе, так и во вводе. */
export function normalizeChar(ch, _lang) {
  if (!ch) return ch;
  return ch.toLowerCase();
}

/** Символ → клавиша и сколько раз её нажать. */
function indexByChar(layout) {
  const byChar = new Map();
  for (const [digit, seq] of Object.entries(layout)) {
    [...seq].forEach((ch, i) => byChar.set(ch, { digit, taps: i + 1 }));
  }
  return byChar;
}

const KEYS_EN = indexByChar(LAYOUT_EN);
const KEYS_RU = indexByChar(LAYOUT_RU);

/** Клавиша и число нажатий для символа; undefined, если его нет на раскладке. */
export function keyForChar(ch, lang) {
  return (lang === "ru" ? KEYS_RU : KEYS_EN).get(normalizeChar(ch, lang));
}

export function charAllowed(ch, lang) {
  if (ch == null || ch === "") return false;
  const L = layoutForLang(lang);
  const c = ch === " " ? " " : normalizeChar(ch, lang);
  for (const seq of Object.values(L)) {
    if (seq.includes(c)) return true;
  }
  return false;
}
