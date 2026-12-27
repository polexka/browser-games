import type { Word } from "../data/words";
import type { GameModeId } from "./gameModes";

/** Прямая связь по полю associations. */
export function isDirectAssociation(a: Word, b: Word): boolean {
  return a.associations.includes(b.id) || b.associations.includes(a.id);
}

/** Общий хотя бы один тег. */
export function isTagOverlap(a: Word, b: Word): boolean {
  return a.tags.some(tag => b.tags.includes(tag));
}

/**
 * Косвенная связь: существует слово C, что A связано с C и C связано с B.
 */
export function hasIndirectAssociation(
  a: Word,
  b: Word,
  wordsMap: Map<number, Word>
): boolean {
  for (const id of a.associations) {
    const w = wordsMap.get(id);
    if (w && w.associations.includes(b.id)) return true;
  }
  return false;
}

/** Сырой балл (одинаковая категория теперь помогает связности). */
export function computeAssociationScore(
  a: Word,
  b: Word,
  wordsMap: Map<number, Word>
): number {
  let score = 0;

  if (isDirectAssociation(a, b)) score += 3;
  if (hasIndirectAssociation(a, b, wordsMap)) score += 2;
  if (isTagOverlap(a, b)) score += 1;
  if (a.category === b.category) score += 1;

  return score;
}

/**
 * Взвешенный балл связи (для отладки и подсказок).
 */
export function getAssociationScore(
  a: Word,
  b: Word,
  wordsMap: Map<number, Word>
): number {
  return computeAssociationScore(a, b, wordsMap);
}

export function canMoveMinScore(
  a: Word,
  b: Word,
  wordsMap: Map<number, Word>,
  minScore: number
): boolean {
  return computeAssociationScore(a, b, wordsMap) >= minScore;
}

/** Классика: порог 2 (как в исходном ТЗ). */
export function canMove(
  a: Word,
  b: Word,
  wordsMap: Map<number, Word>
): boolean {
  return canMoveMinScore(a, b, wordsMap, 2);
}

/** Упрощённый режим: только совпадение категории (теги и граф не используются). */
export function canMoveSameCategory(a: Word, b: Word): boolean {
  return a.category === b.category;
}

/**
 * Можно ли положить верхнее слово A на нижнее B согласно режиму.
 * A визуально лежит на B.
 */
export function canStackWords(
  upper: Word,
  lower: Word,
  wordsMap: Map<number, Word>,
  mode: GameModeId
): boolean {
  switch (mode) {
    // case "classic":
    //   return canMove(upper, lower, wordsMap);
    // case "relaxed":
    //   return canMoveMinScore(upper, lower, wordsMap, 1);
    // case "category":
    // case "category_waste":
    case "category_aces":
      return canMoveSameCategory(upper, lower);
    default:
      return canMove(upper, lower, wordsMap);
  }
}
