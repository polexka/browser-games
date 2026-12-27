/** Иконка (emoji) категории для карточек. */

const FALLBACK_ICON = "◆";

const MAP: Record<string, { icon: string }> = {
  nature: { icon: "🌿" },
  tech: { icon: "💻" },
  people: { icon: "👥" },
  food: { icon: "🍽️" },
};

export function getCategoryIcon(category: string): string {
  const k = category.toLowerCase().trim();
  return MAP[k]?.icon ?? FALLBACK_ICON;
}
