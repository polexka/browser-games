export type GameBuildVariant = "words" | "klondike";

function normalizeVariant(value: string | undefined): GameBuildVariant {
  return value === "words" ? "words" : "klondike";
}

export const GAME_BUILD_VARIANT: GameBuildVariant = normalizeVariant(
  import.meta.env.VITE_GAME_VARIANT
);
