/** Случайная позиция окна в пределах видимой области (с учётом панели задач). */
export function randomWindowPosition(
  viewportW: number,
  viewportH: number,
  windowW: number,
  windowH: number,
  taskbarHeight = 48,
  margin = 10,
): { x: number; y: number } {
  const minX = margin
  const maxX = Math.max(minX, viewportW - windowW - margin)
  const minY = margin + 22
  const maxY = Math.max(minY, viewportH - windowH - taskbarHeight - margin)
  const x = minX + Math.random() * (maxX - minX)
  const y = minY + Math.random() * (maxY - minY)
  return { x: Math.round(x), y: Math.round(y) }
}
