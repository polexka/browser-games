/** Сдвиги стопки: закрытые карты плотнее, открытые — с большим «ступенем», чтобы было видно низ лежащих карт. */
export const STEP_CLOSED = 13;
export const STEP_OPEN = 24;
export const STEP_FOUNDATION = 20;

/** Плотнее нельзя: на открытой карте должны читаться номинал и масть. */
const MIN_STEP_CLOSED = 3;
const MIN_STEP_OPEN = 15;

/** Шаги, при которых стопка помещается в room; если не помещается и так, то минимальные. */
export function fitStackSteps(
  cards: ReadonlyArray<{ isOpen: boolean }>,
  room: number
): { open: number; closed: number } {
  const covered = cards.slice(0, -1);
  const open = covered.filter(card => card.isOpen).length;
  const closed = covered.length - open;
  const natural = open * STEP_OPEN + closed * STEP_CLOSED;
  if (natural <= room) return { open: STEP_OPEN, closed: STEP_CLOSED };
  const min = open * MIN_STEP_OPEN + closed * MIN_STEP_CLOSED;
  const k = Math.max(0, (room - min) / (natural - min));
  return {
    open: MIN_STEP_OPEN + (STEP_OPEN - MIN_STEP_OPEN) * k,
    closed: MIN_STEP_CLOSED + (STEP_CLOSED - MIN_STEP_CLOSED) * k,
  };
}

export function computeStackOffsets(
  cards: ReadonlyArray<{ isOpen: boolean }>,
  openStep = STEP_OPEN,
  closedStep = STEP_CLOSED
): number[] {
  const out: number[] = [];
  let y = 0;
  for (let i = 0; i < cards.length; i++) {
    out.push(y);
    y += cards[i].isOpen ? openStep : closedStep;
  }
  return out;
}

/** Высота контейнера колонки: последний top + высота карты. */
export function stackContainerHeight(offsets: number[], cardHeightPx: number): number {
  if (offsets.length === 0) return cardHeightPx;
  return offsets[offsets.length - 1] + cardHeightPx;
}
