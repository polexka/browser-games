import { GAME_BUILD_VARIANT } from "../config/gameVariant";
import { KlondikeGame } from "./KlondikeGame";
import { WordsGame } from "./WordsGame";

export const App = () =>
  GAME_BUILD_VARIANT === "klondike" ? <KlondikeGame /> : <WordsGame />;
