// Логический решатель: решает судоку приёмами человека, без перебора.
// Все приёмы строго следуют из правил, поэтому решённая им доска имеет единственное решение.

/**
 * Уровень приёма, без которого не обойтись:
 * 1 — скрытые одиночки; 2 — голые одиночки и запертые кандидаты;
 * 3 — голые и скрытые пары и тройки.
 */
export type Tier = 1 | 2 | 3;

const ALL = 0x1ff;

/** Строки 0–8, столбцы 9–17, квадраты 18–26. */
const UNITS: number[][] = [];
for (let i = 0; i < 9; i++) UNITS.push(Array.from({ length: 9 }, (_, j) => i * 9 + j));
for (let i = 0; i < 9; i++) UNITS.push(Array.from({ length: 9 }, (_, j) => j * 9 + i));
for (let i = 0; i < 9; i++) {
  const corner = Math.floor(i / 3) * 27 + (i % 3) * 3;
  UNITS.push(Array.from({ length: 9 }, (_, j) => corner + Math.floor(j / 3) * 9 + (j % 3)));
}

const UNITS_OF: number[][] = Array.from({ length: 81 }, (_, cell) =>
  UNITS.flatMap((unit, i) => (unit.includes(cell) ? [i] : [])),
);
const PEERS: number[][] = UNITS_OF.map((ids, cell) => [
  ...new Set(ids.flatMap((id) => UNITS[id]).filter((other) => other !== cell)),
]);

/** Сочетания позиций внутри набора из n ≤ 9 элементов, посчитанные заранее. */
const COMBOS: Record<2 | 3, number[][][]> = { 2: [], 3: [] };
for (let n = 0; n <= 9; n++) {
  COMBOS[2][n] = [];
  COMBOS[3][n] = [];
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      COMBOS[2][n].push([a, b]);
      for (let c = b + 1; c < n; c++) COMBOS[3][n].push([a, b, c]);
    }
  }
}

function bitCount(mask: number): number {
  let count = 0;
  for (let m = mask; m; m &= m - 1) count++;
  return count;
}

/**
 * Решает доску (81 клетка, 0 — пусто) приёмами не выше maxTier. Более сложный приём
 * берётся, только когда простые исчерпаны, поэтому tier — действительно необходимый уровень.
 * null — этих приёмов не хватает.
 */
export function rateTier(cells: ArrayLike<number>, maxTier: Tier = 3): Tier | null {
  const cand = new Uint16Array(81).fill(ALL); // у заполненной клетки 0
  let left = 81;

  const place = (cell: number, bit: number) => {
    cand[cell] = 0;
    for (const peer of PEERS[cell]) cand[peer] &= ~bit;
    left--;
  };
  const eliminate = (cell: number, mask: number): boolean => {
    if (!(cand[cell] & mask)) return false;
    cand[cell] &= ~mask;
    return true;
  };

  for (let cell = 0; cell < 81; cell++) if (cells[cell]) place(cell, 1 << (cells[cell] - 1));

  const hiddenSingles = (): boolean => {
    let progress = false;
    for (const unit of UNITS) {
      let once = 0;
      let twice = 0;
      for (const cell of unit) {
        twice |= once & cand[cell];
        once |= cand[cell];
      }
      const singles = once & ~twice;
      if (!singles) continue;
      for (const cell of unit) {
        const bit = cand[cell] & singles;
        if (!bit) continue;
        place(cell, bit);
        progress = true;
      }
    }
    return progress;
  };

  const nakedSingles = (): boolean => {
    let progress = false;
    for (let cell = 0; cell < 81; cell++) {
      const mask = cand[cell];
      if (!mask || mask & (mask - 1)) continue;
      place(cell, mask);
      progress = true;
    }
    return progress;
  };

  // Цифра внутри одной области стоит только на её пересечении с другой — из остатка другой она уходит.
  const lockedCandidates = (): boolean => {
    let progress = false;
    for (let u = 0; u < 27; u++) {
      for (let bit = 1; bit <= 256; bit <<= 1) {
        const spots = UNITS[u].filter((cell) => cand[cell] & bit);
        if (spots.length < 2 || spots.length > 3) continue;
        for (const other of UNITS_OF[spots[0]]) {
          if (other === u || !spots.every((cell) => UNITS_OF[cell].includes(other))) continue;
          for (const cell of UNITS[other]) {
            if (!spots.includes(cell) && eliminate(cell, bit)) progress = true;
          }
        }
      }
    }
    return progress;
  };

  const subsets = (size: 2 | 3): boolean => {
    for (const unit of UNITS) {
      const open = unit.filter((cell) => cand[cell]);
      if (open.length <= size) continue;
      for (const combo of COMBOS[size][open.length]) {
        let inside = 0;
        let outside = 0;
        open.forEach((cell, i) => {
          if (combo.includes(i)) inside |= cand[cell];
          else outside |= cand[cell];
        });
        let progress = false;
        if (bitCount(inside) === size) {
          // Голая группа: её цифры не могут стоять в остальных клетках области.
          open.forEach((cell, i) => {
            if (!combo.includes(i) && eliminate(cell, inside)) progress = true;
          });
        } else if (bitCount(inside & ~outside) === size) {
          // Скрытая группа: других цифр в этих клетках быть не может.
          for (const i of combo) if (eliminate(open[i], outside)) progress = true;
        }
        if (progress) return true;
      }
    }
    return false;
  };

  let tier: Tier = 1;
  while (left > 0) {
    if (hiddenSingles()) continue;
    if (maxTier >= 2 && (nakedSingles() || lockedCandidates())) {
      if (tier < 2) tier = 2;
      continue;
    }
    if (maxTier >= 3 && (subsets(2) || subsets(3))) {
      tier = 3;
      continue;
    }
    return null;
  }
  return tier;
}
