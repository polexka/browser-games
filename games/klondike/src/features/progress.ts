import { GAME_BUILD_VARIANT } from "../config/gameVariant";
import type { RootSession } from "../core/rootSession";
import { isRootSession } from "../core/rootSession";

const STORAGE_KEY = `solitaire:progress:${GAME_BUILD_VARIANT}`;
const SESSION_KIND: RootSession["kind"] =
  GAME_BUILD_VARIANT === "klondike" ? "playing" : "words";

/** Сохранённая партия или null, если её нет, она повреждена или от другого варианта игры. */
export function loadProgress(): RootSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved: unknown = JSON.parse(raw);
    return isRootSession(saved) && saved.kind === SESSION_KIND ? saved : null;
  } catch {
    return null;
  }
}

export function saveProgress(session: RootSession): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Хранилище недоступно или переполнено: играем без сохранения.
  }
}
