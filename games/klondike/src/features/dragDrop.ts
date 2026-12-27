/**
 * Вспомогательные утилиты для pointer-drag.
 * Основная логика перетаскивания на поле — в `ui/GameBoard.tsx`
 * (глобальные pointermove / pointerup для стабильной работы на touch).
 */

export function attachPointerDrag(
  el: HTMLElement,
  onMove: (dx: number, dy: number) => void
): void {
  let startX = 0;
  let startY = 0;

  el.addEventListener("pointerdown", e => {
    startX = e.clientX;
    startY = e.clientY;

    const move = (e2: PointerEvent) => {
      onMove(e2.clientX - startX, e2.clientY - startY);
    };

    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  });
}
