import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import "./styles.css";

import { getInitialLang, initI18n } from "./i18n";

async function bootstrap() {
  await initI18n(getInitialLang());
  createRoot(document.getElementById("root")!).render(<App />);
  document.addEventListener("contextmenu", e => e.preventDefault());
}

bootstrap();
